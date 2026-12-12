import { fail, isResponse, ok, requireAuthor } from "@/lib/api";
import { payAuthor } from "@/lib/payouts";
import { allow } from "@/lib/rateLimit";

export const runtime = "nodejs";

// "Withdraw now": sends everything available to the author's bank.
export async function POST() {
  const auth = await requireAuthor({ approved: true });
  if (isResponse(auth)) return auth;
  if (!allow(`withdraw:${auth.viewer.id}`, 5, 60 * 60_000)) return fail("Too many tries. Please wait a while.", 429);
  const result = await payAuthor(auth.viewer.id, "author");
  if (!result.ok) return fail(result.message);
  return ok({ status: result.payout.status, amount: result.payout.amountNaira });
}
