"use client";

import type { ReactNode } from "react";
import { Glows, rgba, rnd, Svg, vy, type DecorCtx } from "@/components/social/decor-kit";

/**
 * Festival artwork (Diwali, Holi, Christmas, Eid, Independence Day…). Like every background
 * design it's drawn across the whole panorama, so garlands, threads and skylines continue
 * seamlessly from one slide into the next. Items sit in the top and bottom bands, clear of text.
 *
 * Layers: c.show.rings = main artwork, c.show.wave = garlands / strings / borders, c.show.glows = glow.
 */

const W = (c: DecorCtx) => c.SW * c.n;
/** x positions every `step` px across the panorama, starting at `from`. */
const along = (c: DecorCtx, step: number, from = step / 2) => {
  const xs: number[] = [];
  for (let x = from; x < W(c) + step / 2; x += step) xs.push(x);
  return xs;
};
const BOT = (c: DecorCtx) => c.SH - 165; // just above the footer
const pathAlong = (c: DecorCtx, y: (x: number) => number, step = 20) => {
  let d = "";
  for (let x = -20; x <= W(c) + 20; x += step) d += `${d ? " L " : "M "}${x} ${y(x).toFixed(1)}`;
  return d;
};

/* ------------------------------------------------------------------ */
/* Shared motifs                                                        */
/* ------------------------------------------------------------------ */

function Sparkles({ c, count, color, top = 0, bottom }: { c: DecorCtx; count: number; color: string; top?: number; bottom?: number }) {
  const b = bottom ?? c.SH;
  return (
    <>
      {Array.from({ length: count }, (_, k) => {
        const x = rnd(c.seed, k + 11) * W(c);
        const y = top + rnd(c.seed, k + 23) * (b - top);
        const r = 5 + rnd(c.seed, k + 37) * 12;
        return <path key={k} d={`M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z`} fill={color} opacity={0.35 + rnd(c.seed, k + 41) * 0.55} />;
      })}
    </>
  );
}

/** Marigold flower: layered petals. */
function Marigold({ x, y, r, tone = 0 }: { x: number; y: number; r: number; tone?: number }) {
  const cols = [
    ["#F97316", "#FB923C", "#FDBA74"],
    ["#F59E0B", "#FBBF24", "#FDE68A"],
  ][tone % 2];
  return (
    <g>
      {[1, 0.72, 0.45].map((k, i) => (
        <g key={i}>
          {Array.from({ length: 12 }, (_, j) => {
            const a = (j / 12) * Math.PI * 2 + i * 0.26;
            return <circle key={j} cx={x + Math.cos(a) * r * k * 0.62} cy={y + Math.sin(a) * r * k * 0.62} r={r * k * 0.42} fill={cols[i]} />;
          })}
        </g>
      ))}
      <circle cx={x} cy={y} r={r * 0.18} fill="#9A3412" />
    </g>
  );
}

/** A garland (toran) sagging between hooks along the top, with marigolds and leaves. */
function Toran({ c, y = 0, span = 360, sag = 70 }: { c: DecorCtx; y?: number; span?: number; sag?: number }) {
  const hooks = along(c, span, 0);
  return (
    <>
      {hooks.slice(0, -1).map((x0, i) => {
        const x1 = x0 + span;
        const pts = Array.from({ length: 9 }, (_, j) => {
          const t = j / 8;
          return [x0 + (x1 - x0) * t, y + 18 + sag * 4 * t * (1 - t)] as [number, number];
        });
        return (
          <g key={i}>
            <path d={`M ${x0} ${y + 18} Q ${(x0 + x1) / 2} ${y + 18 + sag * 2} ${x1} ${y + 18}`} stroke="#166534" strokeWidth={3} fill="none" />
            {pts.map(([x, yy], j) => (
              <g key={j}>
                {j % 2 === 0 && <path d={`M ${x} ${yy + 10} q 10 26 0 46 q -10 -20 0 -46 Z`} fill="#16A34A" />}
                <Marigold x={x} y={yy} r={17} tone={j} />
              </g>
            ))}
          </g>
        );
      })}
    </>
  );
}

/** Oil lamp with a flame and a soft glow. */
function Diya({ x, y, s = 1, uid }: { x: number; y: number; s?: number; uid: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={-34} rx={42} ry={54} fill={`url(#${uid}-glow)`} />
      <path d="M -8 -26 C -12 -40 -2 -58 0 -66 C 2 -58 12 -40 8 -26 C 5 -20 -5 -20 -8 -26 Z" fill={`url(#${uid}-flame)`} />
      <path d="M -46 -12 Q 0 -4 46 -12 Q 40 22 0 26 Q -40 22 -46 -12 Z" fill={`url(#${uid}-clay)`} />
      <path d="M -46 -12 Q 0 -4 46 -12" stroke="#FCD34D" strokeWidth={4} fill="none" />
      <path d="M -24 6 H 24" stroke="#FCD34D" strokeWidth={2} strokeDasharray="3 6" opacity={0.8} />
    </g>
  );
}

