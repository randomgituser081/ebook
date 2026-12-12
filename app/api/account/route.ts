import { endAllSessions, updateUser } from "@/lib/auth";
import { fail, isResponse, ok, requireViewer } from "@/lib/api";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  const viewer = await requireViewer();
  if (isResponse(viewer)) return viewer;
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  if (name.length < 2) return fail("Please enter your name.");
  await updateUser(viewer.id, { name, phone: String(body?.phone ?? "").trim() });
  return ok();
}

/** Signs out on every device. */
export async function DELETE() {
  const viewer = await requireViewer();
  if (isResponse(viewer)) return viewer;
  await endAllSessions(viewer.id);
  return ok();
}
