import { getViewer, summarize } from "@/lib/auth";
import { isPasswordAdmin } from "@/lib/adminAuth";
import { SiteHeaderBar } from "@/component/SiteHeaderBar";

/** Server wrapper: works out who's signed in, so the menu shows their dashboards. */
export async function SiteHeader({ cta }: { cta?: { href: string; label: string } }) {
  const viewer = await getViewer().catch(() => null);
  const passwordAdmin = viewer ? false : await isPasswordAdmin();
  return <SiteHeaderBar cta={cta} viewer={summarize(viewer, passwordAdmin)} />;
}
