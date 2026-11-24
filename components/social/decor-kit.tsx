"use client";

import type { ReactNode } from "react";

/** Shared drawing helpers for the carousel background designs (templates.tsx, decor-more.tsx). */

export const TEAL = "#2DD4BF";
export const SKY = "#38BDF8";
export const MINT = "#77E9AE";
export const TEAL6 = "#0D9488";
export const SKY6 = "#0284C7";
export const DEEP = "#0F766E";

export type DecorCtx = {
  n: number;
  /** Slide width and height. */
  SW: number;
  SH: number;
  seed: number;
  dk: (i: number) => boolean;
  show: { glows: boolean; rings: boolean; wave: boolean };
  uid: string;
  /** Draw lines and glows in one colour (white on bold backgrounds). */
  mono?: string;
  /** Glow strength (0 = none). */
  glow: number;
};

/** Name of a background design (see templates.tsx and decor-more.tsx). */
export type DecorId = string;

export const rgba = (hex: string, a: number) => {
  const h = hex.replace("#", "");
  return `rgba(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}, ${a})`;
};
/** Repeatable pseudo-random number in [0, 1) for this post. */
export const rnd = (seed: number, i: number) => {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
export const vy = (c: DecorCtx, y: number) => (y * c.SH) / 1350;
export const slideAt = (c: DecorCtx, x: number) => Math.max(0, Math.min(c.n - 1, Math.floor(x / c.SW)));
export const darkAt = (c: DecorCtx, x: number) => c.dk(slideAt(c, x));

export const layer = { position: "absolute" as const, left: 0, top: 0, pointerEvents: "none" as const };

export function Svg({ c, children }: { c: DecorCtx; children: ReactNode }) {
  const W = c.SW * c.n;
  return (
    <svg width={W} height={c.SH} viewBox={`0 0 ${W} ${c.SH}`} fill="none" style={layer} aria-hidden>
      {children}
    </svg>
  );
}

/** Horizontal teal → sky → mint gradient spanning the whole panorama. */
export function LineGradient({ id, c, opacity = 1 }: { id: string; c: DecorCtx; opacity?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={c.SW * c.n} y2="0" gradientUnits="userSpaceOnUse">
      <stop stopColor={c.mono ?? TEAL} stopOpacity={opacity} />
      <stop offset="0.5" stopColor={c.mono ?? SKY} stopOpacity={opacity} />
      <stop offset="1" stopColor={c.mono ?? MINT} stopOpacity={opacity} />
    </linearGradient>
  );
}

export function pathOf(c: DecorCtx, y: (x: number) => number, step = 30) {
  const W = c.SW * c.n;
  let d = "";
  for (let x = 0; x <= W + step; x += step) d += `${x ? " L " : "M "}${x} ${y(x).toFixed(1)}`;
  return d;
}

/** Soft radial light straddling the slide edges. */
export function Glows({ c, strength = 1, top = 60, bottom = 980 }: { c: DecorCtx; strength?: number; top?: number; bottom?: number }) {
  if (c.glow <= 0) return null;
  return (
    <>
      {Array.from({ length: c.n + 1 }, (_, k) => {
        const d = c.dk(Math.min(k, c.n - 1));
        const color = c.mono ?? (d ? (k % 2 ? DEEP : SKY6) : k % 2 ? TEAL : SKY);
        const alpha = Math.min(0.9, (c.mono ? 0.16 : d ? (k % 2 ? 0.6 : 0.32) : 0.24) * strength * c.glow);
        const size = 1160;
        const cx = k * c.SW + 140 * Math.sin(k * 1.7 + c.seed);
        const cy = vy(c, k % 2 ? bottom : top);
        return (
          <div
            key={`g${k}`}
            style={{
              ...layer,
              left: cx - size / 2,
              top: cy - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              backgroundImage: `radial-gradient(circle, ${rgba(color, alpha)} 0%, ${rgba(color, alpha * 0.45)} 30%, ${rgba(color, 0)} 66%)`,
            }}
          />
        );
      })}
    </>
  );
}

