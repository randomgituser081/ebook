import { Download, Receipt } from "lucide-react";
import { EmptyState, PageTitle, StatCard, Table, dateTime, secondaryButton } from "@/component/ui";
import { listBooks } from "@/lib/books";
import { formatNaira } from "@/lib/format";
import { listOrders } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminSales({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().toLowerCase();
  const [orders, books] = await Promise.all([listOrders(), listBooks()]);
  const byId = new Map(books.map((b) => [b.id, b]));
  const paid = orders.filter((o) => o.paidAt);
  const sales = q
    ? paid.filter((o) => [o.email, o.name, o.ref, byId.get(o.bookId ?? "")?.title, o.bookTitle].some((v) => v?.toLowerCase().includes(q)))
    : paid;
  const revenue = paid.reduce((s, o) => s + (o.amountNaira ?? 0), 0);
  const platform = paid.reduce((s, o) => s + o.platformShareNaira, 0);
  const unfinished = orders.length - paid.length;

  return (
    <div className="dash-in">
      <PageTitle title="Sales" text="Every confirmed purchase and how it was split." action={paid.length ? <a href="/api/admin/sales.csv" className={secondaryButton}><Download className="size-4" /> Export CSV</a> : undefined} />
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <StatCard tone="dark" label="Sales" value={formatNaira(revenue)} hint={`${paid.length} copies`} />
        <StatCard label="Maekandex share" value={formatNaira(platform)} />
        <StatCard label="Authors' share" value={formatNaira(revenue - platform)} />
        <StatCard label="Unfinished checkouts" value={unfinished} hint="Last 30 days" />
      </div>
      <form className="mb-5">
        <input name="q" defaultValue={q} placeholder="Search by buyer, email, book or reference…" className="h-12 w-full rounded-2xl border border-glass bg-white px-4 outline-none focus:border-brand sm:max-w-md" />
      </form>
      {sales.length === 0 ? (
        <EmptyState icon={Receipt} title={q ? "No matching sales" : "No sales yet"} />
      ) : (
        <Table head={["Date", "Book", "Buyer", "Amount", "Author", "Maekandex", "Reference"]} minWidth={980}>
          {sales.map((o) => {
            const book = byId.get(o.bookId ?? "");
            return (
              <tr key={o.ref}>
                <td className="whitespace-nowrap text-gray-500">{dateTime.format(o.paidAt)}</td>
                <td>
                  <p className="font-semibold text-heading-deep">{book?.title ?? o.bookTitle ?? "—"}</p>
                  <p className="text-xs text-gray-500">{book?.author ?? ""}</p>
                </td>
                <td>
                  <p>{o.name ?? "—"}</p>
                  <p className="text-xs text-gray-500">{o.email ?? ""}</p>
                </td>
                <td className="whitespace-nowrap font-bold">{formatNaira(o.amountNaira ?? 0)}</td>
                <td className="whitespace-nowrap">{o.authorShareNaira ? formatNaira(o.authorShareNaira) : "—"}</td>
                <td className="whitespace-nowrap">{formatNaira(o.platformShareNaira)}</td>
                <td className="font-mono text-[11px] text-gray-400">{o.ref}</td>
              </tr>
            );
          })}
        </Table>
      )}
    </div>
  );
}
