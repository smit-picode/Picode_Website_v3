"use client";

import type { ReactNode } from "react";
import { FONT_BODY, FONT_DISPLAY } from "@/components/social/parts";
import { darkAt, Glows, LineGradient, MINT, pathOf, rgba, rnd, SKY, Svg, TEAL, TEAL6, vy, type DecorCtx } from "@/components/social/decor-kit";

/**
 * More background designs: tech illustrations (devices, servers, databases, clouds, code…) and
 * creative shapes. Like the originals, everything is drawn across the whole panorama, so objects
 * that straddle a slide edge continue seamlessly into the next exported image.
 *
 * Layers: c.show.rings = objects & patterns, c.show.wave = connecting lines, c.show.glows = glow.
 */

const INK = "#0B111F";

/* ------------------------------------------------------------------ */
/* Colours                                                              */
/* ------------------------------------------------------------------ */

/** Line colour for objects at x (brighter on dark slides; one colour on bold backgrounds). */
const ln = (c: DecorCtx, x: number, a = 1) => (c.mono ? rgba(c.mono, Math.min(1, 0.7 * a)) : darkAt(c, x) ? rgba(TEAL, Math.min(1, 0.78 * a)) : rgba(TEAL6, Math.min(1, 0.72 * a)));
/** Soft fill for objects at x. */
const fl = (c: DecorCtx, x: number, a = 1) => (c.mono ? rgba(c.mono, 0.16 * a) : darkAt(c, x) ? rgba(TEAL, 0.14 * a) : rgba(TEAL, 0.18 * a));
const accentAt = (c: DecorCtx, k: number) => (c.mono ? c.mono : [TEAL, SKY, MINT][k % 3]);
/** Positions of the slide edges (0 … n). */
const edges = (c: DecorCtx) => Array.from({ length: c.n + 1 }, (_, k) => k * c.SW);
const topY = (c: DecorCtx) => vy(c, 150);
const botY = (c: DecorCtx) => c.SH - 330;

/* ------------------------------------------------------------------ */
/* Line-art illustrations (drawn in a 100×100 box)                      */
/* ------------------------------------------------------------------ */

export type IconKind =
  | "laptop"
  | "monitor"
  | "phone"
  | "tablet"
  | "server"
  | "database"
  | "cloud"
  | "code"
  | "terminal"
  | "gear"
  | "chip"
  | "chart"
  | "shield"
  | "lock"
  | "rocket"
  | "chat"
  | "doc"
  | "bulb"
  | "globe"
  | "robot";

function gearPath(teeth: number, r1: number, r2: number) {
  let d = "";
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts = [
      [a - step * 0.25, r1],
      [a - step * 0.15, r2],
      [a + step * 0.15, r2],
      [a + step * 0.25, r1],
    ];
    for (const [ang, r] of pts) d += `${d ? " L " : "M "}${(50 + r * Math.cos(ang)).toFixed(2)} ${(50 + r * Math.sin(ang)).toFixed(2)}`;
  }
  return d + " Z";
}

