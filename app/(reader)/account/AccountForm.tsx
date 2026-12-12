"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, LogOut } from "lucide-react";
import { Card, Label, inputClass, primaryButton, secondaryButton } from "@/component/ui";

export function AccountForm({ name: initialName, phone: initialPhone, email }: { name: string; phone: string; email: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [state, setState] = useState<"idle" | "busy" | "saved">("idle");
  const [error, setError] = useState("");

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setState("busy");
    setError("");
    const res = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, phone }) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) {
      setError(data?.error ?? "Couldn't save.");
      return setState("idle");
    }
    setState("saved");
    router.refresh();
    setTimeout(() => setState("idle"), 2000);
  };

  const signOutEverywhere = async () => {
    await fetch("/api/account", { method: "DELETE" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={save} className="space-y-5">
          <div>
            <Label htmlFor="acc-email">Email</Label>
            <input id="acc-email" value={email} disabled className={inputClass} />
            <p className="mt-1.5 text-xs text-gray-500">You sign in with this email. Purchases made with it appear in your library.</p>
          </div>
          <div>
            <Label htmlFor="acc-name">Name</Label>
            <input id="acc-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} autoComplete="name" className={inputClass} />
          </div>
          <div>
            <Label htmlFor="acc-phone" hint="(optional)">Phone</Label>
            <input id="acc-phone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" className={inputClass} />
          </div>
          {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={state === "busy"} className={primaryButton}>
            {state === "saved" ? <><Check className="size-4" /> Saved</> : state === "busy" ? "Saving…" : "Save changes"}
          </button>
        </form>
      </Card>
      <Card>
        <p className="font-bold text-heading-deep">Signed in somewhere you shouldn&apos;t be?</p>
        <p className="mt-1 text-sm text-gray-500">Sign out on every phone and computer at once.</p>
        <button type="button" onClick={signOutEverywhere} className={`${secondaryButton} mt-4`}>
          <LogOut className="size-4" /> Sign out everywhere
        </button>
      </Card>
    </div>
  );
}
