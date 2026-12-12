import type { Metadata } from "next";
import { DashboardShell } from "@/component/dashboard/Shell";
import { getViewer, summarize } from "@/lib/auth";

export const metadata: Metadata = { title: "My library", robots: { index: false } };
export const dynamic = "force-dynamic";

// Each page checks sign-in itself (so it can send people back to the right page afterwards).
export default async function ReaderLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  return (
    <DashboardShell area="reader" viewer={summarize(viewer)}>
      {children}
    </DashboardShell>
  );
}
