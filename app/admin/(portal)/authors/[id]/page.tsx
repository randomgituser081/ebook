import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { AuthorDecision, AuthorMoney } from "@/component/admin/AuthorActions";
import { Card, PageTitle, Pill, STATUS_TONE, StatCard, Table, dateTime } from "@/component/ui";
import { AGREEMENT_VERSION } from "@/lib/agreement";
import { AUTHOR_STATUS_LABEL, ID_TYPE_LABEL, defaultCommissionBps, getAuthorProfile } from "@/lib/authors";
import { listBooks } from "@/lib/books";
import { BOOK_STATUS_LABEL } from "@/lib/categories";
import { formatNaira } from "@/lib/format";
import { getBalance, listPayouts } from "@/lib/payouts";

export const dynamic = "force-dynamic";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-black/5 py-3 last:border-0 sm:flex-row sm:justify-between sm:gap-6">
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="text-sm font-semibold text-heading-deep sm:text-right">{children}</dd>
    </div>
  );
}

export default async function AdminAuthorDetail({ params }: { params: Promise<{ id: string }> }) {
  const p = await getAuthorProfile((await params).id);
  if (!p) notFound();
  const [books, balance, payouts] = await Promise.all([listBooks({ authorId: p.userId }), getBalance(p.userId), listPayouts({ authorId: p.userId })]);
  const docUrl = (side: string) => `/api/admin/authors/${p.userId}/document?side=${side}`;
  const words = (s: string | null) => new Set((s ?? "").toUpperCase().split(/\s+/).filter(Boolean));
  const legal = words(p.legalName);
  const bankMatch = [...words(p.accountName)].filter((w) => legal.has(w)).length;

  return (
    <div className="dash-in space-y-8">
      <PageTitle
        title={p.penName || "New author"}
        text={<span className="flex flex-wrap items-center gap-2"><Pill tone={STATUS_TONE[p.status]}>{AUTHOR_STATUS_LABEL[p.status]}</Pill> {p.email} · {p.phone}</span>}
        action={p.status === "approved" ? <Link href={`/authors/${p.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">Public page <ExternalLink className="size-4" /></Link> : undefined}
      />

      <AuthorDecision authorId={p.userId} status={p.status} note={p.reviewNote} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Identity</p>
          <dl className="mt-3">
            <Row label="Legal name">{p.legalName || "—"}</Row>
            <Row label="ID type">{p.idType ? ID_TYPE_LABEL[p.idType] : "Not uploaded"}</Row>
            <Row label="ID number"><span className="font-mono">{p.idNumber ?? "—"}</span></Row>
            <Row label="Uploaded">{p.idUploadedAt ? dateTime.format(p.idUploadedAt) : "—"}</Row>
          </dl>
          {p.idUploadedAt && (
            <div className={`mt-4 grid gap-3 ${p.hasIdBack ? "grid-cols-2" : ""}`}>
              {["front", ...(p.hasIdBack ? ["back"] : [])].map((side) => (
                <a key={side} href={docUrl(side)} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-2xl border border-black/5 bg-[color:var(--surface)]">
                  <object data={docUrl(side)} className="pointer-events-none h-56 w-full object-contain" aria-label={`ID ${side}`} />
                  <span className="flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-brand group-hover:underline">Open {side} full size <ExternalLink className="size-3" /></span>
                </a>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs text-gray-500">Check: the photo matches, the name matches the legal name and bank account name, the number is readable, and the document isn&apos;t expired.</p>
        </Card>

        <Card>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Bank &amp; agreement</p>
          <dl className="mt-3">
            <Row label="Account name">
              {p.accountName ?? "—"}{" "}
              {p.accountName && <Pill tone={bankMatch >= 2 ? "green" : "red"}>{bankMatch >= 2 ? "Matches legal name" : "Name mismatch"}</Pill>}
            </Row>
            <Row label="Bank">{p.bankName ?? "—"}</Row>
            <Row label="Account number"><span className="font-mono">{p.accountNumber ?? "—"}</span></Row>
            <Row label="Bank changed">{p.bankUpdatedAt ? dateTime.format(p.bankUpdatedAt) : "—"}</Row>
            <Row label="Agreement">
              {p.agreementAt ? (
                <>
                  Signed “{p.agreementName}” · {dateTime.format(p.agreementAt)} {p.agreementVersion !== AGREEMENT_VERSION && <Pill tone="amber">old version</Pill>}
                </>
              ) : "Not signed"}
            </Row>
            <Row label="Signed from IP"><span className="font-mono text-xs">{p.agreementIp ?? "—"}</span></Row>
            {p.reviewedAt && <Row label="Last decision">{dateTime.format(p.reviewedAt)} by {p.reviewedBy}</Row>}
          </dl>
        </Card>
      </div>

      {p.status !== "draft" && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Earned (all time)" value={formatNaira(balance.earned)} />
            <StatCard label="Available now" value={formatNaira(balance.available)} hint={`${formatNaira(balance.held)} on hold`} />
            <StatCard label="Paid out" value={formatNaira(balance.paidOut)} />
          </div>
          <AuthorMoney
            authorId={p.userId}
            commissionPercent={p.customCommission ? p.commissionBps / 100 : null}
            defaultPercent={defaultCommissionBps() / 100}
            payoutsPaused={p.payoutsPaused}
          />
          <section>
            <h2 className="mb-4 font-display text-2xl font-semibold text-heading-deep">Books</h2>
            <Table head={["Title", "Status", "Price", ""]} minWidth={520}>
              {books.length === 0 && <tr><td colSpan={4} className="text-center text-gray-500">No books yet.</td></tr>}
              {books.map((b) => (
                <tr key={b.id}>
                  <td className="font-semibold text-heading-deep">{b.title}</td>
                  <td><Pill tone={STATUS_TONE[b.status]}>{BOOK_STATUS_LABEL[b.status]}</Pill></td>
                  <td>{formatNaira(b.priceNaira)}</td>
                  <td className="text-right"><Link href={`/admin/books/${b.id}`} className="font-semibold text-brand hover:underline">Open</Link></td>
                </tr>
              ))}
            </Table>
          </section>
          {payouts.length > 0 && (
            <section>
              <h2 className="mb-4 font-display text-2xl font-semibold text-heading-deep">Payouts</h2>
              <Table head={["Date", "Amount", "Status", "Reference"]} minWidth={520}>
                {payouts.map((po) => (
                  <tr key={po.id}>
                    <td className="text-gray-500">{dateTime.format(po.createdAt)}</td>
                    <td className="font-bold">{formatNaira(po.amountNaira)}</td>
                    <td><Pill tone={STATUS_TONE[po.status]}>{po.status}</Pill></td>
                    <td className="font-mono text-xs text-gray-400">{po.reference}</td>
                  </tr>
                ))}
              </Table>
            </section>
          )}
        </>
      )}
    </div>
  );
}
