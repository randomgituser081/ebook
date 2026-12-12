import { checkLoginCode, findOrCreateUser, normalizeEmail, startSession } from "@/lib/auth";
import { fail, ok, requestIp } from "@/lib/api";
import { allow } from "@/lib/rateLimit";

export const runtime = "nodejs";

const MESSAGES = {
  wrong: "That code isn't right. Check the latest email and try again.",
  expired: "That code has expired. Ask for a new one.",
  locked: "Too many wrong tries. Ask for a new code.",
};

// Step 2 of signing in: check the code, create the account if it's new, start a session.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  const code = String(body?.code ?? "").replace(/\D/g, "");
  if (!email || code.length !== 6) return fail("Enter the 6-digit code from your email.");
  if (!allow(`verify-ip:${requestIp(req)}`, 30, 15 * 60_000)) return fail("Too many attempts. Please wait a little.", 429);

  const result = await checkLoginCode(email, code);
  if (result !== "ok") return fail(MESSAGES[result], 401);

  const user = await findOrCreateUser(email, String(body?.name ?? ""));
  await startSession(user.id);
  return ok({ needsName: !user.name });
}