function DiyaDefs({ uid }: { uid: string }) {
  return (
    <defs>
      <radialGradient id={`${uid}-glow`}>
        <stop stopColor="#FDE68A" stopOpacity={0.55} />
        <stop offset="1" stopColor="#F59E0B" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={`${uid}-flame`} x1="0" y1="1" x2="0" y2="0">
        <stop stopColor="#F97316" />
        <stop offset="0.6" stopColor="#FBBF24" />
        <stop offset="1" stopColor="#FEF3C7" />
      </linearGradient>
      <linearGradient id={`${uid}-clay`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#EA580C" />
        <stop offset="1" stopColor="#9A3412" />
      </linearGradient>
    </defs>
  );
}

/** Rangoli / pookalam: rings of petals. */
function Mandala({ x, y, r, colors, rings = 4, petals = 16 }: { x: number; y: number; r: number; colors: string[]; rings?: number; petals?: number }) {
  return (
    <g>
      {Array.from({ length: rings }, (_, i) => {
        const rr = r * (1 - i / rings);
        const n = petals - i * 2;
        return (
          <g key={i}>
            {Array.from({ length: n }, (_, j) => {
              const a = (j / n) * Math.PI * 2 + i * 0.2;
              const px = x + Math.cos(a) * rr * 0.75;
              const py = y + Math.sin(a) * rr * 0.75;
              return <ellipse key={j} cx={px} cy={py} rx={rr * 0.26} ry={rr * 0.12} transform={`rotate(${(a * 180) / Math.PI} ${px} ${py})`} fill={colors[i % colors.length]} />;
            })}
          </g>
        );
      })}
      <circle cx={x} cy={y} r={r * 0.16} fill={colors[colors.length - 1]} />
    </g>
  );
}

function Crescent({ x, y, r, color, bg }: { x: number; y: number; r: number; color: string; bg: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={color} />
      <circle cx={x + r * 0.42} cy={y - r * 0.2} r={r * 0.86} fill={bg} />
    </g>
  );
}

function Lantern({ x, y, s = 1, color = "#FCD34D", glow = "#FDE68A" }: { x: number; y: number; s?: number; color?: string; glow?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={40} r={46} fill={glow} opacity={0.18} />
      <path d="M 0 -8 V 4" stroke={color} strokeWidth={2.5} />
      <path d="M -12 4 H 12 L 8 12 H -8 Z" fill={color} />
      <path d="M -22 14 Q 0 6 22 14 L 18 62 Q 0 70 -18 62 Z" fill={rgba(glow, 0.35)} stroke={color} strokeWidth={3} />
      <path d="M 0 14 V 66 M -10 18 L -8 64 M 10 18 L 8 64" stroke={color} strokeWidth={1.5} opacity={0.8} />
      <path d="M -14 66 H 14 L 6 76 H -6 Z" fill={color} />
      <path d="M 0 76 V 90" stroke={color} strokeWidth={2} />
      <circle cx={0} cy={92} r={3} fill={color} />
    </g>
  );
}

function Snowflake({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={Math.max(1.5, r / 9)} strokeLinecap="round">
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a} ${x} ${y})`}>
          <path d={`M ${x} ${y - r} V ${y + r}`} />
          <path d={`M ${x - r * 0.3} ${y - r * 0.7} L ${x} ${y - r * 0.45} L ${x + r * 0.3} ${y - r * 0.7} M ${x - r * 0.3} ${y + r * 0.7} L ${x} ${y + r * 0.45} L ${x + r * 0.3} ${y + r * 0.7}`} fill="none" />
        </g>
      ))}
    </g>
  );
}

function Chakra({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g stroke={color} fill="none">
      <circle cx={x} cy={y} r={r} strokeWidth={r * 0.07} />
      <circle cx={x} cy={y} r={r * 0.16} fill={color} stroke="none" />
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return <path key={i} d={`M ${x} ${y} L ${x + Math.cos(a) * r * 0.94} ${y + Math.sin(a) * r * 0.94}`} strokeWidth={r * 0.025} />;
      })}
    </g>
  );
}

function Firework({ x, y, r, colors }: { x: number; y: number; r: number; colors: string[] }) {
  return (
    <g strokeLinecap="round">
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const col = colors[i % colors.length];
        return (
          <g key={i}>
            <path d={`M ${x + Math.cos(a) * r * 0.25} ${y + Math.sin(a) * r * 0.25} L ${x + Math.cos(a) * r * 0.85} ${y + Math.sin(a) * r * 0.85}`} stroke={col} strokeWidth={3} opacity={0.85} />
            <circle cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={4} fill={col} />
          </g>
        );
      })}
      <circle cx={x} cy={y} r={6} fill="#FFFFFF" />
    </g>
  );
}

function Kite({ x, y, s, colors, rot }: { x: number; y: number; s: number; colors: [string, string]; rot: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M 0 -50 L 36 0 L 0 50 L -36 0 Z" fill={colors[0]} />
      <path d="M 0 -50 L 36 0 L 0 0 Z M 0 0 L -36 0 L 0 50 Z" fill={colors[1]} />
      <path d="M 0 -50 V 50 M -36 0 H 36" stroke="#FFFFFF" strokeWidth={2} opacity={0.7} />
      <path d="M 0 50 q 14 24 0 46 q -14 22 0 44" stroke={colors[0]} strokeWidth={2.5} fill="none" />
      <path d="M -8 74 L 0 80 L 8 74 M -8 112 L 0 118 L 8 112" stroke={colors[1]} strokeWidth={4} fill="none" />
    </g>
  );
}

function Flame({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M 0 -120 C 40 -70 60 -30 42 10 C 30 34 -30 34 -42 10 C -58 -24 -28 -56 -14 -78 C -12 -50 0 -40 6 -40 C 10 -70 -6 -96 0 -120 Z" fill="#F97316" />
      <path d="M 0 -70 C 22 -40 30 -16 20 6 C 12 20 -12 20 -20 6 C -30 -14 -10 -34 0 -70 Z" fill="#FBBF24" />
      <path d="M 0 -30 C 10 -14 12 0 6 8 C 2 12 -2 12 -6 8 C -12 0 -6 -14 0 -30 Z" fill="#FEF3C7" />
    </g>
  );
}

function Feather({ x, y, s, rot }: { x: number; y: number; s: number; rot: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M 0 140 Q 4 40 0 -60" stroke="#A3E635" strokeWidth={3} fill="none" />
      {Array.from({ length: 16 }, (_, i) => {
        const yy = 120 - i * 11;
        const w = 24 + Math.sin((i / 16) * Math.PI) * 34;
        return <path key={i} d={`M 0 ${yy} Q ${w} ${yy - 14} ${w + 6} ${yy - 30} M 0 ${yy} Q ${-w} ${yy - 14} ${-w - 6} ${yy - 30}`} stroke="#22C55E" strokeWidth={1.4} fill="none" opacity={0.75} />;
      })}
      <ellipse cx={0} cy={-46} rx={34} ry={44} fill="#0E7490" />
      <ellipse cx={0} cy={-42} rx={24} ry={32} fill="#14B8A6" />
      <ellipse cx={0} cy={-38} rx={15} ry={20} fill="#F59E0B" />
      <ellipse cx={0} cy={-36} rx={8} ry={11} fill="#1E3A8A" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Festivals                                                            */
/* ------------------------------------------------------------------ */

function Diwali({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.7} />}
      <Svg c={c}>
        <DiyaDefs uid={c.uid} />
        {c.show.rings && (
          <>
            {along(c, c.SW, 0).map((x, k) => (
              <g key={k} opacity={0.55}>
                <Mandala x={x} y={vy(c, 330)} r={170} colors={["#DB2777", "#F97316", "#FBBF24", "#FEF3C7"]} />
              </g>
            ))}
            <Sparkles c={c} count={c.n * 22} color="#FCD34D" top={vy(c, 140)} bottom={c.SH - 300} />
            {along(c, c.SW / 4).map((x, k) => (
              <Diya key={k} x={x} y={BOT(c) - 10} s={0.9 + (k % 2) * 0.15} uid={c.uid} />
            ))}
          </>
        )}
        {c.show.wave && <Toran c={c} />}
      </Svg>
    </>
  );
}

function Holi({ c }: { c: DecorCtx }) {
  const cols = ["#EC4899", "#F59E0B", "#10B981", "#3B82F6", "#A855F7", "#F97316"];
  // Smooth splash: points around a circle joined with quadratic curves through their midpoints.
  const blob = (cx: number, cy: number, r: number, k: number) => {
    const n = 10;
    const pts = Array.from({ length: n }, (_, j) => {
      const a = (j / n) * Math.PI * 2;
      const rr = r * (0.65 + rnd(c.seed, k * 31 + j) * 0.7);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr] as [number, number];
    });
    const mid = (i: number) => [(pts[i][0] + pts[(i + 1) % n][0]) / 2, (pts[i][1] + pts[(i + 1) % n][1]) / 2];
    let d = `M ${mid(0)[0].toFixed(1)} ${mid(0)[1].toFixed(1)}`;
    for (let i = 1; i <= n; i++) {
      const [x, y] = pts[i % n];
      const [mx, my] = mid(i % n);
      d += ` Q ${x.toFixed(1)} ${y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    return d + " Z";
  };
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.4} />}
      <Svg c={c}>
        <defs>
          {cols.map((col, i) => (
            <radialGradient key={i} id={`${c.uid}-h${i}`}>
              <stop stopColor={col} stopOpacity={0.85} />
              <stop offset="0.7" stopColor={col} stopOpacity={0.45} />
              <stop offset="1" stopColor={col} stopOpacity={0} />
            </radialGradient>
          ))}
        </defs>
        {c.show.rings &&
          along(c, c.SW / 2, 0).map((x, k) => (
            <g key={k}>
              {k % 2 === 0 ? (
                <>
                  <path d={blob(x, vy(c, 20), 250, k)} fill={`url(#${c.uid}-h${k % cols.length})`} />
                  <path d={blob(x, c.SH - 40, 240, k + 7)} fill={`url(#${c.uid}-h${(k + 3) % cols.length})`} />
                </>
              ) : (
                <>
                  <path d={blob(x + 60, vy(c, 60), 120, k + 50)} fill={`url(#${c.uid}-h${(k + 1) % cols.length})`} />
                  <path d={blob(x - 80, c.SH - 150, 150, k + 60)} fill={`url(#${c.uid}-h${(k + 4) % cols.length})`} />
                </>
              )}
            </g>
          ))}
        {c.show.wave &&
          Array.from({ length: c.n * 90 }, (_, k) => {
            const x = rnd(c.seed, k + 400) * W(c);
            const band = rnd(c.seed, k + 500) < 0.5;
            const y = band ? rnd(c.seed, k + 600) * vy(c, 260) : c.SH - rnd(c.seed, k + 700) * 300;
            return <circle key={k} cx={x} cy={y} r={2 + rnd(c.seed, k + 800) * 6} fill={cols[k % cols.length]} opacity={0.65} />;
          })}
      </Svg>
    </>
  );
}

