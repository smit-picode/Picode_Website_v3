"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, Sparkles, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * About → Our values. Each value gets a small animated illustration, picked from its title
 * (outcomes → results chart, craft → code editor, transparency → project board,
 * partnership → two teams linked). Values added later in the admin fall back by position.
 */

type Kind = "outcomes" | "craft" | "transparency" | "partnership";
const KINDS: Kind[] = ["outcomes", "craft", "transparency", "partnership"];

function kindOf(title: string, index: number): Kind {
  const t = title.toLowerCase();
  if (/outcome|result|value|impact|measur/.test(t)) return "outcomes";
  if (/craft|curio|learn|quality|detail/.test(t)) return "craft";
  if (/transparen|honest|open|trust|clear/.test(t)) return "transparency";
  if (/partner|team|together|collab/.test(t)) return "partnership";
  return KINDS[index % KINDS.length]!;
}

export function ValuesGrid({ items }: { items: { title: string; body: string }[] }) {
  return (
    <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-gray-200/70 bg-gray-200/70 sm:grid-cols-2">
      {items.map((v, i) => (
        <motion.article
          key={v.title}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-10% 0px" }}
          transition={{ duration: 0.6, delay: (i % 2) * 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="group relative isolate flex flex-col gap-6 overflow-hidden bg-surface p-8 sm:p-10 lg:flex-row lg:items-center lg:gap-8"
        >
          {/* brand glow on hover */}
          <span
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 -z-10 size-72 rounded-full bg-glow-primary opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-40"
          />
          <div className="min-w-0 flex-1">
            <span className="font-mono text-sm text-secondary-strong">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-4 font-display text-2xl font-semibold">{v.title}</h3>
            <p className="mt-2 text-body-sm text-gray-500">{v.body}</p>
          </div>
          <div className="w-full shrink-0 lg:w-[15rem]" aria-hidden>
            <Art kind={kindOf(v.title, i)} />
          </div>
        </motion.article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Illustrations                                                         */
/* ------------------------------------------------------------------ */

// No card around the illustrations: they sit straight on the value's background.
const frame = "relative h-40";
const inView = { once: true, margin: "-15% 0px" } as const;

function Art({ kind }: { kind: Kind }) {
  if (kind === "outcomes") return <Outcomes />;
  if (kind === "craft") return <Craft />;
  if (kind === "transparency") return <Transparency />;
  return <Partnership />;
}

/** Results chart: bars rise, the trend line draws, a growth badge pops in. */
function Outcomes() {
  const reduce = useReducedMotion();
  const bars = [30, 42, 38, 55, 64, 82];
  return (
    <div className={frame}>
      <div className="absolute inset-x-4 bottom-4 top-10 flex items-end gap-2">
        {bars.map((h, i) => (
          <motion.span
            key={i}
            className={cn("flex-1 rounded-t-md", i === bars.length - 1 ? "bg-gradient-primary" : "bg-primary/25")}
            initial={reduce ? false : { height: "0%" }}
            whileInView={{ height: `${h}%` }}
            viewport={inView}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}
      </div>
      {/* trend line through the top of each bar (same box as the bars) */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute bottom-4 left-4 z-10 h-[calc(100%-3.5rem)] w-[calc(100%-2rem)]">
        <motion.path
          d={bars.map((h, i) => `${i ? "L" : "M"}${((i + 0.5) / bars.length) * 100} ${Math.max(2, 100 - h - 8)}`).join(" ")}
          fill="none"
          stroke="rgb(var(--color-secondary))"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={inView}
          transition={{ delay: 0.5, duration: 1.1, ease: "easeInOut" }}
        />
      </svg>
      <motion.span
        className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[0.6875rem] font-semibold text-success"
        initial={reduce ? false : { opacity: 0, scale: 0.6 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={inView}
        transition={{ delay: 1.3, type: "spring", stiffness: 380, damping: 16 }}
      >
        <TrendingUp className="size-3" /> +38% revenue
      </motion.span>
    </div>
  );
}

/** Code editor: lines type in, a cursor blinks, an AI spark suggests the next line. */
function Craft() {
  const reduce = useReducedMotion();
  const lines = [
    { w: "70%", c: "bg-secondary/50", indent: 0 },
    { w: "55%", c: "bg-primary/45", indent: 1 },
    { w: "78%", c: "bg-gray-300", indent: 1 },
    { w: "40%", c: "bg-pink-400/40", indent: 2 },
    { w: "62%", c: "bg-gray-300", indent: 1 },
  ];
  return (
    <div className={frame}>
      <div className="flex items-center gap-1.5 px-3 py-2">
        <span className="size-1.5 rounded-full bg-[#ff5f57]" />
        <span className="size-1.5 rounded-full bg-[#febc2e]" />
        <span className="size-1.5 rounded-full bg-[#28c840]" />
        <span className="ml-1.5 font-mono text-[0.5625rem] text-gray-400">agent.ts</span>
      </div>
      <div className="space-y-2 p-3">
        {lines.map((l, i) => (
          <div key={i} className="flex items-center gap-2" style={{ paddingLeft: l.indent * 12 }}>
            <span className="w-3 font-mono text-[0.5rem] text-gray-300">{i + 1}</span>
            <motion.span
              className={cn("h-1.5 rounded-full", l.c)}
              initial={reduce ? false : { width: 0 }}
              whileInView={{ width: l.w }}
              viewport={inView}
              transition={{ delay: 0.2 + i * 0.22, duration: 0.45, ease: "easeOut" }}
            />
            {i === lines.length - 1 && !reduce && (
              <motion.span
                className="h-3 w-0.5 rounded bg-primary"
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              />
            )}
          </div>
        ))}
      </div>
      <motion.span
        className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-gradient-primary px-2 py-0.5 text-[0.625rem] font-semibold text-white"
        initial={reduce ? false : { opacity: 0, y: 6 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={inView}
        transition={{ delay: 1.5, duration: 0.35 }}
      >
        <Sparkles className="size-3" /> AI suggestion
      </motion.span>
    </div>
  );
}

/** Project board: tasks fill up, the status is "On track", the next demo is dated. */
function Transparency() {
  const reduce = useReducedMotion();
  const rows = [
    { label: "Design", p: 100 },
    { label: "Build", p: 72 },
    { label: "Testing", p: 35 },
  ];
  return (
    <div className={cn(frame, "p-3.5")}>
      <div className="flex items-center justify-between">
        <span className="font-display text-[0.6875rem] font-semibold text-gray-800">Sprint 4</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-[0.625rem] font-semibold text-success">
          <span className="size-1.5 animate-pulse rounded-full bg-success" /> On track
        </span>
      </div>
      <div className="mt-2.5 space-y-2">
        {rows.map((r, i) => (
          <div key={r.label}>
            <div className="flex justify-between text-[0.5625rem] font-medium text-gray-500">
              <span>{r.label}</span>
              <span>{r.p}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-200">
              <motion.div
                className={cn("h-full rounded-full", r.p === 100 ? "bg-success" : "bg-gradient-primary")}
                initial={reduce ? false : { width: 0 }}
                whileInView={{ width: `${r.p}%` }}
                viewport={inView}
                transition={{ delay: 0.2 + i * 0.2, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </div>
        ))}
      </div>
      <motion.p
        className="mt-2.5 flex items-center gap-1.5 text-[0.625rem] text-gray-500"
        initial={reduce ? false : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={inView}
        transition={{ delay: 1.2 }}
      >
        <Check className="size-3 text-success" /> Next demo: Friday, 4 PM
      </motion.p>
    </div>
  );
}

/** Two teams, one connection: "Your team" and PiCode linked, with shared work in between. */
function Partnership() {
  const reduce = useReducedMotion();
  return (
    <div className={cn(frame, "flex items-center justify-between px-5")}>
      <Team label="Your team" initials={["A", "R"]} tone="bg-secondary/20 text-secondary-strong" />
      <div className="relative mx-2 h-10 flex-1">
        <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 10 C 30 -4, 70 24, 100 10" fill="none" stroke="rgb(var(--color-primary))" strokeOpacity={0.4} strokeWidth={1.4} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        </svg>
        {!reduce && (
          <motion.span
            className="absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-gradient-primary shadow-glow"
            animate={{ left: ["0%", "92%", "0%"] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
          />
        )}
        <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-gray-200/80 bg-surface px-2 py-0.5 text-[0.5625rem] font-medium text-gray-500">
          one shared board
        </span>
        <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-gray-200/80 bg-surface px-2 py-0.5 text-[0.5625rem] font-medium text-gray-500">
          daily check-ins
        </span>
      </div>
      <Team label="PiCode" initials={["P", "C"]} tone="bg-gradient-primary text-white" />
    </div>
  );
}

function Team({ label, initials, tone }: { label: string; initials: string[]; tone: string }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex -space-x-2">
        {initials.map((x) => (
          <span key={x} className={cn("flex size-8 items-center justify-center rounded-full border-2 border-surface font-display text-xs font-semibold", tone)}>
            {x}
          </span>
        ))}
      </div>
      <span className="text-[0.625rem] font-semibold text-gray-700">{label}</span>
    </div>
  );
}
