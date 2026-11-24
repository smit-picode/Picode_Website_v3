import { palette, type Palette } from "@/components/social/parts";
import type { DecorId } from "@/components/social/templates";

/**
 * Carousel templates. Each is a complete look built from the website's colours (teal #2DD4BF,
 * sky #38BDF8, mint #77E9AE, ink #0B111F): background, background design, text colours, how
 * coloured words are marked, cards, number dots, tags and buttons.
 *
 * mode: "auto" follows the post's light → dark setting; "light" / "dark" / "bold" fix it
 * ("bold" = saturated colour background with white text).
 */
export type Theme = {
  mode: "auto" | "light" | "dark" | "bold";
  /** Background tones per slide (cycled); the panorama blends them into one continuous gradient. */
  tones: { light: string[]; dark: string[]; bold?: string[] };
  decor: DecorId;
  /** Draw the background design in one colour (e.g. white on a bold background). */
  mono?: string;
  /** Strength of the glow layer (1 = normal). */
  glow?: number;
  look?: (base: Palette) => Partial<Palette>;
};

const INK = "#0B111F";
const TEAL = "#2DD4BF";
const TEAL6 = "#0D9488";
const TEAL7 = "#0F766E";
const SKY = "#38BDF8";
const SKY6 = "#0284C7";
const MINT = "#77E9AE";

const STD_LIGHT = ["#F2FBFA", "#FFFFFF", "#EEF6FB"];
const STD_DARK = ["#0B1120", "#0B1A22", "#0D1526"];

