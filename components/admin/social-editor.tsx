"use client";

import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileDown,
  FolderDown,
  ImageDown,
  Loader2,
  Minimize2,
  Palette as PaletteIcon,
  Plus,
  Save,
  Shapes,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { saveSocialPostAction } from "@/app/admin/social-actions";
import { Field, SlideStyle, TextInput, Toggle } from "@/components/admin/social-fields";
import { DRAFT_KEY, STATUS_STYLE, toInput } from "@/components/admin/social-shared";
import { downloadPdf, downloadSlide, downloadZip, type ExportTarget } from "@/components/social/export";
import { Panorama, ScaledPanorama, type SlideFit } from "@/components/social/panorama";
import { themeOf } from "@/components/social/themes";
import { FESTIVALS, popupWindow, todayInIndia } from "@/lib/content/festivals";
import { Button } from "@/components/ui/button";
import {
  ACCENT_PRESETS,
  blankSlide,
  captionText,
  convertSlide,
  DEFAULT_SIZE,
  frameOf,
  isDark,
  LINKEDIN_LIMIT,
  MAX_SLIDES,
  POST_CATEGORIES,
  POST_STATUSES,
  categoryOf,
  RATIOS,
  TEMPLATE_GROUPS,
  TEMPLATES,
  type Ratio,
  SIZE_RANGE,
  SLIDE_LABEL,
  SLIDE_TYPES,
  STATUS_LABEL,
  type PostStyle,
  type TemplateId,
  type Slide,
  type SlideType,
  type SocialPost,
  type SocialPostInput,
} from "@/lib/content/social";
import { cn } from "@/lib/utils";

/**
 * Admin → Social posts → one post. Works like a slide app:
 * slides on the left, the selected slide large in the middle, its settings on the right.
 */

type Item = { k: string; s: Slide };
type Tab = "slide" | "design" | "text";
let keySeq = 0;
const newKey = () => `s${++keySeq}`;
const pad2 = (n: number) => String(n).padStart(2, "0");

/** A post as a string with a fixed key order, so "has anything changed?" only looks at the values. */
function snapshotOf(p: SocialPostInput) {
  const sort = (v: unknown): unknown =>
    Array.isArray(v) ? v.map(sort) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sort(x)])) : v;
  return JSON.stringify(sort(p));
}

