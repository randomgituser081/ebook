"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Check, FileText, Landmark, Loader2, Lock, ScrollText, Upload, UserRound } from "lucide-react";
import { Label, Notice, inputClass, primaryButton, secondaryButton, textareaClass } from "@/component/ui";

/** What the author's own browser is allowed to see about their profile. */
export type AuthorView = {
  penName: string;
  legalName: string;
  bio: string;
  phone: string;
  email: string;
  status: string;
  reviewNote: string;
  idType: string | null;
  idNumberMasked: string | null;
  idUploadedAt: number | null;
  identityLocked: boolean;
  bankName: string | null;
  accountNumberMasked: string | null;
  accountName: string | null;
  agreementSigned: boolean;
  agreementAt: number | null;
  steps: { profile: boolean; identity: boolean; bank: boolean; agreement: boolean };
};

async function send(url: string, init: RequestInit): Promise<{ ok: boolean; data: Record<string, unknown> | null }> {
  try {
    const res = await fetch(url, init);
    return { ok: res.ok, data: await res.json().catch(() => null) };
  } catch {
    return { ok: false, data: { error: "Network error. Check your connection and try again." } };
  }
}

const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

function ErrorText({ error }: { error: string }) {
  return error ? <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p> : null;
}

export function StepCard({
  n,
  title,
  icon: Icon,
  done,
  open,
  onOpen,
  summary,
  children,
}: {
  n: number;
  title: string;
  icon: typeof UserRound;
  done: boolean;
  open: boolean;
  onOpen?: () => void;
  summary?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`overflow-hidden rounded-3xl border bg-white transition ${open ? "border-brand/30 shadow-[0_24px_60px_-30px_rgba(91,42,74,0.4)]" : "border-black/5"}`}>
      <button type="button" onClick={onOpen} disabled={!onOpen} className="flex w-full items-center gap-4 p-5 text-left sm:p-6">
        <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${done ? "bg-emerald-500 text-white" : open ? "bg-heading-deep text-white" : "bg-glass-soft text-heading-deep"}`}>
          {done ? <Check className="size-5" /> : <Icon className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-gray-400">Step {n}</p>
          <p className="font-display text-xl font-semibold text-heading-deep">{title}</p>
          {!open && summary && <p className="truncate text-sm text-gray-500">{summary}</p>}
        </div>
        {!open && onOpen && <span className="text-sm font-semibold text-brand">{done ? "Edit" : "Start"}</span>}
      </button>
      {open && <div className="border-t border-black/5 p-5 sm:p-6">{children}</div>}
    </section>
  );
}

// ---- Step 1: profile -------------------------------------------------------------------

export function ProfileForm({ view, onSaved, submitLabel = "Save and continue" }: { view: AuthorView | null; onSaved: () => void; submitLabel?: string }) {
  const [penName, setPenName] = useState(view?.penName ?? "");
  const [legalName, setLegalName] = useState(view?.legalName ?? "");
  const [phone, setPhone] = useState(view?.phone ?? "");
  const [bio, setBio] = useState(view?.bio ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { ok, data } = await send("/api/author/profile", json({ penName, legalName, phone, bio }));
    setBusy(false);
    if (!ok) return setError(String(data?.error ?? "Couldn't save."));
    onSaved();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="penName" hint="(shown to readers)">Author name</Label>
          <input id="penName" value={penName} onChange={(e) => setPenName(e.target.value)} required className={inputClass} placeholder="e.g. Chiamaka Obi" />
        </div>
        <div>
          <Label htmlFor="legalName" hint="(exactly as on your ID)">Full legal name</Label>
          <input id="legalName" value={legalName} onChange={(e) => setLegalName(e.target.value)} required disabled={view?.identityLocked} className={inputClass} placeholder="First Middle Last" />
          {view?.identityLocked && <p className="mt-1.5 text-xs text-gray-500">Locked after verification. Contact us to change it.</p>}
        </div>
      </div>
      <div>
        <Label htmlFor="phone">Phone number</Label>
        <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" required className={inputClass} placeholder="0803 000 0000" />
      </div>
      <div>
        <Label htmlFor="bio" hint="(optional — appears on your author page)">About you</Label>
        <textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={4} maxLength={1500} className={textareaClass} placeholder="A few lines about who you are and what you write." />
      </div>
      <ErrorText error={error} />
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy && <Loader2 className="size-4 animate-spin" />} {submitLabel}
      </button>
    </form>
  );
}

// ---- Step 2: identity --------------------------------------------------------------------

const ID_TYPES = [
  { value: "nin", label: "NIN slip", hint: "11 digits", back: false },
  { value: "national_id", label: "National ID card", hint: "Card number", back: true },
  { value: "passport", label: "International passport", hint: "e.g. A12345678", back: false },
];

function FilePick({ id, label, file, onFile }: { id: string; label: string; file: File | null; onFile: (f: File | null) => void }) {
  const preview = useMemo(() => (file && file.type.startsWith("image/") ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);
  return (
    <label htmlFor={id} className="group flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-glass bg-[color:var(--surface)] p-5 text-center transition hover:border-brand/40 hover:bg-glass-soft">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="h-32 w-auto rounded-lg object-contain" />
      ) : file ? (
        <FileText className="size-8 text-brand" />
      ) : (
        <Upload className="size-7 text-gray-400 transition group-hover:text-brand" />
      )}
      <span className="text-sm font-semibold text-heading-deep">{file ? file.name : label}</span>
      <span className="text-xs text-gray-500">{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB · tap to change` : "JPG, PNG, WEBP or PDF · up to 8 MB"}</span>
      <input id={id} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
    </label>
  );
}

