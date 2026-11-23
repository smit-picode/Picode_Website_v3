"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { AnimatePresence, Reorder, motion, useDragControls } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Loader2,
  MoreHorizontal,
  PenLine,
  Plus,
  RotateCcw,
  Save,
  Search,
  Star,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { resetServicesContentAction, saveServicesContentAction } from "@/app/admin/actions";
import { ICON_NAMES, iconByName } from "@/lib/content/icon-registry";
import { servicesContentSchema, type Point, type ServicesContent } from "@/lib/content/services-content";
import { cn } from "@/lib/utils";

/* ================================================================== */
/* Model                                                                */
/* ================================================================== */

type Section = "services" | "industries" | "engagements" | "faqs";
const SECTIONS: { id: Section; label: string; one: string; hint: string; max: number }[] = [
  { id: "services", label: "Services", one: "service", hint: "What you offer. Each gets its own chapter on the page.", max: 12 },
  { id: "industries", label: "Industries", one: "industry", hint: "Sectors you work in, with their challenges and your solutions.", max: 20 },
  { id: "engagements", label: "Engagement models", one: "engagement model", hint: "Ways clients can work with you.", max: 8 },
  { id: "faqs", label: "FAQs", one: "question", hint: "Questions people ask before they get in touch.", max: 30 },
];
const sectionInfo = (s: Section) => SECTIONS.find((x) => x.id === s)!;

type Path = (string | number)[];
type Obj = Record<string, unknown> & { enabled?: boolean; __k?: string };
type Sel = { section: Section; index: number | null };

/** Every object in a list gets a stable client-only key (for drag & drop); zod drops it on save. */
let seq = 0;
const key = () => `k${(seq++).toString(36)}`;
function withKeys<T>(v: T): T {
  if (Array.isArray(v)) return v.map((x) => (x && typeof x === "object" && !Array.isArray(x) ? { ...withKeys(x), __k: key() } : withKeys(x))) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withKeys(x)])) as T;
  return v;
}
const kOf = (o: unknown) => (o as Obj).__k ?? "";
const stripKeys = (_k: string, v: unknown) => (_k === "__k" || _k === "__new" ? undefined : v);

function getAt(obj: unknown, path: Path): unknown {
  return path.reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string | number, unknown>)[k]), obj);
}
function setAt<T>(obj: T, path: Path, value: unknown): T {
  if (!path.length) return value as T;
  const [head, ...rest] = path;
  const src = obj as unknown as Record<string | number, unknown>;
  const copy = (Array.isArray(src) ? [...src] : { ...src }) as Record<string | number, unknown>;
  copy[head!] = setAt(src[head!], rest, value);
  return copy as T;
}
const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** Trim text and drop empty points before validating / saving. */
function clean(c: ServicesContent): ServicesContent {
  const pts = (a: Point[]) => a.map((p) => ({ ...p, text: p.text.trim() })).filter((p) => p.text);
  return {
    sections: c.sections,
    services: c.services.map((s) => ({ ...s, deliverables: pts(s.deliverables) })),
    industries: c.industries.map((i) => ({ ...i, challenges: pts(i.challenges), standards: pts(i.standards), solutions: i.solutions.filter((x) => x.text.trim()) })),
    engagements: c.engagements.map((e) => ({ ...e, points: pts(e.points) })),
    faqs: c.faqs,
  };
}

/** Field-level problems, keyed "services.0.title". */
function validate(c: ServicesContent): Record<string, string> {
  const out: Record<string, string> = {};
  const r = servicesContentSchema.safeParse(clean(c));
  if (!r.success) for (const i of r.error.issues) out[i.path.join(".")] ??= i.message;
  const dupe = (list: { id: string }[], sec: Section) => {
    const seen = new Set<string>();
    list.forEach((x, i) => {
      if (seen.has(x.id)) out[`${sec}.${i}.id`] ??= "Another item already uses this link name";
      seen.add(x.id);
    });
  };
  dupe(c.services, "services");
  dupe(c.industries, "industries");
  return out;
}

const blank: Record<Section, (n: number) => Obj> = {
  services: (n) => ({
    __new: true,
    enabled: true,
    id: `new-service-${n}`,
    number: String(n).padStart(2, "0"),
    icon: "Sparkles",
    title: "",
    short: "",
    tagline: "",
    summary: "",
    capabilities: [{ enabled: true, icon: "Sparkles", title: "", text: "" }],
    value: { headline: "", outcomes: [{ enabled: true, label: "", text: "" }] },
    deliverables: [{ text: "", enabled: true }],
  }),
  industries: (n) => ({
    __new: true,
    enabled: true,
    id: `new-industry-${n}`,
    icon: "Building2",
    name: "",
    kicker: "",
    intro: "",
    challenges: [{ text: "", enabled: true }],
    solutions: [],
    standards: [],
    metric: { value: "", label: "" },
    accent: "#0d9488",
  }),
  engagements: () => ({ enabled: true, icon: "Blocks", name: "", duration: "", text: "", points: [{ text: "", enabled: true }] }),
  faqs: () => ({ enabled: true, q: "", a: "" }),
};

function titleOf(s: Section, it: Obj) {
  return String((s === "services" ? it.title : s === "faqs" ? it.q : it.name) ?? "");
}
function subtitleOf(s: Section, it: Obj) {
  return String((s === "services" ? it.tagline : s === "industries" ? it.kicker : s === "engagements" ? it.duration : it.a) ?? "");
}

/* ================================================================== */
/* Editor                                                               */
/* ================================================================== */

type Notice = { tone: "ok" | "error"; text: string; undo?: () => void } | null;

