// Server-only book catalogue, stored in Postgres (details in `books`, the PDF, its free sample
// and the cover image in `book_files`). Books belong to an author (author_id) or to Maekandex
// itself (author_id null), and go through review before they're on sale.
import { randomBytes } from "crypto";
import { query, withTransaction } from "@/lib/db";
import { analysePdf } from "@/lib/pdf";
import type { BookStatus } from "@/lib/categories";

export type Book = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  description: string;
  highlights: string[];
  priceNaira: number;
  compareAtNaira: number | null;
  pages: number | null;
  hasCover: boolean;
  /** Width ÷ height of the cover image (null if unknown). Portrait covers are about 0.67–0.8. */
  coverRatio: number | null;
  hasSample: boolean;
  samplePages: number | null;
  published: boolean;
  status: BookStatus;
  reviewNote: string;
  category: string;
  authorId: string | null;
  authorSlug: string | null;
  /** The owner's account is approved (or the book is Maekandex's own). */
  ownerActive: boolean;
  ratingAvg: number | null;
  ratingCount: number;
  submittedAt: number | null;
  createdAt: number;
  updatedAt: number;
};

export type BookInput = Pick<
  Book,
  | "title"
  | "subtitle"
  | "author"
  | "description"
  | "highlights"
  | "priceNaira"
  | "compareAtNaira"
  | "pages"
  | "published"
  | "category"
  | "samplePages"
>;

export type BookFiles = {
  pdf?: Buffer;
  cover?: { data: Buffer; type: "image/png" | "image/jpeg" | "image/webp"; ratio: number };
};

type BookRow = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  description: string;
  highlights: string[];
  price_naira: number;
  compare_at_naira: number | null;
  pages: number | null;
  has_cover: boolean;
  cover_ratio: number | null;
  has_sample: boolean;
  sample_pages: number | null;
  published: boolean;
  status: BookStatus;
  review_note: string;
  category: string;
  author_id: string | null;
  author_slug: string | null;
  owner_active: boolean;
  rating_avg: string | null;
  rating_count: number;
  submitted_at: number | null;
  created_at: number;
  updated_at: number;
};

const SELECT_BOOK = `
  SELECT b.*,
    EXISTS (SELECT 1 FROM book_files f WHERE f.book_id = b.id AND f.cover IS NOT NULL) AS has_cover,
    (SELECT f.cover_ratio FROM book_files f WHERE f.book_id = b.id) AS cover_ratio,
    EXISTS (SELECT 1 FROM book_files f WHERE f.book_id = b.id AND f.sample IS NOT NULL) AS has_sample,
    a.slug AS author_slug,
    (b.author_id IS NULL OR a.status = 'approved') AS owner_active,
    r.avg AS rating_avg, COALESCE(r.count, 0)::int AS rating_count
  FROM books b
  LEFT JOIN author_profiles a ON a.user_id = b.author_id
  LEFT JOIN (SELECT book_id, round(avg(rating)::numeric, 1) AS avg, count(*) AS count
             FROM reviews WHERE NOT hidden GROUP BY book_id) r ON r.book_id = b.id`;

