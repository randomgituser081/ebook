// Server-only order store (Postgres `orders` table). One row per checkout; rows with paid_at set
// are the sales record. Each sale stores how the money splits between the author and Maekandex,
// fixed at the moment of sale. Writes are single atomic statements, so the webhook, the polling
// page and the background check can race safely.
import { query } from "@/lib/db";
import { defaultCommissionBps } from "@/lib/authors";

export type OrderRecord = {
  ref: string;
  bookId?: string;
  userId?: string;
  email?: string;
  name?: string;
  amountNaira?: number;
  createdAt: number;
  paidAt?: number;
  emailedAt?: number;
  authorId?: string;
  commissionBps?: number;
  authorShareNaira: number;
  platformShareNaira: number;
  /** Title saved when the book was deleted (so the sales record still reads properly). */
  bookTitle?: string;
};

type OrderRow = {
  ref: string;
  book_id: string | null;
  user_id: string | null;
  email: string | null;
  name: string | null;
  amount_naira: number | null;
  created_at: number;
  paid_at: number | null;
  emailed_at: number | null;
  author_id: string | null;
  commission_bps: number | null;
  author_share_naira: number;
  platform_share_naira: number;
  book_title: string | null;
};

function toOrder(row: OrderRow): OrderRecord {
  return {
    ref: row.ref,
    bookId: row.book_id ?? undefined,
    userId: row.user_id ?? undefined,
    email: row.email ?? undefined,
    name: row.name ?? undefined,
    amountNaira: row.amount_naira ?? undefined,
    createdAt: row.created_at,
    paidAt: row.paid_at ?? undefined,
    emailedAt: row.emailed_at ?? undefined,
    authorId: row.author_id ?? undefined,
    commissionBps: row.commission_bps ?? undefined,
    authorShareNaira: row.author_share_naira,
    platformShareNaira: row.platform_share_naira,
    bookTitle: row.book_title ?? undefined,
  };
}

export async function getOrder(ref: string): Promise<OrderRecord | undefined> {
  const { rows } = await query<OrderRow>("SELECT * FROM orders WHERE ref = $1", [ref]);
  return rows[0] && toOrder(rows[0]);
}

export async function listOrders(): Promise<OrderRecord[]> {
  const { rows } = await query<OrderRow>("SELECT * FROM orders ORDER BY COALESCE(paid_at, created_at) DESC");
  return rows.map(toOrder);
}

export async function listSales(opts: { authorId?: string; since?: number } = {}): Promise<OrderRecord[]> {
  const { rows } = await query<OrderRow>(
    `SELECT * FROM orders WHERE paid_at IS NOT NULL
       AND ($1 = '' OR author_id = $1) AND paid_at >= $2
     ORDER BY paid_at DESC`,
    [opts.authorId ?? "", opts.since ?? 0],
  );
  return rows.map(toOrder);
}

let lastPrune = 0;

/** Called when a checkout starts. */
export async function saveCheckout(
  ref: string,
  details: { bookId: string; userId: string; email: string; name: string; amountNaira: number },
): Promise<void> {
  await query(
    `INSERT INTO orders (ref, book_id, user_id, email, name, amount_naira, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (ref) DO UPDATE SET book_id = EXCLUDED.book_id, user_id = EXCLUDED.user_id, email = EXCLUDED.email, name = EXCLUDED.name`,
    [ref, details.bookId, details.userId, details.email, details.name, details.amountNaira, Date.now()],
  );

  // Abandoned checkouts older than 30 days are dropped (at most hourly); paid ones are kept forever.
  if (Date.now() - lastPrune > 60 * 60_000) {
    lastPrune = Date.now();
    await query("DELETE FROM orders WHERE paid_at IS NULL AND created_at < $1", [Date.now() - 30 * 24 * 3600_000]);
  }
}

/**
 * Records the sale and fixes the author/Maekandex split. Idempotent: returns true only the
 * first time, so "you made a sale" emails go out once.
 */
export async function markPaid(ref: string, details: { bookId: string; amountNaira: number }): Promise<boolean> {
  const now = Date.now();
  await query("INSERT INTO orders (ref, book_id, amount_naira, created_at) VALUES ($1,$2,$3,$4) ON CONFLICT (ref) DO NOTHING", [
    ref,
    details.bookId,
    details.amountNaira,
    now,
  ]);
  const { rowCount } = await query(
    "UPDATE orders SET paid_at = $2, book_id = $3, amount_naira = $4 WHERE ref = $1 AND paid_at IS NULL",
    [ref, now, details.bookId, details.amountNaira],
  );
  if (!rowCount) return false;

  // Maekandex's own books (no author) keep 100%; otherwise the author's rate, or the default.
  await query(
    `UPDATE orders o SET
       author_id = b.author_id,
       commission_bps = x.bps,
       author_share_naira = CASE WHEN b.author_id IS NULL THEN 0 ELSE floor(o.amount_naira * (10000 - x.bps) / 10000.0)::int END,
       platform_share_naira = o.amount_naira - CASE WHEN b.author_id IS NULL THEN 0 ELSE floor(o.amount_naira * (10000 - x.bps) / 10000.0)::int END
     FROM books b
     LEFT JOIN author_profiles a ON a.user_id = b.author_id
     CROSS JOIN LATERAL (SELECT CASE WHEN b.author_id IS NULL THEN 10000 ELSE COALESCE(a.commission_bps, $2) END AS bps) x
     WHERE o.ref = $1 AND b.id = o.book_id`,
    [ref, defaultCommissionBps()],
  );
  return true;
}