export function IdentityForm({ view, onSaved }: { view: AuthorView | null; onSaved: () => void }) {
  const [idType, setIdType] = useState(view?.idType ?? "nin");
  const [idNumber, setIdNumber] = useState("");
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const type = ID_TYPES.find((t) => t.value === idType)!;

  if (view?.identityLocked) {
    return (
      <Notice tone="success">
        <span className="flex items-center gap-2 font-semibold"><BadgeCheck className="size-4" /> Identity verified</span>
        <span className="mt-1 block">{ID_TYPES.find((t) => t.value === view.idType)?.label} · {view.idNumberMasked}. Contact Maekandex if this needs to change.</span>
      </Notice>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!front) return setError("Upload a clear photo or scan of your ID.");
    setBusy(true);
    setError("");
    const form = new FormData();
    form.set("idType", idType);
    form.set("idNumber", idNumber);
    form.set("front", front);
    if (back) form.set("back", back);
    const { ok, data } = await send("/api/author/identity", { method: "POST", body: form });
    setBusy(false);
    if (!ok) return setError(String(data?.error ?? "Couldn't upload."));
    onSaved();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {view?.steps.identity && (
        <Notice>Already uploaded: {ID_TYPES.find((t) => t.value === view.idType)?.label} · {view.idNumberMasked}. Upload again only if you need to replace it.</Notice>
      )}
      <div className="grid gap-2 sm:grid-cols-3">
        {ID_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setIdType(t.value)}
            className={`rounded-2xl border p-4 text-left transition ${idType === t.value ? "border-brand bg-glass-soft ring-2 ring-brand/20" : "border-glass bg-white hover:bg-glass-soft/50"}`}
          >
            <p className="font-bold text-heading-deep">{t.label}</p>
            <p className="text-xs text-gray-500">{t.hint}</p>
          </button>
        ))}
      </div>
      <div>
        <Label htmlFor="idNumber">{type.label} number</Label>
        <input id="idNumber" value={idNumber} onChange={(e) => setIdNumber(e.target.value.toUpperCase())} required className={`${inputClass} font-mono tracking-wider`} placeholder={type.hint} />
      </div>
      <div className={`grid gap-4 ${type.back ? "sm:grid-cols-2" : ""}`}>
        <FilePick id="id-front" label={type.back ? "Front of the card" : "Photo or scan of the document"} file={front} onFile={setFront} />
        {type.back && <FilePick id="id-back" label="Back of the card (optional)" file={back} onFile={setBack} />}
      </div>
      <p className="flex items-start gap-2 text-xs text-gray-500">
        <Lock className="mt-0.5 size-3.5 shrink-0" /> Only Maekandex admins can see your ID. It&apos;s used once, to confirm the person being paid is the person who signed the agreement.
      </p>
      <ErrorText error={error} />
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy && <Loader2 className="size-4 animate-spin" />} Upload and continue
      </button>
    </form>
  );
}

// ---- Step 3: bank ------------------------------------------------------------------------

