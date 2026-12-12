import { NextResponse } from "next/server";
import { isEbookReference, settleOrder } from "@/lib/ebookOrders";

export const runtime = "nodejs";

// Polled by the thank-you page. Confirms payment with Nomba and adds the book to the
// buyer's library (once).
export async function GET(req: Request) {
  const ref = new URL(req.url).searchParams.get("ref");
  if (!isEbookReference(ref)) {
    return NextResponse.json({ ok: false, status: "invalid", error: "Invalid payment reference." }, { status: 400 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await settleOrder(ref)) });
  } catch (error) {
    console.error("Ebook verify error:", error);
    // Never hard-fail a polling client — report pending and let it retry.
    return NextResponse.json({ ok: true, status: "pending" });
  }
}
