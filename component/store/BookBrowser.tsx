"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { BookGrid } from "@/component/store/Sections";
import type { Book } from "@/lib/books";

type Sort = "new" | "price-asc" | "price-desc" | "rating";

/** Search, category filter and sort for the collection — instant, no page reloads. */
export function BookBrowser({ books }: { books: Book[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState<Sort>("new");

  const categories = useMemo(() => [...new Set(books.map((b) => b.category).filter(Boolean))].sort(), [books]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = books.filter(
      (b) =>
        (!category || b.category === category) &&
        (!needle || [b.title, b.subtitle, b.author, b.description].some((t) => t.toLowerCase().includes(needle))),
    );
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.priceNaira - b.priceNaira);
    if (sort === "price-desc") sorted.sort((a, b) => b.priceNaira - a.priceNaira);
    if (sort === "rating") sorted.sort((a, b) => (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || b.ratingCount - a.ratingCount);
    return sorted;
  }, [books, q, category, sort]);

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-gray-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search titles, authors, topics…"
              aria-label="Search books"
              className="h-13 w-full rounded-2xl border border-glass bg-white pl-12 pr-10 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-glass-soft">
                <X className="size-4" />
              </button>
            )}
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="h-13 rounded-2xl border border-glass bg-white px-4 text-sm font-semibold text-heading-deep outline-none focus:border-brand">
            <option value="new">Newest first</option>
            <option value="rating">Top rated</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
        {categories.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {["", ...categories].map((c) => (
              <button
                key={c || "all"}
                type="button"
                onClick={() => setCategory(c)}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${category === c ? "bg-heading-deep text-white" : "bg-white text-gray-600 ring-1 ring-black/5 hover:text-heading-deep"}`}
              >
                {c || "All"}
              </button>
            ))}
          </div>
        )}
      </div>
      {shown.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-heading-deep/20 bg-white p-12 text-center">
          <p className="text-xl font-bold text-heading-deep">No books match that</p>
          <button type="button" onClick={() => { setQ(""); setCategory(""); }} className="mt-3 font-semibold text-brand hover:underline">Clear filters</button>
        </div>
      ) : (
        <BookGrid books={shown} />
      )}
    </div>
  );
}
