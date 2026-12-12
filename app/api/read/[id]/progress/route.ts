import { getBook } from "@/lib/books";
import { readAccess } from "@/lib/access";
import { fail, isResponse, ok, requireViewer } from "@/lib/api";
import { saveProgress } from "@/lib/reading";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer();
  if (isResponse(viewer)) return viewer;
  const book = await getBook((await params).id);
  if (!book || (await readAccess(book, viewer)) !== "full") return fail("Not your book.", 403);
  const body = await req.json().catch(() => null);
  const page = Math.floor(Number(body?.page));
  const pages = Math.floor(Number(body?.pages));
  if (!(page >= 1 && pages >= 1 && page <= pages && pages < 100_000)) return fail("Bad page.");
  await saveProgress(viewer.id, book.id, page, pages);
  return ok();
}
