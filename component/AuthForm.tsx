"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { inputClass, primaryButton } from "@/component/ui";

type Step = "email" | "code" | "name";

/**
 * Passwordless sign-in: email → 6-digit code → (new people only) their name.
 * Calls onDone once signed in.
 */
export function AuthForm({ onDone, cta = "Continue" }: { onDone: () => void; cta?: string }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const boxes = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const post = async (url: string, body: unknown, method = "POST") => {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
    return data;
  };

  const sendCode = async (event?: FormEvent) => {
    event?.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await post("/api/auth/code", { email });
      setDevCode(data?.devCode ?? "");
      setDigits(Array(6).fill(""));
      setStep("code");
      setCooldown(45);
      setTimeout(() => boxes.current[0]?.focus(), 50);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code: string) => {
    setError("");
    setBusy(true);
    try {
      const data = await post("/api/auth/verify", { email, code });
      if (data?.needsName) {
        setStep("name");
        setBusy(false);
      } else {
        onDone();
      }
    } catch (e) {
      setError((e as Error).message);
      setDigits(Array(6).fill(""));
      boxes.current[0]?.focus();
      setBusy(false);
    }
  };

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await post("/api/account", { name }, "PATCH");
      onDone();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const setDigit = (i: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) return fillFrom(i, clean);
    const next = [...digits];
    next[i] = clean;
    setDigits(next);
    if (clean && i < 5) boxes.current[i + 1]?.focus();
    if (next.every(Boolean)) void verify(next.join(""));
  };

  const fillFrom = (start: number, text: string) => {
    const next = [...digits];
    for (let k = 0; k < text.length && start + k < 6; k++) next[start + k] = text[k];
    setDigits(next);
    boxes.current[Math.min(5, start + text.length)]?.focus();
    if (next.every(Boolean)) void verify(next.join(""));
  };

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) boxes.current[i + 1]?.focus();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (text) {
      e.preventDefault();
      fillFrom(0, text);
    }
  };

  const errorBox = error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>;

  if (step === "name") {
    return (
      <form onSubmit={saveName} className="space-y-4">
        <div>
          <p className="text-lg font-bold text-heading-deep">Welcome! What should we call you?</p>
          <p className="mt-1 text-sm text-gray-500">This is how your name appears on your account and reviews.</p>
        </div>
        <input autoFocus required minLength={2} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Okafor" className={inputClass} />
        {errorBox}
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? "Saving…" : cta} <ArrowRight className="size-4" />
        </button>
      </form>
    );
  }

  if (step === "code") {
    return (
      <div className="space-y-5">
        <div>
          <p className="text-lg font-bold text-heading-deep">Check your email</p>
          <p className="mt-1 text-sm text-gray-500">
            We sent a 6-digit code to <span className="font-semibold text-gray-800">{email}</span>. It may take a minute — check spam too.
          </p>
        </div>
        <div className="flex justify-between gap-2" onPaste={onPaste}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                boxes.current[i] = el;
              }}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => onKey(i, e)}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Digit ${i + 1}`}
              disabled={busy}
              className="h-14 w-full min-w-0 rounded-xl border border-glass bg-white text-center text-2xl font-black text-heading-deep outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:opacity-60"
            />
          ))}
        </div>
        {devCode && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
            Development: email isn&apos;t set up, so here&apos;s your code: <b className="font-mono text-sm">{devCode}</b>
          </p>
        )}
        {busy && <p className="text-center text-sm text-gray-500">Checking…</p>}
        {errorBox}
        <div className="flex items-center justify-between text-sm">
          <button type="button" onClick={() => { setStep("email"); setError(""); }} className="inline-flex items-center gap-1.5 font-semibold text-gray-500 hover:text-heading-deep">
            <ArrowLeft className="size-4" /> Change email
          </button>
          <button type="button" onClick={() => sendCode()} disabled={cooldown > 0 || busy} className="font-semibold text-brand hover:underline disabled:text-gray-400 disabled:no-underline">
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Send a new code"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={sendCode} className="space-y-4">
      <div>
        <label htmlFor="auth-email" className="mb-1.5 block text-sm font-semibold text-heading-deep">
          Email address
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-gray-400" />
          <input
            id="auth-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className={`${inputClass} pl-11`}
          />
        </div>
      </div>
      {errorBox}
      <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
        {busy ? "Sending code…" : cta} <ArrowRight className="size-4" />
      </button>
      <p className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
        <ShieldCheck className="size-3.5 text-emerald-500" /> No password needed — we email you a one-time code.
      </p>
    </form>
  );
}
