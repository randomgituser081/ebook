import { fail, isResponse, ok, requireAdmin } from "@/lib/api";
import { checkProcessingPayouts, payAllAuthors, payoutsEnabled, settlePayoutManually } from "@/lib/payouts";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (isResponse(admin)) return admin;
  const body = await req.json().catch(() => null);
  switch (body?.action) {
    case "run-all":
      if (!payoutsEnabled()) return fail("Payouts are off. Set PAYOUTS_ENABLED=true (and the Nomba keys) to send money.");
      return ok({ started: await payAllAuthors("admin") });
    case "check":
      await checkProcessingPayouts();
      return ok();
    case "mark-paid":
    case "mark-failed":
      if (!body?.id) return fail("Which payout?");
      await settlePayoutManually(String(body.id), body.action === "mark-paid" ? "paid" : "failed", String(body?.note ?? ""));
      return ok();
    default:
      return fail("Unknown action.");
  }
}
