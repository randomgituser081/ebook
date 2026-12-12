import { isAdmin } from "@/lib/adminAuth";
import { getIdDocument } from "@/lib/authors";

export const runtime = "nodejs";

// ID documents are only ever shown to admins, inline, never cached.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new Response("Admins only", { status: 401 });
  const side = new URL(req.url).searchParams.get("side") === "back" ? "back" : "front";
  const doc = await getIdDocument((await params).id, side);
  if (!doc) return new Response("No document", { status: 404 });
  return new Response(new Uint8Array(doc.data), {
    headers: {
      "Content-Type": doc.type,
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
