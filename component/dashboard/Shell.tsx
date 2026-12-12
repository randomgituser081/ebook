"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgeCheck,
  BookOpen,
  BookPlus,
  Banknote,
  Heart,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  MessageSquareText,
  PenLine,
  Receipt,
  Settings,
  Shield,
  Store,
  Users,
  UserRound,
  X,
} from "lucide-react";
import type { ViewerSummary } from "@/lib/auth";

export type Area = "admin" | "author" | "reader";

type NavItem = { href: string; label: string; icon: ComponentType<{ className?: string }>; badge?: string; exact?: boolean };

const NAV: Record<Area, NavItem[]> = {
  admin: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/admin/books", label: "Books", icon: BookOpen, badge: "books" },
    { href: "/admin/authors", label: "Authors", icon: PenLine, badge: "authors" },
    { href: "/admin/sales", label: "Sales", icon: Receipt },
    { href: "/admin/payouts", label: "Payouts", icon: Banknote, badge: "payouts" },
    { href: "/admin/reviews", label: "Reviews", icon: MessageSquareText },
    { href: "/admin/users", label: "Users", icon: Users },
  ],
  author: [
    { href: "/author", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/author/books", label: "My books", icon: BookOpen },
    { href: "/author/books/new", label: "Publish a book", icon: BookPlus, exact: true },
    { href: "/author/sales", label: "Sales", icon: Receipt },
    { href: "/author/payouts", label: "Payouts", icon: Banknote },
    { href: "/author/settings", label: "Profile & bank", icon: Settings },
  ],
  reader: [
    { href: "/library", label: "My library", icon: Library, exact: true },
    { href: "/library/wishlist", label: "Wishlist", icon: Heart },
    { href: "/account", label: "Account", icon: UserRound },
  ],
};

const AREA_TITLE: Record<Area, string> = { admin: "Admin portal", author: "Author studio", reader: "My library" };

/** Every dashboard this person can open — so each one is always one tap away. */
function areaLinks(viewer: ViewerSummary | null) {
  const links: Array<{ area: Area | "store"; href: string; label: string; icon: ComponentType<{ className?: string }> }> = [
    { area: "store", href: "/", label: "Bookstore", icon: Store },
  ];
  if (viewer?.email) links.push({ area: "reader", href: "/library", label: "My library", icon: Library });
  if (viewer?.authorStatus) links.push({ area: "author", href: "/author", label: "Author studio", icon: PenLine });
  else if (viewer?.email) links.push({ area: "author", href: "/sell", label: "Become an author", icon: PenLine });
  if (viewer?.isAdmin) links.push({ area: "admin", href: "/admin", label: "Admin portal", icon: Shield });
  return links;
}

export function DashboardShell({
  area,
  viewer,
  badges = {},
  children,
}: {
  area: Area;
  viewer: ViewerSummary | null;
  badges?: Record<string, number>;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
  // "Publish a book" is under /author/books — don't light up "My books" for it.
  const activeHref = NAV[area].filter(isActive).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-3 px-2">
        <Image src="/branding/company_logo.png" alt="Maekandex" width={130} height={34} className="h-7 w-auto brightness-0 invert" />
        <span className="border-l border-white/25 pl-3 text-[11px] font-bold uppercase tracking-[0.25em] text-white/80">Books</span>
      </Link>

      <p className="mt-8 px-3 text-[11px] font-bold uppercase tracking-[0.25em] text-academy-discount">{AREA_TITLE[area]}</p>
      <nav className="mt-3 space-y-1">
        {NAV[area].map((item) => {
          const active = item.href === activeHref;
          const count = item.badge ? badges[item.badge] : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                active ? "bg-white text-heading-deep shadow-lg shadow-black/20" : "text-white/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <item.icon className={`size-4.5 ${active ? "text-brand" : "text-white/50 group-hover:text-white"}`} />
              <span className="flex-1">{item.label}</span>
              {count ? (
                <span className="rounded-full bg-academy-discount px-2 py-0.5 text-[11px] font-black text-academy-discount-fg">{count}</span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <p className="mt-8 px-3 text-[11px] font-bold uppercase tracking-[0.25em] text-white/40">Switch to</p>
      <nav className="mt-3 space-y-1">
        {areaLinks(viewer)
          .filter((l) => l.area !== area)
          .map((l) => (
            <Link key={l.href} href={l.href} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-white/60 transition hover:bg-white/10 hover:text-white">
              <l.icon className="size-4 text-white/40" /> {l.label}
            </Link>
          ))}
      </nav>

      <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-academy-discount text-sm font-black text-academy-discount-fg">
            {(viewer?.name || viewer?.email || "A").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{viewer?.name || "Signed in"}</p>
            <p className="truncate text-xs text-white/50">{viewer?.email || "Admin password"}</p>
          </div>
          {viewer?.isAdmin && <BadgeCheck className="size-4 shrink-0 text-academy-discount" aria-label="Admin" />}
        </div>
        <button
          type="button"
          onClick={signOut}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/20 hover:text-white"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[color:var(--surface)] text-gray-900 lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop sidebar */}
      <aside className="grain sticky top-0 hidden h-screen overflow-y-auto bg-[#1c0b16] p-5 lg:block">{sidebar}</aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#1c0b16] px-4 py-3 lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/branding/company_logo.png" alt="Maekandex" width={110} height={30} className="h-6 w-auto brightness-0 invert" />
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-academy-discount">{AREA_TITLE[area]}</span>
        </Link>
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-xl p-2 text-white hover:bg-white/10">
          <Menu className="size-6" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="grain absolute inset-y-0 left-0 w-[82%] max-w-[300px] overflow-y-auto bg-[#1c0b16] p-5 shadow-2xl">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 rounded-xl p-2 text-white/70 hover:bg-white/10">
              <X className="size-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <main className="min-w-0 px-4 py-8 sm:px-8 sm:py-10 lg:px-12">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
