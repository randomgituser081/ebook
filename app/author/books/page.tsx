import Link from "next/link";
import { BookOpen, BookPlus, Eye, Pencil } from "lucide-react";
import { Book3D } from "@/component/Book3D";
import { AuthorBookToggle } from "@/component/author/BookToggle";
import { EmptyState, PageTitle, Pill, STATUS_TONE, primaryButton } from "@/component/ui";
import { authorPage } from "@/lib/authorPage";
import { isOnSale, listBooks } from "@/lib/books";
import { BOOK_STATUS_LABEL } from "@/lib/categories";
import { formatNaira } from "@/lib/format";
import { listSales } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const metadata = { title: "My books" };

export default async function AuthorBooksPage() {
  const { viewer, profile } = await authorPage("/author/books");
  const [books, sales] = await Promise.all([listBooks({ authorId: viewer.id }), listSales({ authorId: viewer.id })]);
  const stats = new Map<string, { copies: number; earned: number }>();
  for (const s of sales) {
    const row = stats.get(s.bookId ?? "") ?? { copies: 0, earned: 0 };
    row.copies++;
    row.earned += s.authorShareNaira;
    stats.set(s.bookId ?? "", row);
  }

  return (
    <div className="dash-in">
      <PageTitle
        title="My books"
        text="Every book is checked by Maekandex before it goes on sale. You can take a book off sale any time — buyers keep their copies."
        action={<Link href="/author/books/new" className={primaryButton}><BookPlus className="size-4" /> Publish a book</Link>}
      />
      {books.length === 0 ? (
        <EmptyState icon={BookOpen} title="No books yet" text="Upload your first book as a PDF. We count the pages and make a free sample for readers automatically." action={<Link href="/author/books/new" className={primaryButton}>Publish a book</Link>} />
      ) : (
        <div className="space-y-4">
          {books.map((b) => {
            const s = stats.get(b.id) ?? { copies: 0, earned: 0 };
            return (
              <div key={b.id} className="flex flex-col gap-5 rounded-3xl bg-white p-5 ring-1 ring-black/5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-5">
                  <div className="book3d-scene w-16 shrink-0">
                    <Book3D book={b} thickness={10} coverWidth={160} style={{ transform: "rotateY(-20deg)" }} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-display text-xl font-semibold text-heading-deep">{b.title}</p>
                      <Pill tone={STATUS_TONE[b.status]}>{BOOK_STATUS_LABEL[b.status]}</Pill>
                      {b.status === "approved" && <Pill tone={isOnSale(b) ? "plum" : "gray"}>{isOnSale(b) ? "On sale" : "Off sale"}</Pill>}
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      {formatNaira(b.priceNaira)} · {s.copies} sold · earned {formatNaira(s.earned)}
                      {b.ratingCount ? ` · ★ ${b.ratingAvg} (${b.ratingCount})` : ""}
                    </p>
                    {b.status === "rejected" && b.reviewNote && <p className="mt-1 text-sm text-amber-700">“{b.reviewNote}”</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {b.status === "approved" && <AuthorBookToggle id={b.id} published={b.published} />}
                  <Link href={`/read/${b.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-glass px-4 py-2 text-sm font-semibold text-heading-deep hover:bg-glass-soft"><Eye className="size-4" /> Preview</Link>
                  <Link href={`/author/books/${b.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-heading-deep px-4 py-2 text-sm font-bold text-white hover:bg-[#8e427d]"><Pencil className="size-4" /> Edit</Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="mt-6 text-xs text-gray-400">Author name on your books: {profile.penName}. Change it in Profile &amp; bank.</p>
    </div>
  );
}
