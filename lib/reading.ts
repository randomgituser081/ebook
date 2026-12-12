// Server-only reader features: where you stopped reading, star reviews and the wishlist.
import { query } from "@/lib/db";
import { loadCatalogue } from "@/lib/books";

export async function saveProgress(userId: string, bookId: string, page: number, pages: number): Promise<void> {
  await query(
    `INSERT INTO reading_progress (user_id, book_id, page, pages, updated_at) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (user_id, book_id) DO UPDATE SET page = EXCLUDED.page, pages = EXCLUDED.pages, updated_at = EXCLUDED.updated_at`,
    [userId, bookId, page, pages, Date.now()],
  );
}

export async function getProgress(userId: string, bookId: string): Promise<number | null> {
  const { rows } = await query<{ page: number }>("SELECT page FROM reading_progress WHERE user_id = $1 AND book_id = $2", [
    userId,
    bookId,
  ]);
  return rows[0]?.page ?? null;
}

// ---- Reviews ---------------------------------------------------------------------

export type Review = {
  bookId: string;
  userId: string;
  name: string;
  rating: number;
  body: string;
  hidden: boolean;
  createdAt: number;
  bookTitle?: string;
};

type ReviewRow = {
  book_id: string;
  user_id: string;
  name: string;
  rating: number;
  body: string;
  hidden: boolean;
  created_at: number;
  title?: string;
};

const toReview = (r: ReviewRow): Review => ({
  bookId: r.book_id,
  userId: r.user_id,
  name: r.name || "Reader",
  rating: r.rating,
  body: r.body,
  hidden: r.hidden,
  createdAt: r.created_at,
  bookTitle: r.title,
});

export async function listReviews(bookId: string): Promise<Review[]> {
  const { rows } = await query<ReviewRow>(
    `SELECT r.*, split_part(u.name, ' ', 1) AS name FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.book_id = $1 AND NOT r.hidden ORDER BY r.updated_at DESC LIMIT 50`,
    [bookId],
  );
  return rows.map(toReview);
}

export async function listAllReviews(): Promise<Review[]> {
  const { rows } = await query<ReviewRow>(
    `SELECT r.*, u.name, b.title FROM reviews r JOIN users u ON u.id = r.user_id JOIN books b ON b.id = r.book_id
     ORDER BY r.updated_at DESC LIMIT 300`,
  );
  return rows.map(toReview);
}

export async function getMyReview(userId: string, bookId: string): Promise<Review | null> {
  const { rows } = await query<ReviewRow>(
    "SELECT r.*, '' AS name FROM reviews r WHERE r.user_id = $1 AND r.book_id = $2",
    [userId, bookId],
  );
  return rows[0] ? toReview(rows[0]) : null;
}

export async function saveReview(userId: string, bookId: string, rating: number, body: string): Promise<void> {
  const now = Date.now();
  await query(
    `INSERT INTO reviews (book_id, user_id, rating, body, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$5)
     ON CONFLICT (book_id, user_id) DO UPDATE SET rating = EXCLUDED.rating, body = EXCLUDED.body, updated_at = EXCLUDED.updated_at`,
    [bookId, userId, rating, body, now],
  );
  await loadCatalogue();
}

export async function setReviewHidden(bookId: string, userId: string, hidden: boolean): Promise<void> {
  await query("UPDATE reviews SET hidden = $3 WHERE book_id = $1 AND user_id = $2", [bookId, userId, hidden]);
  await loadCatalogue();
}

// ---- Wishlist --------------------------------------------------------------------

export async function listWishlist(userId: string): Promise<string[]> {
  const { rows } = await query<{ book_id: string }>(
    "SELECT book_id FROM wishlist WHERE user_id = $1 ORDER BY created_at DESC",
    [userId],
  );
  return rows.map((r) => r.book_id);
}

export async function setWishlisted(userId: string, bookId: string, on: boolean): Promise<void> {
  if (on) {
    await query("INSERT INTO wishlist (user_id, book_id, created_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING", [
      userId,
      bookId,
      Date.now(),
    ]);
  } else {
    await query("DELETE FROM wishlist WHERE user_id = $1 AND book_id = $2", [userId, bookId]);
  }
}
