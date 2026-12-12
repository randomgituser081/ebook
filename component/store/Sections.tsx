import Link from "next/link";
import type { CSSProperties } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  BookOpen,
  CreditCard,
  Library,
  PenLine,
  ShieldCheck,
  Smartphone,
  Star,
} from "lucide-react";
import { Book3D, coverPalette } from "@/component/Book3D";
import { Magnetic, Reveal, Stagger, StaggerItem } from "@/component/motion";
import { TiltBook } from "@/component/TiltBook";
import { ArchLines, RotatingBadge, Sparkle } from "@/component/store/Shapes";
import type { Book } from "@/lib/books";
import { formatNaira } from "@/lib/format";

const isNew = (book: Book) => Date.now() - book.createdAt < 30 * 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------------------------
// Hero stage: the latest books standing in a glowing arch, with a rotating sticker and two
// floating, tilted cards. Nothing here is a plain rectangle sitting on a grid.
// ---------------------------------------------------------------------------------------------
export function HeroStage({ books }: { books: Book[] }) {
  const [front, ...rest] = books.slice(0, 3);
  const cheapest = books.length ? Math.min(...books.map((b) => b.priceNaira)) : null;

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[340px] sm:max-w-[420px] lg:max-w-[470px]">
      {/* glow + morphing blob */}
      <div className="blob-morph glow-pulse absolute inset-[6%] -z-10 bg-gradient-to-br from-brand-magenta/60 via-brand/40 to-academy-discount/30 blur-2xl" />
      {/* the arch */}
      <div className="absolute inset-x-[7%] bottom-0 top-[4%] overflow-hidden rounded-t-full bg-gradient-to-b from-white/[0.14] via-white/[0.05] to-transparent ring-1 ring-white/15 [mask-image:linear-gradient(to_bottom,black_55%,transparent_98%)]">
        <ArchLines color="rgba(255,255,255,0.12)" />
      </div>

      {front ? (
        <div className="absolute inset-x-[20%] top-[17%]">
          {rest.map((book, i) => (
            <div
              key={book.id}
              aria-hidden
              className="book3d-scene absolute inset-0 opacity-80"
              style={{
                transform: `translateX(${(i % 2 ? 1 : -1) * (30 + i * 6)}%) translateY(${8 + i * 4}%) scale(${0.82 - i * 0.05}) rotate(${i % 2 ? 7 : -7}deg)`,
                zIndex: -1 - i,
              }}
            >
              <Book3D book={book} thickness={20} coverWidth={360} style={{ transform: `rotateY(${i % 2 ? 26 : -30}deg) rotateX(6deg)` }} />
            </div>
          ))}
          <TiltBook book={front} thickness={30} coverWidth={600} />
        </div>
      ) : (
        <div className="absolute inset-x-[22%] top-[22%] grid aspect-[3/4] place-items-center rounded-xl border border-dashed border-white/25 text-sm text-white/50">
          New books soon
        </div>
      )}

      {/* rotating sticker, breaking out of the arch */}
      <RotatingBadge
        text="PAY IN NAIRA • READ IN SECONDS • "
        className="absolute -right-2 top-[6%] size-24 sm:-right-6 sm:size-28"
        bg="#e8a33d"
        ring="#5b2a4a"
        textColor="#3b1d30"
      >
        <BookOpen className="size-7 text-[#3b1d30]" />
      </RotatingBadge>

      {/* floating card: reading progress (illustrates the library) */}
      <div
        className="float-a absolute -left-4 bottom-[16%] w-[58%] max-w-[220px] rounded-2xl bg-white/95 p-3.5 shadow-[0_24px_50px_-18px_rgba(0,0,0,0.6)] backdrop-blur sm:-left-10"
        style={{ "--tilt": "-6deg" } as CSSProperties}
      >
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand">Continue reading</p>
        <p className="mt-1 truncate font-display text-sm font-semibold text-heading-deep">{front?.title ?? "Your next book"}</p>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-glass">
          <div className="h-full w-[42%] rounded-full bg-gradient-to-r from-brand to-brand-magenta" />
        </div>
        <p className="mt-1.5 text-[11px] text-gray-500">Picks up where you stopped</p>
      </div>

      {/* floating price tag */}
      {cheapest !== null && (
        <div
          className="float-b absolute -right-1 bottom-[30%] flex items-center gap-2 rounded-full bg-heading-deep py-2 pl-2 pr-4 text-white shadow-[0_18px_40px_-14px_rgba(0,0,0,0.7)] ring-1 ring-white/15 sm:-right-8"
          style={{ "--tilt": "5deg" } as CSSProperties}
        >
          <span className="grid size-8 place-items-center rounded-full bg-academy-discount text-academy-discount-fg">
            <Sparkle className="size-3.5" />
          </span>
          <span className="text-xs leading-tight">
            <span className="block text-white/60">Books from</span>
            <span className="font-black">{formatNaira(cheapest)}</span>
          </span>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Ticker: two bands crossing at an angle, running in opposite directions.
// ---------------------------------------------------------------------------------------------
const TICKER_A = ["Read instantly in your browser", "Card, transfer or USSD", "Your library on every device", "Secured by Nomba"];
const TICKER_B = ["Books by African authors", "Free sample of every book", "Pick up where you left off", "Authors keep 80%"];

function Band({ items, className, reverse }: { items: string[]; className: string; reverse?: boolean }) {
  const row = [...items, ...items, ...items, ...items];
  return (
    <div className={`flex w-[110%] -translate-x-[5%] overflow-hidden py-3.5 ${className}`}>
      <div className={`${reverse ? "animate-marquee-reverse" : "animate-marquee"} flex w-max shrink-0 gap-8`}>
        {[...row, ...row].map((text, i) => (
          <span key={i} className="flex items-center gap-8 whitespace-nowrap text-sm font-bold uppercase tracking-[0.14em] sm:text-base">
            {text}
            <Sparkle className="size-3.5 opacity-70" />
          </span>
        ))}
      </div>
    </div>
  );
}

export function Ticker() {
  return (
    <div aria-hidden className="relative -mt-6 overflow-x-clip py-10 sm:-mt-10">
      <Band items={TICKER_B} reverse className="absolute inset-x-0 top-1/2 -translate-y-1/2 rotate-[2.2deg] bg-heading-deep text-white/70" />
      <Band items={TICKER_A} className="relative -rotate-[2.2deg] bg-academy-discount text-[#3b1d30] shadow-[0_20px_40px_-20px_rgba(91,42,74,0.5)]" />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Prices, rating
// ---------------------------------------------------------------------------------------------
function PriceTag({ book }: { book: Book }) {
  return (
    <span className="relative inline-flex items-baseline gap-2 bg-academy-discount py-2.5 pl-7 pr-5 text-[#3b1d30] [clip-path:polygon(14px_0,100%_0,100%_100%,14px_100%,0_50%)]">
      <span className="absolute left-[9px] top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-[#3b1d30]/40" />
      <span className="text-3xl font-black">{formatNaira(book.priceNaira)}</span>
      {book.compareAtNaira && <span className="text-sm font-semibold line-through opacity-60">{formatNaira(book.compareAtNaira)}</span>}
    </span>
  );
}

function Rating({ book, light }: { book: Book; light?: boolean }) {
  if (!book.ratingCount) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${light ? "text-white" : "text-heading-deep"}`}>
      <Star className="size-4 fill-academy-discount text-academy-discount" /> {book.ratingAvg}
      <span className="font-normal opacity-50">({book.ratingCount})</span>
    </span>
  );
}

// ---------------------------------------------------------------------------------------------
// Spotlight: a single book, standing in a tall arch, with its story set beside it — no card.
// ---------------------------------------------------------------------------------------------
export function Spotlight({ book }: { book: Book }) {
  const p = coverPalette(book.id);
  return (
    <Reveal>
      <div className="relative grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-20">
        <div className="relative mx-auto w-full max-w-[420px]">
          <span aria-hidden className="outline-num pointer-events-none absolute -left-6 -top-16 font-display text-[9rem] font-bold leading-none sm:-left-16 sm:text-[12rem]">
            01
          </span>
          <div
            className="relative aspect-[4/5] overflow-hidden rounded-t-full [mask-image:linear-gradient(to_bottom,black_70%,transparent)]"
            style={{ background: `linear-gradient(180deg, ${p.to}33 0%, ${p.to}12 60%, #ffffff 100%)` }}
          >
            <ArchLines color={`${p.to}40`} />
            <div className="blob-morph absolute -bottom-10 left-1/2 h-40 w-3/4 -translate-x-1/2 bg-heading-deep/10 blur-2xl" />
          </div>
          <div className="absolute inset-x-[21%] top-[15%]">
            <TiltBook book={book} thickness={28} intro={false} coverWidth={600} />
          </div>
          <RotatingBadge
            text={isNew(book) ? "NEW • JUST RELEASED • NEW • " : "FEATURED • STAFF PICK • "}
            className="absolute -right-3 top-[10%] size-24 sm:-right-8 sm:size-28"
          >
            <Sparkle className="size-6 text-academy-discount" />
          </RotatingBadge>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-3">
            {book.category && (
              <span className="rounded-full bg-heading-deep px-3.5 py-1 text-xs font-bold uppercase tracking-[0.18em] text-white">{book.category}</span>
            )}
            <Rating book={book} />
          </div>
          <h3 className="mt-5 font-display text-5xl font-semibold leading-[0.98] tracking-tight text-heading-deep sm:text-6xl lg:text-7xl">{book.title}</h3>
          {book.author && (
            <p className="mt-4 font-display text-xl italic text-brand">
              by{" "}
              {book.authorSlug ? (
                <Link href={`/authors/${book.authorSlug}`} className="underline decoration-brand/30 underline-offset-4 hover:decoration-brand">
                  {book.author}
                </Link>
              ) : (
                book.author
              )}
            </p>
          )}
          {book.subtitle && <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-600">{book.subtitle}</p>}
          {book.highlights.length > 0 && (
            <ul className="mt-6 flex max-w-xl flex-wrap gap-2">
              {book.highlights.slice(0, 4).map((h, i) => (
                <li key={i} className="rounded-full border border-heading-deep/15 bg-white px-3.5 py-1.5 text-sm text-heading-deep">
                  {h}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <PriceTag book={book} />
            <Magnetic>
              <Link
                href={`/books/${book.slug}`}
                className="group inline-flex items-center gap-2 rounded-full bg-heading-deep px-7 py-4 font-bold text-white shadow-lg shadow-heading-deep/25 transition hover:bg-[#8e427d]"
              >
                View book <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </Magnetic>
            {book.hasSample && (
              <Link href={`/read/${book.id}?sample=1`} className="font-semibold text-heading-deep underline decoration-heading-deep/25 underline-offset-4 hover:decoration-heading-deep">
                Read a free sample
              </Link>
            )}
          </div>
        </div>
      </div>
    </Reveal>
  );
}

// ---------------------------------------------------------------------------------------------
// Grid: books in tinted arches, set on a staggered rhythm (middle column drops lower).
// ---------------------------------------------------------------------------------------------
export function BookGrid({ books }: { books: Book[] }) {
  return (
    <Stagger className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:pb-16" gap={0.1}>
      {books.map((book, i) => {
        const p = coverPalette(book.id);
        return (
          <StaggerItem key={book.id} className={i % 3 === 1 ? "lg:translate-y-16" : ""}>
            <Link href={`/books/${book.slug}`} className="group block">
              <div
                className="relative flex aspect-[5/6] items-end justify-center overflow-hidden rounded-t-full rounded-b-[2rem] px-[18%] pb-[12%] transition duration-500 group-hover:-translate-y-1.5"
                style={{ background: `linear-gradient(180deg, ${p.to}30 0%, ${p.to}14 65%, ${p.to}1c 100%)` }}
              >
                <ArchLines color={`${p.to}38`} />
                {isNew(book) && (
                  <span className="absolute right-[14%] top-[16%] z-10 rotate-12 rounded-full bg-academy-discount px-3 py-1 text-[11px] font-black uppercase tracking-wider text-academy-discount-fg shadow-lg">
                    New
                  </span>
                )}
                <div className="absolute -bottom-12 left-1/2 h-24 w-3/4 -translate-x-1/2 rounded-full bg-heading-deep/20 blur-2xl transition duration-500 group-hover:bg-heading-deep/30" />
                <div className="book3d-scene relative w-full">
                  <Book3D
                    book={book}
                    thickness={22}
                    coverWidth={360}
                    className="transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] [transform:rotateY(-28deg)_rotateX(6deg)] group-hover:[transform:rotateY(-10deg)_rotateX(2deg)_translateY(-12px)]"
                  />
                </div>
              </div>
              <div className="px-1 pt-5">
                <div className="flex items-center justify-between gap-3">
                  {book.category ? <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{book.category}</span> : <span />}
                  <Rating book={book} />
                </div>
                <h3 className="mt-2 font-display text-2xl font-semibold leading-tight text-heading-deep">{book.title}</h3>
                {book.author && <p className="mt-1 font-display italic text-gray-500">by {book.author}</p>}
                <div className="mt-4 flex items-center justify-between border-t border-dashed border-heading-deep/15 pt-4">
                  <span className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-heading-deep">{formatNaira(book.priceNaira)}</span>
                    {book.compareAtNaira && <span className="text-sm text-gray-400 line-through">{formatNaira(book.compareAtNaira)}</span>}
                  </span>
                  <span className="flex size-11 items-center justify-center rounded-full bg-heading-deep text-white transition group-hover:rotate-[-35deg] group-hover:bg-academy-discount group-hover:text-academy-discount-fg">
                    <ArrowRight className="size-5" />
                  </span>
                </div>
              </div>
            </Link>
          </StaggerItem>
        );
      })}
    </Stagger>
  );
}

// ---------------------------------------------------------------------------------------------
// How it works: oversized outline numerals, blob icons, a marching wavy path, zig-zag rhythm.
// ---------------------------------------------------------------------------------------------
const STEPS = [
  { icon: BookOpen, title: "Pick a book", text: "Browse the collection and read a free sample of any book before you buy." },
  { icon: CreditCard, title: "Pay with Nomba", text: "Card, bank transfer or USSD — in Naira, on a secure checkout." },
  { icon: Library, title: "Read in seconds", text: "It opens in your library on any phone, tablet or computer, right where you left off." },
];

export function HowItWorks() {
  return (
    <section id="how" className="relative scroll-mt-24 overflow-x-clip py-24 sm:py-32">
      <div aria-hidden className="blob-morph absolute -left-40 top-10 -z-10 h-[28rem] w-[28rem] bg-brand-magenta/[0.07] blur-2xl" />
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Reveal className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">How it works</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-6xl">
            From checkout to <em className="text-brand">chapter one</em> in minutes.
          </h2>
        </Reveal>

        <div className="relative mt-16 sm:mt-20">
          <svg aria-hidden viewBox="0 0 1000 260" preserveAspectRatio="none" className="absolute inset-x-0 top-6 hidden h-[260px] w-full md:block">
            <path
              d="M90 70 C 260 -10, 330 250, 500 190 S 760 10, 910 110"
              fill="none"
              stroke="#a14f5b"
              strokeOpacity="0.35"
              strokeWidth="2"
              strokeDasharray="8 12"
              strokeLinecap="round"
              className="dash-march"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <Stagger className="relative grid gap-14 md:grid-cols-3 md:gap-10" gap={0.18}>
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <StaggerItem key={title} className={i === 1 ? "md:mt-36" : i === 2 ? "md:mt-12" : ""}>
                <div className="relative">
                  <span aria-hidden className="outline-num absolute -top-10 left-12 font-display text-[7.5rem] font-bold leading-none">
                    0{i + 1}
                  </span>
                  <div className={`blob-morph relative grid size-20 place-items-center bg-heading-deep text-white shadow-xl shadow-heading-deep/30 ${i === 1 ? "bg-brand" : ""}`} style={{ animationDelay: `${i * -3}s` }}>
                    <Icon className="size-8" />
                  </div>
                  <h3 className="mt-7 font-display text-2xl font-semibold text-heading-deep">{title}</h3>
                  <p className="mt-2 max-w-xs text-base leading-relaxed text-gray-600">{text}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// For authors: a slanted dark band, a huge shimmering 80%, and the author studio as floating cards.
// ---------------------------------------------------------------------------------------------
const AUTHOR_POINTS = [
  { icon: PenLine, title: "Publish in minutes", text: "PDF, cover, price. We count the pages and cut a free sample." },
  { icon: BadgeCheck, title: "Verified authors", text: "A quick ID check keeps the store safe for everyone." },
  { icon: Banknote, title: "Paid to your bank", text: "80% of every sale, sent automatically through Nomba." },
  { icon: ShieldCheck, title: "Protected reading", text: "Read in our reader only — watermarked, no downloads." },
];

export function AuthorsBand() {
  return (
    <section className="grain relative isolate overflow-hidden bg-[#1c0b16] py-28 text-white [clip-path:polygon(0_5%,100%_0,100%_95%,0_100%)] sm:py-36">
      <div className="animate-orb-a absolute -right-40 top-10 -z-10 h-[30rem] w-[30rem] rounded-full bg-brand-magenta/30 blur-[110px]" />
      <div className="animate-orb-b absolute -left-32 bottom-0 -z-10 h-[26rem] w-[26rem] rounded-full bg-academy-discount/15 blur-[110px]" />

      <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 sm:px-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Reveal>
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-academy-discount">For authors</p>
          <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.02] tracking-tight sm:text-6xl">Written a book? Sell it here and keep</h2>
          <p className="text-shimmer -mt-2 font-display text-[7.5rem] font-bold leading-none tracking-tighter sm:text-[11rem]">80%</p>
          <p className="max-w-xl text-lg leading-relaxed text-white/70">
            Upload your PDF and set your price. We handle payments, the protected reader and your readers&apos; library — and your earnings go straight to
            your bank account, automatically.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Magnetic>
              <Link
                href="/sell"
                className="group inline-flex items-center gap-2 rounded-full bg-academy-discount px-8 py-4 font-bold text-academy-discount-fg shadow-[0_15px_40px_-10px_rgba(232,163,61,0.6)] transition hover:bg-white"
              >
                Start publishing <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
              </Link>
            </Magnetic>
            <Link href="/author" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-7 py-4 font-semibold text-white transition hover:bg-white/10">
              Author sign in
            </Link>
          </div>
        </Reveal>

        {/* the author studio, as floating tilted cards (illustration) */}
        <div className="relative mx-auto h-[380px] w-full max-w-[420px] sm:h-[420px]" aria-hidden>
          <div className="blob-morph absolute inset-[12%] bg-gradient-to-br from-brand-magenta/40 to-brand/20 blur-xl" />
          <div className="float-a absolute left-0 top-2 w-[78%] rounded-3xl bg-white p-5 text-heading-deep shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)]" style={{ "--tilt": "-5deg" } as CSSProperties}>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gray-400">Your balance</p>
            <p className="mt-1 font-display text-4xl font-semibold">₦24,000</p>
            <div className="mt-4 flex h-16 items-end gap-1.5">
              {[30, 48, 36, 62, 44, 80, 58, 92, 70].map((h, i) => (
                <span key={i} className="flex-1 rounded-t-md bg-gradient-to-t from-brand to-brand-magenta" style={{ height: `${h}%`, opacity: 0.45 + i * 0.06 }} />
              ))}
            </div>
          </div>
          <div className="float-b absolute right-0 top-[44%] w-[72%] rounded-2xl bg-heading-deep p-4 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/15" style={{ "--tilt": "4deg" } as CSSProperties}>
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-academy-discount text-academy-discount-fg">
                <Banknote className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">Payout sent</span>
                <span className="block truncate text-xs text-white/60">₦24,000 → GTBank ••6789</span>
              </span>
            </div>
          </div>
          <div className="float-a absolute bottom-2 left-[8%] flex items-center gap-2.5 rounded-full bg-white py-2 pl-2 pr-4 text-heading-deep shadow-[0_20px_40px_-14px_rgba(0,0,0,0.7)]" style={{ "--tilt": "-3deg", animationDelay: "-3s" } as CSSProperties}>
            <span className="grid size-8 place-items-center rounded-full bg-emerald-500 text-white">
              <BadgeCheck className="size-4" />
            </span>
            <span className="text-sm font-bold">New sale · +₦2,400</span>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-20 grid max-w-6xl gap-x-10 gap-y-8 px-5 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {AUTHOR_POINTS.map(({ icon: Icon, title, text }, i) => (
          <Reveal key={title} className={i % 2 ? "lg:mt-10" : ""}>
            <Icon className="size-7 text-academy-discount" />
            <p className="mt-3 font-display text-xl font-semibold">{title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-white/60">{text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// Closing call to action: a big morphing blob with books tumbling round its edge.
// ---------------------------------------------------------------------------------------------
export function ClosingCta({ books }: { books: Book[] }) {
  const around = books.slice(0, 3);
  const spots = [
    "-left-[3%] -top-[4%] w-24 rotate-[-14deg]",
    "-right-[2%] top-[2%] w-20 rotate-[12deg]",
    "right-[10%] -bottom-[6%] w-[4.5rem] rotate-[-6deg]",
  ];
  return (
    <section className="relative px-4 pb-24 pt-10 sm:pb-32">
      <Reveal>
        <div className="relative mx-auto max-w-5xl">
          <div className="blob-morph absolute inset-0 bg-gradient-to-br from-[#f7d9a6] via-[#f2c9dc] to-[#d9a6c8]" />
          <div className="relative px-6 py-24 text-center sm:px-16 sm:py-32">
            {around.map((book, i) => (
              <div key={book.id} aria-hidden className={`book3d-scene float-a absolute hidden lg:block ${spots[i]}`} style={{ animationDelay: `${i * -2}s` } as CSSProperties}>
                <Book3D book={book} thickness={14} coverWidth={240} style={{ transform: `rotateY(${i % 2 ? 22 : -22}deg)` }} />
              </div>
            ))}
            <Sparkle className="mx-auto size-8 text-heading-deep" />
            <h2 className="mt-5 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-6xl">
              Your next read is <em className="text-brand">one click</em> away.
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-lg text-heading-deep/70">Read in seconds, pick up where you left off, and nothing to install.</p>
            <div className="mt-9 flex justify-center">
              <Magnetic>
                <a href="#books" className="group inline-flex items-center gap-2 rounded-full bg-heading-deep px-8 py-4 font-bold text-white shadow-xl shadow-heading-deep/30 transition hover:bg-[#8e427d]">
                  Choose a book <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
                </a>
              </Magnetic>
            </div>
            <p className="mt-6 flex items-center justify-center gap-2 text-sm text-heading-deep/60">
              <Smartphone className="size-4" /> Phone, tablet or laptop
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