export function SocialEditor({ initial, isNew, onBack }: { initial: SocialPost; isNew: boolean; onBack: () => void }) {
  const router = useRouter();
  const [meta, setMeta] = useState<Omit<SocialPostInput, "slides">>(() => {
    const rest: Partial<SocialPostInput> = { ...toInput(initial) };
    delete rest.slides;
    return rest as Omit<SocialPostInput, "slides">;
  });
  const [items, setItems] = useState<Item[]>(() => initial.slides.map((s) => ({ k: newKey(), s })));
  const input: SocialPostInput = useMemo(() => ({ ...meta, slides: items.map((i) => i.s) }), [meta, items]);
  const json = snapshotOf(input);
  const [saved, setSaved] = useState(() => (isNew ? "" : snapshotOf(toInput(initial))));
  const dirty = json !== saved;

  const [sel, setSel] = useState(0);
  const [tab, setTab] = useState<Tab>("slide");
  const [fits, setFits] = useState<SlideFit[]>([]);
  const [saving, startSave] = useTransition();
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [draftOffer, setDraftOffer] = useState<{ post: SocialPostInput; at: number } | null>(null);
  const [res, setRes] = useState<1 | 2>(1);
  const [busy, setBusy] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null); // insert position for the layout dialog

  const n = items.length;
  const cur = items[Math.min(sel, n - 1)];
  const set = <K extends keyof typeof meta>(k: K, v: (typeof meta)[K]) => setMeta((m) => ({ ...m, [k]: v }));

  /* ---------- Local draft: restore offer, then debounced autosave ---------- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY(initial.id));
      if (!raw) return;
      const d = JSON.parse(raw) as { post: SocialPostInput; at: number };
      if (d.post?.slides?.length && snapshotOf(d.post) !== snapshotOf(toInput(initial))) setDraftOffer(d);
      else localStorage.removeItem(DRAFT_KEY(initial.id));
    } catch {}
    // Only when the post is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (draftOffer) return; // keep the offered draft until the user decides
    const t = window.setTimeout(() => {
      try {
        if (dirty) localStorage.setItem(DRAFT_KEY(meta.id), JSON.stringify({ post: input, at: Date.now() }));
        else localStorage.removeItem(DRAFT_KEY(meta.id));
      } catch {}
    }, 800);
    return () => window.clearTimeout(t);
  }, [json, dirty, draftOffer, input, meta.id]);

  const restore = (p: SocialPostInput) => {
    const { slides, ...rest } = p;
    setMeta({ ...rest, style: rest.style ?? {}, id: meta.id });
    setItems(slides.map((s) => ({ k: newKey(), s })));
    setSel(0);
    setDraftOffer(null);
  };

  /* ---------- Leaving with unsaved changes ---------- */
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    // Sidebar and breadcrumb links navigate on the client, so ask before they do.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || e.defaultPrevented) return;
      if (!window.confirm("You have unsaved changes to this post. Leave without saving?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const leave = () => {
    if (dirty && !window.confirm("You have unsaved changes to this post. Leave without saving?")) return;
    if (dirty) {
      try {
        localStorage.removeItem(DRAFT_KEY(meta.id));
      } catch {}
    }
    onBack();
  };

  /* ---------- Save ---------- */
  const save = useCallback(() => {
    const snapshot = input;
    const snapJson = snapshotOf(snapshot);
    startSave(async () => {
      setStatus(null);
      try {
        const r = await saveSocialPostAction(snapshot);
        if (!r.ok) return setStatus({ kind: "error", text: r.error });
        setSaved(snapJson);
        try {
          localStorage.removeItem(DRAFT_KEY(snapshot.id));
        } catch {}
        setStatus({ kind: "ok", text: "Saved" });
        router.refresh();
      } catch {
        setStatus({ kind: "error", text: "Couldn't save. Check your connection and try again." });
      }
    });
  }, [input, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!saving) save();
        return;
      }
      // ← / → switch slides when you're not typing.
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft") setSel((x) => Math.max(0, x - 1));
      if (e.key === "ArrowRight") setSel((x) => Math.min(n - 1, x + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save, saving, n]);

  useEffect(() => {
    if (status?.kind !== "ok") return;
    const t = window.setTimeout(() => setStatus(null), 2500);
    return () => window.clearTimeout(t);
  }, [status]);

  /* ---------- Slide operations ---------- */
  const updateSlide = (i: number, s: Slide) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, s } : x)));
  const moveTo = (from: number, to: number) => {
    if (from === to || to < 0 || to >= n) return;
    setItems((xs) => {
      const next = [...xs];
      const [x] = next.splice(from, 1);
      next.splice(to, 0, x);
      return next;
    });
    setSel(to);
  };
  const insertSlide = (t: SlideType, at: number) => {
    if (n >= MAX_SLIDES) return;
    setItems((xs) => [...xs.slice(0, at), { k: newKey(), s: blankSlide(t) }, ...xs.slice(at)]);
    setSel(at);
    setTab("slide");
    setAdding(null);
  };
  const duplicateSlide = (i: number) => {
    if (n >= MAX_SLIDES) return;
    setItems((xs) => [...xs.slice(0, i + 1), { k: newKey(), s: structuredClone(xs[i].s) }, ...xs.slice(i + 1)]);
    setSel(i + 1);
  };
  const removeSlide = (i: number) => {
    if (n <= 1) return;
    setItems((xs) => xs.filter((_, j) => j !== i));
    setSel((a) => Math.max(0, Math.min(a > i ? a - 1 : a, n - 2)));
    if (meta.darkFrom != null && meta.darkFrom > n - 2) set("darkFrom", null);
  };
  /** One step smaller headline (or big number) for a slide that doesn't fit. */
  const shrink = (i: number) => {
    const s = items[i].s;
    const [min] = SIZE_RANGE[s.t];
    if (s.t === "stat") return updateSlide(i, { ...s, bigSize: Math.max(min, Math.round(((s.bigSize ?? DEFAULT_SIZE.stat) * 0.85) / 2) * 2) });
    const size = Math.max(min, Math.round(((s.size ?? DEFAULT_SIZE[s.t]) * 0.88) / 2) * 2);
    updateSlide(i, { ...s, size } as Slide);
  };

  /* ---------- Editing text right on the slide ---------- */
  /** Writes one text of the open slide, e.g. "title" or "items.2.1". */
  const editText = useCallback(
    (field: string, value: string) => {
      const path = field.split(".").map((k) => (/^\d+$/.test(k) ? Number(k) : k));
      const put = (obj: unknown, keys: (string | number)[]): unknown => {
        if (!keys.length) return value;
        const [k, ...rest] = keys;
        if (Array.isArray(obj)) {
          const next = [...obj];
          next[k as number] = put(next[k as number], rest);
          return next;
        }
        const o = (obj ?? {}) as Record<string, unknown>;
        return { ...o, [k]: put(o[k as string], rest) };
      };
      setItems((xs) => xs.map((x, j) => (j === sel ? { ...x, s: put(x.s, path) as Slide } : x)));
    },
    [sel],
  );
  /** Puts the cursor at the end of a text on the open slide. */
  const focusText = (field: string) => {
    const el = document.querySelector<HTMLElement>(`section[aria-label="Preview"] [data-slide-content="${sel}"] [contenteditable][data-field="${CSS.escape(field)}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  /* ---------- Export ---------- */
  const viewport = useRef<HTMLDivElement>(null);
  const pano = useRef<HTMLDivElement>(null);
  const runExport = async (label: string, fn: (t: ExportTarget) => Promise<void>) => {
    if (!viewport.current || !pano.current || busy) return;
    setBusy(label);
    setStatus(null);
    try {
      await fn({ viewport: viewport.current, panorama: pano.current });
    } catch (e) {
      console.error("[social] export failed", e);
      setStatus({ kind: "error", text: "Download failed. Try again, or use standard size." });
    } finally {
      setBusy(null);
    }
  };
  const progress = (d: number, t: number) => setBusy(`Rendering ${d}/${t}…`);
  const post = { ...input, kind: n > 1 ? "carousel" : "single", updatedAt: "" } as SocialPost;
  const overflowCount = fits.filter((f) => f.overflow).length;
  const look = { accent: meta.accent, ratio: meta.ratio, style: meta.style };

  return (
    // Tablet/desktop: one fixed screen (no page scroll); only the settings panel scrolls.
    <div className="space-y-4 md:-my-8 md:flex md:h-[calc(100dvh-4rem)] md:flex-col md:space-y-0 lg:-my-10">
      {/* ---------------- Top bar ---------------- */}
      <div className="-mx-4 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-gray-200/70 bg-surface-muted/90 px-4 py-2 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <button type="button" onClick={leave} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900">
          <ArrowLeft className="size-4" /> All posts
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <p className="truncate font-display text-base font-medium leading-tight text-gray-900">{meta.title || "Untitled post"}</p>
          <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-medium", STATUS_STYLE[meta.status])}>{STATUS_LABEL[meta.status]}</span>
          {dirty ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[0.6875rem] font-medium text-amber-700 dark:text-amber-300">
              <span className="size-1.5 rounded-full bg-amber-500" /> Unsaved changes
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 text-[0.6875rem] font-medium text-success">
              <Check className="size-3" /> Saved
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status && (
            <span role="status" className={cn("inline-flex items-center gap-1 text-sm", status.kind === "ok" ? "text-success" : "text-danger")}>
              {status.kind === "ok" ? <Check className="size-4" /> : <AlertTriangle className="size-4" />} {status.text}
            </span>
          )}
          <RatioPicker value={meta.ratio} onChange={(r) => set("ratio", r)} disabled={Boolean(busy)} />
          <DownloadMenu
            busy={busy}
            ratio={meta.ratio}
            res={res}
            setRes={setRes}
            slide={sel + 1}
            carousel={n > 1}
            onZip={() => runExport("Preparing…", (t) => downloadZip(post, t, res, progress))}
            onPdf={() => runExport("Preparing…", (t) => downloadPdf(post, t, res, progress))}
            onSlide={() => runExport(`Rendering slide ${sel + 1}…`, (t) => downloadSlide(post, t, sel, res))}
          />
          <Button size="sm" disabled={saving || !dirty} onClick={save} leftIcon={saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} title="Save (Ctrl+S)">
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      {draftOffer && (
        <div className="flex shrink-0 flex-wrap md:mt-3 items-center gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="size-4 shrink-0" />
          <span className="flex-1">You have unsaved edits to this post from {new Date(draftOffer.at).toLocaleString()}.</span>
          <button type="button" onClick={() => restore(draftOffer.post)} className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700">
            Bring them back
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.removeItem(DRAFT_KEY(meta.id));
              } catch {}
              setDraftOffer(null);
            }}
            className="rounded-lg px-3 py-1.5 text-xs hover:bg-amber-100 dark:hover:bg-amber-500/20"
          >
            Discard
          </button>
        </div>
      )}

      <div className="grid items-start gap-5 md:min-h-0 md:flex-1 md:grid-rows-[minmax(0,1fr)] md:items-stretch md:py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,29rem)]">
        {/* ---------------- Stage ---------------- */}
        <Stage
          post={post}
          sel={Math.min(sel, n - 1)}
          fits={fits}
          onFit={setFits}
          onSelect={(i) => {
            setSel(i);
            setTab("slide");
          }}
          onMove={moveTo}
          onAdd={() => setAdding(Math.min(sel + 1, n))}
          canAdd={n < MAX_SLIDES}
          onShrink={() => shrink(sel)}
          onEdit={editText}
          overflowCount={overflowCount}
          canShrink={cur ? (cur.s.t === "stat" ? (cur.s.bigSize ?? DEFAULT_SIZE.stat) > SIZE_RANGE.stat[0] : ((cur.s as { size?: number }).size ?? DEFAULT_SIZE[cur.s.t]) > SIZE_RANGE[cur.s.t][0]) : false}
        />

        {/* ---------------- Inspector ---------------- */}
        <aside className="min-w-0 rounded-2xl border border-gray-100 bg-surface shadow-soft md:flex md:h-full md:min-h-0 md:flex-col">
          <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-gray-100 p-1.5" role="tablist">
            {(
              [
                ["slide", "Slide", Shapes],
                ["design", "Design", PaletteIcon],
                ["text", "Caption", Type],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn("inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-sm transition-colors", tab === id ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-500 hover:bg-gray-100 hover:text-gray-900")}
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {tab === "slide" && cur && (
              <SlideTab
                key={cur.k}
                s={cur.s}
                i={sel}
                n={n}
                over={fits[sel]?.overflow}
                onChange={(s) => updateSlide(sel, s)}
                onMove={(d) => moveTo(sel, sel + d)}
                onDuplicate={() => duplicateSlide(sel)}
                onDelete={() => removeSlide(sel)}
                focusText={focusText}
                canDuplicate={n < MAX_SLIDES}
                look={{ ...look, dark: isDark(meta.darkFrom, sel) }}
              />
            )}
            {tab === "design" && <DesignTab meta={meta} set={set} n={n} slides={input.slides} />}
            {tab === "text" && <TextTab meta={meta} set={set} all={captionText(input)} />}
          </div>
        </aside>
      </div>

      {adding !== null && (
        <LayoutDialog
          look={{ ...look, dark: isDark(meta.darkFrom, adding) }}
          onPick={(t) => insertSlide(t, adding)}
          onClose={() => setAdding(null)}
          position={adding + 1}
        />
      )}

      {/* Off-screen, full-size copy used for downloads (a 1080×1350 window over the panorama). */}
      <div aria-hidden style={{ position: "fixed", left: -30000, top: 0, pointerEvents: "none" }}>
        <div ref={viewport} style={{ position: "relative", width: frameOf(meta.ratio).w, height: frameOf(meta.ratio).h, overflow: "hidden" }}>
          <Panorama ref={pano} post={post} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Image shape                                                          */
/* ------------------------------------------------------------------ */

/** Image shape for the whole post: a tiny outline of each shape plus its ratio. */
function RatioPicker({ value, onChange, disabled }: { value: Ratio; onChange: (r: Ratio) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-surface p-1" role="radiogroup" aria-label="Image shape">
      {RATIOS.map((r) => {
        const on = r.id === value;
        const k = 14 / Math.max(r.w, r.h);
        return (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(r.id)}
            title={`${r.label} · ${r.w}×${r.h}px`}
            className={cn("inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs transition-colors disabled:opacity-50", on ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-600 hover:bg-gray-100")}
          >
            <span className="flex size-4 items-center justify-center" aria-hidden>
              <span className={cn("block rounded-[2px] border-[1.5px]", on ? "border-current" : "border-gray-400")} style={{ width: r.w * k, height: r.h * k }} />
            </span>
            <span className="tabular-nums">{r.id}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Download menu                                                        */
/* ------------------------------------------------------------------ */

function DownloadMenu({
  busy,
  ratio,
  res,
  setRes,
  slide,
  carousel,
  onZip,
  onPdf,
  onSlide,
}: {
  busy: string | null;
  ratio: Ratio;
  res: 1 | 2;
  setRes: (r: 1 | 2) => void;
  slide: number;
  carousel: boolean;
  onZip: () => void;
  onPdf: () => void;
  onSlide: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const f = frameOf(ratio);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const go = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };
  const item = "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-gray-100";
  return (
    <div ref={ref} className="relative">
      <Button
        variant="outline"
        size="sm"
        disabled={Boolean(busy)}
        onClick={() => setOpen((o) => !o)}
        leftIcon={busy ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        rightIcon={busy ? undefined : <ChevronDown className="size-4" />}
        aria-expanded={open}
      >
        {busy ?? "Download"}
      </Button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-gray-200 bg-surface p-2 shadow-float">
          <div className="mb-1 grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1" role="radiogroup" aria-label="Image size">
            {(
              [
                [1, "Standard", `${f.w}×${f.h}`],
                [2, "High-res", `${f.w * 2}×${f.h * 2}`],
              ] as const
            ).map(([r, label, px]) => (
              <button key={r} type="button" role="radio" aria-checked={res === r} onClick={() => setRes(r)} className={cn("rounded-lg px-2 py-1.5 text-xs transition-colors", res === r ? "bg-surface text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900")}>
                {label}
                <span className="block text-[0.625rem] text-gray-400">{px}</span>
              </button>
            ))}
          </div>
          {carousel && (
            <button type="button" className={item} onClick={go(onPdf)}>
              <FileDown className="mt-0.5 size-4 shrink-0 text-primary-strong" />
              <span>
                <span className="block text-sm text-gray-900">PDF for LinkedIn</span>
                <span className="block text-xs text-gray-500">Upload it to a post as a document: LinkedIn shows it as a swipeable carousel.</span>
              </span>
            </button>
          )}
          <button type="button" className={item} onClick={go(onZip)}>
            <FolderDown className="mt-0.5 size-4 shrink-0 text-primary-strong" />
            <span>
              <span className="block text-sm text-gray-900">{carousel ? "All slides as images (ZIP)" : "Image + caption (ZIP)"}</span>
              <span className="block text-xs text-gray-500">Numbered PNGs 01, 02… plus caption.txt with the caption, hashtags and first comment.</span>
            </span>
          </button>
          <button type="button" className={item} onClick={go(onSlide)}>
            <ImageDown className="mt-0.5 size-4 shrink-0 text-primary-strong" />
            <span>
              <span className="block text-sm text-gray-900">{carousel ? `Just slide ${slide} (PNG)` : "Just the image (PNG)"}</span>
              <span className="block text-xs text-gray-500">{carousel ? "The slide that's open now." : "Ready to attach to a post."}</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stage                                                                */
/* ------------------------------------------------------------------ */

function useViewportHeight() {
  const [h, setH] = useState(900);
  useEffect(() => {
    const on = () => setH(window.innerHeight);
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return h;
}

/** Width and height of an element, kept up to date. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(on);
    ro.observe(el);
    on();
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

function Stage({
  post,
  sel,
  fits,
  onFit,
  onSelect,
  onMove,
  onAdd,
  canAdd,
  onShrink,
  onEdit,
  overflowCount,
  canShrink,
}: {
  post: SocialPost;
  sel: number;
  fits: SlideFit[];
  onFit: (f: SlideFit[]) => void;
  onSelect: (i: number) => void;
  onMove: (from: number, to: number) => void;
  onAdd: () => void;
  canAdd: boolean;
  onShrink: () => void;
  onEdit: (field: string, value: string) => void;
  overflowCount: number;
  canShrink: boolean;
}) {
  const [ref, { w, h }] = useSize<HTMLDivElement>();
  const vh = useViewportHeight();
  const n = post.slides.length;
  const { w: SLIDE_W, h: SLIDE_H } = frameOf(post.ratio);
  // On tablet/desktop the stage has a fixed height: fit the slide into it, above the floating strip.
  // On phones the page scrolls, so size the slide from the screen height instead.
  const fixed = typeof window !== "undefined" && window.innerWidth >= 768;
  const STRIP = 118; // floating strip height + its gap
  const PAD_T = 20; // breathing room above the slide
  const DOTS = 26; // the position dots under the slide
  const availH = fixed && h > STRIP + PAD_T + DOTS + 120 ? h - STRIP - PAD_T - DOTS : Math.max(320, vh * 0.6);
  const scale = Math.max(0.05, Math.min(Math.max(0, w - (n > 1 ? 112 : 0)) / SLIDE_W, availH / SLIDE_H));
  const slideW = SLIDE_W * scale;
  const side = Math.max(0, (w - slideW) / 2);
  // Show the neighbours when there's real room beside the slide (narrow shapes like 9:16 or 3:4).
  const peek = n > 1 && side > 60;
  const mask = `linear-gradient(90deg, transparent 0px, rgba(0,0,0,0.25) ${side * 0.3}px, rgba(0,0,0,0.7) ${side * 0.7}px, rgba(0,0,0,0.92) ${side - 1}px, #000 ${side}px, #000 ${side + slideW}px, rgba(0,0,0,0.92) ${side + slideW + 1}px, rgba(0,0,0,0.7) ${w - side * 0.7}px, rgba(0,0,0,0.25) ${w - side * 0.3}px, transparent ${w}px)`;
  const over = fits[sel]?.overflow;
  const reduce = useReducedMotion();

  const arrow =
    "absolute z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-surface text-gray-700 shadow-soft transition-all hover:scale-105 hover:border-primary hover:text-primary-strong disabled:pointer-events-none disabled:opacity-0";

  return (
    <section aria-label="Preview" className="relative flex min-w-0 flex-col md:h-full md:min-h-0">
      {over && (
        <div className="mb-2 flex shrink-0 flex-wrap items-center gap-2 rounded-xl bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="size-4 shrink-0" />
          <span className="min-w-0 flex-1">Too much text for this slide, so it was shrunk to fit. Shorten the text or make the headline smaller.</span>
          {canShrink && (
            <button type="button" onClick={onShrink} className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 font-medium text-white hover:bg-amber-700">
              <Minimize2 className="size-3.5" /> Make headline smaller
            </button>
          )}
        </div>
      )}

      {/* The slide fills whatever height is left; the floating strip sits over the bottom edge. */}
      <div ref={ref} className="relative flex min-h-0 flex-1 flex-col items-center justify-center" style={{ paddingTop: PAD_T, paddingBottom: STRIP }}>
        {n > 1 && (
          <button type="button" className={cn(arrow, "left-1")} style={{ top: `calc(50% + ${(PAD_T - STRIP - DOTS) / 2}px)` }} disabled={sel === 0} onClick={() => onSelect(sel - 1)} aria-label="Previous slide" title="Previous slide (←)">
            <ChevronLeft className="size-5" />
          </button>
        )}
        {w > 0 && (
          // The window is as wide as the stage: the current slide sits in the middle and, on narrow
          // shapes, the neighbouring slides peek in at the sides and fade out towards the edges.
          <div className="relative shrink-0 overflow-hidden" style={{ width: w, height: SLIDE_H * scale, ...(peek ? { maskImage: mask, WebkitMaskImage: mask } : {}) }}>
            <motion.div
              initial={false}
              animate={{ x: side - sel * slideW }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 210, damping: 32, mass: 0.9 }}
              className="absolute left-0 top-0"
            >
              {/* The open slide's text is edited right here: click and type. */}
              <ScaledPanorama post={post} scale={scale} edit={{ index: sel, onEdit }} />
            </motion.div>
            {/* Frame around the current slide */}
            <div className="pointer-events-none absolute top-0 rounded-lg shadow-float ring-1 ring-gray-900/10" style={{ left: side, width: slideW, height: SLIDE_H * scale }} />
            {peek && sel > 0 && <button type="button" tabIndex={-1} aria-hidden onClick={() => onSelect(sel - 1)} className="absolute inset-y-0 left-0 cursor-pointer" style={{ width: side }} title="Previous slide" />}
            {peek && sel < n - 1 && <button type="button" tabIndex={-1} aria-hidden onClick={() => onSelect(sel + 1)} className="absolute inset-y-0 right-0 cursor-pointer" style={{ width: side }} title="Next slide" />}
          </div>
        )}
        {n > 1 && (
          <div className="mt-3 flex shrink-0 justify-center gap-1.5" style={{ height: DOTS - 12 }}>
            {post.slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onSelect(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={cn("h-1.5 rounded-full transition-all", i === sel ? "w-5 bg-primary" : fits[i]?.overflow ? "w-1.5 bg-amber-500 hover:bg-amber-600" : "w-1.5 bg-gray-300 hover:bg-gray-400")}
              />
            ))}
          </div>
        )}
        {n > 1 && (
          <button type="button" className={cn(arrow, "right-1")} style={{ top: `calc(50% + ${(PAD_T - STRIP - DOTS) / 2}px)` }} disabled={sel === n - 1} onClick={() => onSelect(sel + 1)} aria-label="Next slide" title="Next slide (→)">
            <ChevronRight className="size-5" />
          </button>
        )}
      </div>

      <SlideStrip post={post} sel={sel} fits={fits} onFit={onFit} onSelect={onSelect} onMove={onMove} onAdd={onAdd} canAdd={canAdd} overflowCount={overflowCount} />
    </section>
  );
}