function Christmas({ c }: { c: DecorCtx }) {
  const snowY = (x: number) => c.SH - 44 + 10 * Math.sin(x / 140 + c.seed);
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      <Svg c={c}>
        {c.show.wave && (
          <>
            <path d={pathAlong(c, (x) => 26 + 18 * Math.sin(x / 120))} stroke="#FBBF24" strokeWidth={2.5} fill="none" opacity={0.8} />
            {along(c, 120).map((x, k) => {
              const len = 40 + (k % 4) * 34;
              const y0 = 26 + 18 * Math.sin(x / 120);
              const col = ["#EF4444", "#FBBF24", "#F8FAFC", "#22C55E"][k % 4];
              return (
                <g key={k}>
                  <path d={`M ${x} ${y0} V ${y0 + len}`} stroke="#FBBF24" strokeWidth={1.5} opacity={0.7} />
                  <circle cx={x} cy={y0 + len + 16} r={16} fill={col} />
                  <circle cx={x - 5} cy={y0 + len + 11} r={4} fill="#FFFFFF" opacity={0.6} />
                  <rect x={x - 5} y={y0 + len - 2} width={10} height={6} fill="#FBBF24" />
                </g>
              );
            })}
          </>
        )}
        {c.show.rings && (
          <>
            {Array.from({ length: c.n * 14 }, (_, k) => (
              <Snowflake key={k} x={rnd(c.seed, k + 5) * W(c)} y={vy(c, 180) + rnd(c.seed, k + 9) * (c.SH - vy(c, 420))} r={8 + rnd(c.seed, k + 13) * 14} color="rgba(255,255,255,0.55)" />
            ))}
            {along(c, 150, 40).map((x, k) => {
              const h = 150 + (k % 3) * 50;
              const base = snowY(x) + 6;
              return (
                <g key={`t${k}`}>
                  {[0, 1, 2].map((j) => (
                    <path key={j} d={`M ${x} ${base - h + j * h * 0.22} L ${x + h * 0.3 - j * 4} ${base - h * 0.45 + j * h * 0.22} L ${x - h * 0.3 + j * 4} ${base - h * 0.45 + j * h * 0.22} Z`} fill={j === 0 ? "#15803D" : j === 1 ? "#166534" : "#14532D"} />
                  ))}
                  {k % 3 === 0 && <path d={`M ${x} ${base - h - 14} l 5 10 l 11 1 l -8 7 l 3 11 l -11 -6 l -11 6 l 3 -11 l -8 -7 l 11 -1 z`} fill="#FBBF24" />}
                </g>
              );
            })}
            <path d={`${pathAlong(c, snowY)} L ${W(c) + 20} ${c.SH} L -20 ${c.SH} Z`} fill="#F8FAFC" opacity={0.95} />
          </>
        )}
      </Svg>
    </>
  );
}

