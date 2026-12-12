"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Lock, ShieldCheck, Zap } from "lucide-react";
import { AuthForm } from "@/component/AuthForm";
import { formatNaira } from "@/lib/format";

/**
 * Checkout box. Signed in → one tap to Nomba. Signed out → sign in right here with an emailed
 * code, then straight on to payment. Already own it → "Read now".
 */
export function BuyForm({
  bookId,
  priceNaira,
  viewerEmail,
  owned,
  ownBook,
}: {
  bookId: string;
  priceNaira: number;
  viewerEmail: string | null;
  owned: boolean;
  ownBook: boolean;
}) {
  const router = useRouter();
  const [signedInAs, setSignedInAs] = useState(viewerEmail);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pay = async () => {
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/ebook/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookId }) });
      const data = await res.json().catch(() => null);
      if (data?.owned && data.readUrl) return router.push(data.readUrl);
      if (!res.ok || !data?.checkoutLink) {
        setError(data?.error ?? "We couldn't start your payment. Please try again.");
        setBusy(false);
        return;
      }
      try {
        // So the shop can offer "check my payment" if Nomba doesn't send the buyer back.
        localStorage.setItem("mkx-bookstore-last-ref", data.reference);
        localStorage.setItem("mkx-bookstore-last-at", String(Date.now()));
      } catch {}
      window.location.href = data.checkoutLink;
    } catch {
      setError("Network error. Check your connection and try again.");
      setBusy(false);
    }
  };

  if (ownBook) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-gray-600">This is your book. You can read it and see its sales in your author studio.</p>
        <Link href={`/read/${bookId}`} className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-heading-deep font-bold text-white">
          <BookOpen className="size-5" /> Open in the reader
        </Link>
      </div>
    );
  }

  if (owned) {
    return (
      <div className="space-y-4 text-center">
        <p className="rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">You own this book — it&apos;s in your library.</p>
        <Link href={`/read/${bookId}`} className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-heading-deep text-base font-bold text-white shadow-lg shadow-heading-deep/30 transition hover:-translate-y-0.5">
          <BookOpen className="size-5" /> Read now
        </Link>
      </div>
    );
  }

  if (!signedInAs) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-600">Sign in with your email first — your book goes straight into your library so you can read it on any device.</p>
        <AuthForm
          cta="Continue to payment"
          onDone={() => {
            setSignedInAs("you");
            router.refresh();
            void pay();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {viewerEmail && (
        <p className="flex items-center justify-between gap-3 rounded-2xl bg-glass-soft px-4 py-3 text-sm text-gray-700">
          <span className="min-w-0 truncate">
            Buying as <b className="text-heading-deep">{viewerEmail}</b>
          </span>
          <Link href={`/login?next=${encodeURIComponent(`/books/${bookId}`)}`} className="shrink-0 font-semibold text-brand hover:underline" onClick={async (e) => {
            e.preventDefault();
            await fetch("/api/auth/logout", { method: "POST" });
            setSignedInAs(null);
            router.refresh();
          }}>
            Not you?
          </Link>
        </p>
      )}

      {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <button
        type="button"
        onClick={pay}
        disabled={busy}
        className="group relative flex h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-2xl bg-[#0C0C0C] text-white shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#1a1a1a] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? (
          <>
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            <span className="text-base font-semibold">Redirecting to Nomba…</span>
          </>
        ) : (
          <>
            <span aria-hidden className="absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/15 transition-transform duration-700 group-hover:translate-x-[420%]" />
            <Lock className="size-5 text-white/70" />
            <span className="text-base font-bold">Pay {formatNaira(priceNaira)} with Nomba</span>
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          </>
        )}
      </button>

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1">
        <span className="flex items-center gap-1 text-xs text-gray-500"><ShieldCheck className="size-4 text-emerald-500" /> SSL encrypted</span>
        <span className="flex items-center gap-1 text-xs text-gray-500"><Lock className="size-4 text-brand" /> Secured by Nomba</span>
        <span className="flex items-center gap-1 text-xs text-gray-500"><Zap className="size-4 text-academy-discount" /> Read instantly</span>
      </div>
    </div>
  );
}
