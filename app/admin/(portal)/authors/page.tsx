import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FilterTabs } from "@/component/dashboard/FilterTabs";
import { PageTitle, Pill, STATUS_TONE, Table, dateTime } from "@/component/ui";
import { AUTHOR_STATUS_LABEL, countAuthorsByStatus, listAuthors, type AuthorStatus } from "@/lib/authors";
import { formatNaira } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminAuthors({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const status = (await searchParams).status ?? "";
  const [authors, counts] = await Promise.all([listAuthors(status), countAuthorsByStatus()]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div className="dash-in">
      <PageTitle title="Authors" text="Check IDs by hand, then approve authors so they can publish and get paid." />
      <FilterTabs
        base="/admin/authors"
        current={status}
        tabs={[
          { value: "", label: "All", count: total },
          { value: "pending", label: "Awaiting ID check", count: counts.pending ?? 0 },
          { value: "approved", label: "Approved", count: counts.approved ?? 0 },
          { value: "draft", label: "Still signing up", count: counts.draft ?? 0 },
          { value: "rejected", label: "Changes needed", count: counts.rejected ?? 0 },
          { value: "suspended", label: "Suspended", count: counts.suspended ?? 0 },
        ]}
      />
      <Table head={["Author", "Status", "Books", "Sales", "Earned", "Since", ""]} minWidth={860}>
        {authors.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-gray-500">No authors here.</td></tr>}
        {authors.map((a) => (
          <tr key={a.userId}>
            <td>
              <p className="font-bold text-heading-deep">{a.penName || "(no name yet)"}</p>
              <p className="text-xs text-gray-500">{a.legalName} · {a.email}</p>
            </td>
            <td><Pill tone={STATUS_TONE[a.status]}>{AUTHOR_STATUS_LABEL[a.status as AuthorStatus]}</Pill></td>
            <td>{a.books}</td>
            <td>{a.sales}</td>
            <td className="font-semibold">{formatNaira(a.earnedNaira)}</td>
            <td className="whitespace-nowrap text-gray-500">{dateTime.format(a.submittedAt ?? a.createdAt)}</td>
            <td className="text-right">
              <Link href={`/admin/authors/${a.userId}`} className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                {a.status === "pending" ? "Check ID" : "Open"} <ArrowRight className="size-4" />
              </Link>
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
