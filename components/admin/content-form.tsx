"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useTransition, type FocusEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Eye,
  Globe,
  Highlighter,
  Link2,
  MousePointerClick,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ICON_NAMES, ICONS, iconByName } from "@/lib/content/icon-registry";
import { accentParts } from "@/lib/content/page-content";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Field descriptions                                                   */
/* ------------------------------------------------------------------ */

type Base = { key: string; label: string; hint?: string; wide?: boolean };
export type FieldDef =
  | (Base & { kind: "text"; placeholder?: string; rows?: number; /** *Starred* words are shown in the accent colour. */ accent?: boolean })
  | (Base & { kind: "icon" })
  | (Base & { kind: "select"; options: { value: string; label: string }[] })
  | (Base & { kind: "lines"; rows?: number })
  | (Base & { kind: "date" })
  | (Base & { kind: "levels"; labels: string[]; max: number })
  | (Base & { kind: "link"; optional?: boolean })
  /** An on/off switch. `invert`: the stored value means "hidden" (true = switched off). */
  | (Base & { kind: "toggle"; invert?: boolean })
  | (Base & { kind: "group"; fields: FieldDef[] })
  | (Base & {
      kind: "repeater";
      fields: FieldDef[];
      /** Title shown on each collapsed item. */
      itemTitle: (item: Record<string, unknown>, index: number) => string;
      newItem?: () => Record<string, unknown>;
      /** Fixed number of items (no add/remove), e.g. one per 3D scene. */
      fixed?: boolean;
      max?: number;
      /** Text on the add button, e.g. "Add offering". Derived from the label when omitted. */
      addLabel?: string;
      /** Each item gets a show/hide switch (stored as `hidden` on the item). */
      hideable?: boolean;
    });

/** A page form: top-level sections, each a group of fields. */
export type PageFormDef = {
  sections: {
    key: string | null;
    title: string;
    description?: string;
    fields: FieldDef[];
    /** The whole section can be switched off on the website (stored in the page's `hidden` list). */
    hideable?: boolean;
    /** Name used in the `hidden` list when it differs from `key` (or the section has no key). */
    hideKey?: string;
  }[];
};

type Doc = Record<string, unknown>;
type Errors = Record<string, string>;

/* ------------------------------------------------------------------ */
/* Immutable path helpers                                               */
/* ------------------------------------------------------------------ */

type Path = (string | number)[];

function getAt(obj: unknown, path: Path): unknown {
  return path.reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string | number, unknown>)[k]), obj);
}

function setAt<T>(obj: T, path: Path, value: unknown): T {
  if (!path.length) return value as T;
  const [head, ...rest] = path;
  const src = (obj ?? (typeof head === "number" ? [] : {})) as Record<string | number, unknown>;
  const copy = (Array.isArray(src) ? [...src] : { ...src }) as Record<string | number, unknown>;
  copy[head!] = setAt(src[head!], rest, value);
  return copy as T;
}

const pathKey = (p: Path) => p.join(".");
/** Asks a list to open the item a path points into (sent by the live preview). */
const OPEN_EVENT = "content-form:open";
const pad = (n: number) => String(n).padStart(2, "0");

/* ------------------------------------------------------------------ */
/* Form                                                                 */
/* ------------------------------------------------------------------ */

export type SaveResult = { ok: true; message: string } | { ok: false; error: string; fieldErrors?: Errors };