export function Icon({ kind, x, y, size, stroke, fill = "none", accent, sw = 3, rotate = 0 }: { kind: IconKind; x: number; y: number; size: number; stroke: string; fill?: string; accent?: string; sw?: number; rotate?: number }) {
  const s = size / 100;
  const p = { stroke, strokeWidth: sw / s, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const f = { ...p, fill };
  const a = accent ?? stroke;
  let body: ReactNode = null;
  switch (kind) {
    case "laptop":
      body = (
        <>
          <rect x={14} y={14} width={72} height={52} rx={5} {...f} />
          <rect x={20} y={20} width={60} height={40} rx={2} {...p} />
          <path d="M26 30 H52 M26 38 H66 M26 46 H44" {...p} stroke={a} />
          <path d="M4 72 H96 L90 82 H10 Z" {...f} />
        </>
      );
      break;
    case "monitor":
      body = (
        <>
          <rect x={6} y={8} width={88} height={58} rx={5} {...f} />
          <path d="M18 22 H46 M18 32 H70 M18 42 H58" {...p} stroke={a} />
          <rect x={58} y={20} width={24} height={14} rx={2} {...p} />
          <path d="M50 66 V80 M32 84 H68" {...p} />
        </>
      );
      break;
    case "phone":
      body = (
        <>
          <rect x={28} y={4} width={44} height={92} rx={9} {...f} />
          <path d="M44 11 H56" {...p} />
          {[0, 1, 2].map((r) => [0, 1, 2].map((q) => <rect key={`${r}${q}`} x={34 + q * 11} y={20 + r * 13} width={8} height={8} rx={2} {...p} stroke={q === r ? a : stroke} />))}
          <path d="M36 64 H64 M36 72 H56" {...p} />
          <circle cx={50} cy={87} r={3} {...p} />
        </>
      );
      break;
    case "tablet":
      body = (
        <>
          <rect x={12} y={6} width={76} height={88} rx={8} {...f} />
          <rect x={19} y={14} width={62} height={66} rx={2} {...p} />
          <path d="M26 26 L40 40 L52 30 L72 52" {...p} stroke={a} />
          <circle cx={50} cy={87} r={2.5} {...p} />
        </>
      );
      break;
    case "server":
      body = (
        <>
          {[8, 36, 64].map((yy, i) => (
            <g key={yy}>
              <rect x={10} y={yy} width={80} height={24} rx={4} {...f} />
              <circle cx={22} cy={yy + 12} r={3.5} fill={i === 1 ? a : stroke} stroke="none" />
              <circle cx={33} cy={yy + 12} r={3.5} fill={a} stroke="none" opacity={0.7} />
              <path d={`M50 ${yy + 8} H80 M50 ${yy + 16} H72`} {...p} />
            </g>
          ))}
        </>
      );
      break;
    case "database":
      body = (
        <>
          <path d="M16 18 V82 A34 10 0 0 0 84 82 V18" {...f} />
          <ellipse cx={50} cy={18} rx={34} ry={10} {...f} />
          <path d="M16 40 A34 10 0 0 0 84 40 M16 61 A34 10 0 0 0 84 61" {...p} />
          <circle cx={72} cy={52} r={3} fill={a} stroke="none" />
          <circle cx={72} cy={73} r={3} fill={a} stroke="none" />
        </>
      );
      break;
    case "cloud":
      body = (
        <>
          <path d="M26 76 H74 A18 18 0 0 0 73 40 A24 24 0 0 0 27 45 A15.5 15.5 0 0 0 26 76 Z" {...f} />
          <path d="M50 68 V48 M41 56 L50 47 L59 56" {...p} stroke={a} />
        </>
      );
      break;
    case "code":
      body = (
        <>
          <rect x={6} y={12} width={88} height={76} rx={6} {...f} />
          <path d="M6 26 H94" {...p} />
          {[14, 22, 30].map((cx, i) => (
            <circle key={cx} cx={cx} cy={19} r={2.4} fill={i === 0 ? a : stroke} stroke="none" />
          ))}
          <path d="M38 46 L28 57 L38 68 M62 46 L72 57 L62 68 M54 42 L46 72" {...p} stroke={a} />
          <path d="M16 80 H40 M46 80 H60" {...p} />
        </>
      );
      break;
    case "terminal":
      body = (
        <>
          <rect x={6} y={14} width={88} height={72} rx={6} {...f} />
          <path d="M6 28 H94" {...p} />
          <path d="M18 44 L28 52 L18 60" {...p} stroke={a} />
          <path d="M34 60 H54 M18 72 H70" {...p} />
          <rect x={58} y={55} width={7} height={9} fill={a} stroke="none" />
        </>
      );
      break;
    case "gear":
      body = (
        <>
          <path d={gearPath(10, 36, 46)} {...f} />
          <circle cx={50} cy={50} r={14} {...p} stroke={a} />
        </>
      );
      break;
    case "chip":
      body = (
        <>
          <rect x={24} y={24} width={52} height={52} rx={5} {...f} />
          <rect x={36} y={36} width={28} height={28} rx={3} {...p} stroke={a} />
          {[32, 44, 56, 68].map((v) => (
            <g key={v}>
              <path d={`M${v} 24 V10 M${v} 76 V90 M24 ${v} H10 M76 ${v} H90`} {...p} />
            </g>
          ))}
        </>
      );
      break;
    case "chart":
      body = (
        <>
          <path d="M10 90 V10 M10 90 H92" {...p} />
          {[
            [20, 58],
            [38, 42],
            [56, 50],
            [74, 24],
          ].map(([xx, yy]) => (
            <rect key={xx} x={xx} y={yy} width={11} height={90 - yy} rx={2} {...f} />
          ))}
          <path d="M18 50 L38 34 L56 42 L84 14" {...p} stroke={a} />
          <circle cx={84} cy={14} r={4} fill={a} stroke="none" />
        </>
      );
      break;
    case "shield":
      body = (
        <>
          <path d="M50 6 L86 20 V48 C86 70 70 84 50 94 C30 84 14 70 14 48 V20 Z" {...f} />
          <path d="M34 50 L46 62 L68 38" {...p} stroke={a} />
        </>
      );
      break;
    case "lock":
      body = (
        <>
          <path d="M32 44 V32 A18 18 0 0 1 68 32 V44" {...p} />
          <rect x={20} y={44} width={60} height={46} rx={7} {...f} />
          <circle cx={50} cy={63} r={5} {...p} stroke={a} />
          <path d="M50 68 V77" {...p} stroke={a} />
        </>
      );
      break;
    case "rocket":
      body = (
        <>
          <path d="M50 6 C66 20 70 44 64 70 H36 C30 44 34 20 50 6 Z" {...f} />
          <circle cx={50} cy={36} r={8} {...p} stroke={a} />
          <path d="M36 56 L22 76 L36 72 M64 56 L78 76 L64 72" {...p} />
          <path d="M43 74 L50 94 L57 74" {...p} stroke={a} />
        </>
      );
      break;
    case "chat":
      body = (
        <>
          <path d="M10 14 H90 V66 H46 L28 84 V66 H10 Z" {...f} />
          <circle cx={34} cy={40} r={4} fill={a} stroke="none" />
          <circle cx={50} cy={40} r={4} fill={stroke} stroke="none" />
          <circle cx={66} cy={40} r={4} fill={stroke} stroke="none" opacity={0.6} />
        </>
      );
      break;
    case "doc":
      body = (
        <>
          <path d="M20 6 H64 L82 24 V94 H20 Z" {...f} />
          <path d="M64 6 V24 H82" {...p} />
          <path d="M30 40 H70 M30 52 H70 M30 64 H58 M30 76 H64" {...p} stroke={a} />
        </>
      );
      break;
    case "bulb":
      body = (
        <>
          <path d="M50 8 A28 28 0 0 1 66 60 V70 H34 V60 A28 28 0 0 1 50 8 Z" {...f} />
          <path d="M38 80 H62 M42 90 H58" {...p} />
          <path d="M44 48 L50 38 L56 48" {...p} stroke={a} />
        </>
      );
      break;
    case "globe":
      body = (
        <>
          <circle cx={50} cy={50} r={40} {...f} />
          <ellipse cx={50} cy={50} rx={17} ry={40} {...p} stroke={a} />
          <path d="M12 38 H88 M12 62 H88 M50 10 V90" {...p} />
        </>
      );
      break;
    case "robot":
      body = (
        <>
          <path d="M50 10 V22" {...p} />
          <circle cx={50} cy={8} r={4} fill={a} stroke="none" />
          <rect x={18} y={22} width={64} height={52} rx={12} {...f} />
          <circle cx={37} cy={46} r={6} {...p} stroke={a} />
          <circle cx={63} cy={46} r={6} {...p} stroke={a} />
          <path d="M38 62 H62 M8 42 V56 M92 42 V56" {...p} />
        </>
      );
      break;
  }
  return <g transform={`translate(${x - size / 2} ${y - size / 2}) rotate(${rotate} ${size / 2} ${size / 2}) scale(${s})`}>{body}</g>;
}

/** A row of objects on the slide edges, alternating top and bottom so they stay clear of the text. */
function EdgeObjects({ c, kinds, size = 280, rotate = 0 }: { c: DecorCtx; kinds: IconKind[]; size?: number; rotate?: number }) {
  return (
    <>
      {edges(c).map((x, k) => {
        const up = k % 2 === 0;
        const y = up ? topY(c) + (rnd(c.seed, k) - 0.5) * 60 : botY(c) + (rnd(c.seed, k + 9) - 0.5) * 60;
        return <Icon key={k} kind={kinds[k % kinds.length]} x={x + (rnd(c.seed, k + 3) - 0.5) * 80} y={y} size={size} stroke={ln(c, x)} fill={fl(c, x)} accent={accentAt(c, k)} rotate={rotate ? (rnd(c.seed, k + 5) - 0.5) * rotate : 0} />;
      })}
    </>
  );
}

/** A dashed curve through the given points. */
function Dashed({ c, pts, id, opacity = 0.55, width = 3 }: { c: DecorCtx; pts: [number, number][]; id: string; opacity?: number; width?: number }) {
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    d += ` C ${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
  }
  return (
    <>
      <defs>
        <LineGradient id={id} c={c} />
      </defs>
      <path d={d} stroke={`url(#${id})`} strokeOpacity={opacity} strokeWidth={width} strokeDasharray="12 14" strokeLinecap="round" />
    </>
  );
}

const edgePts = (c: DecorCtx, dy = 0): [number, number][] => edges(c).map((x, k) => [x + (rnd(c.seed, k + 3) - 0.5) * 80, (k % 2 === 0 ? topY(c) : botY(c)) + dy]);

/* ------------------------------------------------------------------ */
/* Tech & devices                                                       */
/* ------------------------------------------------------------------ */

function Devices({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      {c.show.wave && (
        <Svg c={c}>
          <Dashed c={c} pts={edgePts(c)} id={`${c.uid}-dv`} />
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          <EdgeObjects c={c} kinds={["laptop", "phone", "monitor", "tablet"]} size={300} />
        </Svg>
      )}
    </>
  );
}

function Datacenter({ c }: { c: DecorCtx }) {
  const floor = c.SH - 150;
  const W = c.SW * c.n;
  const racks = Array.from({ length: c.n * 2 + 1 }, (_, k) => k * (c.SW / 2));
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.9} bottom={1150} />}
      {c.show.rings && (
        <Svg c={c}>
          {racks.map((x, k) => (
            <g key={k}>
              <Icon kind="server" x={x} y={floor - 130} size={200} stroke={ln(c, x)} fill={fl(c, x, 1.4)} accent={accentAt(c, k)} />
              {k % 2 === 0 && <Icon kind="server" x={x} y={floor - 310} size={200} stroke={ln(c, x, 0.7)} fill={fl(c, x)} accent={accentAt(c, k + 1)} />}
            </g>
          ))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-dc`} c={c} />
          </defs>
          <rect x={0} y={floor - 2} width={W} height={4} fill={`url(#${c.uid}-dc)`} opacity={0.7} />
          {racks.slice(0, -1).map((x, k) => (
            <path key={k} d={`M ${x + 40} ${floor - 230} Q ${x + c.SW / 4} ${floor - 330 - (k % 2) * 40} ${x + c.SW / 2 - 40} ${floor - 230}`} stroke={`url(#${c.uid}-dc)`} strokeOpacity={0.5} strokeWidth={2.5} />
          ))}
        </Svg>
      )}
    </>
  );
}

