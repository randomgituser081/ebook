import { formatNaira } from "@/lib/format";

type Day = { day: string; value: number; copies: number };

const dayLabel = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });

/** Daily bars for the last N days, with a hover label on each bar. Pure SVG + CSS (server-safe). */
export function SalesChart({ data, label }: { data: Day[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  const copies = data.reduce((s, d) => s + d.copies, 0);
  const W = 720;
  const H = 180;
  const gap = 4;
  const barW = (W - gap * (data.length - 1)) / data.length;

  return (
    <div className="rounded-3xl border border-black/5 bg-white p-6 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-500">{label}</p>
          <p className="mt-1 text-3xl font-black text-heading-deep">{formatNaira(total)}</p>
        </div>
        <p className="text-sm text-gray-500">
          {copies} cop{copies === 1 ? "y" : "ies"} · last {data.length} days
        </p>
      </div>
      <div className="relative mt-6">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full" preserveAspectRatio="none" role="img" aria-label={`${label} per day`}>
          <defs>
            <linearGradient id="bar" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#a24e90" />
              <stop offset="1" stopColor="#5b2a4a" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#eadde5" strokeDasharray="4 6" />
          ))}
          {data.map((d, i) => {
            const h = d.value ? Math.max(4, (d.value / max) * (H - 8)) : 2;
            return (
              <g key={d.day} className="group">
                <rect x={i * (barW + gap)} y={0} width={barW} height={H} fill="transparent" />
                <rect
                  x={i * (barW + gap)}
                  y={H - h}
                  width={barW}
                  height={h}
                  rx={Math.min(4, barW / 2)}
                  fill={d.value ? "url(#bar)" : "#efe5eb"}
                  className="transition-opacity group-hover:opacity-80"
                >
                  <title>{`${dayLabel.format(new Date(`${d.day}T00:00:00Z`))}: ${formatNaira(d.value)} · ${d.copies} sold`}</title>
                </rect>
              </g>
            );
          })}
        </svg>
        <div className="mt-2 flex justify-between text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          <span>{data[0] && dayLabel.format(new Date(`${data[0].day}T00:00:00Z`))}</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  );
}
