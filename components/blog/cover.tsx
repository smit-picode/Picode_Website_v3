import { useId } from "react";
import type { BlogCategory, CoverStyle } from "@/lib/content/blog";
import { cn } from "@/lib/utils";

/** Category → gradient + ink colour for the generated cover art. */
const PALETTE: Record<BlogCategory, { from: string; to: string; ink: string; glow: string }> = {
  "AI & Agents": { from: "#0f766e", to: "#0e7490", ink: "#5eead4", glow: "#99f6e4" },
  Engineering: { from: "#0c4a6e", to: "#1e3a8a", ink: "#7dd3fc", glow: "#bae6fd" },
  "Product & Design": { from: "#9a3412", to: "#be185d", ink: "#fdba74", glow: "#fed7aa" },
  Automation: { from: "#115e59", to: "#3f6212", ink: "#86efac", glow: "#bbf7d0" },
  Data: { from: "#3730a3", to: "#0e7490", ink: "#a5b4fc", glow: "#c7d2fe" },
  Company: { from: "#334155", to: "#0f766e", ink: "#cbd5e1", glow: "#e2e8f0" },
};

/** Small deterministic random so every post gets its own variation of a style. */
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/**
 * Animated, generated cover art for a post (pure SVG + CSS, no image upload).
 * `style` picks the composition, the category picks the colours, the slug varies it.
 */
export function BlogCover({
  style,
  category,
  seed,
  className,
  label,
  image,
}: {
  style: CoverStyle;
  category: BlogCategory;
  seed: string;
  className?: string;
  /** A cover photo; shown instead of the generated art when set. */
  image?: string;
  /** Optional big monogram / word drawn faintly behind the art. */
  label?: string;
}) {
  const c = PALETTE[category] ?? PALETTE.Company;
  // Unique per instance: the same post can be drawn several times on a page (and a hidden copy would break shared ids).
  const id = `g${useId().replace(/[^a-z0-9]/gi, "")}`;

  if (image) {
    return (
      <div className={cn("relative isolate overflow-hidden bg-gray-100", className)} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element -- external or uploaded photo, sized by its frame */}
        <img src={image} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
      </div>
    );
  }

  return (
    <div className={cn("blog-art relative isolate overflow-hidden", className)} aria-hidden>
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c.from} />
            <stop offset="1" stopColor={c.to} />
          </linearGradient>
          <radialGradient id={`${id}-glow`} cx="0.75" cy="0.2" r="0.7">
            <stop offset="0" stopColor={c.glow} stopOpacity="0.45" />
            <stop offset="1" stopColor={c.glow} stopOpacity="0" />
          </radialGradient>
          <pattern id={`${id}-dots`} width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="white" opacity="0.12" />
          </pattern>
        </defs>
        <rect width="400" height="240" fill={`url(#${id}-bg)`} />
        <rect width="400" height="240" fill={`url(#${id}-dots)`} />
        <rect width="400" height="240" fill={`url(#${id}-glow)`} />

        {style === "orbits" && <Orbits c={c} seed={seed} />}
        {style === "grid" && <Grid c={c} seed={seed} />}
        {style === "waves" && <Waves c={c} seed={seed} />}
        {style === "nodes" && <Nodes c={c} seed={seed} />}
        {style === "blocks" && <Blocks c={c} seed={seed} />}
        {style === "rings" && <Rings c={c} seed={seed} />}
      </svg>
      {label && (
        <span className="pointer-events-none absolute -bottom-[0.18em] right-3 select-none font-display text-[5.5rem] font-bold leading-none tracking-tighter text-white/[0.08]">
          {label}
        </span>
      )}
    </div>
  );
}

/** Each part makes its own generator from the seed, so every render (server, client, strict-mode re-render) draws the same numbers. */
type Art = { c: (typeof PALETTE)[BlogCategory]; seed: string };
const vars = (d: number, delay = 0) => ({ ["--d" as string]: `${d}s`, animationDelay: `${delay}s` });

function Orbits({ c, seed }: Art) {
  const r = rng(seed);
  const cx = 250 + r() * 60;
  const cy = 110 + r() * 30;
  return (
    <g>
      {[46, 78, 112].map((rad, i) => (
        <g key={rad} className="spin" style={vars(18 + i * 8)}>
          <ellipse cx={cx} cy={cy} rx={rad} ry={rad * 0.42} fill="none" stroke={c.ink} strokeOpacity={0.35} strokeWidth="1.2" />
          <circle cx={cx + rad} cy={cy} r={4 - i} fill={c.glow} />
        </g>
      ))}
      <circle cx={cx} cy={cy} r="20" fill={c.ink} opacity="0.9" />
      <circle cx={cx} cy={cy} r="32" fill="none" stroke={c.glow} strokeOpacity="0.5" className="pulse" style={vars(3)} />
    </g>
  );
}

