"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Slide, SlideOf } from "@/lib/content/social";
import { Icon, type IconKind } from "@/components/social/decor-more";
import { accentText, Card, Dot, Eyebrow, FONT_BODY, FONT_DISPLAY, Heading, Para, PicodeMark, Tick, Txt, useEditing, type Palette } from "@/components/social/parts";

/**
 * Rich single-image layouts (website mockup, offerings grid, timeline, case study, job post…).
 * Like the other slide types they render the content block only; every text is a <Txt>, so it's
 * editable in place in the editor and plain in thumbnails and downloads.
 */

type P<T extends Slide["t"]> = { s: SlideOf<T>; c: Palette };

const col = (gap: number, extra: CSSProperties = {}): CSSProperties => ({ display: "flex", flexDirection: "column", gap, minWidth: 0, ...extra });
const row = (gap: number, extra: CSSProperties = {}): CSSProperties => ({ display: "flex", gap, minWidth: 0, ...extra });
const txt = (c: Palette, size: number, weight = 400, color?: string): CSSProperties => ({
  fontFamily: FONT_BODY,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.45,
  color: color ?? c.ink,
  margin: 0,
  overflowWrap: "anywhere",
  minWidth: 0,
});
const disp = (c: Palette, size: number, weight = 600, color?: string): CSSProperties => ({
  fontFamily: FONT_DISPLAY,
  fontWeight: weight,
  fontSize: size,
  lineHeight: 1.12,
  letterSpacing: "-0.015em",
  color: color ?? c.ink,
  margin: 0,
  overflowWrap: "anywhere",
  minWidth: 0,
});
const caps = (c: Palette, size = 14, color?: string): CSSProperties => ({ ...txt(c, size, 600, color ?? c.sub), letterSpacing: "0.12em", textTransform: "uppercase" });
const pad2 = (n: number) => String(n).padStart(2, "0");
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";
/** Website colours for numbered badges and avatars, cycled. */
const SWATCH = ["#2DD4BF", "#38BDF8", "#0D9488", "#77E9AE", "#0284C7", "#14B8A6"];
const subtle = (c: Palette) => (c.dark ? "rgba(255,255,255,0.08)" : "#F1F5F9");
const line = (c: Palette) => (c.dark ? "rgba(255,255,255,0.14)" : "#E2E8F0");

/** Eyebrow + headline (+ optional sub). */
function Head({ c, s, sub, size = 76, center }: { c: Palette; s: { eb: string; title: string; hl: string; size?: number; align?: string }; sub?: string; size?: number; center?: boolean }) {
  const m = center ?? s.align === "center";
  return (
    <div style={col(18, m ? { alignItems: "center", textAlign: "center" } : {})}>
      <Eyebrow label={s.eb} c={c} center={m} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? size} c={c} center={m} />
      {sub !== undefined && <Para text={sub} size={22} c={c} center={m} f="sub" placeholder="Add a short intro" />}
    </div>
  );
}

function Btn({ c, f, value, fallback, secondary }: { c: Palette; f: string; value: string; fallback?: string; secondary?: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        alignSelf: "flex-start",
        gap: 12,
        borderRadius: 999,
        padding: "16px 30px",
        background: secondary ? "transparent" : c.btn.bg,
        border: secondary ? `2px solid ${line(c)}` : c.btn.border,
        boxShadow: secondary ? "none" : c.btn.shadow,
      }}
    >
      <Txt f={f} value={value} fallback={fallback} c={c} placeholder="Button" style={{ ...txt(c, 21, 600, secondary ? c.ink : c.btn.fg), lineHeight: 1.2 }} />
      {!secondary && <span style={{ ...txt(c, 21, 600, c.btn.fg), lineHeight: 1.2 }}>→</span>}
    </span>
  );
}

function Pill({ c, f, value, style }: { c: Palette; f: string; value: string; style?: CSSProperties }) {
  return (
    <span style={{ borderRadius: 999, padding: "8px 18px", ...c.chip, maxWidth: "100%", ...style }}>
      <Txt f={f} value={value} c={c} placeholder="Tag" style={txt(c, 17, 500)} />
    </span>
  );
}

function Ticks({ c, base, pts, size = 19 }: { c: Palette; base: string; pts: string[]; size?: number }) {
  return (
    <div style={col(10)}>
      {pts.map((p, i) => (
        <div key={i} style={row(12, { alignItems: "flex-start" })}>
          <span style={{ marginTop: 3 }}>
            <Dot c={c} size={24}>
              <Tick size={13} color={c.dot.fg} />
            </Dot>
          </span>
          <Txt as="p" f={`${base}.${i}`} value={p} c={c} placeholder="Point" style={{ ...txt(c, size, 500), flex: 1 }} />
        </div>
      ))}
    </div>
  );
}

function Badge({ n, color, size = 46 }: { n: string; color: string; size?: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: `linear-gradient(135deg, ${color}, ${color}CC)`,
        color: "#FFFFFF",
        fontFamily: FONT_DISPLAY,
        fontWeight: 600,
        fontSize: size * 0.38,
      }}
    >
      {n}
    </span>
  );
}

