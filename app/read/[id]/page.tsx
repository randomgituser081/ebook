import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { readAccess } from "@/lib/access";
import { getBook } from "@/lib/books";
import { formatNaira } from "@/lib/format";
import { getProgress } from "@/lib/reading";
import { Reader } from "@/component/reader/Reader";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reader", robots: { index: false, follow: false } };

export default async function ReadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sample?: string }>;
}) {
  const { id } = await params;
  const wantSample = (await searchParams).sample === "1";
  const book = await getBook(id);
  if (!book) notFound();

  const viewer = await getViewer();
  const access = await readAccess(book, viewer);

  if (access === "none") {
    if (!viewer) redirect(`/login?next=${encodeURIComponent(`/read/${id}`)}`);
    redirect(`/books/${book.slug}`);
  }
  // Without the full book, the only thing to read is the sample.
  if (access === "sample" && !wantSample) {
    if (!viewer) redirect(`/login?next=${encodeURIComponent(`/read/${id}`)}`);
    redirect(`/read/${id}?sample=1`);
  }
  const sample = access === "sample" || (wantSample && book.hasSample && access !== "full");
  const initialPage = !sample && viewer ? ((await getProgress(viewer.id, book.id)) ?? 1) : 1;

  return (
    <Reader
      bookId={book.id}
      title={book.title}
      sample={sample}
      watermark={viewer?.email ?? "Free sample"}
      initialPage={initialPage}
      buyHref={`/books/${book.slug}#buy`}
      priceLabel={formatNaira(book.priceNaira)}
      backHref={sample ? `/books/${book.slug}` : "/library"}
    />
  );
}
