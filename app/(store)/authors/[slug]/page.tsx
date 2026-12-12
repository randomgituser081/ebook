import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { SiteFooter } from "@/component/SiteFooter";
import { SiteHeader } from "@/component/SiteHeader";
import { BookGrid } from "@/component/store/Sections";
import { Stars } from "@/component/Stars";
import { getAuthorBySlug } from "@/lib/authors";
import { listBooks } from "@/lib/books";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const author = await getAuthorBySlug(slug);
  if (!author || author.status !== "approved") return null;
  return { author, books: await listBooks({ publishedOnly: true, authorId: author.userId }) };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const data = await load((await params).slug);
  return data ? { title: data.author.penName, description: data.author.bio.slice(0, 160) || `Books by ${data.author.penName}` } : { title: "Author not found" };
}

export default async function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  const data = await load((await params).slug);
  if (!data) notFound();
  const { author, books } = data;
  const rated = books.filter((b) => b.ratingCount);
  const avg = rated.length ? rated.reduce((s, b) => s + (b.ratingAvg ?? 0) * b.ratingCount, 0) / rated.reduce((s, b) => s + b.ratingCount, 0) : 0;

  return (
    <div className="bg-[color:var(--surface)] text-gray-900">
      <SiteHeader />
      <section className="grain relative isolate overflow-hidden bg-[#1c0b16] pb-16 pt-32 sm:pt-40">
        <div className="animate-orb-a absolute -left-32 top-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-brand-magenta/35 blur-[110px]" />
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-8 px-5 text-center sm:px-6 md:flex-row md:text-left">
          <span className="rise flex size-28 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-academy-discount to-brand text-5xl font-black text-white shadow-2xl">
            {author.penName.charAt(0)}
          </span>
          <div className="rise" style={{ ["--d" as string]: "0.1s" }}>
            <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.25em] text-academy-discount">
              <BadgeCheck className="size-4" /> Verified author
            </p>
            <h1 className="mt-3 text-4xl font-black tracking-tight text-white sm:text-6xl">{author.penName}</h1>
            <p className="mt-3 flex flex-wrap items-center justify-center gap-3 text-white/70 md:justify-start">
              {books.length} book{books.length === 1 ? "" : "s"}
              {avg > 0 && (
                <span className="inline-flex items-center gap-2">· <Stars value={avg} className="text-academy-discount" /> {avg.toFixed(1)}</span>
              )}
            </p>
            {author.bio && <p className="mt-5 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-white/75">{author.bio}</p>}
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
        {books.length ? <BookGrid books={books} /> : <p className="text-center text-gray-500">New books coming soon.</p>}
      </section>
      <SiteFooter />
    </div>
  );
}
