import type { CSSProperties, ReactNode } from "react";

/**
 * Small decorative pieces that break the "everything is a box" look: wavy section edges,
 * a rotating circular sticker, a hand-drawn underline and a sparkle. All pure SVG/CSS.
 */

/** Wavy edge between sections. `fill` is the colour of the section the wave belongs to. */
export function Wave({ fill, className = "", flip = false }: { fill: string; className?: string; flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={`block h-[48px] w-full sm:h-[80px] ${flip ? "rotate-180" : ""} ${className}`}
    >
      <path
        fill={fill}
        d="M0 64c120-34 240-51 360-38s240 66 360 70 240-46 360-60 240 6 360 30v54H0z"
      />
    </svg>
  );
}

/** Circular sticker with text running round its edge; it turns slowly, forever. */
export function RotatingBadge({
  text,
  children,
  className = "",
  ring = "#e8a33d",
  textColor = "#ffffff",
  bg = "#5b2a4a",
}: {
  text: string;
  children?: ReactNode;
  className?: string;
  ring?: string;
  textColor?: string;
  bg?: string;
}) {
  const id = `badge-${text.replace(/[^a-z]/gi, "").slice(0, 12)}`;
  return (
    <div className={`grid place-items-center rounded-full shadow-[0_18px_40px_-14px_rgba(0,0,0,0.55)] ${className}`} style={{ background: bg }}>
      <svg viewBox="0 0 120 120" className="spin-slow absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <path id={id} d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
        </defs>
        <circle cx="60" cy="60" r="57" fill="none" stroke={ring} strokeWidth="1" strokeDasharray="2 4" />
        <text fill={textColor} fontSize="10.5" fontWeight="800" letterSpacing="3.2">
          <textPath href={`#${id}`}>{text}</textPath>
        </text>
      </svg>
      <span className="relative">{children}</span>
    </div>
  );
}

/** Hand-drawn underline; it draws itself once the headline has risen. */
export function Squiggle({ className = "", color = "#e8a33d" }: { className?: string; color?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 300 24" preserveAspectRatio="none" className={`squiggle ${className}`}>
      <path
        pathLength={1}
        d="M4 16c26-10 52-12 78-6s50 10 76 2 52-12 78-6 40 6 58 2"
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Four-point sparkle. */
export function Sparkle({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} style={style}>
      <path d="M12 0c1 6.5 5.5 11 12 12-6.5 1-11 5.5-12 12-1-6.5-5.5-11-12-12C6.5 11 11 6.5 12 0z" fill="currentColor" />
    </svg>
  );
}

/** Concentric arch outlines, drawn inside an arch-shaped panel. */
export function ArchLines({ color = "currentColor", className = "" }: { color?: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 250" preserveAspectRatio="none" className={`absolute inset-0 h-full w-full ${className}`}>
      {[0, 14, 28, 42].map((d) => (
        <path
          key={d}
          d={`M${d} 250V${100} a${100 - d} ${100 - d} 0 0 1 ${200 - 2 * d} 0V250`}
          fill="none"
          stroke={color}
          strokeWidth="0.6"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
