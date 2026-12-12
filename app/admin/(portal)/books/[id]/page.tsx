import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { BookEditor } from "@/component/BookEditor";
import { DeleteBookButton } from "@/component/admin/DeleteBookButton";
import { ReviewPanel } from "@/component/admin/ReviewPanel";
import { PageTitle, Pill, STATUS_TONE, secondaryButton } from "@/component/ui";
import { getBook } from "@/lib/books";
import { BOOK_STATUS_LABEL } from "@/lib/categories";
import { listSales } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminEditBook({ params }: { params: Promise<{ id: string }> }) {
  const book = await getBook((await params).id);
  if (!book) notFound();
  const sold = (await listSales()).filter((o) => o.bookId === book.id).length;

  return (
    <div className="dash-in space-y-8">
      <PageTitle
        title={book.title}
        text={
          <span className="flex flex-wrap items-center gap-2">
            <Pill tone={STATUS_TONE[book.status]}>{BOOK_STATUS_LABEL[book.status]}</Pill>
            {book.authorId ? <>by <Link href={`/admin/authors/${book.authorId}`} className="font-semibold text-brand hover:underline">{book.author}</Link></> : "Maekandex book"}
            · {sold} sold
          </span>
        }
        action={<Link href={`/read/${book.id}`} className={secondaryButton}><Eye className="size-4" /> Read the full book</Link>}
      />
      {book.authorId && <ReviewPanel bookId={book.id} status={book.status} note={book.reviewNote} />}
      <BookEditor mode="admin" book={book} />
      <section className="rounded-3xl border border-red-100 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-bold text-red-700">Delete this book</h2>
        <p className="mb-4 mt-1 text-sm text-gray-600">
          {sold ? "This book has buyers, so it can't be deleted — they'd lose their copy. Untick Published above to take it off sale." : "Removes the book, its PDF and its cover for good. To just hide it, untick Published above."}
        </p>
        {!sold && <DeleteBookButton id={book.id} title={book.title} sold={0} redirectTo="/admin/books" large />}
      </section>
    </div>
  );
}
