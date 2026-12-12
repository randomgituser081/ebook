import { getViewer, setAdmin } from "@/lib/auth";
import { fail, isResponse, ok, requireAdmin } from "@/lib/api";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (isResponse(admin)) return admin;
  const body = await req.json().catch(() => null);
  if (!body?.userId) return fail("Which user?");
  if ((await getViewer())?.id === body.userId && !body.isAdmin) return fail("You can't remove your own admin access.");
  await setAdmin(String(body.userId), Boolean(body.isAdmin));
  return ok();
}