function NewYear({ c }: { c: DecorCtx }) {
  const buildings = along(c, 70, 0).map((x, k) => ({ x, w: 60, h: 90 + rnd(c.seed, k + 3) * 170 }));
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.8} />}
      <Svg c={c}>
        {c.show.rings && (
          <>
            {Array.from({ length: c.n * 3 }, (_, k) => (
              <Firework key={k} x={rnd(c.seed, k + 70) * W(c)} y={vy(c, 90 + rnd(c.seed, k + 80) * 260)} r={70 + rnd(c.seed, k + 90) * 70} colors={["#FBBF24", "#F472B6", "#2DD4BF", "#FFFFFF"].slice(k % 2, 4)} />
            ))}
            <Sparkles c={c} count={c.n * 30} color="#FDE68A" top={0} bottom={vy(c, 500)} />
          </>
        )}
        {c.show.wave && (
          <>
            {buildings.map((b, k) => (
              <g key={k}>
                <rect x={b.x} y={c.SH - 120 - b.h} width={b.w - 6} height={b.h + 120} fill="#0B1024" stroke="rgba(251,191,36,0.25)" strokeWidth={1} />
                {Array.from({ length: Math.floor(b.h / 26) }, (_, r) =>
                  [0, 1, 2].map((q) =>
                    rnd(c.seed, k * 97 + r * 7 + q) > 0.55 ? <rect key={`${r}-${q}`} x={b.x + 8 + q * 16} y={c.SH - 110 - b.h + r * 26} width={8} height={12} fill="#FBBF24" opacity={0.75} /> : null,
                  ),
                )}
              </g>
            ))}
          </>
        )}
      </Svg>
    </>
  );
}

function EidFitr({ c }: { c: DecorCtx }) {
  const mosque = (x: number, s: number) => {
    const b = c.SH - 120;
    return (
      <g key={x} fill="#0B3B30" stroke="#FCD34D" strokeWidth={2}>
        <rect x={x - 120 * s} y={b - 120 * s} width={240 * s} height={120 * s} />
        <path d={`M ${x - 80 * s} ${b - 120 * s} Q ${x - 80 * s} ${b - 230 * s} ${x} ${b - 260 * s} Q ${x + 80 * s} ${b - 230 * s} ${x + 80 * s} ${b - 120 * s} Z`} />
        <path d={`M ${x} ${b - 260 * s} V ${b - 290 * s}`} />
        <rect x={x - 170 * s} y={b - 260 * s} width={24 * s} height={260 * s} />
        <rect x={x + 146 * s} y={b - 260 * s} width={24 * s} height={260 * s} />
        <path d={`M ${x - 174 * s} ${b - 260 * s} L ${x - 158 * s} ${b - 300 * s} L ${x - 142 * s} ${b - 260 * s} Z M ${x + 142 * s} ${b - 260 * s} L ${x + 158 * s} ${b - 300 * s} L ${x + 174 * s} ${b - 260 * s} Z`} />
        <path d={`M ${x - 30 * s} ${b} V ${b - 60 * s} Q ${x} ${b - 90 * s} ${x + 30 * s} ${b - 60 * s} V ${b}`} fill="#FCD34D" opacity={0.6} />
      </g>
    );
  };
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.7} />}
      <Svg c={c}>
        {c.show.rings && (
          <>
            {along(c, c.SW, c.SW * 0.82).map((x, k) => (
              <Crescent key={k} x={x} y={vy(c, 200)} r={70} color="#FCD34D" bg="#06281F" />
            ))}
            <Sparkles c={c} count={c.n * 24} color="#FDE68A" top={0} bottom={c.SH - 320} />
            {along(c, c.SW / 2, c.SW / 4).map((x, k) => mosque(x, k % 2 ? 0.6 : 0.75))}
          </>
        )}
        {c.show.wave &&
          along(c, 160, 60).map((x, k) => {
            const len = 50 + (k % 3) * 60;
            return (
              <g key={k}>
                <path d={`M ${x} 0 V ${len}`} stroke="#FCD34D" strokeWidth={1.5} opacity={0.7} />
                <Lantern x={x} y={len + 8} s={0.85} />
              </g>
            );
          })}
      </Svg>
    </>
  );
}

