import { fail, isResponse, ok, requireAdmin } from "@/lib/api";
import { getBook, setBookStatus } from "@/lib/books";
import { query } from "@/lib/db";
import { notify } from "@/lib/notify";

export const runtime = "nodejs";

// Approve a book for sale, or send it back to the author with a note.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (isResponse(admin)) return admin;
  const book = await getBook((await params).id);
  if (!book) return fail("Book not found.", 404);
  const body = await req.json().catch(() => null);
  const decision = body?.decision;
  const note = String(body?.note ?? "").trim().slice(0, 1000);
  if (decision !== "approve" && decision !== "reject") return fail("Choose approve or reject.");
  if (decision === "reject" && !note) return fail("Tell the author what to change.");

  await setBookStatus(book.id, decision === "approve" ? "approved" : "rejected", note);
  if (book.authorId) {
    const { rows } = await query<{ email: string }>("SELECT email FROM users WHERE id = $1", [book.authorId]);
    void notify.bookDecision(rows[0]?.email, book.title, decision === "approve", note, book.slug);
  }
  return ok();
}