export const THEMES: Record<string, Theme> = {
  /* The original. */
  flow: { mode: "auto", tones: { light: STD_LIGHT, dark: STD_DARK }, decor: "flow" },

  /* Always dark, neon teal grid and glowing outlined cards. */
  midnight: {
    mode: "dark",
    tones: { light: STD_LIGHT, dark: ["#050B18", "#071226", "#060E1F"] },
    decor: "grid",
    glow: 1.2,
    look: () => ({
      eb: TEAL,
      ebCaps: true,
      hl: [TEAL, SKY],
      mut: "#A5B4CB",
      card: { borderRadius: 18, background: "rgba(45,212,191,0.06)", border: "1.5px solid rgba(45,212,191,0.4)", boxShadow: "0 0 36px rgba(45,212,191,0.14), inset 0 0 24px rgba(45,212,191,0.05)" },
      cardWin: { border: `2.5px solid ${SKY}`, boxShadow: "0 0 44px rgba(56,189,248,0.28)" },
      dot: { bg: "transparent", fg: TEAL, border: `2px solid ${TEAL}` },
      chip: { background: "rgba(45,212,191,0.08)", border: "1.5px solid rgba(45,212,191,0.45)", borderRadius: 8 },
      btn: { bg: "transparent", fg: TEAL, border: `3px solid ${TEAL}`, shadow: "0 0 40px rgba(45,212,191,0.35)" },
    }),
  },

  /* Saturated teal → sky gradient running the length of the carousel; white text and glass cards. */
  ocean: {
    mode: "bold",
    tones: { light: STD_LIGHT, dark: STD_DARK, bold: [TEAL6, SKY6, TEAL7, "#0369A1"] },
    decor: "waves",
    mono: "#FFFFFF",
    glow: 0.6,
    look: () => ({
      ink: "#FFFFFF",
      mut: "rgba(255,255,255,0.86)",
      sub: "rgba(255,255,255,0.72)",
      eb: "#CCFBF1",
      ebCaps: true,
      hlMode: "marker",
      mark: "#FFFFFF",
      markInk: TEAL7,
      card: { borderRadius: 24, background: "rgba(255,255,255,0.14)", border: "1.5px solid rgba(255,255,255,0.32)", boxShadow: "0 20px 50px rgba(2,32,48,0.18)" },
      cardWin: { background: "rgba(255,255,255,0.24)", border: "2.5px solid #FFFFFF" },
      dot: { bg: "#FFFFFF", fg: TEAL7 },
      chip: { background: "rgba(255,255,255,0.16)", border: "1.5px solid rgba(255,255,255,0.4)" },
      btn: { bg: "#FFFFFF", fg: TEAL7, shadow: "0 18px 40px rgba(2,32,48,0.25)" },
    }),
  },

  /* Neo-brutalist: white, thick ink outlines, hard offset shadows, teal marker highlights. */
  blocks: {
    mode: "light",
    tones: { light: ["#FFFFFF", "#F0FDFA", "#FFFFFF"], dark: STD_DARK },
    decor: "blocks",
    glow: 0,
    look: () => ({
      ink: INK,
      mut: "#334155",
      sub: "#475569",
      eb: INK,
      ebCaps: true,
      hlMode: "marker",
      mark: TEAL,
      markInk: INK,
      card: { borderRadius: 16, background: "#FFFFFF", border: `3px solid ${INK}`, boxShadow: `10px 10px 0 ${INK}` },
      cardWin: { background: "#CCFBF1", border: `3px solid ${INK}`, boxShadow: `10px 10px 0 ${TEAL6}` },
      dot: { bg: TEAL, fg: INK, border: `3px solid ${INK}` },
      chip: { background: "#FFFFFF", border: `2.5px solid ${INK}`, boxShadow: `4px 4px 0 ${INK}`, borderRadius: 10 },
      btn: { bg: TEAL, fg: INK, border: `3px solid ${INK}`, shadow: `8px 8px 0 ${INK}` },
    }),
  },

  /* Deep gradient with drifting colour light and frosted glass cards. */
  glass: {
    mode: "dark",
    tones: { light: STD_LIGHT, dark: ["#0B1120", "#0F2236", "#121A36"] },
    decor: "aurora",
    glow: 1.3,
    look: () => ({
      hl: [MINT, SKY],
      eb: MINT,
      mut: "#C7D2E3",
      card: { borderRadius: 32, background: "rgba(255,255,255,0.08)", border: "1.5px solid rgba(255,255,255,0.2)", boxShadow: "0 30px 60px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.25)" },
      cardWin: { border: `2px solid ${MINT}`, background: "rgba(119,233,174,0.1)" },
      dot: { bg: `linear-gradient(135deg, ${MINT}, ${SKY})`, fg: "#0B1120" },
      chip: { background: "rgba(255,255,255,0.1)", border: "1.5px solid rgba(255,255,255,0.22)" },
      btn: { bg: `linear-gradient(90deg, ${MINT}, ${SKY})`, fg: "#0B1120", shadow: "0 18px 46px rgba(56,189,248,0.3)" },
    }),
  },

  /* Fresh mint background, soft pill cards, thick teal underlines. */
  mint: {
    mode: "light",
    tones: { light: ["#ECFDF5", "#F0FDFA", "#ECFEFF"], dark: STD_DARK },
    decor: "ribbon",
    glow: 0.7,
    look: () => ({
      eb: TEAL7,
      hlMode: "underline",
      mark: TEAL,
      card: { borderRadius: 34, background: "#FFFFFF", border: "none", boxShadow: "0 24px 50px rgba(13,148,136,0.13)" },
      cardWin: { background: "#F0FDFA", border: `2.5px solid ${TEAL}` },
      dot: { bg: "#CCFBF1", fg: TEAL7 },
      chip: { background: "#CCFBF1", border: "none", color: TEAL7 },
      btn: { bg: INK, fg: "#FFFFFF", shadow: "0 18px 40px rgba(11,17,31,0.2)" },
    }),
  },

  /* Line art: white, outlined cards and outlined (stroked) coloured words. */
  lineart: {
    mode: "light",
    tones: { light: ["#FFFFFF", "#FFFFFF", "#F8FAFC"], dark: STD_DARK },
    decor: "circuit",
    glow: 0,
    look: () => ({
      eb: TEAL6,
      ebCaps: true,
      hlMode: "stroke",
      mark: TEAL6,
      card: { borderRadius: 22, background: "transparent", border: `2px solid ${TEAL6}`, boxShadow: "none" },
      cardWin: { border: `3px solid ${SKY6}`, background: "rgba(56,189,248,0.05)" },
      dot: { bg: "#FFFFFF", fg: TEAL6, border: `2px solid ${TEAL6}` },
      chip: { background: "transparent", border: `2px solid ${TEAL6}` },
      btn: { bg: "transparent", fg: TEAL6, border: `3px solid ${TEAL6}`, shadow: "none" },
    }),
  },

  /* Soft sunrise gradient with light beams and a horizon. */
  sunrise: {
    mode: "light",
    tones: { light: ["#E6FFFA", "#E0F2FE", "#F0FDF4"], dark: STD_DARK },
    decor: "spotlight",
    look: () => ({
      hl: [SKY6, TEAL6],
      eb: SKY6,
      card: { borderRadius: 28, background: "rgba(255,255,255,0.72)", border: "1.5px solid rgba(255,255,255,0.95)", boxShadow: "0 24px 60px rgba(2,132,199,0.12)" },
      cardWin: { border: `2.5px solid ${SKY6}`, background: "rgba(255,255,255,0.9)" },
      dot: { bg: `linear-gradient(135deg, ${SKY6}, ${TEAL6})`, fg: "#FFFFFF" },
      btn: { bg: `linear-gradient(90deg, ${SKY6}, ${TEAL6})`, fg: "#FFFFFF", shadow: "0 18px 40px rgba(2,132,199,0.28)" },
    }),
  },

  /* Flat ink, solid cards, teal marker highlights and huge slide numbers. */
  ink: {
    mode: "dark",
    tones: { light: STD_LIGHT, dark: [INK, INK, INK] },
    decor: "minimal",
    glow: 0.25,
    look: () => ({
      eb: TEAL,
      ebCaps: true,
      hlMode: "marker",
      mark: TEAL,
      markInk: INK,
      mut: "#B6C2D4",
      card: { borderRadius: 20, background: "#141E33", border: "none", boxShadow: "none" },
      cardWin: { background: "#0F2A2E", border: `2px solid ${TEAL}` },
      dot: { bg: TEAL, fg: INK },
      chip: { background: "#1A2640", border: "none" },
      btn: { bg: TEAL, fg: INK, shadow: "none" },
    }),
  },

  /* The logo's diamond: sharp outlined cards linked by a dashed path. */
  geometric: {
    mode: "auto",
    tones: { light: ["#FFFFFF", "#F5FBFA", "#F5F9FD"], dark: STD_DARK },
    decor: "shapes",
    glow: 0.5,
    look: (b) => ({
      ebCaps: true,
      card: { borderRadius: 6, background: b.dark ? "rgba(255,255,255,0.04)" : "#FFFFFF", border: `2px solid ${b.dark ? "rgba(45,212,191,0.45)" : "rgba(13,148,136,0.45)"}`, boxShadow: "none" },
      cardWin: { border: `3px solid ${b.dark ? TEAL : TEAL6}` },
      dot: { bg: b.dot.bg, fg: b.dot.fg },
      chip: { background: "transparent", border: `1.5px solid ${b.dark ? "rgba(45,212,191,0.5)" : "rgba(13,148,136,0.5)"}`, borderRadius: 4 },
      btn: { ...b.btn, shadow: "none" },
    }),
  },

  /* Bold slanted bands; cards with a thick teal edge and sky marker highlights. */
  diagonal: {
    mode: "auto",
    tones: { light: ["#FBFEFE", "#FFFFFF", "#F7FBFE"], dark: STD_DARK },
    decor: "stripes",
    glow: 0.4,
    look: (b) => ({
      ebCaps: true,
      hlMode: "marker",
      mark: b.dark ? "rgba(45,212,191,0.28)" : "rgba(56,189,248,0.28)",
      markInk: b.ink,
      card: { borderRadius: 4, background: b.dark ? "rgba(255,255,255,0.05)" : "#FFFFFF", border: "none", borderLeft: `8px solid ${TEAL}`, boxShadow: b.dark ? "none" : "0 18px 40px rgba(15,23,41,0.08)" },
      cardWin: { borderLeft: `8px solid ${SKY}`, background: b.dark ? "rgba(56,189,248,0.08)" : "#F0F9FF" },
      chip: { background: b.dark ? "rgba(255,255,255,0.08)" : "#F0F9FF", border: "none", borderRadius: 4 },
    }),
  },
};

