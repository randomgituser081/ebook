"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

function useAction(url: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = async (body: Record<string, unknown>) => {
    setBusy(true);
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) alert(data?.error ?? "Something went wrong.");
    router.refresh();
  };
  return { busy, run };
}

export function ReviewVisibility({ bookId, userId, hidden }: { bookId: string; userId: string; hidden: boolean }) {
  const { busy, run } = useAction("/api/admin/reviews");
  return (
    <button type="button" disabled={busy} onClick={() => run({ bookId, userId, hidden: !hidden })} className="text-sm font-semibold text-brand hover:underline">
      {hidden ? "Show" : "Hide"}
    </button>
  );
}

export function AdminToggle({ userId, isAdmin }: { userId: string; isAdmin: boolean }) {
  const { busy, run } = useAction("/api/admin/users");
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => confirm(isAdmin ? "Remove admin access?" : "Give this person full admin access?") && run({ userId, isAdmin: !isAdmin })}
      className={`text-sm font-semibold hover:underline ${isAdmin ? "text-red-600" : "text-brand"}`}
    >
      {isAdmin ? "Remove admin" : "Make admin"}
    </button>
  );
}
