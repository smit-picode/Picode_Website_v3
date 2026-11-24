"use client";

import { useEffect, useRef, useState, useTransition, type MutableRefObject, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ExternalLink, Hash, List, ListOrdered, Loader2, Mail, MapPin, Pilcrow, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { resetLegalContentAction, saveLegalContentAction, type ServicesSaveState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import type { LegalDocument } from "@/lib/content/legal";
import { LEGAL_KEYS, LEGAL_LABEL, LEGAL_PATH, type LegalKey } from "@/lib/content/legal-schema";
import { cn } from "@/lib/utils";

/* Editor state: a block is a paragraph, or a bullet list edited one item per line. */
type EBlock = { kind: "p" | "list"; text: string };
type ESection = { id: string; title: string; body: EBlock[] };
type EDoc = Omit<LegalDocument, "sections"> & { sections: ESection[] };

const toEditor = (d: LegalDocument): EDoc => ({
  ...d,
  highlights: d.highlights.map((h) => ({ ...h })),
  sections: d.sections.map((s) => ({
    id: s.id,
    title: s.title,
    body: s.body.map((b): EBlock => (typeof b === "string" ? { kind: "p", text: b } : { kind: "list", text: b.list.join("\n") })),
  })),
});

/** Trim and drop empty paragraphs / list lines before saving. */
function toDocument(d: EDoc): LegalDocument {
  // Section ids (the #anchor links) are managed automatically: existing sections keep theirs
  // so old links never break; new ones are made from the title and kept unique.
  const used = new Set(d.sections.map((s) => s.id).filter(Boolean));
  const idFor = (s: ESection) => {
    if (s.id) return s.id;
    const base = slug(s.title) || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  };
  return {
    ...d,
    highlights: d.highlights.filter((h) => h.title.trim() || h.text.trim()),
    sections: d.sections.map((s) => ({
      id: idFor(s),
      title: s.title,
      body: s.body.flatMap((b): LegalDocument["sections"][number]["body"] => {
        if (b.kind === "p") return b.text.trim() ? [b.text.trim()] : [];
        const list = b.text.split("\n").map((x) => x.trim()).filter(Boolean);
        return list.length ? [{ list }] : [];
      }),
    })),
  };
}

const today = () => new Date().toISOString().slice(0, 10);
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/* ---------- small helpers (kept local so other admin editors stay untouched) ---------- */

const inputCls =
  "block w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary";

function Field({ label, hint, children, wide }: { label: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={cn("block space-y-1", wide && "sm:col-span-2")}>
      <span className="block text-xs font-semibold text-gray-700">{label}</span>
      {children}
      {hint && <span className="block text-[0.6875rem] text-gray-400">{hint}</span>}
    </label>
  );
}

function move<T>(list: T[], i: number, d: -1 | 1) {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const out = [...list];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}
const setAt = <T,>(list: T[], i: number, item: T) => list.map((x, k) => (k === i ? item : x));

function IconBtn({ onClick, disabled, label, danger, children }: { onClick: () => void; disabled?: boolean; label: string; danger?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn("rounded-lg p-2 text-gray-500 disabled:opacity-30", danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-gray-100")}
    >
      {children}
    </button>
  );
}

/* ---------- Sections: a table of contents + the selected section, laid out like the page ---------- */

const words = (s: ESection) => s.body.reduce((n, b) => n + (b.text.trim() ? b.text.trim().split(/\s+/).length : 0), 0);
const pad2 = (n: number) => String(n).padStart(2, "0");

function sectionMeta(s: ESection) {
  const paras = s.body.filter((b) => b.kind === "p").length;
  const lists = s.body.filter((b) => b.kind === "list").length;
  const parts = [paras && `${paras} ${paras === 1 ? "paragraph" : "paragraphs"}`, lists && `${lists} ${lists === 1 ? "list" : "lists"}`].filter(Boolean);
  return `${parts.join(" · ") || "Empty"} · ${words(s)} words`;
}

/** The text field (and how to change its value) the cursor was last in, for the insert buttons. */
type Caret = { el: HTMLInputElement | HTMLTextAreaElement; set: (v: string) => void } | null;

function SectionsWorkspace({ docKey, sections, onChange }: { docKey: LegalKey; sections: ESection[]; onChange: (s: ESection[]) => void }) {
  const [sel, setSel] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const caret = useRef<Caret>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const i = Math.min(sel, sections.length - 1);
  const cur = sections[i]!;

  const select = (n: number) => {
    setSel(n);
    setConfirmDelete(false);
  };
  const moveSection = (n: number, d: -1 | 1) => {
    onChange(move(sections, n, d));
    if (n === i) setSel(Math.max(0, Math.min(sections.length - 1, n + d)));
    else if (n + d === i) setSel(n);
  };
  const add = () => {
    onChange([...sections, { id: "", title: "New section", body: [{ kind: "p", text: "" }] }]);
    select(sections.length);
    window.setTimeout(() => titleRef.current?.select(), 50);
  };
  const remove = () => {
    onChange(sections.filter((_, k) => k !== i));
    select(Math.max(0, i - 1));
  };
  const setCur = (s: ESection) => onChange(setAt(sections, i, s));

  const insert = (token: string) => {
    const c = caret.current;
    if (!c || !c.el.isConnected) return;
    const { el } = c;
    const a = el.selectionStart ?? el.value.length;
    const b = el.selectionEnd ?? a;
    const before = el.value.slice(0, a);
    const glue = before && !/\s$/.test(before) ? " " : "";
    c.set(`${before}${glue}${token}${el.value.slice(b)}`);
    const pos = a + glue.length + token.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-display text-lg text-gray-900">Sections</p>
          <p className="text-sm text-gray-500">The full text, in the order it appears on {LEGAL_PATH[docKey]}. Pick a section on the left to edit it.</p>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[19rem_minmax(0,1fr)]">
        {/* Contents */}
        <aside className="overflow-hidden rounded-2xl border border-gray-200/80 bg-surface shadow-soft lg:sticky lg:top-40">
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <span className="inline-flex items-center gap-2 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-gray-400">
              <ListOrdered className="size-3.5" aria-hidden /> Contents
            </span>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[0.6875rem] text-gray-500">{sections.length}</span>
          </div>
          <ol className="max-h-[min(60vh,36rem)] space-y-0.5 overflow-y-auto p-2" data-lenis-prevent>
            {sections.map((s, n) => {
              const on = n === i;
              return (
                <li key={n} className="group relative">
                  <button
                    type="button"
                    onClick={() => select(n)}
                    aria-current={on ? "true" : undefined}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 pr-14 text-left transition-colors",
                      on ? "bg-primary/[0.08] ring-1 ring-inset ring-primary/30" : "hover:bg-gray-50",
                    )}
                  >
                    <span className={cn("mt-0.5 font-mono text-[0.6875rem] tabular-nums", on ? "text-primary-strong" : "text-gray-400")}>{pad2(n + 1)}</span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-sm", on ? "text-gray-900" : "text-gray-700")}>{s.title || "Untitled section"}</span>
                      <span className="mt-0.5 block truncate text-[0.6875rem] text-gray-400">{sectionMeta(s)}</span>
                    </span>
                  </button>
                  <span className="absolute right-1.5 top-1/2 flex -translate-y-1/2 flex-col opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                    <button type="button" onClick={() => moveSection(n, -1)} disabled={n === 0} aria-label={`Move “${s.title}” up`} className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30">
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button type="button" onClick={() => moveSection(n, 1)} disabled={n === sections.length - 1} aria-label={`Move “${s.title}” down`} className="rounded p-0.5 text-gray-400 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30">
                      <ArrowDown className="size-3.5" />
                    </button>
                  </span>
                </li>
              );
            })}
          </ol>
          {sections.length < 30 && (
            <div className="border-t border-gray-100 p-2">
              <button type="button" onClick={add} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-gray-300 px-3 py-2.5 text-sm text-primary-strong transition-colors hover:border-primary/50 hover:bg-primary/[0.05]">
                <Plus className="size-4" aria-hidden /> Add section
              </button>
            </div>
          )}
        </aside>

        {/* The selected section, styled like the page */}
        <article className="min-w-0 overflow-hidden rounded-2xl border border-gray-200/80 bg-surface shadow-soft">
          <header className="flex flex-wrap items-center gap-3 border-b border-gray-100 bg-gray-50/60 px-4 py-2.5 sm:px-5">
            <span className="text-xs text-gray-500">
              Section <span className="text-gray-900">{i + 1}</span> of {sections.length}
            </span>
            <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-surface px-2.5 py-1 font-mono text-[0.6875rem] text-gray-500 ring-1 ring-inset ring-gray-200" title="Link straight to this section">
              <Hash className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{cur.id ? `${LEGAL_PATH[docKey]}#${cur.id}` : "link is made from the title when you save"}</span>
            </span>
            <span className="ml-auto flex items-center gap-1">
              <IconBtn onClick={() => select(i - 1)} disabled={i === 0} label="Previous section">
                <ChevronLeft className="size-4" />
              </IconBtn>
              <IconBtn onClick={() => select(i + 1)} disabled={i === sections.length - 1} label="Next section">
                <ChevronRight className="size-4" />
              </IconBtn>
              {confirmDelete ? (
                <span className="ml-1 flex items-center gap-1">
                  <button type="button" onClick={remove} className="rounded-lg bg-danger px-2.5 py-1.5 text-xs font-semibold text-white">
                    Delete section
                  </button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg px-2 py-1.5 text-xs text-gray-500 hover:bg-gray-100">
                    Cancel
                  </button>
                </span>
              ) : (
                sections.length > 1 && (
                  <IconBtn onClick={() => setConfirmDelete(true)} label="Delete section" danger>
                    <Trash2 className="size-4" />
                  </IconBtn>
                )
              )}
            </span>
          </header>

          <div className="mx-auto max-w-3xl px-5 py-8 sm:px-10 sm:py-10">
            {/* Title, numbered like on the page */}
            <div className="flex items-baseline gap-4">
              <span className="font-mono text-sm tabular-nums text-secondary-strong">{pad2(i + 1)}</span>
              <input
                ref={titleRef}
                aria-label="Section title"
                value={cur.title}
                placeholder="Section title"
                onChange={(e) => setCur({ ...cur, title: e.target.value })}
                className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 font-display text-2xl text-gray-900 placeholder:text-gray-300 hover:border-gray-200 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Body */}
            <div className="mt-6 sm:pl-10">
              <InsertBar onAdd={(kind) => setCur({ ...cur, body: [{ kind, text: "" }, ...cur.body] })} />
              {cur.body.map((b, n) => (
                <div key={`${i}-${n}`}>
                  <BlockEditor
                    block={b}
                    first={n === 0}
                    last={n === cur.body.length - 1}
                    onChange={(nb) => setCur({ ...cur, body: setAt(cur.body, n, nb) })}
                    onMove={(d) => setCur({ ...cur, body: move(cur.body, n, d) })}
                    onRemove={() => setCur({ ...cur, body: cur.body.filter((_, k) => k !== n) })}
                    caret={caret}
                  />
                  <InsertBar onAdd={(kind) => setCur({ ...cur, body: [...cur.body.slice(0, n + 1), { kind, text: "" }, ...cur.body.slice(n + 1)] })} />
                </div>
              ))}
              {!cur.body.length && <p className="py-6 text-center text-sm text-gray-400">This section is empty. Use the + above to add a paragraph or a list.</p>}
            </div>
          </div>

          {/* Insert placeholders */}
          <footer className="flex flex-wrap items-center gap-2 border-t border-gray-100 bg-gray-50/60 px-4 py-3 sm:px-5">
            <span className="mr-1 text-xs text-gray-500">Insert at the cursor:</span>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert("{email}")} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-surface px-3 py-1.5 text-xs text-gray-700 transition-colors hover:border-primary/40 hover:text-primary-strong">
              <Mail className="size-3.5" aria-hidden /> Contact email
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert("{address}")} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-surface px-3 py-1.5 text-xs text-gray-700 transition-colors hover:border-primary/40 hover:text-primary-strong">
              <MapPin className="size-3.5" aria-hidden /> Office address
            </button>
            <span className="text-[0.6875rem] text-gray-400 sm:ml-auto">
              <code className="rounded bg-surface px-1 ring-1 ring-gray-200">{"{email}"}</code> becomes a link to your contact email,{" "}
              <code className="rounded bg-surface px-1 ring-1 ring-gray-200">{"{address}"}</code> your headquarters address.
            </span>
          </footer>
        </article>
      </div>
    </div>
  );
}

