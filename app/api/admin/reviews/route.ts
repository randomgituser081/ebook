import { fail, isResponse, ok, requireAdmin } from "@/lib/api";
import { setReviewHidden } from "@/lib/reading";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (isResponse(admin)) return admin;
  const body = await req.json().catch(() => null);
  if (!body?.bookId || !body?.userId) return fail("Which review?");
  await setReviewHidden(String(body.bookId), String(body.userId), Boolean(body.hidden));
  return ok();
}