export function ServicesEditor({ initial, isCustom }: { initial: ServicesContent; isCustom: boolean }) {
  const [c, setC] = useState<ServicesContent>(() => withKeys(initial));
  const [saved, setSaved] = useState(() => JSON.stringify(clean(initial), stripKeys));
  const [sel, setSel] = useState<Sel>({ section: "services", index: null });
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<Notice>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [menu, setMenu] = useState(false);
  const editorTop = useRef<HTMLDivElement>(null);
  const noticeTimer = useRef(0);

  const cleaned = useMemo(() => JSON.stringify(clean(c), stripKeys), [c]);
  const dirty = cleaned !== saved;
  const errors = useMemo(() => validate(c), [c]);
  const errorCount = Object.keys(errors).length;
  const hasErr = (prefix: string) => Object.keys(errors).some((k) => k === prefix || k.startsWith(`${prefix}.`));

  const update = useCallback((path: Path, value: unknown) => setC((d) => setAt(d, path, value)), []);
  const flash = useCallback((n: Notice, ms = 4000) => {
    window.clearTimeout(noticeTimer.current);
    setNotice(n);
    if (n) noticeTimer.current = window.setTimeout(() => setNotice(null), ms);
  }, []);

  const select = useCallback((s: Sel) => {
    setSel(s);
    window.setTimeout(() => {
      const el = editorTop.current;
      const top = el?.getBoundingClientRect().top ?? 0;
      // Bring the editor into view when it is off-screen (on phones it sits below the outline).
      if (el && (top < 0 || top > window.innerHeight * 0.6)) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 30);
  }, []);

  const save = useCallback(() => {
    if (errorCount) {
      setShowErrors(true);
      const [section, index] = Object.keys(errors)[0]!.split(".");
      if (SECTIONS.some((x) => x.id === section)) select({ section: section as Section, index: Number.isFinite(Number(index)) ? Number(index) : null });
      flash({ tone: "error", text: `${errorCount === 1 ? "1 field needs" : `${errorCount} fields need`} attention before saving. They're highlighted in red.` }, 6000);
      return;
    }
    start(async () => {
      const r = await saveServicesContentAction(cleaned);
      if (r.ok) {
        setSaved(cleaned);
        setShowErrors(false);
        flash({ tone: "ok", text: "Saved. The services page is updated." });
      } else flash({ tone: "error", text: [r.error, ...(r.issues ?? [])].filter(Boolean).join(" ") }, 8000);
    });
  }, [cleaned, errorCount, errors, flash, select]);

  const discard = () => {
    setC(withKeys(JSON.parse(saved) as ServicesContent));
    setShowErrors(false);
    flash({ tone: "ok", text: "Changes discarded." });
  };

  // Ctrl/Cmd+S saves; warn before leaving with unsaved changes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, save]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* ---------- list actions ---------- */
  const list = (s: Section) => c[s] as unknown as Obj[];
  const add = (s: Section) => {
    const items = list(s);
    update([s], [...items, withKeys([blank[s](items.length + 1)])[0]!]);
    select({ section: s, index: items.length });
  };
  const duplicate = (s: Section, i: number) => {
    const items = list(s);
    const copy = withKeys([JSON.parse(JSON.stringify(items[i], stripKeys)) as Obj])[0]!;
    if (typeof copy.id === "string") {
      copy.id = `${copy.id}-copy`.slice(0, 60);
      copy.__new = true; // its link name follows the new name until edited
    }
    for (const f of ["title", "name", "q"]) if (typeof copy[f] === "string") copy[f] = `${copy[f] as string} (copy)`;
    const next = [...items];
    next.splice(i + 1, 0, copy);
    update([s], next);
    select({ section: s, index: i + 1 });
    flash({ tone: "ok", text: "Duplicated. Remember to give the copy its own name." });
  };
  const remove = (s: Section, i: number) => {
    const before = c;
    const items = list(s);
    if (s === "services" && items.length <= 1) return flash({ tone: "error", text: "Keep at least one service. You can switch it off instead." });
    update([s], items.filter((_, k) => k !== i));
    setSel({ section: s, index: null });
    flash({ tone: "ok", text: `“${titleOf(s, items[i]!) || "Item"}” deleted.`, undo: () => setC(before) }, 8000);
  };

  const current = sel.index === null ? null : list(sel.section)[sel.index];

  return (
    <div className="pb-28">
      {/* Header actions */}
      <div className="-mt-4 mb-6 flex flex-wrap items-center gap-2">
        <span className={cn("inline-flex items-center gap-1.5 text-sm", dirty ? "font-medium text-amber-600 dark:text-amber-300" : "text-gray-500")}>
          {dirty ? (
            <>
              <span className="size-2 rounded-full bg-current" aria-hidden /> Unsaved changes
            </>
          ) : (
            <>
              <CheckCircle2 className="size-4 text-success" aria-hidden /> All changes saved
            </>
          )}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <a href="/services" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-gray-200 bg-surface px-3.5 text-sm font-medium text-gray-700 hover:border-gray-300">
            <Eye className="size-4" aria-hidden /> View live page <ExternalLink className="size-3.5 text-gray-400" aria-hidden />
          </a>
          <div className="relative">
            <button type="button" onClick={() => setMenu((m) => !m)} className="inline-flex size-10 items-center justify-center rounded-xl border border-gray-200 bg-surface text-gray-600 hover:border-gray-300" aria-label="More options" aria-expanded={menu}>
              <MoreHorizontal className="size-4" />
            </button>
            {menu && (
              <RestoreMenu
                disabled={!isCustom && !dirty}
                onClose={() => setMenu(false)}
                onRestore={() =>
                  start(async () => {
                    setMenu(false);
                    const r = await resetServicesContentAction();
                    if (r.ok) window.location.reload();
                    else flash({ tone: "error", text: r.error ?? "Could not restore." });
                  })
                }
              />
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
        {/* ------------------------------ Sections ------------------------------ */}
        <aside className="rounded-2xl border border-gray-200/80 bg-surface p-2 shadow-soft lg:sticky lg:top-20">
          <p className="px-3 pb-2 pt-2 font-display text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-gray-400">Sections on /services</p>
          <nav aria-label="Sections" className="space-y-1">
            {SECTIONS.map(({ id: s, label }) => {
              const items = list(s);
              const shownCount = items.filter((it) => it.enabled !== false).length;
              const on = c.sections[s];
              const active = sel.section === s;
              return (
                <div
                  key={s}
                  className={cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-3 transition-colors",
                    active ? "bg-primary/10 ring-1 ring-primary/30" : "hover:bg-gray-100/80",
                  )}
                >
                  <button type="button" onClick={() => select({ section: s, index: null })} className="min-w-0 flex-1 text-left" aria-current={active ? "page" : undefined}>
                    <span className={cn("flex items-center gap-2 text-sm font-semibold", on ? "text-gray-900" : "text-gray-400")}>
                      {label}
                      {hasErr(s) && <AlertCircle className="size-3.5 text-danger" aria-label="Has problems" />}
                    </span>
                    <span className="block text-xs text-gray-500">{on ? `${shownCount} of ${items.length} shown` : "Hidden from the page"}</span>
                  </button>
                  <Switch on={on} label={on ? `Hide the ${label} section` : `Show the ${label} section`} onChange={(v) => update(["sections", s], v)} />
                </div>
              );
            })}
          </nav>
          <p className="mt-2 border-t border-gray-100 px-3 pb-1 pt-3 text-[0.6875rem] leading-relaxed text-gray-400">
            A switched-off section is hidden from the website, but nothing in it is deleted.
          </p>
        </aside>

        {/* ------------------------------ Editor ------------------------------ */}
        <div ref={editorTop} className="min-w-0 scroll-mt-24">
          {/* Keyed fade-in (no exit animation, so quick switching can never leave this blank). */}
          <motion.div key={`${sel.section}-${sel.index === null ? "overview" : kOf(current)}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
              {sel.index === null || !current ? (
                <SectionOverview
                  section={sel.section}
                  items={list(sel.section)}
                  shown={c.sections[sel.section]}
                  onShow={(v) => update(["sections", sel.section], v)}
                  onOpen={(i) => select({ section: sel.section, index: i })}
                  onToggle={(i, v) => update([sel.section, i, "enabled"], v)}
                  onReorder={(next) => update([sel.section], next)}
                  onDelete={(i) => remove(sel.section, i)}
                  onAdd={() => add(sel.section)}
                  errorAt={(i) => hasErr(`${sel.section}.${i}`)}
                />
              ) : (
                <ItemEditor
                  section={sel.section}
                  index={sel.index}
                  item={current}
                  content={c}
                  update={update}
                  errors={showErrors ? errors : {}}
                  sectionShown={c.sections[sel.section]}
                  onDuplicate={() => duplicate(sel.section, sel.index!)}
                  onDelete={() => remove(sel.section, sel.index!)}
                  onBack={() => setSel({ section: sel.section, index: null })}
                />
              )}
          </motion.div>
        </div>
      </div>

      {/* ------------------------------ Save bar ------------------------------ */}
      <AnimatePresence>
        {(dirty || notice) && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:left-64"
          >
            <div className="flex w-full max-w-3xl flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-surface/95 px-4 py-3 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.45)] backdrop-blur-xl">
              {notice ? (
                <p role="status" className={cn("flex min-w-0 flex-1 items-center gap-2 text-sm font-medium", notice.tone === "ok" ? "text-success" : "text-danger")}>
                  {notice.tone === "ok" ? <CheckCircle2 className="size-4 shrink-0" aria-hidden /> : <AlertCircle className="size-4 shrink-0" aria-hidden />}
                  <span className="min-w-0">{notice.text}</span>
                  {notice.undo && (
                    <button
                      type="button"
                      onClick={() => {
                        notice.undo!();
                        setNotice(null);
                      }}
                      className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-gray-900 px-2.5 py-1 text-xs font-semibold text-surface"
                    >
                      <Undo2 className="size-3.5" aria-hidden /> Undo
                    </button>
                  )}
                </p>
              ) : (
                <p className="flex min-w-0 flex-1 items-center gap-2 text-sm text-gray-700">
                  <span className="size-2 shrink-0 rounded-full bg-amber-500" aria-hidden />
                  <span>
                    Unsaved changes
                    {errorCount > 0 && <span className="text-danger"> · {errorCount === 1 ? "1 field needs" : `${errorCount} fields need`} attention</span>}
                  </span>
                </p>
              )}
              {dirty && (
                <div className="flex items-center gap-2">
                  <button type="button" onClick={discard} disabled={pending} className="h-10 rounded-xl px-3 text-sm font-medium text-gray-600 hover:bg-gray-100">
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={save}
                    disabled={pending}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-primary px-4 text-sm font-semibold text-white shadow-[0_8px_24px_-12px_rgb(var(--color-primary)/0.7)] disabled:opacity-70"
                  >
                    {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
                    {pending ? "Saving…" : "Save changes"}
                    <kbd className="hidden rounded bg-white/20 px-1.5 font-mono text-[0.625rem] sm:inline">Ctrl S</kbd>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RestoreMenu({ onRestore, onClose, disabled }: { onRestore: () => void; onClose: () => void; disabled: boolean }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <button type="button" className="fixed inset-0 z-30 cursor-default" aria-label="Close menu" onClick={onClose} />
      <div className="absolute right-0 top-12 z-40 w-72 rounded-2xl border border-gray-200 bg-surface p-2 shadow-float">
        {confirm ? (
          <div className="p-2">
            <p className="text-sm font-semibold text-gray-900">Restore the original content?</p>
            <p className="mt-1 text-xs text-gray-500">This replaces every service, industry, engagement model and FAQ with the built-in versions.</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={onRestore} className="rounded-lg bg-danger px-3 py-1.5 text-xs font-semibold text-white">
                Restore
              </button>
              <button type="button" onClick={() => setConfirm(false)} className="rounded-lg px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button type="button" disabled={disabled} onClick={() => setConfirm(true)} className="flex w-full items-start gap-3 rounded-xl p-2.5 text-left hover:bg-gray-100 disabled:opacity-40">
            <RotateCcw className="mt-0.5 size-4 text-gray-500" aria-hidden />
            <span>
              <span className="block text-sm font-medium text-gray-900">Restore original content</span>
              <span className="block text-xs text-gray-500">{disabled ? "You're already using it." : "Undo every change made here."}</span>
            </span>
          </button>
        )}
      </div>
    </>
  );
}

/* ================================================================== */
/* Section content list                                                 */
/* ================================================================== */

function SectionOverview({
  section,
  items,
  shown,
  onShow,
  onOpen,
  onToggle,
  onReorder,
  onDelete,
  onAdd,
  errorAt,
}: {
  section: Section;
  items: Obj[];
  shown: boolean;
  onShow: (v: boolean) => void;
  onOpen: (i: number) => void;
  onToggle: (i: number, v: boolean) => void;
  onReorder: (next: Obj[]) => void;
  onDelete: (i: number) => void;
  onAdd: () => void;
  errorAt: (i: number) => boolean;
}) {
  const info = sectionInfo(section);
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const matches = (it: Obj) => !term || JSON.stringify(it, stripKeys).toLowerCase().includes(term);
  const visible = items.filter(matches);
  const shownCount = items.filter((it) => it.enabled !== false).length;

  return (
    <div className="space-y-4">
      {/* Section header */}
      <div className={cn("rounded-2xl border p-5 transition-colors sm:p-6", shown ? "border-gray-200/80 bg-surface shadow-soft" : "border-dashed border-amber-400/70 bg-amber-500/[0.04]")}>
        <div className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl font-semibold text-gray-900">{info.label}</h2>
            <p className="mt-1 text-sm text-gray-500">{info.hint}</p>
          </div>
          <label className="flex w-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-surface px-4 py-2.5 sm:w-auto sm:justify-start">
            <span className="text-sm font-medium text-gray-700">{shown ? "Section shown" : "Section hidden"}</span>
            <Switch on={shown} label={shown ? `Hide the ${info.label} section` : `Show the ${info.label} section`} onChange={onShow} />
          </label>
        </div>
        {!shown && <p className="mt-4 text-sm text-amber-700 dark:text-amber-300">Visitors won&apos;t see this section on /services. Everything below is kept, so you can switch it back on any time.</p>}
      </div>

      {/* Content list */}
      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-surface shadow-soft">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-100 px-4 py-3">
          <p className="text-sm text-gray-500">
            <span className="font-semibold text-gray-900">{items.length}</span> {items.length === 1 ? info.one : `${info.label.toLowerCase()}`} · {shownCount} shown
          </p>
          <label className="ml-auto flex min-w-[12rem] items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 focus-within:border-transparent focus-within:ring-2 focus-within:ring-primary">
            <Search className="size-4 text-gray-400" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search ${info.label.toLowerCase()}…`}
              aria-label={`Search ${info.label}`}
              className="h-9 min-w-0 flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="text-gray-400 hover:text-gray-700">
                <X className="size-4" />
              </button>
            )}
          </label>
          <button type="button" onClick={onAdd} disabled={items.length >= info.max} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-primary px-3.5 text-sm font-semibold text-white disabled:opacity-50">
            <Plus className="size-4" aria-hidden /> Add {info.one}
          </button>
        </div>

        {items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-semibold text-gray-900">No {info.label.toLowerCase()} yet</p>
            <p className="mt-1 text-sm text-gray-500">Add your first {info.one} to show it on the page.</p>
          </div>
        ) : visible.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-gray-500">Nothing matches “{q}”.</p>
        ) : term ? (
          <ul className="divide-y divide-gray-100">
            {visible.map((it) => {
              const i = items.indexOf(it);
              return <ContentRow key={kOf(it)} section={section} item={it} index={i} error={errorAt(i)} onOpen={() => onOpen(i)} onToggle={(v) => onToggle(i, v)} onDelete={() => onDelete(i)} />;
            })}
          </ul>
        ) : (
          <Reorder.Group axis="y" values={items} onReorder={onReorder} className="divide-y divide-gray-100">
            {items.map((it, i) => (
              <ContentRow key={kOf(it)} draggable section={section} item={it} index={i} error={errorAt(i)} onOpen={() => onOpen(i)} onToggle={(v) => onToggle(i, v)} onDelete={() => onDelete(i)} />
            ))}
          </Reorder.Group>
        )}
        {items.length > 1 && !term && (
          <p className="border-t border-gray-100 px-4 py-2.5 text-xs text-gray-400">
            Drag <GripVertical className="inline size-3 -translate-y-px" aria-hidden /> to change the order on the page.
          </p>
        )}
      </div>
    </div>
  );
}

