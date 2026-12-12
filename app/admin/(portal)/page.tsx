import Link from "next/link";
import { ArrowRight, Banknote, BookOpen, Clock, Landmark, PenLine, Receipt, TrendingUp, Users } from "lucide-react";
import { SalesChart } from "@/component/dashboard/SalesChart";
import { Notice, PageTitle, StatCard, Table, dateTime } from "@/component/ui";
import { countAuthorsByStatus } from "@/lib/authors";
import { listBooks } from "@/lib/books";
import { query } from "@/lib/db";
import { formatNaira } from "@/lib/format";
import { dailySales, listSales } from "@/lib/orders";
import { payoutTotals, payoutsEnabled } from "@/lib/payouts";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const [books, sales, chart, authors, totals, users] = await Promise.all([
    listBooks(),
    listSales(),
    dailySales(30),
    countAuthorsByStatus(),
    payoutTotals(),
    query<{ n: number }>("SELECT count(*)::int AS n FROM users"),
  ]);
  const revenue = sales.reduce((s, o) => s + (o.amountNaira ?? 0), 0);
  const platform = sales.reduce((s, o) => s + o.platformShareNaira, 0);
  const titles = new Map(books.map((b) => [b.id, b]));
  const pendingBooks = books.filter((b) => b.status === "pending");
  const pendingAuthors = authors.pending ?? 0;

  const perBook = new Map<string, { copies: number; revenue: number }>();
  for (const o of sales) {
    const row = perBook.get(o.bookId ?? "") ?? { copies: 0, revenue: 0 };
    row.copies++;
    row.revenue += o.amountNaira ?? 0;
    perBook.set(o.bookId ?? "", row);
  }
  const best = [...perBook.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5);

  return (
    <div className="dash-in space-y-8">
      <PageTitle title="Overview" text="Everything happening in the bookstore." />

      {!payoutsEnabled() && (
        <Notice tone="warn">
          <b>Author payouts are switched off.</b> Earnings are recorded but nothing is sent. Set <code>PAYOUTS_ENABLED=true</code> (with the Nomba keys) when you&apos;re ready.
        </Notice>
      )}

      {(pendingAuthors > 0 || pendingBooks.length > 0) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {pendingAuthors > 0 && (
            <Link href="/admin/authors?status=pending" className="group flex items-center gap-4 rounded-3xl bg-academy-discount p-5 text-academy-discount-fg">
              <PenLine className="size-6" />
              <span className="flex-1 font-bold">{pendingAuthors} author{pendingAuthors > 1 ? "s" : ""} waiting for an ID check</span>
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </Link>
          )}
          {pendingBooks.length > 0 && (
            <Link href="/admin/books?status=pending" className="group flex items-center gap-4 rounded-3xl bg-heading-deep p-5 text-white">
              <BookOpen className="size-6 text-academy-discount" />
              <span className="flex-1 font-bold">{pendingBooks.length} book{pendingBooks.length > 1 ? "s" : ""} to review</span>
              <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="dark" label="Total sales" value={formatNaira(revenue)} icon={TrendingUp} hint={`${sales.length} copies`} />
        <StatCard label="Maekandex earnings" value={formatNaira(platform)} icon={Receipt} hint="Commission + own books" />
        <StatCard label="Owed to authors" value={formatNaira(totals.owed)} icon={Landmark} hint={`${formatNaira(totals.paid)} paid · ${formatNaira(totals.processing)} on its way`} />
        <StatCard label="People" value={users.rows[0].n} icon={Users} hint={`${authors.approved ?? 0} approved authors · ${books.length} books`} />
      </div>

      <SalesChart label="Sales, last 30 days" data={chart.map((d) => ({ day: d.day, value: d.revenue, copies: d.copies }))} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 font-display text-2xl font-semibold text-heading-deep">Best sellers</h2>
          <Table head={["Book", "Copies", "Sales"]} minWidth={360}>
            {best.length === 0 && <tr><td colSpan={3} className="text-center text-gray-500">No sales yet.</td></tr>}
            {best.map(([id, s]) => (
              <tr key={id}>
                <td className="font-semibold text-heading-deep">{titles.get(id)?.title ?? sales.find((o) => o.bookId === id)?.bookTitle ?? "—"}</td>
                <td>{s.copies}</td>
                <td className="font-bold">{formatNaira(s.revenue)}</td>
              </tr>
            ))}
          </Table>
        </section>
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-heading-deep">Latest sales</h2>
            <Link href="/admin/sales" className="text-sm font-semibold text-brand hover:underline">All sales</Link>
          </div>
          <Table head={["When", "Book", "Amount"]} minWidth={360}>
            {sales.length === 0 && <tr><td colSpan={3} className="text-center text-gray-500">No sales yet.</td></tr>}
            {sales.slice(0, 6).map((o) => (
              <tr key={o.ref}>
                <td className="whitespace-nowrap text-gray-500">{dateTime.format(o.paidAt)}</td>
                <td className="font-semibold text-heading-deep">{titles.get(o.bookId ?? "")?.title ?? o.bookTitle}</td>
                <td className="font-bold">{formatNaira(o.amountNaira ?? 0)}</td>
              </tr>
            ))}
          </Table>
        </section>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { href: "/admin/books/new", label: "Add a Maekandex book", icon: BookOpen },
          { href: "/admin/payouts", label: "Payouts", icon: Banknote },
          { href: "/admin/authors", label: "All authors", icon: Clock },
        ].map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex items-center gap-3 rounded-2xl bg-white p-4 font-semibold text-heading-deep ring-1 ring-black/5 hover:ring-brand/30">
            <Icon className="size-5 text-brand" /> {label}
          </Link>
        ))}
      </div>
    </div>
  );
}