function toBook(row: BookRow): Book {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    subtitle: row.subtitle,
    author: row.author,
    description: row.description,
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    priceNaira: row.price_naira,
    compareAtNaira: row.compare_at_naira,
    pages: row.pages,
    hasCover: row.has_cover,
    coverRatio: row.cover_ratio,
    hasSample: row.has_sample,
    samplePages: row.sample_pages,
    published: row.published,
    status: row.status,
    reviewNote: row.review_note,
    category: row.category,
    authorId: row.author_id,
    authorSlug: row.author_slug,
    ownerActive: row.owner_active,
    ratingAvg: row.rating_avg === null ? null : Number(row.rating_avg),
    ratingCount: row.rating_count,
    submittedAt: row.submitted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** On sale: listed by its owner, approved by Maekandex, and the owner's account is in good standing. */
export const isOnSale = (book: Book): boolean => book.published && book.status === "approved" && book.ownerActive;

// The catalogue is small and changes rarely, but every page view needs it — and the database is
// on another server. So it's kept in memory: served instantly, refreshed in the background once
// it is a minute old, and reloaded immediately whenever a book (or review) is saved.
const CATALOGUE_TTL_MS = 60_000;
// Kept on globalThis: Next bundles API routes and pages separately, so a plain module variable
// would give each bundle its own copy, and a book saved through the API would not show on the
// pages until their copy went stale.
type CatalogueCache = { catalogue: { at: number; books: Book[] } | null; loading: Promise<Book[]> | null };
const cache: CatalogueCache = ((globalThis as { __mkxCatalogue?: CatalogueCache }).__mkxCatalogue ??= {
  catalogue: null,
  loading: null,
});

export function loadCatalogue(): Promise<Book[]> {
  cache.loading ??= query<BookRow>(`${SELECT_BOOK} ORDER BY b.created_at DESC`)
    .then(({ rows }) => {
      const books = rows.map(toBook);
      cache.catalogue = { at: Date.now(), books };
      return books;
    })
    .finally(() => {
      cache.loading = null;
    });
  return cache.loading;
}

async function allBooks(): Promise<Book[]> {
  if (!cache.catalogue) return loadCatalogue(); // first request after start: wait for it
  if (Date.now() - cache.catalogue.at > CATALOGUE_TTL_MS) void loadCatalogue().catch(() => undefined);
  return cache.catalogue.books;
}

export async function listBooks(opts: { publishedOnly?: boolean; authorId?: string } = {}): Promise<Book[]> {
  let books = await allBooks();
  if (opts.publishedOnly) books = books.filter(isOnSale);
  if (opts.authorId) books = books.filter((b) => b.authorId === opts.authorId);
  return books;
}

export async function getBook(id: string): Promise<Book | undefined> {
  return (await allBooks()).find((b) => b.id === id);
}

export async function getBookBySlug(slug: string): Promise<Book | undefined> {
  return (await allBooks()).find((b) => b.slug === slug);
}

// ---- Files ------------------------------------------------------------------

export async function bookPdfSize(id: string, which: "pdf" | "sample" = "pdf"): Promise<number | null> {
  const column = which === "sample" ? "sample" : "pdf";
  const { rows } = await query<{ size: number | null }>(
    `SELECT octet_length(${column}) AS size FROM book_files WHERE book_id = $1`,
    [id],
  );
  return rows[0]?.size ?? null;
}

/** A byte range of the book (or its sample) — lets the reader open big books without loading them whole. */
export async function getBookPdfRange(
  id: string,
  which: "pdf" | "sample",
  start: number,
  length: number,
): Promise<Buffer | null> {
  const column = which === "sample" ? "sample" : "pdf";
  const { rows } = await query<{ part: Buffer | null }>(
    `SELECT substring(${column} FROM $2 FOR $3) AS part FROM book_files WHERE book_id = $1`,
    [id, start + 1, length],
  );
  return rows[0]?.part ?? null;
}

export async function getBookPdf(id: string): Promise<Buffer | null> {
  const { rows } = await query<{ pdf: Buffer | null }>("SELECT pdf FROM book_files WHERE book_id = $1", [id]);
  return rows[0]?.pdf ?? null;
}

export async function getBookCover(id: string): Promise<{ data: Buffer; type: string } | null> {
  const { rows } = await query<{ cover: Buffer | null; cover_type: string | null }>(
    "SELECT cover, cover_type FROM book_files WHERE book_id = $1",
    [id],
  );
  const row = rows[0];
  return row?.cover ? { data: row.cover, type: row.cover_type ?? "image/png" } : null;
}

// ---- Writes -----------------------------------------------------------------

function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "book";
}

