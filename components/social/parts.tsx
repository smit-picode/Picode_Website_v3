"use client";

import { createContext, createElement, useContext, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

/**
 * Building blocks for the LinkedIn slides. Everything uses inline styles in CSS px
 * (no viewport units, no hover states, no Tailwind overrides from the admin theme) so the
 * live preview and the exported PNGs are pixel-identical.
 */

export const FONT_DISPLAY = "var(--font-outfit), 'Outfit', ui-sans-serif, system-ui, sans-serif";
export const FONT_BODY = "var(--font-poppins), 'Poppins', ui-sans-serif, system-ui, sans-serif";

/** Everything a slide needs to know about its look; templates override parts of it. */
export type Palette = {
  dark: boolean;
  ink: string;
  mut: string;
  sub: string;
  eb: string;
  hl: [string, string];
  /** True when the slide is part of a multi-slide carousel. */
  carousel: boolean;
  /** How coloured words look: gradient text, a marker highlight, a thick underline or outlined letters. */
  hlMode: "gradient" | "marker" | "underline" | "stroke";
  /** Marker / underline / outline colour, and the text colour on a marker. */
  mark: string;
  markInk: string;
  /** Small label in capitals. */
  ebCaps: boolean;
  card: CSSProperties;
  /** The highlighted ("winner") card of a comparison. */
  cardWin: CSSProperties;
  dot: { bg: string; fg: string; border?: string };
  chip: CSSProperties;
  btn: { bg: string; fg: string; shadow: string; border?: string };
};

/** The original look (Flow): light or dark with the accent gradient. */
export function palette(dark: boolean, accent: [string, string], carousel: boolean): Palette {
  const hl: [string, string] = dark ? ["#2DD4BF", "#77E9AE"] : accent;
  return {
    dark,
    carousel,
    ink: dark ? "#FFFFFF" : "#0B111F",
    mut: dark ? "#CBD5E1" : "#4E596C",
    sub: dark ? "#94A3B8" : "#768091",
    eb: dark ? "#2DD4BF" : accent[0],
    hl,
    hlMode: "gradient",
    mark: hl[0],
    markInk: dark ? "#0B1120" : "#FFFFFF",
    ebCaps: false,
    card: {
      borderRadius: 26,
      border: `1.5px solid ${dark ? "rgba(255,255,255,0.14)" : "#DEE2E8"}`,
      background: dark ? "rgba(255,255,255,0.06)" : "#FFFFFF",
      boxShadow: dark ? "none" : "0 18px 44px rgba(15,23,41,0.07)",
    },
    cardWin: { border: `2.5px solid ${dark ? "#2DD4BF" : accent[0]}` },
    dot: { bg: `linear-gradient(135deg, ${hl[0]}, ${hl[1]})`, fg: dark ? "#0B1120" : "#FFFFFF" },
    chip: { background: dark ? "rgba(255,255,255,0.08)" : "#F2F5F9", border: `1.5px solid ${dark ? "rgba(255,255,255,0.16)" : "#DEE2E8"}` },
    btn: {
      bg: `linear-gradient(90deg, ${hl[0]}, ${hl[1]})`,
      fg: dark ? "#0B1120" : "#FFFFFF",
      shadow: dark ? "0 16px 40px rgba(45,212,191,0.25)" : "0 16px 40px rgba(13,148,136,0.25)",
    },
  };
}

export const gradientText = (c: Palette): CSSProperties => ({
  backgroundImage: `linear-gradient(90deg, ${c.hl[0]}, ${c.hl[1]})`,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  WebkitTextFillColor: "transparent",
  // Each wrapped line gets the whole gradient, so the highlight never fades out mid-phrase.
  WebkitBoxDecorationBreak: "clone",
  boxDecorationBreak: "clone",
});

/** Style of the coloured words, per the template's highlight mode. */
export function hlStyle(c: Palette): CSSProperties {
  switch (c.hlMode) {
    case "marker":
      return { backgroundColor: c.mark, color: c.markInk, WebkitTextFillColor: c.markInk, padding: "0 0.14em", borderRadius: "0.12em", WebkitBoxDecorationBreak: "clone", boxDecorationBreak: "clone" };
    case "underline":
      return { textDecorationLine: "underline", textDecorationColor: c.mark, textDecorationThickness: "0.14em", textUnderlineOffset: "0.1em", textDecorationSkipInk: "none" };
    case "stroke":
      return { color: "transparent", WebkitTextFillColor: "transparent", WebkitTextStroke: `0.03em ${c.mark}` };
    default:
      return gradientText(c);
  }
}

/** Big numbers and the quote mark: gradient, or the template's solid / outlined accent. */
export function accentText(c: Palette): CSSProperties {
  if (c.hlMode === "gradient") return gradientText(c);
  if (c.hlMode === "stroke") return { color: "transparent", WebkitTextFillColor: "transparent", WebkitTextStroke: `0.025em ${c.mark}` };
  return { color: c.hlMode === "marker" ? c.eb : c.mark };
}

/** React style object → inline CSS text (for the hand-written HTML of edited text). */
const cssText = (st: CSSProperties) =>
  Object.entries(st)
    .map(([k, v]) => `${k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`).replace(/^webkit-/, "-webkit-")}:${v}`)
    .join(";");

const wrap: CSSProperties = { overflowWrap: "anywhere", wordBreak: "normal", margin: 0 };

/** Splits `text` around the first occurrence of `hl` and paints that phrase with the accent gradient. */
export function Highlighted({ text, hl, c }: { text: string; hl?: string; c: Palette }) {
  const k = hl ? text.indexOf(hl) : -1;
  if (!hl || k < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, k)}
      <span style={hlStyle(c)}>{hl}</span>
      {text.slice(k + hl.length)}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Editing text right on the slide                                      */
/* ------------------------------------------------------------------ */

/**
 * Set only around the slide that's open in the editor: its text becomes editable in place.
 * Thumbnails and downloads render without it, so they stay plain.
 */
export const EditCtx = createContext<((field: string, value: string) => void) | null>(null);
export const useEditing = () => useContext(EditCtx) !== null;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function htmlOf(value: string, hl: string | undefined, c: Palette) {
  const k = hl ? value.indexOf(hl) : -1;
  if (!hl || k < 0) return esc(value);
  return `${esc(value.slice(0, k))}<span style="${cssText(hlStyle(c))}">${esc(hl)}</span>${esc(value.slice(k + hl.length))}`;
}

type TxtProps = {
  /** Which field of the slide this text is (e.g. "title", "items.2.1"). */
  f: string;
  value: string;
  hl?: string;
  c: Palette;
  style?: CSSProperties;
  as?: "div" | "p" | "span";
  /** Shown faintly in the editor when the text is empty. */
  placeholder?: string;
  /** Rendered instead of an empty value outside the editor (e.g. a default button label). */
  fallback?: string;
};

/** A piece of slide text: plain in thumbnails and downloads, editable in place in the editor. */
export function Txt({ f, value, hl, c, style, as = "span", placeholder, fallback }: TxtProps) {
  const onEdit = useContext(EditCtx);
  if (!onEdit) {
    return createElement(as, { "data-field": f, style }, <Highlighted text={value || fallback || ""} hl={hl} c={c} />);
  }
  return <Editable f={f} value={value} hl={hl} c={c} style={style} as={as} placeholder={placeholder ?? fallback} onEdit={onEdit} />;
}

function Editable({ f, value, hl, c, style, as, placeholder, onEdit }: Required<Pick<TxtProps, "f" | "value" | "c" | "as">> & Pick<TxtProps, "hl" | "style" | "placeholder"> & { onEdit: (field: string, value: string) => void }) {
  const ref = useRef<HTMLElement>(null);
  const focused = useRef(false);
  const html = htmlOf(value, hl, c);
  // The DOM is written by hand (not by React) so typing never moves the caret; it's refreshed
  // from the saved value whenever the text isn't being edited (e.g. after a highlight change).
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !focused.current && el.innerHTML !== html) el.innerHTML = html;
  });
  return createElement(as, {
    ref,
    "data-field": f,
    "data-placeholder": placeholder,
    className: "social-editable",
    contentEditable: "plaintext-only",
    suppressContentEditableWarning: true,
    spellCheck: true,
    style: { ...style, cursor: "text", minWidth: 40 },
    onFocus: () => {
      focused.current = true;
    },
    onBlur: () => {
      focused.current = false;
      if (ref.current) ref.current.innerHTML = htmlOf(ref.current.textContent ?? "", hl, c);
    },
    onInput: () => onEdit(f, (ref.current?.textContent ?? "").replace(/\s*\n\s*/g, " ")),
    onKeyDown: (e: KeyboardEvent) => {
      // Slide text is single-paragraph: Enter or Escape finish editing.
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        (e.currentTarget as HTMLElement).blur();
      }
      e.stopPropagation();
    },
  });
}

export function Eyebrow({ label, c, center, placeholder = "Small label", fallback }: { label?: string; c: Palette; center?: boolean; placeholder?: string; fallback?: string }) {
  const editing = useEditing();
  if (!label && !fallback && !editing) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, justifyContent: center ? "center" : "flex-start" }}>
      <span style={{ width: 36, height: 2, background: c.eb, flexShrink: 0 }} />
      <Txt
        f="eb"
        value={label ?? ""}
        c={c}
        placeholder={placeholder}
        fallback={fallback}
        style={{ ...wrap, fontFamily: FONT_BODY, fontWeight: c.ebCaps ? 600 : 500, fontSize: c.ebCaps ? 19 : 22, lineHeight: 1.3, color: c.eb, letterSpacing: c.ebCaps ? "0.14em" : "0.01em", textTransform: c.ebCaps ? "uppercase" : "none" }}
      />
    </div>
  );
}

export function Heading({ text, hl, size, c, center, f = "title" }: { text: string; hl?: string; size: number; c: Palette; center?: boolean; f?: string }) {
  return (
    <Txt
      as="div"
      f={f}
      value={text}
      hl={hl}
      c={c}
      placeholder="Headline"
      style={{
        ...wrap,
        fontFamily: FONT_DISPLAY,
        fontWeight: 600,
        fontSize: size,
        lineHeight: 1.04,
        letterSpacing: "-0.02em",
        color: c.ink,
        textAlign: center ? "center" : "left",
      }}
    />
  );
}

export function Para({ text, size = 30, c, center, f = "body", placeholder = "Add a paragraph" }: { text: string; size?: number; c: Palette; center?: boolean; f?: string; placeholder?: string }) {
  const editing = useEditing();
  if (!text && !editing) return null;
  return (
    <Txt
      as="p"
      f={f}
      value={text}
      c={c}
      placeholder={placeholder}
      style={{ ...wrap, fontFamily: FONT_BODY, fontWeight: 400, fontSize: size, lineHeight: 1.52, color: c.mut, textAlign: center ? "center" : "left" }}
    />
  );
}

export function Card({ c, style, children }: { c: Palette; style?: CSSProperties; children: ReactNode }) {
  return (
    <div
      style={{
        padding: "26px 30px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        minWidth: 0,
        ...c.card,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Gradient circle with a number or a tick. */
export function Dot({ c, size = 50, children }: { c: Palette; size?: number; children: ReactNode }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 999,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        background: c.dot.bg,
        color: c.dot.fg,
        border: c.dot.border,
        boxSizing: "border-box",
        fontFamily: FONT_DISPLAY,
        fontWeight: 600,
        fontSize: Math.round(size * 0.4),
        lineHeight: 1,
      }}
    >
      {children}
    </span>
  );
}

export function Tick({ size = 20, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Cross({ size = 20, color = "currentColor" }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke={color} strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}

/** The Picode symbol (inlined from logo/picode-logo-colored-symbol.svg so exports never wait on an image request). */
export function PicodeMark({ height = 38, id }: { height?: number; id: string }) {
  return (
    <svg height={height} width={(height * 108) / 78} viewBox="0 0 108 78" fill="none" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <defs>
        <linearGradient id={`${id}-a`} x1="38.2287" y1="0" x2="38.2287" y2="77.0084" gradientUnits="userSpaceOnUse">
          <stop stopColor="#68DCE1" />
          <stop offset="1" stopColor="#77E9AE" />
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="87.6929" y1="57.9095" x2="100.411" y2="71.2265" gradientUnits="userSpaceOnUse">
          <stop stopColor="#68DCE1" />
          <stop offset="1" stopColor="#77E9AE" />
        </linearGradient>
      </defs>
      <path
        d="M63.9027 0L63.8347 0.0649351C62.6497 0.62616 38.1923 9.09555 38.1923 9.09555L12.5984 0.0510204L12.5449 0L0.277344 11.7161L0.287057 11.7393L0.277344 11.7486L0.291913 11.7625C0.291913 11.7625 9.07252 31.2199 9.07252 38.1725C9.07252 38.2839 9.07252 38.3952 9.07252 38.5019C9.07252 38.6132 9.07252 38.8312 9.07252 38.8312L2.34622 58.7755L0.277344 65.2922L12.5449 77.0084L24.8125 65.2922L22.7485 58.7802L16.0222 38.8358C16.0222 38.7291 16.0222 38.6178 16.0222 38.5111C16.0222 38.3998 16.0222 38.2931 16.0222 38.1818C16.0222 32.7783 20.0823 23.7291 21.8937 19.9629L38.1971 15.3386C38.304 15.3386 48.5027 17.2727 54.2285 19.2857C55.8117 22.5093 60.4303 32.4165 60.4303 38.1772C60.4303 38.2885 60.4303 38.3998 60.4303 38.5065C60.4303 38.6178 60.4303 38.8358 60.4303 38.8358L53.704 58.7802L51.64 65.2922L63.9076 77.0084L76.1752 65.2922L74.1111 58.7802L67.3848 38.8358C67.3848 38.7291 67.3848 38.6178 67.3848 38.5111C67.3848 38.3998 67.3848 38.2931 67.3848 38.1818C67.3848 31.2291 76.1654 11.7672 76.1654 11.7672L76.18 11.7532L76.1703 11.744L76.18 11.7208L63.9027 0Z"
        fill={`url(#${id}-a)`}
      />
      <path d="M94.3585 51.5435L81.0273 64.2754L94.3585 77.0073L107.69 64.2754L94.3585 51.5435Z" fill={`url(#${id}-b)`} />
    </svg>
  );
}
