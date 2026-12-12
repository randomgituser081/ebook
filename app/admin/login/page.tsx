import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { PasswordForm } from "@/app/admin/login/PasswordForm";
import { getViewer } from "@/lib/auth";
import { isAdmin } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

// Admins sign in with their email (ADMIN_EMAILS / users.is_admin). The shared password stays
// available at ?password=1 for when email isn't working.
export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ password?: string }> }) {
  if (await isAdmin()) redirect("/admin");
  if ((await searchParams).password === "1") return <PasswordForm />;
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/admin");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[color:var(--surface)] px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
        <ShieldAlert className="mx-auto size-12 text-brand" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-heading-deep">This account isn&apos;t an admin</h1>
        <p className="mt-2 text-sm text-gray-600">
          You&apos;re signed in as <b>{viewer.email}</b>. Ask an existing admin to give you access, or sign in with an admin email.
        </p>
        <div className="mt-6 flex flex-col gap-2 text-sm font-semibold">
          <Link href="/library" className="text-brand hover:underline">Go to my library</Link>
          <Link href="/admin/login?password=1" className="text-gray-500 hover:underline">Use the admin password</Link>
        </div>
      </div>
    </main>
  );
}