export function BankForm({ view, onSaved, submitLabel = "Save and continue" }: { view: AuthorView | null; onSaved: () => void; submitLabel?: string }) {
  const [banks, setBanks] = useState<Array<{ code: string; name: string }>>([]);
  const [live, setLive] = useState(true);
  const [bankCode, setBankCode] = useState("");
  const [query, setQuery] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [resolved, setResolved] = useState<string | null>(null);
  const [manualName, setManualName] = useState("");
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void fetch("/api/banks").then(async (r) => {
      const d = await r.json().catch(() => null);
      setBanks(d?.banks ?? []);
      setLive(Boolean(d?.live));
    });
  }, []);

  // Look the name up as soon as the number is complete.
  useEffect(() => {
    setResolved(null);
    setError("");
    if (!bankCode || accountNumber.length !== 10 || !live) return;
    let cancelled = false;
    setChecking(true);
    void send("/api/banks/resolve", json({ bankCode, accountNumber })).then(({ ok, data }) => {
      if (cancelled) return;
      setChecking(false);
      if (ok) setResolved((data?.accountName as string) ?? null);
      else setError(String(data?.error ?? "We couldn't find that account."));
    });
    return () => {
      cancelled = true;
    };
  }, [bankCode, accountNumber, live]);

  const filtered = banks.filter((b) => b.name.toLowerCase().includes(query.toLowerCase())).slice(0, 60);
  const bankName = banks.find((b) => b.code === bankCode)?.name ?? "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { ok, data } = await send("/api/author/bank", json({ bankCode, bankName, accountNumber, accountName: manualName }));
    setBusy(false);
    if (!ok) return setError(String(data?.error ?? "Couldn't save."));
    onSaved();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {view?.steps.bank && (
        <Notice>
          Payouts go to <b>{view.accountName}</b> · {view.bankName} · {view.accountNumberMasked}. Change it below — for your safety, payouts pause for 24 hours after a change.
        </Notice>
      )}
      <div>
        <Label htmlFor="bank-search">Bank</Label>
        <input id="bank-search" value={bankCode ? bankName : query} onChange={(e) => { setQuery(e.target.value); setBankCode(""); }} placeholder="Search your bank…" className={inputClass} autoComplete="off" />
        {!bankCode && query && (
          <ul className="mt-2 max-h-56 overflow-y-auto rounded-2xl border border-glass bg-white p-1 shadow-lg">
            {filtered.length === 0 && <li className="px-3 py-2 text-sm text-gray-500">No bank matches “{query}”.</li>}
            {filtered.map((b) => (
              <li key={b.code}>
                <button type="button" onClick={() => { setBankCode(b.code); setQuery(""); }} className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-glass-soft">
                  {b.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <Label htmlFor="acct">Account number</Label>
        <input id="acct" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10))} inputMode="numeric" required className={`${inputClass} font-mono tracking-[0.2em]`} placeholder="0123456789" />
      </div>
      {checking && <p className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="size-4 animate-spin" /> Checking with the bank…</p>}
      {resolved && (
        <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800">
          <BadgeCheck className="size-5 shrink-0" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">Account name</p>
            <p className="font-black">{resolved}</p>
          </div>
        </div>
      )}
      {!live && bankCode && accountNumber.length === 10 && (
        <div>
          <Label htmlFor="manual-name" hint="(development: Nomba isn't connected, so type it)">Account name</Label>
          <input id="manual-name" value={manualName} onChange={(e) => setManualName(e.target.value)} className={inputClass} />
        </div>
      )}
      <p className="text-xs text-gray-500">The account must be in your own name — the same name as your ID.</p>
      <ErrorText error={error} />
      <button type="submit" disabled={busy || !bankCode || accountNumber.length !== 10 || (live && !resolved)} className={primaryButton}>
        {busy && <Loader2 className="size-4 animate-spin" />} {submitLabel}
      </button>
    </form>
  );
}

// ---- Step 4: agreement -------------------------------------------------------------------

export function AgreementForm({
  view,
  sections,
  title,
  onSaved,
}: {
  view: AuthorView | null;
  sections: Array<{ heading: string; body: string[] }>;
  title: string;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [accept, setAccept] = useState(false);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { ok, data } = await send("/api/author/agreement", json({ name, accept }));
    setBusy(false);
    if (!ok) return setError(String(data?.error ?? "Couldn't sign."));
    onSaved();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) setScrolledToEnd(true);
        }}
        className="max-h-80 overflow-y-auto rounded-2xl border border-glass bg-[color:var(--surface)] p-5 text-sm leading-relaxed text-gray-700"
      >
        <p className="font-display text-lg font-semibold text-heading-deep">{title}</p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-amber-700">Draft — subject to legal review</p>
        {sections.map((s) => (
          <div key={s.heading} className="mt-4">
            <p className="font-bold text-heading-deep">{s.heading}</p>
            {s.body.map((p, i) => (
              <p key={i} className="mt-1.5">{p}</p>
            ))}
          </div>
        ))}
      </div>
      {!scrolledToEnd && <p className="text-xs text-gray-500">Scroll to the end of the agreement to sign it.</p>}
      {view?.agreementSigned ? (
        <Notice tone="success">You signed this agreement{view.agreementAt ? ` on ${new Date(view.agreementAt).toLocaleDateString("en-NG", { dateStyle: "long" })}` : ""}.</Notice>
      ) : (
        <>
          <label className="flex items-start gap-3 text-sm text-gray-700">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} disabled={!scrolledToEnd} className="mt-0.5 size-5 accent-[#5b2a4a]" />
            <span>
              I have read and agree to the Author Publishing Agreement, and I accept full responsibility for any copyright claim about the books I upload.
            </span>
          </label>
          <div>
            <Label htmlFor="sign-name" hint={view?.legalName ? `(type: ${view.legalName})` : undefined}>Sign by typing your full legal name</Label>
            <input id="sign-name" value={name} onChange={(e) => setName(e.target.value)} required disabled={!scrolledToEnd} className={`${inputClass} font-serif text-lg italic`} />
          </div>
          <ErrorText error={error} />
          <button type="submit" disabled={busy || !accept || !scrolledToEnd} className={primaryButton}>
            {busy && <Loader2 className="size-4 animate-spin" />} <ScrollText className="size-4" /> Sign agreement
          </button>
        </>
      )}
    </form>
  );
}