function EidAdha({ c }: { c: DecorCtx }) {
  const star = (x: number, y: number, r: number) => `M ${x - r} ${y - r} H ${x + r} V ${y + r} H ${x - r} Z M ${x} ${y - r * 1.41} L ${x + r * 1.41} ${y} L ${x} ${y + r * 1.41} L ${x - r * 1.41} ${y} Z`;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      <Svg c={c}>
        {c.show.rings && (
          <>
            {Array.from({ length: Math.ceil(W(c) / 120) + 1 }, (_, i) =>
              [0, 1].map((band) => {
                const x = i * 120 + (band ? 60 : 0);
                const y = band ? c.SH - 260 : vy(c, 70);
                return <path key={`${i}-${band}`} d={star(x, y, 26)} stroke="rgba(252,211,77,0.45)" strokeWidth={2} fill="none" />;
              }),
            )}
            {along(c, c.SW, c.SW * 0.2).map((x, k) => (
              <Crescent key={k} x={x} y={vy(c, 210)} r={56} color="#FCD34D" bg="#072432" />
            ))}
            <Sparkles c={c} count={c.n * 14} color="#FDE68A" top={vy(c, 120)} bottom={c.SH - 320} />
          </>
        )}
        {c.show.wave && (
          <>
            {along(c, 150, 0).map((x, k) => (
              <path key={k} d={`M ${x} ${c.SH - 110} V ${c.SH - 190} Q ${x} ${c.SH - 250} ${x + 75} ${c.SH - 280} Q ${x + 150} ${c.SH - 250} ${x + 150} ${c.SH - 190} V ${c.SH - 110}`} stroke="#FCD34D" strokeWidth={3} fill="rgba(252,211,77,0.06)" />
            ))}
            <path d={`M -10 ${c.SH - 110} H ${W(c) + 10}`} stroke="#FCD34D" strokeWidth={3} />
          </>
        )}
      </Svg>
    </>
  );
}

function Independence({ c }: { c: DecorCtx }) {
  const band = (y0: number, amp: number, ph: number, col: string, h: number) => {
    const top = (x: number) => y0 + amp * Math.sin(x / 260 + ph + c.seed);
    let d = "";
    for (let x = -20; x <= W(c) + 20; x += 20) d += `${d ? " L " : "M "}${x} ${top(x).toFixed(1)}`;
    for (let x = W(c) + 20; x >= -20; x -= 20) d += ` L ${x} ${(top(x) + h).toFixed(1)}`;
    return <path key={col + y0} d={d + " Z"} fill={col} />;
  };
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.3} />}
      <Svg c={c}>
        {c.show.wave && (
          <>
            {band(-30, 26, 0, "#FF9933", 70)}
            {band(24, 26, 0.4, "rgba(255,153,51,0.35)", 22)}
            {band(c.SH - 200, 24, 1.2, "rgba(19,136,8,0.35)", 22)}
            {band(c.SH - 176, 24, 1.6, "#138808", 90)}
          </>
        )}
        {c.show.rings && along(c, c.SW, c.SW * 0.86).map((x, k) => <Chakra key={k} x={x} y={vy(c, 210)} r={74} color="#000080" />)}
      </Svg>
    </>
  );
}

function Republic({ c }: { c: DecorCtx }) {
  const cols = ["#FF9933", "#FFFFFF", "#138808"];
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.3} />}
      <Svg c={c}>
        {c.show.wave && (
          <>
            <path d={pathAlong(c, (x) => 30 + 30 * Math.sin((x / 180) % Math.PI))} stroke="#475569" strokeWidth={2} fill="none" />
            {along(c, 60, 10).map((x, k) => {
              const y = 30 + 30 * Math.sin((x / 180) % Math.PI);
              return <path key={k} d={`M ${x - 22} ${y} L ${x + 22} ${y} L ${x} ${y + 46} Z`} fill={cols[k % 3]} stroke={k % 3 === 1 ? "#CBD5E1" : "none"} strokeWidth={1.5} />;
            })}
          </>
        )}
        {c.show.rings && (
          <>
            {along(c, 170, 40).map((x, k) => {
              const y = c.SH - 300 - (k % 3) * 60;
              return (
                <g key={k}>
                  <path d={`M ${x} ${y + 60} q -10 50 6 110`} stroke="#94A3B8" strokeWidth={1.5} fill="none" />
                  <ellipse cx={x} cy={y} rx={40} ry={50} fill={cols[k % 3]} stroke={k % 3 === 1 ? "#CBD5E1" : "none"} strokeWidth={2} />
                  <ellipse cx={x - 12} cy={y - 18} rx={8} ry={14} fill="#FFFFFF" opacity={0.5} />
                  {k % 3 === 1 && <Chakra x={x} y={y} r={22} color="#000080" />}
                </g>
              );
            })}
          </>
        )}
      </Svg>
    </>
  );
}