/* ------------------------------------------------------------------ */
/* Style presets used by the illustrated templates                      */
/* ------------------------------------------------------------------ */

type Look = (b: Palette) => Partial<Palette>;

const softLight = (hl: [string, string], eb: string, radius: number | string = 24, extra: Partial<Palette> = {}): Look => () => ({
  hl,
  eb,
  card: { borderRadius: radius, background: "#FFFFFF", border: "1.5px solid #E2EEF0", boxShadow: "0 18px 44px rgba(13,148,136,0.09)" },
  cardWin: { border: `2.5px solid ${hl[0]}` },
  dot: { bg: `linear-gradient(135deg, ${hl[0]}, ${hl[1]})`, fg: "#FFFFFF" },
  chip: { background: "#F1F8FA", border: "1.5px solid #DDEBEF" },
  btn: { bg: `linear-gradient(90deg, ${hl[0]}, ${hl[1]})`, fg: "#FFFFFF", shadow: `0 16px 40px ${hl[0]}44` },
  ...extra,
});

const outlineLight = (color: string, radius: number, dashed = false, extra: Partial<Palette> = {}): Look => () => ({
  eb: color,
  ebCaps: true,
  hl: [color, color],
  card: { borderRadius: radius, background: "rgba(255,255,255,0.85)", border: `2px ${dashed ? "dashed" : "solid"} ${color}`, boxShadow: "none" },
  cardWin: { border: `3px solid ${color}`, background: `${color}0D` },
  dot: { bg: "#FFFFFF", fg: color, border: `2px solid ${color}` },
  chip: { background: "transparent", border: `2px solid ${color}`, borderRadius: radius },
  btn: { bg: "transparent", fg: color, border: `3px solid ${color}`, shadow: "none" },
  ...extra,
});

