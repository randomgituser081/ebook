import { isAdmin } from "@/lib/adminAuth";
import { listBooks } from "@/lib/books";
import { listSales } from "@/lib/orders";

export const runtime = "nodejs";

// Spreadsheets run cells starting with = + - @ as formulas; buyer names/emails are user input.
function cell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  if (!(await isAdmin())) return new Response("Not signed in", { status: 401 });

  const [sales, books] = await Promise.all([listSales(), listBooks()]);
  const byId = new Map(books.map((b) => [b.id, b]));

  const rows = [["Date", "Reference", "Book", "Author", "Buyer", "Email", "Amount (NGN)", "Author share (NGN)", "Maekandex share (NGN)", "Commission %"]];
  for (const o of sales) {
    const book = byId.get(o.bookId ?? "");
    rows.push([
      new Date(o.paidAt!).toISOString(),
      o.ref,
      book?.title ?? o.bookTitle ?? o.bookId ?? "",
      book?.author ?? "",
      o.name ?? "",
      o.email ?? "",
      String(o.amountNaira ?? ""),
      String(o.authorShareNaira),
      String(o.platformShareNaira),
      o.commissionBps === undefined ? "" : String(o.commissionBps / 100),
    ]);
  }

  return new Response(rows.map((r) => r.map(cell).join(",")).join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sales-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
