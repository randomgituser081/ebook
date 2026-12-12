// Server-only accounts: sign in with a 6-digit code emailed through Lenhub, then a session
// cookie. One account can be a reader, an author and an admin at once.
import { createHash, randomBytes, randomInt, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { query } from "@/lib/db";
import { emailLayout, para } from "@/lib/emailTemplate";
import { isLenhubConfigured, sendEmail } from "@/lib/lenhub";

export const SESSION_COOKIE = "mkx_session";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const CODE_MS = 10 * 60 * 1000;
const MAX_CODE_ATTEMPTS = 5;

export type User = {
  id: string;
  email: string;
  name: string;
  phone: string;
  isAdmin: boolean;
  createdAt: number;
};

/** Who is looking at the page, plus their author status (if they're an author). */
export type Viewer = User & { authorStatus: string | null; authorSlug: string | null };

type UserRow = {
  id: string;
  email: string;
  name: string;
  phone: string;
  is_admin: boolean;
  created_at: number;
};

const toUser = (r: UserRow): User => ({
  id: r.id,
  email: r.email,
  name: r.name,
  phone: r.phone,
  isAdmin: r.is_admin || adminEmails().includes(r.email.toLowerCase()),
  createdAt: r.created_at,
});

/** Emails that are always admins (ADMIN_EMAILS, comma separated). */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: unknown): string | null {
  const email = String(raw ?? "").trim().toLowerCase();
  return EMAIL_PATTERN.test(email) && email.length <= 200 ? email : null;
}

// ---- Codes --------------------------------------------------------------------

/** Creates and emails a sign-in code. Returns the code itself only in development without Lenhub. */
export async function sendLoginCode(email: string): Promise<{ devCode?: string }> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const now = Date.now();
  await query(
    `INSERT INTO login_codes (email, code_hash, expires_at, attempts, created_at) VALUES ($1,$2,$3,0,$4)
     ON CONFLICT (email) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
       attempts = 0, created_at = EXCLUDED.created_at`,
    [email, sha(`${email}:${code}`), now + CODE_MS, now],
  );

  if (!isLenhubConfigured && process.env.NODE_ENV !== "production") {
    console.log(`[auth] sign-in code for ${email}: ${code} (Lenhub not configured — development only)`);
    return { devCode: code };
  }

  await sendEmail({
    recipient: email,
    subject: `${code} is your Maekandex Bookstore code`,
    greetings: "Hello",
    message: emailLayout(
      para("Use this code to sign in to Maekandex Bookstore:") +
        `<p style="font-size:34px;letter-spacing:10px;font-weight:900;color:#5b2a4a;margin:22px 0">${code}</p>` +
        para("It expires in 10 minutes. If you didn't ask for it, you can ignore this email.", true),
    ),
  });
  return {};
}

export type CodeCheck = "ok" | "wrong" | "expired" | "locked";

export async function checkLoginCode(email: string, code: string): Promise<CodeCheck> {
  const { rows } = await query<{ code_hash: string; expires_at: number; attempts: number }>(
    "UPDATE login_codes SET attempts = attempts + 1 WHERE email = $1 RETURNING code_hash, expires_at, attempts",
    [email],
  );
  const row = rows[0];
  if (!row) return "expired";
  if (row.attempts > MAX_CODE_ATTEMPTS) return "locked";
  if (Date.now() > row.expires_at) return "expired";
  const expected = Buffer.from(row.code_hash);
  const actual = Buffer.from(sha(`${email}:${code.replace(/\D/g, "")}`));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return "wrong";
  await query("DELETE FROM login_codes WHERE email = $1", [email]);
  return "ok";
}

// ---- Users --------------------------------------------------------------------

