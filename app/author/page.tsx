import Link from "next/link";
import { ArrowRight, BookOpen, BookPlus, Clock, Coins, Receipt, ShieldAlert, TrendingUp, Wallet } from "lucide-react";
import { Onboarding } from "@/component/author/Steps";
import { SalesChart } from "@/component/dashboard/SalesChart";
import { Book3D } from "@/component/Book3D";
import { Notice, PageTitle, StatCard, Table, dateTime, primaryButton, secondaryButton } from "@/component/ui";
import { AGREEMENT_SECTIONS, AGREEMENT_TITLE } from "@/lib/agreement";
import { getAuthorProfile } from "@/lib/authors";
import { toAuthorView } from "@/lib/authorView";
import { listBooks } from "@/lib/books";
import { formatNaira } from "@/lib/format";
import { viewerOrLogin } from "@/lib/guards";
import { dailySales, listSales } from "@/lib/orders";
import { HOLD_DAYS, getBalance, payoutBlocker } from "@/lib/payouts";

export const dynamic = "force-dynamic";

export default async function AuthorHome() {
  const viewer = await viewerOrLogin("/author");
  const profile = await getAuthorProfile(viewer.id);

  // ---- Not approved yet: the sign-up steps
  if (!profile || profile.status !== "approved") {
    const view = toAuthorView(profile, viewer.email);
    return (
      <div className="dash-in mx-auto max-w-3xl">
        <PageTitle
          title={profile ? "Finish setting up" : "Become a Maekandex author"}
          text="Four short steps, then a quick ID check by our team. Keep 80% of every sale, paid straight to your bank."
        />
        {profile?.status === "pending" && (
          <div className="mb-6">
            <Notice tone="info">
              <b className="flex items-center gap-2"><Clock className="size-4" /> We&apos;re checking your details</b>
              Thanks — your application is with our team. We&apos;ll email {viewer.email} as soon as you&apos;re approved, usually within one working day.
            </Notice>
          </div>
        )}
        {profile?.status === "rejected" && (
          <div className="mb-6">
            <Notice tone="warn">
              <b>We need a few changes before we can approve you.</b>
              {profile.reviewNote && <span className="mt-1 block">Note from our team: {profile.reviewNote}</span>}
              <span className="mt-1 block">Update the step below, then submit again.</span>
            </Notice>
          </div>
        )}
        {profile?.status === "suspended" && (
          <div className="mb-6">
            <Notice tone="error">
              <b className="flex items-center gap-2"><ShieldAlert className="size-4" /> Your author account is suspended</b>
              {profile.reviewNote} Your books are off sale. Please contact Maekandex.
            </Notice>
          </div>
        )}
        {profile?.status !== "suspended" && <Onboarding view={view} sections={AGREEMENT_SECTIONS} agreementTitle={AGREEMENT_TITLE} />}
      </div>
    );
  }

  // ---- Approved: the studio overview
  const [books, sales, balance, chart, blocker] = await Promise.all([
    listBooks({ authorId: viewer.id }),
    listSales({ authorId: viewer.id }),
    getBalance(viewer.id),
    dailySales(30, viewer.id),
    payoutBlocker(viewer.id),
  ]);
  const perBook = new Map<string, number>();
  for (const s of sales) perBook.set(s.bookId ?? "", (perBook.get(s.bookId ?? "") ?? 0) + 1);
  const top = [...books].sort((a, b) => (perBook.get(b.id) ?? 0) - (perBook.get(a.id) ?? 0)).slice(0, 4);
  const titles = new Map(books.map((b) => [b.id, b.title]));
  const pendingBooks = books.filter((b) => b.status === "pending").length;
  const needsChanges = books.filter((b) => b.status === "rejected");

  return (
    <div className="dash-in space-y-8">
      <PageTitle
        title={`Hello, ${profile.penName.split(" ")[0]}`}
        text={`You keep ${100 - profile.commissionBps / 100}% of every sale.`}
        action={
          <Link href="/author/books/new" className={primaryButton}>
            <BookPlus className="size-4" /> Publish a book
          </Link>
        }
      />

      {needsChanges.length > 0 && (
        <Notice tone="warn">
          <b>{needsChanges.length} book{needsChanges.length > 1 ? "s need" : " needs"} changes:</b>{" "}
          {needsChanges.map((b, i) => (
            <span key={b.id}>
              {i > 0 && ", "}
              <Link href={`/author/books/${b.id}`} className="font-semibold underline">{b.title}</Link>
            </span>
          ))}
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard tone="dark" label="Available to withdraw" value={formatNaira(balance.available)} icon={Wallet} hint={blocker ?? "Paid to your bank automatically"} />
        <StatCard label="On hold" value={formatNaira(balance.held)} icon={Clock} hint={`Sales become available after ${HOLD_DAYS} day${HOLD_DAYS === 1 ? "" : "s"}`} />
        <StatCard label="Total earned" value={formatNaira(balance.earned)} icon={TrendingUp} hint={`${formatNaira(balance.paidOut)} paid out`} />
        <StatCard label="Copies sold" value={sales.length} icon={Receipt} hint={`${books.length} book${books.length === 1 ? "" : "s"}${pendingBooks ? ` · ${pendingBooks} in review` : ""}`} />
      </div>

      <SalesChart label="Your earnings, last 30 days" data={chart.map((d) => ({ day: d.day, value: d.earned, copies: d.copies }))} />

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-heading-deep">Your books</h2>
            <Link href="/author/books" className="text-sm font-semibold text-brand hover:underline">All books</Link>
          </div>
          {top.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-heading-deep/15 bg-white p-8 text-center">
              <BookOpen className="mx-auto size-8 text-brand" />
              <p className="mt-3 font-bold text-heading-deep">Publish your first book</p>
              <p className="mt-1 text-sm text-gray-500">Upload the PDF, set a price, and we&apos;ll review it quickly.</p>
              <Link href="/author/books/new" className={`${secondaryButton} mt-5`}>Get started <ArrowRight className="size-4" /></Link>
            </div>
          ) : (
            <div className="space-y-3">
              {top.map((b) => (
                <Link key={b.id} href={`/author/books/${b.id}`} className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-black/5 transition hover:ring-brand/30">
                  <div className="book3d-scene w-11 shrink-0">
                    <Book3D book={b} thickness={8} coverWidth={120} style={{ transform: "rotateY(-20deg)" }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-heading-deep">{b.title}</p>
                    <p className="text-sm text-gray-500">{perBook.get(b.id) ?? 0} sold · {formatNaira(b.priceNaira)}</p>
                  </div>
                  <ArrowRight className="size-4 text-gray-300" />
                </Link>
              ))}
            </div>
          )}
        </section>
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-heading-deep">Latest sales</h2>
            <Link href="/author/sales" className="text-sm font-semibold text-brand hover:underline">All sales</Link>
          </div>
          {sales.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-heading-deep/15 bg-white p-8 text-center text-sm text-gray-500">
              <Coins className="mx-auto mb-3 size-8 text-academy-discount" /> Your sales will appear here — we&apos;ll also email you each time.
            </div>
          ) : (
            <Table head={["When", "Book", "You earned"]} minWidth={420}>
              {sales.slice(0, 6).map((s) => (
                <tr key={s.ref}>
                  <td className="whitespace-nowrap text-gray-500">{dateTime.format(s.paidAt)}</td>
                  <td className="font-semibold text-heading-deep">{titles.get(s.bookId ?? "") ?? s.bookTitle}</td>
                  <td className="font-bold text-emerald-700">+{formatNaira(s.authorShareNaira)}</td>
                </tr>
              ))}
            </Table>
          )}
        </section>
      </div>
    </div>
  );
}