function Grid({ c, seed }: Art) {
  const r = rng(seed);
  const bars = Array.from({ length: 9 }, () => 30 + r() * 120);
  return (
    <g>
      {Array.from({ length: 6 }, (_, i) => (
        <line key={i} x1="0" x2="400" y1={40 + i * 36} y2={40 + i * 36} stroke="white" strokeOpacity="0.08" />
      ))}
      {bars.map((h, i) => (
        <rect
          key={i}
          x={150 + i * 26}
          y={210 - h}
          width="16"
          height={h}
          rx="3"
          fill={c.ink}
          opacity={0.35 + (i / bars.length) * 0.6}
          className="pulse"
          style={vars(2.6 + (i % 3), i * 0.18)}
        />
      ))}
      <polyline
        points={bars.map((h, i) => `${158 + i * 26},${200 - h}`).join(" ")}
        fill="none"
        stroke={c.glow}
        strokeWidth="2"
        strokeDasharray="6 6"
        className="dash"
        style={vars(5)}
      />
    </g>
  );
}

function Waves({ c, seed }: Art) {
  const r = rng(seed);
  const amp = 14 + r() * 10;
  const path = (y: number, a: number) => {
    let d = `M0 ${y}`;
    for (let x = 0; x <= 800; x += 50) d += ` Q ${x + 25} ${y + (x % 100 === 0 ? -a : a)} ${x + 50} ${y}`;
    return d;
  };
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={path(90 + i * 34, amp - i * 2)}
          fill="none"
          stroke={i === 1 ? c.glow : c.ink}
          strokeOpacity={0.25 + i * 0.15}
          strokeWidth={i === 1 ? 2.5 : 1.5}
          className="wave"
          style={vars(8 + i * 3)}
        />
      ))}
    </g>
  );
}

function Nodes({ c, seed }: Art) {
  const r = rng(seed);
  const pts = Array.from({ length: 9 }, () => [130 + r() * 250, 30 + r() * 180] as const);
  return (
    <g>
      {pts.map(([x, y], i) =>
        pts.slice(i + 1, i + 3).map(([x2, y2], k) => (
          <line key={`${i}-${k}`} x1={x} y1={y} x2={x2} y2={y2} stroke={c.ink} strokeOpacity="0.35" strokeDasharray="4 5" className="dash" style={vars(7 + k * 2)} />
        )),
      )}
      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={i === 0 ? 9 : 4.5} fill={i === 0 ? c.glow : c.ink} />
          <circle cx={x} cy={y} r={i === 0 ? 18 : 10} fill="none" stroke={c.glow} strokeOpacity="0.4" className="pulse" style={vars(2.5 + (i % 3), i * 0.3)} />
        </g>
      ))}
    </g>
  );
}

function Blocks({ c, seed }: Art) {
  const r = rng(seed);
  const cells = Array.from({ length: 12 }, (_, i) => ({ x: 170 + (i % 4) * 46, y: 40 + Math.floor(i / 4) * 52, on: r() > 0.45 }));
  return (
    <g>
      {cells.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width="38"
          height="40"
          rx="8"
          fill={b.on ? c.ink : "white"}
          fillOpacity={b.on ? 0.85 : 0.08}
          stroke={c.glow}
          strokeOpacity={b.on ? 0 : 0.3}
          className={b.on ? "drift" : undefined}
          style={vars(5 + (i % 4), i * 0.25)}
        />
      ))}
      <path d={`M150 200 H${170 + 4 * 46} `} stroke={c.glow} strokeWidth="2" strokeDasharray="8 6" className="dash" style={vars(4)} />
    </g>
  );
}

function Rings({ c, seed }: Art) {
  const r = rng(seed);
  const cx = 270 + r() * 40;
  return (
    <g>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={cx - 30 - i * 16}
          y={120 - 52 - i * 16}
          width={60 + i * 32}
          height={104 + i * 32}
          rx={18 + i * 8}
          fill="none"
          stroke={i === 0 ? c.glow : c.ink}
          strokeOpacity={0.6 - i * 0.1}
          strokeWidth={i === 0 ? 2.5 : 1.2}
          className="pulse"
          style={vars(3.2, i * 0.35)}
        />
      ))}
      <rect x={cx - 22} y="80" width="44" height="80" rx="10" fill={c.ink} opacity="0.9" className="drift" style={vars(6)} />
    </g>
  );
}