async function uniqueSlug(title: string, ownId?: string): Promise<string> {
  const base = slugify(title);
  const { rows } = await query<{ slug: string }>(
    "SELECT slug FROM books WHERE (slug = $1 OR slug LIKE $1 || '-%') AND id <> $2",
    [base, ownId ?? ""],
  );
  const taken = new Set(rows.map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

type Client = { query: (text: string, params: unknown[]) => Promise<unknown> };

async function saveFiles(client: Client, id: string, files: BookFiles, sample: Buffer | null | undefined): Promise<void> {
  if (!files.pdf && !files.cover && sample === undefined) return;
  await client.query(
    `INSERT INTO book_files (book_id, pdf, cover, cover_type, sample, cover_ratio) VALUES ($1, $2, $3, $4, $5, $7)
     ON CONFLICT (book_id) DO UPDATE SET
       pdf         = COALESCE(EXCLUDED.pdf, book_files.pdf),
       cover       = COALESCE(EXCLUDED.cover, book_files.cover),
       cover_type  = COALESCE(EXCLUDED.cover_type, book_files.cover_type),
       cover_ratio = COALESCE(EXCLUDED.cover_ratio, book_files.cover_ratio),
       sample     = CASE WHEN $6 THEN EXCLUDED.sample ELSE book_files.sample END`,
    [id, files.pdf ?? null, files.cover?.data ?? null, files.cover?.type ?? null, sample ?? null, sample !== undefined, files.cover?.ratio ?? null],
  );
}

/** Page count + sample for a new PDF, or a rebuilt sample when only the sample length changed. */
async function pdfFacts(
  id: string | null,
  input: BookInput,
  files: BookFiles,
  previous?: Book,
): Promise<{ pages: number | null; samplePages: number | null; sample: Buffer | null | undefined }> {
  const sampleChanged = previous && input.samplePages !== previous.samplePages;
  const source = files.pdf ?? (sampleChanged && id ? await getBookPdf(id) : null);
  if (!source) return { pages: input.pages ?? previous?.pages ?? null, samplePages: previous?.samplePages ?? null, sample: undefined };
  const facts = await analysePdf(source, input.samplePages);
  if (!facts) return { pages: input.pages, samplePages: null, sample: null };
  return { pages: input.pages ?? facts.pages, samplePages: facts.samplePages, sample: facts.sample };
}

export async function createBook(
  input: BookInput,
  files: BookFiles & { pdf: Buffer },
  opts: { authorId?: string | null; status?: BookStatus } = {},
): Promise<Book> {
  const id = randomBytes(5).toString("hex");
  const slug = await uniqueSlug(input.title);
  const now = Date.now();
  const status = opts.status ?? "approved";
  const facts = await pdfFacts(null, input, files);

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO books (id, slug, title, subtitle, author, description, highlights, price_naira, compare_at_naira, pages,
                          published, category, sample_pages, author_id, status, submitted_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$17)`,
      [
        id,
        slug,
        input.title,
        input.subtitle,
        input.author,
        input.description,
        JSON.stringify(input.highlights),
        input.priceNaira,
        input.compareAtNaira,
        facts.pages,
        input.published,
        input.category,
        facts.samplePages,
        opts.authorId ?? null,
        status,
        status === "pending" ? now : null,
        now,
      ],
    );
    await saveFiles(client, id, files, facts.sample);
  });

  await loadCatalogue();
  return (await getBook(id))!;
}

export async function updateBook(
  id: string,
  input: BookInput,
  files: BookFiles = {},
  opts: { status?: BookStatus } = {},
): Promise<Book | null> {
  const previous = (await loadCatalogue()).find((b) => b.id === id);
  if (!previous) return null;
  const slug = await uniqueSlug(input.title, id);
  const facts = await pdfFacts(id, input, files, previous);
  const status = opts.status ?? previous.status;

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE books SET slug=$2, title=$3, subtitle=$4, author=$5, description=$6, highlights=$7,
              price_naira=$8, compare_at_naira=$9, pages=$10, published=$11, category=$12, sample_pages=$13,
              status=$14, submitted_at = CASE WHEN $14 = 'pending' AND status <> 'pending' THEN $15 ELSE submitted_at END,
              updated_at=$15
       WHERE id=$1`,
      [
        id,
        slug,
        input.title,
        input.subtitle,
        input.author,
        input.description,
        JSON.stringify(input.highlights),
        input.priceNaira,
        input.compareAtNaira,
        facts.pages,
        input.published,
        input.category,
        facts.samplePages,
        status,
        Date.now(),
      ],
    );
    await saveFiles(client, id, files, facts.sample);
  });

  await loadCatalogue();
  return (await getBook(id)) ?? null;
}

/** Admin review decision on a book. */
export async function setBookStatus(id: string, status: BookStatus, note = ""): Promise<void> {
  await query("UPDATE books SET status = $2, review_note = $3, updated_at = $4 WHERE id = $1", [id, status, note, Date.now()]);
  await loadCatalogue();
}

export async function setBookPublished(id: string, published: boolean): Promise<void> {
  await query("UPDATE books SET published = $2, updated_at = $3 WHERE id = $1", [id, published, Date.now()]);
  await loadCatalogue();
}

/**
 * Deletes a book, its PDF and its cover. The title is first copied onto the book's orders, so the
 * sales record keeps reading properly. Returns how many confirmed sales the book had.
 */
export async function deleteBook(id: string): Promise<{ deleted: boolean; sales: number }> {
  const sales = await withTransaction(async (client) => {
    const found = await client.query("SELECT title FROM books WHERE id = $1 FOR UPDATE", [id]);
    if (!found.rowCount) return null;
    const orders = await client.query("UPDATE orders SET book_title = $2 WHERE book_id = $1 RETURNING paid_at", [
      id,
      found.rows[0].title,
    ]);
    await client.query("DELETE FROM books WHERE id = $1", [id]); // book_files goes with it (ON DELETE CASCADE)
    return orders.rows.filter((r: { paid_at: number | null }) => r.paid_at).length;
  });
  await loadCatalogue();
  return sales === null ? { deleted: false, sales: 0 } : { deleted: true, sales };
}

/**
 * Covers saved before cover_ratio existed: measure them once (at startup), so wide images get the
 * designed frame instead of being cropped. Cheap after the first run — it only reads unmeasured rows.
 */
export async function backfillCoverRatios(): Promise<number> {
  const { rows } = await query<{ book_id: string; cover: Buffer }>(
    "SELECT book_id, cover FROM book_files WHERE cover IS NOT NULL AND cover_ratio IS NULL",
  );
  if (!rows.length) return 0;
  const sharp = (await import("sharp")).default;
  for (const row of rows) {
    try {
      const meta = await sharp(row.cover).metadata();
      if (meta.width && meta.height) {
        await query("UPDATE book_files SET cover_ratio = $2 WHERE book_id = $1", [row.book_id, meta.width / meta.height]);
      }
    } catch {
      // unreadable image: leave it unmeasured; it is shown with the designed frame
    }
  }
  await loadCatalogue();
  return rows.length;
}