function Databases({ c }: { c: DecorCtx }) {
  const y = botY(c);
  const W = c.SW * c.n;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-db`} c={c} />
          </defs>
          <path d={`M -20 ${y} H ${W + 20}`} stroke={`url(#${c.uid}-db)`} strokeOpacity={0.45} strokeWidth={10} strokeLinecap="round" />
          {Array.from({ length: c.n * 6 }, (_, k) => {
            const x = (k + 0.5) * (c.SW / 6);
            return <rect key={k} x={x - 14} y={y - 6} width={28} height={12} rx={6} fill={accentAt(c, k)} opacity={0.9} />;
          })}
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => (
            <Icon key={k} kind="database" x={x} y={y - 10} size={220} stroke={ln(c, x)} fill={darkAt(c, x) ? "#0B1120" : "#FFFFFF"} accent={accentAt(c, k)} />
          ))}
          {edges(c).map((x, k) => (
            <Icon key={`d${k}`} kind="doc" x={x + c.SW * 0.5} y={topY(c) - 20} size={140} stroke={ln(c, x + c.SW * 0.5, 0.7)} fill={fl(c, x + c.SW * 0.5)} accent={accentAt(c, k + 1)} rotate={20} />
          ))}
        </Svg>
      )}
    </>
  );
}

function Clouds({ c }: { c: DecorCtx }) {
  const items = Array.from({ length: c.n * 2 + 1 }, (_, k) => ({ x: k * (c.SW / 2) + (rnd(c.seed, k) - 0.5) * 200, y: vy(c, 80 + rnd(c.seed, k + 20) * 160), s: 200 + rnd(c.seed, k + 40) * 180 }));
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.7} />}
      {c.show.rings && (
        <Svg c={c}>
          {items.map((it, k) => (
            <Icon key={k} kind="cloud" x={it.x} y={it.y} size={it.s} stroke={ln(c, it.x, 0.8)} fill={darkAt(c, it.x) ? rgba(SKY, 0.1) : "#FFFFFF"} accent={accentAt(c, k)} />
          ))}
          {edges(c).map((x, k) => (
            <Icon key={`p${k}`} kind={k % 2 ? "laptop" : "phone"} x={x} y={botY(c) + 40} size={170} stroke={ln(c, x, 0.8)} fill={fl(c, x)} accent={accentAt(c, k)} />
          ))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-cl`} c={c} />
          </defs>
          {edges(c).map((x, k) => {
            const target = items[Math.min(items.length - 1, k * 2)];
            return <path key={k} d={`M ${x} ${botY(c) - 50} C ${x} ${(botY(c) + target.y) / 2} ${target.x} ${(botY(c) + target.y) / 2} ${target.x} ${target.y + target.s * 0.3}`} stroke={`url(#${c.uid}-cl)`} strokeOpacity={0.5} strokeWidth={2.5} strokeDasharray="4 10" strokeLinecap="round" />;
          })}
        </Svg>
      )}
    </>
  );
}

function CodeEditor({ c }: { c: DecorCtx }) {
  const glyphs = ["</>", "{ }", "( )", "=>", "[ ]", "&&"];
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.7} />}
      {c.show.rings && (
        <>
          <Svg c={c}>
            <EdgeObjects c={c} kinds={["code", "terminal"]} size={320} rotate={14} />
          </Svg>
          {Array.from({ length: c.n * 3 }, (_, k) => {
            const x = rnd(c.seed, k + 70) * c.SW * c.n;
            return (
              <div
                key={k}
                style={{ position: "absolute", left: x, top: vy(c, 60 + rnd(c.seed, k + 90) * 1150), fontFamily: FONT_DISPLAY, fontWeight: 600, fontSize: 40 + rnd(c.seed, k + 11) * 40, color: ln(c, x, 0.45), pointerEvents: "none", whiteSpace: "nowrap" }}
              >
                {glyphs[k % glyphs.length]}
              </div>
            );
          })}
        </>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-ce`} c={c} />
          </defs>
          {Array.from({ length: c.n * 18 }, (_, k) => {
            const x = k * (c.SW / 18);
            const w = 20 + rnd(c.seed, k + 400) * 34;
            return <rect key={k} x={x} y={c.SH - 168 + (k % 3) * 16} width={w} height={7} rx={3.5} fill={`url(#${c.uid}-ce)`} opacity={0.25 + (k % 3) * 0.2} />;
          })}
        </Svg>
      )}
    </>
  );
}

