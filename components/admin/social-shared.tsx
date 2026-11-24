"use client";

import { useEffect, useRef, useState } from "react";
import { blankSlide, newPostId, socialPostInputSchema, STATUS_LABEL, type PostStatus, type Slide, type SocialPost, type SocialPostInput } from "@/lib/content/social";
import { cn } from "@/lib/utils";

/** Helpers shared by the Social posts list and editor. */

export const DRAFT_KEY = (id: string) => `picode:social-draft:${id}`;

export const STATUS_STYLE: Record<PostStatus, string> = {
  draft: "bg-gray-100 text-gray-600",
  ready: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  posted: "bg-success/10 text-success",
};

export function StatusPill({ status }: { status: PostStatus }) {
  return <span className={cn("rounded-full px-2 py-0.5 text-[0.6875rem] font-medium", STATUS_STYLE[status])}>{STATUS_LABEL[status]}</span>;
}

/** Width of an element, kept up to date. */
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** The editable part of a post (drops the server-set `updatedAt` and `kind`). */
export const toInput = (p: SocialPost): SocialPostInput => socialPostInputSchema.parse(p);

export function blankPost(kind: "single" | "carousel"): SocialPost {
  return {
    id: newPostId(),
    title: kind === "single" ? "New single image" : "New carousel",
    kind,
    status: "draft",
    accent: ["#0D9488", "#0284C7"],
    darkFrom: null,
    style: {},
    ratio: "4:5",
    slides: kind === "single" ? [blankSlide("cover")] : [blankSlide("cover"), blankSlide("text"), blankSlide("cta")],
    caption: "",
    hashtags: "#Picode",
    firstComment: "",
    updatedAt: new Date().toISOString(),
  };
}

/** Short text that identifies a slide in lists. */
export function slideSummary(s: Slide) {
  const t = "title" in s ? s.title : s.t === "stat" ? `${s.big} ${s.text}` : s.t === "testimonial" ? s.quote : s.text;
  return t.trim() || "Untitled slide";
}