/** One row: drag handle, icon, title, status, switch, Edit and Delete. */
function ContentRow({
  section,
  item,
  index,
  error,
  draggable,
  onOpen,
  onToggle,
  onDelete,
}: {
  section: Section;
  item: Obj;
  index: number;
  error: boolean;
  draggable?: boolean;
  onOpen: () => void;
  onToggle: (v: boolean) => void;
  onDelete: () => void;
}) {
  const controls = useDragControls();
  const [confirm, setConfirm] = useState(false);
  const Icon = section === "faqs" ? null : iconByName(String(item.icon ?? ""));
  const on = item.enabled !== false;
  const body = (
    <div className={cn("group flex items-center gap-3 px-3 py-3 sm:px-4", !on && "bg-gray-50/70")}>
      {draggable ? (
        <span onPointerDown={(e) => controls.start(e)} className="cursor-grab touch-none rounded p-1 text-gray-300 hover:text-gray-500 active:cursor-grabbing" title="Drag to reorder">
          <GripVertical className="size-4" aria-hidden />
        </span>
      ) : (
        <span className="w-6" />
      )}
      {Icon ? (
        <span className={cn("hidden size-10 shrink-0 items-center justify-center rounded-xl sm:flex", on ? "bg-primary/10 text-primary-strong" : "bg-gray-100 text-gray-400")}>
          <Icon className="size-5" aria-hidden />
        </span>
      ) : (
        <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 font-mono text-xs text-gray-500 sm:flex">{index + 1}</span>
      )}
      <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-2">
          <span className={cn("truncate font-semibold", on ? "text-gray-900" : "text-gray-400 line-through decoration-gray-300")}>{titleOf(section, item) || "Untitled"}</span>
          {!on && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[0.6875rem] font-semibold text-gray-500">
              <EyeOff className="size-3" aria-hidden /> Hidden
            </span>
          )}
          {error && (
            <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-danger">
              <AlertCircle className="size-3" aria-hidden /> Needs attention
            </span>
          )}
        </span>
        <span className="mt-0.5 block truncate text-sm text-gray-500">{subtitleOf(section, item)}</span>
      </button>
      <Switch on={on} label={on ? "Hide on the website" : "Show on the website"} onChange={onToggle} />
      {confirm ? (
        <span className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setConfirm(false);
              onDelete();
            }}
            className="h-9 rounded-lg bg-danger px-3 text-xs font-semibold text-white"
          >
            Delete
          </button>
          <button type="button" onClick={() => setConfirm(false)} className="h-9 rounded-lg px-2 text-xs text-gray-500 hover:bg-gray-100">
            Cancel
          </button>
        </span>
      ) : (
        <span className="flex items-center gap-1">
          <button type="button" onClick={onOpen} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-sm font-medium text-gray-700 transition-colors hover:border-primary/40 hover:text-primary-strong">
            <PenLine className="size-4" aria-hidden /> <span className="hidden sm:inline">Edit</span>
          </button>
          <button type="button" onClick={() => setConfirm(true)} className="inline-flex size-9 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-danger/10 hover:text-danger" aria-label="Delete" title="Delete">
            <Trash2 className="size-4" aria-hidden />
          </button>
        </span>
      )}
    </div>
  );
  return draggable ? (
    <Reorder.Item value={item} dragListener={false} dragControls={controls} whileDrag={{ scale: 1.01, boxShadow: "0 16px 40px -16px rgba(15,23,42,0.35)", zIndex: 10 }} className="relative bg-surface">
      {body}
    </Reorder.Item>
  ) : (
    <li>{body}</li>
  )
}

