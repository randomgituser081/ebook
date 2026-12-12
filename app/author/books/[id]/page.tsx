import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { BookEditor } from "@/component/BookEditor";
import { AuthorDeleteBook } from "@/component/author/BookToggle";
import { PageTitle, Pill, STATUS_TONE, secondaryButton } from "@/component/ui";
import { authorPage } from "@/lib/authorPage";
import { getBook } from "@/lib/books";
import { BOOK_STATUS_LABEL } from "@/lib/categories";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit book" };

export default async function EditAuthorBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { viewer, profile } = await authorPage(`/author/books/${id}`);
  const book = await getBook(id);
  if (!book || book.authorId !== viewer.id) notFound();
  return (
    <div className="dash-in">
      <PageTitle
        title={book.title}
        text={<span className="flex items-center gap-2">Status: <Pill tone={STATUS_TONE[book.status]}>{BOOK_STATUS_LABEL[book.status]}</Pill></span>}
        action={<Link href={`/read/${book.id}`} className={secondaryButton}><Eye className="size-4" /> Preview in the reader</Link>}
      />
      <BookEditor mode="author" book={book} commissionPercent={profile.commissionBps / 100} penName={profile.penName} />
      <div className="mt-8 rounded-3xl border border-red-100 bg-white p-6">
        <p className="font-bold text-heading-deep">Remove this book</p>
        <p className="mb-4 mt-1 text-sm text-gray-500">Books that have been bought can&apos;t be deleted (buyers keep their copies) — take them off sale instead.</p>
        <AuthorDeleteBook id={book.id} />
      </div>
    </div>
  );
}