function Ganesh({ c }: { c: DecorCtx }) {
  const lotus = (x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[-60, -30, 0, 30, 60].map((a, i) => (
        <path key={a} d="M 0 0 C -18 -30 -12 -70 0 -90 C 12 -70 18 -30 0 0 Z" fill={i % 2 ? "#F472B6" : "#EC4899"} transform={`rotate(${a})`} />
      ))}
      <ellipse cx={0} cy={6} rx={60} ry={12} fill="#16A34A" />
    </g>
  );
  const modak = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <path d="M 0 -46 C 10 -30 34 -14 30 8 C 26 26 -26 26 -30 8 C -34 -14 -10 -30 0 -46 Z" fill="#FDE68A" stroke="#D97706" strokeWidth={2} />
      {[-18, -6, 6, 18].map((dx) => (
        <path key={dx} d={`M 0 -44 Q ${dx} -10 ${dx * 1.2} 20`} stroke="#D97706" strokeWidth={1.5} fill="none" />
      ))}
    </g>
  );
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.4} />}
      <Svg c={c}>
        {c.show.wave &&
          along(c, 90, 20).map((x, k) => {
            const len = 120 + (k % 4) * 50;
            return (
              <g key={k}>
                {Array.from({ length: Math.floor(len / 30) }, (_, j) => (
                  <Marigold key={j} x={x} y={10 + j * 30} r={14} tone={j + k} />
                ))}
              </g>
            );
          })}
        {c.show.rings && along(c, c.SW / 3).map((x, k) => (k % 2 ? <g key={k}>{modak(x, BOT(c) - 10)}</g> : <g key={k}>{lotus(x, BOT(c) + 10, 0.9)}</g>))}
      </Svg>
    </>
  );
}

function Navratri({ c }: { c: DecorCtx }) {
  const cols = ["#FDE047", "#FB923C", "#22D3EE", "#A3E635", "#F472B6"];
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      <Svg c={c}>
        {c.show.wave &&
          [vy(c, 40), c.SH - 150].map((y, b) => (
            <g key={b}>
              {Array.from({ length: Math.ceil(W(c) / 46) + 1 }, (_, i) => (
                <g key={i}>
                  <circle cx={i * 46} cy={y} r={14} fill="none" stroke={cols[(i + b) % cols.length]} strokeWidth={3} />
                  <circle cx={i * 46} cy={y} r={5} fill="#FFFFFF" />
                  <circle cx={i * 46 + 23} cy={y + 22} r={4} fill={cols[(i + 2) % cols.length]} />
                </g>
              ))}
            </g>
          ))}
        {c.show.rings &&
          along(c, c.SW / 3).map((x, k) => {
            const y = k % 2 ? vy(c, 200) : c.SH - 320;
            return (
              <g key={k}>
                {[-30, 30].map((a, j) => (
                  <g key={a} transform={`rotate(${a + (k % 2) * 10} ${x} ${y})`}>
                    <rect x={x - 7} y={y - 110} width={14} height={220} rx={7} fill={cols[(k + j) % cols.length]} />
                    {[-80, -40, 0, 40, 80].map((dy) => (
                      <rect key={dy} x={x - 7} y={y + dy} width={14} height={10} fill="#7A0B4D" opacity={0.5} />
                    ))}
                  </g>
                ))}
              </g>
            );
          })}
      </Svg>
    </>
  );
}

function Dussehra({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} bottom={1250} />}
      <Svg c={c}>
        {c.show.rings && (
          <>
            {along(c, c.SW, c.SW * 0.82).map((x, k) => (
              <g key={k} stroke="#FBBF24" fill="none" strokeLinecap="round">
                <path d={`M ${x} ${vy(c, 60)} Q ${x - 150} ${vy(c, 230)} ${x} ${vy(c, 400)}`} strokeWidth={8} />
                <path d={`M ${x} ${vy(c, 60)} L ${x} ${vy(c, 400)}`} strokeWidth={2} />
              </g>
            ))}
            {Array.from({ length: c.n * 40 }, (_, k) => {
              const x = rnd(c.seed, k + 7) * W(c);
              const y = c.SH - 120 - rnd(c.seed, k + 17) * 380;
              return <circle key={k} cx={x} cy={y} r={2 + rnd(c.seed, k + 27) * 4} fill={k % 3 ? "#FB923C" : "#FDE68A"} opacity={0.4 + rnd(c.seed, k + 37) * 0.5} />;
            })}
            {along(c, c.SW / 2).map((x, k) => (
              <Flame key={`f${k}`} x={x} y={c.SH - 120} s={0.6 + (k % 2) * 0.25} />
            ))}
          </>
        )}
        {c.show.wave &&
          along(c, c.SW / 2, c.SW / 6).map((x, k) => {
            const y = vy(c, 150 + (k % 2) * 90);
            return (
              <g key={k} strokeLinecap="round">
                <path d={`M ${x - 220} ${y + 40} L ${x} ${y}`} stroke="rgba(251,191,36,0.35)" strokeWidth={6} />
                <path d={`M ${x - 120} ${y + 22} L ${x + 20} ${y - 3}`} stroke="#FBBF24" strokeWidth={4} />
                <path d={`M ${x + 20} ${y - 3} l -16 -8 l 4 12 z`} fill="#FBBF24" />
              </g>
            );
          })}
      </Svg>
    </>
  );
}

