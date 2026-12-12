import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { LoginPanel } from "@/app/login/LoginPanel";
import { safeNext } from "@/lib/guards";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; as?: string }> }) {
  const params = await searchParams;
  const next = safeNext(params.next);
  if (await getViewer()) redirect(next);
  const as = next.startsWith("/author") || params.as === "author" ? "author" : next.startsWith("/admin") ? "admin" : "reader";
  return <LoginPanel next={next} as={as} />;
}
