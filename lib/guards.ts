// Page-level access checks (server components). API routes use lib/api.ts instead.
import { redirect } from "next/navigation";
import { getViewer, summarize, type Viewer, type ViewerSummary } from "@/lib/auth";
import { isAdmin, isPasswordAdmin } from "@/lib/adminAuth";

/** The signed-in person, or a trip to the sign-in page that comes back here afterwards. */
export async function viewerOrLogin(next: string): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function adminOrLogin(): Promise<ViewerSummary> {
  if (!(await isAdmin())) redirect("/admin/login");
  const viewer = await getViewer();
  return summarize(viewer, !viewer && (await isPasswordAdmin()))!;
}

/** Only same-site paths are allowed as the place to return to after signing in. */
export function safeNext(raw: string | string[] | undefined, fallback = "/library"): string {
  const next = Array.isArray(raw) ? raw[0] : raw;
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}
