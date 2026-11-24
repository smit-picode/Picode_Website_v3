"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { getLenis } from "@/components/motion/smooth-scroll";
import { frameOf, type SocialPost } from "@/lib/content/social";

/** Loaded only when there's a festival to show, so normal visits don't pay for the slide renderer. */
const ScaledPanorama = dynamic(() => import("@/components/social/panorama").then((m) => m.ScaledPanorama), { ssr: false });

type PopupPost = Pick<SocialPost, "id" | "title" | "accent" | "darkFrom" | "style" | "ratio" | "slides">;

const seenKey = (id: string, day: string) => `picode:festival-popup:${id}:${day}`;

/**
 * Festival greeting popup. Asks /api/festival what (if anything) to show today — chosen from the
 * Social posts with "Show as a website popup" switched on — and shows it once per day per visitor.
 * Add `?festival-preview=<post id>` to any page to preview a post's popup.
 */
export function FestivalPopup() {
  const [post, setPost] = useState<PopupPost | null>(null);
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(420);
  const day = useRef("");
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).get("festival-preview");
    const ctrl = new AbortController();
    let timer = 0;
    fetch(`/api/festival${preview ? `?preview=${encodeURIComponent(preview)}` : ""}`, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { post: PopupPost | null; today: string } | null) => {
        if (!data?.post) return;
        day.current = data.today;
        try {
          if (!preview && localStorage.getItem(seenKey(data.post.id, data.today))) return;
        } catch {}
        setPost(data.post);
        timer = window.setTimeout(() => setOpen(true), preview ? 200 : 1400);
      })
      .catch(() => {});
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
  }, []);

  // Size the slide to the screen, pause page scrolling, close on Esc.
  useEffect(() => {
    if (!open || !post) return;
    const f = frameOf(post.ratio);
    const fit = () => setWidth(Math.round(Math.min(460, window.innerWidth * 0.88, ((window.innerHeight - 120) * f.w) / f.h)));
    fit();
    window.addEventListener("resize", fit);
    const lenis = getLenis();
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => closeBtn.current?.focus());
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", onKey);
      lenis?.start();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, post]);

  const close = () => {
    setOpen(false);
    if (post && day.current) {
      try {
        localStorage.setItem(seenKey(post.id, day.current), "1");
      } catch {}
    }
  };

  if (!post) return null;
  const f = frameOf(post.ratio);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={post.title.replace(/^Festival · /, "")}
        >
          <button type="button" aria-label="Close" className="absolute inset-0 bg-gray-950/55 backdrop-blur-sm" onClick={close} tabIndex={-1} />
          <motion.div
            className="relative"
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
          >
            <div className="overflow-hidden rounded-3xl shadow-[0_40px_120px_-20px_rgba(0,0,0,0.55)] ring-1 ring-white/20" style={{ width, height: (width * f.h) / f.w }}>
              <ScaledPanorama post={post} scale={width / f.w} />
            </div>
            <button
              ref={closeBtn}
              type="button"
              onClick={close}
              aria-label="Close greeting"
              className="absolute -right-3 -top-3 inline-flex size-10 items-center justify-center rounded-full bg-white text-gray-900 shadow-lg ring-1 ring-black/5 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="size-5" />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
