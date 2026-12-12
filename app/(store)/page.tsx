import type { CSSProperties } from "react";
import { ArrowDown, ArrowRight, BookOpen, ShieldCheck, Smartphone } from "lucide-react";
import { Magnetic, Reveal } from "@/component/motion";
import { Rise } from "@/component/TextReveal";
import { SiteFooter } from "@/component/SiteFooter";
import { SiteHeader } from "@/component/SiteHeader";
import { AuthorsBand, ClosingCta, HeroStage, HowItWorks, Spotlight, Ticker } from "@/component/store/Sections";
import { Sparkle, Squiggle, Wave } from "@/component/store/Shapes";
import { BookBrowser } from "@/component/store/BookBrowser";
import { listBooks } from "@/lib/books";

export const dynamic = "force-dynamic";

/** Headline words rise one by one (pure CSS, visible from first paint). */
function Word({ children, i, className = "" }: { children: React.ReactNode; i: number; className?: string }) {
  return (
    <span className="inline-block overflow-hidden pb-[0.12em] align-bottom">
      <span className={`word-rise ${className}`} style={{ "--d": `${0.15 + i * 0.07}s` } as CSSProperties}>
        {children}
      </span>
    </span>
  );
}

export default async function BookstorePage() {
  const books = await listBooks({ publishedOnly: true });

  return (
    <div className="bg-[color:var(--surface)] text-gray-900">
      <SiteHeader cta={books.length ? { href: "#books", label: "Browse books" } : undefined} />

      {/* ---------- Hero ---------- */}
      <section className="grain relative isolate overflow-hidden bg-[#1c0b16] pt-28 sm:pt-36 lg:min-h-[94vh]">
        <div className="animate-orb-a absolute -left-32 top-0 -z-10 h-[34rem] w-[34rem] rounded-full bg-brand-magenta/35 blur-[110px]" />
        <div className="animate-orb-b absolute -right-24 bottom-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-brand/40 blur-[110px]" />
        <Sparkle className="spin-slow absolute left-[46%] top-[18%] -z-10 hidden size-5 text-academy-discount/70 lg:block" />
        <Sparkle className="spin-slow absolute bottom-[22%] left-[6%] -z-10 size-3 text-white/40" />

        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 sm:px-6 sm:pb-32 lg:grid-cols-[1.1fr_0.9fr] lg:gap-6">
          <div className="order-2 text-center lg:order-1 lg:text-left">
            <Rise y={12}>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 backdrop-blur">
                <span className="size-1.5 animate-pulse rounded-full bg-academy-discount" /> Maekandex Bookstore
              </span>
            </Rise>
            <h1
              aria-label="Great books by African authors. Read them anywhere."
              className="mt-7 font-display text-[3rem] font-semibold leading-[0.98] tracking-tight text-white sm:text-7xl lg:text-[5.6rem]"
            >
              <span aria-hidden>
                <Word i={0}>Great</Word> <Word i={1}>books</Word> <Word i={2}>by</Word>{" "}
                <span className="relative inline-block">
                  <Word i={3}>African</Word>
                  <Squiggle className="absolute -bottom-1 left-0 h-3 w-full sm:-bottom-2 sm:h-4" />
                </span>{" "}
                <Word i={4}>authors.</Word>
                <br />
                <Word i={5} className="italic text-academy-discount">Read</Word> <Word i={6} className="italic text-academy-discount">them</Word>{" "}
                <Word i={7} className="italic text-academy-discount">anywhere.</Word>
              </span>
            </h1>
            <Rise delay={0.55} y={16}>
              <p className="mx-auto mt-7 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl lg:mx-0">
                Pay in Naira and start reading in seconds — on your phone, tablet or laptop. Your library follows you everywhere.
              </p>
            </Rise>
            <Rise delay={0.7} y={16}>
              <div className="mt-9 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
                <Magnetic>
                  <a
                    href="#books"
                    className="group inline-flex items-center gap-2 rounded-full bg-academy-discount px-8 py-4 text-base font-bold text-academy-discount-fg shadow-[0_15px_40px_-10px_rgba(232,163,61,0.6)] transition hover:bg-white"
                  >
                    Browse books <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
                  </a>
                </Magnetic>
                <a href="#how" className="inline-flex items-center gap-2 px-4 py-3 font-semibold text-white/80 transition hover:text-white">
                  How it works <ArrowDown className="size-4" />
                </a>
              </div>
            </Rise>
            <Rise delay={0.85} y={10}>
              <div className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm text-white/60 lg:justify-start">
                <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-academy-discount" /> Secured by Nomba</span>
                <span className="flex items-center gap-2"><BookOpen className="size-4 text-academy-discount" /> Free sample of every book</span>
                <span className="flex items-center gap-2"><Smartphone className="size-4 text-academy-discount" /> Any device</span>
              </div>
            </Rise>
          </div>

          <div className="order-1 lg:order-2">
            <HeroStage books={books} />
          </div>
        </div>

        <Wave fill="var(--surface)" className="absolute inset-x-0 bottom-[-1px]" />
      </section>

      <Ticker />

      {/* ---------- Collection ---------- */}
      <section id="books" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-16 sm:px-6 sm:pt-24">
        <Reveal className="mb-12 flex flex-col gap-3 sm:mb-16 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.25em] text-brand">
              <Sparkle className="size-3.5" /> The collection
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-6xl">
              {books.length === 1 ? (
                <>
                  Our <em className="text-brand">first</em> book
                </>
              ) : (
                <>
                  Books worth <em className="text-brand">staying up</em> for
                </>
              )}
            </h2>
          </div>
          {books.length > 1 && <p className="font-display text-lg italic text-gray-500">{books.length} titles</p>}
        </Reveal>

        {books.length === 0 ? (
          <Reveal>
            <div className="blob-morph mx-auto max-w-xl bg-glass-soft px-10 py-20 text-center">
              <p className="font-display text-3xl font-semibold text-heading-deep">New books are on the way</p>
              <p className="mt-2 text-gray-500">Please check back soon.</p>
            </div>
          </Reveal>
        ) : books.length === 1 ? (
          <Spotlight book={books[0]} />
        ) : (
          <BookBrowser books={books} />
        )}
      </section>

      <HowItWorks />

      <AuthorsBand />

      {books.length > 0 && <ClosingCta books={books} />}

      <SiteFooter />
    </div>
  );
}
