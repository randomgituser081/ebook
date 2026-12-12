// Server-only author accounts: profile, identity check (done by hand by an admin), payout bank
// account, the signed copyright indemnity, and the admin's review decision.
import { query } from "@/lib/db";
import { AGREEMENT_VERSION } from "@/lib/agreement";

export type AuthorStatus = "draft" | "pending" | "approved" | "rejected" | "suspended";
export type IdType = "passport" | "nin" | "national_id";

export const ID_TYPE_LABEL: Record<IdType, string> = {
  passport: "International passport",
  nin: "NIN slip",
  national_id: "National ID card",
};

export const AUTHOR_STATUS_LABEL: Record<AuthorStatus, string> = {
  draft: "Setting up",
  pending: "Awaiting ID check",
  approved: "Approved",
  rejected: "Changes needed",
  suspended: "Suspended",
};

/** Maekandex's share of each sale, in basis points (2000 = 20%). */
export function defaultCommissionBps(): number {
  const percent = Number(process.env.COMMISSION_PERCENT);
  return Number.isFinite(percent) && percent >= 0 && percent <= 100 ? Math.round(percent * 100) : 2000;
}

export type AuthorProfile = {
  userId: string;
  email: string;
  slug: string;
  penName: string;
  legalName: string;
  bio: string;
  phone: string;
  status: AuthorStatus;
  reviewNote: string;
  reviewedAt: number | null;
  reviewedBy: string | null;
  submittedAt: number | null;
  idType: IdType | null;
  idNumber: string | null;
  idUploadedAt: number | null;
  hasIdBack: boolean;
  bankCode: string | null;
  bankName: string | null;
  accountNumber: string | null;
  accountName: string | null;
  bankUpdatedAt: number | null;
  agreementVersion: string | null;
  agreementName: string | null;
  agreementAt: number | null;
  agreementIp: string | null;
  commissionBps: number;
  customCommission: boolean;
  payoutsPaused: boolean;
  createdAt: number;
};

type Row = {
  user_id: string;
  email: string;
  slug: string;
  pen_name: string;
  legal_name: string;
  bio: string;
  phone: string;
  status: AuthorStatus;
  review_note: string;
  reviewed_at: number | null;
  reviewed_by: string | null;
  submitted_at: number | null;
  id_type: IdType | null;
  id_number: string | null;
  id_uploaded_at: number | null;
  has_id_back: boolean;
  bank_code: string | null;
  bank_name: string | null;
  account_number: string | null;
  account_name: string | null;
  bank_updated_at: number | null;
  agreement_version: string | null;
  agreement_name: string | null;
  agreement_at: number | null;
  agreement_ip: string | null;
  commission_bps: number | null;
  payouts_paused: boolean;
  created_at: number;
};

const SELECT = `
  SELECT a.*, u.email, EXISTS (SELECT 1 FROM author_documents d WHERE d.user_id = a.user_id AND d.back IS NOT NULL) AS has_id_back
  FROM author_profiles a JOIN users u ON u.id = a.user_id`;

function toProfile(r: Row): AuthorProfile {
  return {
    userId: r.user_id,
    email: r.email,
    slug: r.slug,
    penName: r.pen_name,
    legalName: r.legal_name,
    bio: r.bio,
    phone: r.phone,
    status: r.status,
    reviewNote: r.review_note,
    reviewedAt: r.reviewed_at,
    reviewedBy: r.reviewed_by,
    submittedAt: r.submitted_at,
    idType: r.id_type,
    idNumber: r.id_number,
    idUploadedAt: r.id_uploaded_at,
    hasIdBack: r.has_id_back,
    bankCode: r.bank_code,
    bankName: r.bank_name,
    accountNumber: r.account_number,
    accountName: r.account_name,
    bankUpdatedAt: r.bank_updated_at,
    agreementVersion: r.agreement_version,
    agreementName: r.agreement_name,
    agreementAt: r.agreement_at,
    agreementIp: r.agreement_ip,
    commissionBps: r.commission_bps ?? defaultCommissionBps(),
    customCommission: r.commission_bps !== null,
    payoutsPaused: r.payouts_paused,
    createdAt: r.created_at,
  };
}

