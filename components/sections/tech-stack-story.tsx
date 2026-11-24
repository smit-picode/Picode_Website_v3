"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  type MotionValue,
} from "framer-motion";
import { useTheme } from "next-themes";
import { ScrollHint, useAutoplay, useWheelSteps } from "@/components/motion/autoplay";
import { useScrollActiveIntoView } from "@/components/motion/use-scroll-active-into-view";
import { BrandIcon, TechStackExplorer, type TechCategory } from "@/components/sections/tech-stack-explorer";
import { Accent } from "@/components/ui/accent";
import { Callouts } from "@/components/sections/tech-stack-3d/callouts";
import type { TrackStore } from "@/components/sections/tech-stack-3d/scene";
import { Container, Eyebrow } from "@/components/ui/container";
import { cn } from "@/lib/utils";

/**
 * Self-playing 3D story of how a product is built, one technology layer per scene:
 *   1 Frontend  — a website scrolls on a desktop
 *   2 Mobile    — the camera pushes into the screen, a phone emerges and zooms out
 *   3 AI & ML   — chatting with an AI assistant on the phone
 *   4 Backend   — the phone explodes into 3D layers; the backend board lights up
 *   5 Cloud     — signals shoot up from the backend into the cloud
 *   6 Data      — the cloud streams signals down into the servers
 * Rendered with three.js (studio lighting, real shadows, reflections). Each scene's
 * tools float around it as glossy glass tiles.
 */

// three.js is only downloaded when the section is about to be seen.
const TechScene = dynamic(() => import("@/components/sections/tech-stack-3d/scene"), {
  ssr: false,
  loading: () => null,
});

function StagePlaceholder() {
  return (
    <div className="absolute inset-0 flex items-center justify-center" role="status" aria-live="polite">
      <div aria-hidden className="absolute h-1/2 w-2/3 rounded-[2rem] bg-glow-brand opacity-15 blur-2xl" />
      <div className="relative flex flex-col items-center gap-4">
        <span className="relative size-12">
          <span className="absolute inset-0 rounded-full border-2 border-gray-200" />
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-primary border-r-secondary" />
        </span>
        <span className="font-display text-sm font-medium text-gray-500">Loading 3D scene…</span>
      </div>
    </div>
  );
}

function supportsWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

const SCENES = ["frontend", "mobile", "ai", "backend", "cloud", "data"] as const;
const N = SCENES.length;
/** Story progress (0–1) where each category's animation has settled — the autoplay stops. */
const SETTLE = [0.07, 0.25, 0.42, 0.58, 0.75, 0.95];

type P = MotionValue<number>;

/* ------------------------------------------------------------------ */
/* Entry                                                                */
/* ------------------------------------------------------------------ */

type HeadingText = { eyebrow: string; title: string };

function Heading({ eyebrow, title }: HeadingText) {
  return (
    <>
      <Eyebrow center>{eyebrow}</Eyebrow>
      <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl lg:mt-4 lg:text-[2.75rem] lg:leading-tight">
        <Accent text={title} />
      </h2>
    </>
  );
}

export function TechStackStory({ categories, eyebrow, title }: { categories: TechCategory[] } & HeadingText) {
  const reduce = useReducedMotion();
  const [webgl, setWebgl] = useState(true);
  useEffect(() => setWebgl(supportsWebGL()), []);
  const ordered = SCENES.map((id) => categories.find((c) => c.id === id)).filter(Boolean) as TechCategory[];

  if (reduce || !webgl || ordered.length !== N) {
    return (
      <div className="py-24 lg:py-32">
        <Container className="text-center">
          <Heading eyebrow={eyebrow} title={title} />
        </Container>
        <Container className="mt-12">
          <TechStackExplorer categories={categories} />
        </Container>
      </div>
    );
  }
  return <Story scenes={ordered} heading={{ eyebrow, title }} />;
}