function DurgaPuja({ c }: { c: DecorCtx }) {
  const swirl = (x: number, y: number, s: number, flip: number) => <path d={`M ${x} ${y} c ${20 * s * flip} -30 ${60 * s * flip} -30 ${70 * s * flip} 0 c ${8 * s * flip} 26 ${-24 * s * flip} 40 ${-40 * s * flip} 22 c ${-12 * s * flip} -14 0 -30 ${14 * s * flip} -24`} stroke="#FFFFFF" strokeWidth={3} fill="none" strokeLinecap="round" />;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.3} />}
      <Svg c={c}>
        {c.show.wave &&
          [vy(c, 60), c.SH - 150].map((y, b) => (
            <g key={b}>
              <path d={`M -10 ${y + (b ? -40 : 40)} H ${W(c) + 10}`} stroke="#FFFFFF" strokeWidth={2} opacity={0.7} />
              {along(c, 120, 0).map((x, k) => (
                <g key={k}>
                  {swirl(x, y, 0.9, k % 2 ? 1 : -1)}
                  <circle cx={x + 60} cy={y + (b ? 10 : -10)} r={5} fill="#FFFFFF" />
                  <circle cx={x + 60} cy={y + (b ? 26 : -26)} r={3} fill="#FFFFFF" opacity={0.7} />
                </g>
              ))}
            </g>
          ))}
        {c.show.rings &&
          along(c, c.SW, c.SW * 0.84).map((x, k) => (
            <g key={k} opacity={0.9}>
              <Mandala x={x} y={vy(c, 330)} r={110} colors={["#FFFFFF", "#FECACA", "#FFFFFF", "#FDE68A"]} rings={3} petals={14} />
            </g>
          ))}
      </Svg>
    </>
  );
}

function Rakhi({ c }: { c: DecorCtx }) {
  const y = (x: number) => c.SH - 230 + 40 * Math.sin(x / 300 + c.seed);
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.4} />}
      <Svg c={c}>
        {c.show.wave && (
          <>
            <path d={pathAlong(c, (x) => y(x) - 4 * Math.sin(x / 12))} stroke="#DC2626" strokeWidth={5} fill="none" />
            <path d={pathAlong(c, (x) => y(x) + 4 * Math.sin(x / 12))} stroke="#F59E0B" strokeWidth={4} fill="none" />
          </>
        )}
        {c.show.rings && (
          <>
            {along(c, c.SW / 2, c.SW / 4).map((x, k) => {
              const yy = y(x);
              return (
                <g key={k}>
                  <Mandala x={x} y={yy} r={78} colors={["#F472B6", "#F59E0B", "#DB2777", "#FDE68A"]} rings={3} petals={14} />
                  <circle cx={x} cy={yy} r={16} fill="#DC2626" stroke="#FDE68A" strokeWidth={4} />
                  {[-1, 1].map((d) => (
                    <g key={d}>
                      <circle cx={x + d * 100} cy={y(x + d * 100)} r={8} fill="#FDE68A" />
                      <circle cx={x + d * 125} cy={y(x + d * 125)} r={6} fill="#F472B6" />
                    </g>
                  ))}
                </g>
              );
            })}
            <Sparkles c={c} count={c.n * 16} color="#F59E0B" top={0} bottom={vy(c, 300)} />
          </>
        )}
      </Svg>
    </>
  );
}

function Onam({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.3} />}
      <Svg c={c}>
        {c.show.rings &&
          along(c, c.SW / 2, 0).map((x, k) => (
            <g key={k}>
              <Mandala x={x} y={k % 2 ? c.SH - 260 : vy(c, 110)} r={k % 2 ? 140 : 170} colors={["#FACC15", "#F97316", "#DC2626", "#16A34A", "#FFFFFF", "#FDE047"]} rings={5} petals={20} />
            </g>
          ))}
        {c.show.wave && (
          <>
            <rect x={0} y={c.SH - 128} width={W(c)} height={10} fill="#CA8A04" />
            <rect x={0} y={c.SH - 112} width={W(c)} height={3} fill="#CA8A04" />
            <rect x={0} y={12} width={W(c)} height={3} fill="#CA8A04" />
            <rect x={0} y={20} width={W(c)} height={8} fill="#CA8A04" />
          </>
        )}
      </Svg>
    </>
  );
}

function Pongal({ c }: { c: DecorCtx }) {
  const kites: [string, string][] = [
    ["#F97316", "#FDE047"],
    ["#EC4899", "#22D3EE"],
    ["#16A34A", "#FACC15"],
    ["#2563EB", "#F472B6"],
  ];
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.4} />}
      <Svg c={c}>
        {c.show.rings && (
          <>
            {along(c, c.SW, c.SW * 0.85).map((x, k) => (
              <g key={`s${k}`}>
                {Array.from({ length: 16 }, (_, i) => {
                  const a = (i / 16) * Math.PI * 2;
                  return <path key={i} d={`M ${x + Math.cos(a) * 80} ${vy(c, 130) + Math.sin(a) * 80} L ${x + Math.cos(a) * 120} ${vy(c, 130) + Math.sin(a) * 120}`} stroke="#F59E0B" strokeWidth={5} strokeLinecap="round" />;
                })}
                <circle cx={x} cy={vy(c, 130)} r={64} fill="#FBBF24" />
              </g>
            ))}
            {along(c, c.SW / 3, c.SW / 6).map((x, k) => (
              <Kite key={k} x={x} y={vy(c, 140 + (k % 3) * 80)} s={0.8 + (k % 2) * 0.25} colors={kites[k % kites.length]} rot={(k % 2 ? 1 : -1) * 18} />
            ))}
          </>
        )}
        {c.show.wave &&
          along(c, 60, 10).map((x, k) => {
            const h = 160 + (k % 3) * 40;
            return (
              <g key={k}>
                <path d={`M ${x} ${c.SH - 110} V ${c.SH - 110 - h}`} stroke="#4D7C0F" strokeWidth={9} strokeLinecap="round" />
                {Array.from({ length: Math.floor(h / 40) }, (_, j) => (
                  <path key={j} d={`M ${x - 6} ${c.SH - 130 - j * 40} H ${x + 6}`} stroke="#365314" strokeWidth={3} />
                ))}
                <path d={`M ${x} ${c.SH - 110 - h} q 30 -40 60 -30 M ${x} ${c.SH - 110 - h} q -30 -40 -60 -20`} stroke="#65A30D" strokeWidth={4} fill="none" />
              </g>
            );
          })}
      </Svg>
    </>
  );
}

