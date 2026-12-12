import { fail, isResponse, ok, requireAuthor } from "@/lib/api";
import { AGREEMENT_VERSION } from "@/lib/agreement";
import { deleteBook, getBook, setBookPublished, updateBook } from "@/lib/books";
import { parseBookForm } from "@/lib/bookForm";
import type { BookStatus } from "@/lib/categories";
import { notify } from "@/lib/notify";
import { listSales } from "@/lib/orders";

export const runtime = "nodejs";

async function ownBook(id: string) {
  const auth = await requireAuthor({ approved: true });
  if (isResponse(auth)) return auth;
  const book = await getBook(id);
  if (!book || book.authorId !== auth.viewer.id) return fail("Book not found.", 404);
  return { ...auth, book };
}

// Edit a book. Replacing the PDF sends an approved book back to review (it leaves the store
// until it's checked again); other edits to an approved book apply straight away.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await ownBook((await params).id);
  if (isResponse(r)) return r;
  if (r.profile.agreementVersion !== AGREEMENT_VERSION) return fail("Please accept the updated author agreement first.", 403);

  const form = await req.formData().catch(() => null);
  if (!form) return fail("Invalid form.");
  const parsed = await parseBookForm(form, { pdfRequired: false });
  if (!parsed.ok) return fail(parsed.error);

  const intent = String(form.get("intent") ?? "save");
  let status: BookStatus = r.book.status;
  if (r.book.status === "approved") {
    if (parsed.files.pdf) status = "pending";
  } else if (r.book.status === "pending") {
    status = "pending";
  } else {
    status = intent === "draft" ? r.book.status : "pending"; // draft / rejected → submit
  }

  const book = await updateBook(r.book.id, { ...parsed.input, author: r.profile.penName }, parsed.files, { status });
  if (!book) return fail("Book not found.", 404);
  if (status === "pending" && r.book.status !== "pending") void notify.adminBookSubmitted(book.title, r.profile.penName);
  return ok({ id: book.id, slug: book.slug, status: book.status });
}

/** Take a book off sale (or put it back). Buyers keep access either way. */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await ownBook((await params).id);
  if (isResponse(r)) return r;
  const body = await req.json().catch(() => null);
  await setBookPublished(r.book.id, Boolean(body?.published));
  return ok();
}

/** Only books nobody has bought can be deleted — buyers must keep their copies. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await ownBook((await params).id);
  if (isResponse(r)) return r;
  const sold = (await listSales({ authorId: r.viewer.id })).some((o) => o.bookId === r.book.id);
  if (sold) return fail("This book has buyers, so it can't be deleted. Take it off sale instead — buyers keep their copies.");
  await deleteBook(r.book.id);
  return ok();
}
