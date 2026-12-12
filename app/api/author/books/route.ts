import { fail, isResponse, ok, requireAuthor } from "@/lib/api";
import { AGREEMENT_VERSION } from "@/lib/agreement";
import { createBook } from "@/lib/books";
import { parseBookForm } from "@/lib/bookForm";
import { notify } from "@/lib/notify";

export const runtime = "nodejs";

// An approved author adds a book. It's saved as a draft, or sent straight to review.
export async function POST(req: Request) {
  const auth = await requireAuthor({ approved: true });
  if (isResponse(auth)) return auth;
  if (auth.profile.agreementVersion !== AGREEMENT_VERSION) return fail("Please accept the updated author agreement first.", 403);

  const form = await req.formData().catch(() => null);
  if (!form) return fail("Invalid form.");
  const parsed = await parseBookForm(form, { pdfRequired: true });
  if (!parsed.ok) return fail(parsed.error);

  const submit = form.get("intent") !== "draft";
  const book = await createBook(
    { ...parsed.input, author: auth.profile.penName },
    { ...parsed.files, pdf: parsed.files.pdf! },
    { authorId: auth.viewer.id, status: submit ? "pending" : "draft" },
  );
  if (submit) void notify.adminBookSubmitted(book.title, auth.profile.penName);
  return ok({ id: book.id, slug: book.slug, status: book.status });
}
