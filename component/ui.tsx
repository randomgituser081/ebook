// Shared building blocks for dashboards and forms (server-safe: no hooks).
import type { ComponentType, ReactNode } from "react";

export const inputClass =
  "h-12 w-full rounded-xl border border-glass bg-white px-4 text-base text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-glass-soft disabled:text-gray-500";
export const textareaClass =
  "w-full rounded-xl border border-glass bg-white px-4 py-3 text-base text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20";
export const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-heading-deep px-6 font-bold text-white shadow-lg shadow-heading-deep/20 transition hover:-translate-y-0.5 hover:bg-[#8e427d] active:translate-y-0 disabled:pointer-events-none disabled:opacity-60";
export const secondaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-glass bg-white px-6 font-semibold text-heading-deep transition hover:bg-glass-soft disabled:opacity-60";
export const dangerButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white px-6 font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-60";

export function Label({ htmlFor, children, hint }: { htmlFor: string; children: ReactNode; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-heading-deep">
      {children} {hint && <span className="font-normal text-gray-400">{hint}</span>}
    </label>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[1.75rem] border border-black/[0.04] bg-white p-6 shadow-[0_24px_50px_-34px_rgba(91,42,74,0.35)] sm:p-7 ${className}`}>
      {children}
    </div>
  );
}

/** Concentric quarter-arcs tucked into a corner — the store's ornament, used on cards. */
export function CornerArcs({ color = "currentColor", className = "" }: { color?: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={`pointer-events-none absolute -right-10 -top-10 size-36 ${className}`}>
      {[46, 36, 26, 16].map((r) => (
        <circle key={r} cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="0.7" />
      ))}
    </svg>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "plain",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  tone?: "plain" | "dark" | "gold";
}) {
  const tones = {
    plain: "bg-white text-heading-deep border border-black/[0.04] shadow-[0_24px_50px_-34px_rgba(91,42,74,0.35)]",
    dark: "grain bg-gradient-to-br from-[#2a1222] via-[#3b1d30] to-[#5b2a4a] text-white shadow-[0_30px_60px_-30px_rgba(59,29,48,0.8)]",
    gold: "bg-gradient-to-br from-[#f2c06d] to-academy-discount text-academy-discount-fg shadow-[0_30px_60px_-30px_rgba(232,163,61,0.7)]",
  };
  const arc = { plain: "rgba(161,79,91,0.14)", dark: "rgba(232,163,61,0.35)", gold: "rgba(59,29,48,0.18)" }[tone];
  return (
    <div className={`relative isolate overflow-hidden rounded-[1.75rem] p-5 sm:p-6 ${tone === "plain" ? "" : "rounded-tr-[3.5rem]"} ${tones[tone]}`}>
      <CornerArcs color={arc} />
      {tone === "dark" && <div aria-hidden className="blob-morph absolute -bottom-16 -left-10 -z-10 size-40 bg-brand-magenta/40 blur-2xl" />}
      <div className="flex items-center justify-between gap-3">
        <p className={`text-[11px] font-bold uppercase tracking-[0.18em] ${tone === "plain" ? "text-gray-400" : "opacity-70"}`}>{label}</p>
        {Icon && (
          <span className={`blob-morph flex size-10 items-center justify-center ${tone === "plain" ? "bg-glass-soft text-brand" : "bg-white/15"}`}>
            <Icon className="size-4.5" />
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-[2.1rem] font-semibold leading-none tracking-tight sm:text-[2.4rem]">{value}</p>
      {hint && <p className={`mt-2 text-xs leading-relaxed ${tone === "plain" ? "text-gray-500" : "opacity-75"}`}>{hint}</p>}
    </div>
  );
}

const PILL_TONES = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/15",
  gray: "bg-gray-100 text-gray-600 ring-gray-500/10",
  plum: "bg-glass-soft text-heading-deep ring-heading-deep/10",
};

export type PillTone = keyof typeof PILL_TONES;

export function Pill({ tone = "gray", children }: { tone?: PillTone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${PILL_TONES[tone]}`}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  );
}

export const STATUS_TONE: Record<string, PillTone> = {
  approved: "green",
  paid: "green",
  pending: "amber",
  processing: "amber",
  draft: "gray",
  rejected: "red",
  failed: "red",
  suspended: "red",
};

export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-dashed border-heading-deep/15 bg-white px-6 py-14 text-center">
      <CornerArcs color="rgba(161,79,91,0.12)" />
      <span className="blob-morph mx-auto flex size-16 items-center justify-center bg-glass-soft text-brand">
        <Icon className="size-7" />
      </span>
      <p className="mt-5 font-display text-2xl font-semibold text-heading-deep">{title}</p>
      {text && <p className="mx-auto mt-1.5 max-w-md text-sm text-gray-500">{text}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function PageTitle({ title, text, action }: { title: string; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-4xl font-semibold leading-[1.02] tracking-tight text-heading-deep sm:text-5xl">{title}</h1>
        {text && <p className="mt-1.5 max-w-2xl text-gray-500">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export function Table({ head, children, minWidth = 640 }: { head: string[]; children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto rounded-[1.75rem] border border-black/[0.04] bg-white shadow-[0_24px_50px_-34px_rgba(91,42,74,0.35)]">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <thead className="border-b border-dashed border-heading-deep/10 text-[11px] uppercase tracking-[0.16em] text-gray-400">
          <tr>
            {head.map((h, i) => (
              <th key={`${h}-${i}`} className="px-5 py-3.5 font-bold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-black/5 [&>tr:last-child]:border-0 [&>tr:hover]:bg-glass-soft/40 [&_td]:px-5 [&_td]:py-4">
          {children}
        </tbody>
      </table>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "success"; children: ReactNode }) {
  const tones = {
    info: "border-heading-deep/10 bg-glass-soft text-heading-deep",
    warn: "border-amber-200 bg-amber-50 text-amber-900",
    error: "border-red-200 bg-red-50 text-red-700",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  };
  return <div className={`rounded-[1.25rem] border p-4 text-sm leading-relaxed ${tones[tone]}`}>{children}</div>;
}

export const dateTime = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Africa/Lagos",
});

export const dateOnly = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
