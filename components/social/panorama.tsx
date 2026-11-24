"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { frameOf, isDark, type SocialPost } from "@/lib/content/social";
import { Decor } from "@/components/social/templates";
import { themeDark, themeOf, themePalette, themeTones, type Theme } from "@/components/social/themes";
import {
  EditCtx,
  FONT_BODY,
  FONT_DISPLAY,
  PicodeMark,
} from "@/components/social/parts";
import { SlideContent } from "@/components/social/slides";

/**
 * A carousel drawn as ONE long image (slide width·N × slide height): the background gradient, glows, rings and the
 * wavy line run straight across slide edges, so the exported 1080px crops line up seamlessly.
 * The preview, the filmstrip, the list thumbnails and the PNG/PDF export all render this component.
 */

export type PanoramaPost = Pick<
  SocialPost,
  "id" | "accent" | "darkFrom" | "slides"
> & { style?: SocialPost["style"]; ratio?: SocialPost["ratio"] };
/** Natural content height of each slide and whether it had to be shrunk to fit the band. */
export type SlideFit = { height: number; overflow: boolean };

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Small stable number from the post id, so each post gets its own (but repeatable) wave and glows. */
function seedOf(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
  return (h % 13) + 0.5;
}

function backgroundGradient(n: number, darkFrom: number | null, SLIDE_W: number, theme: Theme) {
  const W = SLIDE_W * n;
  const dk = (i: number) => themeDark(theme, isDark(darkFrom, i));
  const tone = (i: number) => {
    const t = themeTones(theme, dk(i));
    return t[i % t.length];
  };
  const stops: [number, string][] = [];
  for (let i = 0; i < n; i++) stops.push([i * SLIDE_W + SLIDE_W / 2, tone(i)]);
  // Light → dark fades in over the last ~170px before the first dark slide (posts that follow the setting).
  if (theme.mode === "auto" && darkFrom != null && darkFrom > 0 && darkFrom < n) {
    stops.push([darkFrom * SLIDE_W - 170, tone(darkFrom - 1)]);
    stops.push([darkFrom * SLIDE_W, tone(darkFrom)]);
  }
  stops.sort((a, b) => a[0] - b[0]);
  stops.unshift([0, stops[0][1]]);
  stops.push([W, stops[stops.length - 1][1]]);
  return `linear-gradient(90deg, ${stops.map(([x, col]) => `${col} ${x}px`).join(", ")})`;
}

type Props = {
  post: PanoramaPost;
  /** Called whenever the measured fit of the slides changes. */
  onFit?: (fits: SlideFit[]) => void;
  /** Only draw this slide's content (cheap thumbnails); the background is always the full panorama. */
  only?: number;
  style?: CSSProperties;
  /** Make the text of one slide editable in place (the editor's preview). */
  edit?: SlideEdit;
};
export type SlideEdit = { index: number; onEdit: (field: string, value: string) => void };

