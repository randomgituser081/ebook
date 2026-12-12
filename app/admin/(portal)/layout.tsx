import { DashboardShell } from "@/component/dashboard/Shell";
import { query } from "@/lib/db";
import { adminOrLogin } from "@/lib/guards";

export const dynamic = "force-dynamic";

export default async function AdminPortalLayout({ children }: { children: React.ReactNode }) {
  const viewer = await adminOrLogin();
  // Things waiting for an admin, shown as badges in the menu.
  const { rows } = await query<{ books: number; authors: number; payouts: number }>(
    `SELECT (SELECT count(*)::int FROM books WHERE status = 'pending') AS books,
            (SELECT count(*)::int FROM author_profiles WHERE status = 'pending') AS authors,
            (SELECT count(*)::int FROM payouts WHERE status IN ('processing','failed')) AS payouts`,
  );
  return (
    <DashboardShell area="admin" viewer={viewer} badges={rows[0]}>
      {children}
    </DashboardShell>
  );
}