/** A thin divider that reveals "add paragraph / add list" on hover. */
function InsertBar({ onAdd }: { onAdd: (kind: EBlock["kind"]) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="group/ins relative flex h-6 items-center" onMouseLeave={() => setOpen(false)}>
      <span className="h-px flex-1 bg-transparent transition-colors group-hover/ins:bg-primary/25" />
      {open ? (
        <span className="mx-2 flex items-center gap-1 rounded-full border border-gray-200 bg-surface p-0.5 shadow-soft">
          <button type="button" onClick={() => (setOpen(false), onAdd("p"))} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-gray-700 hover:bg-primary/10 hover:text-primary-strong">
            <Pilcrow className="size-3.5" aria-hidden /> Paragraph
          </button>
          <button type="button" onClick={() => (setOpen(false), onAdd("list"))} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-gray-700 hover:bg-primary/10 hover:text-primary-strong">
            <List className="size-3.5" aria-hidden /> Bullet list
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Add a paragraph or list here"
          className="mx-2 flex size-6 items-center justify-center rounded-full border border-gray-200 bg-surface text-gray-400 opacity-0 shadow-soft transition-all focus:opacity-100 group-hover/ins:opacity-100 hover:border-primary/40 hover:text-primary-strong"
        >
          <Plus className="size-3.5" aria-hidden />
        </button>
      )}
      <span className="h-px flex-1 bg-transparent transition-colors group-hover/ins:bg-primary/25" />
    </div>
  );
}

