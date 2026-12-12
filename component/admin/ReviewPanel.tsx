"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { textareaClass } from "@/component/ui";

/** Approve a book for sale or send it back with a note (the author is emailed either way). */
export function ReviewPanel({ bookId, status, note: initialNote }: { bookId: string; status: string; note: string }) {
  const router = useRouter();
  const [note, setNote] = useState(status === "rejected" ? initialNote : "");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const decide = async (decision: "approve" | "reject") => {
    setBusy(decision);
    setError("");
    const res = await fetch(`/api/admin/books/${bookId}/review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision, note }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(null);
    if (!res?.ok) return setError(data?.error ?? "Couldn't save the decision.");
    router.refresh();
  };

  return (
    <section className={`rounded-3xl p-6 sm:p-7 ${status === "pending" ? "grain relative overflow-hidden bg-[#2a1222] text-white" : "border border-black/5 bg-white"}`}>
      <p className={`text-xs font-bold uppercase tracking-[0.2em] ${status === "pending" ? "text-academy-discount" : "text-brand"}`}>Review</p>
      <p className={`mt-1 text-xl font-black ${status === "pending" ? "" : "text-heading-deep"}`}>
        {status === "pending" ? "This book is waiting for your decision" : "Change the review decision"}
      </p>
      <p className={`mt-1 text-sm ${status === "pending" ? "text-white/70" : "text-gray-500"}`}>
        Read it first (top right). Check it&apos;s the author&apos;s own work, the cover and description are honest, and nothing is illegal.
      </p>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Note to the author (required when asking for changes)" className={`${textareaClass} mt-4 text-gray-900`} />
      {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => decide("approve")} disabled={Boolean(busy) || status === "approved"} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-emerald-500 px-5 font-bold text-white hover:bg-emerald-600 disabled:opacity-50">
          {busy === "approve" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Approve for sale
        </button>
        <button type="button" onClick={() => decide("reject")} disabled={Boolean(busy)} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-white px-5 font-bold text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50">
          {busy === "reject" ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />} Ask for changes
        </button>
      </div>
    </section>
  );
}
