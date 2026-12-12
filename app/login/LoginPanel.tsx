"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CSSProperties } from "react";
import { Banknote, BookOpen, Library, PenLine, Shield, Sparkles } from "lucide-react";
import { AuthForm } from "@/component/AuthForm";
import { ArchLines, RotatingBadge, Sparkle } from "@/component/store/Shapes";

const COPY = {
  reader: {
    kicker: "Readers",
    title: "Your library,",
    accent: "on every device.",
    text: "Sign in to read the books you've bought, pick up where you left off, and keep a wishlist.",
    icon: Library,
  },
  author: {
    kicker: "Authors",
    title: "Publish your book.",
    accent: "Keep 80% of every sale.",
    text: "Sign in or create your author account — verification takes a few minutes, payouts land in your bank automatically.",
    icon: PenLine,
  },
  admin: {
    kicker: "Admin portal",
    title: "Run the",
    accent: "bookstore.",
    text: "Sign in with your admin email to review authors and books, and to manage sales and payouts.",
    icon: Shield,
  },
};

export function LoginPanel({ next, as }: { next: string; as: "reader" | "author" | "admin" }) {
  const router = useRouter();
  const copy = COPY[as];

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="grain relative isolate hidden overflow-hidden bg-[#1c0b16] p-12 text-white lg:flex lg:flex-col">
        <div className="animate-orb-a absolute -left-32 top-10 -z-10 h-[30rem] w-[30rem] rounded-full bg-brand-magenta/35 blur-[110px]" />
        <div className="animate-orb-b absolute -right-24 bottom-0 -z-10 h-[26rem] w-[26rem] rounded-full bg-academy-discount/25 blur-[110px]" />
        <Link href="/" className="flex items-center gap-3">
          <Image src="/branding/company_logo.png" alt="Maekandex" width={150} height={40} className="h-8 w-auto brightness-0 invert" />
          <span className="border-l border-white/25 pl-3 text-sm font-bold uppercase tracking-[0.25em]">Bookstore</span>
        </Link>
        <div className="my-auto max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-white/80">
            <copy.icon className="size-3.5 text-academy-discount" /> {copy.kicker}
          </span>
          <h1 className="mt-6 font-display text-5xl font-semibold leading-[0.98] tracking-tight xl:text-[4.2rem]">
            {copy.title} <span className="italic text-academy-discount">{copy.accent}</span>
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-white/70">{copy.text}</p>
          <ul className="mt-10 space-y-3 text-sm text-white/70">
            <li className="flex items-center gap-3"><BookOpen className="size-4 text-academy-discount" /> Read in your browser — nothing to install</li>
            <li className="flex items-center gap-3"><Sparkles className="size-4 text-academy-discount" /> No passwords — a one-time code by email</li>
          </ul>
          <RoleArt as={as} />
        </div>
        <p className="text-xs text-white/40">© {new Date().getFullYear()} Maekandex Communications Limited</p>
      </section>

      <section className="relative isolate flex items-center justify-center overflow-hidden bg-[color:var(--surface)] px-5 py-12">
        <div aria-hidden className="blob-morph absolute left-1/2 top-1/2 -z-10 size-[30rem] -translate-x-1/2 -translate-y-1/2 bg-gradient-to-br from-[#f6dcb0]/60 via-[#f2cfe0]/60 to-[#e3bfd6]/50 blur-2xl" />
        <div className="rise w-full max-w-md" style={{ ["--rise-y" as string]: "20px" }}>
          <Link href="/" className="mb-10 flex items-center gap-3 lg:hidden">
            <Image src="/branding/company_logo.png" alt="Maekandex" width={130} height={34} className="h-7 w-auto" />
            <span className="border-l border-black/15 pl-3 text-xs font-bold uppercase tracking-[0.25em] text-heading-deep">Bookstore</span>
          </Link>
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.25em] text-brand"><Sparkle className="size-3.5" /> {copy.kicker}</p>
          <h2 className="mt-2 font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-5xl">Sign in or create an <em className="text-brand">account</em></h2>
          <p className="mt-2 text-gray-500">Enter your email and we&apos;ll send you a code.</p>
          <div className="mt-8 rounded-[2rem] bg-white/90 p-6 shadow-[0_40px_80px_-40px_rgba(91,42,74,0.6)] ring-1 ring-black/5 backdrop-blur sm:p-8">
            <AuthForm
              onDone={() => {
                router.replace(next);
                router.refresh();
              }}
            />
          </div>
          {as === "admin" && (
            <p className="mt-6 text-center text-sm text-gray-500">
              Email not working?{" "}
              <Link href="/admin/login?password=1" className="font-semibold text-brand hover:underline">
                Use the admin password
              </Link>
            </p>
          )}
          <p className="mt-6 text-center text-sm text-gray-500">
            <Link href="/" className="font-semibold text-gray-600 hover:text-heading-deep">← Back to the bookstore</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

/** A small arch scene on the sign-in panel: one floating card that shows what this role gets. */
function RoleArt({ as }: { as: "reader" | "author" | "admin" }) {
  const card =
    as === "author" ? (
      <>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-academy-discount text-academy-discount-fg">
          <Banknote className="size-5" />
        </span>
        <span>
          <span className="block text-sm font-bold">Payout sent</span>
          <span className="block text-xs text-gray-500">80% of every sale, to your bank</span>
        </span>
      </>
    ) : as === "admin" ? (
      <>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-heading-deep text-white">
          <Shield className="size-5" />
        </span>
        <span>
          <span className="block text-sm font-bold">Review queue</span>
          <span className="block text-xs text-gray-500">Authors, books and payouts</span>
        </span>
      </>
    ) : (
      <>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white">
          <BookOpen className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">Continue reading</span>
          <span className="mt-1.5 block h-1.5 w-32 overflow-hidden rounded-full bg-glass">
            <span className="block h-full w-[42%] rounded-full bg-gradient-to-r from-brand to-brand-magenta" />
          </span>
        </span>
      </>
    );
  return (
    <div aria-hidden className="relative mt-14 h-44 w-full max-w-md">
      <div className="absolute bottom-0 left-6 h-44 w-48 overflow-hidden rounded-t-full ring-1 ring-white/15 [mask-image:linear-gradient(to_bottom,black_45%,transparent)]">
        <ArchLines color="rgba(255,255,255,0.14)" />
      </div>
      <RotatingBadge text="NO PASSWORDS • ONE-TIME CODE • " className="absolute bottom-10 left-[8.5rem] size-20" bg="#e8a33d" ring="#5b2a4a" textColor="#3b1d30">
        <Sparkle className="size-5 text-[#3b1d30]" />
      </RotatingBadge>
      <div className="float-a absolute bottom-4 left-48 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-heading-deep shadow-[0_24px_50px_-18px_rgba(0,0,0,0.7)]" style={{ "--tilt": "-4deg" } as CSSProperties}>
        {card}
      </div>
    </div>
  );
}
