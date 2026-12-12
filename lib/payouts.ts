// Server-only author payouts. Each sale credits the author's share (fixed on the order). After a
// holding period the money becomes "available" and is sent to the author's bank through Nomba:
// automatically on a schedule, or straight away when the author taps "Withdraw".
//
// Safety:
//  - Nothing is sent unless PAYOUTS_ENABLED=true.
//  - The amount is worked out and the payout row written inside one transaction holding a
//    per-author lock, so two triggers can never pay the same money twice.
//  - A transfer with no clear answer stays "processing" and is re-checked with Nomba — never re-sent.
//  - Payouts wait 24 hours after the bank account changes (protects against account takeover).
import { randomBytes } from "crypto";
import { query, withTransaction } from "@/lib/db";
import { getAuthorProfile } from "@/lib/authors";
import { checkTransfer, isNombaServerConfigured, sendTransfer } from "@/lib/nomba";
import { notify } from "@/lib/notify";

const DAY = 24 * 60 * 60_000;
export const HOLD_DAYS = Number(process.env.PAYOUT_HOLD_DAYS ?? 3) || 0;
export const MIN_PAYOUT = Number(process.env.PAYOUT_MIN_NAIRA) || 1000;
const INTERVAL_HOURS = Number(process.env.PAYOUT_INTERVAL_HOURS) || 24;
const BANK_COOLDOWN_MS = DAY;

export const payoutsEnabled = () => process.env.PAYOUTS_ENABLED === "true" && isNombaServerConfigured;

export type PayoutStatus = "processing" | "paid" | "failed";

export type Payout = {
  id: string;
  authorId: string;
  amountNaira: number;
  status: PayoutStatus;
  bankName: string;
  accountNumber: string;
  accountName: string;
  reference: string;
  failure: string;
  trigger: string;
  createdAt: number;
  paidAt: number | null;
  authorName?: string;
  authorEmail?: string;
};

type Row = {
  id: string;
  author_id: string;
  amount_naira: number;
  status: PayoutStatus;
  bank_name: string;
  account_number: string;
  account_name: string;
  reference: string;
  failure: string;
  trigger: string;
  created_at: number;
  paid_at: number | null;
  pen_name?: string;
  email?: string;
};

const toPayout = (r: Row): Payout => ({
  id: r.id,
  authorId: r.author_id,
  amountNaira: r.amount_naira,
  status: r.status,
  bankName: r.bank_name,
  accountNumber: r.account_number,
  accountName: r.account_name,
  reference: r.reference,
  failure: r.failure,
  trigger: r.trigger,
  createdAt: r.created_at,
  paidAt: r.paid_at,
  authorName: r.pen_name,
  authorEmail: r.email,
});

export type Balance = {
  /** All-time author earnings. */
  earned: number;
  /** Paid out or on its way. */
  paidOut: number;
  /** Ready to withdraw now. */
  available: number;
  /** Earned but still inside the holding period. */
  held: number;
  /** When the next held money becomes available (ms), if any. */
  nextReleaseAt: number | null;
};

type Q = { query: (text: string, params: unknown[]) => Promise<{ rows: unknown[] }> };

async function balanceWith(db: Q, authorId: string): Promise<Balance> {
  const cutoff = Date.now() - HOLD_DAYS * DAY;
  const { rows } = await db.query(
    `SELECT
       COALESCE((SELECT sum(author_share_naira) FROM orders WHERE author_id = $1 AND paid_at IS NOT NULL), 0)::int AS earned,
       COALESCE((SELECT sum(author_share_naira) FROM orders WHERE author_id = $1 AND paid_at IS NOT NULL AND paid_at <= $2), 0)::int AS matured,
       COALESCE((SELECT sum(amount_naira) FROM payouts WHERE author_id = $1 AND status IN ('processing','paid')), 0)::int AS committed,
       (SELECT min(paid_at) FROM orders WHERE author_id = $1 AND paid_at > $2 AND author_share_naira > 0) AS next_paid`,
    [authorId, cutoff],
  );
  const r = rows[0] as { earned: number; matured: number; committed: number; next_paid: number | null };
  const available = Math.max(0, r.matured - r.committed);
  return {
    earned: r.earned,
    paidOut: r.committed,
    available,
    held: Math.max(0, r.earned - r.committed - available),
    nextReleaseAt: r.next_paid ? Number(r.next_paid) + HOLD_DAYS * DAY : null,
  };
}

