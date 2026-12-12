import { normalizeEmail, sendLoginCode } from "@/lib/auth";
import { fail, ok, requestIp } from "@/lib/api";
import { allow } from "@/lib/rateLimit";

export const runtime = "nodejs";

// Step 1 of signing in: email a 6-digit code.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(body?.email);
  if (!email) return fail("Please enter a valid email address.");

  if (!allow(`code-ip:${requestIp(req)}`, 15, 60 * 60_000) || !allow(`code-email:${email}`, 5, 60 * 60_000)) {
    return fail("Too many codes requested. Please wait a few minutes and try again.", 429);
  }

  try {
    const { devCode } = await sendLoginCode(email);
    return ok(devCode ? { devCode } : {});
  } catch (error) {
    console.error("[auth] sending code failed:", error);
    return fail("We couldn't send the code right now. Please try again in a minute.", 502);
  }
}
