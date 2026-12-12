import { CornerArcs } from "@/component/ui";
import { formatNaira } from "@/lib/format";

type Day = { day: string; value: number; copies: number };

const dayLabel = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Daily sales for the last N days: slim capsule bars, a gold dot on each day that sold, and a hover
 * label on each day. Pure SVG + CSS (server-safe).
 */
export function SalesChart({ data, label }: { data: Day[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  const copies = data.reduce((s, d) => s + d.copies, 0);
  const W = 720;
  const H = 180;
  const step = W / Math.max(1, data.length);
  const barW = Math.max(3, Math.min(14, step * 0.42));
  const top = 14;
  const y = (v: number) => H - (v / max) * (H - top);
  const cx = (i: number) => i * step + step / 2;

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-black/[0.04] bg-white p-6 shadow-[0_24px_50px_-34px_rgba(91,42,74,0.35)] sm:p-7">
      <CornerArcs color="rgba(161,79,91,0.12)" />
      <div className="relative flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-400">{label}</p>
          <p className="mt-2 font-display text-4xl font-semibold tracking-tight text-heading-deep">{formatNaira(total)}</p>
        </div>
        <p className="rounded-full bg-glass-soft px-3 py-1 text-xs font-semibold text-heading-deep">
          {copies} cop{copies === 1 ? "y" : "ies"} · last {data.length} days
        </p>
      </div>
      <div className="relative mt-6">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-48 w-full overflow-visible" preserveAspectRatio="none" role="img" aria-label={`${label} per day`}>
          <defs>
            <linearGradient id="sc-bar" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#a24e90" />
              <stop offset="1" stopColor="#5b2a4a" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="#eadde5" strokeDasharray="2 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          ))}
          {data.map((d, i) => {
            const h = d.value ? Math.max(barW, H - y(d.value)) : barW;
            return (
              <g key={d.day} className="group">
                <rect x={i * step} y={0} width={step} height={H} fill="transparent" />
                <rect
                  x={cx(i) - barW / 2}
                  y={H - h}
                  width={barW}
                  height={h}
                  rx={barW / 2}
                  fill={d.value ? "url(#sc-bar)" : "#f1e8ee"}
                  className="transition-opacity group-hover:opacity-75"
                >
                  <title>{`${dayLabel.format(new Date(`${d.day}T00:00:00Z`))}: ${formatNaira(d.value)} · ${d.copies} sold`}</title>
                </rect>
                {d.value > 0 && <circle cx={cx(i)} cy={H - h - 7} r={Math.min(3, barW / 3)} fill="#e8a33d" />}
              </g>
            );
          })}
        </svg>
        <div className="mt-3 flex justify-between text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          <span>{data[0] && dayLabel.format(new Date(`${data[0].day}T00:00:00Z`))}</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  );
}