export async function findOrCreateUser(email: string, name?: string): Promise<User> {
  const id = randomBytes(8).toString("hex");
  const { rows } = await query<UserRow>(
    `INSERT INTO users (id, email, name, created_at, last_login_at) VALUES ($1, $2, $3, $4, $4)
     ON CONFLICT ((lower(email))) DO UPDATE SET last_login_at = EXCLUDED.last_login_at,
       name = CASE WHEN users.name = '' THEN EXCLUDED.name ELSE users.name END
     RETURNING *`,
    [id, email, (name ?? "").trim().slice(0, 120), Date.now()],
  );
  const user = toUser(rows[0]);
  // Purchases made before accounts existed (or before signing in) join this account by email.
  await query("UPDATE orders SET user_id = $1 WHERE user_id IS NULL AND lower(email) = lower($2)", [user.id, email]);
  return user;
}

export async function getUser(id: string): Promise<User | null> {
  const { rows } = await query<UserRow>("SELECT * FROM users WHERE id = $1", [id]);
  return rows[0] ? toUser(rows[0]) : null;
}

export async function updateUser(id: string, input: { name: string; phone: string }): Promise<void> {
  await query("UPDATE users SET name = $2, phone = $3 WHERE id = $1", [id, input.name.slice(0, 120), input.phone.slice(0, 40)]);
}

export async function listUsers(search = ""): Promise<Array<User & { purchases: number; lastLoginAt: number | null }>> {
  const { rows } = await query<UserRow & { purchases: number; last_login_at: number | null }>(
    `SELECT u.*, (SELECT count(*)::int FROM orders o WHERE o.user_id = u.id AND o.paid_at IS NOT NULL) AS purchases
     FROM users u
     WHERE $1 = '' OR u.email ILIKE '%' || $1 || '%' OR u.name ILIKE '%' || $1 || '%'
     ORDER BY u.created_at DESC LIMIT 300`,
    [search.trim()],
  );
  return rows.map((r) => ({ ...toUser(r), purchases: r.purchases, lastLoginAt: r.last_login_at }));
}

export async function setAdmin(userId: string, isAdmin: boolean): Promise<void> {
  await query("UPDATE users SET is_admin = $2 WHERE id = $1", [userId, isAdmin]);
}

// ---- Sessions -----------------------------------------------------------------

export async function startSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  const ua = ((await headers()).get("user-agent") ?? "").slice(0, 300);
  await query("INSERT INTO sessions (token_hash, user_id, created_at, expires_at, user_agent) VALUES ($1,$2,$3,$4,$5)", [
    sha(token),
    userId,
    now,
    now + SESSION_MS,
    ua,
  ]);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
  // Housekeeping now and then.
  if (Math.random() < 0.05) await query("DELETE FROM sessions WHERE expires_at < $1", [now]);
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [sha(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function endAllSessions(userId: string): Promise<void> {
  await query("DELETE FROM sessions WHERE user_id = $1", [userId]);
}

/** The signed-in person (cached per request), or null. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { rows } = await query<UserRow & { author_status: string | null; author_slug: string | null }>(
    `SELECT u.*, a.status AS author_status, a.slug AS author_slug
     FROM sessions s JOIN users u ON u.id = s.user_id
     LEFT JOIN author_profiles a ON a.user_id = u.id
     WHERE s.token_hash = $1 AND s.expires_at > $2`,
    [sha(token), Date.now()],
  );
  const row = rows[0];
  if (!row) return null;
  return { ...toUser(row), authorStatus: row.author_status, authorSlug: row.author_slug };
});

/** Small, serialisable summary for client components (header menu). */
export type ViewerSummary = {
  name: string;
  email: string;
  isAdmin: boolean;
  authorStatus: string | null;
};

export function summarize(viewer: Viewer | null, passwordAdmin = false): ViewerSummary | null {
  if (!viewer) return passwordAdmin ? { name: "Admin", email: "", isAdmin: true, authorStatus: null } : null;
  return { name: viewer.name, email: viewer.email, isAdmin: viewer.isAdmin, authorStatus: viewer.authorStatus };
}
