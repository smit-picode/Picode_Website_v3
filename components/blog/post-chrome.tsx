"use client";

import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { Check, Link2, Mail } from "lucide-react";
import type { Heading } from "@/components/blog/markdown";
import { cn } from "@/lib/utils";

/** Thin gradient bar at the top of the window showing how far you've read. */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, mass: 0.3 });
  return <motion.div aria-hidden style={{ scaleX }} className="fixed inset-x-0 top-0 z-[70] h-1 origin-left bg-gradient-primary" />;
}

/** Sticky "On this page" list that highlights the section in view. */
export function TableOfContents({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState(headings[0]?.id ?? "");

  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-90px 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;
  return (
    <nav aria-label="On this page">
      <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">On this page</p>
      <ol className="relative mt-4 space-y-1 border-l border-gray-200">
        {headings.map((h) => {
          const on = h.id === active;
          return (
            <li key={h.id} className="relative">
              {on && <motion.span layoutId="toc-active" className="absolute -left-px top-0 h-full w-0.5 rounded-full bg-gradient-primary" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <a
                href={`#${h.id}`}
                onClick={() => setActive(h.id)}
                className={cn(
                  "block py-1.5 text-sm leading-snug transition-colors",
                  h.level === 3 ? "pl-7" : "pl-4",
                  on ? "font-medium text-gray-900" : "text-gray-500 hover:text-gray-900",
                )}
              >
                {h.text}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Copy link + share via LinkedIn, X and email (plain links; no trackers or SDKs). */
export function ShareButtons({ url, title, vertical }: { url: string; title: string; vertical?: boolean }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const items = [
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`, glyph: "in" },
    { label: "X", href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}`, glyph: "𝕏" },
  ];
  const btn = "flex size-10 items-center justify-center rounded-full border border-gray-200 bg-surface text-gray-600 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:text-primary-strong";
  return (
    <div className={cn("flex gap-2", vertical && "flex-col")}>
      <button
        type="button"
        className={btn}
        aria-label={copied ? "Link copied" : "Copy link"}
        title={copied ? "Copied!" : "Copy link"}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
          } catch {
            /* clipboard blocked */
          }
        }}
      >
        {copied ? <Check className="size-4 text-success" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
      </button>
      {items.map((it) => (
        <a key={it.label} href={it.href} target="_blank" rel="noopener noreferrer" className={btn} aria-label={`Share on ${it.label}`} title={`Share on ${it.label}`}>
          <span className="font-display text-sm font-bold">{it.glyph}</span>
        </a>
      ))}
      <a href={`mailto:?subject=${enc(title)}&body=${enc(url)}`} className={btn} aria-label="Share by email" title="Share by email">
        <Mail className="size-4" aria-hidden />
      </a>
    </div>
  );
}
