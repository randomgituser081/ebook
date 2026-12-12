import { getBook } from "@/lib/books";
import { fail, isResponse, ok, requireViewer } from "@/lib/api";
import { setWishlisted } from "@/lib/reading";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer();
  if (isResponse(viewer)) return viewer;
  const book = await getBook((await params).id);
  if (!book) return fail("Book not found.", 404);
  const body = await req.json().catch(() => null);
  await setWishlisted(viewer.id, book.id, Boolean(body?.on));
  return ok();
}
