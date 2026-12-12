import { fail, isResponse, ok, requireViewer } from "@/lib/api";
import { isNombaServerConfigured, lookupAccountName } from "@/lib/nomba";
import { allow } from "@/lib/rateLimit";

export const runtime = "nodejs";

// Asks the bank for the account holder's name so the author can confirm it's theirs.
export async function POST(req: Request) {
  const viewer = await requireViewer();
  if (isResponse(viewer)) return viewer;
  if (!allow(`resolve:${viewer.id}`, 20, 60 * 60_000)) return fail("Too many lookups. Try again later.", 429);
  const body = await req.json().catch(() => null);
  const bankCode = String(body?.bankCode ?? "").trim();
  const accountNumber = String(body?.accountNumber ?? "").replace(/\D/g, "");
  if (!bankCode || accountNumber.length !== 10) return fail("Enter your 10-digit account number and pick your bank.");
  if (!isNombaServerConfigured) return ok({ accountName: null, manual: true });
  const accountName = await lookupAccountName(bankCode, accountNumber);
  if (!accountName) return fail("We couldn't find that account. Check the number and the bank.", 404);
  return ok({ accountName });
}