function BlockEditor({
  block,
  first,
  last,
  onChange,
  onMove,
  onRemove,
  caret,
}: {
  block: EBlock;
  first: boolean;
  last: boolean;
  onChange: (b: EBlock) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
  caret: MutableRefObject<Caret>;
}) {
  const items = block.text.split("\n");
  const itemRefs = useRef<(HTMLInputElement | null)[]>([]);
  const focusItem = (n: number) => requestAnimationFrame(() => itemRefs.current[n]?.focus());
  const setItems = (next: string[]) => onChange({ ...block, text: next.join("\n") });

  return (
    <div className="group/block relative rounded-xl px-3 py-2 transition-colors focus-within:bg-gray-50/80 hover:bg-gray-50/80">
      {/* hover toolbar */}
      <div className="absolute -top-3 right-2 z-10 flex items-center gap-0.5 rounded-full border border-gray-200 bg-surface p-0.5 opacity-0 shadow-soft transition-opacity focus-within:opacity-100 group-hover/block:opacity-100">
        <button
          type="button"
          onClick={() => onChange({ ...block, kind: "p" })}
          aria-pressed={block.kind === "p"}
          title="Paragraph"
          className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.6875rem]", block.kind === "p" ? "bg-primary/10 text-primary-strong" : "text-gray-500 hover:text-gray-900")}
        >
          <Pilcrow className="size-3" aria-hidden /> Paragraph
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...block, kind: "list" })}
          aria-pressed={block.kind === "list"}
          title="Bullet list"
          className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.6875rem]", block.kind === "list" ? "bg-primary/10 text-primary-strong" : "text-gray-500 hover:text-gray-900")}
        >
          <List className="size-3" aria-hidden /> List
        </button>
        <span className="mx-0.5 h-4 w-px bg-gray-200" aria-hidden />
        <IconBtn onClick={() => onMove(-1)} disabled={first} label="Move block up">
          <ArrowUp className="size-3.5" />
        </IconBtn>
        <IconBtn onClick={() => onMove(1)} disabled={last} label="Move block down">
          <ArrowDown className="size-3.5" />
        </IconBtn>
        <IconBtn onClick={onRemove} label="Remove block" danger>
          <Trash2 className="size-3.5" />
        </IconBtn>
      </div>

      {block.kind === "p" ? (
        <GrowText
          value={block.text}
          onChange={(v) => onChange({ ...block, text: v })}
          onFocusEl={(el) => (caret.current = { el, set: (v) => onChange({ ...block, text: v }) })}
        />
      ) : (
        <ul className="space-y-1.5">
          {items.map((item, n) => (
            <li key={n} className="relative flex items-center gap-3 pl-1">
              <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-gradient-primary" />
              <input
                ref={(el) => {
                  itemRefs.current[n] = el;
                }}
                aria-label={`Bullet ${n + 1}`}
                value={item}
                placeholder="List item…"
                onFocus={(e) => (caret.current = { el: e.currentTarget, set: (v) => setItems(items.map((x, k) => (k === n ? v : x))) })}
                onChange={(e) => setItems(items.map((x, k) => (k === n ? e.target.value : x)))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setItems([...items.slice(0, n + 1), "", ...items.slice(n + 1)]);
                    focusItem(n + 1);
                  } else if (e.key === "Backspace" && !item && items.length > 1) {
                    e.preventDefault();
                    setItems(items.filter((_, k) => k !== n));
                    focusItem(Math.max(0, n - 1));
                  }
                }}
                className="min-w-0 flex-1 bg-transparent py-1 text-[0.9375rem] leading-relaxed text-gray-700 placeholder:text-gray-300 focus:outline-none"
              />
            </li>
          ))}
          <li className="pl-1">
            <button
              type="button"
              onClick={() => {
                setItems([...items, ""]);
                focusItem(items.length);
              }}
              className="inline-flex items-center gap-1 rounded-md py-0.5 text-xs text-primary-strong opacity-70 hover:underline hover:opacity-100"
            >
              <Plus className="size-3" aria-hidden /> Add bullet <span className="text-gray-400">(or press Enter)</span>
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

