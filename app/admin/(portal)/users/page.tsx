import { AdminToggle } from "@/component/admin/SmallActions";
import { PageTitle, Pill, Table, dateTime } from "@/component/ui";
import { adminEmails, listUsers } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q ?? "";
  const users = await listUsers(q);
  const fixed = new Set(adminEmails());
  return (
    <div className="dash-in">
      <PageTitle title="Users" text="Everyone who has signed in. Admins listed in ADMIN_EMAILS are always admins." />
      <form className="mb-5">
        <input name="q" defaultValue={q} placeholder="Search name or email…" className="h-12 w-full rounded-2xl border border-glass bg-white px-4 outline-none focus:border-brand sm:max-w-md" />
      </form>
      <Table head={["Person", "Joined", "Last sign-in", "Books bought", "Role", ""]} minWidth={820}>
        {users.map((u) => (
          <tr key={u.id}>
            <td>
              <p className="font-semibold text-heading-deep">{u.name || "—"}</p>
              <p className="text-xs text-gray-500">{u.email}</p>
            </td>
            <td className="whitespace-nowrap text-gray-500">{dateTime.format(u.createdAt)}</td>
            <td className="whitespace-nowrap text-gray-500">{u.lastLoginAt ? dateTime.format(u.lastLoginAt) : "—"}</td>
            <td>{u.purchases}</td>
            <td>{u.isAdmin ? <Pill tone="plum">Admin</Pill> : <Pill>Reader</Pill>}</td>
            <td className="text-right">{fixed.has(u.email.toLowerCase()) ? <span className="text-xs text-gray-400">via ADMIN_EMAILS</span> : <AdminToggle userId={u.id} isAdmin={u.isAdmin} />}</td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