export async function getAuthorProfile(userId: string): Promise<AuthorProfile | null> {
  const { rows } = await query<Row>(`${SELECT} WHERE a.user_id = $1`, [userId]);
  return rows[0] ? toProfile(rows[0]) : null;
}

export async function getAuthorBySlug(slug: string): Promise<AuthorProfile | null> {
  const { rows } = await query<Row>(`${SELECT} WHERE a.slug = $1`, [slug]);
  return rows[0] ? toProfile(rows[0]) : null;
}

export type AuthorListItem = AuthorProfile & { books: number; sales: number; earnedNaira: number };

export async function listAuthors(status?: string): Promise<AuthorListItem[]> {
  const { rows } = await query<Row & { books: number; sales: number; earned: number }>(
    `SELECT x.*,
       (SELECT count(*)::int FROM books b WHERE b.author_id = x.user_id) AS books,
       (SELECT count(*)::int FROM orders o WHERE o.author_id = x.user_id AND o.paid_at IS NOT NULL) AS sales,
       (SELECT COALESCE(sum(author_share_naira), 0)::int FROM orders o WHERE o.author_id = x.user_id AND o.paid_at IS NOT NULL) AS earned
     FROM (${SELECT}) x
     WHERE $1 = '' OR x.status = $1
     ORDER BY (x.status = 'pending') DESC, COALESCE(x.submitted_at, x.created_at) DESC`,
    [status ?? ""],
  );
  return rows.map((r) => ({ ...toProfile(r), books: r.books, sales: r.sales, earnedNaira: r.earned }));
}

export async function countAuthorsByStatus(): Promise<Record<string, number>> {
  const { rows } = await query<{ status: string; n: number }>(
    "SELECT status, count(*)::int AS n FROM author_profiles GROUP BY status",
  );
  return Object.fromEntries(rows.map((r) => [r.status, r.n]));
}

// ---- Onboarding steps -------------------------------------------------------------

export type Steps = { profile: boolean; identity: boolean; bank: boolean; agreement: boolean };

export function onboardingSteps(p: AuthorProfile | null): Steps {
  return {
    profile: Boolean(p && p.penName && p.legalName),
    identity: Boolean(p?.idType && p.idNumber && p.idUploadedAt),
    bank: Boolean(p?.accountNumber && p.accountName && p.bankCode),
    agreement: p?.agreementVersion === AGREEMENT_VERSION,
  };
}

/** Identity can be changed only until the account is approved (then it's locked; contact support). */
export const identityLocked = (p: AuthorProfile | null) => p?.status === "approved" || p?.status === "suspended";

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "author";
}

