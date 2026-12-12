import type { CSSProperties } from "react";
import type { Book } from "@/lib/books";

export type CoverBook = Pick<Book, "id" | "title" | "author" | "hasCover" | "updatedAt"> & { coverRatio?: number | null };

/** Rich, book-jacket palettes; each book gets one picked from its id, so it never changes. */
const PALETTES = [
  { from: "#2a1222", to: "#8e427d", accent: "#e8a33d", ink: "#fff" },
  { from: "#3d0f1c", to: "#a14f5b", accent: "#f3c77a", ink: "#fff" },
  { from: "#11163a", to: "#3d3f8f", accent: "#e8a33d", ink: "#fff" },
  { from: "#0d2a23", to: "#2f6b55", accent: "#f0c05a", ink: "#fff" },
  { from: "#4a1c0e", to: "#c0673a", accent: "#fbe3b8", ink: "#fff" },
  { from: "#f3e6dc", to: "#e9cdb9", accent: "#a14f5b", ink: "#3b1d30" },
];

export function coverPalette(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTES[h % PALETTES.length];
}

/** A portrait image (about 3:4 or 2:3) fills the cover; anything else gets a designed jacket. */
const isPortrait = (ratio: number | null | undefined) => ratio != null && ratio >= 0.55 && ratio <= 0.88;

function coverSrc(book: CoverBook, width: number) {
  return `/api/books/${book.id}/cover?v=${book.updatedAt}&w=${width}`;
}

/**
 * Front cover art. A proper portrait cover is shown full-bleed. A wide or square image (a banner,
 * a logo) is set into a designed jacket with the title, so the book never looks like a blank slab.
 * No image: a generated jacket. `width` is the size the image is requested at.
 */
export function CoverArt({ book, width = 480 }: { book: CoverBook; width?: number }) {
  if (book.hasCover && (isPortrait(book.coverRatio) || book.coverRatio === undefined)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={coverSrc(book, width)}
        alt={`Cover of ${book.title}`}
        className="h-full w-full object-cover"
        width={width}
        height={Math.round(width * (4 / 3))}
        decoding="async"
        draggable={false}
      />
    );
  }

  const p = coverPalette(book.id);
  const plate = book.hasCover;
  return (
    <div
      className="relative flex h-full flex-col overflow-hidden p-[9%]"
      style={{ background: `linear-gradient(150deg, ${p.from} 0%, ${p.to} 100%)`, color: p.ink }}
    >
      {/* jacket ornament: concentric arcs + a soft glow */}
      <svg aria-hidden viewBox="0 0 100 100" className="absolute -bottom-[28%] -right-[34%] w-[110%] opacity-25">
        {[46, 38, 30, 22, 14].map((r) => (
          <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={p.accent} strokeWidth="0.6" />
        ))}
      </svg>
      <div className="absolute -left-1/4 -top-1/4 h-2/3 w-2/3 rounded-full bg-white/10 blur-2xl" />
      <div aria-hidden className="absolute inset-[4%] rounded-[3px] border" style={{ borderColor: `${p.accent}55` }} />

      <span className="relative flex items-center gap-[4%] text-[clamp(6px,3.2cqw,11px)] font-bold uppercase tracking-[0.3em] opacity-75">
        <span className="inline-block h-px w-[12%]" style={{ background: p.accent }} /> Maekandex
      </span>

      {plate && (
        <div className="relative mt-[10%] overflow-hidden rounded-[4px] bg-black/25 p-[3%] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.6)] ring-1 ring-white/15">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverSrc(book, width)}
            alt=""
            className="mx-auto max-h-[38cqw] w-full rounded-[2px] object-contain"
            decoding="async"
            draggable={false}
          />
        </div>
      )}

      <h3
        className={`relative font-display font-semibold leading-[1.02] tracking-tight ${plate ? "mt-[10%] text-[clamp(12px,11cqw,40px)]" : "mt-[16%] text-[clamp(14px,13cqw,46px)]"}`}
      >
        {book.title}
      </h3>
      <div className="relative mt-[7%] h-[3px] w-[22%] rounded-full" style={{ background: p.accent }} />
      <p className="relative mt-auto text-[clamp(8px,5cqw,15px)] font-semibold italic opacity-85">{book.author}</p>
    </div>
  );
}

/**
 * A physical-looking book: cover, spine, page block and back, in real 3D.
 * Pure markup — safe in server components. TiltBook adds the interaction.
 */
export function Book3D({
  book,
  thickness = 26,
  style,
  className = "",
  glare = false,
  coverWidth = 480,
}: {
  book: CoverBook;
  thickness?: number;
  style?: CSSProperties;
  className?: string;
  glare?: boolean;
  coverWidth?: number;
}) {
  return (
    <div className={`book3d [container-type:inline-size] ${className}`} style={{ ["--t" as string]: `${thickness}px`, ...style }}>
      <div className="book3d__spine" />
      <div className="book3d__pages" />
      <div className="book3d__face book3d__back" />
      <div className="book3d__face book3d__front">
        <CoverArt book={book} width={coverWidth} />
        {glare && <div className="book3d__glare" />}
      </div>
    </div>
  );
}