export function ContentForm({
  def,
  initial,
  viewHref,
  onSave,
  onReset,
}: {
  def: PageFormDef;
  initial: Doc;
  viewHref: string;
  onSave: (doc: Doc) => Promise<SaveResult>;
  onReset: () => Promise<SaveResult & { doc?: Doc }>;
}) {
  const [doc, setDoc] = useState<Doc>(initial);
  const [saved, setSaved] = useState<Doc>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [confirmReset, setConfirmReset] = useState(false);
  const [open, setOpen] = useState<Record<number, boolean>>(() => Object.fromEntries(def.sections.map((_, i) => [i, i === 0 || def.sections.length <= 3])));
  const [active, setActive] = useState(0);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  const sectionPath = useCallback((i: number): Path => (def.sections[i]!.key ? [def.sections[i]!.key!] : []), [def.sections]);
  // A section's part of the page; for whole-page sections, without the show/hide list (tracked on its own).
  const partOf = useCallback(
    (d: Doc, i: number) => {
      const v = getAt(d, sectionPath(i));
      if (def.sections[i]!.key || !v || typeof v !== "object") return v;
      const rest = { ...(v as Doc) };
      delete rest.hidden;
      return rest;
    },
    [def.sections, sectionPath],
  );
  const edited = useMemo(
    () => def.sections.map((_, i) => JSON.stringify(partOf(doc, i)) !== JSON.stringify(partOf(saved, i))),
    [def.sections, doc, saved, partOf],
  );
  const problems = useMemo(
    () =>
      def.sections.map((s) => Object.keys(errors).filter((k) => !s.key || k === s.key || k.startsWith(`${s.key}.`)).length),
    [def.sections, errors],
  );
  const dirtyCount = edited.filter(Boolean).length;
  let dirty = dirtyCount > 0;

  // Sections switched off on the website (the page's `hidden` list).
  const hiddenList = (doc.hidden as string[] | undefined) ?? [];
  const hideKeyOf = (i: number) => (def.sections[i]!.hideable ? (def.sections[i]!.hideKey ?? def.sections[i]!.key) : null);
  const isHidden = (i: number) => {
    const k = hideKeyOf(i);
    return Boolean(k && hiddenList.includes(k));
  };
  const setShown = (i: number, shown: boolean) => {
    const key = hideKeyOf(i);
    if (!key) return;
    const next = shown ? hiddenList.filter((k) => k !== key) : [...new Set([...hiddenList, key])];
    setDoc((d) => ({ ...d, hidden: next }));
    setStatus(null);
  };
  // The `hidden` list isn't inside any section, so count its change as its own edit.
  const visibilityEdited = JSON.stringify((saved.hidden as string[] | undefined) ?? []) !== JSON.stringify(hiddenList);
  dirty ||= visibilityEdited;


  // Highlight the section in view on the outline.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(Number((top.target as HTMLElement).dataset.index));
      },
      { rootMargin: "-120px 0px -55% 0px" },
    );
    sectionRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [def.sections.length]);

  const update = (path: Path, value: unknown) => {
    setDoc((d) => setAt(d, path, value));
    setStatus(null);
  };

  const save = () =>
    start(async () => {
      const r = await onSave(doc);
      if (r.ok) {
        setSaved(doc);
        setErrors({});
        setStatus({ tone: "ok", text: r.message });
      } else {
        const fe = r.fieldErrors ?? {};
        setErrors(fe);
        setStatus({ tone: "error", text: r.error });
        // Open every section with a problem and bring the first one into view.
        setOpen((o) => ({ ...o, ...Object.fromEntries(def.sections.map((s, i) => [i, o[i] || Object.keys(fe).some((k) => !s.key || k === s.key || k.startsWith(`${s.key}.`))])) }));
        window.setTimeout(() => document.querySelector("[data-field-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
      }
    });

  // Ctrl/Cmd + S saves.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !pending) saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, pending]);

  const reset = () =>
    start(async () => {
      setConfirmReset(false);
      const r = await onReset();
      if (r.ok && r.doc) {
        setDoc(r.doc);
        setSaved(r.doc);
        setErrors({});
        setStatus({ tone: "ok", text: r.message });
      } else if (!r.ok) setStatus({ tone: "error", text: r.error });
    });

  const discard = () => {
    setDoc(saved);
    setErrors({});
    setStatus(null);
  };

  // Which field is being edited (outlined in the live preview).
  const [focus, setFocus] = useState<string | null>(null);
  const onFocusField = (e: FocusEvent) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>("[data-field]")?.dataset.field;
    if (key) setFocus(key);
  };

  /** Clicked in the preview: open the section and any list items on the way, then focus the field. */
  const pick = (i: number, key: string) => {
    setOpen((o) => ({ ...o, [i]: true }));
    // Twice: a nested list only exists once its parent item has opened.
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: key }));
    window.setTimeout(() => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: key })), 60);
    window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-field="${CSS.escape(key)}"]`);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.querySelector<HTMLElement>("input, textarea, select, button[aria-haspopup], button[aria-expanded]")?.focus({ preventScroll: true });
      setFocus(key);
      el.classList.remove("cf-flash");
      void el.offsetWidth;
      el.classList.add("cf-flash");
      window.setTimeout(() => el.classList.remove("cf-flash"), 1300);
    }, 160);
  };

  const jump = (i: number) => {
    setActive(i);
    setOpen((o) => ({ ...o, [i]: true }));
    window.setTimeout(() => sectionRefs.current[i]?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 xl:grid-cols-[15rem_minmax(0,1fr)]">
      {/* Page outline */}
      <aside className="hidden xl:sticky xl:top-24 xl:block">
        <PageOutline
          sections={def.sections}
          active={active}
          edited={edited}
          problems={problems}
          onJump={jump}
          viewHref={viewHref}
          hidden={def.sections.map((_, i) => isHidden(i))}
          onShow={setShown}
        />
      </aside>

      <div className="min-w-0">
        {/* Sticky action bar */}
        <div className="sticky top-20 z-20 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-surface/90 px-4 py-3 shadow-soft backdrop-blur-xl">
          {/* Keyed fade-in (no exit animation, so it can never get stuck on an old message). */}
          <motion.p
              key={status?.text ?? (dirty ? `dirty-${dirtyCount}` : "clean")}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className={cn(
                "inline-flex items-center gap-2 text-sm",
                status?.tone === "error" ? "text-danger" : status?.tone === "ok" ? "text-success" : dirty ? "text-amber-600 dark:text-amber-300" : "text-gray-500",
              )}
            >
              {status?.tone === "ok" ? (
                <CheckCircle2 className="size-4" aria-hidden />
              ) : status?.tone === "error" ? (
                <CircleAlert className="size-4" aria-hidden />
              ) : (
                <span className={cn("size-2 rounded-full", dirty ? "animate-pulse bg-amber-500" : "bg-success")} aria-hidden />
              )}
              {status?.text ??
                (dirty
                  ? dirtyCount
                    ? `Unsaved changes in ${dirtyCount} ${dirtyCount === 1 ? "section" : "sections"}`
                    : "Unsaved show / hide changes"
                  : "Everything is saved")}
            </motion.p>
          <div className="flex flex-wrap items-center gap-2">
            <a href={viewHref} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900">
              <Eye className="size-3.5" aria-hidden /> View page
            </a>
            {dirty && (
              <Button variant="ghost" size="sm" onClick={discard}>
                Discard
              </Button>
            )}
            {confirmReset ? (
              <span className="flex items-center gap-1.5 text-sm">
                <span className="text-gray-600">Restore the original text?</span>
                <button type="button" onClick={reset} className="rounded-lg bg-danger px-2.5 py-1.5 text-xs font-semibold text-white">
                  Restore
                </button>
                <button type="button" onClick={() => setConfirmReset(false)} className="rounded-lg px-2 py-1.5 text-xs text-gray-500 hover:bg-gray-100">
                  Cancel
                </button>
              </span>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)} leftIcon={<RotateCcw className="size-3.5" aria-hidden />}>
                Restore original
              </Button>
            )}
            <Button size="sm" onClick={save} disabled={pending || !dirty} leftIcon={pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>

        <div className="space-y-5">
          {def.sections.map((section, i) => (
            <SectionCard
              key={section.title}
              index={i}
              refCb={(el) => {
                sectionRefs.current[i] = el;
              }}
              title={section.title}
              description={section.description}
              open={Boolean(open[i])}
              onToggle={() => setOpen((o) => ({ ...o, [i]: !o[i] }))}
              edited={edited[i]!}
              problems={problems[i]!}
              visibility={hideKeyOf(i) ? { shown: !isHidden(i), onChange: (on) => setShown(i, on) } : undefined}
            >
              <div className="grid grid-cols-[minmax(0,1fr)] gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] 2xl:gap-8">
                <div className="order-2 min-w-0 2xl:order-1" onFocusCapture={onFocusField}>
                  <Fields fields={section.fields} base={sectionPath(i)} doc={doc} update={update} errors={errors} />
                </div>
                <div className="order-1 min-w-0 2xl:order-2">
                  <div className="2xl:sticky 2xl:top-40">
                    <SectionPreview fields={section.fields} base={sectionPath(i)} doc={doc} focus={focus} onPick={(k) => pick(i, k)} />
                  </div>
                </div>
              </div>
            </SectionCard>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-gray-400">
          Tip: press <kbd className="rounded border border-gray-200 bg-surface px-1 font-mono text-[0.625rem]">Ctrl</kbd> +{" "}
          <kbd className="rounded border border-gray-200 bg-surface px-1 font-mono text-[0.625rem]">S</kbd> to save.
        </p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Outline & section cards                                              */
/* ------------------------------------------------------------------ */

/** A miniature of the website page: one block per section, in page order. */
function PageOutline({
  sections,
  active,
  edited,
  problems,
  onJump,
  viewHref,
  hidden,
  onShow,
}: {
  sections: PageFormDef["sections"];
  active: number;
  edited: boolean[];
  problems: number[];
  onJump: (i: number) => void;
  viewHref: string;
  hidden: boolean[];
  onShow: (i: number, shown: boolean) => void;
}) {
  return (
    <nav aria-label="Sections on this page">
      <p className="mb-3 px-1 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-gray-400">On the page</p>
      <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-surface shadow-soft">
        {/* browser chrome */}
        <div className="flex items-center gap-1.5 border-b border-gray-100 bg-gray-50 px-3 py-2">
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <span key={c} className="size-2 rounded-full" style={{ background: c }} />
          ))}
          <span className="ml-2 min-w-0 truncate rounded-md bg-surface px-2 py-0.5 font-mono text-[0.625rem] text-gray-400">picode.ai{viewHref === "/" ? "" : viewHref}</span>
        </div>
        <ol className="space-y-1.5 p-2">
          {sections.map((s, i) => {
            const on = i === active;
            return (
              <li key={s.title} className={cn("relative", hidden[i] && "opacity-55")}>
                <button
                  type="button"
                  onClick={() => onJump(i)}
                  className={cn(
                    "group relative flex w-full items-start gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-all",
                    on ? "border-primary/40 bg-primary/[0.07]" : "border-transparent hover:border-gray-200 hover:bg-gray-50",
                  )}
                >
                  <span className={cn("mt-0.5 font-mono text-[0.625rem] tabular-nums", on ? "text-primary-strong" : "text-gray-400")}>{pad(i + 1)}</span>
                  <span className={cn("min-w-0 flex-1", s.hideable && (s.hideKey ?? s.key) && "pr-9")}>
                    <span className={cn("block truncate text-[0.8125rem] leading-snug", on ? "text-gray-900" : "text-gray-600")}>{s.title}</span>
                    {hidden[i] ? <span className="mt-0.5 block text-[0.625rem] text-gray-400">Hidden on the website</span> : <Sketch fields={s.fields} on={on} />}
                  </span>
                  {problems[i] ? (
                    <span className="flex size-4 items-center justify-center rounded-full bg-danger text-[0.5625rem] font-semibold text-white" title="Needs attention">
                      {problems[i]}
                    </span>
                  ) : edited[i] ? (
                    <span className="mt-1 size-2 rounded-full bg-amber-500" title="Unsaved changes" />
                  ) : null}
                </button>
                {s.hideable && (s.hideKey ?? s.key) && (
                  <span className="absolute right-2 top-2">
                    <MiniSwitch on={!hidden[i]} onChange={(v) => onShow(i, v)} label={`Show ${s.title} on the website`} />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <p className="mt-3 flex items-center gap-3 px-1 text-[0.6875rem] text-gray-400">
        <span className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-amber-500" /> Edited
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-danger" /> Needs a fix
        </span>
      </p>
    </nav>
  );
}

function SectionCard({
  index,
  refCb,
  title,
  description,
  open,
  onToggle,
  edited,
  problems,
  visibility,
  children,
}: {
  index: number;
  refCb: (el: HTMLElement | null) => void;
  title: string;
  description?: string;
  open: boolean;
  onToggle: () => void;
  edited: boolean;
  problems: number;
  /** Show / hide switch for sections that can be switched off. */
  visibility?: { shown: boolean; onChange: (shown: boolean) => void };
  children: ReactNode;
}) {
  const off = visibility && !visibility.shown;
  return (
    <section
      ref={refCb}
      data-index={index}
      className={cn(
        "scroll-mt-40 overflow-hidden rounded-2xl border bg-surface shadow-soft transition-colors",
        problems ? "border-danger/40" : edited ? "border-amber-300/70 dark:border-amber-400/40" : "border-gray-200/80",
      )}
    >
      <div className="flex items-center">
      <button type="button" onClick={onToggle} aria-expanded={open} className={cn("flex min-w-0 flex-1 items-center gap-4 px-5 py-4 text-left sm:px-6", off && "opacity-60")}>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm tabular-nums transition-colors",
            open ? "bg-gradient-primary text-white shadow-glow" : "bg-gray-100 text-gray-500",
          )}
        >
          {pad(index + 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-display text-lg text-gray-900">{title}</span>
            {problems > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-danger/10 px-2 py-0.5 text-[0.6875rem] text-danger">
                <CircleAlert className="size-3" aria-hidden /> {problems} to fix
              </span>
            )}
            {!problems && edited && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[0.6875rem] text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">Edited</span>}
            {off && <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[0.6875rem] text-gray-500">Hidden on the website</span>}
          </span>
          {description && <span className="mt-0.5 block text-sm text-gray-500">{description}</span>}
        </span>
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full transition-colors", open ? "bg-gray-100" : "group-hover:bg-gray-50")}>
          <ChevronDown className={cn("size-4 text-gray-400 transition-transform", open && "rotate-180")} aria-hidden />
        </span>
      </button>
      {visibility && (
        <span className="flex shrink-0 items-center gap-2 border-l border-gray-100 px-4 sm:px-5">
          <span className="hidden text-xs text-gray-500 sm:inline">{visibility.shown ? "Shown" : "Hidden"}</span>
          <MiniSwitch on={visibility.shown} onChange={visibility.onChange} label={`Show ${title} on the website`} />
        </span>
      )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="border-t border-gray-100 px-5 py-6 sm:px-6">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Fields                                                               */
/* ------------------------------------------------------------------ */

type Update = (p: Path, v: unknown) => void;
type FieldsProps = { fields: FieldDef[]; base: Path; doc: Doc; update: Update; errors: Errors };

function Fields({ fields, base, doc, update, errors }: FieldsProps) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {fields.map((f) => (
        <FieldView key={f.key} f={f} path={[...base, f.key]} doc={doc} update={update} errors={errors} />
      ))}
    </div>
  );
}

const inputCls =
  "block w-full rounded-xl border border-gray-200 bg-surface px-3.5 py-2.5 text-sm text-gray-900 shadow-[0_1px_0_rgba(15,23,42,0.03)] transition-colors placeholder:text-gray-400 hover:border-gray-300 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary";

/** Error for this path, or for anything inside it. */
const errorFor = (errors: Errors, path: Path) => errors[pathKey(path)] ?? Object.entries(errors).find(([k]) => k.startsWith(`${pathKey(path)}.`))?.[1];

function Shell({ f, path, errors, children, wide, as = "label" }: { f: FieldDef; path: Path; errors: Errors; children: ReactNode; wide?: boolean; as?: "label" | "div" }) {
  const err = errors[pathKey(path)];
  const Tag = as;
  return (
    <Tag className={cn("block space-y-1.5", (wide ?? f.wide) && "sm:col-span-2")} data-field={pathKey(path)} data-field-error={err ? "" : undefined}>
      <span className="block text-[0.8125rem] text-gray-700">{f.label}</span>
      {children}
      {err ? (
        <span className="flex items-center gap-1 text-xs text-danger">
          <CircleAlert className="size-3" aria-hidden /> {err}
        </span>
      ) : f.hint ? (
        <span className="block text-xs text-gray-400">{f.hint}</span>
      ) : null}
    </Tag>
  );
}

function FieldView({ f, path, doc, update, errors }: { f: FieldDef; path: Path; doc: Doc; update: Update; errors: Errors }) {
  const value = getAt(doc, path);

  switch (f.kind) {
    case "text": {
      const v = (value as string) ?? "";
      if (f.accent) return <AccentField f={f} path={path} value={v} update={update} errors={errors} />;
      return (
        <Shell f={f} path={path} errors={errors} wide={f.wide ?? Boolean(f.rows)}>
          {f.rows ? (
            <AutoTextarea value={v} minRows={f.rows} placeholder={f.placeholder} onChange={(s) => update(path, s)} />
          ) : (
            <input className={inputCls} value={v} placeholder={f.placeholder} onChange={(e) => update(path, e.target.value)} />
          )}
        </Shell>
      );
    }
    case "date":
      return (
        <Shell f={f} path={path} errors={errors}>
          <input type="date" className={inputCls} value={(value as string) ?? ""} onChange={(e) => update(path, e.target.value)} />
        </Shell>
      );
    case "select":
      return (
        <Shell f={f} path={path} errors={errors} as="div">
          {f.options.length <= 6 ? (
            <span role="radiogroup" aria-label={f.label} className="flex flex-wrap gap-1.5">
              {f.options.map((o) => {
                const on = value === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => update(path, o.value)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
                      on ? "border-transparent bg-gradient-primary text-white shadow-glow" : "border-gray-200 bg-surface text-gray-600 hover:border-gray-300 hover:text-gray-900",
                    )}
                  >
                    {o.label}
                  </button>
                );
              })}
            </span>
          ) : (
            <select className={inputCls} value={(value as string) ?? ""} onChange={(e) => update(path, e.target.value)}>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
        </Shell>
      );
    case "icon":
      return (
        <Shell f={f} path={path} errors={errors} as="div">
          <IconPicker value={(value as string) ?? ""} onChange={(v) => update(path, v)} label={f.label} />
        </Shell>
      );
    case "lines": {
      // The point list replaces "one per line" typing, so drop that from older hints.
      const rest = (f.hint ?? "").replace(/^One per line[;,.]?\s*/i, "");
      const hint = rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : undefined;
      return (
        <Shell f={{ ...f, hint }} path={path} errors={{ ...errors, [pathKey(path)]: errorFor(errors, path) ?? "" }} wide={f.wide ?? true} as="div">
          <PointList items={(value as string[]) ?? []} onChange={(v) => update(path, v)} label={f.label} />
        </Shell>
      );
    }
    case "levels": {
      const arr = (value as number[]) ?? [];
      const names = f.max === 3 ? ["None", "Light", "Medium", "Heavy"] : null;
      return (
        <Shell f={f} path={path} errors={errors} wide as="div">
          <span className="grid gap-2.5 sm:grid-cols-3">
            {f.labels.map((l, i) => {
              const cur = arr[i] ?? 0;
              return (
                <span key={l} className="rounded-xl border border-gray-200 bg-surface px-3.5 py-3">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-sm text-gray-800">{l}</span>
                    <span className="text-xs text-gray-400">{names ? names[cur] : cur}</span>
                  </span>
                  <span role="radiogroup" aria-label={l} className="mt-2.5 flex gap-1">
                    {Array.from({ length: f.max + 1 }, (_, n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={cur === n}
                        aria-label={`${l}: ${names ? names[n] : n}`}
                        title={names ? names[n] : String(n)}
                        onClick={() => update([...path, i], n)}
                        className={cn("h-2.5 flex-1 rounded-full transition-colors", n === 0 ? "max-w-6" : "", n <= cur && n > 0 ? "bg-gradient-primary" : cur === 0 && n === 0 ? "bg-gray-400" : "bg-gray-200 hover:bg-gray-300")}
                      />
                    ))}
                  </span>
                </span>
              );
            })}
          </span>
        </Shell>
      );
    }
    case "link":
      return <LinkField f={f} path={path} doc={doc} update={update} errors={errors} />;
    case "toggle": {
      const on = f.invert ? !value : Boolean(value);
      return (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-surface px-4 py-3 sm:col-span-2" data-field={pathKey(path)}>
          <span className="min-w-0">
            <span className="block text-sm text-gray-800">{f.label}</span>
            {f.hint && <span className="block text-xs text-gray-400">{f.hint}</span>}
          </span>
          <MiniSwitch on={on} onChange={(v) => update(path, f.invert ? !v : v)} label={f.label} />
        </div>
      );
    }
    case "group":
      return (
        <fieldset className="rounded-2xl border border-dashed border-gray-200 p-4 sm:col-span-2 sm:p-5" data-field={pathKey(path)}>
          <legend className="px-2 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-gray-400">{f.label}</legend>
          <Fields fields={f.fields} base={path} doc={doc} update={update} errors={errors} />
        </fieldset>
      );
    case "repeater":
      return <Repeater f={f} path={path} doc={doc} update={update} errors={errors} />;
  }
}

/* ---------- text with highlighted words ---------- */

function AccentField({ f, path, value, update, errors }: { f: Extract<FieldDef, { kind: "text" }>; path: Path; value: string; update: Update; errors: Errors }) {
  const ref = useRef<HTMLInputElement>(null);
  const [hint, setHint] = useState(false);
  const highlight = () => {
    const el = ref.current;
    if (!el) return;
    const a = el.selectionStart ?? 0;
    const b = el.selectionEnd ?? 0;
    if (a === b) {
      setHint(true);
      window.setTimeout(() => setHint(false), 2200);
      el.focus();
      return;
    }
    const sel = value.slice(a, b);
    // Already highlighted? Remove the stars instead.
    const wrapped = value[a - 1] === "*" && value[b] === "*";
    const next = wrapped ? value.slice(0, a - 1) + sel + value.slice(b + 1) : `${value.slice(0, a)}*${sel.trim()}*${value.slice(b)}`;
    update(path, next);
    requestAnimationFrame(() => el.focus());
  };
  const parts = accentParts(value);
  return (
    <Shell f={{ ...f, hint: undefined }} path={path} errors={errors} wide={f.wide} as="div">
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-surface transition-colors focus-within:border-transparent focus-within:ring-2 focus-within:ring-primary hover:border-gray-300">
        <div className="flex items-center gap-2 pr-1.5">
          <input ref={ref} aria-label={f.label} className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none" value={value} placeholder={f.placeholder} onChange={(e) => update(path, e.target.value)} />
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={highlight}
            title="Select words, then click to colour them"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-primary-strong transition-colors hover:bg-primary/10"
          >
            <Highlighter className="size-3.5" aria-hidden /> Highlight
          </button>
        </div>
        {/* live preview */}
        <div className="border-t border-dashed border-gray-200 bg-gray-50/70 px-3.5 py-2.5">
          <span className="mr-2 font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-gray-400">Preview</span>
          <span className="font-display text-lg leading-snug tracking-tight text-gray-900">
            {value.trim() ? (
              parts.map((p, i) =>
                p.accent ? (
                  <span key={i} className="text-gradient-primary">
                    {p.text}
                  </span>
                ) : (
                  <Fragment key={i}>{p.text}</Fragment>
                ),
              )
            ) : (
              <span className="text-gray-300">Nothing yet</span>
            )}
          </span>
        </div>
      </div>
      <span className={cn("block text-xs transition-colors", hint ? "text-amber-600 dark:text-amber-300" : "text-gray-400")}>
        {hint ? "Select some words in the box first, then click Highlight." : "Select words and click Highlight to colour them. Click again to remove."}
      </span>
    </Shell>
  );
}

/* ---------- auto-growing textarea ---------- */

function AutoTextarea({ value, onChange, minRows = 2, placeholder }: { value: string; onChange: (v: string) => void; minRows?: number; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={ref} rows={minRows} className={cn(inputCls, "resize-none leading-relaxed")} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />;
}

/* ---------- button (label + link) ---------- */

const QUICK_LINKS = [
  { href: "/contact", label: "Contact" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/careers", label: "Careers" },
  { href: "/blog", label: "Blog" },
  { href: "/#offerings", label: "Offerings" },
];

function LinkField({ f, path, doc, update, errors }: { f: Extract<FieldDef, { kind: "link" }>; path: Path; doc: Doc; update: Update; errors: Errors }) {
  const v = getAt(doc, path) as { label: string; href: string } | null;
  const primary = /main|primary/i.test(f.label);
  const external = Boolean(v?.href && /^https?:\/\//i.test(v.href));
  const labelErr = errors[pathKey([...path, "label"])];
  const hrefErr = errors[pathKey([...path, "href"])];
  return (
    <div className="rounded-2xl border border-gray-200/80 bg-gray-50/50 p-4 sm:col-span-2 sm:p-5" data-field={pathKey(path)} data-field-error={labelErr || hrefErr ? "" : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[0.8125rem] text-gray-700">{f.label}</span>
        {f.optional && <Toggle on={Boolean(v)} onChange={(on) => update(path, on ? { label: "Learn more", href: "/" } : null)} label="Show this button" />}
      </div>
      {v ? (
        <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:items-start">
          {/* preview */}
          <div className="flex min-h-[6.5rem] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-200 bg-surface p-4">
            <span
              className={cn(
                "inline-flex max-w-full items-center gap-1.5 truncate rounded-full px-5 py-2.5 text-sm",
                primary ? "bg-gradient-primary text-white shadow-glow" : "border border-gray-200 bg-surface text-gray-900",
              )}
            >
              <span className="truncate">{v.label || "Button text"}</span>
              <ArrowUpRight className="size-3.5 shrink-0" aria-hidden />
            </span>
            <span className="inline-flex max-w-full items-center gap-1 truncate text-[0.6875rem] text-gray-400">
              {external ? <Globe className="size-3 shrink-0" aria-hidden /> : <Link2 className="size-3 shrink-0" aria-hidden />}
              <span className="truncate">{external ? "Opens another website" : `Goes to ${v.href || "…"}`}</span>
            </span>
          </div>
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="block text-xs text-gray-500">Button text</span>
              <input className={inputCls} value={v.label} onChange={(e) => update([...path, "label"], e.target.value)} />
              {labelErr && <span className="block text-xs text-danger">{labelErr}</span>}
            </label>
            <div className="space-y-1.5">
              <label className="block space-y-1.5">
                <span className="block text-xs text-gray-500">Where it goes</span>
                <span className="relative block">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
                  <input className={cn(inputCls, "pl-9 font-mono text-[0.8125rem]")} value={v.href} placeholder="/contact or https://…" onChange={(e) => update([...path, "href"], e.target.value)} />
                </span>
              </label>
              {hrefErr && <span className="block text-xs text-danger">{hrefErr}</span>}
              <span className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_LINKS.map((q) => (
                  <button
                    key={q.href}
                    type="button"
                    onClick={() => update([...path, "href"], q.href)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs transition-colors",
                      v.href === q.href ? "border-primary/50 bg-primary/10 text-primary-strong" : "border-gray-200 bg-surface text-gray-500 hover:border-gray-300 hover:text-gray-900",
                    )}
                  >
                    {q.label}
                  </button>
                ))}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <p className="mt-2 text-sm text-gray-400">Hidden on the website.</p>
      )}
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="inline-flex items-center gap-2 text-xs text-gray-600">
      {label}
      <span className={cn("relative h-5 w-9 rounded-full transition-colors", on ? "bg-primary" : "bg-gray-300")}>
        <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-all", on ? "left-[1.125rem]" : "left-0.5")} />
      </span>
    </button>
  );
}

/** The show / hide switch used on sections and list items (same look as the services editor). */
function MiniSwitch({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={on ? "Shown on the website" : "Hidden on the website"}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!on);
      }}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-gradient-primary" : "bg-gray-300 dark:bg-gray-600")}
    >
      <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", on ? "left-[1.375rem]" : "left-0.5")} />
    </button>
  );
}

/* ---------- list of short points ---------- */

function PointList({ items, onChange, label }: { items: string[]; onChange: (v: string[]) => void; label: string }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focusAt = (i: number) => requestAnimationFrame(() => refs.current[i]?.focus());
  const set = (i: number, s: string) => onChange(items.map((x, k) => (k === i ? s : x)));
  const insert = (i: number) => {
    onChange([...items.slice(0, i), "", ...items.slice(i)]);
    focusAt(i);
  };
  const remove = (i: number) => {
    onChange(items.filter((_, k) => k !== i));
    focusAt(Math.max(0, i - 1));
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j]!, next[i]!];
    onChange(next);
    focusAt(j);
  };
  return (
    <div className="rounded-xl border border-gray-200 bg-surface p-1.5">
      <ul className="space-y-1">
        {items.map((item, i) => (
          <li key={i} className="group flex items-center gap-2 rounded-lg px-2 hover:bg-gray-50">
            <span className="size-1.5 shrink-0 rounded-full bg-gradient-primary" aria-hidden />
            <input
              ref={(el) => {
                refs.current[i] = el;
              }}
              aria-label={`${label} ${i + 1}`}
              value={item}
              onChange={(e) => set(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  insert(i + 1);
                } else if (e.key === "Backspace" && !item && items.length > 1) {
                  e.preventDefault();
                  remove(i);
                } else if (e.altKey && e.key === "ArrowUp") {
                  e.preventDefault();
                  move(i, -1);
                } else if (e.altKey && e.key === "ArrowDown") {
                  e.preventDefault();
                  move(i, 1);
                }
              }}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-gray-900 placeholder:text-gray-300 focus:outline-none"
              placeholder="Type a point…"
            />
            <span className="flex items-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
              <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                <ArrowUp className="size-3.5" />
              </IconBtn>
              <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                <ArrowDown className="size-3.5" />
              </IconBtn>
              <IconBtn label="Remove" danger onClick={() => remove(i)}>
                <X className="size-3.5" />
              </IconBtn>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-1.5">
        <button type="button" onClick={() => insert(items.length)} className="inline-flex items-center gap-1 rounded-md py-1 text-xs text-primary-strong hover:underline">
          <Plus className="size-3.5" aria-hidden /> Add a point
        </button>
        <span className="hidden text-[0.6875rem] text-gray-400 sm:block">Enter adds the next one</span>
      </div>
    </div>
  );
}

/* ---------- icon picker ---------- */

function IconPicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const Icon = iconByName(value);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const names = ICON_NAMES.filter((n) => n.toLowerCase().includes(q.trim().toLowerCase()));
  const pretty = (n: string) => n.replace(/([a-z])([A-Z0-9])/g, "$1 $2");
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}: ${pretty(value)}. Change icon`}
        onClick={() => setOpen((o) => !o)}
        className={cn(inputCls, "flex items-center gap-3 py-2 text-left")}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-primary-soft text-primary-strong ring-1 ring-inset ring-primary/15">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1 truncate">{pretty(value) || "Choose an icon"}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-gray-400 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Choose an icon"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-full z-30 mt-2 min-w-[17rem] rounded-2xl border border-gray-200 bg-surface p-3 shadow-2xl"
          >
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search icons…" className={cn(inputCls, "pl-9")} />
            </span>
            <div className="mt-3 grid max-h-60 grid-cols-6 gap-1 overflow-y-auto sm:grid-cols-8" data-lenis-prevent>
              {names.map((n) => {
                const I = ICONS[n]!;
                const on = n === value;
                return (
                  <button
                    key={n}
                    type="button"
                    title={pretty(n)}
                    aria-label={pretty(n)}
                    aria-pressed={on}
                    onClick={() => {
                      onChange(n);
                      setOpen(false);
                      setQ("");
                    }}
                    className={cn("flex aspect-square items-center justify-center rounded-lg transition-colors", on ? "bg-gradient-primary text-white" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900")}
                  >
                    <I className="size-4" aria-hidden />
                  </button>
                );
              })}
              {!names.length && <p className="col-span-full py-6 text-center text-sm text-gray-400">No icons match “{q}”.</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- repeating items ---------- */

/** "Offerings" → "offering", "FAQs" → "FAQ", "Link groups" → "link group". */
function singular(label: string) {
  const s = label.replace(/ies$/, "y").replace(/s$/, "");
  return /^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
}

/** The second piece of text on an item, used as a subtitle in the collapsed row. */
function subtitleOf(item: Record<string, unknown>, title: string) {
  for (const k of ["tagline", "will", "use", "body", "text", "description", "blurb", "href", "answer", "label"]) {
    const v = item[k];
    if (typeof v === "string" && v.trim() && !title.includes(v)) return v;
  }
  return "";
}

function Repeater({ f, path, doc, update, errors }: { f: Extract<FieldDef, { kind: "repeater" }>; path: Path; doc: Doc; update: Update; errors: Errors }) {
  const items = (getAt(doc, path) as Record<string, unknown>[]) ?? [];
  const [open, setOpen] = useState<number | null>(null);
  const err = errors[pathKey(path)];
  const here = pathKey(path);
  useEffect(() => {
    const onOpen = (e: Event) => {
      const key = (e as CustomEvent<string>).detail;
      const m = key.startsWith(`${here}.`) ? /^(\d+)/.exec(key.slice(here.length + 1)) : null;
      if (m) setOpen(Number(m[1]));
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [here]);
  const canAdd = !f.fixed && f.newItem && (!f.max || items.length < f.max);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j]!, next[i]!];
    update(path, next);
    setOpen(j);
  };
  return (
    <div className="space-y-2.5 sm:col-span-2" data-field={pathKey(path)} data-field-error={err ? "" : undefined}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-[0.8125rem] text-gray-700">
          {f.label}{" "}
          <span className="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-[0.6875rem] text-gray-500">
            {f.hideable ? `${items.filter((it) => !it.hidden).length} of ${items.length} shown` : items.length}
            {f.max && !f.fixed && !f.hideable ? ` / ${f.max}` : ""}
          </span>
        </span>
        {f.hint && <span className="text-xs text-gray-400">{f.hint}</span>}
      </div>
      {err && <p className="text-xs text-danger">{err}</p>}
      <ul className="space-y-2">
        {items.map((item, i) => {
          const itemPath = [...path, i];
          const hasErr = Object.keys(errors).some((k) => k.startsWith(`${pathKey(itemPath)}.`));
          const isOpen = open === i || hasErr;
          const title = f.itemTitle(item, i) || "Untitled";
          const sub = subtitleOf(item, title);
          const iconName = typeof item.icon === "string" && ICONS[item.icon] ? item.icon : null;
          const ItemIcon = iconName ? ICONS[iconName]! : null;
          return (
            <li
              key={i}
              data-field={pathKey(itemPath)}
              className={cn(
                "overflow-hidden rounded-xl border bg-surface transition-shadow",
                hasErr ? "border-danger/40" : isOpen ? "border-primary/30 shadow-soft" : "border-gray-200 hover:border-gray-300",
                f.hideable && Boolean(item.hidden) && "bg-gray-50/60",
              )}
            >
              <div className="flex items-center gap-2 px-3 py-2.5">
                <button type="button" onClick={() => setOpen(isOpen ? null : i)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-expanded={isOpen}>
                  {ItemIcon ? (
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-primary-soft text-primary-strong ring-1 ring-inset ring-primary/15">
                      <ItemIcon className="size-4" aria-hidden />
                    </span>
                  ) : (
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 font-mono text-xs text-gray-500">{pad(i + 1)}</span>
                  )}
                  <span className={cn("min-w-0 flex-1", f.hideable && Boolean(item.hidden) && "opacity-55")}>
                    <span className="block truncate text-sm text-gray-900">{title}</span>
                    {f.hideable && item.hidden ? (
                      <span className="block truncate text-xs text-gray-400">Hidden on the website</span>
                    ) : (
                      sub && <span className="block truncate text-xs text-gray-400">{sub}</span>
                    )}
                  </span>
                  {hasErr && <CircleAlert className="size-4 shrink-0 text-danger" aria-label="Needs attention" />}
                  <ChevronDown className={cn("size-4 shrink-0 text-gray-400 transition-transform", isOpen && "rotate-180")} aria-hidden />
                </button>
                {f.hideable && (
                  <MiniSwitch
                    on={!item.hidden}
                    onChange={(v) => update([...itemPath, "hidden"], v ? undefined : true)}
                    label={`Show ${title} on the website`}
                  />
                )}
                {!f.fixed && (
                  <span className="flex shrink-0 items-center">
                    <IconBtn label="Move up" onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp className="size-3.5" />
                    </IconBtn>
                    <IconBtn label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1}>
                      <ArrowDown className="size-3.5" />
                    </IconBtn>
                    <IconBtn
                      label="Remove"
                      danger
                      onClick={() => {
                        update(path, items.filter((_, k) => k !== i));
                        setOpen(null);
                      }}
                    >
                      <Trash2 className="size-3.5" />
                    </IconBtn>
                  </span>
                )}
              </div>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                    <div className="border-t border-gray-100 bg-gray-50/40 p-4 sm:p-5">
                      <Fields fields={f.fields} base={itemPath} doc={doc} update={update} errors={errors} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
      {canAdd && (
        <button
          type="button"
          onClick={() => {
            update(path, [...items, f.newItem!()]);
            setOpen(items.length);
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 px-3 py-2.5 text-sm text-primary-strong transition-colors hover:border-primary/50 hover:bg-primary/[0.05]"
        >
          <Plus className="size-4" aria-hidden /> {f.addLabel ?? `Add ${singular(f.label)}`}
        </button>
      )}
      {!f.fixed && f.max && items.length >= f.max && <p className="text-center text-xs text-gray-400">That&apos;s the maximum of {f.max}.</p>}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn("inline-flex size-7 items-center justify-center rounded-md text-gray-500 transition-colors disabled:opacity-30", danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-gray-100 hover:text-gray-900")}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Live preview                                                         */
/* ------------------------------------------------------------------ */

type Role = "eyebrow" | "heading" | "para" | "text" | "button" | "link" | "cards" | "chips" | "group" | "tag" | null;

/** How a field shows up on the website, guessed from its kind, key and label. */
function roleOf(f: FieldDef): Role {
  switch (f.kind) {
    case "text":
      if (f.accent || /^(title|headline|line\d|titleLead|titleWithJobs|titleNoJobs)$/.test(f.key)) return "heading";
      if (f.rows) return "para";
      if (/button/i.test(f.label)) return "button";
      if (/^(eyebrow|label)$/.test(f.key) || /small label/i.test(f.label)) return "eyebrow";
      return "text";
    case "link":
      return "link";
    case "repeater":
      return "cards";
    case "lines":
      return "chips";
    case "group":
      return "group";
    case "select":
      return "tag";
    default:
      return null;
  }
}

const str = (v: unknown) => (typeof v === "string" ? v : "");

function AccentText({ text }: { text: string }) {
  return (
    <>
      {accentParts(text).map((p, i) =>
        p.accent ? (
          <span key={i} className="text-gradient-primary">
            {p.text}
          </span>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * A small, live rendering of a section as it looks on the website, built from the form
 * definition. Every part is clickable and jumps to the field that edits it.
 */
function SectionPreview({ fields, base, doc, focus, onPick }: { fields: FieldDef[]; base: Path; doc: Doc; focus: string | null; onPick: (key: string) => void }) {
  if (!fields.some((f) => roleOf(f))) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-50/80">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5">
        <span className="inline-flex items-center gap-2 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-gray-400">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          Live preview
        </span>
        <span className="inline-flex items-center gap-1 text-[0.6875rem] text-gray-400">
          <MousePointerClick className="size-3.5" aria-hidden /> Click anything to edit it
        </span>
      </div>
      <div className="site-preview relative isolate m-1.5 mt-0 overflow-hidden rounded-xl border border-gray-200/70 bg-surface p-5 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 -z-10 size-64 rounded-full bg-glow-primary opacity-[0.18] blur-2xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(rgb(var(--gray-200))_1px,transparent_1px)] opacity-60 [background-size:16px_16px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
        />
        <PreviewBlocks fields={fields} base={base} doc={doc} focus={focus} onPick={onPick} depth={0} />
      </div>
    </div>
  );
}

type PreviewCtx = { doc: Doc; focus: string | null; onPick: (key: string) => void };

/** A clickable piece of the preview. */
function Pick({ k, ctx, className, children, block = false }: { k: string; ctx: PreviewCtx; className?: string; children: ReactNode; block?: boolean }) {
  const on = ctx.focus === k || Boolean(ctx.focus?.startsWith(`${k}.`));
  const Tag = block ? "div" : "span";
  return (
    <Tag
      role="button"
      tabIndex={0}
      title="Click to edit"
      onClick={(e) => {
        e.stopPropagation();
        ctx.onPick(k);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          ctx.onPick(k);
        }
      }}
      className={cn(
        "cursor-pointer rounded-lg outline-none transition-shadow duration-200 hover:shadow-[0_0_0_2px_rgb(var(--color-primary)/0.35)] focus-visible:shadow-[0_0_0_2px_rgb(var(--color-primary))]",
        on && "shadow-[0_0_0_2px_rgb(var(--color-primary))]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

function PreviewBlocks({ fields, base, depth, ...ctx }: { fields: FieldDef[]; base: Path; depth: number } & PreviewCtx) {
  const out: ReactNode[] = [];
  let links: FieldDef[] = [];
  const flushLinks = () => {
    if (!links.length) return;
    const group = links;
    links = [];
    out.push(
      <div key={`links-${group[0]!.key}`} className="mt-5 flex flex-wrap items-center gap-2.5">
        {group.map((f, n) => {
          const path = [...base, f.key];
          if (f.kind === "link") {
            const v = getAt(ctx.doc, path) as { label: string; href: string } | null;
            const primary = /main|primary/i.test(f.label) || (n === 0 && !/second/i.test(f.label));
            return (
              <Pick key={f.key} k={pathKey(path)} ctx={ctx} className="rounded-full">
                {v ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[0.8125rem] font-semibold",
                      primary ? "bg-gradient-primary text-white shadow-glow" : "border border-gray-200 bg-surface text-gray-900",
                    )}
                  >
                    {v.label || "Button"} <ArrowUpRight className="size-3.5" aria-hidden />
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-dashed border-gray-300 px-4 py-2 text-[0.8125rem] text-gray-400">{f.label} hidden</span>
                )}
              </Pick>
            );
          }
          return (
            <Pick key={f.key} k={pathKey(path)} ctx={ctx} className="rounded-full">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-surface px-4 py-2 text-[0.8125rem] font-semibold text-gray-900">
                {str(getAt(ctx.doc, path)) || f.label} <ArrowUpRight className="size-3.5" aria-hidden />
              </span>
            </Pick>
          );
        })}
      </div>,
    );
  };

  for (const f of fields) {
    const role = roleOf(f);
    if (!role) continue;
    const path = [...base, f.key];
    const k = pathKey(path);
    const v = getAt(ctx.doc, path);
    if (role === "link" || role === "button") {
      links.push(f);
      continue;
    }
    flushLinks();
    switch (role) {
      case "eyebrow":
        if (!str(v)) break;
        out.push(
          <Pick key={k} k={k} ctx={ctx} className="mb-3 inline-flex">
            <span className="inline-flex items-center gap-2 font-display text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-primary-strong">
              <span className="h-px w-5 bg-gradient-primary" aria-hidden />
              {str(v)}
            </span>
          </Pick>,
        );
        break;
      case "heading":
        out.push(
          <Pick key={k} k={k} ctx={ctx} block className="-mx-1 px-1">
            <span className={cn("block font-display font-semibold leading-[1.1] tracking-[-0.02em] text-gray-900", depth ? "text-lg" : "text-[1.75rem]")}>
              {str(v) ? <AccentText text={str(v)} /> : <span className="text-gray-300">{f.label}</span>}
            </span>
          </Pick>,
        );
        break;
      case "para":
        out.push(
          <Pick key={k} k={k} ctx={ctx} block className="-mx-1 mt-3 px-1">
            <span className={cn("line-clamp-4 block whitespace-pre-line leading-relaxed text-gray-500", depth ? "text-xs" : "text-sm")}>
              {str(v) || <span className="text-gray-300">{f.label}</span>}
            </span>
          </Pick>,
        );
        break;
      case "text":
        if (!str(v)) break;
        out.push(
          <Pick key={k} k={k} ctx={ctx} block className="-mx-1 mt-2 px-1">
            <span className={cn("block font-medium text-gray-900", depth ? "text-xs" : "text-sm")}>{str(v)}</span>
          </Pick>,
        );
        break;
      case "tag":
        if (f.kind !== "select") break;
        out.push(
          <Pick key={k} k={k} ctx={ctx} className="mr-1.5 mt-2 inline-flex rounded-full">
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-[0.6875rem] text-gray-600">
              {f.label}: <span className="font-semibold text-gray-900">{f.options.find((o) => o.value === v)?.label ?? str(v)}</span>
            </span>
          </Pick>,
        );
        break;
      case "chips": {
        const arr = ((v as string[]) ?? []).filter(Boolean);
        out.push(
          <Pick key={k} k={k} ctx={ctx} block className="-mx-1 mt-3 px-1 py-0.5">
            <span className="flex flex-wrap gap-1.5">
              {arr.slice(0, 8).map((x, n) => (
                <span key={n} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-surface px-2.5 py-1 text-[0.6875rem] text-gray-700">
                  <span className="size-1 rounded-full bg-gradient-primary" aria-hidden />
                  {x}
                </span>
              ))}
              {arr.length > 8 && <span className="px-1 py-1 text-[0.6875rem] text-gray-400">+{arr.length - 8} more</span>}
              {!arr.length && <span className="text-xs text-gray-300">{f.label}</span>}
            </span>
          </Pick>,
        );
        break;
      }
      case "group":
        if (f.kind !== "group") break;
        out.push(
          <Pick key={k} k={k} ctx={ctx} block className="mt-4 rounded-xl border border-dashed border-gray-200 p-3">
            <span className="mb-1.5 block font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-gray-400">{f.label}</span>
            <PreviewBlocks fields={f.fields} base={path} depth={depth + 1} {...ctx} />
          </Pick>,
        );
        break;
      case "cards":
        if (f.kind !== "repeater") break;
        out.push(<PreviewCards key={k} f={f} path={path} depth={depth} ctx={ctx} />);
        break;
    }
  }
  flushLinks();
  return <>{out}</>;
}

function PreviewCards({ f, path, depth, ctx }: { f: Extract<FieldDef, { kind: "repeater" }>; path: Path; depth: number; ctx: PreviewCtx }) {
  const items = (getAt(ctx.doc, path) as Record<string, unknown>[]) ?? [];
  const keys = f.fields.map((x) => x.key);
  const isStats = keys.includes("value") && keys.includes("label") && keys.length <= 3;
  const isLinks = keys.includes("href") && keys.includes("label") && keys.length <= 3;
  const shown = items.slice(0, 6);
  const more = items.length - shown.length;

  if (isStats)
    return (
      <div className="mt-5 grid grid-cols-3 gap-2 border-t border-gray-100 pt-4">
        {shown.map((it, i) => (
          <Pick key={i} k={pathKey([...path, i])} ctx={ctx} block className="px-1 py-0.5">
            <span className="block truncate font-display text-base font-semibold text-gray-900">{str(it.value)}</span>
            <span className="block truncate text-[0.6875rem] text-gray-500">{str(it.label)}</span>
          </Pick>
        ))}
      </div>
    );

  if (isLinks)
    return (
      <div className="mt-3">
        <span className="mb-1.5 block font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-gray-400">{f.label}</span>
        <div className="flex flex-wrap gap-1.5">
          {items.map((it, i) => (
            <Pick key={i} k={pathKey([...path, i])} ctx={ctx} className="rounded-full">
              <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700">{str(it.label) || "Link"}</span>
            </Pick>
          ))}
        </div>
      </div>
    );

  return (
    <div className="mt-5">
      <span className="mb-2 flex items-center justify-between font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-gray-400">
        {f.label}
        <span>{items.length}</span>
      </span>
      <div className={cn("grid gap-2", depth ? "grid-cols-1" : "grid-cols-2")}>
        {shown.map((it, i) => {
          const title = f.itemTitle(it, i) || "Untitled";
          const sub = subtitleOf(it, title);
          const I = typeof it.icon === "string" && ICONS[it.icon] ? ICONS[it.icon]! : null;
          const counts = f.fields
            .filter((x) => x.kind === "repeater" || x.kind === "lines")
            .map((x) => ({ label: x.label, n: Array.isArray(it[x.key]) ? (it[x.key] as unknown[]).length : 0 }))
            .filter((c) => c.n);
          return (
            <Pick key={i} k={pathKey([...path, i])} ctx={ctx} block className="rounded-xl">
              <span className="flex h-full flex-col rounded-xl border border-gray-200/80 bg-surface p-3 shadow-[0_8px_20px_-16px_rgba(15,23,42,0.4)]">
                <span className="flex items-center gap-2">
                  {I ? (
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-primary-soft text-primary-strong ring-1 ring-inset ring-primary/15">
                      <I className="size-3.5" aria-hidden />
                    </span>
                  ) : (
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gray-100 font-mono text-[0.625rem] text-gray-500">{pad(i + 1)}</span>
                  )}
                  <span className="min-w-0 truncate font-display text-[0.8125rem] font-semibold text-gray-900">{title}</span>
                </span>
                {sub && <span className="mt-1.5 line-clamp-2 text-[0.6875rem] leading-snug text-gray-500">{sub}</span>}
                {counts.length > 0 && (
                  <span className="mt-2 flex flex-wrap gap-1">
                    {counts.map((c) => (
                      <span key={c.label} className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[0.5625rem] text-gray-500">
                        {c.n} {c.label.toLowerCase()}
                      </span>
                    ))}
                  </span>
                )}
              </span>
            </Pick>
          );
        })}
        {more > 0 && (
          <Pick k={pathKey(path)} ctx={ctx} block className="rounded-xl">
            <span className="flex h-full min-h-[3.5rem] items-center justify-center rounded-xl border border-dashed border-gray-200 text-xs text-gray-400">+{more} more</span>
          </Pick>
        )}
        {!items.length && <span className="col-span-full rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-gray-400">No {f.label.toLowerCase()} yet</span>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Outline sketch                                                       */
/* ------------------------------------------------------------------ */

/** A tiny wireframe of a section for the page outline. */
function Sketch({ fields, on }: { fields: FieldDef[]; on: boolean }) {
  const roles = fields.map(roleOf).filter(Boolean) as Exclude<Role, null>[];
  const parts: ReactNode[] = [];
  const seen = new Set<string>();
  const bar = on ? "bg-primary/45" : "bg-gray-300/80";
  const soft = on ? "bg-primary/20" : "bg-gray-200/80";
  for (const r of roles) {
    if (parts.length >= 5) break;
    const key = r === "link" || r === "button" ? "links" : r === "heading" ? "heading" : r === "para" || r === "text" ? "para" : r;
    if (seen.has(key)) continue;
    seen.add(key);
    if (r === "eyebrow") parts.push(<span key={key} className={cn("h-0.5 w-1/4 rounded-full", bar)} />);
    else if (r === "heading") parts.push(<span key={key} className={cn("h-1.5 w-4/5 rounded-full", bar)} />);
    else if (r === "para" || r === "text") parts.push(<span key={key} className={cn("h-1 w-3/5 rounded-full", soft)} />);
    else if (r === "link" || r === "button")
      parts.push(
        <span key={key} className="flex gap-1">
          <span className={cn("h-1.5 w-5 rounded-full", on ? "bg-gradient-primary" : "bg-gray-300")} />
          <span className={cn("h-1.5 w-4 rounded-full border", on ? "border-primary/40" : "border-gray-300")} />
        </span>,
      );
    else if (r === "cards")
      parts.push(
        <span key={key} className="flex gap-1">
          {[0, 1, 2].map((n) => (
            <span key={n} className={cn("size-2.5 rounded-[3px] border", on ? "border-primary/40 bg-primary/10" : "border-gray-200 bg-gray-100")} />
          ))}
        </span>,
      );
    else if (r === "chips")
      parts.push(
        <span key={key} className="flex gap-1">
          {[0, 1, 2, 3].map((n) => (
            <span key={n} className={cn("h-1 w-3 rounded-full", soft)} />
          ))}
        </span>,
      );
  }
  return (
    <span aria-hidden className="mt-1.5 flex flex-col gap-1">
      {parts}
    </span>
  );
}
