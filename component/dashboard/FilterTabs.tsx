import Link from "next/link";

/** Status filter tabs that live in the URL (?status=…), so filtered views can be bookmarked. */
export function FilterTabs({ base, current, tabs, param = "status" }: { base: string; current: string; tabs: Array<{ value: string; label: string; count?: number }>; param?: string }) {
  return (
    <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
      {tabs.map((t) => {
        const active = t.value === current;
        return (
          <Link
            key={t.value}
            href={t.value ? `${base}?${param}=${t.value}` : base}
            className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${active ? "bg-heading-deep text-white" : "bg-white text-gray-600 ring-1 ring-black/5 hover:text-heading-deep"}`}
          >
            {t.label}
            {t.count !== undefined && <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-glass-soft"}`}>{t.count}</span>}
          </Link>
        );
      })}
    </div>
  );
}
