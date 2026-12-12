// Server-only helpers shared by the /api/ebook/* routes: order references and the
// "payment confirmed → record the sale → book joins the reader's library" settlement.
import { randomBytes } from "crypto";
import { getBook } from "@/lib/books";
import { resolvePayment } from "@/lib/nomba";
import { notify } from "@/lib/notify";
import { getOrder, listPendingRefs, markEmailed, markPaid, saveCheckout, saveEmailIfMissing } from "@/lib/orders";
import { query } from "@/lib/db";

// The book id is part of the reference, so a payment can be matched to its book even
// if the order record is lost (e.g. a webhook arriving after a redeploy).
const REF_PATTERN = /^MKX-BK-([a-z0-9]{3,16})-\d{13}-[A-Z0-9]{6}$/;

export function newOrderReference(bookId: string): string {
  const rand = randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
  return `MKX-BK-${bookId}-${Date.now()}-${rand}`;
}

// The Nomba account is shared with other products, so only accept refs this store
// generated — otherwise a paid order for something else could unlock a book.
export function isEbookReference(ref: string | null | undefined): ref is string {
  return Boolean(ref && REF_PATTERN.test(ref));
}

export function bookIdFromReference(ref: string): string | null {
  return REF_PATTERN.exec(ref)?.[1] ?? null;
}

// Public origin of this site: SITE_URL if set, else the proxy's forwarded host, else the request URL.
export function siteUrlFrom(req: Request): string {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (host) {
    const proto = req.headers.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return new URL(req.url).origin;
}

// ---- Settlement -----------------------------------------------------------------

export type SettleResult =
  | { status: "pending" }
  | { status: "paid"; readUrl: string; emailedTo: string | null; bookTitle: string; bookSlug: string };

// A paid order never becomes unpaid, so remember confirmations per server instance
// (and persistently via the order's paidAt).
const paidRefs = new Set<string>();
const inflight = new Map<string, Promise<SettleResult>>();

function maskEmail(email: string): string {
  const [user, domain = ""] = email.split("@");
  return `${user.slice(0, 2)}${"*".repeat(Math.max(user.length - 2, 1))}@${domain}`;
}

/**
 * Confirms payment with Nomba (or trusts a signed webhook), records the sale and its split,
 * then tells the reader (once) and the author (once). Safe to call repeatedly.
 */
export function settleOrder(ref: string, opts: { trusted?: boolean; emailHint?: string | null } = {}): Promise<SettleResult> {
  const existing = inflight.get(ref);
  if (existing) return existing;

  const run = doSettle(ref, opts).finally(() => inflight.delete(ref));
  inflight.set(ref, run);
  return run;
}

async function doSettle(ref: string, opts: { trusted?: boolean; emailHint?: string | null }): Promise<SettleResult> {
  const bookId = bookIdFromReference(ref);
  const book = bookId ? await getBook(bookId) : undefined;
  if (!book) return { status: "pending" };

  let record = await getOrder(ref);
  let emailFromNomba: string | null = null;
  let newlyPaid = false;

  if (!paidRefs.has(ref) && !record?.paidAt) {
    // What this buyer was actually charged: the price saved at checkout, not today's price.
    const expected = record?.amountNaira ?? book.priceNaira;
    let amountPaid = expected;
    if (!opts.trusted) {
      const payment = await resolvePayment(ref);
      const amountOk = payment.amountNaira === null || payment.amountNaira >= expected;
      if (!payment.paid || !amountOk) return { status: "pending" };
      amountPaid = payment.amountNaira ?? expected;
      emailFromNomba = payment.customerEmail;
    }
    newlyPaid = await markPaid(ref, { bookId: book.id, amountNaira: amountPaid });
    record = await getOrder(ref);
  }
  paidRefs.add(ref);

  const recipient = record?.email || opts.emailHint || emailFromNomba;
  if (recipient && record?.email !== recipient) await saveEmailIfMissing(ref, recipient);

  let emailed = Boolean(record?.emailedAt);
  if (recipient && !emailed) {
    if (await notify.readerPurchase(recipient, book.title, book.id)) {
      await markEmailed(ref, recipient);
      emailed = true;
    }
  }

  if (newlyPaid && record?.authorId && record.authorShareNaira > 0) {
    const { rows } = await query<{ email: string }>("SELECT email FROM users WHERE id = $1", [record.authorId]);
    void notify.authorSale(rows[0]?.email, book.title, record.authorShareNaira);
  }

  return {
    status: "paid",
    readUrl: `/read/${book.id}`,
    emailedTo: emailed && recipient ? maskEmail(recipient) : null,
    bookTitle: book.title,
    bookSlug: book.slug,
  };
}

export function rememberOrder(
  ref: string,
  details: { userId: string; email: string; name: string; bookId: string; amountNaira: number },
): Promise<void> {
  return saveCheckout(ref, details);
}

// ---- Reconciliation ---------------------------------------------------------
// Nomba doesn't always send the buyer back to our site, and its payment webhook may point at
// another service (the Nomba account is shared). So the server also checks unconfirmed
// checkouts itself — often at first, then less and less — and settles any that were paid.

const lastChecked = new Map<string, number>();

function checkEveryMs(ageMs: number): number {
  if (ageMs < 10 * 60_000) return 25_000; // first 10 minutes: about every 30s
  if (ageMs < 60 * 60_000) return 5 * 60_000; // then every 5 minutes for an hour
  return 30 * 60_000; // then every 30 minutes, up to a day
}

export async function reconcilePendingOrders(): Promise<{ checked: number; settled: number }> {
  const pending = await listPendingRefs(15_000, 24 * 60 * 60_000, 30);
  const now = Date.now();
  let checked = 0;
  let settled = 0;

  for (const { ref, createdAt } of pending) {
    if (!isEbookReference(ref)) continue;
    if (now - (lastChecked.get(ref) ?? 0) < checkEveryMs(now - createdAt)) continue;
    lastChecked.set(ref, now);
    checked++;
    try {
      const result = await settleOrder(ref);
      if (result.status === "paid") {
        settled++;
        lastChecked.delete(ref);
      }
    } catch (error) {
      console.warn(`[reconcile] ${ref}:`, (error as Error).message);
    }
  }

  if (lastChecked.size > 500) {
    for (const [ref, at] of lastChecked) if (now - at > 25 * 60 * 60_000) lastChecked.delete(ref);
  }
  return { checked, settled };
}
