"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

/** On sale / off sale switch for an approved book. */
export function AuthorBookToggle({ id, published }: { id: string; published: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(published);
  const [busy, setBusy] = useState(false);
  const toggle = async () => {
    setBusy(true);
    const res = await fetch(`/api/author/books/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ published: !on }) }).catch(() => null);
    if (res?.ok) setOn(!on);
    setBusy(false);
    router.refresh();
  };
  return (
    <button type="button" role="switch" aria-checked={on} onClick={toggle} disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-glass px-3 py-2 text-sm font-semibold text-heading-deep hover:bg-glass-soft disabled:opacity-60">
      <span className={`relative h-5 w-9 rounded-full transition ${on ? "bg-emerald-500" : "bg-gray-300"}`}>
        <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {on ? "On sale" : "Off sale"}
    </button>
  );
}

/** Delete a book nobody has bought yet. */
export function AuthorDeleteBook({ id }: { id: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const remove = async () => {
    const res = await fetch(`/api/author/books/${id}`, { method: "DELETE" }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) return setError(data?.error ?? "Couldn't delete.");
    router.push("/author/books");
    router.refresh();
  };
  return (
    <div>
      {confirm ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-gray-600">Delete this book for good?</span>
          <button type="button" onClick={remove} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white">Yes, delete</button>
          <button type="button" onClick={() => setConfirm(false)} className="text-sm font-semibold text-gray-500">Cancel</button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:underline">
          <Trash2 className="size-4" /> Delete book
        </button>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
