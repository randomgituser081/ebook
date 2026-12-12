"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Library, LogOut, PenLine, Shield, UserRound } from "lucide-react";
import type { ViewerSummary } from "@/lib/auth";

/** Transparent over the dark hero; turns into frosted glass once you scroll. */
export function SiteHeaderBar({ cta, viewer }: { cta?: { href: string; label: string }; viewer: ViewerSummary | null }) {
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setMenu(false);
    router.refresh();
  };

  // Every dashboard this person has, reachable from the site itself.
  const links = viewer
    ? [
        ...(viewer.email ? [{ href: "/library", label: "My library", icon: Library }] : []),
        viewer.authorStatus
          ? { href: "/author", label: "Author studio", icon: PenLine }
          : { href: "/sell", label: "Sell your book", icon: PenLine },
        ...(viewer.isAdmin ? [{ href: "/admin", label: "Admin portal", icon: Shield }] : []),
        ...(viewer.email ? [{ href: "/account", label: "Account", icon: UserRound }] : []),
      ]
    : [];

  return (
    <header className="rise fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5" style={{ ["--rise-y" as string]: "-16px" }}>
      <div
        className={`mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-2xl px-4 py-3 transition-all duration-500 sm:px-5 ${
          scrolled
            ? "border border-white/10 bg-[#2a1222]/75 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.5)] backdrop-blur-xl"
            : "border border-transparent bg-transparent"
        }`}
      >
        <Link href="/" aria-label="Maekandex Bookstore home" className="group flex shrink-0 items-center gap-3">
          <Image
            src="/branding/company_logo.png"
            alt="Maekandex"
            width={150}
            height={40}
            priority
            className="h-7 w-auto brightness-0 invert transition-opacity group-hover:opacity-80 sm:h-8"
          />
          <span className="hidden border-l border-white/25 pl-3 text-xs font-bold uppercase tracking-[0.25em] text-white/90 min-[400px]:inline sm:text-sm">
            Bookstore
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/sell" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-white/75 transition hover:text-white md:inline-flex">
            Publish with us
          </Link>
          {cta && (
            <a
              href={cta.href}
              className="group hidden items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-heading-deep shadow-lg shadow-black/10 transition hover:bg-academy-discount hover:text-academy-discount-fg sm:inline-flex sm:px-5 sm:py-2.5"
            >
              {cta.label}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          )}

          {viewer ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenu(!menu)}
                aria-expanded={menu}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 py-1 pl-1 pr-2.5 text-white transition hover:bg-white/20"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-academy-discount text-sm font-black text-academy-discount-fg">
                  {(viewer.name || viewer.email || "A").charAt(0).toUpperCase()}
                </span>
                <ChevronDown className={`size-4 transition-transform ${menu ? "rotate-180" : ""}`} />
              </button>
              {menu && (
                <div role="menu" className="absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl bg-white p-2 text-gray-800 shadow-2xl ring-1 ring-black/5">
                  <div className="border-b border-black/5 px-3 pb-3 pt-2">
                    <p className="truncate font-bold text-heading-deep">{viewer.name || "Welcome"}</p>
                    <p className="truncate text-xs text-gray-500">{viewer.email || "Signed in with admin password"}</p>
                  </div>
                  <div className="py-1">
                    {links.map(({ href, label, icon: Icon }) => (
                      <Link key={href} href={href} role="menuitem" onClick={() => setMenu(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-glass-soft">
                        <Icon className="size-4 text-brand" /> {label}
                      </Link>
                    ))}
                  </div>
                  <button type="button" role="menuitem" onClick={signOut} className="flex w-full items-center gap-3 rounded-xl border-t border-black/5 px-3 py-2.5 text-sm font-semibold text-gray-600 hover:bg-glass-soft">
                    <LogOut className="size-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="rounded-full border border-white/20 px-4 py-2 text-sm font-bold text-white transition hover:bg-white hover:text-heading-deep">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
