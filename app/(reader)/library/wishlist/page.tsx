import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { Book3D } from "@/component/Book3D";
import { WishlistButton } from "@/component/ReaderActions";
import { EmptyState, PageTitle, primaryButton } from "@/component/ui";
import { getBook, isOnSale, type Book } from "@/lib/books";
import { formatNaira } from "@/lib/format";
import { viewerOrLogin } from "@/lib/guards";
import { listWishlist } from "@/lib/reading";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const viewer = await viewerOrLogin("/library/wishlist");
  const books = (await Promise.all((await listWishlist(viewer.id)).map(getBook))).filter((b): b is Book => Boolean(b && isOnSale(b)));

  return (
    <div className="dash-in">
      <PageTitle title="Wishlist" text="Books you saved for later." />
      {books.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Nothing saved yet"
          text="Tap “Save for later” on any book to keep it here."
          action={<Link href="/#books" className={primaryButton}>Browse books <ArrowRight className="size-4" /></Link>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {books.map((b) => (
            <div key={b.id} className="flex items-center gap-5 rounded-3xl bg-white p-5 ring-1 ring-black/5">
              <Link href={`/books/${b.slug}`} className="book3d-scene w-16 shrink-0">
                <Book3D book={b} thickness={10} coverWidth={160} style={{ transform: "rotateY(-22deg)" }} />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/books/${b.slug}`} className="block truncate font-bold text-heading-deep hover:underline">{b.title}</Link>
                <p className="text-sm text-gray-500">{b.author}</p>
                <p className="mt-1 font-black text-heading-deep">{formatNaira(b.priceNaira)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/books/${b.slug}#buy`} className="rounded-full bg-heading-deep px-4 py-2.5 text-sm font-bold text-white hover:bg-[#8e427d]">Buy</Link>
                  <WishlistButton bookId={b.id} initial signedIn />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
