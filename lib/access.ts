// Who may read what. Readers who bought a book, its author and admins read the whole book;
// anyone may read the free sample of a book that's on sale.
import { getViewer, type Viewer } from "@/lib/auth";
import { isAdmin } from "@/lib/adminAuth";
import { isOnSale, type Book } from "@/lib/books";
import { ownsBook } from "@/lib/orders";

export type Access = "full" | "sample" | "none";

export async function readAccess(book: Book, viewer?: Viewer | null): Promise<Access> {
  const v = viewer === undefined ? await getViewer() : viewer;
  if (v && (book.authorId === v.id || (await ownsBook(v.id, v.email, book.id)))) return "full";
  if (await isAdmin()) return "full";
  if (book.hasSample && isOnSale(book)) return "sample";
  return "none";
}
