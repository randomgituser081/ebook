import { NextResponse } from "next/server";
import { getViewer } from "@/lib/auth";
import { getBook, isOnSale } from "@/lib/books";
import { createCheckoutOrder, isNombaServerConfigured } from "@/lib/nomba";
import { newOrderReference, rememberOrder, siteUrlFrom } from "@/lib/ebookOrders";
import { ownsBook } from "@/lib/orders";

export const runtime = "nodejs";

// Buyers are signed in (so the book lands in their library). The price always comes from
// the catalogue — the browser never sends an amount.
export async function POST(req: Request) {
  const viewer = await getViewer();
  if (!viewer) return NextResponse.json({ ok: false, error: "Please sign in to buy.", signIn: true }, { status: 401 });

  const body = await req.json().catch(() => null);
  const bookId = String(body?.bookId ?? "").trim();
  const book = bookId ? await getBook(bookId) : undefined;
  if (!book || !isOnSale(book)) {
    return NextResponse.json({ ok: false, error: "This book is not available." }, { status: 404 });
  }
  if (await ownsBook(viewer.id, viewer.email, book.id)) {
    return NextResponse.json({ ok: true, owned: true, readUrl: `/read/${book.id}` });
  }
  if (book.authorId && book.authorId === viewer.id) {
    return NextResponse.json({ ok: false, error: "This is your own book — you can read it from your author dashboard." }, { status: 400 });
  }

  if (!isNombaServerConfigured) {
    console.error("Checkout: Nomba env vars are missing (NOMBA_CLIENT_ID, NOMBA_PRIVATE_KEY, NOMBA_ACCOUNT_ID).");
    return NextResponse.json({ ok: false, error: "Payments are not available right now. Please try again later." }, { status: 503 });
  }

  const reference = newOrderReference(book.id);
  const name = viewer.name || String(body?.fullName ?? "").trim() || viewer.email.split("@")[0];

  try {
    await rememberOrder(reference, { userId: viewer.id, email: viewer.email, name, bookId: book.id, amountNaira: book.priceNaira });
    const { checkoutLink } = await createCheckoutOrder({
      amountNaira: book.priceNaira,
      customerEmail: viewer.email,
      customerId: viewer.id,
      orderReference: reference,
      callbackUrl: `${siteUrlFrom(req)}/thank-you?ref=${encodeURIComponent(reference)}`,
      metadata: { product: book.slug, fullName: name },
    });
    return NextResponse.json({ ok: true, reference, checkoutLink });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json({ ok: false, error: "We couldn't start your payment. Please try again." }, { status: 502 });
  }
}
