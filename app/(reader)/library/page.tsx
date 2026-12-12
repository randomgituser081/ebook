import Link from "next/link";
import { ArrowRight, BookOpen, Clock, Library, Sparkles } from "lucide-react";
import { Book3D } from "@/component/Book3D";
import { ReviewButton } from "@/component/ReaderActions";
import { EmptyState, PageTitle, primaryButton, CornerArcs } from "@/component/ui";
import { getBook, listBooks, type Book } from "@/lib/books";
import { formatNaira } from "@/lib/format";
import { viewerOrLogin } from "@/lib/guards";
import { listLibrary } from "@/lib/orders";
import { getMyReview } from "@/lib/reading";

export const dynamic = "force-dynamic";

const ago = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
function since(ms: number): string {
  const mins = Math.round((ms - Date.now()) / 60_000);
  if (mins > -60) return ago.format(mins, "minute");
  const hours = Math.round(mins / 60);
  if (hours > -24) return ago.format(hours, "hour");
  return ago.format(Math.round(hours / 24), "day");
}

export default async function LibraryPage() {
  const viewer = await viewerOrLogin("/library");
  const items = await listLibrary(viewer.id, viewer.email);
  const books = (await Promise.all(items.map(async (item) => ({ item, book: await getBook(item.bookId) })))).filter(
    (x): x is { item: (typeof items)[number]; book: Book } => Boolean(x.book),
  );
  const reviews = new Map(
    await Promise.all(books.map(async ({ book }) => [book.id, await getMyReview(viewer.id, book.id)] as const)),
  );
  const current = books.find(({ item }) => item.lastReadAt && item.page && item.pages && item.page < item.pages);
  const owned = new Set(items.map((i) => i.bookId));
  const suggestions = (await listBooks({ publishedOnly: true })).filter((b) => !owned.has(b.id)).slice(0, 3);
  const firstName = viewer.name.split(" ")[0];

  return (
    <div className="dash-in">
      <PageTitle
        title={firstName ? `Welcome back, ${firstName}` : "My library"}
        text={books.length ? `${books.length} book${books.length > 1 ? "s" : ""} in your library. Read on any device — just sign in.` : undefined}
      />

      {current && (
        <Link
          href={`/read/${current.book.id}`}
          className="grain group relative isolate mb-12 flex items-center gap-6 overflow-hidden rounded-[2rem] rounded-tr-[6rem] bg-gradient-to-br from-[#2a1222] via-[#3b1d30] to-[#5b2a4a] p-6 text-white shadow-[0_30px_60px_-30px_rgba(59,29,48,0.8)] sm:p-8 sm:pr-14"
        >
          <div className="animate-orb-a absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-brand-magenta/40 blur-3xl" />
          <CornerArcs color="rgba(232,163,61,0.3)" className="!-right-6 !-top-6 !size-48" />
          <div className="book3d-scene relative w-20 shrink-0 sm:w-24">
            <Book3D book={current.book} thickness={12} coverWidth={200} style={{ transform: "rotateY(-22deg)" }} />
          </div>
          <div className="relative min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-academy-discount">Continue reading</p>
            <p className="mt-2 truncate font-display text-3xl font-semibold sm:text-4xl">{current.book.title}</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="h-2 max-w-xs flex-1 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-academy-discount" style={{ width: `${Math.round((current.item.page! / current.item.pages!) * 100)}%` }} />
              </div>
              <span className="text-sm text-white/70">
                Page {current.item.page} of {current.item.pages}
              </span>
            </div>
          </div>
          <span className="relative hidden size-14 shrink-0 items-center justify-center rounded-full bg-white text-heading-deep transition group-hover:bg-academy-discount sm:flex">
            <ArrowRight className="size-6 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}

      {books.length === 0 ? (
        <EmptyState
          icon={Library}
          title="Your library is empty"
          text="Books you buy show up here, ready to read on any device. Bought one before with this email? It'll appear here automatically."
          action={
            <Link href="/#books" className={primaryButton}>
              Browse books <ArrowRight className="size-4" />
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {books.map(({ item, book }) => {
            const pct = item.page && item.pages ? Math.round((item.page / item.pages) * 100) : 0;
            const review = reviews.get(book.id);
            return (
              <div key={book.id} className="group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(91,42,74,0.45)]">
                <Link href={`/read/${book.id}`} className="relative flex justify-center bg-gradient-to-br from-[#f7eef3] to-[#efe1ea] px-10 pb-8 pt-10">
                  {pct >= 100 && (
                    <span className="absolute left-4 top-4 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-white">Finished</span>
                  )}
                  <div className="book3d-scene w-[46%]">
                    <Book3D book={book} thickness={16} coverWidth={300} className="transition-transform duration-700 [transform:rotateY(-26deg)] group-hover:[transform:rotateY(-10deg)_translateY(-6px)]" />
                  </div>
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <p className="font-bold text-heading-deep">{book.title}</p>
                  <p className="text-sm text-gray-500">{book.author}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-glass">
                      <div className="h-full rounded-full bg-gradient-to-r from-brand-magenta to-brand" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs font-semibold text-gray-500">{pct}%</span>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-400">
                    <Clock className="size-3.5" />
                    {item.lastReadAt ? `Read ${since(item.lastReadAt)}` : "Not started yet"}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                    <Link href={`/read/${book.id}`} className="inline-flex items-center gap-2 rounded-full bg-heading-deep px-4 py-2 text-sm font-bold text-white transition hover:bg-[#8e427d]">
                      <BookOpen className="size-4" /> {item.lastReadAt ? "Continue" : "Start reading"}
                    </Link>
                    <ReviewButton bookId={book.id} title={book.title} initial={review ? { rating: review.rating, body: review.body } : null} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {suggestions.length > 0 && (
        <section className="mt-14">
          <h2 className="flex items-center gap-2 font-display text-2xl font-semibold text-heading-deep">
            <Sparkles className="size-5 text-academy-discount" /> You might like
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {suggestions.map((b) => (
              <Link key={b.id} href={`/books/${b.slug}`} className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-black/5 transition hover:ring-brand/30">
                <div className="book3d-scene w-12 shrink-0">
                  <Book3D book={b} thickness={8} coverWidth={120} style={{ transform: "rotateY(-20deg)" }} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-heading-deep">{b.title}</p>
                  <p className="text-sm text-gray-500">{formatNaira(b.priceNaira)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
