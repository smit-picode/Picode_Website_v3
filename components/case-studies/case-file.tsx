"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, MapPin, Sparkles, Target, Trophy, Wrench, X } from "lucide-react";
import { DeviceStage, ProjectMark } from "@/components/case-studies/devices";
import { getLenis } from "@/components/motion/smooth-scroll";
import type { CaseStudy } from "@/lib/content/types";

const mix = (a: string, pct: number, b = "black") => `color-mix(in oklab, ${a} ${pct}%, ${b})`;
const EASE = [0.22, 1, 0.36, 1] as const;

/** "Read case study" button + the full write-up in a side panel. */
export function CaseFileButton({ study, className, style }: { study: CaseStudy; className?: string; style?: CSSProperties }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className} style={style} aria-haspopup="dialog">
        Read case study
        <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
      </button>
      <CaseFile study={study} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Whether a study has enough write-up to be worth opening. */
export const hasCaseFile = (s: CaseStudy) => Boolean(s.challenge || s.outcome || s.facts.length || s.stack.length);

function CaseFile({ study, open, onClose }: { study: CaseStudy; open: boolean; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => setMounted(true), []);

  // Lock page scroll, close on Escape, and put focus inside while open.
  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    lenis?.stop();
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => closeRef.current?.focus(), 50);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open, onClose]);

  if (!mounted) return null;
  const a = study.accent;
  const services = study.services;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={`${study.name} case study`}>
          <motion.button
            type="button"
            aria-label="Close case study"
            tabIndex={-1}
            onClick={onClose}
            className="absolute inset-0 cursor-default bg-gray-950/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <motion.article
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.55, ease: EASE }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[46rem] flex-col overflow-y-auto overscroll-contain bg-background shadow-[0_0_80px_rgba(2,6,23,0.35)] sm:rounded-l-[2rem]"
            data-lenis-prevent
          >
            {/* Cover */}
            <header
              className="relative isolate shrink-0 overflow-hidden px-6 pb-8 pt-6 text-white sm:px-10 sm:pb-10"
              style={{
                background: `radial-gradient(70% 80% at 90% 0%, ${mix(a, 70, "white")} 0%, transparent 55%), linear-gradient(150deg, ${mix(a, 92)} 0%, ${mix(a, 60)} 100%)`,
              }}
            >
              <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(255,255,255,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_70%_30%,black_10%,transparent_75%)]" />
              <div className="flex items-start justify-between gap-4">
                <div>
                  <ProjectMark study={study} invert className="text-lg text-white" />
                  <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-white/75">
                    <span>{study.category}</span>
                    {study.location && (
                      <span className="inline-flex items-center gap-1 normal-case tracking-normal">
                        <MapPin className="size-3.5" aria-hidden /> {study.location}
                      </span>
                    )}
                  </p>
                </div>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/25"
                >
                  <X className="size-5" />
                </button>
              </div>
              <motion.h2
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6, ease: EASE }}
                className="mt-8 font-display text-[clamp(2rem,1.4rem+2vw,3rem)] font-semibold leading-[1.02] tracking-[-0.04em] !text-white"
              >
                {study.headline} <span style={{ color: mix(a, 30, "white") }}>{study.headlineAccent}</span>
              </motion.h2>
              <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7, ease: EASE }} className="mx-auto mt-8 max-w-lg">
                <DeviceStage study={study} web={0.15} phone={0.1} />
              </motion.div>
            </header>

            <div className="flex-1 space-y-10 px-6 py-10 sm:px-10">
              {/* At a glance */}
              {study.facts.length > 0 && (
                <Reveal i={0}>
                  <dl className="grid grid-cols-3 divide-x divide-gray-200 rounded-2xl border border-gray-200/80 bg-surface py-5 shadow-soft">
                    {study.facts.map((f) => (
                      <div key={f.label} className="px-4 sm:px-6">
                        <dt className="sr-only">{f.label}</dt>
                        <dd className="font-display text-xl font-semibold tracking-tight sm:text-2xl" style={{ color: mix(a, 85) }}>
                          {f.value}
                        </dd>
                        <p className="mt-1 text-xs leading-snug text-gray-500">{f.label}</p>
                      </div>
                    ))}
                  </dl>
                </Reveal>
              )}

              <Reveal i={1}>
                <Section icon={<Sparkles className="size-4" />} title="The client" accent={a}>
                  <p>{study.summary}</p>
                </Section>
              </Reveal>

              {study.challenge && (
                <Reveal i={2}>
                  <Section icon={<Target className="size-4" />} title="The challenge" accent={a}>
                    <p>{study.challenge}</p>
                  </Section>
                </Reveal>
              )}

              <Reveal i={3}>
                <Section icon={<Wrench className="size-4" />} title="What we did" accent={a}>
                  <ol className="space-y-4">
                    {services.map((s, i) => (
                      <li key={s.title} className="flex gap-4">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl font-display text-sm font-semibold text-white" style={{ background: mix(a, 85) }}>
                          {i + 1}
                        </span>
                        <span>
                          <span className="block font-display font-semibold text-gray-900">{s.title}</span>
                          <span className="mt-1 block">{s.description}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </Section>
              </Reveal>

              {study.outcome && (
                <Reveal i={4}>
                  <Section icon={<Trophy className="size-4" />} title="The outcome" accent={a}>
                    <blockquote className="rounded-2xl border-l-4 px-5 py-4 font-display text-lg font-medium leading-snug text-gray-900" style={{ borderColor: a, background: `color-mix(in oklab, ${a} 7%, transparent)` }}>
                      {study.outcome}
                    </blockquote>
                  </Section>
                </Reveal>
              )}

              {(study.stack.length > 0 || study.features.length > 0) && (
                <Reveal i={5}>
                  <div className="grid gap-8 sm:grid-cols-2">
                    {study.features.length > 0 && (
                      <div>
                        <h3 className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">Key features</h3>
                        <ul className="mt-3 space-y-2 text-sm text-gray-700">
                          {study.features.map((f) => (
                            <li key={f} className="flex items-center gap-2.5">
                              <span className="size-1.5 rounded-full" style={{ background: a }} aria-hidden />
                              {f}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {study.stack.length > 0 && (
                      <div>
                        <h3 className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">Platforms & stack</h3>
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {study.stack.map((t) => (
                            <li key={t} className="rounded-lg border border-gray-200 bg-surface px-2.5 py-1 text-xs font-medium text-gray-700">
                              {t}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </Reveal>
              )}

              {/* Next step */}
              <Reveal i={6}>
                <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-gray-200/80 bg-surface p-6 shadow-soft sm:flex-row sm:items-center">
                  <div>
                    <p className="font-display text-lg font-semibold text-gray-900">Building something similar?</p>
                    <p className="mt-1 text-sm text-gray-500">Tell us about it and we&apos;ll come back with a plan and an estimate.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {study.url && (
                      <a href={study.url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-full border border-gray-200 px-5 text-sm font-semibold text-gray-800 transition-colors hover:border-gray-300">
                        Visit site <ArrowUpRight className="size-4" aria-hidden />
                      </a>
                    )}
                    <a href="/contact#contact" onClick={onClose} className="inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-sm font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5" style={{ background: mix(a, 85) }}>
                      Start a project <ArrowUpRight className="size-4" aria-hidden />
                    </a>
                  </div>
                </div>
              </Reveal>
            </div>
          </motion.article>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Reveal({ i, children }: { i: number; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.07, duration: 0.55, ease: EASE }}>
      {children}
    </motion.div>
  );
}

function Section({ icon, title, accent, children }: { icon: ReactNode; title: string; accent: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="flex items-center gap-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">
        <span className="flex size-7 items-center justify-center rounded-lg text-white" style={{ background: accent }}>
          {icon}
        </span>
        {title}
      </h3>
      <div className="mt-4 text-[0.9875rem] leading-relaxed text-gray-600">{children}</div>
    </section>
  );
}