function Terminal({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      {c.show.rings && (
        <Svg c={c}>
          <EdgeObjects c={c} kinds={["terminal", "server"]} size={300} />
        </Svg>
      )}
      {c.show.wave && (
        <div style={{ position: "absolute", left: 0, top: 46, width: c.SW * c.n, whiteSpace: "nowrap", overflow: "hidden", fontFamily: FONT_BODY, fontWeight: 500, fontSize: 18, letterSpacing: "0.12em", color: c.mono ? rgba(c.mono, 0.45) : rgba(TEAL, 0.45), pointerEvents: "none" }}>
          {Array.from({ length: c.n * 6 }, (_, k) => ["$ deploy --safe", "✓ tests passed", "$ git push", "✓ build 128ms", "$ npm run ship", "● monitoring"][k % 6]).join("      ")}
        </div>
      )}
    </>
  );
}

function Network({ c }: { c: DecorCtx }) {
  const W = c.SW * c.n;
  const pts = Array.from({ length: c.n * 12 }, (_, k) => [rnd(c.seed, k + 1) * W, (rnd(c.seed, k + 501) < 0.5 ? vy(c, 40 + rnd(c.seed, k + 77) * 230) : c.SH - 120 - rnd(c.seed, k + 88) * 300)] as [number, number]).sort((a, b) => a[0] - b[0]);
  const links: [number, number][] = [];
  pts.forEach((p, i) => {
    for (let j = i + 1; j < Math.min(pts.length, i + 4); j++) if (Math.hypot(pts[j][0] - p[0], pts[j][1] - p[1]) < 360) links.push([i, j]);
  });
  return (
    <>
      {c.show.glows && <Glows c={c} strength={1} />}
      {c.show.wave && (
        <Svg c={c}>
          {links.map(([i, j], k) => (
            <line key={k} x1={pts[i][0]} y1={pts[i][1]} x2={pts[j][0]} y2={pts[j][1]} stroke={ln(c, pts[i][0], 0.7)} strokeWidth={1.6} />
          ))}
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {pts.map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r={k % 5 === 0 ? 9 : 4.5} fill={k % 5 === 0 ? accentAt(c, k) : darkAt(c, x) ? "#0B1120" : "#FFFFFF"} stroke={ln(c, x)} strokeWidth={2.5} />
          ))}
          {edges(c).map((x, k) =>
            k % 2 ? <Icon key={`g${k}`} kind="globe" x={x} y={botY(c) + 40} size={200} stroke={ln(c, x)} fill={fl(c, x)} accent={accentAt(c, k)} /> : null,
          )}
        </Svg>
      )}
    </>
  );
}

function Chips({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.8} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-ch`} c={c} />
          </defs>
          {edges(c).map((x, k) => {
            const y = k % 2 === 0 ? topY(c) : botY(c);
            const ny = k % 2 === 0 ? botY(c) : topY(c);
            return [-40, 0, 40].map((o) => <path key={`${k}${o}`} d={`M ${x + 110} ${y + o} H ${x + c.SW * 0.45} L ${x + c.SW * 0.55} ${ny + o} H ${x + c.SW - 110}`} stroke={`url(#${c.uid}-ch)`} strokeOpacity={0.5} strokeWidth={2.5} />);
          })}
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => (
            <Icon key={k} kind="chip" x={x} y={k % 2 === 0 ? topY(c) : botY(c)} size={230} stroke={ln(c, x)} fill={darkAt(c, x) ? "#0B1120" : "#FFFFFF"} accent={accentAt(c, k)} />
          ))}
        </Svg>
      )}
    </>
  );
}

function Charts({ c }: { c: DecorCtx }) {
  const W = c.SW * c.n;
  const base = c.SH - 175;
  const yAt = (x: number) => base - 60 - (x / W) * vy(c, 420) - 40 * Math.sin(x / 300 + c.seed);
  let area = `M 0 ${base}`;
  for (let x = 0; x <= W; x += 30) area += ` L ${x} ${yAt(x).toFixed(1)}`;
  area += ` L ${W} ${base} Z`;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-cs`} c={c} />
            <linearGradient id={`${c.uid}-csa`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={c.mono ?? TEAL} stopOpacity={0.22} />
              <stop offset="1" stopColor={c.mono ?? TEAL} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${c.uid}-csa)`} />
          <path d={pathOf(c, yAt)} stroke={`url(#${c.uid}-cs)`} strokeWidth={4} />
          {edges(c).map((x, k) => (
            <circle key={k} cx={x} cy={yAt(x)} r={9} fill={darkAt(c, x) ? "#0B1120" : "#FFFFFF"} stroke={accentAt(c, k)} strokeWidth={4} />
          ))}
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => (k % 2 === 0 ? <Icon key={k} kind="chart" x={x + c.SW * 0.5} y={topY(c)} size={170} stroke={ln(c, x + c.SW * 0.5, 0.8)} fill={fl(c, x + c.SW * 0.5)} accent={accentAt(c, k)} /> : null))}
        </Svg>
      )}
    </>
  );
}

function Mobile({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.7} />}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => (
            <Icon key={k} kind="phone" x={x} y={c.SH - vy(c, 120)} size={vy(c, 640)} stroke={ln(c, x, 0.8)} fill={darkAt(c, x) ? rgba(TEAL, 0.06) : "rgba(255,255,255,0.75)"} accent={accentAt(c, k)} rotate={k % 2 ? 10 : -10} />
          ))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          {edges(c).map((x, k) => (
            <g key={k}>
              {[0, 1, 2].map((r) => (
                <circle key={r} cx={x + c.SW * 0.5} cy={topY(c)} r={40 + r * 34} stroke={ln(c, x + c.SW * 0.5, 0.6 - r * 0.15)} strokeWidth={3} />
              ))}
            </g>
          ))}
        </Svg>
      )}
    </>
  );
}

