import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/adminAuth";
import { deleteBook, getBook, updateBook } from "@/lib/books";
import { parseBookForm } from "@/lib/bookForm";
import { listSales } from "@/lib/orders";

export const runtime = "nodejs";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });

  const { id } = await params;
  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ ok: false, error: "Invalid form." }, { status: 400 });

  const parsed = await parseBookForm(form, { pdfRequired: false });
  if (!parsed.ok) return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });

  const existing = await getBook(id);
  // An author's byline always follows their pen name.
  const input = existing?.authorId ? { ...parsed.input, author: existing.author } : parsed.input;
  const book = await updateBook(id, input, parsed.files);
  if (!book) return NextResponse.json({ ok: false, error: "Book not found." }, { status: 404 });
  return NextResponse.json({ ok: true, id: book.id, slug: book.slug });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false, error: "Not signed in." }, { status: 401 });

  const { id } = await params;
  // Readers who paid keep reading, so sold books can only be taken off sale.
  if ((await listSales()).some((o) => o.bookId === id)) {
    return NextResponse.json(
      { ok: false, error: "This book has buyers, so it can't be deleted — they would lose it. Unpublish it instead." },
      { status: 409 },
    );
  }
  const result = await deleteBook(id);
  if (!result.deleted) return NextResponse.json({ ok: false, error: "Book not found." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