/** Small floating widget with the whole carousel: click to open a slide, drag to reorder, add slides. */
function SlideStrip({
  post,
  sel,
  fits,
  onFit,
  onSelect,
  onMove,
  onAdd,
  canAdd,
  overflowCount,
}: {
  post: SocialPost;
  sel: number;
  fits: SlideFit[];
  onFit: (f: SlideFit[]) => void;
  onSelect: (i: number) => void;
  onMove: (from: number, to: number) => void;
  onAdd: () => void;
  canAdd: boolean;
  overflowCount: number;
}) {
  const [open, setOpen] = useState(true);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const n = post.slides.length;
  const { w: SLIDE_W, h: SLIDE_H } = frameOf(post.ratio);
  // Each slide gets ~44px of height in the widget, capped so long carousels still fit.
  const scale = Math.min(52 / SLIDE_H, 560 / (SLIDE_W * n));
  const stripW = SLIDE_W * n * scale;

  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
      <div className="pointer-events-auto max-w-full rounded-2xl border border-gray-200/80 bg-surface/90 p-2 shadow-float backdrop-blur-xl">
        <div className={cn("flex items-center gap-2 text-[0.6875rem] text-gray-500", open && "mb-1.5")}>
          <button type="button" onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1 rounded-md px-1 hover:text-gray-900" aria-expanded={open}>
            <ChevronDown className={cn("size-3.5 transition-transform", !open && "-rotate-90")} />
            {n > 1 ? `All ${n} slides` : "Single image"}
          </button>
          {overflowCount > 0 && <span className="text-amber-600 dark:text-amber-400">· {overflowCount} too long</span>}
          <span className="hidden flex-1 sm:block">{open && n > 1 ? "· click to open, drag to reorder" : ""}</span>
          <button
            type="button"
            onClick={onAdd}
            disabled={!canAdd}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-dashed border-gray-300 px-2 py-0.5 text-gray-600 transition-colors hover:border-primary hover:text-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-3" /> {canAdd ? "Add slide" : `Max ${MAX_SLIDES}`}
          </button>
        </div>
        {/* Kept mounted while collapsed: this copy measures which slides have too much text. */}
        <div className={cn("overflow-x-auto", !open && "h-0 overflow-hidden")}>
          <div className="relative overflow-hidden rounded-md ring-1 ring-gray-200" style={{ width: stripW, height: SLIDE_H * scale }}>
            <ScaledPanorama post={post} scale={scale} onFit={onFit} />
            <div className="absolute inset-0 flex">
              {post.slides.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  draggable={n > 1}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(i));
                    setDrag({ from: i, over: i });
                  }}
                  onDragOver={(e) => {
                    if (!drag) return;
                    e.preventDefault();
                    if (drag.over !== i) setDrag({ ...drag, over: i });
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (drag) onMove(drag.from, i);
                    setDrag(null);
                  }}
                  onDragEnd={() => setDrag(null)}
                  onClick={() => onSelect(i)}
                  aria-label={`Slide ${i + 1}: ${SLIDE_LABEL[s.t]}`}
                  aria-current={sel === i ? "true" : undefined}
                  title={`${i + 1} · ${SLIDE_LABEL[s.t]}`}
                  className={cn(
                    "relative h-full flex-1 transition-colors hover:bg-primary/15",
                    sel === i && "bg-primary/10 outline outline-2 -outline-offset-2 outline-primary",
                    drag?.from === i && "opacity-40",
                    drag && drag.over === i && drag.from !== i && "bg-primary/25",
                  )}
                >
                  {fits[i]?.overflow && <span className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-amber-500 ring-1 ring-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Slide tab                                                            */
/* ------------------------------------------------------------------ */

function SlideTab({
  s,
  i,
  n,
  over,
  onChange,
  onMove,
  onDuplicate,
  onDelete,
  focusText,
  canDuplicate,
  look,
}: {
  s: Slide;
  i: number;
  n: number;
  over?: boolean;
  onChange: (s: Slide) => void;
  onMove: (d: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  focusText: (field: string) => void;
  canDuplicate: boolean;
  look: Look;
}) {
  const [picking, setPicking] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const info = SLIDE_TYPES.find((x) => x.t === s.t)!;
  const btn = "inline-flex size-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 disabled:pointer-events-none disabled:opacity-30";

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-primary-soft text-xs font-medium tabular-nums text-primary-strong">{pad2(i + 1)}</span>
        <p className="min-w-0 flex-1 text-sm text-gray-900">
          Slide {i + 1} of {n}
          {over && <span className="ml-2 text-xs text-amber-600 dark:text-amber-400">· too long</span>}
        </p>
        <button type="button" className={btn} disabled={i === 0} onClick={() => onMove(-1)} title="Move earlier" aria-label="Move slide earlier">
          <ChevronLeft className="size-4" />
        </button>
        <button type="button" className={btn} disabled={i === n - 1} onClick={() => onMove(1)} title="Move later" aria-label="Move slide later">
          <ChevronRight className="size-4" />
        </button>
        <button type="button" className={btn} disabled={!canDuplicate} onClick={onDuplicate} title="Duplicate slide" aria-label="Duplicate slide">
          <Copy className="size-4" />
        </button>
        {confirm ? (
          <span className="flex items-center gap-1">
            <button type="button" onClick={onDelete} className="rounded-lg bg-danger px-2 py-1 text-xs font-medium text-white">
              Delete
            </button>
            <button type="button" onClick={() => setConfirm(false)} className="rounded-lg px-1.5 py-1 text-xs text-gray-500 hover:bg-gray-100">
              Keep
            </button>
          </span>
        ) : (
          <button type="button" className={cn(btn, "hover:bg-danger/10 hover:text-danger")} disabled={n <= 1} onClick={() => setConfirm(true)} title={n <= 1 ? "A post needs at least one slide" : "Delete slide"} aria-label="Delete slide">
            <Trash2 className="size-4" />
          </button>
        )}
      </div>

      <p className="flex items-start gap-2 rounded-xl bg-primary/5 px-3 py-2 text-xs leading-relaxed text-gray-600">
        <Type className="mt-0.5 size-3.5 shrink-0 text-primary-strong" />
        <span>
          <span className="text-gray-900">Click any text on the slide to edit it.</span> Here you change the layout, coloured words, sizes and items.
        </span>
      </p>

      {/* Layout */}
      <section>
        <p className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">Layout</p>
        {picking ? (
          <div className="space-y-2">
            <p className="text-xs text-gray-500">Each preview shows this slide&apos;s text in that layout.</p>
            <LayoutGrid current={s} look={look} onPick={(t) => (onChange(convertSlide(s, t)), setPicking(false))} />
            <button type="button" onClick={() => setPicking(false)} className="text-xs text-gray-500 hover:text-gray-900">
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setPicking(true)} className="flex w-full items-center gap-3 rounded-xl border border-gray-200 p-2.5 text-left transition-colors hover:border-primary hover:bg-primary/5">
            <MiniSlide look={look} slide={s} width={44} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm text-gray-900">{info.label}</span>
              <span className="block text-xs text-gray-500">{info.hint}</span>
            </span>
            <span className="shrink-0 rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-600">Change</span>
          </button>
        )}
      </section>

      {s.t !== "cta" && (
        <section>
          <p className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">Alignment</p>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-gray-200 bg-surface p-1">
            {(
              [
                [undefined, "Left", AlignLeft],
                ["center", "Centred", AlignCenter],
              ] as const
            ).map(([v, label, Icon]) => {
              const on = (s as { align?: string }).align === v;
              return (
                <button key={label} type="button" onClick={() => onChange({ ...s, align: v } as Slide)} className={cn("inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs transition-colors", on ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-600 hover:bg-gray-100")}>
                  <Icon className="size-3.5" /> {label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <SlideStyle s={s} onChange={onChange} focusText={focusText} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layout picker                                                        */
/* ------------------------------------------------------------------ */

type Look = { accent: [string, string]; ratio: Ratio; style: PostStyle; dark: boolean };

/** A real, tiny rendering of one slide in the post's colours and shape. */
function MiniSlide({ look, slide, width }: { look: Look; slide: Slide; width: number }) {
  const f = frameOf(look.ratio);
  const post = { id: "preview", accent: look.accent, darkFrom: look.dark ? 0 : null, ratio: look.ratio, style: look.style, slides: [slide] };
  return (
    <span className="pointer-events-none block shrink-0 overflow-hidden rounded-md shadow-sm ring-1 ring-gray-200" style={{ width, height: (width * f.h) / f.w }}>
      <ScaledPanorama post={post} scale={width / f.w} />
    </span>
  );
}

/** Change layout: every layout, previewed with the current slide's own text. */
function LayoutGrid({ current, look, onPick }: { current: Slide; look: Look; onPick: (t: SlideType) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {SLIDE_TYPES.map((st) => (
        <button
          key={st.t}
          type="button"
          onClick={() => onPick(st.t)}
          title={st.hint}
          className={cn("flex flex-col items-center gap-1.5 rounded-xl border p-2 text-center transition-colors", current.t === st.t ? "border-primary bg-primary/10" : "border-gray-200 hover:border-primary hover:bg-primary/5")}
        >
          <MiniSlide look={look} slide={convertSlide(current, st.t)} width={88} />
          <span className="text-xs leading-tight text-gray-800">{st.label}</span>
        </button>
      ))}
    </div>
  );
}

function LayoutDialog({ look, onPick, onClose, position }: { look: Look; onPick: (t: SlideType) => void; onClose: () => void; position: number }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  const wide = frameOf(look.ratio).w > frameOf(look.ratio).h;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal aria-label="Add a slide">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-gray-950/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col rounded-2xl border border-gray-200 bg-surface p-5 shadow-2xl">
        <div className="mb-4 flex shrink-0 items-start justify-between gap-3">
          <div>
            <h2 className="text-h3">Add a slide</h2>
            <p className="text-sm text-gray-500">Pick a layout. It goes in as slide {position}; you can drag it anywhere later.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-900" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="-mx-1 grid min-h-0 grid-cols-2 gap-3 overflow-y-auto px-1 pb-1 sm:grid-cols-3">
          {SLIDE_TYPES.map((st) => (
            <button
              key={st.t}
              type="button"
              onClick={() => onPick(st.t)}
              className="group flex flex-col items-center gap-2 rounded-xl border border-gray-200 p-3 text-center transition-all hover:-translate-y-0.5 hover:border-primary hover:bg-primary/5 hover:shadow-soft"
            >
              <MiniSlide look={look} slide={blankSlide(st.t)} width={wide ? 180 : 132} />
              <span className="text-sm text-gray-900">{st.label}</span>
              <span className="text-[0.6875rem] leading-snug text-gray-500">{st.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Design tab                                                           */
/* ------------------------------------------------------------------ */

type Meta = Omit<SocialPostInput, "slides">;

/** One template, previewed with the post's own first two slides. */
function TemplateCard({ id, name, hint, on, meta, slides, onPick }: { id: TemplateId; name: string; hint: string; on: boolean; meta: Meta; slides: Slide[]; onPick: () => void }) {
  const f = frameOf(meta.ratio);
  const shown = slides.slice(0, 2);
  const width = 168;
  const scale = width / (f.w * shown.length);
  const post = { id: meta.id, accent: meta.accent, darkFrom: meta.darkFrom, ratio: meta.ratio, style: { ...meta.style, template: id }, slides: shown };
  return (
    <button
      type="button"
      onClick={onPick}
      title={hint}
      aria-pressed={on}
      className={cn("group flex flex-col gap-1.5 rounded-xl border p-1.5 text-left transition-all", on ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-gray-200 hover:border-gray-300 hover:shadow-soft")}
    >
      <span className="pointer-events-none flex w-full justify-center overflow-hidden rounded-lg bg-gray-100">
        <ScaledPanorama post={post} scale={scale} />
      </span>
      <span className="flex items-center gap-1 px-1 text-xs text-gray-900">
        {name}
        {on && <Check className="ml-auto size-3.5 text-primary-strong" />}
      </span>
      <span className="line-clamp-2 px-1 pb-0.5 text-[0.6875rem] leading-snug text-gray-500">{hint}</span>
    </button>
  );
}

function DesignTab({ meta, set, n, slides }: { meta: Meta; set: <K extends keyof Meta>(k: K, v: Meta[K]) => void; n: number; slides: Slide[] }) {
  const style = meta.style ?? {};
  const setStyle = (k: Exclude<keyof PostStyle, "template">, v: boolean) => set("style", { ...style, [k]: v ? undefined : false });
  const current = style.template ?? "flow";
  return (
    <div className="space-y-6">
      <section>
        <p className="mb-1 text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">Template</p>
        <p className="mb-2 text-xs text-gray-500">The background design. It runs across every slide, so the carousel stays one continuous image.</p>
        <div className="space-y-4">
          {TEMPLATE_GROUPS.map((g) => (
            <div key={g}>
              <p className="mb-1.5 flex items-center justify-between text-xs font-medium text-gray-700">
                {g}
                <span className="font-normal text-gray-400">{TEMPLATES.filter((t) => t.group === g).length}</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                {TEMPLATES.filter((t) => t.group === g).map((t) => (
                  <TemplateCard key={t.id} id={t.id} name={t.name} hint={t.hint} on={current === t.id} meta={meta} slides={slides} onPick={() => set("style", { ...style, template: t.id === "flow" ? undefined : t.id })} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <Field label="Post name" hint="only for you; also the download file name">
          <TextInput value={meta.title} onChange={(v) => set("title", v)} max={120} />
        </Field>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-gray-700">Status</span>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-gray-200 bg-surface p-1">
            {POST_STATUSES.map((st) => (
              <button key={st} type="button" onClick={() => set("status", st)} className={cn("rounded-lg px-2 py-1.5 text-xs transition-colors", meta.status === st ? STATUS_STYLE[st] + " font-medium" : "text-gray-500 hover:text-gray-900")}>
                {STATUS_LABEL[st]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 flex items-center justify-between text-xs font-medium text-gray-700">
            Category
            <span className="font-normal text-gray-400">for filtering the post list</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {POST_CATEGORIES.map((c) => {
              const on = categoryOf({ ...meta, slides }) === c;
              return (
                <button key={c} type="button" onClick={() => set("category", c)} className={cn("rounded-full border px-2.5 py-1 text-xs transition-colors", on ? "border-primary bg-primary/10 text-primary-strong" : "border-gray-200 text-gray-600 hover:border-gray-300 hover:text-gray-900")}>
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section>
        <p className="mb-1 text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">Accent colours</p>
        <p className="mb-2 text-xs text-gray-500">{themeOf(current).mode === "auto" ? "Used for coloured words, big numbers and buttons on light slides." : "This template uses its own colours; the accent applies in Flow, Geometric and Diagonal."}</p>
        <div className="grid grid-cols-2 gap-2">
          {ACCENT_PRESETS.map((p) => {
            const on = p.accent[0].toLowerCase() === meta.accent[0].toLowerCase() && p.accent[1].toLowerCase() === meta.accent[1].toLowerCase();
            return (
              <button key={p.name} type="button" onClick={() => set("accent", p.accent)} className={cn("flex items-center gap-2 rounded-xl border p-2 text-left text-sm transition-colors", on ? "border-primary bg-primary/5 text-gray-900" : "border-gray-200 text-gray-600 hover:border-gray-300")}>
                <span className="h-6 w-10 shrink-0 rounded-md" style={{ backgroundImage: `linear-gradient(90deg, ${p.accent[0]}, ${p.accent[1]})` }} />
                <span className="truncate">{p.name}</span>
                {on && <Check className="ml-auto size-4 text-primary-strong" />}
              </button>
            );
          })}
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-gray-300 p-2 text-sm text-gray-600">
            {[0, 1].map((k) => (
              <input
                key={k}
                type="color"
                value={meta.accent[k]}
                onChange={(e) => set("accent", (k === 0 ? [e.target.value.toUpperCase(), meta.accent[1]] : [meta.accent[0], e.target.value.toUpperCase()]) as [string, string])}
                className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
                aria-label={k === 0 ? "Accent start colour" : "Accent end colour"}
                title={k === 0 ? "Start colour" : "End colour"}
              />
            ))}
            Your own
          </div>
        </div>
      </section>

      {themeOf(current).mode === "auto" ? (
        <DarkFrom n={n} value={meta.darkFrom} onChange={(v) => set("darkFrom", v)} />
      ) : (
        <p className="rounded-xl bg-gray-100/70 px-3 py-2 text-xs text-gray-500">
          {TEMPLATES.find((t) => t.id === current)?.name} is always {themeOf(current).mode === "light" ? "light" : themeOf(current).mode === "bold" ? "bold colour" : "dark"}, so the light → dark setting doesn&apos;t apply. Switch to Flow, Geometric or Diagonal to use it.
        </p>
      )}

      <section className="space-y-3">
        <p className="text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">Template layers</p>
        <Toggle checked={style.glows !== false} onChange={(v) => setStyle("glows", v)} label="Glow & light" hint="Soft colour light (beams in Spotlight, colour clouds in Aurora)." />
        <Toggle checked={style.rings !== false} onChange={(v) => setStyle("rings", v)} label="Shapes & patterns" hint="Rings, grid, dots, diamonds, stripes, sparkles or big numbers." />
        <Toggle checked={style.wave !== false} onChange={(v) => setStyle("wave", v)} label="Lines" hint="The line, ribbon, waves or traces joining the slides." />
        {n > 1 && <Toggle checked={style.counter !== false} onChange={(v) => setStyle("counter", v)} label="Page numbers & “Swipe →”" hint="Bottom right of every slide." />}
      </section>

      <PopupSettingsPanel meta={meta} set={set} />
    </div>
  );
}

/** Show the post as a greeting popup on the website around a festival date (or custom dates). */
function PopupSettingsPanel({ meta, set }: { meta: Meta; set: <K extends keyof Meta>(k: K, v: Meta[K]) => void }) {
  const popup = meta.popup ?? { enabled: false };
  const put = (patch: Partial<NonNullable<Meta["popup"]>>) => set("popup", { ...popup, enabled: popup.enabled ?? false, ...patch });
  const custom = Boolean(popup.from && popup.to);
  const today = todayInIndia();
  const win = popupWindow({ ...popup, enabled: true }, today);
  const live = popup.enabled && win && win.from <= today && today <= win.to;
  const nice = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const input = "w-full rounded-lg border border-gray-200 bg-surface px-2.5 py-1.5 text-sm text-gray-900 outline-none focus:border-primary";
  return (
    <section className="space-y-3 rounded-2xl border border-dashed border-gray-200 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">Website popup</p>
        {live && <span className="rounded-full bg-success/10 px-2 py-0.5 text-[0.6875rem] font-medium text-success">Live now</span>}
      </div>
      <Toggle checked={Boolean(popup.enabled)} onChange={(v) => put({ enabled: v })} label="Show as a popup on the website" hint="Visitors see this post as a greeting when they open the site during the festival (once a day)." />
      {popup.enabled && (
        <>
          <label className="block text-xs text-gray-700">
            <span className="mb-1 block font-medium">Festival</span>
            <select value={popup.festival ?? ""} onChange={(e) => put({ festival: e.target.value || undefined })} className={input}>
              <option value="">— Custom dates only —</option>
              {FESTIVALS.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <Toggle checked={custom} onChange={(v) => (v ? put({ from: win?.from ?? today, to: win?.to ?? today }) : put({ from: undefined, to: undefined }))} label="Use my own dates" hint="Overrides the festival calendar." />
          {custom && (
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-gray-600">
                From
                <input type="date" value={popup.from ?? ""} onChange={(e) => put({ from: e.target.value || undefined })} className={input} />
              </label>
              <label className="text-xs text-gray-600">
                To
                <input type="date" value={popup.to ?? ""} onChange={(e) => put({ to: e.target.value || undefined })} className={input} />
              </label>
            </div>
          )}
          <p className="rounded-xl bg-gray-100/70 px-3 py-2 text-xs text-gray-600">
            {win ? (
              <>
                Shows on the website <span className="text-gray-900">{nice(win.from)}</span> – <span className="text-gray-900">{nice(win.to)}</span>
                {popup.festival && !custom && <> (festival on {nice(win.date)})</>}.
              </>
            ) : (
              "No date yet: pick a festival with a known date or set your own dates."
            )}{" "}
            Save the post for changes to reach the website.
          </p>
          <a href={`/?festival-preview=${meta.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary-strong hover:underline">
            Preview on the website ↗
          </a>
        </>
      )}
    </section>
  );
}

/** Where the carousel turns dark: click the first dark slide. */
function DarkFrom({ n, value, onChange }: { n: number; value: number | null; onChange: (v: number | null) => void }) {
  const v = value == null || value >= n ? n : value;
  const label = v >= n ? "All light" : v === 0 ? "All dark" : `Dark from slide ${v + 1}`;
  const opt = "rounded-lg border px-2.5 py-1 text-xs transition-colors";
  return (
    <section>
      <p className="mb-1 flex items-center justify-between text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">
        Light & dark
        <span className="normal-case tracking-normal text-gray-500">{label}</span>
      </p>
      <p className="mb-2 text-xs text-gray-500">{n > 1 ? "Click the slide where the background should turn dark. It fades in across the edge." : "Choose a light or dark background."}</p>
      <div className="mb-2 flex gap-1.5">
        <button type="button" onClick={() => onChange(null)} className={cn(opt, v >= n ? "border-primary bg-primary/10 text-primary-strong" : "border-gray-200 text-gray-600 hover:border-gray-300")}>
          All light
        </button>
        <button type="button" onClick={() => onChange(0)} className={cn(opt, v === 0 ? "border-primary bg-primary/10 text-primary-strong" : "border-gray-200 text-gray-600 hover:border-gray-300")}>
          All dark
        </button>
      </div>
      {n > 1 && (
        <div className="flex gap-1" role="group" aria-label="First dark slide">
          {Array.from({ length: n }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onChange(i === v ? null : i)}
              title={`Dark from slide ${i + 1}`}
              className={cn("h-8 min-w-0 flex-1 rounded-md border text-[0.625rem] tabular-nums transition-colors", isDark(v >= n ? null : v, i) ? "border-[#1E293B] bg-[#0B1120] text-[#2DD4BF]" : "border-gray-200 bg-[#F2FBFA] text-gray-500 hover:border-gray-400")}
            >
              {n <= 14 ? i + 1 : ""}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* LinkedIn text tab                                                    */
/* ------------------------------------------------------------------ */

function TextTab({ meta, set, all }: { meta: Meta; set: <K extends keyof Meta>(k: K, v: Meta[K]) => void; all: string }) {
  const combined = meta.caption.length + (meta.hashtags.trim() ? 2 + meta.hashtags.trim().length : 0);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-gray-100/70 px-3 py-2">
        <p className="text-xs text-gray-600">Paste these into LinkedIn when you post. They also go into the ZIP as caption.txt.</p>
        <CopyButton text={all} label="Copy all" />
      </div>
      <CaptionField label="Caption" hint="the post text" value={meta.caption} onChange={(v) => set("caption", v)} rows={10} />
      <CaptionField label="Hashtags" hint="added at the end of the post" value={meta.hashtags} onChange={(v) => set("hashtags", v)} rows={2} />
      <p className={cn("-mt-3 text-[0.6875rem]", combined > LINKEDIN_LIMIT ? "text-danger" : "text-gray-400")}>
        Caption + hashtags: {combined.toLocaleString()} / {LINKEDIN_LIMIT.toLocaleString()} characters (LinkedIn&apos;s limit)
      </p>
      <CaptionField label="First comment" hint="post it yourself right after, e.g. the link" value={meta.firstComment} onChange={(v) => set("firstComment", v)} rows={2} />
    </div>
  );
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {}
      }}
      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs text-gray-600 hover:bg-gray-200/70 hover:text-gray-900"
    >
      {done ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />} {done ? "Copied" : label}
    </button>
  );
}

function CaptionField({ label, value, onChange, rows, hint }: { label: string; value: string; onChange: (v: string) => void; rows: number; hint?: string }) {
  const len = value.length;
  const pct = len / LINKEDIN_LIMIT;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-gray-700">
          {label} {hint && <span className="font-normal text-gray-400">· {hint}</span>}
        </span>
        <CopyButton text={value} />
      </div>
      <textarea
        value={value}
        rows={rows}
        maxLength={LINKEDIN_LIMIT}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded-xl border border-gray-200 bg-surface px-3 py-2 text-sm leading-relaxed text-gray-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      <div className="mt-1 flex items-center gap-2 text-[0.6875rem] text-gray-500">
        <span className="h-1 flex-1 overflow-hidden rounded-full bg-gray-100">
          <span className={cn("block h-full rounded-full", pct > 0.95 ? "bg-danger" : pct > 0.8 ? "bg-amber-500" : "bg-primary")} style={{ width: `${Math.min(100, pct * 100)}%` }} />
        </span>
        <span className={cn("tabular-nums", pct > 0.95 && "text-danger")}>
          {len.toLocaleString()} / {LINKEDIN_LIMIT.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