function Rocket({ c }: { c: DecorCtx }) {
  const W = c.SW * c.n;
  const yAt = (x: number) => c.SH - 140 - (x / W) * (c.SH - 360) - 50 * Math.sin(x / 500 + c.seed);
  const endX = W - c.SW * 0.22;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.8} />}
      {c.show.rings && (
        <Svg c={c}>
          {Array.from({ length: c.n * 30 }, (_, k) => {
            const x = rnd(c.seed, k + 300) * W;
            return <circle key={k} cx={x} cy={rnd(c.seed, k + 700) * c.SH} r={1 + rnd(c.seed, k + 1100) * 2.4} fill={darkAt(c, x) ? "#FFFFFF" : TEAL6} opacity={0.25 + rnd(c.seed, k + 1500) * 0.5} />;
          })}
          {edges(c).map((x, k) =>
            k % 2 ? (
              <g key={`pl${k}`}>
                <circle cx={x} cy={topY(c)} r={70} fill={accentAt(c, k)} opacity={0.85} />
                <ellipse cx={x} cy={topY(c)} rx={120} ry={26} stroke={ln(c, x)} strokeWidth={3} transform={`rotate(-18 ${x} ${topY(c)})`} />
              </g>
            ) : null,
          )}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-rk`} c={c} />
          </defs>
          <path d={pathOf(c, (x) => (x > endX ? yAt(endX) : yAt(x)))} stroke={`url(#${c.uid}-rk)`} strokeWidth={4} strokeDasharray="2 14" strokeLinecap="round" />
          <Icon kind="rocket" x={endX} y={yAt(endX) - 60} size={170} stroke={ln(c, endX)} fill={darkAt(c, endX) ? "#0B1120" : "#FFFFFF"} accent={TEAL} rotate={50} />
        </Svg>
      )}
    </>
  );
}

function Security({ c }: { c: DecorCtx }) {
  const r = 46;
  const h = Math.sqrt(3) * r;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.8} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <pattern id={`${c.uid}-hexs`} width={r * 3} height={h} patternUnits="userSpaceOnUse">
              <path d={`M ${r * 0.5} 0 L ${r * 1.5} 0 L ${r * 2} ${h / 2} L ${r * 1.5} ${h} L ${r * 0.5} ${h} L 0 ${h / 2} Z M ${r * 2} ${h / 2} H ${r * 3}`} stroke={c.mono ? rgba(c.mono, 0.2) : rgba(TEAL, 0.16)} strokeWidth={1.5} fill="none" />
            </pattern>
            <linearGradient id={`${c.uid}-hexf`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#fff" stopOpacity={0.9} />
              <stop offset="0.4" stopColor="#fff" stopOpacity={0.1} />
              <stop offset="0.7" stopColor="#fff" stopOpacity={0.1} />
              <stop offset="1" stopColor="#fff" stopOpacity={0.8} />
            </linearGradient>
            <mask id={`${c.uid}-hexm`}>
              <rect width={c.SW * c.n} height={c.SH} fill={`url(#${c.uid}-hexf)`} />
            </mask>
          </defs>
          <rect width={c.SW * c.n} height={c.SH} fill={`url(#${c.uid}-hexs)`} mask={`url(#${c.uid}-hexm)`} />
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          <EdgeObjects c={c} kinds={["shield", "lock"]} size={240} />
        </Svg>
      )}
    </>
  );
}

function Neural({ c }: { c: DecorCtx }) {
  const layers = [4, 6, 6, 4];
  const gx = 110;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={1.1} />}
      <Svg c={c}>
        {edges(c).map((x0, k) => {
          const cy = k % 2 === 0 ? vy(c, 230) : c.SH - 380;
          const cols = layers.map((cnt, li) => Array.from({ length: cnt }, (_, j) => [x0 + (li - 1.5) * gx, cy + (j - (cnt - 1) / 2) * 44] as [number, number]));
          return (
            <g key={k}>
              {c.show.wave &&
                cols.slice(0, -1).flatMap((col, li) =>
                  col.flatMap(([ax, ay], a) => cols[li + 1].map(([bx, by], b) => <line key={`${li}-${a}-${b}`} x1={ax} y1={ay} x2={bx} y2={by} stroke={ln(c, ax, 0.35)} strokeWidth={1.2} />)),
                )}
              {c.show.rings && cols.flat().map(([x, y], j) => <circle key={j} cx={x} cy={y} r={9} fill={j % 4 === 0 ? accentAt(c, j) : darkAt(c, x) ? "#0B1120" : "#FFFFFF"} stroke={ln(c, x)} strokeWidth={2.5} />)}
            </g>
          );
        })}
        {c.show.rings && edges(c).map((x, k) => (k % 2 ? null : <Icon key={`b${k}`} kind={k % 4 === 0 ? "robot" : "bulb"} x={x + c.SW * 0.5} y={c.SH - 300} size={130} stroke={ln(c, x + c.SW * 0.5, 0.7)} fill={fl(c, x + c.SW * 0.5)} accent={accentAt(c, k)} />))}
      </Svg>
    </>
  );
}

function Chat({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => (
            <g key={k}>
              <Icon kind="chat" x={x - 40} y={topY(c) - 10} size={230} stroke={ln(c, x)} fill={darkAt(c, x) ? rgba(TEAL, 0.08) : "#FFFFFF"} accent={accentAt(c, k)} />
              <g transform={`translate(${x + 60} ${botY(c) + 40}) scale(-1 1)`}>
                <Icon kind="chat" x={0} y={0} size={180} stroke={ln(c, x, 0.8)} fill={c.mono ? rgba(c.mono, 0.15) : rgba(SKY, darkAt(c, x) ? 0.12 : 0.16)} accent={accentAt(c, k + 1)} />
              </g>
            </g>
          ))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <Dashed c={c} pts={edges(c).map((x, k) => [x, k % 2 === 0 ? topY(c) + 110 : botY(c) - 70])} id={`${c.uid}-ct`} opacity={0.4} />
        </Svg>
      )}
    </>
  );
}

function Docs({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.4} />}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => (
            <g key={k}>
              {[0, 1].map((j) => (
                <Icon key={j} kind="doc" x={x + j * 50 - 25} y={(k % 2 === 0 ? topY(c) : botY(c)) + j * 20} size={230} stroke={ln(c, x, j ? 1 : 0.6)} fill={darkAt(c, x) ? "#121B2E" : "#FFFFFF"} accent={accentAt(c, k)} rotate={j ? 14 : -10} />
              ))}
            </g>
          ))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <Dashed c={c} pts={edgePts(c, 0).map(([x, y], k) => [x + 50, y + (k % 2 === 0 ? 120 : -120)])} id={`${c.uid}-do`} opacity={0.4} width={2.5} />
        </Svg>
      )}
    </>
  );
}

