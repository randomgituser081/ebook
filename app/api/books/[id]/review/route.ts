import { getBook } from "@/lib/books";
import { fail, isResponse, ok, requireViewer } from "@/lib/api";
import { ownsBook } from "@/lib/orders";
import { saveReview } from "@/lib/reading";

export const runtime = "nodejs";

// Only people who bought the book can review it.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer();
  if (isResponse(viewer)) return viewer;
  const book = await getBook((await params).id);
  if (!book) return fail("Book not found.", 404);
  if (!(await ownsBook(viewer.id, viewer.email, book.id))) return fail("Only readers who bought this book can review it.", 403);
  const body = await req.json().catch(() => null);
  const rating = Math.round(Number(body?.rating));
  if (!(rating >= 1 && rating <= 5)) return fail("Pick 1 to 5 stars.");
  const text = String(body?.body ?? "").trim().slice(0, 1500);
  await saveReview(viewer.id, book.id, rating, text);
  return ok();
}
