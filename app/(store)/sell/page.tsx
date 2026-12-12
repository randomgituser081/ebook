import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Banknote, BookOpen, FileUp, Landmark, ScrollText, ShieldCheck, UserRound } from "lucide-react";
import { AccordionItem } from "@/component/Accordion";
import { Magnetic, Reveal, Stagger, StaggerItem } from "@/component/motion";
import type { CSSProperties } from "react";
import { Rise } from "@/component/TextReveal";
import { RotatingBadge, Sparkle, Squiggle, Wave } from "@/component/store/Shapes";
import { SiteFooter } from "@/component/SiteFooter";
import { SiteHeader } from "@/component/SiteHeader";
import { defaultCommissionBps } from "@/lib/authors";
import { getViewer } from "@/lib/auth";
import { formatNaira } from "@/lib/format";
import { HOLD_DAYS, MIN_PAYOUT } from "@/lib/payouts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Publish your book",
  description: "Sell your ebook on Maekandex Bookstore. Keep 80% of every sale, paid straight to your Nigerian bank account.",
};

export default async function SellPage() {
  const viewer = await getViewer();
  const keep = 100 - defaultCommissionBps() / 100;
  const start = viewer?.authorStatus ? "/author" : viewer ? "/author" : "/login?next=/author&as=author";
  const example = 5000;

  const steps = [
    { icon: UserRound, title: "Create your author profile", text: "Your author name, a short bio and how to reach you." },
    { icon: BadgeCheck, title: "Verify your identity", text: "Upload your international passport, NIN slip or national ID card. We check it by hand." },
    { icon: Landmark, title: "Add your bank account", text: "In your own name — we confirm it with your bank instantly." },
    { icon: ScrollText, title: "Sign the author agreement", text: "You confirm the book is yours and take responsibility for copyright." },
    { icon: FileUp, title: "Upload and sell", text: "Add your PDF, cover and price. Once reviewed, it's on sale." },
  ];

  return (
    <div className="bg-[color:var(--surface)] text-gray-900">
      <SiteHeader cta={{ href: start, label: viewer?.authorStatus ? "Author studio" : "Start publishing" }} />
      <section className="grain relative isolate overflow-hidden bg-[#1c0b16] pt-32 sm:pt-40">
        <div className="animate-orb-a absolute -left-32 top-0 -z-10 h-[34rem] w-[34rem] rounded-full bg-brand-magenta/35 blur-[110px]" />
        <div className="animate-orb-b absolute -right-24 bottom-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-academy-discount/25 blur-[110px]" />
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 pb-28 sm:px-6 sm:pb-36 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="text-center lg:text-left">
            <Rise y={12}>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                <span className="size-1.5 animate-pulse rounded-full bg-academy-discount" /> For authors
              </span>
            </Rise>
            <Rise delay={0.1} y={18}>
              <h1 className="mt-7 font-display text-[2.9rem] font-semibold leading-[0.98] tracking-tight text-white sm:text-7xl lg:text-[5.4rem]">
                Publish your book.{" "}
                <span className="italic text-academy-discount">
                  Keep{" "}
                  <span className="relative inline-block">
                    {keep}%
                    <Squiggle className="absolute -bottom-2 left-0 h-3 w-full sm:h-4" />
                  </span>{" "}
                  of every sale.
                </span>
              </h1>
            </Rise>
            <Rise delay={0.55} y={16}>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/70 sm:text-xl lg:mx-0">
                Readers pay in Naira, read in our protected reader, and your earnings land in your bank account automatically.
              </p>
            </Rise>
            <Rise delay={0.7} y={16}>
              <div className="mt-9 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start">
                <Magnetic>
                  <Link href={start} className="group inline-flex items-center gap-2 rounded-full bg-academy-discount px-8 py-4 text-base font-bold text-academy-discount-fg shadow-[0_15px_40px_-10px_rgba(232,163,61,0.6)] transition hover:bg-white">
                    {viewer?.authorStatus ? "Open your author studio" : "Start publishing — it's free"} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Magnetic>
                <a href="#how" className="px-4 py-3 font-semibold text-white/80 hover:text-white">How it works</a>
              </div>
            </Rise>
          </div>
          <Rise delay={0.4} y={30}>
            <div className="relative mx-auto w-full max-w-[380px]">
              <div aria-hidden className="blob-morph glow-pulse absolute inset-[-8%] -z-10 bg-gradient-to-br from-brand-magenta/50 to-academy-discount/30 blur-2xl" />
              {/* a paper receipt with a torn bottom edge, tilted and floating */}
              <div className="float-a" style={{ "--tilt": "-3deg" } as CSSProperties}>
                <div className="bg-[#fffaf3] px-7 pb-12 pt-8 text-heading-deep shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] [clip-path:polygon(0_0,100%_0,100%_calc(100%-12px),95%_100%,90%_calc(100%-12px),85%_100%,80%_calc(100%-12px),75%_100%,70%_calc(100%-12px),65%_100%,60%_calc(100%-12px),55%_100%,50%_calc(100%-12px),45%_100%,40%_calc(100%-12px),35%_100%,30%_calc(100%-12px),25%_100%,20%_calc(100%-12px),15%_100%,10%_calc(100%-12px),5%_100%,0_calc(100%-12px))]">
                  <p className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.25em] text-brand">
                    <span>Example sale</span>
                    <span className="font-mono tracking-normal text-gray-400">#MKX-0001</span>
                  </p>
                  <p className="mt-5 text-sm text-gray-500">A reader buys your book for</p>
                  <p className="font-display text-5xl font-semibold">{formatNaira(example)}</p>
                  <div className="my-6 border-t-2 border-dashed border-heading-deep/15" />
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Maekandex ({100 - keep}%)</span>
                    <span>−{formatNaira(Math.round((example * (100 - keep)) / 100))}</span>
                  </div>
                  <div className="mt-4 flex items-end justify-between">
                    <span className="font-semibold">You get</span>
                    <span className="font-display text-5xl font-semibold text-brand">{formatNaira(Math.floor((example * keep) / 100))}</span>
                  </div>
                  <p className="mt-6 text-xs text-gray-400">Sent to your bank automatically.</p>
                </div>
              </div>
              <RotatingBadge text="NO SIGN-UP FEE • NO SIGN-UP FEE • " className="absolute -right-4 -top-8 size-24 sm:-right-10 sm:size-28" bg="#e8a33d" ring="#5b2a4a" textColor="#3b1d30">
                <Sparkle className="size-6 text-[#3b1d30]" />
              </RotatingBadge>
            </div>
          </Rise>
        </div>
        <Wave fill="var(--surface)" className="absolute inset-x-0 bottom-[-1px]" />
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-6 sm:py-28">
        <Reveal className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">How it works</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-6xl">From manuscript to <em className="text-brand">money</em> in five steps.</h2>
        </Reveal>
        <Stagger className="mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-5 lg:gap-8 lg:pb-20" gap={0.08}>
          {steps.map(({ icon: Icon, title, text }, i) => (
            <StaggerItem key={title} className={i % 2 ? "lg:translate-y-20" : ""}>
              <div className="relative">
                <span aria-hidden className="outline-num absolute -top-8 left-10 font-display text-[6rem] font-bold leading-none">{i + 1}</span>
                <span className={`blob-morph relative grid size-16 place-items-center text-white shadow-xl shadow-heading-deep/25 ${i % 2 ? "bg-brand" : "bg-heading-deep"}`} style={{ animationDelay: `${i * -2.5}s` }}>
                  <Icon className="size-6" />
                </span>
                <p className="mt-6 font-display text-xl font-semibold text-heading-deep">{title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{text}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <Wave fill="#ffffff" className="-mb-px" />
      <section className="bg-white py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 md:grid-cols-3 md:gap-10">
          {[
            { icon: Banknote, title: "Automatic payouts", text: `Sales clear after ${HOLD_DAYS} days, then we send them to your bank. Or tap “Withdraw” any time you have ${formatNaira(MIN_PAYOUT)} or more.` },
            { icon: ShieldCheck, title: "Your work, protected", text: "No downloads: books open only in our reader, watermarked with the buyer's email. Printing and copying are blocked." },
            { icon: BookOpen, title: "A real dashboard", text: "See every sale, your earnings by day, reader reviews and your payouts — all in your author studio." },
          ].map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} className={i === 1 ? "md:mt-14" : ""}>
              <div className="relative">
                <span className="blob-morph grid size-16 place-items-center bg-glass-soft text-brand" style={{ animationDelay: `${i * -4}s` }}>
                  <Icon className="size-7" />
                </span>
                <p className="mt-6 font-display text-2xl font-semibold text-heading-deep">{title}</p>
                <p className="mt-2 leading-relaxed text-gray-600">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
      <Wave fill="#ffffff" flip className="-mt-px" />

      <section className="mx-auto max-w-3xl px-5 py-20 sm:px-6 sm:py-28">
        <Reveal className="text-center">
          <h2 className="font-display text-4xl font-semibold tracking-tight text-heading-deep sm:text-6xl">Questions authors <em className="text-brand">ask</em></h2>
        </Reveal>
        <div className="mt-10 space-y-3">
          {[
            { q: "Why do you need my ID?", a: "To make sure the person being paid is the real author who signed the agreement. Only Maekandex admins can see it." },
            { q: "Do I give up my rights?", a: "No. You keep your copyright and can sell your book elsewhere. You can take it off sale any time; buyers keep their copies." },
            { q: "What books are allowed?", a: "Books you wrote or have the rights to sell. Nothing copied, illegal, hateful or defamatory. Every book is reviewed before it goes on sale." },
            { q: "How long does approval take?", a: "Usually within one working day for your account, and about the same for each book." },
          ].map((f) => (
            <AccordionItem key={f.q} title={f.q}>{f.a}</AccordionItem>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link href={start} className="inline-flex items-center gap-2 rounded-full bg-heading-deep px-8 py-4 font-bold text-white hover:bg-[#8e427d]">
            Start publishing <ArrowRight className="size-5" />
          </Link>
          <p className="mt-4 text-sm text-gray-500"><Link href="/legal/author-agreement" className="underline">Read the author agreement</Link></p>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