function Avatar({ name, i, size = 64 }: { name: string; i: number; size?: number }) {
  const a = SWATCH[i % SWATCH.length];
  const b = SWATCH[(i + 1) % SWATCH.length];
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: `linear-gradient(135deg, ${a}, ${b})`,
        color: "#FFFFFF",
        fontFamily: FONT_DISPLAY,
        fontWeight: 600,
        fontSize: size * 0.36,
        boxShadow: "0 8px 20px rgba(13,148,136,0.25)",
      }}
    >
      {initials(name)}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Layouts                                                              */
/* ------------------------------------------------------------------ */

export function BrowserSlide({ s, c }: P<"browser">) {
  return (
    <div style={col(30)}>
      <Head c={c} s={s} sub={s.sub} size={88} />
      <Card c={c} style={{ padding: 0, overflow: "hidden", gap: 0 }}>
        <div style={row(10, { alignItems: "center", padding: "14px 22px", borderBottom: `1px solid ${line(c)}`, background: subtle(c) })}>
          {["#FB7185", "#FBBF24", "#34D399"].map((col_) => (
            <span key={col_} style={{ width: 12, height: 12, borderRadius: 999, background: col_ }} />
          ))}
          <span style={{ marginLeft: 12, borderRadius: 8, padding: "4px 14px", background: c.dark ? "rgba(255,255,255,0.06)" : "#FFFFFF" }}>
            <Txt f="url" value={s.url} c={c} placeholder="yoursite" style={txt(c, 14, 500, c.sub)} />
          </span>
        </div>
        <div style={col(18, { padding: "34px 34px 30px" })}>
          <Txt as="div" f="mTitle" value={s.mTitle} hl={s.mHl} c={c} placeholder="Mockup headline" style={disp(c, 46)} />
          <Txt as="p" f="mSub" value={s.mSub} c={c} placeholder="Mockup subtitle" style={txt(c, 19, 400, c.mut)} />
          <div style={row(10, { flexWrap: "wrap" })}>
            {s.chips.map((x, i) => (
              <Pill key={i} c={c} f={`chips.${i}`} value={x} />
            ))}
          </div>
          <Btn c={c} f="btn" value={s.btn} fallback="Get started" />
          <div style={row(14, { marginTop: 8 })}>
            {s.tiles.map((x, i) => (
              <div key={i} style={col(10, { flex: "1 1 0", padding: 16, borderRadius: 14, background: subtle(c) })}>
                <span style={{ width: 24, height: 24, borderRadius: 7, background: SWATCH[i % 3] }} />
                <Txt as="p" f={`tiles.${i}`} value={x} c={c} placeholder="Feature" style={txt(c, 16, 600)} />
                <span style={{ height: 6, width: "60%", borderRadius: 3, background: line(c) }} />
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

export function Grid4Slide({ s, c }: P<"grid4">) {
  return (
    <div style={col(30)}>
      <Head c={c} s={s} sub={s.sub} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        {s.items.map((it, i) => (
          <Card key={i} c={c} style={{ gap: 14, padding: "28px 28px 32px" }}>
            <Badge n={pad2(i + 1)} color={SWATCH[i % SWATCH.length]} />
            <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Title" style={{ ...disp(c, 28), marginTop: 18 }} />
            <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="Detail" style={txt(c, 18, 400, c.mut)} />
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TimelineSlide({ s, c }: P<"timeline">) {
  return (
    <div style={col(34)}>
      <Head c={c} s={s} sub={s.sub} size={84} />
      <div style={{ position: "relative", ...col(26) }}>
        <span style={{ position: "absolute", left: 22, top: 20, bottom: 20, width: 2, background: `linear-gradient(${c.hl[0]}, ${c.hl[1]})`, opacity: 0.5 }} />
        {s.items.map((it, i) => (
          <div key={i} style={row(24, { alignItems: "flex-start", position: "relative" })}>
            <Dot c={c} size={46}>
              {pad2(i + 1)}
            </Dot>
            <div style={col(4, { flex: 1, paddingTop: 4 })}>
              <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Step" style={disp(c, 30)} />
              <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="What happens" style={txt(c, 19, 400, c.mut)} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TiersSlide({ s, c }: P<"tiers">) {
  const editing = useEditing();
  return (
    <div style={col(28)}>
      <Head c={c} s={s} sub={s.sub} />
      <div style={col(16)}>
        {s.items.map((it, i) => (
          <Card key={i} c={c} style={{ gap: 10, padding: "24px 28px", ...(it.badge ? c.cardWin : {}) }}>
            <div style={row(12, { alignItems: "center" })}>
              <span style={{ ...disp(c, 22, 600, c.eb) }}>{pad2(i + 1)}</span>
              <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Package" style={{ ...disp(c, 28), flex: 1 }} />
              {(it.badge || editing) && (
                <span style={{ borderRadius: 999, padding: "4px 12px", background: `${c.hl[0]}26` }}>
                  <Txt f={`items.${i}.badge`} value={it.badge} c={c} placeholder="Badge" style={caps(c, 12, c.eb)} />
                </span>
              )}
              <span style={{ borderRadius: 999, padding: "4px 12px", background: subtle(c) }}>
                <Txt f={`items.${i}.tag`} value={it.tag} c={c} placeholder="Duration" style={txt(c, 15, 600)} />
              </span>
            </div>
            <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="What it is" style={txt(c, 18, 400, c.mut)} />
            <div style={row(20, { flexWrap: "wrap" })}>
              {it.pts.map((p, j) => (
                <span key={j} style={row(8, { alignItems: "center" })}>
                  <Tick size={16} color={c.eb} />
                  <Txt f={`items.${i}.pts.${j}`} value={p} c={c} placeholder="Point" style={txt(c, 16, 500)} />
                </span>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CaseSlide({ s, c }: P<"case">) {
  return (
    <div style={col(26)}>
      <Eyebrow label={s.eb} c={c} />
      <Txt as="p" f="tags" value={s.tags} c={c} placeholder="Industry · Platform" style={caps(c, 15, c.mut)} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 110} c={c} />
      <Para text={s.body} size={22} c={c} />
      <Card c={c} style={{ gap: 10, padding: "26px 30px" }}>
        <Txt as="p" f="outLabel" value={s.outLabel} c={c} placeholder="The outcome" style={caps(c, 13, c.eb)} />
        <Txt as="p" f="outcome" value={s.outcome} c={c} placeholder="What changed" style={disp(c, 28, 500)} />
      </Card>
      <div style={row(14)}>
        {s.items.map((it, i) => (
          <div key={i} style={col(4, { flex: "1 1 0", padding: "18px 20px", borderRadius: 16, ...c.chip })}>
            <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Metric" style={disp(c, 26)} />
            <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="Label" style={txt(c, 15, 400, c.mut)} />
          </div>
        ))}
      </div>
      <Btn c={c} f="btn" value={s.btn} fallback="Read the case study" />
    </div>
  );
}

export function IndustriesSlide({ s, c }: P<"industries">) {
  return (
    <div style={col(30)}>
      <Head c={c} s={s} sub={s.sub} />
      <div style={row(22, { alignItems: "stretch" })}>
        <div style={col(4, { width: "38%", flexShrink: 0 })}>
          {s.list.map((x, i) => (
            <div key={i} style={row(12, { alignItems: "center", padding: "13px 14px", borderLeft: `3px solid ${i === s.active ? c.eb : "transparent"}`, background: i === s.active ? subtle(c) : "transparent", borderRadius: "0 10px 10px 0" })}>
              <span style={txt(c, 14, 500, c.sub)}>{pad2(i + 1)}</span>
              <Txt f={`list.${i}`} value={x} c={c} placeholder="Industry" style={txt(c, 18, i === s.active ? 600 : 500, i === s.active ? c.ink : c.mut)} />
            </div>
          ))}
        </div>
        <div style={col(14, { flex: 1, padding: "30px 30px", borderRadius: 26, background: `linear-gradient(150deg, ${c.dark ? "#0F766E" : "#0D9488"}, ${c.dark ? "#0369A1" : "#14B8A6"})`, color: "#FFFFFF", boxShadow: "0 24px 50px rgba(13,148,136,0.25)" })}>
          <Txt as="p" f="cEb" value={s.cEb} c={c} placeholder="Who it's for" style={caps(c, 13, "rgba(255,255,255,0.8)")} />
          <Txt as="p" f="cTitle" value={s.cTitle} c={c} placeholder="Industry" style={disp(c, 34, 600, "#FFFFFF")} />
          <Txt as="p" f="cBody" value={s.cBody} c={c} placeholder="What we do here" style={txt(c, 17, 400, "rgba(255,255,255,0.88)")} />
          <div style={col(2, { alignSelf: "flex-start", padding: "12px 18px", borderRadius: 14, background: "rgba(255,255,255,0.16)" })}>
            <Txt as="p" f="cBig" value={s.cBig} c={c} placeholder="24/7" style={disp(c, 34, 600, "#FFFFFF")} />
            <Txt as="p" f="cBigLabel" value={s.cBigLabel} c={c} placeholder="label" style={txt(c, 14, 400, "rgba(255,255,255,0.8)")} />
          </div>
          <div style={col(10)}>
            {s.pts.map((p, i) => (
              <div key={i} style={row(10)}>
                <span style={txt(c, 16, 600, "#CCFBF1")}>→</span>
                <Txt as="p" f={`pts.${i}`} value={p} c={c} placeholder="Point" style={{ ...txt(c, 16, 500, "#FFFFFF"), flex: 1 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function JobSlide({ s, c }: P<"job">) {
  return (
    <div style={col(26)}>
      <Head c={c} s={s} size={96} />
      <Card c={c} style={{ gap: 18, padding: "30px 32px" }}>
        <Txt as="p" f="role" value={s.role} c={c} placeholder="Role title" style={disp(c, 38)} />
        <Txt as="p" f="body" value={s.body} c={c} placeholder="About the role" style={txt(c, 18, 400, c.mut)} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
          {s.meta.map((m, i) => (
            <div key={i} style={col(4, { padding: "12px 14px", borderRadius: 12, background: subtle(c) })}>
              <Txt as="p" f={`meta.${i}.h`} value={m.h} c={c} placeholder="Label" style={caps(c, 11)} />
              <Txt as="p" f={`meta.${i}.x`} value={m.x} c={c} placeholder="Value" style={txt(c, 16, 600)} />
            </div>
          ))}
        </div>
        <Txt as="p" f="doTitle" value={s.doTitle} c={c} placeholder="What you'll do" style={disp(c, 22)} />
        <Ticks c={c} base="pts" pts={s.pts} size={17} />
        <div style={row(8, { flexWrap: "wrap" })}>
          {s.chips.map((x, i) => (
            <Pill key={i} c={c} f={`chips.${i}`} value={x} />
          ))}
        </div>
      </Card>
      <Btn c={c} f="btn" value={s.btn} fallback="Apply now" />
    </div>
  );
}

export function ArticleSlide({ s, c }: P<"article">) {
  const W = 904;
  const H = 300;
  const pts: [number, number][] = [
    [90, 90],
    [210, 150],
    [340, 100],
    [470, 170],
    [620, 110],
  ];
  return (
    <div style={col(24)}>
      <Eyebrow label={s.eb} c={c} />
      <div style={{ position: "relative", height: H, borderRadius: 26, overflow: "hidden", background: `linear-gradient(120deg, ${c.dark ? "#0F766E" : "#0D9488"}, #0284C7)` }}>
        <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" style={{ position: "absolute", inset: 0 }}>
          <circle cx={W - 160} cy={70} r={170} stroke="rgba(255,255,255,0.25)" strokeWidth={2} fill="none" />
          <circle cx={W - 60} cy={240} r={110} stroke="rgba(255,255,255,0.2)" strokeWidth={2} fill="none" />
          <circle cx={150} cy={250} r={90} stroke="rgba(255,255,255,0.18)" strokeWidth={2} fill="none" />
          <path d={pts.map(([x, y], i) => `${i ? "L" : "M"} ${x} ${y}`).join(" ")} stroke="rgba(255,255,255,0.8)" strokeWidth={3} fill="none" />
          {pts.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={11} fill="#FFFFFF" />
          ))}
        </svg>
        <span style={{ position: "absolute", left: 24, bottom: 20, borderRadius: 999, padding: "6px 14px", background: "rgba(255,255,255,0.22)" }}>
          <Txt f="tag" value={s.tag} c={c} placeholder="Topic · read time" style={caps(c, 12, "#FFFFFF")} />
        </span>
      </div>
      <Heading text={s.title} hl={s.hl} size={s.size ?? 64} c={c} />
      <Para text={s.body} size={20} c={c} />
      <Txt as="p" f="listTitle" value={s.listTitle} c={c} placeholder="Key points" style={disp(c, 22)} />
      <Ticks c={c} base="pts" pts={s.pts} />
      <Btn c={c} f="btn" value={s.btn} fallback="Read the article" />
    </div>
  );
}

export function DashboardSlide({ s, c }: P<"dashboard">) {
  return (
    <div style={col(28)}>
      <Head c={c} s={s} sub={s.sub} size={80} />
      <Card c={c} style={{ padding: 0, gap: 0, flexDirection: "row", overflow: "hidden", minHeight: 440 }}>
        <div style={col(6, { width: "28%", padding: "22px 16px", borderRight: `1px solid ${line(c)}`, background: subtle(c) })}>
          <div style={row(8, { alignItems: "center", marginBottom: 12, paddingLeft: 8 })}>
            <PicodeMark height={18} id="dash-mark" />
            <span style={disp(c, 17, 600)}>picode</span>
          </div>
          {s.nav.map((x, i) => (
            <span key={i} style={{ borderRadius: 8, padding: "8px 10px", background: i === 0 ? `${c.hl[0]}2E` : "transparent" }}>
              <Txt f={`nav.${i}`} value={x} c={c} placeholder="Menu item" style={txt(c, 14, i === 0 ? 600 : 500, i === 0 ? c.ink : c.mut)} />
            </span>
          ))}
        </div>
        <div style={col(16, { flex: 1, padding: "24px 24px" })}>
          <Txt as="p" f="panel" value={s.panel} c={c} placeholder="Page title" style={disp(c, 26)} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
            {s.items.map((it, i) => (
              <div key={i} style={col(4, { padding: "14px 16px", borderRadius: 12, border: `1px solid ${line(c)}` })}>
                <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Metric" style={txt(c, 13, 500, c.sub)} />
                <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="0" style={disp(c, 32)} />
              </div>
            ))}
          </div>
          <div style={col(10, { padding: "16px", borderRadius: 12, border: `1px solid ${line(c)}` })}>
            {[80, 64, 72, 50].map((w, i) => (
              <div key={i} style={row(10, { alignItems: "center" })}>
                <span style={{ width: 8, height: 8, borderRadius: 99, background: SWATCH[i % 3] }} />
                <span style={{ height: 7, width: `${w}%`, borderRadius: 4, background: line(c) }} />
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

export function TestimonialSlide({ s, c }: P<"testimonial">) {
  return (
    <Card c={c} style={{ gap: 28, padding: "56px 54px" }}>
      <div style={row(6)}>
        {Array.from({ length: 5 }, (_, i) => (
          <svg key={i} width={30} height={30} viewBox="0 0 24 24">
            <path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2 6.1 20.5l1.4-6.6-5-4.5 6.6-.7z" fill={c.hl[0]} />
          </svg>
        ))}
      </div>
      <Txt as="div" f="quote" value={s.quote} hl={s.hl} c={c} placeholder="What the client said" style={{ ...disp(c, s.size ?? 54, 500), lineHeight: 1.18 }} />
      <div style={row(18, { alignItems: "center", marginTop: 10 })}>
        <Avatar name={s.name} i={1} size={76} />
        <div style={col(2)}>
          <Txt as="p" f="name" value={s.name} c={c} placeholder="Name" style={disp(c, 26)} />
          <p style={{ ...txt(c, 18, 400, c.mut) }}>
            <Txt f="role" value={s.role} c={c} placeholder="Role" /> · <Txt f="company" value={s.company} c={c} placeholder="Company" />
          </p>
        </div>
      </div>
    </Card>
  );
}

export function StatsSlide({ s, c }: P<"stats">) {
  return (
    <div style={col(30)}>
      <Head c={c} s={s} sub={s.sub} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        {s.items.map((it, i) => (
          <Card key={i} c={c} style={{ gap: 6, padding: "30px 30px" }}>
            <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="42%" style={{ ...disp(c, 84, 600), lineHeight: 1, ...accentText(c) }} />
            <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="What it means" style={txt(c, 19, 500, c.mut)} />
          </Card>
        ))}
      </div>
    </div>
  );
}

export function EventSlide({ s, c }: P<"event">) {
  return (
    <div style={col(30)}>
      <Eyebrow label={s.eb} c={c} />
      <div style={row(28, { alignItems: "center" })}>
        <div style={col(0, { width: 150, flexShrink: 0, borderRadius: 26, overflow: "hidden", textAlign: "center", boxShadow: "0 18px 40px rgba(13,148,136,0.22)" })}>
          <div style={{ padding: "10px 0", background: `linear-gradient(90deg, ${c.hl[0]}, ${c.hl[1]})` }}>
            <Txt f="month" value={s.month} c={c} placeholder="Mon" style={caps(c, 18, "#FFFFFF")} />
          </div>
          <div style={{ padding: "14px 0 18px", background: c.dark ? "#111A2C" : "#FFFFFF" }}>
            <Txt as="p" f="day" value={s.day} c={c} placeholder="01" style={{ ...disp(c, 72), lineHeight: 1 }} />
          </div>
        </div>
        <Heading text={s.title} hl={s.hl} size={s.size ?? 64} c={c} />
      </div>
      <div style={row(12, { flexWrap: "wrap" })}>
        <span style={{ borderRadius: 999, padding: "10px 20px", ...c.chip }}>
          <Txt f="time" value={s.time} c={c} placeholder="Time" style={txt(c, 18, 600)} />
        </span>
        <span style={{ borderRadius: 999, padding: "10px 20px", ...c.chip }}>
          <Txt f="place" value={s.place} c={c} placeholder="Where" style={txt(c, 18, 600)} />
        </span>
      </div>
      <Card c={c} style={{ gap: 18, padding: "26px 30px" }}>
        <p style={caps(c, 13)}>Speakers</p>
        {s.items.map((it, i) => (
          <div key={i} style={row(16, { alignItems: "center" })}>
            <Avatar name={it.h} i={i} size={58} />
            <div style={col(0)}>
              <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Name" style={disp(c, 24)} />
              <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="Role" style={txt(c, 16, 400, c.mut)} />
            </div>
          </div>
        ))}
      </Card>
      <Btn c={c} f="btn" value={s.btn} fallback="Register" />
    </div>
  );
}

export function AppSlide({ s, c }: P<"app">) {
  return (
    <div style={row(36, { alignItems: "center" })}>
      <div style={col(22, { flex: 1 })}>
        <span style={{ alignSelf: "flex-start", borderRadius: 999, padding: "6px 16px", background: `${c.hl[0]}26` }}>
          <Txt f="badge" value={s.badge} c={c} placeholder="New" style={caps(c, 13, c.eb)} />
        </span>
        <Head c={c} s={s} sub={s.sub} size={70} />
        <Btn c={c} f="btn" value={s.btn} fallback="Learn more" />
      </div>
      <div style={{ width: 340, flexShrink: 0, borderRadius: 52, padding: 14, background: c.dark ? "#1E293B" : "#0B111F", boxShadow: "0 40px 80px rgba(11,17,31,0.3)" }}>
        <div style={col(12, { borderRadius: 40, padding: "38px 18px 26px", minHeight: 560, background: c.dark ? "#0B1120" : "#F8FAFC" })}>
          <span style={{ alignSelf: "center", width: 90, height: 8, borderRadius: 99, background: line(c), marginTop: -20, marginBottom: 8 }} />
          <Txt as="p" f="appTitle" value={s.appTitle} c={c} placeholder="Screen title" style={disp(c, 30)} />
          {s.items.map((it, i) => (
            <div key={i} style={row(12, { alignItems: "center", padding: "14px 14px", borderRadius: 16, background: c.dark ? "rgba(255,255,255,0.06)" : "#FFFFFF", boxShadow: c.dark ? "none" : "0 6px 16px rgba(15,23,41,0.06)" })}>
              <span style={{ width: 36, height: 36, borderRadius: 11, flexShrink: 0, background: `linear-gradient(135deg, ${SWATCH[i % 3]}, ${SWATCH[(i + 1) % 3]})` }} />
              <div style={col(0, { flex: 1 })}>
                <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Item" style={txt(c, 15, 600)} />
                <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="Detail" style={txt(c, 13, 400, c.mut)} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function FaqSlide({ s, c }: P<"faq">) {
  return (
    <div style={col(28)}>
      <Head c={c} s={s} size={80} />
      <div style={col(14)}>
        {s.items.map((it, i) => (
          <Card key={i} c={c} style={{ gap: 8, padding: "22px 26px" }}>
            <div style={row(14, { alignItems: "flex-start" })}>
              <Dot c={c} size={34}>
                Q
              </Dot>
              <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Question" style={{ ...disp(c, 24), flex: 1, paddingTop: 2 }} />
            </div>
            <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="Answer" style={{ ...txt(c, 18, 400, c.mut), paddingLeft: 48 }} />
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TipsSlide({ s, c }: P<"tips">) {
  return (
    <div style={col(34)}>
      <Head c={c} s={s} size={84} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "28px 26px" }}>
        {s.items.map((it, i) => (
          <div key={i} style={col(6, { paddingTop: 16, borderTop: `3px solid ${i % 2 ? c.hl[1] : c.hl[0]}` })}>
            <span style={{ ...disp(c, 64, 600), lineHeight: 1, ...accentText(c) }}>{pad2(i + 1)}</span>
            <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Tip" style={disp(c, 28)} />
            <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="Why it helps" style={txt(c, 18, 400, c.mut)} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TeamSlide({ s, c }: P<"team">) {
  return (
    <div style={col(34)}>
      <Head c={c} s={s} sub={s.sub} size={80} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "28px 18px" }}>
        {s.items.map((it, i) => (
          <div key={i} style={col(10, { alignItems: "center", textAlign: "center" })}>
            <Avatar name={it.h} i={i} size={120} />
            <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Name" style={disp(c, 24)} />
            <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="Role" style={txt(c, 16, 500, c.mut)} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function LogosSlide({ s, c }: P<"logos">) {
  const editing = useEditing();
  return (
    <div style={col(30)}>
      <Head c={c} s={s} sub={s.sub} size={80} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
        {s.list.map((x, i) => (
          <Card key={i} c={c} style={{ height: 110, alignItems: "center", justifyContent: "center", padding: "10px 14px", gap: 8, flexDirection: "row" }}>
            <span style={{ width: 22, height: 22, borderRadius: i % 2 ? 999 : 6, background: SWATCH[i % SWATCH.length], flexShrink: 0 }} />
            <Txt f={`list.${i}`} value={x} c={c} placeholder="Company" style={disp(c, 24, 600)} />
          </Card>
        ))}
      </div>
      {(s.foot || editing) && <Txt as="p" f="foot" value={s.foot} c={c} placeholder="Small print (optional)" style={txt(c, 15, 400, c.sub)} />}
    </div>
  );
}

export function CodeSlide({ s, c }: P<"code">) {
  const editing = useEditing();
  const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
  return (
    <div style={col(28)}>
      <Head c={c} s={s} sub={s.sub} size={74} />
      <div style={{ borderRadius: 20, overflow: "hidden", background: "#0D1117", border: "1px solid #263042", boxShadow: "0 30px 60px rgba(0,0,0,0.25)" }}>
        <div style={row(8, { alignItems: "center", padding: "14px 20px", background: "#161B22", borderBottom: "1px solid #263042" })}>
          {["#FB7185", "#FBBF24", "#34D399"].map((x) => (
            <span key={x} style={{ width: 12, height: 12, borderRadius: 999, background: x }} />
          ))}
          <span style={{ marginLeft: "auto", borderRadius: 6, padding: "3px 10px", background: "rgba(45,212,191,0.15)" }}>
            <Txt f="lang" value={s.lang} c={c} placeholder="Language" style={{ ...txt(c, 13, 600, "#2DD4BF") }} />
          </span>
        </div>
        <div style={col(6, { padding: "22px 24px" })}>
          {s.lines.map((l, i) => (
            <div key={i} style={row(18)}>
              <span style={{ fontFamily: mono, fontSize: 19, color: "#475569", width: 24, textAlign: "right", flexShrink: 0 }}>{i + 1}</span>
              <Txt
                f={`lines.${i}`}
                value={l}
                c={c}
                placeholder="code"
                style={{ fontFamily: mono, fontSize: 19, lineHeight: 1.5, whiteSpace: "pre-wrap", color: l.trim().startsWith("//") ? "#64748B" : /^\s*(async |function|const|let|return|if|import|export)/.test(l) ? "#77E9AE" : "#E2E8F0" }}
              />
            </div>
          ))}
        </div>
      </div>
      {(s.foot || editing) && <Txt as="p" f="foot" value={s.foot} c={c} placeholder="Caption (optional)" style={caps(c, 14, c.eb)} />}
    </div>
  );
}

export function ChatSlide({ s, c }: P<"chat">) {
  return (
    <div style={col(30)}>
      <Head c={c} s={s} sub={s.sub} size={80} />
      <div style={col(16)}>
        {s.items.map((it, i) => {
          const ai = /^(ai|assistant|bot)/i.test(it.h.trim());
          return (
            <div key={i} style={row(12, { alignItems: "flex-end", justifyContent: ai ? "flex-start" : "flex-end" })}>
              {ai && (
                <span style={{ width: 46, height: 46, borderRadius: 999, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: c.dot.bg }}>
                  <PicodeMark height={20} id={`chat-${i}`} />
                </span>
              )}
              <div
                style={col(4, {
                  maxWidth: "76%",
                  padding: "16px 22px",
                  borderRadius: ai ? "22px 22px 22px 6px" : "22px 22px 6px 22px",
                  ...(ai ? { ...c.card, boxShadow: "0 10px 24px rgba(15,23,41,0.06)" } : { background: `linear-gradient(135deg, ${c.hl[0]}, ${c.hl[1]})` }),
                })}
              >
                <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="You / AI" style={caps(c, 11, ai ? c.eb : "rgba(255,255,255,0.85)")} />
                <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="Message" style={txt(c, 20, 500, ai ? c.ink : "#FFFFFF")} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OfferSlide({ s, c }: P<"offer">) {
  const editing = useEditing();
  return (
    <div style={col(28)}>
      <Eyebrow label={s.eb} c={c} />
      <Heading text={s.title} hl={s.hl} size={s.size ?? 76} c={c} />
      <Card c={c} style={{ gap: 18, padding: "34px 34px", ...c.cardWin }}>
        <div style={row(18, { alignItems: "baseline", flexWrap: "wrap" })}>
          <Txt f="big" value={s.big} c={c} placeholder="2–3 weeks" style={{ ...disp(c, 80, 600), lineHeight: 1, ...accentText(c) }} />
          <Txt f="bigLabel" value={s.bigLabel} c={c} placeholder="what you get" style={txt(c, 20, 500, c.mut)} />
        </div>
        <span style={{ height: 1, background: line(c) }} />
        <Ticks c={c} base="pts" pts={s.pts} size={20} />
      </Card>
      <Btn c={c} f="btn" value={s.btn} fallback="Book now" />
      {(s.foot || editing) && <Txt as="p" f="foot" value={s.foot} c={c} placeholder="Small print (optional)" style={txt(c, 16, 400, c.sub)} />}
    </div>
  );
}

export function PollSlide({ s, c }: P<"poll">) {
  const editing = useEditing();
  const max = Math.max(1, ...s.items.map((it) => parseFloat(it.x) || 0));
  return (
    <div style={col(30)}>
      <Head c={c} s={s} size={84} />
      <div style={col(14)}>
        {s.items.map((it, i) => {
          const v = parseFloat(it.x) || 0;
          const top = v === max;
          return (
            <div key={i} style={{ position: "relative", borderRadius: 18, overflow: "hidden", ...c.card, padding: 0 }}>
              <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.min(100, v)}%`, background: top ? `linear-gradient(90deg, ${c.hl[0]}55, ${c.hl[1]}40)` : subtle(c) }} />
              <div style={row(14, { position: "relative", alignItems: "center", padding: "22px 26px" })}>
                <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Option" style={{ ...disp(c, 26, top ? 600 : 500), flex: 1 }} />
                <span style={disp(c, 26)}>
                  <Txt f={`items.${i}.x`} value={it.x} c={c} placeholder="0" />%
                </span>
              </div>
            </div>
          );
        })}
      </div>
      {(s.foot || editing) && <Txt as="p" f="foot" value={s.foot} c={c} placeholder="Call to vote (optional)" style={txt(c, 18, 500, c.mut)} />}
    </div>
  );
}

export function BarsSlide({ s, c }: P<"bars">) {
  const vals = s.items.map((it) => parseFloat(it.x) || 0);
  const max = Math.max(1, ...vals);
  return (
    <div style={col(30)}>
      <Head c={c} s={s} sub={s.sub} size={70} />
      <Card c={c} style={{ padding: "34px 30px 24px", gap: 0 }}>
        <div style={row(18, { alignItems: "flex-end", height: 380, borderBottom: `2px solid ${line(c)}` })}>
          {s.items.map((it, i) => (
            <div key={i} style={col(10, { flex: "1 1 0", alignItems: "center", justifyContent: "flex-end", height: "100%" })}>
              <Txt f={`items.${i}.x`} value={it.x} c={c} placeholder="0" style={disp(c, 26)} />
              <span style={{ width: "70%", height: `${(vals[i] / max) * 78}%`, minHeight: 6, borderRadius: "14px 14px 0 0", background: `linear-gradient(${SWATCH[i % SWATCH.length]}, ${c.hl[1]})` }} />
            </div>
          ))}
        </div>
        <div style={row(18, { paddingTop: 12 })}>
          {s.items.map((it, i) => (
            <div key={i} style={{ flex: "1 1 0", textAlign: "center" }}>
              <Txt f={`items.${i}.h`} value={it.h} c={c} placeholder="Label" style={txt(c, 17, 600, c.mut)} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function RoadmapSlide({ s, c }: P<"roadmap">) {
  return (
    <div style={col(34)}>
      <Head c={c} s={s} sub={s.sub} size={78} />
      <div style={{ position: "relative" }}>
        <span style={{ position: "absolute", left: 20, right: 20, top: 22, height: 3, background: `linear-gradient(90deg, ${c.hl[0]}, ${c.hl[1]})`, opacity: 0.6 }} />
        <div style={row(14)}>
          {s.items.map((it, i) => (
            <div key={i} style={col(14, { flex: "1 1 0" })}>
              <Dot c={c} size={46}>
                {i + 1}
              </Dot>
              <Card c={c} style={{ gap: 8, padding: "20px 18px" }}>
                <span style={{ alignSelf: "flex-start", borderRadius: 999, padding: "4px 10px", background: `${c.hl[0]}26` }}>
                  <Txt f={`items.${i}.tag`} value={it.tag} c={c} placeholder="When" style={caps(c, 11, c.eb)} />
                </span>
                <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Phase" style={disp(c, 26)} />
                <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="What happens" style={txt(c, 16, 400, c.mut)} />
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const ICON_KINDS: IconKind[] = ["laptop", "monitor", "phone", "tablet", "server", "database", "cloud", "code", "terminal", "gear", "chip", "chart", "shield", "lock", "rocket", "chat", "doc", "bulb", "globe", "robot"];

export function ValuesSlide({ s, c }: P<"values">) {
  return (
    <div style={col(30)}>
      <Head c={c} s={s} sub={s.sub} size={80} />
      <div style={col(16)}>
        {s.items.map((it, i) => {
          const kind = (ICON_KINDS as string[]).includes(it.icon) ? (it.icon as IconKind) : "bulb";
          return (
            <Card key={i} c={c} style={{ flexDirection: "row", alignItems: "center", gap: 22, padding: "24px 26px" }}>
              <span style={{ width: 84, height: 84, flexShrink: 0, borderRadius: 22, background: `${SWATCH[i % SWATCH.length]}22`, display: "inline-flex" }}>
                <svg width={84} height={84} viewBox="0 0 84 84">
                  <Icon kind={kind} x={42} y={42} size={56} stroke={c.dark ? "#2DD4BF" : "#0D9488"} fill="none" accent={SWATCH[(i + 1) % SWATCH.length]} sw={2.6} />
                </svg>
              </span>
              <div style={col(4, { flex: 1 })}>
                <Txt as="p" f={`items.${i}.h`} value={it.h} c={c} placeholder="Value" style={disp(c, 28)} />
                <Txt as="p" f={`items.${i}.x`} value={it.x} c={c} placeholder="What it means" style={txt(c, 18, 400, c.mut)} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function GreetSlide({ s, c }: P<"greet">) {
  const m = s.align !== "left";
  return (
    <div style={col(30, m ? { alignItems: "center", textAlign: "center" } : {})}>
      <Txt as="p" f="eb" value={s.eb} c={c} placeholder="Happy …" style={{ ...caps(c, 22, c.eb), letterSpacing: "0.22em" }} />
      <div style={row(14, { alignItems: "center" })}>
        <span style={{ width: 70, height: 2, background: `linear-gradient(90deg, transparent, ${c.eb})` }} />
        <span style={{ width: 12, height: 12, transform: "rotate(45deg)", background: c.eb }} />
        <span style={{ width: 70, height: 2, background: `linear-gradient(90deg, ${c.eb}, transparent)` }} />
      </div>
      <Heading text={s.title} hl={s.hl} size={s.size ?? 100} c={c} center={m} />
      <Para text={s.body} size={28} c={c} center={m} />
      <Txt as="p" f="sign" value={s.sign} c={c} placeholder="— Team name" style={{ ...caps(c, 20, c.eb), marginTop: 6 }} />
    </div>
  );
}

const RICH: { [K in Slide["t"]]?: (p: { s: never; c: Palette }) => ReactNode } = {
  greet: GreetSlide,
  browser: BrowserSlide,
  grid4: Grid4Slide,
  timeline: TimelineSlide,
  tiers: TiersSlide,
  case: CaseSlide,
  industries: IndustriesSlide,
  job: JobSlide,
  article: ArticleSlide,
  dashboard: DashboardSlide,
  testimonial: TestimonialSlide,
  stats: StatsSlide,
  event: EventSlide,
  app: AppSlide,
  faq: FaqSlide,
  tips: TipsSlide,
  team: TeamSlide,
  logos: LogosSlide,
  code: CodeSlide,
  chat: ChatSlide,
  offer: OfferSlide,
  poll: PollSlide,
  bars: BarsSlide,
  roadmap: RoadmapSlide,
  values: ValuesSlide,
};

/** Renders a rich layout, or null for the classic slide types. */
export function RichSlide({ s, c }: { s: Slide; c: Palette }) {
  const C = RICH[s.t] as ((p: { s: Slide; c: Palette }) => ReactNode) | undefined;
  return C ? <C s={s} c={c} /> : null;
}

export { ICON_KINDS };
