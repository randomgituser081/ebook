import { getViewer, updateUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import { saveAuthorProfile } from "@/lib/authors";

export const runtime = "nodejs";

// Step 1 of becoming an author (and later edits to the public profile).
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return fail("Please sign in first.", 401);
  const body = await req.json().catch(() => null);
  const penName = String(body?.penName ?? "").trim().slice(0, 80);
  const legalName = String(body?.legalName ?? "").trim().slice(0, 120);
  const bio = String(body?.bio ?? "").trim().slice(0, 1500);
  const phone = String(body?.phone ?? "").trim().slice(0, 30);
  if (penName.length < 2) return fail("Enter the author name readers will see.");
  if (legalName.split(/\s+/).length < 2) return fail("Enter your full legal name (first and last name), as on your ID.");
  if (!/^\+?[\d\s-]{7,20}$/.test(phone)) return fail("Enter a phone number we can reach you on.");
  await saveAuthorProfile(viewer.id, { penName, legalName, bio, phone });
  if (!viewer.name) await updateUser(viewer.id, { name: legalName, phone });
  return ok();
}