function Story({ scenes, heading }: { scenes: TechCategory[]; heading: HeadingText }) {
  const trackRef = useRef<HTMLDivElement>(null);
  // Plays scene by scene while on screen; the 3D transitions run between the settle points.
  const auto = useAutoplay(trackRef, { stops: SETTLE, initial: 0, hold: 5, travel: 3.4, wrap: "rewind" });
  const p = auto.value;
  // Scrolling over the 3D stage steps through the layers.
  const stageRef = useRef<HTMLDivElement>(null);
  // Wheel over the stage scrubs the story in real time (~650px of scrolling per layer);
  // tab clicks and autoplay glide between layers with the long transition above.
  const wheel = useWheelSteps(auto, [stageRef], { hintKey: "tech", scrub: 0.88 / (5 * 650) });
  const [active, setActive] = useState(0);
  // Start well before the section scrolls into view so the scene is already drawn on arrival.
  const near = useInView(trackRef, { once: true, margin: "1800px" });
  // Download the three.js chunk in the background as soon as the page is idle.
  useEffect(() => {
    const load = () => void import("@/components/sections/tech-stack-3d/scene");
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(load, 1200);
    return () => window.clearTimeout(t);
  }, []);
  const visible = useInView(trackRef, { margin: "100px" });
  const { resolvedTheme } = useTheme();
  const track = useRef<TrackStore>({ scene: 0, points: [] });
  const [ready, setReady] = useState(false);

  const dark = resolvedTheme === "dark";
  // Matches --color-surface-muted in each theme so the 3D studio dissolves into the section.
  const background = dark ? "rgb(9, 14, 25)" : "rgb(242, 245, 249)"; // = --color-surface-muted

  useMotionValueEvent(p, "change", (v) => {
    const i = Math.min(N - 1, Math.max(0, Math.floor(v * N)));
    setActive((prev) => (prev === i ? prev : i));
  });

  const goTo = (i: number) => auto.go(i);

  // Phones: the layer tabs scroll sideways; keep the playing one visible.
  const tabsStripRef = useRef<HTMLDivElement>(null);
  useScrollActiveIntoView(tabsStripRef, [active]);

  const scene = scenes[active]!;

  return (
    <div ref={trackRef} data-tech-story className="relative">
      <div className="relative flex h-[100svh] max-h-[1000px] min-h-[680px] flex-col pb-4 pt-20 sm:pt-24">
        {/* Title + scene tabs */}
        <Container className="relative z-20 flex flex-col items-center text-center">
          <Heading {...heading} />

          <div ref={tabsStripRef} className="no-scrollbar -mx-4 mt-5 max-w-[calc(100%+2rem)] overflow-x-auto px-4 pb-1 lg:mt-6">
            <div
              role="tablist"
              aria-label="Technology layers"
              className="mx-auto flex w-max gap-1 rounded-full border border-gray-200/80 bg-surface/80 p-1.5 shadow-soft backdrop-blur"
            >
              {scenes.map((s, i) => {
                const on = i === active;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => goTo(i)}
                    className={cn(
                      "relative overflow-hidden whitespace-nowrap rounded-full px-3.5 py-2 font-display text-[0.8125rem] font-medium transition-colors duration-300 sm:px-4",
                      on ? "text-white" : "text-gray-500 hover:text-gray-900",
                    )}
                  >
                    {on && (
                      <motion.span
                        layoutId="story-tab"
                        className="absolute inset-0 rounded-full bg-gradient-primary"
                        transition={{ type: "spring", stiffness: 400, damping: 34 }}
                      />
                    )}
                    {on && <TabProgress p={auto.holdProgress} />}
                    <span className="relative">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative mt-3 h-10 w-full max-w-xl sm:h-6">
            {/* Keyed remount + fade-in: never gets stuck when scenes change quickly. */}
            <motion.p
              key={scene.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="absolute inset-x-0 text-sm text-gray-500"
            >
              {scene.blurb}
            </motion.p>
          </div>
        </Container>

        {/* Stage */}
        <div ref={stageRef} {...auto.hoverProps} className="relative min-h-0 flex-1 [mask-image:linear-gradient(to_bottom,black_86%,transparent)]">
          {near ? (
            <>
              <TechScene
                progress={p}
                track={track}
                active={visible}
                background={background}
                dark={dark}
                onReady={() => setReady(true)}
              />
              {ready && <Callouts key={scene.id} category={scene} sceneIndex={active} track={track} />}
            </>
          ) : null}
          {/* Loader until the 3D scene has downloaded and drawn its first frames */}
          <div
            className={cn(
              "pointer-events-none absolute inset-0 transition-opacity duration-700",
              ready ? "opacity-0" : "opacity-100",
            )}
          >
            <StagePlaceholder />
          </div>
        </div>
        {/* Phones: the side callouts don't fit, so the layer's tools are listed under the stage. */}
        <MobileTools key={scene.id} category={scene} />
        {/* Below the stage (outside its fade mask) so it never covers the 3D scene */}
        <ScrollHint show={wheel.hover || wheel.peek} index={active} count={N} noun="layer" className="inset-x-0 bottom-1" />
      </div>
    </div>
  );
}

function MobileTools({ category }: { category: TechCategory }) {
  const items = category.items.slice(0, 8);
  return (
    <Container className="relative z-10 -mt-6 md:hidden">
      <ul aria-label={`${category.label} tools`} className="grid grid-cols-2 gap-2 min-[560px]:grid-cols-4">
        {items.map((t, i) => (
          <motion.li
            key={t.name}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + i * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-w-0 items-center gap-2 rounded-xl border border-gray-200/70 bg-surface/85 px-2.5 py-2 shadow-[0_8px_20px_-14px_rgba(15,23,42,0.35)] backdrop-blur-md"
          >
            <span
              className="flex size-7 shrink-0 items-center justify-center rounded-lg border"
              style={{ backgroundColor: `${t.hex}12`, borderColor: `${t.hex}30` }}
            >
              <BrandIcon tech={t} className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[0.8125rem] font-semibold leading-tight text-gray-900">{t.name}</span>
              <span className="block truncate text-[0.625rem] leading-tight text-gray-500">{t.use}</span>
            </span>
          </motion.li>
        ))}
      </ul>
    </Container>
  );
}

function TabProgress({ p }: { p: P }) {
  return (
    <motion.span
      aria-hidden
      style={{ scaleX: p }}
      className="absolute inset-x-3 bottom-1 h-0.5 origin-left rounded-full bg-white/70"
    />
  );
}
