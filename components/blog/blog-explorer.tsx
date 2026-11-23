"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight, Clock, Search, SearchX, X } from "lucide-react";
import { BlogCover } from "@/components/blog/cover";
import { Container, Eyebrow } from "@/components/ui/container";
import { BLOG_CATEGORIES, readingMinutes, type BlogPost } from "@/lib/content/blog";
import type { BlogPageContent } from "@/lib/content/page-content";
import { formatDate, type DateFormat } from "@/lib/format";
import { cn } from "@/lib/utils";

type Card = BlogPost & { minutes: number };
const EASE = [0.22, 1, 0.36, 1] as const;

/** The /blog index: hero with a shuffling cover deck, topic ribbon, featured + latest, live search + topic tabs, editorial grid. */
export function BlogExplorer({ posts, dateFormat, copy }: { posts: BlogPost[]; dateFormat: DateFormat; copy: BlogPageContent }) {
  const cards: Card[] = useMemo(() => posts.map((p) => ({ ...p, minutes: readingMinutes(p.body) })), [posts]);
  const featured = cards.find((p) => p.featured) ?? cards[0];
  const latest = cards.filter((p) => p.slug !== featured?.slug).slice(0, 2);
  const [topic, setTopic] = useState<string>("All");
  const [q, setQ] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const browseRef = useRef<HTMLDivElement>(null);

  // "/" focuses search, like on developer sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(el.tagName) && !el.isContentEditable) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const topics = useMemo(() => ["All", ...BLOG_CATEGORIES.filter((c) => cards.some((p) => p.category === c))], [cards]);
  const counts = useMemo(() => Object.fromEntries(topics.map((t) => [t, t === "All" ? cards.length : cards.filter((p) => p.category === t).length])), [topics, cards]);
  const tags = useMemo(() => [...new Set(cards.flatMap((p) => p.tags))].slice(0, 18), [cards]);
  const avg = cards.length ? Math.round(cards.reduce((s, p) => s + p.minutes, 0) / cards.length) : 0;

  const filtering = topic !== "All" || q.trim() !== "";
  const list = useMemo(() => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return cards.filter((p) => {
      if (topic !== "All" && p.category !== topic) return false;
      if (!terms.length) return true;
      const hay = `${p.title} ${p.excerpt} ${p.tags.join(" ")} ${p.category} ${p.body}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [cards, topic, q]);
  // While browsing everything, the featured + latest stories sit on top and aren't repeated in the grid.
  const shownAbove = new Set([featured?.slug, ...latest.map((p) => p.slug)]);
  const grid = filtering ? list : list.filter((p) => !shownAbove.has(p.slug));
  const gridIsEmpty = grid.length === 0;

  const searchTag = (t: string) => {
    setQ(t);
    setTopic("All");
    browseRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      {/* Hero */}
      <Hero>
        <Container className="grid items-center gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
              <Eyebrow>{copy.eyebrow}</Eyebrow>
              <h1 className="mt-6 text-display-2 font-semibold">
                {copy.titleLead} <RotatingWord words={copy.rotating} />
              </h1>
              <p className="mt-6 max-w-xl text-body-lg text-gray-500">
                {copy.description}
              </p>
            </motion.div>

            <motion.label
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease: EASE }}
              className="mt-9 flex max-w-xl items-center gap-3 rounded-2xl border border-gray-200 bg-surface/90 px-4 shadow-soft backdrop-blur transition-[box-shadow,border-color] focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-primary/10"
            >
              <Search className="size-5 shrink-0 text-gray-400" aria-hidden />
              <span className="sr-only">Search articles</span>
              <input
                ref={searchRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && browseRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                placeholder="Search articles, topics, tools…"
                className="h-14 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-gray-900 placeholder:text-gray-400 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              {q ? (
                <button type="button" onClick={() => setQ("")} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700" aria-label="Clear search">
                  <X className="size-4" />
                </button>
              ) : (
                <kbd className="hidden rounded-md border border-gray-200 px-2 py-0.5 font-mono text-xs text-gray-400 sm:block">/</kbd>
              )}
            </motion.label>

            {cards.length > 0 && (
              <motion.dl
                initial="hide"
                animate="show"
                variants={{ show: { transition: { staggerChildren: 0.08, delayChildren: 0.3 } } }}
                className="mt-10 flex flex-wrap gap-x-10 gap-y-4"
              >
                {[
                  [cards.length, cards.length === 1 ? "article" : "articles"],
                  [topics.length - 1, topics.length === 2 ? "topic" : "topics"],
                  [avg, "min avg. read"],
                ].map(([n, label]) => (
                  <motion.div key={String(label)} variants={{ hide: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} className="flex items-baseline gap-2">
                    <dt className="sr-only">{label}</dt>
                    <dd className="font-display text-3xl font-semibold tracking-tight text-gray-900">
                      <CountUp to={Number(n)} />
                    </dd>
                    <span className="text-sm text-gray-500">{label}</span>
                  </motion.div>
                ))}
              </motion.dl>
            )}
          </div>

          {cards.length > 0 && <CoverDeck posts={cards.slice(0, 4)} />}
        </Container>
      </Hero>

      {/* Topic ribbon */}
      {tags.length > 3 && <TagRibbon tags={tags} onPick={searchTag} />}

      <Container className="pb-24 pt-14 lg:pb-32 lg:pt-20">
        {/* Featured + latest */}
        <AnimatePresence initial={false}>
          {featured && !filtering && (
            <motion.div
              key="top"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              transition={{ duration: 0.5, ease: EASE }}
              className={cn("mb-16 grid gap-6", latest.length > 0 && "lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]")}
            >
              <FeaturedCard post={featured} dateFormat={dateFormat} />
              {latest.length > 0 && (
                <div className="flex flex-col gap-6">
                  <p className="flex items-center gap-3 font-display text-xs font-semibold uppercase tracking-[0.18em] text-gray-400">
                    <span className="relative flex size-2">
                      <span className="absolute inset-0 animate-ping rounded-full bg-primary/60" />
                      <span className="relative size-2 rounded-full bg-primary" />
                    </span>
                    Just published
                  </p>
                  {latest.map((p, i) => (
                    <motion.div key={p.slug} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.15 + i * 0.1, ease: EASE }} className="flex-1">
                      <LatestCard post={p} dateFormat={dateFormat} />
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Topic tabs (titles with an animated underline, not pills) */}
        <div ref={browseRef} className="sticky top-16 z-20 -mx-4 mb-10 scroll-mt-20 border-b border-gray-200/80 bg-background/85 px-4 backdrop-blur-xl sm:top-[4.5rem] sm:scroll-mt-24">
          <div className="flex items-center justify-between gap-6">
            <div role="tablist" aria-label="Topics" className="no-scrollbar flex gap-6 overflow-x-auto">
              {topics.map((t) => {
                const on = topic === t;
                return (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setTopic(t)}
                    className={cn("relative whitespace-nowrap py-4 font-display text-sm font-semibold transition-colors", on ? "text-gray-900" : "text-gray-500 hover:text-gray-900")}
                  >
                    {t}
                    <span className="ml-1.5 text-xs font-medium text-gray-400">{counts[t]}</span>
                    {on && <motion.span layoutId="blog-topic" className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-gradient-primary" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  </button>
                );
              })}
            </div>
            <AnimatePresence>
              {filtering && (
                <motion.p initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="hidden shrink-0 text-sm text-gray-500 md:block">
                  {list.length} {list.length === 1 ? "result" : "results"}
                  {q.trim() && (
                    <>
                      {" "}
                      for <span className="font-semibold text-gray-900">“{q.trim()}”</span>
                    </>
                  )}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Grid */}
        {!filtering && !gridIsEmpty && <h2 className="mb-8 font-display text-2xl font-semibold tracking-tight text-gray-900">More from the blog</h2>}
        <motion.ul layout className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {grid.map((p, i) => (
              <motion.li
                key={p.slug}
                layout
                initial={{ opacity: 0, y: 28, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-60px" }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.08, ease: EASE }}
              >
                <PostCard post={p} index={cards.indexOf(p) + 1} dateFormat={dateFormat} query={q} />
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>

        {gridIsEmpty && (filtering || cards.length === 0) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center py-16 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary-strong">
              <SearchX className="size-6" aria-hidden />
            </span>
            <p className="mt-5 font-display text-xl font-semibold text-gray-900">{cards.length ? "No articles match that" : "No articles yet"}</p>
            <p className="mt-2 text-sm text-gray-500">{cards.length ? "Try another word, or browse all topics." : "New writing is on its way."}</p>
            {cards.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setTopic("All");
                }}
                className="mt-6 text-sm font-semibold text-primary-strong hover:underline"
              >
                Show all articles
              </button>
            )}
          </motion.div>
        )}
      </Container>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                                 */
/* ------------------------------------------------------------------ */

/** Hero section with drifting glows and a grid that lights up around the cursor. */
function Hero({ children }: { children: React.ReactNode }) {
  const x = useMotionValue(-999);
  const y = useMotionValue(-999);
  const spot = useMotionTemplate`radial-gradient(260px circle at ${x}px ${y}px, black, transparent 75%)`;
  return (
    <section
      className="relative isolate overflow-hidden pb-16 pt-32 sm:pt-36 lg:pb-20"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set(e.clientX - r.left);
        y.set(e.clientY - r.top);
      }}
      onPointerLeave={() => {
        x.set(-999);
        y.set(-999);
      }}
    >
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute -left-24 -top-24 size-[30rem] animate-aurora rounded-full bg-[radial-gradient(circle,rgb(var(--color-primary)/0.22),transparent_65%)] blur-2xl" />
        <div className="absolute -right-32 top-10 size-[34rem] animate-aurora rounded-full bg-[radial-gradient(circle,rgb(var(--color-secondary)/0.18),transparent_65%)] blur-2xl [--aurora-duration:30s]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgb(var(--gray-900)/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(var(--gray-900)/0.04)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_30%_20%,black,transparent_70%)]" />
        {/* Brighter grid revealed under the cursor */}
        <motion.div
          style={{ maskImage: spot, WebkitMaskImage: spot }}
          className="absolute inset-0 bg-[linear-gradient(rgb(var(--color-primary)/0.35)_1px,transparent_1px),linear-gradient(90deg,rgb(var(--color-primary)/0.35)_1px,transparent_1px)] bg-[size:56px_56px]"
        />
      </div>
      {children}
    </section>
  );
}

function RotatingWord({ words }: { words: string[] }) {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % words.length), 2600);
    return () => window.clearInterval(id);
  }, [reduce, words.length]);
  return (
    <span className="relative inline-block align-bottom">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[i]}
          initial={{ opacity: 0, y: "0.4em", filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: "-0.4em", filter: "blur(6px)" }}
          transition={{ duration: 0.45, ease: EASE }}
          className="inline-block text-gradient-primary"
        >
          {words[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function CountUp({ to }: { to: number }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduce) {
      setN(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / 900);
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, reduce]);
  return <>{n}</>;
}

/**
 * A fanned deck of the latest covers. It shuffles on its own (paused on hover or keyboard focus);
 * clicking a card behind brings it to the front, clicking the front card opens it.
 */
function CoverDeck({ posts }: { posts: Card[] }) {
  const reduce = useReducedMotion();
  const [order, setOrder] = useState(() => posts.map((_, i) => i));
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduce || paused || posts.length < 2) return;
    const id = window.setInterval(() => setOrder((o) => [...o.slice(1), o[0]!]), 3800);
    return () => window.clearInterval(id);
  }, [reduce, paused, posts.length]);

  const bringFront = (idx: number) => setOrder((o) => [idx, ...o.filter((v) => v !== idx)]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, rotate: -2 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
      className="relative mx-auto aspect-[5/4] w-full max-w-[34rem] [perspective:1400px] max-lg:hidden"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {posts.map((p, idx) => {
        const depth = order.indexOf(idx);
        const front = depth === 0;
        return (
          <motion.div
            key={p.slug}
            className="absolute inset-x-[6%] top-[6%] h-[78%]"
            style={{ zIndex: posts.length - depth, transformOrigin: "50% 100%" }}
            animate={{
              x: `${depth * 7}%`,
              y: `${-depth * 5}%`,
              rotate: depth * 4.5,
              scale: 1 - depth * 0.06,
              opacity: depth > 2 ? 0 : 1 - depth * 0.12,
            }}
            transition={{ type: "spring", stiffness: 160, damping: 22 }}
          >
            {front ? (
              <Link href={`/blog/${p.slug}`} className="group block size-full" aria-label={`Read: ${p.title}`}>
                <DeckFace post={p} front />
              </Link>
            ) : (
              <button type="button" onClick={() => bringFront(idx)} className="block size-full text-left" aria-label={`Show: ${p.title}`} tabIndex={depth > 2 ? -1 : 0}>
                <DeckFace post={p} />
              </button>
            )}
          </motion.div>
        );
      })}
      {/* Dots */}
      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2">
        {posts.map((p, idx) => (
          <button
            key={p.slug}
            type="button"
            onClick={() => bringFront(idx)}
            aria-label={`Show article ${idx + 1}`}
            className={cn("h-1.5 rounded-full transition-all duration-500", order[0] === idx ? "w-8 bg-gradient-primary" : "w-1.5 bg-gray-300 hover:bg-gray-400")}
          />
        ))}
      </div>
    </motion.div>
  );
}

function DeckFace({ post, front }: { post: Card; front?: boolean }) {
  return (
    <div className={cn("relative size-full overflow-hidden rounded-[1.75rem] shadow-float ring-1 ring-white/10", !front && "brightness-[0.85]")}>
      <BlogCover style={post.cover} category={post.category} seed={post.slug} label={post.category.split(" ")[0]} className="absolute inset-0 size-full transition-transform duration-700 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6">
        <p className="font-display text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-white/75">{post.category}</p>
        <p className="mt-2 line-clamp-2 font-display text-xl font-semibold leading-snug text-white">{post.title}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-white/70">
          <Clock className="size-3.5" aria-hidden /> {post.minutes} min read
          {front && (
            <span className="ml-auto flex size-9 items-center justify-center rounded-full bg-white text-gray-900 transition-transform duration-300 group-hover:rotate-45">
              <ArrowUpRight className="size-4" aria-hidden />
            </span>
          )}
        </p>
      </div>
    </div>
  );
}

/** Endless ribbon of tags; click one to search for it. Pauses on hover. */
function TagRibbon({ tags, onPick }: { tags: string[]; onPick: (t: string) => void }) {
  const row = [...tags, ...tags];
  return (
    <div className="group relative overflow-hidden border-y border-gray-200/70 bg-surface/60 py-4 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <div className="flex w-max animate-marquee gap-3 [--marquee-duration:55s] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row.map((t, i) => (
          <button
            key={`${t}-${i}`}
            type="button"
            onClick={() => onPick(t)}
            tabIndex={i >= tags.length ? -1 : 0}
            aria-hidden={i >= tags.length ? true : undefined}
            className="group/tag flex items-center gap-3 whitespace-nowrap font-display text-lg font-semibold text-gray-400 transition-colors hover:text-gray-900"
          >
            <span className="text-primary/70 transition-transform duration-300 group-hover/tag:rotate-90" aria-hidden>
              ✦
            </span>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cards                                                                */
/* ------------------------------------------------------------------ */

function Meta({ post, dateFormat }: { post: Card; dateFormat: DateFormat }) {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, dateFormat)}</time>
      <span className="size-1 rounded-full bg-gray-300" aria-hidden />
      <span className="inline-flex items-center gap-1">
        <Clock className="size-3.5" aria-hidden /> {post.minutes} min read
      </span>
    </span>
  );
}

/** Pointer-tracked glow used by the cards. */
function useSpotlight() {
  const x = useMotionValue(-400);
  const y = useMotionValue(-400);
  const bg = useMotionTemplate`radial-gradient(420px circle at ${x}px ${y}px, rgb(var(--color-primary) / 0.12), transparent 70%)`;
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };
  const onPointerLeave = () => {
    x.set(-400);
    y.set(-400);
  };
  return { bg, onPointerMove, onPointerLeave };
}

function FeaturedCard({ post, dateFormat }: { post: Card; dateFormat: DateFormat }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [5, -5]), { stiffness: 140, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-7, 7]), { stiffness: 140, damping: 18 });
  const move = (e: PointerEvent<HTMLAnchorElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  return (
    <Link
      href={`/blog/${post.slug}`}
      onPointerMove={move}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-gray-200/80 bg-surface shadow-soft transition-shadow duration-500 hover:shadow-float"
    >
      <div className="relative aspect-[16/8] overflow-hidden [perspective:1200px]">
        <motion.div style={{ rotateX: rx, rotateY: ry }} className="absolute inset-0 scale-105 transition-transform duration-700 group-hover:scale-110">
          <BlogCover style={post.cover} category={post.category} seed={post.slug} label={post.category.split(" ")[0]} className="size-full" />
        </motion.div>
        <span className="absolute left-6 top-5 flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.18em] text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.35)]">
          <span className="h-px w-6 bg-white/80" aria-hidden />
          Featured story
        </span>
      </div>
      <div className="flex flex-1 flex-col p-7 sm:p-9">
        <p className="font-display text-sm font-semibold text-primary-strong">{post.category}</p>
        <h2 className="mt-3 font-display text-[clamp(1.6rem,1rem+1.5vw,2.25rem)] font-semibold leading-[1.15] tracking-tight text-gray-900">{post.title}</h2>
        <p className="mt-4 text-body-md text-gray-500">{post.excerpt}</p>
        <div className="mt-auto flex items-center justify-between gap-4 pt-6">
          <Meta post={post} dateFormat={dateFormat} />
          <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-gray-900">
            Read
            <span className="flex size-9 items-center justify-center rounded-full bg-gradient-primary text-white transition-transform duration-300 group-hover:rotate-45">
              <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}

function LatestCard({ post, dateFormat }: { post: Card; dateFormat: DateFormat }) {
  const s = useSpotlight();
  return (
    <Link
      href={`/blog/${post.slug}`}
      onPointerMove={s.onPointerMove}
      onPointerLeave={s.onPointerLeave}
      className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-gray-200/80 bg-surface shadow-soft transition-shadow duration-500 hover:shadow-float"
    >
      <div className="relative min-h-[8.5rem] flex-1 overflow-hidden">
        <div className="absolute inset-0 transition-transform duration-700 group-hover:scale-110">
          <BlogCover style={post.cover} category={post.category} seed={post.slug} className="size-full" />
        </div>
        <span className="absolute right-4 top-4 flex size-9 translate-y-2 items-center justify-center rounded-full bg-white text-gray-900 opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="size-4" aria-hidden />
        </span>
      </div>
      <div className="relative p-6">
        <motion.span aria-hidden style={{ background: s.bg }} className="pointer-events-none absolute inset-0" />
        <p className="relative font-display text-xs font-semibold uppercase tracking-[0.14em] text-primary-strong">{post.category}</p>
        <h3 className="relative mt-2 line-clamp-2 font-display text-lg font-semibold leading-snug text-gray-900 transition-colors group-hover:text-primary-strong">{post.title}</h3>
        <div className="relative mt-3">
          <Meta post={post} dateFormat={dateFormat} />
        </div>
      </div>
    </Link>
  );
}

function highlight(text: string, query: string) {
  const terms = query.trim().split(/\s+/).filter((t) => t.length > 1);
  if (!terms.length) return text;
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return text.split(re).map((part, i) =>
    i % 2 ? (
      <mark key={i} className="rounded bg-primary/20 px-0.5 text-inherit">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function PostCard({ post, index, dateFormat, query }: { post: Card; index: number; dateFormat: DateFormat; query: string }) {
  const s = useSpotlight();
  return (
    <Link
      href={`/blog/${post.slug}`}
      onPointerMove={s.onPointerMove}
      onPointerLeave={s.onPointerLeave}
      className="group relative -m-3 flex h-[calc(100%+1.5rem)] flex-col rounded-[1.75rem] p-3 transition-colors duration-500 hover:bg-surface"
    >
      <motion.span aria-hidden style={{ background: s.bg }} className="pointer-events-none absolute inset-0 rounded-[1.75rem]" />
      <div className="relative aspect-[16/10] shrink-0 overflow-hidden rounded-3xl shadow-soft ring-1 ring-black/5 transition-shadow duration-500 group-hover:shadow-float">
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-110">
          <BlogCover style={post.cover} category={post.category} seed={post.slug} className="size-full" />
        </div>
        <span className="absolute bottom-3 left-4 font-display text-5xl font-bold leading-none tracking-tighter text-white/25 transition-all duration-500 group-hover:text-white/60">
          {String(index).padStart(2, "0")}
        </span>
        <span className="absolute right-4 top-4 flex size-10 translate-y-2 items-center justify-center rounded-full bg-white text-gray-900 opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="size-4" aria-hidden />
        </span>
      </div>
      <div className="relative flex flex-1 flex-col px-1">
        <p className="mt-5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-primary-strong">{post.category}</p>
        <h3 className="mt-2 font-display text-xl font-semibold leading-snug tracking-tight text-gray-900">
          <span className="bg-gradient-to-r from-primary to-secondary bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 group-hover:bg-[length:100%_2px]">
            {highlight(post.title, query)}
          </span>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-500">{highlight(post.excerpt, query)}</p>
        {post.tags.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-gray-400">
            {post.tags.slice(0, 3).map((t) => (
              <span key={t}>#{t.replace(/\s+/g, "")}</span>
            ))}
          </p>
        )}
        <div className="mt-auto pt-4">
          <Meta post={post} dateFormat={dateFormat} />
        </div>
      </div>
    </Link>
  );
}