export async function saveEmailIfMissing(ref: string, email: string): Promise<void> {
  await query("UPDATE orders SET email = $2 WHERE ref = $1 AND (email IS NULL OR email = '')", [ref, email]);
}

export async function markEmailed(ref: string, email: string): Promise<void> {
  await query("UPDATE orders SET emailed_at = $3, email = COALESCE(NULLIF(email, ''), $2) WHERE ref = $1", [
    ref,
    email,
    Date.now(),
  ]);
}

/** Checkouts that were started but not yet confirmed as paid (newest first within the window). */
export async function listPendingRefs(
  minAgeMs: number,
  maxAgeMs: number,
  limit: number,
): Promise<Array<{ ref: string; createdAt: number }>> {
  const now = Date.now();
  const { rows } = await query<{ ref: string; created_at: number }>(
    `SELECT ref, created_at FROM orders
     WHERE paid_at IS NULL AND book_id IS NOT NULL AND created_at BETWEEN $1 AND $2
     ORDER BY created_at DESC LIMIT $3`,
    [now - maxAgeMs, now - minAgeMs, limit],
  );
  return rows.map((r) => ({ ref: r.ref, createdAt: r.created_at }));
}

// ---- Ownership (the reader's library) ------------------------------------------

/** Has this account (or its email, for purchases made before accounts) bought the book? */
export async function ownsBook(userId: string, email: string, bookId: string): Promise<boolean> {
  const { rowCount } = await query(
    `SELECT 1 FROM orders WHERE paid_at IS NOT NULL AND book_id = $3 AND (user_id = $1 OR lower(email) = lower($2)) LIMIT 1`,
    [userId, email, bookId],
  );
  return rowCount > 0;
}

export type LibraryItem = { bookId: string; boughtAt: number; page: number | null; pages: number | null; lastReadAt: number | null };

export async function listLibrary(userId: string, email: string): Promise<LibraryItem[]> {
  const { rows } = await query<{ book_id: string; bought_at: number; page: number | null; pages: number | null; updated_at: number | null }>(
    `SELECT o.book_id, min(o.paid_at) AS bought_at, p.page, p.pages, p.updated_at
     FROM orders o
     LEFT JOIN reading_progress p ON p.book_id = o.book_id AND p.user_id = $1
     WHERE o.paid_at IS NOT NULL AND o.book_id IS NOT NULL AND (o.user_id = $1 OR lower(o.email) = lower($2))
     GROUP BY o.book_id, p.page, p.pages, p.updated_at
     ORDER BY COALESCE(p.updated_at, min(o.paid_at)) DESC`,
    [userId, email],
  );
  return rows.map((r) => ({ bookId: r.book_id, boughtAt: r.bought_at, page: r.page, pages: r.pages, lastReadAt: r.updated_at }));
}

/** Paid sales per day for the last `days` days (for the dashboard charts). */
export async function dailySales(days: number, authorId?: string): Promise<Array<{ day: string; revenue: number; earned: number; copies: number }>> {
  const since = Date.now() - days * 24 * 60 * 60_000;
  const { rows } = await query<{ day: string; revenue: number; earned: number; copies: number }>(
    `SELECT to_char(to_timestamp(paid_at / 1000) AT TIME ZONE 'Africa/Lagos', 'YYYY-MM-DD') AS day,
            sum(amount_naira)::int AS revenue,
            sum(CASE WHEN $2 = '' THEN platform_share_naira ELSE author_share_naira END)::int AS earned,
            count(*)::int AS copies
     FROM orders WHERE paid_at >= $1 AND ($2 = '' OR author_id = $2)
     GROUP BY 1 ORDER BY 1`,
    [since, authorId ?? ""],
  );
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const out: Array<{ day: string; revenue: number; earned: number; copies: number }> = [];
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" });
  for (let i = days - 1; i >= 0; i--) {
    const day = fmt.format(new Date(Date.now() - i * 24 * 60 * 60_000));
    out.push(byDay.get(day) ?? { day, revenue: 0, earned: 0, copies: 0 });
  }
  return out;
}
