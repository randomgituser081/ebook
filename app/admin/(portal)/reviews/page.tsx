import { MessageSquareText } from "lucide-react";
import { ReviewVisibility } from "@/component/admin/SmallActions";
import { Stars } from "@/component/Stars";
import { EmptyState, PageTitle, Pill, Table, dateTime } from "@/component/ui";
import { listAllReviews } from "@/lib/reading";

export const dynamic = "force-dynamic";

export default async function AdminReviews() {
  const reviews = await listAllReviews();
  return (
    <div className="dash-in">
      <PageTitle title="Reviews" text="Only readers who bought a book can review it. Hide anything abusive or off-topic." />
      {reviews.length === 0 ? (
        <EmptyState icon={MessageSquareText} title="No reviews yet" />
      ) : (
        <Table head={["Date", "Book", "Reader", "Review", ""]} minWidth={860}>
          {reviews.map((r) => (
            <tr key={`${r.bookId}-${r.userId}`} className={r.hidden ? "opacity-50" : ""}>
              <td className="whitespace-nowrap text-gray-500">{dateTime.format(r.createdAt)}</td>
              <td className="font-semibold text-heading-deep">{r.bookTitle}</td>
              <td>{r.name}</td>
              <td className="max-w-md">
                <Stars value={r.rating} size={14} className="text-academy-discount" />
                {r.body && <p className="mt-1 text-sm text-gray-700">{r.body}</p>}
                {r.hidden && <Pill>Hidden</Pill>}
              </td>
              <td className="text-right"><ReviewVisibility bookId={r.bookId} userId={r.userId} hidden={r.hidden} /></td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
