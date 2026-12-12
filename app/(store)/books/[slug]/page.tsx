import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Eye,
  FileText,
  Library,
  ShieldCheck,
  Smartphone,
  User,
} from "lucide-react";
import { AccordionItem } from "@/component/Accordion";
import { Book3D } from "@/component/Book3D";
import { BuyForm } from "@/component/BuyForm";
import { Magnetic, Reveal, ScrollProgress, Stagger, StaggerItem } from "@/component/motion";
import { Rise, TextReveal } from "@/component/TextReveal";
import { SiteFooter } from "@/component/SiteFooter";
import { ShareBook } from "@/component/ShareBook";
import { SiteHeader } from "@/component/SiteHeader";
import { MobileBuyBar } from "@/component/store/MobileBuyBar";
import { TiltBook } from "@/component/TiltBook";
import { getBookBySlug, isOnSale, listBooks, type Book } from "@/lib/books";
import { getViewer } from "@/lib/auth";
import { getAuthorProfile } from "@/lib/authors";
import { ownsBook } from "@/lib/orders";
import { getMyReview, listReviews, listWishlist } from "@/lib/reading";
import { ReviewButton, WishlistButton } from "@/component/ReaderActions";
import { Stars } from "@/component/Stars";
import { formatNaira } from "@/lib/format";
import { ArchLines, Wave } from "@/component/store/Shapes";

export const dynamic = "force-dynamic";

const FAQS = [
  {
    question: "How do I read the book after paying?",
    answer:
      "As soon as Nomba confirms your payment, the book is added to your library and opens in our reader. Sign in with the same email on any phone, tablet or computer to keep reading — we remember your page.",
  },
  {
    question: "What payment methods can I use?",
    answer: "Checkout is handled by Nomba, so you can pay with your debit card, bank transfer or USSD. Prices are in Naira.",
  },
  {
    question: "Can I download or print the book?",
    answer:
      "Books are read online in the Maekandex reader, which protects the author's work. You can read them any time, on any device, for as long as you like — just sign in.",
  },
  {
    question: "Can I try before I buy?",
    answer: "Most books have a free sample. Tap “Read a free sample” to read the first pages in the reader.",
  },
  {
    question: "I paid but the book isn't in my library. What now?",
    answer:
      "Transfers can take a few minutes to confirm — we keep checking automatically and email you when it's ready. Make sure you're signed in with the email you paid with. Still stuck? Contact us with your payment reference.",
  },
];

async function publishedBook(slug: string): Promise<Book | undefined> {
  const book = await getBookBySlug(slug);
  return book && isOnSale(book) ? book : undefined;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const book = await publishedBook((await params).slug);
  if (!book) return { title: "Book not found" };
  return {
    title: book.title,
    description: book.subtitle || book.description.slice(0, 160),
    openGraph: { title: book.title, description: book.subtitle || undefined },
  };
}