/* ================================================================== */
/* Item editor                                                          */
/* ================================================================== */

type EditorProps = {
  section: Section;
  index: number;
  item: Obj;
  content: ServicesContent;
  update: (p: Path, v: unknown) => void;
  errors: Record<string, string>;
  sectionShown: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
  onBack: () => void;
};

function ItemEditor(props: EditorProps) {
  const { section, index, item, update, sectionShown, onDuplicate, onDelete, onBack } = props;
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const base: Path = [section, index];
  const on = item.enabled !== false;
  const info = sectionInfo(section);
  const anchor = section === "services" || section === "industries" ? `/services#${String(item.id ?? "")}` : "/services";

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-gray-200/80 bg-surface p-5 shadow-soft">
        <button type="button" onClick={onBack} className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900">
          <ChevronRight className="size-3.5 rotate-180" aria-hidden /> Back to {info.label.toLowerCase()}
        </button>
        <div className="flex flex-wrap items-center gap-4">
          {section !== "faqs" && <IconPicker value={String(item.icon ?? "Sparkles")} onChange={(v) => update([...base, "icon"], v)} large />}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">Editing {info.one}</p>
            <h2 className="truncate font-display text-xl font-semibold text-gray-900">{titleOf(section, item) || `New ${info.one}`}</h2>
          </div>
          <label className={cn("flex basis-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 sm:basis-auto sm:justify-start", on ? "border-gray-200" : "border-dashed border-gray-300")}>
            <span className="text-sm font-medium text-gray-700">{on ? "Shown on website" : "Hidden"}</span>
            <Switch on={on} label={on ? "Hide on the website" : "Show on the website"} onChange={(v) => update([...base, "enabled"], v)} />
          </label>
        </div>
        {(!on || !sectionShown) && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-gray-100 px-3 py-2 text-xs text-gray-600">
            <EyeOff className="size-3.5 shrink-0" aria-hidden />
            {!sectionShown ? `The whole ${info.label} section is hidden, so visitors won't see this either.` : `This ${info.one} is hidden from the website. It's kept here so you can switch it back on.`}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
          <div className="flex rounded-xl bg-gray-100 p-1 text-sm font-medium">
            {(
              [
                ["edit", "Edit", PenLine],
                ["preview", "Preview", Eye],
              ] as const
            ).map(([m, label, Icon]) => (
              <button key={m} type="button" onClick={() => setMode(m)} className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors", mode === m ? "bg-surface text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-900")}>
                <Icon className="size-4" aria-hidden /> {label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1">
            <a href={anchor} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100" title="Open on the website">
              <ExternalLink className="size-4" aria-hidden /> <span className="hidden sm:inline">On site</span>
            </a>
            <button type="button" onClick={onDuplicate} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-gray-600 hover:bg-gray-100">
              <Copy className="size-4" aria-hidden /> <span className="hidden sm:inline">Duplicate</span>
            </button>
            {confirmDelete ? (
              <span className="flex items-center gap-1">
                <button type="button" onClick={onDelete} className="h-9 rounded-lg bg-danger px-3 text-sm font-semibold text-white">
                  Delete
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="h-9 rounded-lg px-2 text-sm text-gray-500 hover:bg-gray-100">
                  Cancel
                </button>
              </span>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-gray-600 hover:bg-danger/10 hover:text-danger">
                <Trash2 className="size-4" aria-hidden /> <span className="hidden sm:inline">Delete</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {mode === "preview" ? <Preview {...props} /> : <Fields {...props} />}
    </div>
  );
}

const countOn = (a: { enabled?: boolean }[]) => ({ on: a.filter((x) => x.enabled !== false).length, total: a.length });

function Fields({ section, index, item, update, errors, content }: EditorProps) {
  const base: Path = [section, index];
  const f = (k: string) => [...base, k];
  const err = (p: Path) => errors[p.join(".")];
  const text = (k: string, label: string, max: number, opts: { hint?: string; rows?: number; placeholder?: string; onChange?: (v: string) => void } = {}) => (
    <TextField
      label={label}
      hint={opts.hint}
      max={max}
      rows={opts.rows}
      placeholder={opts.placeholder}
      value={String(getAt(item, [k]) ?? "")}
      error={err(f(k))}
      onChange={(v) => (opts.onChange ? opts.onChange(v) : update(f(k), v))}
    />
  );
  // For new items, the link name follows the name as you type, until it's edited by hand.
  const autoId = (titleKey: string) => (v: string) => {
    update(f(titleKey), v);
    if (item.__new && slugify(v)) update(f("id"), slugify(v));
  };
  const idField = (hint: string) =>
    text("id", "Link name", 60, {
      hint,
      onChange: (v) => {
        update(f("id"), v);
        update(f("__new"), false);
      },
    });

  if (section === "services") {
    const svc = item as unknown as ServicesContent["services"][number];
    return (
      <>
        <Panel step={1} title="Basics" hint="The service name and the short pitch visitors see first.">
          <div className="grid gap-4 sm:grid-cols-2">
            {text("title", "Service name", 120, { placeholder: "e.g. Custom Web & Mobile Apps", onChange: autoId("title") })}
            {text("short", "Short name", 60, { hint: "Used in tabs and menus", placeholder: "e.g. Web & Mobile" })}
          </div>
          {text("tagline", "Tagline", 160, { placeholder: "One line that sells it" })}
          {text("summary", "Summary", 600, { rows: 3, placeholder: "What this service does and who it's for" })}
        </Panel>
        <Panel step={2} title="Capabilities" hint="What's included. Each shows as a small card with an icon." count={countOn(svc.capabilities)}>
          <CardList
            items={svc.capabilities as unknown as Obj[]}
            max={10}
            onChange={(v) => update(f("capabilities"), v)}
            newItem={() => ({ enabled: true, icon: "Sparkles", title: "", text: "" })}
            addLabel="Add capability"
            errorAt={(i) => err([...f("capabilities"), i, "title"]) ?? err([...f("capabilities"), i, "text"])}
            render={(it, set) => (
              <div className="flex gap-3">
                <IconPicker value={String(it.icon)} onChange={(v) => set({ ...it, icon: v })} />
                <div className="grid min-w-0 flex-1 gap-2">
                  <input className={inputCls} value={String(it.title)} placeholder="Capability title" aria-label="Capability title" onChange={(e) => set({ ...it, title: e.target.value })} />
                  <textarea className={cn(inputCls, "resize-y")} rows={2} value={String(it.text)} placeholder="What it means for the client" aria-label="Description" onChange={(e) => set({ ...it, text: e.target.value })} />
                </div>
              </div>
            )}
          />
        </Panel>
        <Panel step={3} title="Business value" hint="Why it's worth it: one sentence, then a few short outcomes." count={countOn(svc.value.outcomes)}>
          <TextField label="Value headline" max={300} rows={2} value={svc.value.headline} error={err([...f("value"), "headline"])} placeholder="e.g. Ship a product your customers love, faster." onChange={(v) => update([...f("value"), "headline"], v)} />
          <CardList
            items={svc.value.outcomes as unknown as Obj[]}
            max={6}
            onChange={(v) => update([...f("value"), "outcomes"], v)}
            newItem={() => ({ enabled: true, label: "", text: "" })}
            addLabel="Add outcome"
            errorAt={(i) => err([...f("value"), "outcomes", i, "label"]) ?? err([...f("value"), "outcomes", i, "text"])}
            render={(it, set) => (
              <div className="grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <input className={inputCls} value={String(it.label)} placeholder="e.g. Speed" aria-label="Outcome" onChange={(e) => set({ ...it, label: e.target.value })} />
                <input className={inputCls} value={String(it.text)} placeholder="e.g. Launch in weeks, not months." aria-label="Explanation" onChange={(e) => set({ ...it, text: e.target.value })} />
              </div>
            )}
          />
        </Panel>
        <Panel step={4} title="Deliverables" hint="What the client gets at the end. Short phrases work best." count={countOn(svc.deliverables)}>
          <PointList value={svc.deliverables} max={12} placeholder="e.g. Clickable prototype" onChange={(v) => update(f("deliverables"), v)} />
        </Panel>
        <Advanced>
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            {idField(`Used in links: /services#${String(item.id ?? "")}. Lowercase letters, numbers and dashes.`)}
            {text("number", "Number", 4, { hint: "Shown as 01, 02…" })}
          </div>
        </Advanced>
      </>
    );
  }

  if (section === "industries") {
    const ind = item as unknown as ServicesContent["industries"][number];
    const serviceOptions = content.services.map((s) => ({ id: s.id, label: s.short || s.title, on: s.enabled !== false }));
    return (
      <>
        <Panel step={1} title="Basics" hint="The industry name and how you help it.">
          <div className="grid gap-4 sm:grid-cols-2">
            {text("name", "Industry name", 80, { placeholder: "e.g. Healthcare & Medical", onChange: autoId("name") })}
            {text("kicker", "Who it covers", 120, { placeholder: "e.g. Clinics, hospitals, healthtech" })}
          </div>
          {text("intro", "Introduction", 600, { rows: 3, placeholder: "How software helps this industry" })}
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_10rem]">
            <TextField label="Highlight number" max={30} value={ind.metric.value} error={err([...f("metric"), "value"])} placeholder="e.g. 24/7" onChange={(v) => update([...f("metric"), "value"], v)} />
            <TextField label="What it means" max={60} value={ind.metric.label} error={err([...f("metric"), "label"])} placeholder="e.g. patient self-service" onChange={(v) => update([...f("metric"), "label"], v)} />
            <label className="block space-y-1.5">
              <span className="block text-sm font-semibold text-gray-800">Accent colour</span>
              <span className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1.5">
                <input type="color" value={ind.accent} onChange={(e) => update(f("accent"), e.target.value)} className="h-8 w-10 cursor-pointer rounded-lg border-0 bg-transparent" aria-label="Accent colour" />
                <span className="font-mono text-xs text-gray-500">{ind.accent}</span>
              </span>
            </label>
          </div>
        </Panel>
        <Panel step={2} title="Challenges" hint="Problems this industry typically faces." count={countOn(ind.challenges)}>
          <PointList value={ind.challenges} max={8} placeholder="e.g. Long waiting lists" onChange={(v) => update(f("challenges"), v)} />
        </Panel>
        <Panel step={3} title="Solutions" hint="What you build for them, each linked to one of your services." count={countOn(ind.solutions)}>
          <CardList
            items={ind.solutions as unknown as Obj[]}
            max={10}
            onChange={(v) => update(f("solutions"), v)}
            newItem={() => ({ enabled: true, service: serviceOptions[0]?.id ?? "", text: "" })}
            addLabel="Add solution"
            errorAt={(i) => err([...f("solutions"), i, "text"])}
            render={(it, set) => (
              <div className="grid gap-2 sm:grid-cols-[13rem_minmax(0,1fr)]">
                <select className={inputCls} value={String(it.service)} onChange={(e) => set({ ...it, service: e.target.value })} aria-label="Service">
                  {serviceOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                      {o.on ? "" : " (hidden)"}
                    </option>
                  ))}
                </select>
                <input className={inputCls} value={String(it.text)} placeholder="e.g. Online booking and reminders" aria-label="Solution" onChange={(e) => set({ ...it, text: e.target.value })} />
              </div>
            )}
          />
          <p className="text-xs text-gray-400">Solutions linked to a hidden service are hidden automatically.</p>
        </Panel>
        <Panel step={4} title="Standards & compliance" hint="Regulations you work with, e.g. HIPAA, GDPR." count={countOn(ind.standards)}>
          <PointList value={ind.standards} max={10} placeholder="e.g. GDPR" onChange={(v) => update(f("standards"), v)} />
        </Panel>
        <Advanced>{idField(`Used in links: /services#${String(item.id ?? "")}. Lowercase letters, numbers and dashes.`)}</Advanced>
      </>
    );
  }

  if (section === "engagements") {
    const e = item as unknown as ServicesContent["engagements"][number];
    return (
      <>
        <Panel step={1} title="Basics" hint="How this way of working is described.">
          <div className="grid gap-4 sm:grid-cols-2">
            {text("name", "Name", 80, { placeholder: "e.g. Discovery sprint" })}
            {text("duration", "Duration", 40, { placeholder: "e.g. 2–3 weeks" })}
          </div>
          {text("text", "Description", 400, { rows: 3 })}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
            <span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                <Star className={cn("size-4", e.featured ? "fill-amber-400 text-amber-400" : "text-gray-400")} aria-hidden /> Recommended
              </span>
              <span className="text-xs text-gray-500">Highlights this model as the best place to start.</span>
            </span>
            <Switch on={Boolean(e.featured)} label="Recommended" onChange={(v) => update(f("featured"), v)} />
          </div>
        </Panel>
        <Panel step={2} title="What's included" hint="Short bullet points." count={countOn(e.points)}>
          <PointList value={e.points} max={6} placeholder="e.g. Fixed price" onChange={(v) => update(f("points"), v)} />
        </Panel>
      </>
    );
  }

  return (
    <Panel step={1} title="Question & answer" hint="Write it the way a visitor would ask it.">
      {text("q", "Question", 240, { placeholder: "e.g. How long does a typical project take?" })}
      {text("a", "Answer", 1500, { rows: 6 })}
    </Panel>
  );
}

/* ---------- preview ---------- */

function Preview({ section, item, content }: EditorProps) {
  const on = <T extends { enabled?: boolean }>(a: T[]) => a.filter((x) => x.enabled !== false);
  const card = "rounded-[1.75rem] border border-gray-200/80 bg-surface p-7 shadow-soft sm:p-9";
  if (section === "services") {
    const s = item as unknown as ServicesContent["services"][number];
    const Icon = iconByName(s.icon);
    return (
      <div className={card}>
        <p className="font-mono text-xs text-primary-strong">{s.number}</p>
        <div className="mt-3 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-gradient-primary text-white">
            <Icon className="size-5" aria-hidden />
          </span>
          <h3 className="font-display text-2xl font-semibold text-gray-900">{s.title || "Service name"}</h3>
        </div>
        <p className="mt-3 font-display text-lg text-gray-700">{s.tagline}</p>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">{s.summary}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {on(s.capabilities).map((cap) => {
            const CapIcon = iconByName(cap.icon);
            return (
              <div key={kOf(cap)} className="rounded-2xl bg-gray-50 p-4">
                <CapIcon className="size-5 text-primary-strong" aria-hidden />
                <p className="mt-2 text-sm font-semibold text-gray-900">{cap.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-gray-500">{cap.text}</p>
              </div>
            );
          })}
        </div>
        {s.value.headline && <p className="mt-6 font-display text-lg font-semibold text-gray-900">{s.value.headline}</p>}
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {on(s.value.outcomes).map((o) => (
            <div key={kOf(o)}>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary-strong">{o.label}</p>
              <p className="mt-1 text-sm text-gray-600">{o.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {on(s.deliverables).map((d) => (
            <span key={kOf(d)} className="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-700">
              {d.text}
            </span>
          ))}
        </div>
        <PreviewNote />
      </div>
    );
  }
  if (section === "industries") {
    const ind = item as unknown as ServicesContent["industries"][number];
    const Icon = iconByName(ind.icon);
    const svcName = (id: string) => content.services.find((s) => s.id === id)?.short ?? id;
    const live = new Set(content.services.filter((s) => s.enabled !== false).map((s) => s.id));
    return (
      <div className={card}>
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl text-white" style={{ background: ind.accent }}>
            <Icon className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="font-display text-2xl font-semibold text-gray-900">{ind.name || "Industry"}</h3>
            <p className="text-sm text-gray-500">{ind.kicker}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="font-display text-2xl font-semibold" style={{ color: ind.accent }}>
              {ind.metric.value}
            </p>
            <p className="text-xs text-gray-500">{ind.metric.label}</p>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-gray-600">{ind.intro}</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Challenges</p>
            <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
              {on(ind.challenges).map((x) => (
                <li key={kOf(x)}>• {x.text}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">What we build</p>
            <ul className="mt-2 space-y-1.5 text-sm text-gray-700">
              {on(ind.solutions)
                .filter((x) => !x.service || live.has(x.service))
                .map((x) => (
                  <li key={kOf(x)}>
                    {x.text} <span className="text-xs text-primary-strong">· {svcName(x.service)}</span>
                  </li>
                ))}
            </ul>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {on(ind.standards).map((x) => (
            <span key={kOf(x)} className="rounded-md bg-gray-100 px-2 py-1 font-mono text-[0.6875rem] text-gray-600">
              {x.text}
            </span>
          ))}
        </div>
        <PreviewNote />
      </div>
    );
  }
  if (section === "engagements") {
    const e = item as unknown as ServicesContent["engagements"][number];
    const Icon = iconByName(e.icon);
    return (
      <div className={card}>
        <div className="flex flex-wrap items-center gap-3">
          <Icon className="size-6 text-primary-strong" aria-hidden />
          <h3 className="font-display text-2xl font-semibold text-gray-900">{e.name || "Engagement model"}</h3>
          {e.featured && <span className="rounded-full bg-gradient-primary px-2.5 py-0.5 text-xs font-semibold text-white">Recommended</span>}
          <span className="ml-auto font-mono text-xs text-gray-500">{e.duration}</span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">{e.text}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-gray-700">
          {on(e.points).map((p) => (
            <li key={kOf(p)} className="flex items-center gap-2">
              <CheckCircle2 className="size-4 text-primary-strong" aria-hidden /> {p.text}
            </li>
          ))}
        </ul>
        <PreviewNote />
      </div>
    );
  }
  const fq = item as unknown as ServicesContent["faqs"][number];
  return (
    <div className={card}>
      <div className="flex items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <p className="font-display text-lg font-semibold text-gray-900">{fq.q || "Question"}</p>
        <ChevronDown className="size-5 rotate-180 text-gray-400" aria-hidden />
      </div>
      <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-600">{fq.a}</p>
      <PreviewNote />
    </div>
  );
}

const PreviewNote = () => <p className="mt-6 border-t border-gray-100 pt-4 text-xs text-gray-400">A simplified preview. Hidden points are left out, just like on the website.</p>;

/* ================================================================== */
/* Building blocks                                                      */
/* ================================================================== */

const inputCls =
  "block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary";

function Panel({ step, title, hint, count, children }: { step: number; title: string; hint?: string; count?: { on: number; total: number }; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200/80 bg-surface shadow-soft">
      <header className="flex items-start gap-3 border-b border-gray-100 px-6 py-4">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gray-900 font-display text-xs font-semibold text-surface">{step}</span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display font-semibold text-gray-900">{title}</h3>
          {hint && <p className="text-sm text-gray-500">{hint}</p>}
        </div>
        {count && <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">{count.on === count.total ? `${count.total}` : `${count.on} of ${count.total} shown`}</span>}
      </header>
      <div className="space-y-4 p-6">{children}</div>
    </section>
  );
}

function Advanced({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-dashed border-gray-300">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full flex-wrap items-center gap-2 px-6 py-4 text-left text-sm font-semibold text-gray-600" aria-expanded={open}>
        <ChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} aria-hidden /> Advanced
        <span className="font-normal text-gray-400">· link name and number, filled in automatically</span>
      </button>
      {open && <div className="space-y-4 px-6 pb-6">{children}</div>}
    </section>
  );
}

function TextField({ label, hint, max, rows, value, error, placeholder, onChange }: { label: string; hint?: string; max: number; rows?: number; value: string; error?: string; placeholder?: string; onChange: (v: string) => void }) {
  const near = value.length > max * 0.85;
  return (
    <label className="block space-y-1.5" data-field-error={error ? "" : undefined}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-gray-800">{label}</span>
        <span className={cn("text-[0.6875rem] tabular-nums", value.length > max ? "font-semibold text-danger" : near ? "text-amber-600" : "text-gray-300")}>
          {value.length}/{max}
        </span>
      </span>
      {rows ? (
        <textarea className={cn(inputCls, "resize-y", error && "border-danger/60 ring-1 ring-danger/30")} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input className={cn(inputCls, error && "border-danger/60 ring-1 ring-danger/30")} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
      {error ? <span className="block text-xs font-medium text-danger">{error}</span> : hint ? <span className="block text-xs text-gray-500">{hint}</span> : null}
    </label>
  );
}

/** Draggable cards with a switch each (capabilities, outcomes, solutions). */
function CardList({
  items,
  max,
  onChange,
  newItem,
  addLabel,
  render,
  errorAt,
}: {
  items: Obj[];
  max: number;
  onChange: (v: Obj[]) => void;
  newItem: () => Obj;
  addLabel: string;
  render: (it: Obj, set: (v: Obj) => void) => ReactNode;
  errorAt: (i: number) => string | undefined;
}) {
  const setI = (i: number, v: Obj) => onChange(items.map((x, k) => (k === i ? v : x)));
  return (
    <div className="space-y-2">
      <Reorder.Group axis="y" values={items} onReorder={onChange} className="space-y-2">
        {items.map((it, i) => (
          <CardRow key={kOf(it)} item={it} error={errorAt(i)} onToggle={(v) => setI(i, { ...it, enabled: v })} onRemove={() => onChange(items.filter((_, k) => k !== i))}>
            {render(it, (v) => setI(i, v))}
          </CardRow>
        ))}
      </Reorder.Group>
      {items.length < max && (
        <button type="button" onClick={() => onChange([...items, withKeys([newItem()])[0]!])} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 py-2.5 text-sm font-semibold text-gray-500 hover:border-primary/50 hover:text-primary-strong">
          <Plus className="size-4" aria-hidden /> {addLabel}
        </button>
      )}
    </div>
  );
}

function CardRow({ item, error, onToggle, onRemove, children }: { item: Obj; error?: string; onToggle: (v: boolean) => void; onRemove: () => void; children: ReactNode }) {
  const controls = useDragControls();
  const on = item.enabled !== false;
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.01, boxShadow: "0 16px 40px -16px rgba(15,23,42,0.35)" }}
      className={cn("relative rounded-xl border p-3", on ? "border-gray-200 bg-surface" : "border-dashed border-gray-300 bg-gray-50/60 [&_input]:text-gray-400 [&_textarea]:text-gray-400", error && "border-danger/50")}
    >
      <div className="flex items-start gap-2">
        <div className="flex flex-col items-center gap-2 pt-1">
          <span onPointerDown={(e) => controls.start(e)} className="cursor-grab touch-none rounded p-1 text-gray-300 hover:text-gray-500 active:cursor-grabbing" title="Drag to reorder">
            <GripVertical className="size-4" aria-hidden />
          </span>
          <Switch size="sm" on={on} label={on ? "Hide on the website" : "Show on the website"} onChange={onToggle} />
        </div>
        <div className="min-w-0 flex-1">{children}</div>
        <button type="button" onClick={onRemove} className="rounded-lg p-1.5 text-gray-400 hover:bg-danger/10 hover:text-danger" aria-label="Delete">
          <Trash2 className="size-4" />
        </button>
      </div>
      {error && <p className="mt-2 pl-10 text-xs font-medium text-danger">{error}</p>}
    </Reorder.Item>
  );
}

/** Short points with a switch each; Enter adds the next one, Backspace on an empty one removes it. */
function PointList({ value, onChange, max, placeholder }: { value: Point[]; onChange: (v: Point[]) => void; max: number; placeholder?: string }) {
  const items = value as unknown as Obj[];
  const listRef = useRef<HTMLUListElement>(null);
  const focusAt = (i: number) => window.setTimeout(() => (listRef.current?.querySelectorAll("input")[i] as HTMLInputElement | undefined)?.focus(), 20);
  const newPoint = () => withKeys([{ text: "", enabled: true }])[0]!;
  return (
    <div className="space-y-2">
      <Reorder.Group ref={listRef} axis="y" values={items} onReorder={(v) => onChange(v as unknown as Point[])} className="space-y-1.5">
        {items.map((it, i) => (
          <PointRow
            key={kOf(it)}
            item={it}
            placeholder={placeholder}
            onText={(t) => onChange(value.map((p, k) => (k === i ? { ...p, text: t } : p)))}
            onToggle={(v) => onChange(value.map((p, k) => (k === i ? { ...p, enabled: v } : p)))}
            onRemove={() => onChange(value.filter((_, k) => k !== i))}
            onEnter={() => {
              if (value.length >= max) return;
              const next = [...value];
              next.splice(i + 1, 0, newPoint());
              onChange(next);
              focusAt(i + 1);
            }}
            onBackspaceEmpty={() => {
              if (value.length <= 1) return;
              onChange(value.filter((_, k) => k !== i));
              focusAt(Math.max(0, i - 1));
            }}
          />
        ))}
      </Reorder.Group>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {value.length < max ? (
          <button
            type="button"
            onClick={() => {
              onChange([...value, newPoint()]);
              focusAt(value.length);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-primary-strong hover:bg-primary/10"
          >
            <Plus className="size-4" aria-hidden /> Add point
          </button>
        ) : (
          <span className="text-xs text-gray-400">Maximum of {max} points.</span>
        )}
        <p className="text-xs text-gray-400">Tip: press Enter to add the next point.</p>
      </div>
    </div>
  );
}

function PointRow({
  item,
  placeholder,
  onText,
  onToggle,
  onRemove,
  onEnter,
  onBackspaceEmpty,
}: {
  item: Obj;
  placeholder?: string;
  onText: (t: string) => void;
  onToggle: (v: boolean) => void;
  onRemove: () => void;
  onEnter: () => void;
  onBackspaceEmpty: () => void;
}) {
  const controls = useDragControls();
  const on = item.enabled !== false;
  const text = String(item.text ?? "");
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.01, boxShadow: "0 12px 30px -12px rgba(15,23,42,0.35)" }}
      className={cn("flex items-center gap-2 rounded-xl border py-1 pl-1.5 pr-1", on ? "border-gray-200 bg-surface" : "border-dashed border-gray-300 bg-gray-50/60")}
    >
      <span onPointerDown={(e) => controls.start(e)} className="cursor-grab touch-none rounded p-1 text-gray-300 hover:text-gray-500 active:cursor-grabbing" title="Drag to reorder">
        <GripVertical className="size-4" aria-hidden />
      </span>
      <Switch size="xs" on={on} label={on ? "Hide this point" : "Show this point"} onChange={onToggle} />
      <input
        className={cn("min-w-0 flex-1 bg-transparent px-1.5 py-2 text-sm placeholder:text-gray-300 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0", on ? "text-gray-900" : "text-gray-400 line-through decoration-gray-300")}
        value={text}
        placeholder={placeholder}
        aria-label="Point"
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onEnter();
          } else if (e.key === "Backspace" && !text) {
            e.preventDefault();
            onBackspaceEmpty();
          }
        }}
      />
      <button type="button" onClick={onRemove} className="rounded-lg p-1.5 text-gray-300 hover:bg-danger/10 hover:text-danger" aria-label="Delete point">
        <X className="size-4" />
      </button>
    </Reorder.Item>
  );
}

function Switch({ on, onChange, label, size = "md" }: { on: boolean; onChange: (v: boolean) => void; label: string; size?: "xs" | "sm" | "md" }) {
  const [track, knob, onLeft] = { xs: ["h-4 w-7", "size-3", "left-[0.875rem]"], sm: ["h-5 w-9", "size-4", "left-[1.125rem]"], md: ["h-6 w-11", "size-5", "left-[1.375rem]"] }[size];
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={on ? "Shown on the website. Click to hide." : "Hidden from the website. Click to show."}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onChange(!on);
      }}
      className={cn("relative shrink-0 rounded-full transition-colors", track, on ? "bg-gradient-primary" : "bg-gray-400 dark:bg-gray-500")}
    >
      <span className={cn("absolute top-0.5 rounded-full bg-white shadow transition-all", knob, on ? onLeft : "left-0.5")} />
    </button>
  );
}