async function uniqueSlug(name: string, userId: string): Promise<string> {
  const base = slugify(name);
  const { rows } = await query<{ slug: string }>(
    "SELECT slug FROM author_profiles WHERE (slug = $1 OR slug LIKE $1 || '-%') AND user_id <> $2",
    [base, userId],
  );
  const taken = new Set(rows.map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function saveAuthorProfile(
  userId: string,
  input: { penName: string; legalName: string; bio: string; phone: string },
): Promise<void> {
  const existing = await getAuthorProfile(userId);
  const now = Date.now();
  const slug = existing && existing.penName === input.penName ? existing.slug : await uniqueSlug(input.penName, userId);
  // Once approved, the legal name is tied to the checked ID and the bank account, so it can't change here.
  const legalName = identityLocked(existing) ? existing!.legalName : input.legalName;
  await query(
    `INSERT INTO author_profiles (user_id, slug, pen_name, legal_name, bio, phone, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$7)
     ON CONFLICT (user_id) DO UPDATE SET slug=$2, pen_name=$3, legal_name=$4, bio=$5, phone=$6, updated_at=$7`,
    [userId, slug, input.penName, legalName, input.bio, input.phone, now],
  );
  // Keep the byline on the author's books in step with their pen name.
  await query("UPDATE books SET author = $2 WHERE author_id = $1", [userId, input.penName]);
}

export async function saveIdentity(
  userId: string,
  input: {
    idType: IdType;
    idNumber: string;
    front: { data: Buffer; type: string };
    back?: { data: Buffer; type: string } | null;
  },
): Promise<void> {
  const now = Date.now();
  await query(
    `INSERT INTO author_documents (user_id, front, front_type, back, back_type) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (user_id) DO UPDATE SET front=$2, front_type=$3, back=$4, back_type=$5`,
    [userId, input.front.data, input.front.type, input.back?.data ?? null, input.back?.type ?? null],
  );
  await query(
    `UPDATE author_profiles SET id_type=$2, id_number=$3, id_uploaded_at=$4, updated_at=$4,
       status = CASE WHEN status = 'rejected' THEN 'draft' ELSE status END
     WHERE user_id=$1`,
    [userId, input.idType, input.idNumber, now],
  );
}

export async function getIdDocument(userId: string, side: "front" | "back"): Promise<{ data: Buffer; type: string } | null> {
  const { rows } = await query<{ data: Buffer | null; type: string | null }>(
    side === "back"
      ? "SELECT back AS data, back_type AS type FROM author_documents WHERE user_id = $1"
      : "SELECT front AS data, front_type AS type FROM author_documents WHERE user_id = $1",
    [userId],
  );
  return rows[0]?.data ? { data: rows[0].data, type: rows[0].type ?? "application/octet-stream" } : null;
}

export async function saveBank(
  userId: string,
  input: { bankCode: string; bankName: string; accountNumber: string; accountName: string },
): Promise<void> {
  await query(
    `UPDATE author_profiles SET bank_code=$2, bank_name=$3, account_number=$4, account_name=$5, bank_updated_at=$6, updated_at=$6
     WHERE user_id=$1`,
    [userId, input.bankCode, input.bankName, input.accountNumber, input.accountName, Date.now()],
  );
}

export async function signAgreement(userId: string, input: { name: string; ip: string; ua: string }): Promise<void> {
  await query(
    `UPDATE author_profiles SET agreement_version=$2, agreement_name=$3, agreement_at=$4, agreement_ip=$5, agreement_ua=$6, updated_at=$4
     WHERE user_id=$1`,
    [userId, AGREEMENT_VERSION, input.name, Date.now(), input.ip, input.ua.slice(0, 300)],
  );
}

export async function submitForReview(userId: string): Promise<void> {
  await query(
    "UPDATE author_profiles SET status='pending', submitted_at=$2, updated_at=$2 WHERE user_id=$1 AND status IN ('draft','rejected')",
    [userId, Date.now()],
  );
}

export async function reviewAuthor(
  userId: string,
  status: Extract<AuthorStatus, "approved" | "rejected" | "suspended">,
  note: string,
  actor: string,
): Promise<void> {
  const now = Date.now();
  await query(
    "UPDATE author_profiles SET status=$2, review_note=$3, reviewed_at=$4, reviewed_by=$5, updated_at=$4 WHERE user_id=$1",
    [userId, status, note, now, actor],
  );
  const { loadCatalogue } = await import("@/lib/books");
  await loadCatalogue(); // a suspended author's books leave the store straight away
}

export async function setAuthorMoney(userId: string, input: { commissionBps: number | null; payoutsPaused: boolean }): Promise<void> {
  await query("UPDATE author_profiles SET commission_bps=$2, payouts_paused=$3, updated_at=$4 WHERE user_id=$1", [
    userId,
    input.commissionBps,
    input.payoutsPaused,
    Date.now(),
  ]);
}
