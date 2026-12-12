import { Receipt } from "lucide-react";
import { EmptyState, PageTitle, StatCard, Table, dateTime } from "@/component/ui";
import { authorPage } from "@/lib/authorPage";
import { listBooks } from "@/lib/books";
import { formatNaira } from "@/lib/format";
import { listSales } from "@/lib/orders";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sales" };

const maskName = (name?: string) => (name ? `${name.split(" ")[0]} ${name.split(" ")[1]?.charAt(0) ?? ""}.`.trim() : "A reader");

export default async function AuthorSalesPage() {
  const { viewer } = await authorPage("/author/sales");
  const [sales, books] = await Promise.all([listSales({ authorId: viewer.id }), listBooks({ authorId: viewer.id })]);
  const titles = new Map(books.map((b) => [b.id, b.title]));
  const gross = sales.reduce((s, o) => s + (o.amountNaira ?? 0), 0);
  const earned = sales.reduce((s, o) => s + o.authorShareNaira, 0);
  const month = Date.now() - 30 * 24 * 60 * 60_000;
  const recent = sales.filter((s) => (s.paidAt ?? 0) > month);

  return (
    <div className="dash-in">
      <PageTitle title="Sales" text="Every copy sold, with what you earned from it. Buyers' details stay private." />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Copies sold" value={sales.length} hint={`${recent.length} in the last 30 days`} />
        <StatCard label="Readers paid" value={formatNaira(gross)} />
        <StatCard tone="dark" label="You earned" value={formatNaira(earned)} />
      </div>
      {sales.length === 0 ? (
        <EmptyState icon={Receipt} title="No sales yet" text="Share your book's page — every book has share buttons and a link preview image." />
      ) : (
        <Table head={["Date", "Book", "Reader", "Price", "Maekandex fee", "You earned"]} minWidth={760}>
          {sales.map((s) => (
            <tr key={s.ref}>
              <td className="whitespace-nowrap text-gray-500">{dateTime.format(s.paidAt)}</td>
              <td className="font-semibold text-heading-deep">{titles.get(s.bookId ?? "") ?? s.bookTitle}</td>
              <td>{maskName(s.name)}</td>
              <td>{formatNaira(s.amountNaira ?? 0)}</td>
              <td className="text-gray-500">−{formatNaira(s.platformShareNaira)}</td>
              <td className="font-bold text-emerald-700">{formatNaira(s.authorShareNaira)}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