const hardLight = (shadow: string, mark: string, extra: Partial<Palette> = {}): Look => () => ({
  ink: INK,
  eb: INK,
  ebCaps: true,
  hlMode: "marker",
  mark,
  markInk: INK,
  card: { borderRadius: 14, background: "#FFFFFF", border: `2.5px solid ${INK}`, boxShadow: `8px 8px 0 ${shadow}` },
  cardWin: { background: "#F0FDFA", border: `2.5px solid ${INK}`, boxShadow: `8px 8px 0 ${INK}` },
  dot: { bg: mark, fg: INK, border: `2.5px solid ${INK}` },
  chip: { background: "#FFFFFF", border: `2px solid ${INK}`, borderRadius: 10, boxShadow: `3px 3px 0 ${shadow}` },
  btn: { bg: mark, fg: INK, border: `3px solid ${INK}`, shadow: `6px 6px 0 ${INK}` },
  ...extra,
});

const glassDark = (hl: [string, string], eb: string, radius = 28): Look => () => ({
  hl,
  eb,
  ebCaps: true,
  mut: "#C3CEDF",
  card: { borderRadius: radius, background: "rgba(255,255,255,0.07)", border: "1.5px solid rgba(255,255,255,0.18)", boxShadow: "0 24px 60px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.2)" },
  cardWin: { border: `2px solid ${hl[0]}`, background: "rgba(255,255,255,0.1)" },
  dot: { bg: `linear-gradient(135deg, ${hl[0]}, ${hl[1]})`, fg: "#0B1120" },
  chip: { background: "rgba(255,255,255,0.08)", border: "1.5px solid rgba(255,255,255,0.2)" },
  btn: { bg: `linear-gradient(90deg, ${hl[0]}, ${hl[1]})`, fg: "#0B1120", shadow: `0 18px 46px ${hl[0]}55` },
});

const neonDark = (color: string): Look => () => ({
  eb: color,
  ebCaps: true,
  hl: [color, SKY],
  mut: "#A9B8CC",
  card: { borderRadius: 14, background: `${color}0F`, border: `1.5px solid ${color}66`, boxShadow: `0 0 34px ${color}22` },
  cardWin: { border: `2.5px solid ${color}`, boxShadow: `0 0 44px ${color}44` },
  dot: { bg: "transparent", fg: color, border: `2px solid ${color}` },
  chip: { background: `${color}14`, border: `1.5px solid ${color}77`, borderRadius: 8 },
  btn: { bg: "transparent", fg: color, border: `3px solid ${color}`, shadow: `0 0 36px ${color}55` },
});

const solidDark = (mark: string, cardBg: string): Look => () => ({
  eb: mark,
  ebCaps: true,
  hlMode: "marker",
  mark,
  markInk: INK,
  mut: "#B6C2D4",
  card: { borderRadius: 18, background: cardBg, border: "none", boxShadow: "none" },
  cardWin: { background: cardBg, border: `2px solid ${mark}` },
  dot: { bg: mark, fg: INK },
  chip: { background: cardBg, border: "none" },
  btn: { bg: mark, fg: INK, shadow: "none" },
});

