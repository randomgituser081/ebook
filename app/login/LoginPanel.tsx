"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Library, PenLine, Shield, Sparkles } from "lucide-react";
import { AuthForm } from "@/component/AuthForm";

const COPY = {
  reader: {
    kicker: "Readers",
    title: "Your library, on every device.",
    text: "Sign in to read the books you've bought, pick up where you left off, and keep a wishlist.",
    icon: Library,
  },
  author: {
    kicker: "Authors",
    title: "Publish your book. Keep 80% of every sale.",
    text: "Sign in or create your author account — verification takes a few minutes, payouts land in your bank automatically.",
    icon: PenLine,
  },
  admin: {
    kicker: "Admin portal",
    title: "Run the bookstore.",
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
          <h1 className="mt-6 text-5xl font-black leading-[1.05] tracking-tight xl:text-6xl">{copy.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-white/70">{copy.text}</p>
          <ul className="mt-10 space-y-3 text-sm text-white/70">
            <li className="flex items-center gap-3"><BookOpen className="size-4 text-academy-discount" /> Read in your browser — nothing to install</li>
            <li className="flex items-center gap-3"><Sparkles className="size-4 text-academy-discount" /> No passwords — a one-time code by email</li>
          </ul>
        </div>
        <p className="text-xs text-white/40">© {new Date().getFullYear()} Maekandex Communications Limited</p>
      </section>

      <section className="flex items-center justify-center bg-[color:var(--surface)] px-5 py-12">
        <div className="rise w-full max-w-md" style={{ ["--rise-y" as string]: "20px" }}>
          <Link href="/" className="mb-10 flex items-center gap-3 lg:hidden">
            <Image src="/branding/company_logo.png" alt="Maekandex" width={130} height={34} className="h-7 w-auto" />
            <span className="border-l border-black/15 pl-3 text-xs font-bold uppercase tracking-[0.25em] text-heading-deep">Bookstore</span>
          </Link>
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-brand">{copy.kicker}</p>
          <h2 className="mt-2 text-3xl font-black text-heading-deep sm:text-4xl">Sign in or create an account</h2>
          <p className="mt-2 text-gray-500">Enter your email and we&apos;ll send you a code.</p>
          <div className="mt-8 rounded-3xl bg-white p-6 shadow-[0_30px_70px_-35px_rgba(91,42,74,0.5)] ring-1 ring-black/5 sm:p-8">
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
