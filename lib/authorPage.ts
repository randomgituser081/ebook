// Author-studio page guard: signed in, with an author profile; `approved` pages send
// anyone not yet approved back to the sign-up steps on /author.
import { redirect } from "next/navigation";
import { getAuthorProfile, type AuthorProfile } from "@/lib/authors";
import { viewerOrLogin } from "@/lib/guards";
import type { Viewer } from "@/lib/auth";

export async function authorPage(path: string): Promise<{ viewer: Viewer; profile: AuthorProfile }> {
  const viewer = await viewerOrLogin(path);
  const profile = await getAuthorProfile(viewer.id);
  if (!profile || profile.status !== "approved") redirect("/author");
  return { viewer, profile };
}
