"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Loader2 } from "lucide-react";

export function WithdrawButton({ disabled, amount }: { disabled: boolean; amount: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const withdraw = async () => {
    if (!confirm(`Send ${amount} to your bank account now?`)) return;
    setBusy(true);
    setMessage("");
    const res = await fetch("/api/author/payouts", { method: "POST" }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    setMessage(res?.ok ? (data?.status === "paid" ? "Sent! It should arrive in minutes." : "On its way — we'll confirm by email.") : (data?.error ?? "Couldn't start the payout."));
    router.refresh();
  };
  return (
    <>
      <button type="button" onClick={withdraw} disabled={disabled || busy} className="inline-flex h-12 items-center gap-2 rounded-2xl bg-academy-discount px-6 font-black text-academy-discount-fg transition hover:bg-white disabled:opacity-40">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowUpRight className="size-4" />} Withdraw now
      </button>
      {message && <p className="mt-3 text-sm font-semibold text-white">{message}</p>}
    </>
  );
}
