import { Banknote, CalendarClock, Landmark, Wallet } from "lucide-react";
import { WithdrawButton } from "@/component/author/WithdrawButton";
import { EmptyState, Notice, PageTitle, Pill, STATUS_TONE, StatCard, Table, dateOnly, dateTime } from "@/component/ui";
import { authorPage } from "@/lib/authorPage";
import { formatNaira } from "@/lib/format";
import { HOLD_DAYS, MIN_PAYOUT, getBalance, listPayouts, payoutBlocker } from "@/lib/payouts";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payouts" };

const STATUS_LABEL = { processing: "On its way", paid: "Paid", failed: "Failed" };

export default async function AuthorPayoutsPage() {
  const { viewer, profile } = await authorPage("/author/payouts");
  const [balance, payouts, blocker] = await Promise.all([getBalance(viewer.id), listPayouts({ authorId: viewer.id }), payoutBlocker(viewer.id)]);
  const canWithdraw = !blocker && balance.available >= MIN_PAYOUT;

  return (
    <div className="dash-in">
      <PageTitle title="Payouts" text="Your earnings are sent to your bank automatically. You can also withdraw whenever money is available." />
      <div className="mb-6 grid gap-4 lg:grid-cols-3">
        <div className="grain relative overflow-hidden rounded-3xl bg-[#2a1222] p-6 text-white lg:col-span-1">
          <div className="animate-orb-a absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-magenta/40 blur-3xl" />
          <p className="relative flex items-center gap-2 text-sm font-semibold text-white/70"><Wallet className="size-4" /> Available now</p>
          <p className="relative mt-3 font-display text-5xl font-semibold tracking-tight">{formatNaira(balance.available)}</p>
          <div className="relative mt-5">
            <WithdrawButton disabled={!canWithdraw} amount={formatNaira(balance.available)} />
            <p className="mt-3 text-xs text-white/60">{blocker ?? (balance.available < MIN_PAYOUT ? `Minimum withdrawal is ${formatNaira(MIN_PAYOUT)}.` : "Sent to your bank in minutes.")}</p>
          </div>
        </div>
        <StatCard label="On hold" value={formatNaira(balance.held)} icon={CalendarClock} hint={balance.nextReleaseAt ? `Next release ${dateOnly.format(balance.nextReleaseAt)} · ${HOLD_DAYS}-day hold protects against reversed payments` : `New sales are held ${HOLD_DAYS} days`} />
        <StatCard label="Paid to you so far" value={formatNaira(balance.paidOut)} icon={Banknote} hint={`From ${formatNaira(balance.earned)} earned in total`} />
      </div>
      <div className="mb-8">
        <Notice>
          <span className="flex items-center gap-2"><Landmark className="size-4" /> Payouts go to <b>{profile.accountName}</b> · {profile.bankName} · ••••{profile.accountNumber?.slice(-4)}. Change it in Profile &amp; bank.</span>
        </Notice>
      </div>
      {payouts.length === 0 ? (
        <EmptyState icon={Banknote} title="No payouts yet" text="Once your sales clear the holding period, we send them to your bank automatically." />
      ) : (
        <Table head={["Date", "Amount", "To", "Status", "Reference"]} minWidth={720}>
          {payouts.map((p) => (
            <tr key={p.id}>
              <td className="whitespace-nowrap text-gray-500">{dateTime.format(p.createdAt)}</td>
              <td className="font-bold text-heading-deep">{formatNaira(p.amountNaira)}</td>
              <td className="text-gray-600">{p.bankName} ••••{p.accountNumber.slice(-4)}</td>
              <td>
                <Pill tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Pill>
                {p.status === "failed" && p.failure && <p className="mt-1 text-xs text-red-600">{p.failure} — back in your balance</p>}
              </td>
              <td className="font-mono text-xs text-gray-400">{p.reference}</td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
