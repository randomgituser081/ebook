import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Banknote, BookOpen, FileUp, Landmark, ScrollText, ShieldCheck, UserRound } from "lucide-react";
import { AccordionItem } from "@/component/Accordion";
import { Magnetic, Reveal, Stagger, StaggerItem } from "@/component/motion";
import { Rise, TextReveal } from "@/component/TextReveal";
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
      <section className="grain relative isolate overflow-hidden bg-[#1c0b16] pb-20 pt-32 sm:pt-40 lg:pb-28">
        <div className="animate-orb-a absolute -left-32 top-0 -z-10 h-[34rem] w-[34rem] rounded-full bg-brand-magenta/35 blur-[110px]" />
        <div className="animate-orb-b absolute -right-24 bottom-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-academy-discount/25 blur-[110px]" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="text-center lg:text-left">
            <Rise y={12}>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/80">
                <span className="size-1.5 animate-pulse rounded-full bg-academy-discount" /> For authors
              </span>
            </Rise>
            <TextReveal text={`Publish your book. Keep ${keep}% of every sale.`} className="mt-6 text-[2.5rem] font-black leading-[1.03] tracking-tight text-white sm:text-6xl lg:text-7xl" delay={0.15} />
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
            <div className="rounded-[2rem] border border-white/10 bg-white/5 p-7 text-white backdrop-blur-xl">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-academy-discount">Example</p>
              <p className="mt-3 text-white/70">A reader buys your book for</p>
              <p className="text-4xl font-black">{formatNaira(example)}</p>
              <div className="my-6 h-px bg-white/10" />
              <div className="flex justify-between text-white/70"><span>Maekandex ({100 - keep}%)</span><span>−{formatNaira(Math.round((example * (100 - keep)) / 100))}</span></div>
              <div className="mt-3 flex items-end justify-between"><span className="font-semibold">You get</span><span className="text-4xl font-black text-academy-discount">{formatNaira(Math.floor((example * keep) / 100))}</span></div>
              <p className="mt-6 text-xs text-white/50">No sign-up fee. Bank transfer charges are on us.</p>
            </div>
          </Rise>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 sm:px-6 sm:py-28">
        <Reveal className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">How it works</p>
          <h2 className="mt-3 text-3xl font-black text-heading-deep sm:text-5xl">From manuscript to money in five steps</h2>
        </Reveal>
        <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5" gap={0.08}>
          {steps.map(({ icon: Icon, title, text }, i) => (
            <StaggerItem key={title}>
              <div className="h-full rounded-2xl bg-white p-6 ring-1 ring-black/5">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-heading-deep text-white"><Icon className="size-5" /></span>
                  <span className="text-4xl font-black text-heading-deep/10">{i + 1}</span>
                </div>
                <p className="mt-5 font-bold text-heading-deep">{title}</p>
                <p className="mt-1.5 text-sm text-gray-600">{text}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="bg-white py-20 sm:py-28">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 sm:px-6 md:grid-cols-3">
          {[
            { icon: Banknote, title: "Automatic payouts", text: `Sales clear after ${HOLD_DAYS} days, then we send them to your bank. Or tap “Withdraw” any time you have ${formatNaira(MIN_PAYOUT)} or more.` },
            { icon: ShieldCheck, title: "Your work, protected", text: "No downloads: books open only in our reader, watermarked with the buyer's email. Printing and copying are blocked." },
            { icon: BookOpen, title: "A real dashboard", text: "See every sale, your earnings by day, reader reviews and your payouts — all in your author studio." },
          ].map(({ icon: Icon, title, text }) => (
            <Reveal key={title}>
              <div className="h-full rounded-3xl bg-[color:var(--surface)] p-7">
                <Icon className="size-8 text-brand" />
                <p className="mt-5 text-xl font-black text-heading-deep">{title}</p>
                <p className="mt-2 text-gray-600">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 py-20 sm:px-6 sm:py-28">
        <Reveal className="text-center">
          <h2 className="text-3xl font-black text-heading-deep sm:text-5xl">Questions authors ask</h2>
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