function discountOf(book: Book): number {
  return book.compareAtNaira ? Math.round((1 - book.priceNaira / book.compareAtNaira) * 100) : 0;
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const book = await publishedBook((await params).slug);
  if (!book) notFound();

  const paragraphs = book.description.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const discount = discountOf(book);
  const viewer = await getViewer();
  const [owned, reviews, myReview, wishlist, authorProfile, siblings] = await Promise.all([
    viewer ? ownsBook(viewer.id, viewer.email, book.id) : false,
    listReviews(book.id),
    viewer ? getMyReview(viewer.id, book.id) : null,
    viewer ? listWishlist(viewer.id) : ([] as string[]),
    book.authorId ? getAuthorProfile(book.authorId) : null,
    listBooks({ publishedOnly: true }),
  ]);
  const ownBook = Boolean(viewer && book.authorId === viewer.id);
  const moreByAuthor = siblings.filter((b) => b.id !== book.id && (book.authorId ? b.authorId === book.authorId : !b.authorId)).slice(0, 3);
  const authorHref = book.authorSlug ? `/authors/${book.authorSlug}` : null;

  // Wavy edges only make sense when a light section sits between the dark hero and the dark checkout.
  const lightBetween = book.highlights.length > 0 || paragraphs.length > 0;
  return (
    <div className="bg-[color:var(--surface)] text-gray-900">
      <ScrollProgress />
      <SiteHeader cta={{ href: "#buy", label: "Get the book" }} />

      {/* ---------- Hero ---------- */}
      <section className="grain relative isolate overflow-hidden bg-[#1c0b16] pb-20 pt-28 sm:pt-36 lg:pb-28">
        <div className="animate-orb-a absolute -left-40 -top-10 -z-10 h-[36rem] w-[36rem] rounded-full bg-brand-magenta/30 blur-[120px]" />
        <div className="animate-orb-b absolute -right-20 bottom-0 -z-10 h-[32rem] w-[32rem] rounded-full bg-brand/40 blur-[120px]" />

        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="order-2 text-center lg:order-1 lg:text-left">
            <Rise y={10}>
              <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-white/60 transition hover:text-white">
                <ArrowLeft className="size-4" /> All books
              </Link>
            </Rise>
            <Rise delay={0.05} y={10}>
              <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em] text-white/80">
                <BookOpen className="size-3.5 text-academy-discount" /> Ebook · PDF
              </span>
            </Rise>
            <TextReveal
              text={book.title}
              className="mt-5 font-display text-[2.7rem] font-semibold leading-[0.98] tracking-tight text-white sm:text-6xl lg:text-[5.2rem]"
              delay={0.1}
            />
            {book.subtitle && (
              <Rise delay={0.4} y={14}>
                <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl lg:mx-0">{book.subtitle}</p>
              </Rise>
            )}
            {book.author && (
              <Rise delay={0.5} y={10}>
                <p className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-base font-semibold text-white/80 lg:justify-start">
                  <span className="inline-flex items-center gap-2">
                    <User className="size-4 text-academy-discount" /> by{" "}
                    {authorHref ? <Link href={authorHref} className="underline decoration-white/30 underline-offset-4 hover:text-white">{book.author}</Link> : book.author}
                  </span>
                  {book.ratingCount > 0 && (
                    <a href="#reviews" className="inline-flex items-center gap-2 text-sm">
                      <Stars value={book.ratingAvg ?? 0} className="text-academy-discount" /> {book.ratingAvg} ({book.ratingCount})
                    </a>
                  )}
                </p>
              </Rise>
            )}

            <Rise delay={0.6} y={14}>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                <span className="text-5xl font-black text-white">{formatNaira(book.priceNaira)}</span>
                {book.compareAtNaira && (
                  <>
                    <span className="text-xl text-white/40 line-through">{formatNaira(book.compareAtNaira)}</span>
                    <span className="rounded-full bg-academy-discount px-3 py-1 text-sm font-black text-academy-discount-fg">
                      Save {discount}%
                    </span>
                  </>
                )}
              </div>
            </Rise>

            <Rise delay={0.7} y={14}>
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <Magnetic>
                  <a
                    href="#buy"
                    className="group inline-flex items-center gap-2 rounded-full bg-academy-discount px-8 py-4 text-base font-bold text-academy-discount-fg shadow-[0_15px_40px_-10px_rgba(232,163,61,0.6)] transition hover:bg-white"
                  >
                    {owned ? "In your library" : "Buy now — read instantly"} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
                  </a>
                </Magnetic>
                {book.hasSample && !owned && (
                  <Link href={`/read/${book.id}?sample=1`} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3.5 font-semibold text-white transition hover:bg-white/10">
                    <Eye className="size-4" /> Read a free sample
                  </Link>
                )}
                {owned && (
                  <Link href={`/read/${book.id}`} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3.5 font-semibold text-white transition hover:bg-white/10">
                    <BookOpen className="size-4" /> Read now
                  </Link>
                )}
                {!owned && !ownBook && <WishlistButton bookId={book.id} initial={wishlist.includes(book.id)} signedIn={Boolean(viewer)} variant="dark" />}
              </div>
            </Rise>

            <Rise delay={0.85} y={8}>
              <div className="mt-10 flex flex-wrap justify-center gap-2 lg:justify-start">
                {[
                  book.pages ? { icon: FileText, text: `${book.pages} pages` } : null,
                  book.category ? { icon: BookOpen, text: book.category } : null,
                  { icon: Smartphone, text: "Read on any device" },
                  { icon: Library, text: "Saved to your library" },
                ]
                  .filter(Boolean)
                  .map((chip) => {
                    const { icon: Icon, text } = chip!;
                    return (
                      <span key={text} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-sm text-white/75">
                        <Icon className="size-4 text-academy-discount" /> {text}
                      </span>
                    );
                  })}
              </div>
              <ShareBook
                title={book.title}
                url={`${(process.env.SITE_URL || "https://bookstore.maekandex.com").replace(/\/+$/, "")}/books/${book.slug}`}
              />
            </Rise>
          </div>

          <div className="relative order-1 mx-auto w-[80%] max-w-[440px] sm:w-[56%] lg:order-2 lg:w-full">
            {/* the book stands in a glowing arch, like on the home page */}
            <div className="blob-morph glow-pulse absolute inset-[8%] -z-10 bg-gradient-to-br from-brand-magenta/50 via-brand/30 to-academy-discount/25 blur-2xl" />
            <div className="absolute inset-x-[6%] -top-[4%] bottom-[-6%] overflow-hidden rounded-t-full bg-gradient-to-b from-white/[0.12] via-white/[0.04] to-transparent ring-1 ring-white/15 [mask-image:linear-gradient(to_bottom,black_55%,transparent_98%)]">
              <ArchLines color="rgba(255,255,255,0.1)" />
            </div>
            <div className="relative px-[17%] pt-[10%]">
              <TiltBook book={book} thickness={32} coverWidth={720} />
            </div>
          </div>
        </div>
        {lightBetween && <Wave fill={book.highlights.length ? "var(--surface)" : "#ffffff"} className="absolute inset-x-0 bottom-[-1px]" />}
      </section>

      {/* ---------- Highlights ---------- */}
      {book.highlights.length > 0 && (
        <section id="inside" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-6 sm:py-28">
          <Reveal className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">Inside the book</p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-6xl">What you&apos;ll get</h2>
          </Reveal>
          <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" gap={0.07}>
            {book.highlights.map((item, i) => (
              <StaggerItem key={`${i}-${item}`}>
                <div className="group relative h-full overflow-hidden rounded-2xl bg-white p-6 ring-1 ring-black/5 transition duration-500 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(91,42,74,0.55)]">
                  <span aria-hidden className="absolute -bottom-4 right-3 text-7xl font-black leading-none text-heading-deep/[0.06] transition group-hover:text-brand/15">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <BadgeCheck className="relative size-7 text-brand" />
                  <p className="relative mt-4 text-base font-semibold leading-relaxed text-gray-800">{item}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      {/* ---------- About ---------- */}
      {paragraphs.length > 0 && (
        <section className="bg-white py-20 sm:py-28">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-[1.4fr_0.6fr]">
            <Reveal>
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">About this book</p>
              <div className="mt-6 space-y-6 text-lg leading-[1.8] text-gray-700">
                {paragraphs.map((p, i) => (
                  <p
                    key={i}
                    className={
                      i === 0
                        ? "flow-root whitespace-pre-line first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:text-7xl first-letter:font-black first-letter:leading-[0.8] first-letter:text-heading-deep"
                        : "whitespace-pre-line"
                    }
                  >
                    {p}
                  </p>
                ))}
              </div>
            </Reveal>
            <Reveal delay={0.15}>
              <dl className="sticky top-28 divide-y divide-black/5 rounded-2xl bg-[color:var(--surface)] p-6 ring-1 ring-black/5">
                {[
                  { label: "Author", value: book.author || "Maekandex" },
                  book.category ? { label: "Category", value: book.category } : null,
                  { label: "Format", value: "Ebook, read online" },
                  book.pages ? { label: "Length", value: `${book.pages} pages` } : null,
                  { label: "Delivery", value: "Instant, in your library" },
                  { label: "Price", value: formatNaira(book.priceNaira) },
                ]
                  .filter(Boolean)
                  .map((row) => (
                    <div key={row!.label} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                      <dt className="text-sm text-gray-500">{row!.label}</dt>
                      <dd className="text-right text-sm font-bold text-heading-deep">{row!.value}</dd>
                    </div>
                  ))}
              </dl>
            </Reveal>
          </div>
        </section>
      )}

      {/* ---------- Checkout ---------- */}
      {lightBetween && <Wave fill="#1c0b16" className={`-mb-px ${paragraphs.length ? "bg-white" : ""}`} />}
      <section id="buy" className="grain relative isolate scroll-mt-20 overflow-hidden bg-[#1c0b16] py-20 sm:py-28">
        <div className="animate-orb-b absolute -left-24 top-1/3 -z-10 h-[28rem] w-[28rem] rounded-full bg-brand-magenta/30 blur-[110px]" />
        <div className="mx-auto grid max-w-5xl items-start gap-10 px-5 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
          <Reveal>
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-academy-discount">Checkout</p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-white sm:text-6xl">Get your copy today</h2>
            <div className="mt-8 flex items-center gap-5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
              <div className="book3d-scene w-16 shrink-0">
                <Book3D book={book} thickness={10} coverWidth={160} style={{ transform: "rotateY(-24deg)" }} />
              </div>
              <div className="min-w-0">
                <p className="truncate font-bold text-white">{book.title}</p>
                <p className="text-sm text-white/50">Ebook{book.author ? ` · ${book.author}` : ""}</p>
              </div>
            </div>
            <dl className="mt-6 space-y-3 text-sm">
              {book.compareAtNaira && (
                <>
                  <div className="flex justify-between text-white/60">
                    <dt>Original price</dt>
                    <dd className="line-through">{formatNaira(book.compareAtNaira)}</dd>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <dt>You save</dt>
                    <dd>−{formatNaira(book.compareAtNaira - book.priceNaira)}</dd>
                  </div>
                </>
              )}
              <div className="flex items-baseline justify-between border-t border-white/10 pt-4 text-white">
                <dt className="font-semibold">Total</dt>
                <dd className="text-3xl font-black">{formatNaira(book.priceNaira)}</dd>
              </div>
            </dl>
            <ul className="mt-8 space-y-3 text-sm text-white/70">
              <li className="flex items-center gap-3"><ShieldCheck className="size-5 text-academy-discount" /> Card, bank transfer or USSD via Nomba</li>
              <li className="flex items-center gap-3"><BookOpen className="size-5 text-academy-discount" /> Start reading right after payment</li>
              <li className="flex items-center gap-3"><Library className="size-5 text-academy-discount" /> Yours for good, on every device</li>
            </ul>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="rounded-[1.75rem] bg-white p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)] sm:p-8">
              <div className="mb-6 flex items-center justify-between">
                <span className="text-lg font-bold text-heading-deep">{owned ? "Your copy" : "Checkout"}</span>
                <span className="flex items-center gap-2 rounded-full bg-[#0C0C0C] px-3 py-1.5 text-xs font-bold text-white">
                  <span className="size-2 animate-pulse rounded-full bg-emerald-400" /> nomba
                </span>
              </div>
              <BuyForm bookId={book.id} priceNaira={book.priceNaira} viewerEmail={viewer?.email ?? null} owned={owned} ownBook={ownBook} />
              {!viewer && (
                <p className="mt-5 text-center text-sm text-gray-500">
                  Already bought this?{" "}
                  <Link href={`/login?next=${encodeURIComponent(`/read/${book.id}`)}`} className="font-semibold text-brand hover:underline">
                    Sign in to read it
                  </Link>
                </p>
              )}
            </div>
          </Reveal>
        </div>
      </section>
      <Wave fill="#1c0b16" flip className="-mt-px" />

      {/* ---------- Author ---------- */}
      {authorProfile && authorProfile.bio && (
        <section className="mx-auto max-w-6xl px-5 pt-20 sm:px-6 sm:pt-28">
          <Reveal>
            <div className="flex flex-col gap-6 rounded-[2rem] bg-white p-7 ring-1 ring-black/5 sm:flex-row sm:items-center sm:p-10">
              <span className="flex size-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-magenta to-brand text-3xl font-black text-white">
                {authorProfile.penName.charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">About the author</p>
                <p className="mt-2 text-2xl font-black text-heading-deep">{authorProfile.penName}</p>
                <p className="mt-2 line-clamp-4 whitespace-pre-line text-gray-600">{authorProfile.bio}</p>
              </div>
              {authorHref && (
                <Link href={authorHref} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-glass px-5 py-3 font-semibold text-heading-deep hover:bg-glass-soft">
                  All books <ArrowRight className="size-4" />
                </Link>
              )}
            </div>
          </Reveal>
        </section>
      )}

      {/* ---------- Reviews ---------- */}
      <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-20 sm:px-6 sm:pt-28">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">Reviews</p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-6xl">What readers say</h2>
          </div>
          {book.ratingCount > 0 && (
            <div className="flex items-center gap-3">
              <span className="text-5xl font-black text-heading-deep">{book.ratingAvg}</span>
              <div>
                <Stars value={book.ratingAvg ?? 0} size={18} className="text-academy-discount" />
                <p className="text-sm text-gray-500">{book.ratingCount} review{book.ratingCount > 1 ? "s" : ""}</p>
              </div>
            </div>
          )}
        </Reveal>
        {owned && (
          <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-glass-soft p-4">
            <p className="text-sm font-semibold text-heading-deep">{myReview ? "Thanks for your review!" : "You own this book — tell other readers what you think."}</p>
            <ReviewButton bookId={book.id} title={book.title} initial={myReview ? { rating: myReview.rating, body: myReview.body } : null} />
          </div>
        )}
        {reviews.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-dashed border-heading-deep/15 bg-white p-8 text-center text-gray-500">No reviews yet. Readers who buy the book can leave one.</p>
        ) : (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {reviews.slice(0, 8).map((r) => (
              <figure key={r.userId} className="rounded-2xl bg-white p-6 ring-1 ring-black/5">
                <Stars value={r.rating} className="text-academy-discount" />
                {r.body && <blockquote className="mt-3 whitespace-pre-line text-gray-700">{r.body}</blockquote>}
                <figcaption className="mt-4 text-sm font-semibold text-heading-deep">{r.name} <span className="font-normal text-gray-400">· verified reader</span></figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      {moreByAuthor.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pt-20 sm:px-6 sm:pt-28">
          <h2 className="font-display text-3xl font-semibold text-heading-deep sm:text-4xl">More from {book.author || "Maekandex"}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {moreByAuthor.map((b) => (
              <Link key={b.id} href={`/books/${b.slug}`} className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:ring-brand/30">
                <div className="book3d-scene w-14 shrink-0">
                  <Book3D book={b} thickness={9} coverWidth={140} style={{ transform: "rotateY(-20deg)" }} />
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

      {/* ---------- FAQ ---------- */}
      <section className="mx-auto max-w-3xl px-5 py-20 sm:px-6 sm:py-28">
        <Reveal className="text-center">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">Questions</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-6xl">Good to know</h2>
        </Reveal>
        <Stagger className="mt-10 space-y-3" gap={0.06}>
          {FAQS.map((faq) => (
            <StaggerItem key={faq.question}>
              <AccordionItem title={faq.question}>{faq.answer}</AccordionItem>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <SiteFooter />

      {!owned && !ownBook && <MobileBuyBar
        title={book.title}
        price={formatNaira(book.priceNaira)}
        compareAt={book.compareAtNaira ? formatNaira(book.compareAtNaira) : undefined}
      />}
    </div>
  );
}
