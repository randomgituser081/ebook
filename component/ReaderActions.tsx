"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Star, X } from "lucide-react";
import { primaryButton, textareaClass } from "@/component/ui";

/** "Rate this book" — opens a small dialog with stars and an optional comment. */
export function ReviewButton({
  bookId,
  title,
  initial,
  className = "",
}: {
  bookId: string;
  title: string;
  initial?: { rating: number; body: string } | null;
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(initial?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!rating) return setError("Tap a star to rate the book.");
    setBusy(true);
    setError("");
    const res = await fetch(`/api/books/${bookId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating, body }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? "Couldn't save your review.");
    setOpen(false);
    router.refresh();
  };

  const labels = ["", "Not for me", "It was okay", "Good", "Really good", "Loved it"];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className || "inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"}>
        <Star className={`size-4 ${initial ? "fill-academy-discount text-academy-discount" : ""}`} />
        {initial ? "Edit your review" : "Rate this book"}
      </button>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-4 sm:items-center" role="dialog" aria-modal="true" onClick={() => !busy && setOpen(false)}>
          <div className="dash-in w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Your review</p>
                <p className="mt-1 text-lg font-black text-heading-deep">{title}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl p-2 hover:bg-glass-soft" aria-label="Close">
                <X className="size-5" />
              </button>
            </div>
            <div className="mt-5 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} className="p-1 transition-transform hover:scale-110">
                  <Star className={`size-9 ${(hover || rating) >= n ? "fill-academy-discount text-academy-discount" : "text-gray-300"}`} />
                </button>
              ))}
            </div>
            <p className="mt-1 h-5 text-sm font-semibold text-gray-500">{labels[hover || rating]}</p>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} maxLength={1500} placeholder="What did you think? (optional)" className={`${textareaClass} mt-3`} />
            {error && <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button type="button" onClick={save} disabled={busy} className={`${primaryButton} mt-5 w-full`}>
              {busy ? "Saving…" : "Post review"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** Heart toggle for the wishlist. Signed-out visitors are sent to sign in. */
export function WishlistButton({ bookId, initial, signedIn, variant = "light" }: { bookId: string; initial: boolean; signedIn: boolean; variant?: "light" | "dark" }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (!signedIn) return router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
    setBusy(true);
    setOn(!on);
    const res = await fetch(`/api/books/${bookId}/wishlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ on: !on }),
    }).catch(() => null);
    if (!res?.ok) setOn(on);
    setBusy(false);
    router.refresh();
  };

  const base =
    variant === "dark"
      ? "border-white/15 bg-white/5 text-white hover:bg-white/10"
      : "border-glass bg-white text-heading-deep hover:bg-glass-soft";

  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={on} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition ${base}`}>
      <Heart className={`size-4 transition ${on ? "scale-110 fill-rose-500 text-rose-500" : ""}`} />
      {on ? "Saved" : "Save for later"}
    </button>
  );
}