function Janmashtami({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.7} />}
      <Svg c={c}>
        {c.show.rings && (
          <>
            {along(c, c.SW / 2, 0).map((x, k) => (
              <Feather key={k} x={x} y={k % 2 ? c.SH - 300 : vy(c, 170)} s={1.1} rot={(k % 2 ? 1 : -1) * 28} />
            ))}
            <Sparkles c={c} count={c.n * 20} color="#FDE047" top={0} bottom={c.SH} />
          </>
        )}
        {c.show.wave &&
          along(c, c.SW, c.SW / 2).map((x, k) => (
            <g key={k} transform={`rotate(-8 ${x} ${c.SH - 150})`}>
              <rect x={x - 300} y={c.SH - 166} width={600} height={30} rx={15} fill="#B45309" />
              <rect x={x - 300} y={c.SH - 166} width={600} height={10} rx={5} fill="#FBBF24" opacity={0.5} />
              {[-200, -140, -80, -20, 40, 100].map((dx) => (
                <circle key={dx} cx={x + dx} cy={c.SH - 151} r={7} fill="#451A03" />
              ))}
              <rect x={x + 150} y={c.SH - 170} width={18} height={38} rx={4} fill="#FDE047" />
            </g>
          ))}
      </Svg>
    </>
  );
}

function Gurpurab({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      <Svg c={c}>
        <DiyaDefs uid={c.uid} />
        {c.show.wave &&
          along(c, c.SW, c.SW / 2).map((x, k) => (
            <g key={k}>
              {Array.from({ length: 24 }, (_, i) => {
                const a = Math.PI * (0.05 + (i / 23) * 0.9);
                return <path key={i} d={`M ${x} ${-40} L ${x + Math.cos(a) * 1600} ${-40 + Math.sin(a) * 1600}`} stroke="#FCD34D" strokeWidth={i % 2 ? 2 : 8} opacity={i % 2 ? 0.12 : 0.06} />;
              })}
            </g>
          ))}
        {c.show.rings &&
          along(c, 110, 40).map((x, k) => {
            const h = 70 + (k % 3) * 30;
            const base = BOT(c) + 20;
            return (
              <g key={k}>
                <ellipse cx={x} cy={base - h - 26} rx={30} ry={40} fill={`url(#${c.uid}-glow)`} />
                <rect x={x - 12} y={base - h} width={24} height={h} rx={4} fill="#FEF3C7" />
                <path d={`M ${x - 6} ${base - h - 6} C ${x - 8} ${base - h - 20} ${x - 2} ${base - h - 32} ${x} ${base - h - 38} C ${x + 2} ${base - h - 32} ${x + 8} ${base - h - 20} ${x + 6} ${base - h - 6} Z`} fill={`url(#${c.uid}-flame)`} />
              </g>
            );
          })}
      </Svg>
    </>
  );
}

function Lohri({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.9} bottom={1250} />}
      <Svg c={c}>
        {c.show.rings && (
          <>
            <Sparkles c={c} count={c.n * 26} color="#FFFFFF" top={0} bottom={vy(c, 400)} />
            {along(c, c.SW / 2).map((x, k) => (
              <g key={k}>
                <path d={`M ${x - 90} ${c.SH - 110} L ${x + 60} ${c.SH - 160} M ${x + 90} ${c.SH - 110} L ${x - 60} ${c.SH - 160} M ${x - 40} ${c.SH - 110} L ${x + 20} ${c.SH - 175}`} stroke="#78350F" strokeWidth={14} strokeLinecap="round" />
                <Flame x={x} y={c.SH - 140} s={1.2} />
              </g>
            ))}
          </>
        )}
        {c.show.wave &&
          Array.from({ length: c.n * 50 }, (_, k) => {
            const x0 = (Math.floor(k / 25) + 0.5) * (c.SW / 2) + (rnd(c.seed, k + 3) - 0.5) * 260;
            const y0 = c.SH - 280 - rnd(c.seed, k + 13) * 600;
            return <circle key={k} cx={x0} cy={y0} r={2 + rnd(c.seed, k + 23) * 3} fill={k % 3 ? "#FB923C" : "#FDE68A"} opacity={0.35 + rnd(c.seed, k + 33) * 0.6} />;
          })}
      </Svg>
    </>
  );
}

export const FESTIVE_DECOR: Record<string, (p: { c: DecorCtx }) => ReactNode> = {
  diwali: Diwali,
  holi: Holi,
  christmas: Christmas,
  newyear: NewYear,
  eidfitr: EidFitr,
  eidadha: EidAdha,
  independence: Independence,
  republic: Republic,
  ganesh: Ganesh,
  navratri: Navratri,
  dussehra: Dussehra,
  durgapuja: DurgaPuja,
  rakhi: Rakhi,
  onam: Onam,
  pongal: Pongal,
  janmashtami: Janmashtami,
  gurpurab: Gurpurab,
  lohri: Lohri,
};