/** Visual icon picker: a grid of icons with search, instead of a list of names. */
function IconPicker({ value, onChange, large }: { value: string; onChange: (v: string) => void; large?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const Icon = iconByName(value);
  const names = ICON_NAMES.filter((n) => n.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title="Change icon"
        aria-label={`Icon: ${value}. Click to change.`}
        className={cn("relative flex items-center justify-center rounded-xl bg-primary/10 text-primary-strong transition-colors hover:bg-primary/15", large ? "size-14" : "size-10")}
      >
        <Icon className={large ? "size-6" : "size-4"} aria-hidden />
        <span className="absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full bg-surface text-gray-500 shadow ring-1 ring-gray-200">
          <PenLine className="size-2.5" aria-hidden />
        </span>
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close" className="fixed inset-0 z-30 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full z-40 mt-2 w-72 rounded-2xl border border-gray-200 bg-surface p-3 shadow-float">
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search icons…" className={cn(inputCls, "py-2")} aria-label="Search icons" />
            <div className="mt-2 grid max-h-56 grid-cols-6 gap-1 overflow-y-auto" data-lenis-prevent>
              {names.map((n) => {
                const I = iconByName(n);
                return (
                  <button
                    key={n}
                    type="button"
                    title={n}
                    aria-label={n}
                    onClick={() => {
                      onChange(n);
                      setOpen(false);
                      setQ("");
                    }}
                    className={cn("flex aspect-square items-center justify-center rounded-lg transition-colors", n === value ? "bg-gradient-primary text-white" : "text-gray-600 hover:bg-gray-100")}
                  >
                    <I className="size-4" aria-hidden />
                  </button>
                );
              })}
              {names.length === 0 && <p className="col-span-6 py-4 text-center text-xs text-gray-400">No icons match.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