/** A borderless paragraph that grows with its text. */
function GrowText({ value, onChange, onFocusEl }: { value: string; onChange: (v: string) => void; onFocusEl: (el: HTMLTextAreaElement) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      aria-label="Paragraph"
      value={value}
      placeholder="Write a paragraph…"
      onFocus={(e) => onFocusEl(e.currentTarget)}
      onChange={(e) => onChange(e.target.value)}
      className="block w-full resize-none overflow-hidden bg-transparent text-[0.9375rem] leading-relaxed text-gray-700 placeholder:text-gray-300 focus:outline-none"
    />
  );
}

function DocEditor({ docKey, initial }: { docKey: LegalKey; initial: LegalDocument }) {
  const [d, setD] = useState<EDoc>(() => toEditor(initial));
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<ServicesSaveState>({});
  const [pending, start] = useTransition();
  const [confirmReset, setConfirmReset] = useState(false);
  const dateTouched = useRef(false);

  const update = (patch: Partial<EDoc>) => {
    setD((p) => ({ ...p, ...patch }));
    setDirty(true);
    setState({});
  };

  const save = () =>
    start(async () => {
      // Unless the date was set by hand, stamp the save date as "Last updated".
      const doc = toDocument(dateTouched.current ? d : { ...d, updated: today() });
      const r = await saveLegalContentAction(docKey, JSON.stringify(doc));
      setState(r);
      if (r.ok) {
        setD(toEditor(doc));
        setDirty(false);
        dateTouched.current = false;
      }
    });

  const reset = () =>
    start(async () => {
      const r = await resetLegalContentAction(docKey);
      setState(r);
      setConfirmReset(false);
      if (r.ok) window.location.reload();
    });

  return (
    <div className="space-y-6">
      <div className="sticky top-20 z-20 flex flex-wrap items-center gap-3 rounded-2xl border border-gray-100 bg-surface/95 p-3 shadow-soft backdrop-blur">
        <p className="px-1 text-sm text-gray-500">
          {d.sections.length} sections · last updated <span className="font-medium text-gray-700">{d.updated}</span>
        </p>
        <div className="ml-auto flex items-center gap-2">
          <a href={LEGAL_PATH[docKey]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100">
            View page <ExternalLink className="size-3.5" aria-hidden />
          </a>
          <Button onClick={save} disabled={pending || !dirty} leftIcon={pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}>
            {pending ? "Saving…" : dirty ? "Save changes" : "Saved"}
          </Button>
        </div>
      </div>

      {(state.error || state.message) && (
        <div role="status" className={cn("rounded-xl border p-4 text-sm", state.ok ? "border-success/30 bg-success/[0.05] text-success" : "border-danger/30 bg-danger/[0.05] text-danger")}>
          {state.error ?? state.message}
          {state.issues && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">
              {state.issues.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Header */}
      <div className="grid gap-4 rounded-2xl border border-gray-100 bg-surface p-5 shadow-soft sm:grid-cols-2">
        <Field label="Title">
          <input className={inputCls} value={d.title} onChange={(e) => update({ title: e.target.value })} />
        </Field>
        <Field label="Eyebrow" hint="Small label above the title">
          <input className={inputCls} value={d.eyebrow} onChange={(e) => update({ eyebrow: e.target.value })} />
        </Field>
        <Field label="Summary" wide>
          <textarea className={cn(inputCls, "resize-y")} rows={3} value={d.summary} onChange={(e) => update({ summary: e.target.value })} />
        </Field>
        <Field label="Last updated" hint="Set automatically to today's date when you save, unless you change it here.">
          <input
            type="date"
            className={inputCls}
            value={d.updated}
            onChange={(e) => {
              dateTouched.current = true;
              update({ updated: e.target.value });
            }}
          />
        </Field>
      </div>

      {/* Highlights */}
      <div className="space-y-2 rounded-2xl border border-gray-100 bg-surface p-5 shadow-soft">
        <p className="text-sm font-semibold text-gray-900">At a glance</p>
        <p className="text-xs text-gray-500">Short cards shown above the full text (up to 6).</p>
        {d.highlights.map((h, i) => (
          <div key={i} className="flex items-start gap-2 rounded-xl bg-gray-50 p-3">
            <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
              <input className={inputCls} placeholder="Title" value={h.title} onChange={(e) => update({ highlights: setAt(d.highlights, i, { ...h, title: e.target.value }) })} />
              <textarea className={cn(inputCls, "resize-y")} rows={2} placeholder="Text" value={h.text} onChange={(e) => update({ highlights: setAt(d.highlights, i, { ...h, text: e.target.value }) })} />
            </div>
            <div className="flex flex-col">
              <button type="button" onClick={() => update({ highlights: move(d.highlights, i, -1) })} disabled={i === 0} className="rounded p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" aria-label="Move up">
                <ArrowUp className="size-3.5" />
              </button>
              <button type="button" onClick={() => update({ highlights: move(d.highlights, i, 1) })} disabled={i === d.highlights.length - 1} className="rounded p-1 text-gray-400 hover:text-gray-700 disabled:opacity-30" aria-label="Move down">
                <ArrowDown className="size-3.5" />
              </button>
              <button type="button" onClick={() => update({ highlights: d.highlights.filter((_, k) => k !== i) })} className="rounded p-1 text-gray-400 hover:text-danger" aria-label="Remove">
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        {d.highlights.length < 6 && (
          <button type="button" onClick={() => update({ highlights: [...d.highlights, { title: "", text: "" }] })} className="inline-flex items-center gap-1 text-xs font-semibold text-primary-strong hover:underline">
            <Plus className="size-3.5" aria-hidden /> Add
          </button>
        )}
      </div>

      {/* Sections */}
      <SectionsWorkspace docKey={docKey} sections={d.sections} onChange={(sections) => update({ sections })} />

      {/* Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-gray-200 p-4">
        <p className="text-sm text-gray-500">Want the original text back? This replaces everything above with the built-in {LEGAL_LABEL[docKey]}.</p>
        {confirmReset ? (
          <span className="flex items-center gap-2">
            <button type="button" onClick={reset} disabled={pending} className="rounded-lg bg-danger px-3 py-1.5 text-sm font-semibold text-white">
              Yes, restore original
            </button>
            <button type="button" onClick={() => setConfirmReset(false)} className="rounded-lg px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100">
              Cancel
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100">
            <RotateCcw className="size-4" aria-hidden /> Restore original
          </button>
        )}
      </div>
    </div>
  );
}

export function LegalEditor({ docs }: { docs: Record<LegalKey, LegalDocument> }) {
  const [tab, setTab] = useState<LegalKey>("privacy");
  return (
    <div className="space-y-6">
      <div className="flex gap-1">
        {LEGAL_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={cn("rounded-lg px-3 py-1.5 text-sm font-medium", tab === k ? "bg-gradient-primary text-white shadow-soft" : "text-gray-600 hover:bg-gray-100")}
          >
            {LEGAL_LABEL[k]}
          </button>
        ))}
      </div>
      {/* Keyed so each page keeps its own unsaved edits when switching tabs. */}
      {LEGAL_KEYS.map((k) => (
        <div key={k} hidden={tab !== k}>
          <DocEditor docKey={k} initial={docs[k]} />
        </div>
      ))}
    </div>
  );
}