export const Panorama = forwardRef<HTMLDivElement, Props>(function Panorama(
  { post, onFit, only, style, edit },
  ref,
) {
  const uid = useId().replace(/:/g, "");
  const n = post.slides.length;
  const F = frameOf(post.ratio);
  const SLIDE_W = F.w;
  const SLIDE_H = F.h;
  const BAND = F.bandBottom - F.bandTop;
  const W = SLIDE_W * n;
  const seed = seedOf(post.id);
  const theme = themeOf(post.style?.template);
  const dk = (i: number) => themeDark(theme, isDark(post.darkFrom, i));
  const show = {
    glows: post.style?.glows !== false,
    rings: post.style?.rings !== false,
    wave: post.style?.wave !== false,
    counter: post.style?.counter !== false,
  };

  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const [heights, setHeights] = useState<number[]>([]);

  // Measure each content block (layout height ignores the fit transform) and re-measure when fonts
  // load or the text changes size.
  const measure = useRef(() => {});
  measure.current = () => {
    const next = post.slides.map((_, i) => boxes.current[i]?.offsetHeight ?? 0);
    setHeights((prev) =>
      prev.length === next.length && prev.every((h, i) => h === next[i])
        ? prev
        : next,
    );
  };
  useLayoutEffect(() => {
    measure.current();
  });
  useEffect(() => {
    const ro = new ResizeObserver(() => measure.current());
    boxes.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [n, only]);

  const fits = useMemo<SlideFit[]>(
    () => heights.map((h) => ({ height: h, overflow: h > BAND })),
    [heights, BAND],
  );
  const onFitRef = useRef(onFit);
  onFitRef.current = onFit;
  useEffect(() => {
    onFitRef.current?.(fits);
  }, [fits]);

  return (
    <div
      ref={ref}
      style={{
        position: "relative",
        width: W,
        height: SLIDE_H,
        overflow: "hidden",
        backgroundImage: backgroundGradient(n, post.darkFrom, SLIDE_W, theme),
        fontFamily: FONT_BODY,
        // Don't inherit anything from wherever the panorama is mounted (e.g. a <button> centres text).
        textAlign: "left",
        lineHeight: 1.4,
        letterSpacing: "normal",
        whiteSpace: "normal",
        textTransform: "none",
        color: "#0B111F",
        ...style,
      }}
    >
      {/* Background design: every layer spans the whole panorama, so it continues across slide edges. */}
      <Decor decor={theme.decor} c={{ n, SW: SLIDE_W, SH: SLIDE_H, seed, dk, show, uid, mono: theme.mono, glow: theme.glow ?? 1 }} />

      {post.slides.map((s, i) => {
        const c = themePalette(theme, dk(i), post.accent, n > 1);
        const h = heights[i] ?? 0;
        const fit = h > BAND ? BAND / h : 1;
        const top = F.bandTop + Math.max(0, (BAND - h * fit) / 2);
        return (
          <div key={i}>
            {(only === undefined || only === i) && (
              <div
                ref={(el) => {
                  boxes.current[i] = el;
                }}
                data-slide-content={i}
                style={{
                  position: "absolute",
                  left: i * SLIDE_W + 88,
                  top,
                  width: SLIDE_W - 176,
                  transform: fit < 1 ? `scale(${fit})` : undefined,
                  transformOrigin: "50% 0",
                }}
              >
                {edit && edit.index === i ? (
                  <EditCtx.Provider value={edit.onEdit}>
                    <SlideContent s={s} c={c} />
                  </EditCtx.Provider>
                ) : (
                  <SlideContent s={s} c={c} />
                )}
              </div>
            )}
            <Footer
              i={i}
              n={n}
              ink={c.ink}
              sub={c.sub}
              eb={c.eb}
              uid={`${uid}-${i}`}
              counter={show.counter}
              w={SLIDE_W}
              top={F.footerTop}
            />
          </div>
        );
      })}
    </div>
  );
});

function Footer({
  i,
  n,
  ink,
  sub,
  eb,
  uid,
  counter,
  w: SLIDE_W,
  top,
}: {
  i: number;
  n: number;
  ink: string;
  sub: string;
  eb: string;
  uid: string;
  counter: boolean;
  w: number;
  top: number;
}) {
  return (
    <div
      style={{
        position: "absolute",
        left: i * SLIDE_W + 88,
        top,
        width: SLIDE_W - 176,
        height: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <PicodeMark height={34} id={uid} />
        <span
          style={{
            fontFamily: FONT_DISPLAY,
            fontWeight: 600,
            fontSize: 32,
            letterSpacing: "-0.02em",
            lineHeight: 1,
            color: ink,
          }}
        >
          picode
        </span>
      </div>
      {n > 1 && counter && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontFamily: FONT_BODY,
            fontSize: 20,
            lineHeight: 1,
          }}
        >
          <span
            style={{
              fontWeight: 500,
              color: sub,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {pad2(i + 1)} / {pad2(n)}
          </span>
          {i < n - 1 && (
            <span style={{ fontWeight: 600, color: eb }}>Swipe →</span>
          )}
        </div>
      )}
    </div>
  );
}

/** Renders the panorama at a fixed scale inside a box of the scaled size (for previews and thumbnails). */
export function ScaledPanorama({
  post,
  scale,
  only,
  onFit,
  offset = 0,
  width,
  edit,
}: {
  post: PanoramaPost;
  scale: number;
  edit?: SlideEdit;
  only?: number;
  onFit?: (fits: SlideFit[]) => void;
  /** Shift left by this many slides (the filmstrip shows one slide per tile). */
  offset?: number;
  /** Visible width in slides (defaults to all of them). */
  width?: number;
}) {
  const slides = width ?? post.slides.length;
  const { w: SLIDE_W, h: SLIDE_H } = frameOf(post.ratio);
  return (
    <div
      style={{
        width: SLIDE_W * slides * scale,
        height: SLIDE_H * scale,
        overflow: "hidden",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
        }}
      >
        <Panorama
          post={post}
          only={only}
          onFit={onFit}
          edit={edit}
          style={{ marginLeft: -offset * SLIDE_W }}
        />
      </div>
    </div>
  );
}