export function getBalance(authorId: string): Promise<Balance> {
  return balanceWith({ query: (t, p) => query(t, p) }, authorId);
}

export async function listPayouts(opts: { authorId?: string; status?: string } = {}): Promise<Payout[]> {
  const { rows } = await query<Row>(
    `SELECT p.*, a.pen_name, u.email FROM payouts p
     LEFT JOIN author_profiles a ON a.user_id = p.author_id
     LEFT JOIN users u ON u.id = p.author_id
     WHERE ($1 = '' OR p.author_id = $1) AND ($2 = '' OR p.status = $2)
     ORDER BY p.created_at DESC LIMIT 500`,
    [opts.authorId ?? "", opts.status ?? ""],
  );
  return rows.map(toPayout);
}

/** Why this author can't be paid right now (null = they can). */
export async function payoutBlocker(authorId: string): Promise<string | null> {
  if (!payoutsEnabled()) return "Payouts aren't switched on yet. Your earnings are safe and will be sent once they are.";
  const p = await getAuthorProfile(authorId);
  if (!p || p.status !== "approved") return "Your author account needs to be approved first.";
  if (p.payoutsPaused) return "Payouts to your account are on hold. Please contact Maekandex.";
  if (!p.bankCode || !p.accountNumber || !p.accountName) return "Add your bank account first.";
  if (p.bankUpdatedAt && Date.now() - p.bankUpdatedAt < BANK_COOLDOWN_MS) {
    return "For your security, payouts start 24 hours after your bank details change.";
  }
  return null;
}

export type PayoutAttempt = { ok: true; payout: Payout } | { ok: false; message: string };

/** Pays out everything available for one author, if allowed. */
export async function payAuthor(authorId: string, trigger: "auto" | "author" | "admin"): Promise<PayoutAttempt> {
  const blocker = await payoutBlocker(authorId);
  if (blocker) return { ok: false, message: blocker };
  const profile = (await getAuthorProfile(authorId))!;

  // Decide the amount and record the payout atomically (per-author lock).
  const created = await withTransaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`mkx-payout:${authorId}`]);
    const busy = await client.query("SELECT 1 FROM payouts WHERE author_id = $1 AND status = 'processing' LIMIT 1", [authorId]);
    if (busy.rowCount) return { error: "A payout is already on its way. Please wait for it to finish." };
    const balance = await balanceWith(client as unknown as Q, authorId);
    if (balance.available < MIN_PAYOUT) {
      return { error: `You can withdraw once at least ₦${MIN_PAYOUT.toLocaleString("en-NG")} is available.` };
    }
    const now = Date.now();
    const id = randomBytes(6).toString("hex");
    const row: Row = {
      id,
      author_id: authorId,
      amount_naira: balance.available,
      status: "processing",
      bank_name: profile.bankName ?? "",
      account_number: profile.accountNumber!,
      account_name: profile.accountName!,
      reference: `MKX-PO-${id.toUpperCase()}`,
      failure: "",
      trigger,
      created_at: now,
      paid_at: null,
    };
    await client.query(
      `INSERT INTO payouts (id, author_id, amount_naira, status, bank_name, account_number, account_name, reference, trigger, created_at, updated_at)
       VALUES ($1,$2,$3,'processing',$4,$5,$6,$7,$8,$9,$9)`,
      [id, authorId, row.amount_naira, row.bank_name, row.account_number, row.account_name, row.reference, trigger, now],
    );
    return { row };
  });
  if ("error" in created) return { ok: false, message: created.error! };

  const row = created.row;
  const outcome = await sendTransfer({
    amountNaira: row.amount_naira,
    bankCode: profile.bankCode!,
    accountNumber: row.account_number,
    accountName: row.account_name,
    reference: row.reference,
    narration: "Maekandex Bookstore earnings",
  });
  const payout = await applyOutcome(row.id, outcome, profile.email);
  return { ok: true, payout: payout ?? toPayout(row) };
}

