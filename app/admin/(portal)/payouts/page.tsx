import Link from "next/link";
import { Banknote } from "lucide-react";
import { PayoutActions, PayoutRowActions } from "@/component/admin/PayoutActions";
import { FilterTabs } from "@/component/dashboard/FilterTabs";
import { EmptyState, Notice, PageTitle, Pill, STATUS_TONE, StatCard, Table, dateTime } from "@/component/ui";
import { formatNaira } from "@/lib/format";
import { HOLD_DAYS, MIN_PAYOUT, listPayouts, payoutTotals, payoutsEnabled } from "@/lib/payouts";

export const dynamic = "force-dynamic";

export default async function AdminPayouts({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const status = (await searchParams).status ?? "";
  const [payouts, all, totals] = await Promise.all([listPayouts({ status }), listPayouts(), payoutTotals()]);
  const count = (s: string) => all.filter((p) => p.status === s).length;
  const enabled = payoutsEnabled();

  return (
    <div className="dash-in">
      <PageTitle title="Payouts" text={`Authors are paid automatically through Nomba once sales are ${HOLD_DAYS} days old and at least ${formatNaira(MIN_PAYOUT)} is available.`} action={<PayoutActions enabled={enabled} />} />
      {!enabled && (
        <div className="mb-6">
          <Notice tone="warn"><b>Payouts are off.</b> Set <code>PAYOUTS_ENABLED=true</code> and the Nomba keys on the server to start sending money. Until then, earnings simply build up.</Notice>
        </div>
      )}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard tone="dark" label="Owed to authors" value={formatNaira(totals.owed)} hint="Earned, not yet sent" />
        <StatCard label="On its way" value={formatNaira(totals.processing)} />
        <StatCard label="Paid out (all time)" value={formatNaira(totals.paid)} />
      </div>
      <FilterTabs
        base="/admin/payouts"
        current={status}
        tabs={[
          { value: "", label: "All", count: all.length },
          { value: "processing", label: "On its way", count: count("processing") },
          { value: "failed", label: "Failed", count: count("failed") },
          { value: "paid", label: "Paid", count: count("paid") },
        ]}
      />
      {payouts.length === 0 ? (
        <EmptyState icon={Banknote} title="No payouts here" />
      ) : (
        <Table head={["Date", "Author", "Amount", "To", "Status", ""]} minWidth={900}>
          {payouts.map((p) => (
            <tr key={p.id}>
              <td className="whitespace-nowrap text-gray-500">
                {dateTime.format(p.createdAt)}
                <p className="text-[11px] uppercase tracking-wider text-gray-400">{p.trigger === "auto" ? "Scheduled" : p.trigger === "author" ? "Withdrawal" : "By admin"}</p>
              </td>
              <td><Link href={`/admin/authors/${p.authorId}`} className="font-semibold text-brand hover:underline">{p.authorName}</Link></td>
              <td className="font-bold">{formatNaira(p.amountNaira)}</td>
              <td className="text-xs text-gray-600">{p.accountName}<br />{p.bankName} · {p.accountNumber}</td>
              <td>
                <Pill tone={STATUS_TONE[p.status]}>{p.status}</Pill>
                {p.failure && <p className="mt-1 max-w-[220px] text-xs text-gray-500">{p.failure}</p>}
                <p className="mt-1 font-mono text-[10px] text-gray-400">{p.reference}</p>
              </td>
              <td className="text-right">{p.status === "processing" && <PayoutRowActions id={p.id} />}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
