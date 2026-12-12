import Link from "next/link";
import { BookPlus, Eye, Pencil } from "lucide-react";
import { Book3D } from "@/component/Book3D";
import { FilterTabs } from "@/component/dashboard/FilterTabs";
import { PageTitle, Pill, STATUS_TONE, Table, dateTime, primaryButton } from "@/component/ui";
import { isOnSale, listBooks } from "@/lib/books";
import { BOOK_STATUS_LABEL } from "@/lib/categories";
import { formatNaira } from "@/lib/format";
import { listSales } from "@/lib/orders";

export const dynamic = "force-dynamic";

export default async function AdminBooks({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const status = (await searchParams).status ?? "";
  const [all, sales] = await Promise.all([listBooks(), listSales()]);
  const books = status ? all.filter((b) => b.status === status) : all;
  const sold = new Map<string, number>();
  for (const s of sales) sold.set(s.bookId ?? "", (sold.get(s.bookId ?? "") ?? 0) + 1);
  const count = (s: string) => all.filter((b) => b.status === s).length;
  if (status === "pending") books.sort((a, b) => (a.submittedAt ?? 0) - (b.submittedAt ?? 0)); // oldest first

  return (
    <div className="dash-in">
      <PageTitle title="Books" text="Approve authors' books before they go on sale, or add Maekandex's own." action={<Link href="/admin/books/new" className={primaryButton}><BookPlus className="size-4" /> Add book</Link>} />
      <FilterTabs
        base="/admin/books"
        current={status}
        tabs={[
          { value: "", label: "All", count: all.length },
          { value: "pending", label: "To review", count: count("pending") },
          { value: "approved", label: "Approved", count: count("approved") },
          { value: "rejected", label: "Changes needed", count: count("rejected") },
          { value: "draft", label: "Drafts", count: count("draft") },
        ]}
      />
      <Table head={["Book", "Author", "Price", "Status", "Sold", ""]} minWidth={820}>
        {books.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-gray-500">Nothing here.</td></tr>}
        {books.map((b) => (
          <tr key={b.id}>
            <td>
              <div className="flex items-center gap-3">
                <div className="book3d-scene w-9 shrink-0"><Book3D book={b} thickness={6} coverWidth={100} style={{ transform: "rotateY(-18deg)" }} /></div>
                <div className="min-w-0">
                  <p className="font-bold text-heading-deep">{b.title}</p>
                  <p className="text-xs text-gray-500">{b.category || "No category"}{b.submittedAt && b.status === "pending" ? ` · sent ${dateTime.format(b.submittedAt)}` : ""}</p>
                </div>
              </div>
            </td>
            <td>{b.authorId ? <Link href={`/admin/authors/${b.authorId}`} className="font-semibold text-brand hover:underline">{b.author}</Link> : <span className="text-gray-500">Maekandex</span>}</td>
            <td className="whitespace-nowrap">{formatNaira(b.priceNaira)}</td>
            <td>
              <div className="flex flex-wrap gap-1.5">
                <Pill tone={STATUS_TONE[b.status]}>{BOOK_STATUS_LABEL[b.status]}</Pill>
                {b.status === "approved" && !isOnSale(b) && <Pill>Off sale</Pill>}
              </div>
            </td>
            <td>{sold.get(b.id) ?? 0}</td>
            <td className="whitespace-nowrap text-right">
              <Link href={`/read/${b.id}`} className="mr-4 inline-flex items-center gap-1 text-gray-500 hover:text-brand"><Eye className="size-4" /> Read</Link>
              <Link href={`/admin/books/${b.id}`} className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                <Pencil className="size-4" /> {b.status === "pending" ? "Review" : "Edit"}
              </Link>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
