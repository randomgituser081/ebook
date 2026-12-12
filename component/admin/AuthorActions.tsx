"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Check, Loader2, RotateCcw, Send, X } from "lucide-react";
import { Card, Label, inputClass, primaryButton, secondaryButton, textareaClass } from "@/component/ui";

async function act(authorId: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/admin/authors/${authorId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  return res?.ok ? null : (data?.error ?? "Something went wrong.");
}

/** Approve / ask for changes / suspend / reinstate. */
export function AuthorDecision({ authorId, status, note: initial }: { authorId: string; status: string; note: string }) {
  const router = useRouter();
  const [note, setNote] = useState(status === "rejected" || status === "suspended" ? initial : "");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const run = async (action: string) => {
    if (action === "suspend" && !confirm("Suspend this author? Their books leave the store and payouts stop.")) return;
    setBusy(action);
    setError("");
    const err = await act(authorId, { action, note });
    setBusy(null);
    if (err) return setError(err);
    router.refresh();
  };

  const spin = (a: string) => (busy === a ? <Loader2 className="size-4 animate-spin" /> : null);
  const highlight = status === "pending";

  return (
    <section className={`rounded-3xl p-6 sm:p-7 ${highlight ? "grain relative overflow-hidden bg-[#2a1222] text-white" : "border border-black/5 bg-white"}`}>
      <p className={`text-xl font-black ${highlight ? "" : "text-heading-deep"}`}>
        {status === "pending" ? "Check this author's ID and decide" : status === "draft" ? "Still signing up" : "Decision"}
      </p>
      {status === "draft" ? (
        <p className="mt-1 text-sm text-gray-500">They haven&apos;t submitted yet. Nothing to do until they finish.</p>
      ) : (
        <>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Note to the author (required to ask for changes or suspend)" className={`${textareaClass} mt-4 text-gray-900`} />
          {error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            {status !== "approved" && status !== "suspended" && (
              <button type="button" onClick={() => run("approve")} disabled={Boolean(busy)} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-emerald-500 px-5 font-bold text-white hover:bg-emerald-600 disabled:opacity-50">
                {spin("approve") ?? <Check className="size-4" />} Approve author
              </button>
            )}
            {(status === "pending" || status === "approved") && (
              <button type="button" onClick={() => run("reject")} disabled={Boolean(busy)} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-white px-5 font-bold text-amber-700 ring-1 ring-amber-200 hover:bg-amber-50 disabled:opacity-50">
                {spin("reject") ?? <X className="size-4" />} Ask for changes
              </button>
            )}
            {status === "approved" && (
              <button type="button" onClick={() => run("suspend")} disabled={Boolean(busy)} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-white px-5 font-bold text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50">
                {spin("suspend") ?? <Ban className="size-4" />} Suspend
              </button>
            )}
            {status === "suspended" && (
              <button type="button" onClick={() => run("reinstate")} disabled={Boolean(busy)} className="inline-flex h-11 items-center gap-2 rounded-2xl bg-emerald-500 px-5 font-bold text-white disabled:opacity-50">
                {spin("reinstate") ?? <RotateCcw className="size-4" />} Reinstate
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

/** Per-author commission rate and payout controls. */
export function AuthorMoney({ authorId, commissionPercent, defaultPercent, payoutsPaused }: { authorId: string; commissionPercent: number | null; defaultPercent: number; payoutsPaused: boolean }) {
  const router = useRouter();
  const [percent, setPercent] = useState(commissionPercent === null ? "" : String(commissionPercent));
  const [paused, setPaused] = useState(payoutsPaused);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const save = async () => {
    setBusy("save");
    const err = await act(authorId, { action: "money", commissionPercent: percent === "" ? null : Number(percent), payoutsPaused: paused });
    setBusy(null);
    setMessage(err ?? "Saved. New rates apply to future sales only.");
    router.refresh();
  };
  const payNow = async () => {
    if (!confirm("Send this author everything available now?")) return;
    setBusy("pay");
    const err = await act(authorId, { action: "pay" });
    setBusy(null);
    setMessage(err ?? "Payout started.");
    router.refresh();
  };

  return (
    <Card>
      <p className="font-display text-xl font-semibold text-heading-deep">Money</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="commission" hint={`(empty = default ${defaultPercent}%)`}>Maekandex commission %</Label>
          <input id="commission" type="number" min={0} max={100} step={0.5} value={percent} onChange={(e) => setPercent(e.target.value)} placeholder={String(defaultPercent)} className={inputClass} />
        </div>
        <label className="flex items-center gap-3 self-end pb-3 text-sm font-semibold text-heading-deep">
          <input type="checkbox" checked={paused} onChange={(e) => setPaused(e.target.checked)} className="size-5 accent-[#5b2a4a]" /> Hold this author&apos;s payouts
        </label>
      </div>
      {message && <p className="mt-4 rounded-xl bg-glass-soft p-3 text-sm text-heading-deep">{message}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={save} disabled={Boolean(busy)} className={primaryButton}>{busy === "save" && <Loader2 className="size-4 animate-spin" />} Save</button>
        <button type="button" onClick={payNow} disabled={Boolean(busy)} className={secondaryButton}>{busy === "pay" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Pay available now</button>
      </div>
    </Card>
  );
}
