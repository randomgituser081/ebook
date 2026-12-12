import { bookIdFromReference, siteUrlFrom } from "@/lib/ebookOrders";

export const runtime = "nodejs";

// Old purchase emails linked here for a PDF download. Books are now read in the browser,
// so these links open the book in the reader (which asks the buyer to sign in).
export async function GET(req: Request) {
  const ref = new URL(req.url).searchParams.get("ref") ?? "";
  const bookId = bookIdFromReference(ref);
  return Response.redirect(`${siteUrlFrom(req)}${bookId ? `/read/${bookId}` : "/library"}`, 302);
}
