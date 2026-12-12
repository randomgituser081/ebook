import { adminActor } from "@/lib/adminAuth";
import { fail, isResponse, ok, requireAdmin } from "@/lib/api";
import { getAuthorProfile, onboardingSteps, reviewAuthor, setAuthorMoney } from "@/lib/authors";
import { notify } from "@/lib/notify";
import { payAuthor } from "@/lib/payouts";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (isResponse(admin)) return admin;
  const profile = await getAuthorProfile((await params).id);
  if (!profile) return fail("Author not found.", 404);
  const body = await req.json().catch(() => null);
  const action = String(body?.action ?? "");
  const note = String(body?.note ?? "").trim().slice(0, 1000);

  switch (action) {
    case "approve": {
      const steps = onboardingSteps(profile);
      if (!steps.identity || !steps.bank || !steps.agreement) return fail("This author hasn't finished signing up yet.");
      await reviewAuthor(profile.userId, "approved", note, await adminActor());
      void notify.authorDecision(profile.email, true, note);
      return ok();
    }
    case "reject":
      if (!note) return fail("Tell the author what's wrong so they can fix it.");
      await reviewAuthor(profile.userId, "rejected", note, await adminActor());
      void notify.authorDecision(profile.email, false, note);
      return ok();
    case "suspend":
      if (!note) return fail("Add a reason for the record.");
      await reviewAuthor(profile.userId, "suspended", note, await adminActor());
      return ok();
    case "reinstate":
      await reviewAuthor(profile.userId, "approved", note, await adminActor());
      return ok();
    case "money": {
      const raw = body?.commissionPercent;
      let bps: number | null = null;
      if (raw !== null && raw !== "" && raw !== undefined) {
        const percent = Number(raw);
        if (!(percent >= 0 && percent <= 100)) return fail("Commission must be between 0 and 100%.");
        bps = Math.round(percent * 100);
      }
      await setAuthorMoney(profile.userId, { commissionBps: bps, payoutsPaused: Boolean(body?.payoutsPaused) });
      return ok();
    }
    case "pay": {
      const result = await payAuthor(profile.userId, "admin");
      return result.ok ? ok({ status: result.payout.status }) : fail(result.message);
    }
    default:
      return fail("Unknown action.");
  }
}