/** Code-editor look: flat panels and a mint accent. */
const ideDark: Look = () => ({
  eb: MINT,
  ebCaps: true,
  hl: [MINT, SKY],
  mut: "#AEB9CB",
  card: { borderRadius: 10, background: "#161B26", border: "1px solid #263042", boxShadow: "0 18px 40px rgba(0,0,0,0.3)" },
  cardWin: { border: `1.5px solid ${MINT}` },
  dot: { bg: "#1F2735", fg: MINT, border: "1.5px solid #2E3A50" },
  chip: { background: "#1C2330", border: "1px solid #2E3A50", borderRadius: 6 },
  btn: { bg: MINT, fg: "#0D1117", shadow: "none" },
});

/** Terminal look: dashed panels and a green-teal marker. */
const termDark = (color: string): Look => () => ({
  eb: color,
  ebCaps: true,
  hlMode: "marker",
  mark: color,
  markInk: "#03100C",
  mut: "#9FB7AE",
  card: { borderRadius: 6, background: `${color}0A`, border: `1.5px dashed ${color}88`, boxShadow: "none" },
  cardWin: { border: `2px solid ${color}` },
  dot: { bg: "transparent", fg: color, border: `1.5px dashed ${color}` },
  chip: { background: "transparent", border: `1.5px dashed ${color}99`, borderRadius: 4 },
  btn: { bg: color, fg: "#03100C", shadow: `0 0 30px ${color}55` },
});

/** Paper look: white sheets with a soft edge and a mint marker. */
const paperLight: Look = () => ({
  eb: TEAL7,
  ebCaps: true,
  hlMode: "marker",
  mark: "rgba(119,233,174,0.45)",
  markInk: INK,
  card: { borderRadius: 6, background: "#FFFFFF", border: "1px solid #E2E8F0", boxShadow: "0 2px 0 #E2E8F0, 0 14px 30px rgba(15,23,41,0.06)" },
  cardWin: { border: `2px solid ${TEAL6}` },
  dot: { bg: "#F0FDF4", fg: TEAL7, border: `1.5px solid ${MINT}` },
  chip: { background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 4 },
  btn: { bg: INK, fg: "#FFFFFF", shadow: "0 10px 24px rgba(11,17,31,0.18)" },
});

/** White text on a saturated background. */
const boldWhite = (markInk: string): Look => () => ({
  ink: "#FFFFFF",
  mut: "rgba(255,255,255,0.86)",
  sub: "rgba(255,255,255,0.72)",
  eb: "#CCFBF1",
  ebCaps: true,
  hlMode: "marker",
  mark: "#FFFFFF",
  markInk,
  card: { borderRadius: 24, background: "rgba(255,255,255,0.14)", border: "1.5px solid rgba(255,255,255,0.32)", boxShadow: "0 20px 50px rgba(2,32,48,0.18)" },
  cardWin: { background: "rgba(255,255,255,0.24)", border: "2.5px solid #FFFFFF" },
  dot: { bg: "#FFFFFF", fg: markInk },
  chip: { background: "rgba(255,255,255,0.16)", border: "1.5px solid rgba(255,255,255,0.4)" },
  btn: { bg: "#FFFFFF", fg: markInk, shadow: "0 18px 40px rgba(2,32,48,0.25)" },
});

const L = (light: string[]) => ({ light, dark: STD_DARK });
const D = (dark: string[]) => ({ light: STD_LIGHT, dark });