function Flowchart({ c }: { c: DecorCtx }) {
  const y = c.SH - 215;
  const W = c.SW * c.n;
  const steps = Array.from({ length: c.n * 3 + 1 }, (_, k) => k * (c.SW / 3));
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-fc`} c={c} />
            <marker id={`${c.uid}-fca`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 Z" fill={c.mono ?? TEAL} />
            </marker>
          </defs>
          {steps.slice(0, -1).map((x, k) => (
            <line key={k} x1={x + 70} y1={y} x2={x + c.SW / 3 - 74} y2={y} stroke={`url(#${c.uid}-fc)`} strokeWidth={3} markerEnd={`url(#${c.uid}-fca)`} />
          ))}
          <path d={`M -10 ${vy(c, 70)} H ${W + 10}`} stroke={`url(#${c.uid}-fc)`} strokeOpacity={0.3} strokeWidth={2} strokeDasharray="6 10" />
        </Svg>
      )}
      {c.show.rings && (
        <Svg c={c}>
          {steps.map((x, k) =>
            k % 3 === 0 ? (
              <rect key={k} x={x - 48} y={y - 48} width={96} height={96} transform={`rotate(45 ${x} ${y})`} rx={8} fill={darkAt(c, x) ? "#0B1120" : "#FFFFFF"} stroke={accentAt(c, k)} strokeWidth={4} />
            ) : (
              <rect key={k} x={x - 66} y={y - 36} width={132} height={72} rx={k % 3 === 1 ? 36 : 12} fill={fl(c, x, 1.2)} stroke={ln(c, x)} strokeWidth={3} />
            ),
          )}
        </Svg>
      )}
    </>
  );
}

function Binary({ c }: { c: DecorCtx }) {
  const cols = c.n * 18;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      {c.show.rings &&
        Array.from({ length: cols }, (_, k) => {
          const x = (k + 0.5) * ((c.SW * c.n) / cols);
          const len = 6 + Math.floor(rnd(c.seed, k) * 12);
          const top = vy(c, rnd(c.seed, k + 50) * 900) - 200;
          const chars = Array.from({ length: len }, (_, j) => (rnd(c.seed, k * 31 + j) > 0.5 ? "1" : "0")).join("\n");
          return (
            <div
              key={k}
              style={{ position: "absolute", left: x, top, whiteSpace: "pre", lineHeight: 1.15, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 26, fontWeight: 600, color: c.mono ? rgba(c.mono, 0.3) : darkAt(c, x) ? rgba(MINT, 0.12 + (k % 4) * 0.06) : rgba(TEAL6, 0.1 + (k % 4) * 0.05), pointerEvents: "none" }}
            >
              {chars}
            </div>
          );
        })}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-bn`} c={c} />
          </defs>
          <rect x={0} y={c.SH - 160} width={c.SW * c.n} height={3} fill={`url(#${c.uid}-bn)`} />
        </Svg>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Shapes & patterns                                                    */
/* ------------------------------------------------------------------ */

function Gears({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => {
            const y = k % 2 === 0 ? topY(c) : botY(c);
            return (
              <g key={k}>
                <Icon kind="gear" x={x} y={y} size={300} stroke={ln(c, x)} fill={fl(c, x)} accent={accentAt(c, k)} rotate={k * 13} />
                <Icon kind="gear" x={x + 190} y={y + (k % 2 === 0 ? 120 : -120)} size={170} stroke={ln(c, x + 190, 0.8)} fill={fl(c, x + 190)} accent={accentAt(c, k + 1)} rotate={k * 29} />
              </g>
            );
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <Dashed c={c} pts={edgePts(c)} id={`${c.uid}-gr`} opacity={0.35} />
        </Svg>
      )}
    </>
  );
}

function Hexagons({ c }: { c: DecorCtx }) {
  const r = 70;
  const h = Math.sqrt(3) * r;
  const cells: [number, number, number][] = [];
  const cols = Math.ceil((c.SW * c.n) / (r * 1.5)) + 1;
  for (let i = 0; i < cols; i++)
    for (const band of [0, 1]) {
      const rows = band ? [c.SH - 140, c.SH - 140 - h] : [vy(c, 40), vy(c, 40) + h];
      rows.forEach((yy, j) => {
        const x = i * r * 1.5;
        const y = yy + (i % 2 ? h / 2 : 0) * (band ? -1 : 1);
        const roll = rnd(c.seed, i * 7 + j + band * 101);
        if (roll > (j ? 0.55 : 0.2)) cells.push([x, y, roll]);
      });
    }
  const hex = (x: number, y: number, rr: number) => Array.from({ length: 6 }, (_, k) => `${(x + rr * Math.cos((Math.PI / 3) * k)).toFixed(1)},${(y + rr * Math.sin((Math.PI / 3) * k)).toFixed(1)}`).join(" ");
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      {c.show.rings && (
        <Svg c={c}>
          {cells.map(([x, y, roll], k) => (
            <polygon key={k} points={hex(x, y, r - 6)} fill={roll > 0.88 ? accentAt(c, k) : roll > 0.7 ? fl(c, x, 2) : "none"} fillOpacity={roll > 0.88 ? 0.85 : 1} stroke={ln(c, x, 0.8)} strokeWidth={2.5} />
          ))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-hx`} c={c} />
          </defs>
          <rect x={0} y={c.SH / 2 - 1} width={c.SW * c.n} height={2} fill={`url(#${c.uid}-hx)`} opacity={0.25} />
        </Svg>
      )}
    </>
  );
}

function Isometric({ c }: { c: DecorCtx }) {
  const cube = (x: number, y: number, s: number, k: number) => {
    const col = accentAt(c, k);
    const top = `${x},${y - s} ${x + s * 0.87},${y - s / 2} ${x},${y} ${x - s * 0.87},${y - s / 2}`;
    const left = `${x - s * 0.87},${y - s / 2} ${x},${y} ${x},${y + s} ${x - s * 0.87},${y + s / 2}`;
    const right = `${x + s * 0.87},${y - s / 2} ${x},${y} ${x},${y + s} ${x + s * 0.87},${y + s / 2}`;
    return (
      <g key={`${x}-${y}`} stroke={ln(c, x)} strokeWidth={2} strokeLinejoin="round">
        <polygon points={top} fill={rgba(col, 0.55)} />
        <polygon points={left} fill={rgba(col, 0.28)} />
        <polygon points={right} fill={rgba(col, 0.12)} />
      </g>
    );
  };
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => {
            const y = k % 2 === 0 ? topY(c) + 20 : botY(c) + 20;
            const s = 70;
            return (
              <g key={k}>
                {cube(x, y, s, k)}
                {cube(x + s * 0.87, y + s * 1.5, s, k + 1)}
                {cube(x - s * 0.87, y + s * 1.5, s, k + 2)}
                {k % 2 === 0 && cube(x, y - s * 2, s * 0.7, k + 1)}
              </g>
            );
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-is`} c={c} />
          </defs>
          {Array.from({ length: c.n * 4 }, (_, k) => {
            const x = k * (c.SW / 4);
            return <line key={k} x1={x} y1={c.SH - 150} x2={x + 140} y2={c.SH - 230} stroke={`url(#${c.uid}-is)`} strokeOpacity={0.3} strokeWidth={2} />;
          })}
        </Svg>
      )}
    </>
  );
}

