// Small helpers shared by the API routes.
import { NextResponse } from "next/server";
import { getViewer, type Viewer } from "@/lib/auth";
import { isAdmin } from "@/lib/adminAuth";
import { getAuthorProfile, type AuthorProfile } from "@/lib/authors";

export const ok = (data: Record<string, unknown> = {}) => NextResponse.json({ ok: true, ...data });
export const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function requireViewer(): Promise<Viewer | Response> {
  const viewer = await getViewer();
  return viewer ?? fail("Please sign in first.", 401);
}

export async function requireAdmin(): Promise<true | Response> {
  return (await isAdmin()) ? true : fail("Admins only.", 401);
}

/** A signed-in author. With `approved`, only authors cleared to sell. */
export async function requireAuthor(opts: { approved?: boolean } = {}): Promise<{ viewer: Viewer; profile: AuthorProfile } | Response> {
  const viewer = await getViewer();
  if (!viewer) return fail("Please sign in first.", 401);
  const profile = await getAuthorProfile(viewer.id);
  if (!profile) return fail("Set up your author profile first.", 403);
  if (opts.approved && profile.status !== "approved") {
    return fail(profile.status === "suspended" ? "Your author account is suspended." : "Your author account isn't approved yet.", 403);
  }
  return { viewer, profile };
}

export const isResponse = (value: unknown): value is Response => value instanceof Response;

/** Sniffs an uploaded ID document: JPG, PNG, WEBP or PDF. */
export function documentType(bytes: Buffer): string | null {
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  if (bytes.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  return null;
}

export function requestIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