async function applyOutcome(
  id: string,
  outcome: Awaited<ReturnType<typeof sendTransfer>>,
  authorEmail: string,
): Promise<Payout | null> {
  const now = Date.now();
  const { rows } =
    outcome.state === "paid"
      ? await query<Row>(
          "UPDATE payouts SET status='paid', paid_at=$2, updated_at=$2, failure='' WHERE id=$1 AND status='processing' RETURNING *",
          [id, now],
        )
      : outcome.state === "failed"
        ? await query<Row>(
            "UPDATE payouts SET status='failed', failure=$2, updated_at=$3 WHERE id=$1 AND status='processing' RETURNING *",
            [id, outcome.message.slice(0, 300), now],
          )
        : await query<Row>("UPDATE payouts SET failure=$2, updated_at=$3 WHERE id=$1 AND status='processing' RETURNING *", [
            id,
            outcome.message.slice(0, 300),
            now,
          ]);
  const row = rows[0];
  if (!row) return null;
  if (outcome.state === "paid") void notify.payoutSent(authorEmail, row.amount_naira, row.bank_name, row.account_number);
  if (outcome.state === "failed") void notify.payoutFailed(authorEmail, row.amount_naira, outcome.message);
  return toPayout(row);
}

/** Re-checks transfers still marked "processing" (older than two minutes). */
export async function checkProcessingPayouts(): Promise<void> {
  const { rows } = await query<Row & { email: string }>(
    `SELECT p.*, u.email FROM payouts p JOIN users u ON u.id = p.author_id
     WHERE p.status = 'processing' AND p.updated_at < $1 ORDER BY p.created_at LIMIT 20`,
    [Date.now() - 2 * 60_000],
  );
  for (const row of rows) {
    const outcome = await checkTransfer(row.reference);
    await applyOutcome(row.id, outcome, row.email);
  }
}

/** Pays every eligible author. Runs at most once per PAYOUT_INTERVAL_HOURS across all servers. */
export async function runScheduledPayouts(): Promise<number> {
  if (!payoutsEnabled()) return 0;
  const now = Date.now();
  const claimed = await query(
    `INSERT INTO app_state (key, value) VALUES ('payouts_last_run', $1)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value WHERE app_state.value::bigint < $2`,
    [String(now), now - INTERVAL_HOURS * 60 * 60_000],
  );
  if (!claimed.rowCount) return 0;
  return payAllAuthors("auto");
}

export async function payAllAuthors(trigger: "auto" | "admin"): Promise<number> {
  const { rows } = await query<{ user_id: string }>(
    "SELECT user_id FROM author_profiles WHERE status = 'approved' AND NOT payouts_paused AND account_number IS NOT NULL",
  );
  let sent = 0;
  for (const { user_id } of rows) {
    try {
      const result = await payAuthor(user_id, trigger);
      if (result.ok) sent++;
    } catch (error) {
      console.warn(`[payouts] author ${user_id}:`, (error as Error).message);
    }
  }
  if (sent) console.log(`[payouts] started ${sent} payout(s)`);
  return sent;
}

/** Admin override after checking the Nomba dashboard by hand. */
export async function settlePayoutManually(id: string, state: "paid" | "failed", note: string): Promise<void> {
  const { rows } = await query<{ email: string }>(
    "SELECT u.email FROM payouts p JOIN users u ON u.id = p.author_id WHERE p.id = $1",
    [id],
  );
  if (!rows[0]) return;
  await applyOutcome(id, state === "paid" ? { state: "paid" } : { state: "failed", message: note || "Marked failed by admin" }, rows[0].email);
}

/** Platform totals for the admin dashboard. */
export async function payoutTotals(): Promise<{ owed: number; paid: number; processing: number }> {
  const { rows } = await query<{ owed: number; paid: number; processing: number }>(
    `SELECT
       (COALESCE((SELECT sum(author_share_naira) FROM orders WHERE paid_at IS NOT NULL AND author_id IS NOT NULL), 0)
        - COALESCE((SELECT sum(amount_naira) FROM payouts WHERE status IN ('processing','paid')), 0))::int AS owed,
       COALESCE((SELECT sum(amount_naira) FROM payouts WHERE status = 'paid'), 0)::int AS paid,
       COALESCE((SELECT sum(amount_naira) FROM payouts WHERE status = 'processing'), 0)::int AS processing`,
  );
  return rows[0];
}