function Topo({ c }: { c: DecorCtx }) {
  const centers = edges(c).map((x, k) => [x + (rnd(c.seed, k) - 0.5) * 200, k % 2 === 0 ? vy(c, 120) : c.SH - 260] as [number, number]);
  const ring = (cx: number, cy: number, r: number, k: number) => {
    let d = "";
    for (let a = 0; a <= 64; a++) {
      const t = (a / 64) * Math.PI * 2;
      const rr = r * (1 + 0.12 * Math.sin(3 * t + k + c.seed) + 0.06 * Math.sin(5 * t + k * 2));
      d += `${a ? " L " : "M "}${(cx + rr * Math.cos(t)).toFixed(1)} ${(cy + rr * 0.75 * Math.sin(t)).toFixed(1)}`;
    }
    return d + " Z";
  };
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.6} />}
      {c.show.rings && (
        <Svg c={c}>
          {centers.flatMap(([x, y], k) => Array.from({ length: 7 }, (_, j) => <path key={`${k}-${j}`} d={ring(x, y, 40 + j * 46, k + j)} stroke={ln(c, x, 0.9 - j * 0.08)} strokeWidth={j % 3 === 0 ? 2.5 : 1.5} />))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          {centers.map(([x, y], k) => (
            <g key={k}>
              <circle cx={x} cy={y} r={10} fill={accentAt(c, k)} />
              <path d={`M ${x} ${y - 10} V ${y - 70}`} stroke={ln(c, x)} strokeWidth={2.5} />
              <path d={`M ${x} ${y - 70} L ${x + 36} ${y - 60} L ${x} ${y - 50} Z`} fill={accentAt(c, k)} />
            </g>
          ))}
        </Svg>
      )}
    </>
  );
}

function Confetti({ c }: { c: DecorCtx }) {
  const W = c.SW * c.n;
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.4} />}
      {c.show.rings && (
        <Svg c={c}>
          {Array.from({ length: c.n * 22 }, (_, k) => {
            const x = rnd(c.seed, k + 10) * W;
            const band = rnd(c.seed, k + 20) < 0.5;
            const y = band ? vy(c, 20 + rnd(c.seed, k + 30) * 70) : c.SH - 70 - rnd(c.seed, k + 40) * 110;
            const col = accentAt(c, k);
            const rot = rnd(c.seed, k + 50) * 360;
            const s = 14 + rnd(c.seed, k + 60) * 22;
            switch (k % 5) {
              case 0:
                return <circle key={k} cx={x} cy={y} r={s / 2} fill={col} />;
              case 1:
                return <rect key={k} x={x - s / 2} y={y - s / 4} width={s} height={s / 2} rx={2} fill={col} transform={`rotate(${rot} ${x} ${y})`} />;
              case 2:
                return <polygon key={k} points={`${x},${y - s / 2} ${x + s / 2},${y + s / 2} ${x - s / 2},${y + s / 2}`} fill={col} transform={`rotate(${rot} ${x} ${y})`} />;
              case 3:
                return <path key={k} d={`M ${x - s} ${y} q ${s / 2} -${s / 2} ${s} 0 t ${s} 0`} stroke={col} strokeWidth={4} strokeLinecap="round" transform={`rotate(${rot} ${x} ${y})`} />;
              default:
                return <path key={k} d={`M ${x - s / 2} ${y} H ${x + s / 2} M ${x} ${y - s / 2} V ${y + s / 2}`} stroke={darkAt(c, x) ? "#FFFFFF" : INK} strokeWidth={4} strokeLinecap="round" />;
            }
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-cf`} c={c} />
          </defs>
          <path d={pathOf(c, (x) => c.SH - 165 + 14 * Math.sin(x / 60))} stroke={`url(#${c.uid}-cf)`} strokeWidth={4} strokeLinecap="round" />
        </Svg>
      )}
    </>
  );
}

function Orbit({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.9} />}
      {c.show.rings && (
        <Svg c={c}>
          {Array.from({ length: c.n * 26 }, (_, k) => {
            const x = rnd(c.seed, k + 600) * c.SW * c.n;
            return <circle key={`s${k}`} cx={x} cy={rnd(c.seed, k + 900) * c.SH} r={1 + rnd(c.seed, k + 1200) * 2} fill={darkAt(c, x) ? "#FFFFFF" : TEAL6} opacity={0.3 + rnd(c.seed, k + 1300) * 0.4} />;
          })}
          {edges(c).map((x, k) => {
            const y = k % 2 === 0 ? topY(c) + 30 : botY(c);
            const col = accentAt(c, k);
            return (
              <g key={k}>
                <defs>
                  <radialGradient id={`${c.uid}-pl${k}`} cx="0.35" cy="0.35">
                    <stop stopColor="#FFFFFF" stopOpacity={0.9} />
                    <stop offset="0.35" stopColor={col} />
                    <stop offset="1" stopColor={col} stopOpacity={0.6} />
                  </radialGradient>
                </defs>
                <circle cx={x} cy={y} r={k % 3 === 0 ? 90 : 60} fill={`url(#${c.uid}-pl${k})`} />
              </g>
            );
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          {edges(c).map((x, k) => {
            const y = k % 2 === 0 ? topY(c) + 30 : botY(c);
            return [1, 1.7].map((m) => <ellipse key={`${k}${m}`} cx={x} cy={y} rx={(k % 3 === 0 ? 150 : 110) * m} ry={(k % 3 === 0 ? 44 : 32) * m} transform={`rotate(-16 ${x} ${y})`} stroke={ln(c, x, 1.1 - m * 0.3)} strokeWidth={2.5} />);
          })}
        </Svg>
      )}
    </>
  );
}

function Pixels({ c }: { c: DecorCtx }) {
  const size = 34;
  const cells: [number, number, number][] = [];
  const cols = Math.ceil((c.SW * c.n) / size);
  for (let i = 0; i < cols; i++) {
    const x = i * size;
    const local = (x % c.SW) / c.SW; // 0 at a slide's left edge, 1 at its right
    const nearEdge = Math.min(local, 1 - local); // 0 at edges
    const rows = Math.round(6 * (1 - nearEdge * 2.2));
    for (let j = 0; j < Math.max(0, rows); j++) {
      const roll = rnd(c.seed, i * 13 + j);
      if (roll > 0.35) cells.push([x, j, roll]);
    }
  }
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.4} />}
      {c.show.rings && (
        <Svg c={c}>
          {cells.map(([x, j, roll], k) => (
            <g key={k}>
              <rect x={x + 3} y={j * size + 3} width={size - 6} height={size - 6} rx={3} fill={accentAt(c, Math.floor(roll * 3))} opacity={0.15 + roll * 0.55} />
              <rect x={x + 3} y={c.SH - (j + 1) * size + 3} width={size - 6} height={size - 6} rx={3} fill={accentAt(c, Math.floor(roll * 7))} opacity={0.12 + roll * 0.5} />
            </g>
          ))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          <defs>
            <LineGradient id={`${c.uid}-px`} c={c} />
          </defs>
          {Array.from({ length: c.n * 30 }, (_, k) => (
            <rect key={k} x={k * (c.SW / 30) + 8} y={c.SH / 2 - 4} width={c.SW / 30 - 16} height={8} rx={2} fill={`url(#${c.uid}-px)`} opacity={k % 3 === 0 ? 0.35 : 0.12} />
          ))}
        </Svg>
      )}
    </>
  );
}

function Sunburst({ c }: { c: DecorCtx }) {
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.7} bottom={1300} />}
      {c.show.rings && (
        <Svg c={c}>
          {edges(c).map((x, k) => {
            const cy = c.SH + 60;
            return Array.from({ length: 14 }, (_, j) => {
              const a0 = Math.PI + (j / 14) * Math.PI;
              const a1 = a0 + Math.PI / 28;
              const R = c.SH * 0.9;
              return j % 2 === 0 ? <polygon key={`${k}-${j}`} points={`${x},${cy} ${x + R * Math.cos(a0)},${cy + R * Math.sin(a0)} ${x + R * Math.cos(a1)},${cy + R * Math.sin(a1)}`} fill={c.mono ? rgba(c.mono, 0.06) : rgba(TEAL, 0.07)} /> : null;
            });
          })}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          {edges(c).map((x, k) => (
            <g key={k}>
              {[90, 150, 210].map((r, j) => (
                <circle key={r} cx={x} cy={c.SH + 60} r={r} stroke={c.mono ? rgba(c.mono, 0.35 - j * 0.08) : rgba(TEAL, 0.35 - j * 0.08)} strokeWidth={3} />
              ))}
            </g>
          ))}
        </Svg>
      )}
    </>
  );
}