const MORE_THEMES: Record<string, Theme> = {
  // Tech & devices
  devices: { mode: "light", tones: L(["#F5FBFF", "#FFFFFF", "#F2FBFA"]), decor: "devices", glow: 0.6, look: softLight([SKY6, TEAL6], SKY6, 24) },
  datacenter: { mode: "dark", tones: D(["#070C17", "#0A1322", "#08101C"]), decor: "datacenter", glow: 1, look: neonDark(MINT) },
  databases: { mode: "light", tones: L(["#F3FAFB", "#FFFFFF", "#F0F7FB"]), decor: "databases", glow: 0.5, look: softLight([TEAL6, SKY6], TEAL6, 14, { hlMode: "marker", mark: "rgba(45,212,191,0.32)", markInk: INK, ebCaps: true }) },
  clouds: { mode: "light", tones: L(["#EAF6FF", "#F4FAFF", "#ECFBF8"]), decor: "clouds", glow: 0.7, look: softLight([SKY6, SKY], SKY6, 32) },
  code: { mode: "dark", tones: D(["#0D1117", "#0F1520", "#0D1117"]), decor: "code", glow: 0.7, look: ideDark },
  terminal: { mode: "dark", tones: D(["#050A0F", "#06100F", "#050A0F"]), decor: "terminal", glow: 0.5, look: termDark(TEAL) },
  network: { mode: "dark", tones: D(["#060B18", "#0A1224", "#071022"]), decor: "network", glow: 1, look: glassDark([SKY, TEAL], SKY) },
  chips: { mode: "dark", tones: D(["#08110F", "#0A1716", "#07120F"]), decor: "chips", glow: 0.8, look: neonDark(TEAL) },
  charts: { mode: "light", tones: L(["#F4FBF8", "#FFFFFF", "#F3F8FC"]), decor: "charts", glow: 0.6, look: softLight([TEAL6, SKY6], TEAL6, 18, { hlMode: "underline", mark: SKY }) },
  mobile: { mode: "light", tones: L(["#ECFDF5", "#F0FDFA", "#ECFEFF"]), decor: "mobile", glow: 0.7, look: softLight([TEAL6, TEAL], TEAL7, 36) },
  security: { mode: "dark", tones: D(["#06101A", "#081624", "#06111C"]), decor: "security", glow: 0.8, look: solidDark(TEAL, "#0E1A2B") },
  neural: { mode: "dark", tones: D(["#0A0F1F", "#101632", "#0B1124"]), decor: "neural", glow: 1.1, look: glassDark([MINT, SKY], MINT) },
  binary: { mode: "dark", tones: D(["#03100C", "#041611", "#03100C"]), decor: "binary", glow: 0.6, look: termDark(MINT) },
  rocket: { mode: "dark", tones: D(["#050816", "#0A0F2A", "#060B1F"]), decor: "rocket", glow: 0.8, look: glassDark([SKY, MINT], SKY, 30) },
  // Work & ideas
  chat: { mode: "light", tones: L(["#F0F9FF", "#FFFFFF", "#F0FDFA"]), decor: "chat", glow: 0.6, look: softLight([SKY6, TEAL6], SKY6, "28px 28px 28px 8px") },
  docs: { mode: "light", tones: L(["#F8FBFC", "#FFFFFF", "#F6FAFB"]), decor: "docs", glow: 0.4, look: paperLight },
  flowchart: { mode: "light", tones: L(["#F7FBFD", "#FFFFFF", "#F5FAFC"]), decor: "flowchart", glow: 0.5, look: outlineLight(SKY6, 12, true) },
  gears: { mode: "light", tones: L(["#F7FAFC", "#FFFFFF", "#F2F7F9"]), decor: "gears", glow: 0.5, look: hardLight("rgba(13,148,136,0.45)", TEAL) },
  // Shapes & patterns
  hexagons: { mode: "light", tones: L(["#FFFFFF", "#F5FBFA", "#FFFFFF"]), decor: "hexagons", glow: 0.5, look: outlineLight(TEAL6, 4) },
  isometric: { mode: "light", tones: L(["#F6F9FC", "#FFFFFF", "#F4F8FB"]), decor: "isometric", glow: 0.5, look: softLight([SKY6, TEAL6], SKY6, 10, { card: { borderRadius: 10, background: "#FFFFFF", border: "1.5px solid #DCE8F2", boxShadow: "12px 12px 0 rgba(2,132,199,0.16)" } }) },
  topo: { mode: "light", tones: L(["#F1FBF6", "#F7FCFA", "#EEF9F4"]), decor: "topo", glow: 0.6, look: softLight([TEAL7, TEAL6], TEAL7, 20, { hlMode: "underline", mark: MINT }) },
  confetti: { mode: "light", tones: L(["#FFFFFF", "#FFFFFF", "#FBFEFE"]), decor: "confetti", glow: 0.4, look: hardLight("rgba(56,189,248,0.55)", MINT) },
  orbit: { mode: "dark", tones: D(["#04070F", "#070C1C", "#050914"]), decor: "orbit", glow: 0.9, look: glassDark([SKY, MINT], SKY, 999) },
  pixels: { mode: "light", tones: L(["#FFFFFF", "#FFFFFF", "#F8FBFD"]), decor: "pixels", glow: 0.4, look: outlineLight(SKY6, 0) },
  sunburst: { mode: "bold", tones: { light: STD_LIGHT, dark: STD_DARK, bold: [TEAL6, "#0E9F95", SKY6] }, decor: "sunburst", mono: "#FFFFFF", glow: 0.6, look: boldWhite(TEAL7) },
  blobs: { mode: "light", tones: L(["#F0FDFA", "#F0F9FF", "#F0FDF4"]), decor: "blobs", glow: 0.5, look: softLight([TEAL6, SKY6], TEAL6, 40, { hlMode: "underline", mark: TEAL }) },
};
Object.assign(THEMES, MORE_THEMES);

