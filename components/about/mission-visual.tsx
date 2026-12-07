"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  Mail,
  MessageCircle,
  Package,
  Sparkles,
  StickyNote,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * About → Our mission: messy, manual work turned into one engineered system, on a loop.
 *   1. Messy reality — scattered spreadsheets, sticky notes, inboxes and paper forms.
 *   2. Engineering   — a scan passes over and every piece moves into place.
 *   3. One solution  — the same pieces as tidy, connected tiles in one app, all in sync.
 * Pauses off screen; with reduced motion it shows the finished system only.
 */

type Item = {
  icon: typeof Mail;
  /** How it looks in the mess… */
  messy: string;
  /** …and what it becomes in the system. */
  clean: string;
  /** Mess: position (% of the stage), rotation, look. */
  at: { x: number; y: number; r: number };
  look: "sticky" | "doc" | "sheet" | "chat";
  warn?: boolean;
};

const ITEMS: Item[] = [
  { icon: FileSpreadsheet, messy: "Budget FINAL v7.xlsx", clean: "Finance", at: { x: 4, y: 8, r: -9 }, look: "sheet", warn: true },
  { icon: StickyNote, messy: "Call client!!", clean: "Follow-ups", at: { x: 54, y: 3, r: 7 }, look: "sticky" },
  { icon: Mail, messy: "Re: Re: Fwd: order (23)", clean: "Inbox", at: { x: 30, y: 30, r: -4 }, look: "doc", warn: true },
  { icon: MessageCircle, messy: "WhatsApp: 2 more boxes", clean: "Orders", at: { x: 56, y: 38, r: 9 }, look: "chat" },
  { icon: ClipboardList, messy: "Paper form #114", clean: "Requests", at: { x: 2, y: 52, r: 6 }, look: "doc" },
  { icon: Package, messy: "Stock count (old?)", clean: "Inventory", at: { x: 44, y: 64, r: -10 }, look: "sticky", warn: true },
  { icon: Users, messy: "Old CRM export", clean: "Customers", at: { x: 8, y: 80, r: -3 }, look: "sheet" },
  { icon: BarChart3, messy: "Report (manual)", clean: "Reports", at: { x: 56, y: 82, r: 5 }, look: "doc" },
];

/** Tidy layout: a 2 × 4 grid inside the app window (% of the stage). */
const grid = (i: number) => ({ x: 6 + (i % 2) * 47, y: 25 + Math.floor(i / 2) * 17, r: 0 });

const STEPS = [
  { caption: "Messy reality", ms: 3400 },
  { caption: "Engineered", ms: 1500 },
  { caption: "One clean system", ms: 4200 },
] as const;

export function MissionVisual({ className }: { className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { margin: "100px" });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(2);
  const started = useRef(false);

  // Start from the mess the first time it scrolls into view.
  useEffect(() => {
    if (reduce || !inView || started.current) return;
    started.current = true;
    setStep(0);
  }, [inView, reduce]);

  useEffect(() => {
    if (reduce || !inView || !started.current) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEPS[step]!.ms);
    return () => window.clearTimeout(t);
  }, [step, inView, reduce]);

  const ordered = step >= 1;
  const solved = step === 2;

  return (
    <figure ref={ref} className={cn("flex w-full max-w-[22rem] flex-col items-center gap-4", className)}>
      <div className="relative aspect-[4/5] w-full">
        {/* the app window the pieces settle into */}
        <motion.div
          aria-hidden
          className="absolute inset-0 overflow-hidden"
          initial={false}
          animate={{ opacity: ordered ? 1 : 0, scale: ordered ? 1 : 0.94 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* connections from every tile to the hub */}
          <svg viewBox="0 0 100 125" preserveAspectRatio="none" className="absolute inset-0 size-full">
            {ITEMS.map((_, i) => {
              const g = grid(i);
              const x = g.x + 20.5;
              const y = (g.y + 6) * 1.25;
              return (
                <motion.line
                  key={i}
                  x1={50}
                  y1={118}
                  x2={x}
                  y2={y}
                  stroke="rgb(var(--color-primary))"
                  strokeWidth={0.35}
                  strokeDasharray="1.2 1.2"
                  initial={false}
                  animate={{ pathLength: solved ? 1 : 0, opacity: solved ? 0.55 : 0 }}
                  transition={{ duration: 0.6, delay: solved ? 0.1 + i * 0.05 : 0 }}
                />
              );
            })}
          </svg>
          {/* status */}
          <motion.div
            className="absolute inset-x-4 bottom-3.5 flex items-center justify-center gap-1.5 rounded-full bg-gradient-primary px-3 py-1.5 text-[0.6875rem] font-semibold text-white shadow-glow"
            initial={false}
            animate={{ opacity: solved ? 1 : 0, y: solved ? 0 : 8 }}
            transition={{ duration: 0.4, delay: solved ? 0.5 : 0 }}
          >
            <Sparkles className="size-3.5" />
            Automated · everything in sync
          </motion.div>
        </motion.div>

        {/* the scan that "engineers" the mess */}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 z-20 h-16 bg-[linear-gradient(to_bottom,transparent,rgb(var(--color-primary)/0.35),transparent)] blur-[2px]"
          initial={false}
          animate={step === 1 ? { top: ["-10%", "100%"], opacity: [0, 1, 0] } : { opacity: 0 }}
          transition={{ duration: 1.1, ease: "easeInOut" }}
        />

        {/* the pieces */}
        {ITEMS.map((it, i) => (
          <Piece key={it.messy} item={it} index={i} ordered={ordered} solved={solved} reduce={!!reduce} />
        ))}
      </div>

      <figcaption className="flex items-center gap-2 text-xs font-medium text-gray-500" aria-live="polite">
        {STEPS.map((s, i) => (
          <span
            key={s.caption}
            aria-hidden
            className={cn("h-1.5 rounded-full transition-all duration-500", i === step ? "w-6 bg-gradient-primary" : "w-1.5 bg-gray-300")}
          />
        ))}
        <span className="ml-1 min-w-[8rem]">{STEPS[step]!.caption}</span>
      </figcaption>
    </figure>
  );
}

