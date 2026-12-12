import type { Metadata } from "next";
import { DashboardShell } from "@/component/dashboard/Shell";
import { getViewer, summarize } from "@/lib/auth";

export const metadata: Metadata = { title: { default: "Author studio", template: "%s | Author studio" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AuthorLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  // Signed-out visitors: each page sends them to sign in and back.
  if (!viewer) return <>{children}</>;
  return (
    <DashboardShell area="author" viewer={summarize(viewer)}>
      {children}
    </DashboardShell>
  );
}
