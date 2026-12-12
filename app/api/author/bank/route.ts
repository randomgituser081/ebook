import { fail, isResponse, ok, requireAuthor } from "@/lib/api";
import { saveBank } from "@/lib/authors";
import { isNombaServerConfigured, listBanks, lookupAccountName } from "@/lib/nomba";

export const runtime = "nodejs";

// Words in a name, for a loose "is this the same person" check (order and middle names vary).
const words = (s: string) => new Set(s.toUpperCase().replace(/[^A-Z\s]/g, " ").split(/\s+/).filter((w) => w.length > 1));

// Step 3: the bank account payouts go to. The name always comes from the bank, never the browser,
// and it has to match the author's legal name.
export async function POST(req: Request) {
  const auth = await requireAuthor();
  if (isResponse(auth)) return auth;
  const body = await req.json().catch(() => null);
  const bankCode = String(body?.bankCode ?? "").trim();
  let bankName = String(body?.bankName ?? "").trim();
  const accountNumber = String(body?.accountNumber ?? "").replace(/\D/g, "");
  if (!bankCode || accountNumber.length !== 10) return fail("Enter your 10-digit account number and pick your bank.");

  let accountName: string | null;
  if (isNombaServerConfigured) {
    accountName = await lookupAccountName(bankCode, accountNumber);
    if (!accountName) return fail("We couldn't confirm that account with the bank. Check the details.", 404);
    bankName = (await listBanks().catch(() => [])).find((b) => b.code === bankCode)?.name ?? bankName;
  } else {
    if (process.env.NODE_ENV === "production") return fail("Bank checks are unavailable right now. Please try later.", 503);
    accountName = String(body?.accountName ?? "").trim() || auth.profile.legalName; // development only
  }

  const legal = words(auth.profile.legalName);
  const shared = [...words(accountName)].filter((w) => legal.has(w)).length;
  if (shared < 2 && !(legal.size === 1 && shared === 1)) {
    return fail(
      `This account belongs to "${accountName}", which doesn't match your legal name (${auth.profile.legalName}). Payouts can only go to an account in your own name.`,
    );
  }

  await saveBank(auth.viewer.id, { bankCode, bankName, accountNumber, accountName });
  return ok({ accountName });
}