// ---- The whole flow --------------------------------------------------------------------

type StepKey = "profile" | "identity" | "bank" | "agreement";

export function Onboarding({
  view,
  sections,
  agreementTitle,
}: {
  view: AuthorView | null;
  sections: Array<{ heading: string; body: string[] }>;
  agreementTitle: string;
}) {
  const router = useRouter();
  const steps = view?.steps ?? { profile: false, identity: false, bank: false, agreement: false };
  const order: StepKey[] = ["profile", "identity", "bank", "agreement"];
  const firstOpen = order.find((k) => !steps[k]) ?? null;
  const [open, setOpen] = useState<StepKey | null>(firstOpen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const allDone = order.every((k) => steps[k]);
  const canEdit = !view || ["draft", "rejected"].includes(view.status);

  useEffect(() => setOpen(firstOpen), [firstOpen]);

  const saved = () => router.refresh();

  const submit = async () => {
    setBusy(true);
    setError("");
    const { ok, data } = await send("/api/author/submit", { method: "POST" });
    setBusy(false);
    if (!ok) return setError(String(data?.error ?? "Couldn't submit."));
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <StepCard n={1} title="Your author profile" icon={UserRound} done={steps.profile} open={open === "profile"} onOpen={canEdit ? () => setOpen("profile") : undefined} summary={view?.penName}>
        <ProfileForm view={view} onSaved={saved} />
      </StepCard>
      <StepCard n={2} title="Verify your identity" icon={BadgeCheck} done={steps.identity} open={open === "identity"} onOpen={canEdit && steps.profile ? () => setOpen("identity") : undefined} summary={view?.idNumberMasked ?? "Passport, NIN or national ID"}>
        <IdentityForm view={view} onSaved={saved} />
      </StepCard>
      <StepCard n={3} title="Where we pay you" icon={Landmark} done={steps.bank} open={open === "bank"} onOpen={canEdit && steps.profile ? () => setOpen("bank") : undefined} summary={view?.accountName ? `${view.accountName} · ${view.bankName}` : "Your Nigerian bank account"}>
        <BankForm view={view} onSaved={saved} />
      </StepCard>
      <StepCard n={4} title="Sign the author agreement" icon={ScrollText} done={steps.agreement} open={open === "agreement"} onOpen={canEdit && steps.profile ? () => setOpen("agreement") : undefined} summary="Publishing terms and copyright indemnity">
        <AgreementForm view={view} sections={sections} title={agreementTitle} onSaved={saved} />
      </StepCard>

      {canEdit && (
        <div className={`rounded-3xl p-6 sm:p-7 ${allDone ? "grain relative overflow-hidden bg-[#2a1222] text-white" : "border border-dashed border-heading-deep/15 bg-white"}`}>
          <p className={`text-lg font-black ${allDone ? "" : "text-heading-deep"}`}>{allDone ? "All set — send it for review" : "Finish the steps above"}</p>
          <p className={`mt-1 text-sm ${allDone ? "text-white/70" : "text-gray-500"}`}>
            A Maekandex admin checks your ID by hand, usually within one working day. We&apos;ll email you as soon as you&apos;re approved.
          </p>
          <ErrorText error={error} />
          <button type="button" onClick={submit} disabled={!allDone || busy} className={`mt-5 ${allDone ? "inline-flex h-12 items-center gap-2 rounded-2xl bg-academy-discount px-6 font-black text-academy-discount-fg disabled:opacity-60" : secondaryButton}`}>
            {busy && <Loader2 className="size-4 animate-spin" />} Submit for verification
          </button>
        </div>
      )}
    </div>
  );
}