function Blobs({ c }: { c: DecorCtx }) {
  const blob = (cx: number, cy: number, r: number, k: number) => {
    let d = "";
    const pts = Array.from({ length: 8 }, (_, j) => {
      const t = (j / 8) * Math.PI * 2;
      const rr = r * (0.8 + rnd(c.seed, k * 17 + j) * 0.4);
      return [cx + rr * Math.cos(t), cy + rr * Math.sin(t)] as [number, number];
    });
    pts.forEach(([x, y], j) => {
      const [nx, ny] = pts[(j + 1) % pts.length];
      const mx = (x + nx) / 2;
      const my = (y + ny) / 2;
      d += j ? ` Q ${x.toFixed(1)} ${y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}` : `M ${mx.toFixed(1)} ${my.toFixed(1)}`;
    });
    const [x0, y0] = pts[0];
    const [x1, y1] = pts[1];
    return d + ` Q ${x0.toFixed(1)} ${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2).toFixed(1)} Z`;
  };
  return (
    <>
      {c.show.glows && <Glows c={c} strength={0.5} />}
      {c.show.rings && (
        <Svg c={c}>
          <defs>
            {[0, 1, 2].map((j) => (
              <linearGradient key={j} id={`${c.uid}-bl${j}`} x1="0" y1="0" x2="1" y2="1">
                <stop stopColor={[TEAL, SKY, MINT][j]} stopOpacity={0.55} />
                <stop offset="1" stopColor={[SKY, MINT, TEAL][j]} stopOpacity={0.3} />
              </linearGradient>
            ))}
          </defs>
          {edges(c).map((x, k) => (
            <path key={k} d={blob(x, k % 2 === 0 ? vy(c, 60) : c.SH - 160, 230 + rnd(c.seed, k) * 80, k)} fill={`url(#${c.uid}-bl${k % 3})`} />
          ))}
        </Svg>
      )}
      {c.show.wave && (
        <Svg c={c}>
          {edges(c).map((x, k) => (
            <path key={k} d={blob(x + c.SW * 0.5, k % 2 === 0 ? c.SH - 120 : vy(c, 110), 110, k + 40)} stroke={ln(c, x + c.SW * 0.5)} strokeWidth={3} />
          ))}
        </Svg>
      )}
    </>
  );
}

export const MORE_DECOR: Record<string, (p: { c: DecorCtx }) => ReactNode> = {
  devices: Devices,
  datacenter: Datacenter,
  databases: Databases,
  clouds: Clouds,
  code: CodeEditor,
  terminal: Terminal,
  network: Network,
  chips: Chips,
  charts: Charts,
  mobile: Mobile,
  rocket: Rocket,
  security: Security,
  neural: Neural,
  chat: Chat,
  docs: Docs,
  flowchart: Flowchart,
  binary: Binary,
  gears: Gears,
  hexagons: Hexagons,
  isometric: Isometric,
  topo: Topo,
  confetti: Confetti,
  orbit: Orbit,
  pixels: Pixels,
  sunburst: Sunburst,
  blobs: Blobs,
};

