"use client";

import type { ReactNode } from "react";
import { FONT_DISPLAY } from "@/components/social/parts";

/**
 * Background designs for the carousel panorama, all in the website's colours (teal, sky, mint,
 * ink). Every layer is drawn across the full panorama (slide width × N), so whatever crosses a
 * slide edge continues seamlessly into the next exported image.
 *
 * Each template has three switchable layers (Design tab): glow (soft light), pattern (shapes &
 * textures) and line (the connecting line or stripes).
 */

import { darkAt, type DecorCtx, type DecorId, Glows, layer, LineGradient, MINT, pathOf, rgba, rnd, SKY, SKY6, slideAt, Svg, TEAL, TEAL6, vy } from "@/components/social/decor-kit";
export type { DecorCtx, DecorId } from "@/components/social/decor-kit";
import { MORE_DECOR } from "@/components/social/decor-more";
import { FESTIVE_DECOR } from "@/components/social/decor-festive";

/* ------------------------------------------------------------------ */
/* 1 · Flow (the original)                                              */
/* ------------------------------------------------------------------ */

function Flow({ c }: { c: DecorCtx }) {
  const waveY = c.SH - 200;
  const yAt = (x: number) => waveY + 46 * Math.sin(x / 520 + c.seed) + 18 * Math.sin(x / 190);
  return (
    <>
      {c.show.glows && <Glows c={c} />}
      {c.show.rings &&
        Array.from({ length: c.n }, (_, k) => k)
          .filter((k) => k % 2 === 1)
          .map((k) => (
            <div
              key={`r${k}`}
              style={{
                ...layer,
                left: k * c.SW - 280,
                top: vy(c, 180 + 160 * Math.sin(k + c.seed)),
                width: 560,
                height: 560,
                borderRadius: "50%",
                border: `2px solid ${c.dk(k) ? "rgba(45,212,191,0.16)" : "rgba(13,148,136,0.12)"}`,
              }}
            />
          ))}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-flow`} c={c} />
          </defs>
          <path d={pathOf(c, yAt)} stroke={`url(#${c.uid}-flow)`} strokeWidth={4} strokeLinecap="round" />
          {Array.from({ length: Math.max(0, c.n - 1) }, (_, j) => {
            const x = (j + 1) * c.SW;
            const y = yAt(x);
            return (
              <g key={j}>
                <circle cx={x} cy={y} r={28} fill="rgba(45,212,191,0.22)" />
                <circle cx={x} cy={y} r={19} fill="rgba(45,212,191,0.18)" />
                <circle cx={x} cy={y} r={11} fill={c.dk(j + 1) ? "#0B1120" : "#FFFFFF"} stroke={TEAL} strokeWidth={5} />
              </g>
            );
          })}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 2 · Blueprint grid                                                   */
/* ------------------------------------------------------------------ */

function Grid({ c }: { c: DecorCtx }) {
  const minor = 54;
  const major = minor * 5;
  const y = c.SH - 170;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.7} />}
      {c.show.rings && (
        <Svg c={c}>
          <defs>
            {[
              ["l", TEAL6, 0.12, 0.22],
              ["d", TEAL, 0.13, 0.26],
            ].map(([k, col, a1, a2]) => (
              <g key={k as string}>
                <pattern id={`${c.uid}-gm${k}`} width={minor} height={minor} patternUnits="userSpaceOnUse">
                  <path d={`M ${minor} 0 L 0 0 0 ${minor}`} stroke={rgba(col as string, a1 as number)} strokeWidth={1} />
                </pattern>
                <pattern id={`${c.uid}-gM${k}`} width={major} height={major} patternUnits="userSpaceOnUse">
                  <path d={`M ${major} 0 L 0 0 0 ${major}`} stroke={rgba(col as string, a2 as number)} strokeWidth={1.5} />
                </pattern>
              </g>
            ))}
          </defs>
          {Array.from({ length: c.n }, (_, i) => {
            const k = c.dk(i) ? "d" : "l";
            return (
              <g key={i}>
                <rect x={i * c.SW} y={0} width={c.SW} height={c.SH} fill={`url(#${c.uid}-gm${k})`} />
                <rect x={i * c.SW} y={0} width={c.SW} height={c.SH} fill={`url(#${c.uid}-gM${k})`} />
              </g>
            );
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-grid`} c={c} />
          </defs>
          <rect x={0} y={y - 2} width={c.SW * c.n} height={4} fill={`url(#${c.uid}-grid)`} />
          {Array.from({ length: c.n + 1 }, (_, k) => (
            <g key={k} transform={`translate(${k * c.SW} ${y}) rotate(45)`}>
              <rect x={-13} y={-13} width={26} height={26} fill={c.dk(Math.min(k, c.n - 1)) ? "#0B1120" : "#FFFFFF"} stroke={TEAL} strokeWidth={4} />
            </g>
          ))}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 3 · Aurora                                                           */
/* ------------------------------------------------------------------ */

function Aurora({ c }: { c: DecorCtx }) {
  const cols = [TEAL, SKY, MINT];
  const yAt = (x: number) => vy(c, 930) + 110 * Math.sin(x / 700 + c.seed) + 30 * Math.sin(x / 260);
  return (
    <>
      {c.show.glows &&
        c.glow > 0 &&
        Array.from({ length: c.n * 2 + 2 }, (_, k) => {
          const cx = (k * c.SW) / 2 + (rnd(c.seed, k) - 0.5) * 300;
          const cy = vy(c, 200 + rnd(c.seed, k + 50) * 900);
          const d = darkAt(c, cx);
          const a = Math.min(0.7, (d ? 0.36 : 0.3) * c.glow);
          const col = cols[k % 3];
          return (
            <div
              key={k}
              style={{
                ...layer,
                left: cx - 720,
                top: cy - 430,
                width: 1440,
                height: 860,
                borderRadius: "50%",
                backgroundImage: `radial-gradient(ellipse at center, ${rgba(col, a)} 0%, ${rgba(col, a * 0.4)} 35%, ${rgba(col, 0)} 68%)`,
              }}
            />
          );
        })}
      {c.show.rings && (
        <Svg c={c}>
          {Array.from({ length: c.n * 7 }, (_, k) => {
            const x = rnd(c.seed, k + 100) * c.SW * c.n;
            const y = vy(c, 80 + rnd(c.seed, k + 200) * 1100);
            const r = 6 + rnd(c.seed, k + 300) * 12;
            const col = darkAt(c, x) ? "#FFFFFF" : TEAL6;
            return <path key={k} d={`M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} Q ${x} ${y} ${x} ${y + r} Q ${x} ${y} ${x - r} ${y} Q ${x} ${y} ${x} ${y - r} Z`} fill={rgba(col, 0.45)} />;
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-au`} c={c} />
          </defs>
          <path d={pathOf(c, yAt)} stroke={`url(#${c.uid}-au)`} strokeOpacity={0.2} strokeWidth={170} strokeLinecap="round" />
          <path d={pathOf(c, yAt)} stroke={`url(#${c.uid}-au)`} strokeOpacity={0.7} strokeWidth={2.5} />
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 4 · Dot matrix                                                       */
/* ------------------------------------------------------------------ */

function Dots({ c }: { c: DecorCtx }) {
  const gap = 34;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      {c.show.rings && (
        <Svg c={c}>
          <defs>
            <pattern id={`${c.uid}-dl`} width={gap} height={gap} patternUnits="userSpaceOnUse">
              <circle cx={gap / 2} cy={gap / 2} r={2.6} fill={rgba(TEAL6, 0.28)} />
            </pattern>
            <pattern id={`${c.uid}-dd`} width={gap} height={gap} patternUnits="userSpaceOnUse">
              <circle cx={gap / 2} cy={gap / 2} r={2.6} fill={rgba(TEAL, 0.32)} />
            </pattern>
            <linearGradient id={`${c.uid}-dfade`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#fff" stopOpacity={1} />
              <stop offset="0.45" stopColor="#fff" stopOpacity={0.3} />
              <stop offset="0.75" stopColor="#fff" stopOpacity={0.3} />
              <stop offset="1" stopColor="#fff" stopOpacity={0.9} />
            </linearGradient>
            <mask id={`${c.uid}-dmask`}>
              <rect x={0} y={0} width={c.SW * c.n} height={c.SH} fill={`url(#${c.uid}-dfade)`} />
            </mask>
          </defs>
          <g mask={`url(#${c.uid}-dmask)`}>
            {Array.from({ length: c.n }, (_, i) => (
              <rect key={i} x={i * c.SW} y={0} width={c.SW} height={c.SH} fill={`url(#${c.uid}-${c.dk(i) ? "dd" : "dl"})`} />
            ))}
          </g>
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-dline`} c={c} />
          </defs>
          {Array.from({ length: c.n + 1 }, (_, k) =>
            [-46, 0, 46].map((o, j) => (
              <line
                key={`${k}-${j}`}
                x1={k * c.SW + o - 300}
                y1={c.SH + 20}
                x2={k * c.SW + o + 300}
                y2={-20}
                stroke={`url(#${c.uid}-dline)`}
                strokeOpacity={j === 1 ? 0.55 : 0.25}
                strokeWidth={j === 1 ? 4 : 2}
              />
            )),
          )}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 5 · Ribbon                                                           */
/* ------------------------------------------------------------------ */

function Ribbon({ c }: { c: DecorCtx }) {
  const y1 = (x: number) => vy(c, 1010) + 70 * Math.sin(x / 620 + c.seed);
  const y2 = (x: number) => y1(x) + 80 + 45 * Math.sin(x / 380 + c.seed * 2);
  const W = c.SW * c.n;
  let area = "";
  for (let x = 0; x <= W + 30; x += 30) area += `${x ? " L " : "M "}${x} ${y1(x).toFixed(1)}`;
  for (let x = Math.ceil((W + 30) / 30) * 30; x >= 0; x -= 30) area += ` L ${x} ${y2(x).toFixed(1)}`;
  area += " Z";
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.8} bottom={900} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-rb`} c={c} />
          </defs>
          <path d={area} fill={`url(#${c.uid}-rb)`} fillOpacity={0.22} />
          <path d={pathOf(c, y1)} stroke={`url(#${c.uid}-rb)`} strokeWidth={3.5} />
          <path d={pathOf(c, y2)} stroke={`url(#${c.uid}-rb)`} strokeOpacity={0.45} strokeWidth={1.5} />
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {Array.from({ length: c.n + 1 }, (_, k) => {
            const x = k * c.SW;
            const y = y1(x);
            return (
              <g key={k}>
                <circle cx={x} cy={y} r={46} stroke={rgba(TEAL, 0.35)} strokeWidth={2} />
                <circle cx={x} cy={y} r={9} fill={TEAL} />
              </g>
            );
          })}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 6 · Circuit                                                          */
/* ------------------------------------------------------------------ */

function Circuit({ c }: { c: DecorCtx }) {
  const W = c.SW * c.n;
  const step = 150;
  const lanes = [vy(c, 54), vy(c, 104), c.SH - 236, c.SH - 176];
  const traces = lanes.map((y0, li) => {
    let y = y0;
    let d = `M -20 ${y}`;
    const nodes: [number, number][] = [];
    for (let x = 0; x < W + step; x += step) {
      const r = rnd(c.seed, li * 997 + x);
      if (r > 0.62) {
        const dy = (r > 0.81 ? 1 : -1) * 26 * (li % 2 ? 1 : -1);
        const ny = Math.min(Math.max(y + dy, y0 - 40), y0 + 40);
        d += ` L ${x} ${y} L ${x + Math.abs(ny - y)} ${ny}`;
        nodes.push([x, y]);
        y = ny;
      }
    }
    d += ` L ${W + 20} ${y}`;
    return { d, nodes };
  });
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.55} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-ci`} c={c} />
          </defs>
          {traces.map((t, i) => (
            <path key={i} d={t.d} stroke={`url(#${c.uid}-ci)`} strokeOpacity={i % 2 ? 0.6 : 0.95} strokeWidth={i % 2 ? 2 : 3.5} strokeLinejoin="round" />
          ))}
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {traces.flatMap((t, i) =>
            t.nodes.map(([x, y], j) => (
              <circle key={`${i}-${j}`} cx={x} cy={y} r={i % 2 ? 4 : 6} fill={darkAt(c, x) ? "#0B1120" : "#FFFFFF"} stroke={TEAL} strokeWidth={2.5} />
            )),
          )}
          {Array.from({ length: c.n + 1 }, (_, k) => (
            <rect key={k} x={k * c.SW - 16} y={lanes[2] + 20} width={32} height={32} rx={6} fill={rgba(TEAL, 0.14)} stroke={rgba(TEAL, 0.6)} strokeWidth={2} />
          ))}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 7 · Waves                                                            */
/* ------------------------------------------------------------------ */

function Waves({ c }: { c: DecorCtx }) {
  const lines = Array.from({ length: 6 }, (_, k) => ({
    y: (x: number) => c.SH - 330 + k * 32 + (22 + k * 6) * Math.sin(x / (420 + k * 70) + c.seed + k * 0.8),
    o: 0.32 + k * 0.12,
    w: 2 + k * 0.5,
  }));
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.85} bottom={1080} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-wv`} c={c} />
          </defs>
          {lines.map((l, k) => (
            <path key={k} d={pathOf(c, l.y)} stroke={`url(#${c.uid}-wv)`} strokeOpacity={l.o} strokeWidth={l.w} />
          ))}
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {Array.from({ length: c.n + 1 }, (_, k) => {
            const x = k * c.SW;
            const y = lines[5].y(x);
            return <circle key={k} cx={x} cy={y} r={8} fill={c.mono ? "rgba(255,255,255,0.25)" : c.dk(Math.min(k, c.n - 1)) ? "#0B1120" : "#FFFFFF"} stroke={c.mono ?? TEAL} strokeWidth={4} />;
          })}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 8 · Geometric (the logo's diamond)                                   */
/* ------------------------------------------------------------------ */

function Shapes({ c }: { c: DecorCtx }) {
  const pts = Array.from({ length: c.n + 1 }, (_, k) => [k * c.SW + (rnd(c.seed, k) - 0.5) * 120, vy(c, 260 + rnd(c.seed, k + 40) * 760)] as const);
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-sh`} c={c} />
          </defs>
          <path d={pts.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ")} stroke={`url(#${c.uid}-sh)`} strokeOpacity={0.55} strokeWidth={2.5} strokeDasharray="10 14" />
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          <defs>
            <linearGradient id={`${c.uid}-shf`} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#68DCE1" />
              <stop offset="1" stopColor={MINT} />
            </linearGradient>
          </defs>
          {pts.map(([x, y], k) => {
            const d = c.dk(Math.min(slideAt(c, x), c.n - 1));
            const big = 150 + rnd(c.seed, k + 7) * 120;
            return (
              <g key={k}>
                <rect x={x - big} y={y - big} width={big * 2} height={big * 2} transform={`rotate(45 ${x} ${y})`} stroke={d ? rgba(TEAL, 0.32) : rgba(TEAL6, 0.26)} strokeWidth={3.5} />
                <rect x={x - 22} y={y - 22} width={44} height={44} transform={`rotate(45 ${x} ${y})`} fill={`url(#${c.uid}-shf)`} />
              </g>
            );
          })}
          {Array.from({ length: c.n }, (_, i) => (
            <circle key={`c${i}`} cx={i * c.SW + c.SW * 0.82} cy={vy(c, 150)} r={170} stroke={c.dk(i) ? rgba(SKY, 0.18) : rgba(SKY6, 0.12)} strokeWidth={2} />
          ))}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 9 · Diagonal stripes                                                 */
/* ------------------------------------------------------------------ */

function Stripes({ c }: { c: DecorCtx }) {
  const H = c.SH;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      {c.show.rings && (
        <Svg c={c}>
          <defs>
            <linearGradient id={`${c.uid}-stb`} x1="0" y1="1" x2="1" y2="0">
              <stop stopColor={TEAL} stopOpacity={0.24} />
              <stop offset="1" stopColor={SKY} stopOpacity={0.12} />
            </linearGradient>
          </defs>
          {Array.from({ length: c.n + 1 }, (_, k) => {
            const x = k * c.SW;
            return (
              <g key={k}>
                <polygon points={`${x - 520},${H} ${x - 250},${H} ${x + 330},0 ${x + 60},0`} fill={`url(#${c.uid}-stb)`} />
                <polygon points={`${x - 200},${H} ${x - 150},${H} ${x + 430},0 ${x + 380},0`} fill={`url(#${c.uid}-stb)`} />
              </g>
            );
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-stl`} c={c} />
          </defs>
          {Array.from({ length: c.n + 1 }, (_, k) => {
            const x = k * c.SW;
            return [0, 14, 28].map((o) => <line key={`${k}-${o}`} x1={x - 250 + o} y1={H} x2={x + 330 + o} y2={0} stroke={`url(#${c.uid}-stl)`} strokeOpacity={0.5 - o / 80} strokeWidth={2} />);
          })}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 10 · Minimal                                                         */
/* ------------------------------------------------------------------ */

function Minimal({ c }: { c: DecorCtx }) {
  const pad2 = (n: number) => String(n).padStart(2, "0");
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.3} />}
      {c.show.rings &&
        Array.from({ length: c.n }, (_, i) => (
          <div
            key={i}
            style={{
              ...layer,
              left: i * c.SW + c.SW - 60,
              top: c.SH - 150,
              transform: "translate(-100%, -100%)",
              fontFamily: FONT_DISPLAY,
              fontWeight: 600,
              fontSize: Math.round(c.SH * 0.27),
              lineHeight: 1,
              letterSpacing: "-0.05em",
              color: c.dk(i) ? "rgba(255,255,255,0.08)" : "rgba(11,17,31,0.07)",
            }}
          >
            {pad2(i + 1)}
          </div>
        ))}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-mn`} c={c} />
          </defs>
          <rect x={0} y={54} width={c.SW * c.n} height={3} fill={`url(#${c.uid}-mn)`} />
          {Array.from({ length: c.n + 1 }, (_, k) => (
            <rect key={k} x={k * c.SW - 2} y={44} width={4} height={23} rx={2} fill={TEAL} />
          ))}
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 11 · Spotlight                                                       */
/* ------------------------------------------------------------------ */

function Spotlight({ c }: { c: DecorCtx }) {
  const horizon = c.SH - 215;
  return (
    <>
      {c.show.glows && c.glow > 0 && (
        <Svg c={c}>
          <defs>
            <linearGradient id={`${c.uid}-beam`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={TEAL} stopOpacity={0.24} />
              <stop offset="0.7" stopColor={SKY} stopOpacity={0.05} />
              <stop offset="1" stopColor={SKY} stopOpacity={0} />
            </linearGradient>
          </defs>
          {Array.from({ length: c.n + 1 }, (_, k) => {
            const x = k * c.SW + (rnd(c.seed, k) - 0.5) * 160;
            return <polygon key={k} points={`${x - 40},-10 ${x + 40},-10 ${x + 520},${c.SH} ${x - 520},${c.SH}`} fill={`url(#${c.uid}-beam)`} />;
          })}
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {Array.from({ length: c.n * 26 }, (_, k) => {
            const x = rnd(c.seed, k + 400) * c.SW * c.n;
            const y = rnd(c.seed, k + 900) * c.SH * 0.8;
            const col = darkAt(c, x) ? "#FFFFFF" : TEAL6;
            return <circle key={k} cx={x} cy={y} r={1.2 + rnd(c.seed, k + 1300) * 2.2} fill={rgba(col, 0.25 + rnd(c.seed, k + 1700) * 0.35)} />;
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-hz`} c={c} />
            <radialGradient id={`${c.uid}-hzg`}>
              <stop stopColor={TEAL} stopOpacity={0.45} />
              <stop offset="1" stopColor={TEAL} stopOpacity={0} />
            </radialGradient>
          </defs>
          {Array.from({ length: c.n + 1 }, (_, k) => (
            <ellipse key={k} cx={k * c.SW} cy={horizon} rx={260} ry={46} fill={`url(#${c.uid}-hzg)`} />
          ))}
          <rect x={0} y={horizon - 1.5} width={c.SW * c.n} height={3} fill={`url(#${c.uid}-hz)`} />
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* 12 · Blocks (neo-brutalist)                                          */
/* ------------------------------------------------------------------ */

function Blocks({ c }: { c: DecorCtx }) {
  const INK = "#0B111F";
  const base = c.SH - 168;
  return (
    <>
      {c.show.rings && (
        <Svg c={c}>
          {Array.from({ length: c.n + 1 }, (_, k) => {
            const x = k * c.SW;
            const up = k % 2 === 0;
            const cy = up ? vy(c, 60) : vy(c, 1060);
            return (
              <g key={k}>
                <circle cx={x + 6} cy={cy + 6} r={150} fill={INK} />
                <circle cx={x} cy={cy} r={150} fill={up ? TEAL : SKY} stroke={INK} strokeWidth={4} />
                <rect x={x - 70 + (up ? 230 : -260)} y={up ? vy(c, 250) : vy(c, 880)} width={56} height={56} fill={MINT} stroke={INK} strokeWidth={4} transform={`rotate(12 ${x} ${vy(c, 500)})`} />
              </g>
            );
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <rect x={0} y={base - 3} width={c.SW * c.n} height={6} fill={INK} />
          {Array.from({ length: c.n + 1 }, (_, k) => (
            <rect key={k} x={k * c.SW - 14} y={base - 14} width={28} height={28} fill={k % 2 ? SKY : TEAL} stroke={INK} strokeWidth={4} />
          ))}
        </Svg>
      )}
    </>
  );
}

const DECOR: Record<DecorId, (p: { c: DecorCtx }) => ReactNode> = {
  ...MORE_DECOR,
  ...FESTIVE_DECOR,
  flow: Flow,
  grid: Grid,
  aurora: Aurora,
  dots: Dots,
  ribbon: Ribbon,
  circuit: Circuit,
  waves: Waves,
  shapes: Shapes,
  stripes: Stripes,
  minimal: Minimal,
  spotlight: Spotlight,
  blocks: Blocks,
};

/** All background layers of a template, drawn across the whole panorama. */
export function Decor({ decor, c }: { decor: DecorId; c: DecorCtx }) {
  const D = DECOR[decor] ?? Flow;
  return <D c={c} />;
}
