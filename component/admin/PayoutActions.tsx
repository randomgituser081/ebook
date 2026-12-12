"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Send } from "lucide-react";
import { primaryButton, secondaryButton } from "@/component/ui";

async function post(body: Record<string, unknown>) {
  const res = await fetch("/api/admin/payouts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  return { ok: Boolean(res?.ok), data };
}

export function PayoutActions({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const run = async (action: string) => {
    if (action === "run-all" && !confirm("Pay every author their available balance now?")) return;
    setBusy(action);
    const { ok, data } = await post({ action });
    setBusy(null);
    setMessage(ok ? (action === "run-all" ? `${data?.started ?? 0} payout(s) started.` : "Checked with Nomba.") : (data?.error ?? "Failed."));
    router.refresh();
  };
  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <div className="flex gap-2">
        <button type="button" onClick={() => run("check")} disabled={Boolean(busy)} className={secondaryButton}>
          {busy === "check" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Check statuses
        </button>
        <button type="button" onClick={() => run("run-all")} disabled={Boolean(busy) || !enabled} className={primaryButton}>
          {busy === "run-all" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Pay all now
        </button>
      </div>
      {message && <p className="text-sm font-semibold text-heading-deep">{message}</p>}
    </div>
  );
}

/** For transfers stuck "on its way": settle by hand after checking the Nomba dashboard. */
export function PayoutRowActions({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = async (action: "mark-paid" | "mark-failed") => {
    const note = action === "mark-failed" ? prompt("Why did it fail? (the money returns to the author's balance)") : "";
    if (note === null) return;
    if (action === "mark-paid" && !confirm("Only do this after confirming the transfer in the Nomba dashboard. Mark as paid?")) return;
    setBusy(true);
    await post({ action, id, note });
    setBusy(false);
    router.refresh();
  };
  return (
    <div className="flex justify-end gap-3 text-sm font-semibold">
      <button type="button" disabled={busy} onClick={() => run("mark-paid")} className="text-emerald-700 hover:underline">Mark paid</button>
      <button type="button" disabled={busy} onClick={() => run("mark-failed")} className="text-red-600 hover:underline">Mark failed</button>
    </div>
  );
}