/* ------------------------------------------------------------------ */
/* Festivals                                                            */
/* ------------------------------------------------------------------ */

/** Warm night look: light text, glassy cards, a festive gradient. */
const festDark = (hl: [string, string], eb: string): Look => () => ({
  hl,
  eb,
  ebCaps: true,
  ink: "#FFFFFF",
  mut: "rgba(255,248,235,0.82)",
  sub: "rgba(255,248,235,0.6)",
  card: { borderRadius: 26, background: "rgba(255,255,255,0.08)", border: `1.5px solid ${hl[0]}55`, boxShadow: "0 24px 60px rgba(0,0,0,0.3)" },
  cardWin: { border: `2px solid ${hl[0]}` },
  dot: { bg: `linear-gradient(135deg, ${hl[0]}, ${hl[1]})`, fg: "#1A0B05" },
  chip: { background: "rgba(255,255,255,0.1)", border: `1.5px solid ${hl[0]}55` },
  btn: { bg: `linear-gradient(90deg, ${hl[0]}, ${hl[1]})`, fg: "#1A0B05", shadow: `0 18px 40px ${hl[0]}55` },
});

/** Bright day look: dark text and a festive gradient. */
const festLight = (hl: [string, string], eb: string): Look => () => ({
  hl,
  eb,
  ebCaps: true,
  ink: "#1C1917",
  mut: "#57534E",
  sub: "#78716C",
  card: { borderRadius: 26, background: "rgba(255,255,255,0.92)", border: `1.5px solid ${hl[0]}33`, boxShadow: `0 20px 50px ${hl[0]}22` },
  cardWin: { border: `2.5px solid ${hl[0]}` },
  dot: { bg: `linear-gradient(135deg, ${hl[0]}, ${hl[1]})`, fg: "#FFFFFF" },
  chip: { background: `${hl[0]}14`, border: `1.5px solid ${hl[0]}40` },
  btn: { bg: `linear-gradient(90deg, ${hl[0]}, ${hl[1]})`, fg: "#FFFFFF", shadow: `0 18px 40px ${hl[0]}44` },
});

/** Saturated colour background with white text and gold words. */
const festBold = (gold: string): Look => () => ({
  ink: "#FFFFFF",
  mut: "rgba(255,255,255,0.88)",
  sub: "rgba(255,255,255,0.7)",
  eb: gold,
  ebCaps: true,
  hl: [gold, "#FFFFFF"],
  card: { borderRadius: 24, background: "rgba(255,255,255,0.14)", border: "1.5px solid rgba(255,255,255,0.32)", boxShadow: "none" },
  cardWin: { border: `2.5px solid ${gold}` },
  dot: { bg: gold, fg: "#4A0420" },
  chip: { background: "rgba(255,255,255,0.16)", border: "1.5px solid rgba(255,255,255,0.4)" },
  btn: { bg: gold, fg: "#4A0420", shadow: "0 18px 40px rgba(0,0,0,0.25)" },
});