const MESSY_LOOK: Record<Item["look"], string> = {
  sticky: "border-amber-300/70 bg-amber-100 text-amber-900 dark:border-amber-400/30 dark:bg-amber-300/20 dark:text-amber-100",
  // Theme greys flip in dark mode, so these read well in both.
  doc: "border-gray-300 bg-surface text-gray-700",
  sheet: "border-emerald-300/70 bg-emerald-50 text-emerald-900 dark:border-emerald-400/30 dark:bg-emerald-400/15 dark:text-emerald-100",
  chat: "border-sky-300/70 bg-sky-50 text-sky-900 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-100",
};

function Piece({ item, index, ordered, solved, reduce }: { item: Item; index: number; ordered: boolean; solved: boolean; reduce: boolean }) {
  const Icon = item.icon;
  const to = ordered ? grid(index) : item.at;
  return (
    <motion.div
      className="absolute z-10 w-[41%]"
      initial={false}
      animate={{ left: `${to.x}%`, top: `${to.y}%`, rotate: to.r }}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 17, delay: ordered ? index * 0.06 : index * 0.03 }}
    >
      {/* a little restless jiggle while it's a mess */}
      <motion.div
        animate={!ordered && !reduce ? { rotate: [0, 1.6, -1.2, 0], y: [0, -2, 1, 0] } : { rotate: 0, y: 0 }}
        transition={!ordered && !reduce ? { duration: 2.4 + (index % 3) * 0.5, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
        className={cn(
          "relative flex min-h-[2.6rem] items-center gap-2 rounded-xl border px-2.5 py-1.5 shadow-soft transition-colors duration-500",
          ordered ? "border-gray-200/80 bg-surface text-gray-900" : MESSY_LOOK[item.look],
        )}
      >
        <span
          className={cn(
            "flex size-6 shrink-0 items-center justify-center rounded-lg transition-colors duration-500",
            ordered ? "bg-gradient-primary-soft text-primary-strong" : "bg-black/5 dark:bg-white/10",
          )}
        >
          <Icon className="size-3.5" aria-hidden />
        </span>
        <span className={cn("min-w-0 flex-1 text-[0.625rem] font-semibold leading-tight", ordered ? "truncate" : "line-clamp-2 break-words")}>
          {ordered ? item.clean : item.messy}
        </span>
        {/* warning while messy, green "synced" dot once solved */}
        {!ordered && item.warn && <AlertTriangle className="size-3 shrink-0 text-warning" aria-hidden />}
        {solved && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3 + index * 0.05, type: "spring", stiffness: 400, damping: 15 }}>
            <CheckCircle2 className="size-3.5 shrink-0 text-success" aria-hidden />
          </motion.span>
        )}
      </motion.div>
    </motion.div>
  );
}
