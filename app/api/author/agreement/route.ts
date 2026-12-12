import { fail, isResponse, ok, requestIp, requireAuthor } from "@/lib/api";
import { signAgreement } from "@/lib/authors";

export const runtime = "nodejs";

const norm = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, "");

// Step 4: sign the publishing agreement and copyright indemnity by typing the legal name.
export async function POST(req: Request) {
  const auth = await requireAuthor();
  if (isResponse(auth)) return auth;
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  if (body?.accept !== true) return fail("Tick the box to accept the agreement.");
  if (norm(name) !== norm(auth.profile.legalName)) return fail(`Type your full legal name exactly as on your profile: ${auth.profile.legalName}`);
  await signAgreement(auth.viewer.id, { name, ip: requestIp(req), ua: req.headers.get("user-agent") ?? "" });
  return ok();
}