const FESTIVE_THEMES: Record<string, Theme> = {
  diwali: { mode: "dark", tones: D(["#1A0820", "#2A0B1E", "#1F0A26"]), decor: "diwali", glow: 0.6, look: festDark(["#FBBF24", "#F97316"], "#FCD34D") },
  holi: { mode: "light", tones: L(["#FFFDF8", "#FFFFFF", "#FFF8FB"]), decor: "holi", glow: 0.3, look: festLight(["#EC4899", "#F59E0B"], "#DB2777") },
  christmas: { mode: "dark", tones: D(["#0B2A1E", "#0E3324", "#0A261B"]), decor: "christmas", glow: 0.5, look: festDark(["#F87171", "#FBBF24"], "#FCA5A5") },
  newyear: { mode: "dark", tones: D(["#070B1F", "#0B1030", "#080C24"]), decor: "newyear", glow: 0.7, look: festDark(["#FBBF24", "#FDE68A"], "#FDE68A") },
  eidfitr: { mode: "dark", tones: D(["#06281F", "#073029", "#062A22"]), decor: "eidfitr", glow: 0.6, look: festDark(["#FCD34D", "#FDE68A"], "#FCD34D") },
  eidadha: { mode: "dark", tones: D(["#072432", "#082838", "#072432"]), decor: "eidadha", glow: 0.6, look: festDark(["#FCD34D", "#5EEAD4"], "#FCD34D") },
  independence: { mode: "light", tones: L(["#FFFFFF", "#FFFDF8", "#FFFFFF"]), decor: "independence", glow: 0.2, look: festLight(["#FF9933", "#138808"], "#000080") },
  republic: { mode: "light", tones: L(["#F8FAFC", "#FFFFFF", "#F8FAFC"]), decor: "republic", glow: 0.2, look: festLight(["#FF9933", "#138808"], "#000080") },
  ganesh: { mode: "light", tones: L(["#FFF7ED", "#FFFBEB", "#FFF7ED"]), decor: "ganesh", glow: 0.3, look: festLight(["#EA580C", "#F59E0B"], "#C2410C") },
  navratri: { mode: "bold", tones: { light: STD_LIGHT, dark: STD_DARK, bold: ["#7A0B4D", "#8E1159", "#6E0A45"] }, decor: "navratri", glow: 0.4, look: festBold("#FDE047") },
  dussehra: { mode: "dark", tones: D(["#2A0A0A", "#3A0D0B", "#2A0A0A"]), decor: "dussehra", glow: 0.6, look: festDark(["#FB923C", "#FBBF24"], "#FDBA74") },
  durgapuja: { mode: "bold", tones: { light: STD_LIGHT, dark: STD_DARK, bold: ["#B91C1C", "#9F1239", "#B91C1C"] }, decor: "durgapuja", glow: 0.3, look: festBold("#FDE68A") },
  rakhi: { mode: "light", tones: L(["#FFF1F5", "#FFF7ED", "#FFF1F5"]), decor: "rakhi", glow: 0.3, look: festLight(["#DB2777", "#F59E0B"], "#BE185D") },
  onam: { mode: "light", tones: L(["#FEFCE8", "#F7FEE7", "#FEFCE8"]), decor: "onam", glow: 0.2, look: festLight(["#CA8A04", "#16A34A"], "#A16207") },
  pongal: { mode: "light", tones: L(["#E0F2FE", "#FEF9C3", "#E0F2FE"]), decor: "pongal", glow: 0.3, look: festLight(["#0284C7", "#F59E0B"], "#0369A1") },
  janmashtami: { mode: "dark", tones: D(["#0B1E4A", "#10276B", "#0B1E4A"]), decor: "janmashtami", glow: 0.6, look: festDark(["#FDE047", "#22D3EE"], "#FDE047") },
  gurpurab: { mode: "dark", tones: D(["#1F1405", "#2A1B08", "#1F1405"]), decor: "gurpurab", glow: 0.6, look: festDark(["#FCD34D", "#FDE68A"], "#FCD34D") },
  lohri: { mode: "dark", tones: D(["#1A0E06", "#24120A", "#1A0E06"]), decor: "lohri", glow: 0.8, look: festDark(["#FB923C", "#FDE047"], "#FDBA74") },
};
Object.assign(THEMES, FESTIVE_THEMES);

export const themeOf = (id: string | undefined): Theme => THEMES[id ?? "flow"] ?? THEMES.flow;

/** Is slide i dark under this theme? (bold counts as dark: light text on colour.) */
export const themeDark = (t: Theme, darkFromDark: boolean) => (t.mode === "auto" ? darkFromDark : t.mode !== "light");

/** Background tones for slide i. */
export function themeTones(t: Theme, dark: boolean) {
  if (t.mode === "bold") return t.tones.bold ?? t.tones.dark;
  return dark ? t.tones.dark : t.tones.light;
}

/** Full palette for one slide under a theme. */
export function themePalette(t: Theme, dark: boolean, accent: [string, string], carousel: boolean): Palette {
  const base = palette(dark, accent, carousel);
  return { ...base, ...(t.look?.(base) ?? {}) };
}
