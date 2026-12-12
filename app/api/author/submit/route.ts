import { fail, isResponse, ok, requireAuthor } from "@/lib/api";
import { onboardingSteps, submitForReview } from "@/lib/authors";
import { notify } from "@/lib/notify";

export const runtime = "nodejs";

export async function POST() {
  const auth = await requireAuthor();
  if (isResponse(auth)) return auth;
  const steps = onboardingSteps(auth.profile);
  const missing = Object.entries(steps).filter(([, done]) => !done).map(([step]) => step);
  if (missing.length) return fail(`Please finish: ${missing.join(", ")}.`);
  await submitForReview(auth.viewer.id);
  void notify.adminAuthorSubmitted(auth.profile.penName);
  return ok();
}
