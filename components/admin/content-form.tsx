"use client";

import { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, CheckCircle2, ChevronDown, ExternalLink, Loader2, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ICON_NAMES, iconByName } from "@/lib/content/icon-registry";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Field descriptions                                                   */
/* ------------------------------------------------------------------ */

type Base = { key: string; label: string; hint?: string; wide?: boolean };
export type FieldDef =
  | (Base & { kind: "text"; placeholder?: string; rows?: number })
  | (Base & { kind: "icon" })
  | (Base & { kind: "select"; options: { value: string; label: string }[] })
  | (Base & { kind: "lines"; rows?: number })
  | (Base & { kind: "date" })
  | (Base & { kind: "levels"; labels: string[]; max: number })
  | (Base & { kind: "link"; optional?: boolean })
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
    });

/** A page form: top-level sections, each a group of fields. */
export type PageFormDef = { sections: { key: string | null; title: string; description?: string; fields: FieldDef[] }[] };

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
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [confirmReset, setConfirmReset] = useState(false);
  const dirty = useMemo(() => JSON.stringify(doc) !== saved, [doc, saved]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const update = (path: Path, value: unknown) => {
    setDoc((d) => setAt(d, path, value));
    setStatus(null);
  };

  const save = () =>
    start(async () => {
      const r = await onSave(doc);
      if (r.ok) {
        setSaved(JSON.stringify(doc));
        setErrors({});
        setStatus({ tone: "ok", text: r.message });
      } else {
        setErrors(r.fieldErrors ?? {});
        setStatus({ tone: "error", text: r.error });
        // Bring the first problem into view.
        window.setTimeout(() => document.querySelector("[data-field-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      }
    });

  const reset = () =>
    start(async () => {
      setConfirmReset(false);
      const r = await onReset();
      if (r.ok && r.doc) {
        setDoc(r.doc);
        setSaved(JSON.stringify(r.doc));
        setErrors({});
        setStatus({ tone: "ok", text: r.message });
      } else if (!r.ok) setStatus({ tone: "error", text: r.error });
    });

  return (
    <div>
      {/* Sticky action bar */}
      <div className="sticky top-20 z-20 -mx-2 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-surface/90 px-4 py-3 shadow-soft backdrop-blur-xl">
        <AnimatePresence mode="wait">
          <motion.p
            key={status?.text ?? (dirty ? "dirty" : "clean")}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
            className={cn(
              "inline-flex items-center gap-1.5 text-sm font-medium",
              status?.tone === "error" ? "text-danger" : status?.tone === "ok" ? "text-success" : dirty ? "text-amber-600 dark:text-amber-300" : "text-gray-500",
            )}
          >
            {status?.tone === "ok" && <CheckCircle2 className="size-4" aria-hidden />}
            {status?.text ?? (dirty ? "Unsaved changes" : "Everything is saved")}
          </motion.p>
        </AnimatePresence>
        <div className="flex flex-wrap items-center gap-2">
          <a href={viewHref} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900">
            View page <ExternalLink className="size-3.5" aria-hidden />
          </a>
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
        {def.sections.map((section, i) => {
          const base: Path = section.key ? [section.key] : [];
          return (
            <Card key={section.title} title={section.title} description={section.description} defaultOpen={i === 0 || def.sections.length <= 3} hasError={Object.keys(errors).some((k) => !section.key || k.startsWith(`${section.key}.`) || k === section.key)}>
              <Fields fields={section.fields} base={base} doc={doc} update={update} errors={errors} />
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Card({ title, description, defaultOpen, hasError, children }: { title: string; description?: string; defaultOpen?: boolean; hasError?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  useEffect(() => {
    if (hasError) setOpen(true);
  }, [hasError]);
  return (
    <section className={cn("rounded-2xl border bg-surface shadow-soft", hasError ? "border-danger/40" : "border-gray-200/80")}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left">
        <span>
          <span className="block font-display text-lg font-semibold text-gray-900">{title}</span>
          {description && <span className="mt-0.5 block text-sm text-gray-500">{description}</span>}
        </span>
        <ChevronDown className={cn("size-5 shrink-0 text-gray-400 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="border-t border-gray-100 px-6 py-6">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Fields                                                               */
/* ------------------------------------------------------------------ */

type FieldsProps = { fields: FieldDef[]; base: Path; doc: Doc; update: (p: Path, v: unknown) => void; errors: Errors };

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
  "block w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary";

function Shell({ f, path, errors, children, wide }: { f: FieldDef; path: Path; errors: Errors; children: ReactNode; wide?: boolean }) {
  const err = errors[pathKey(path)];
  return (
    <label className={cn("block space-y-1.5", (wide ?? f.wide) && "sm:col-span-2")} data-field-error={err ? "" : undefined}>
      <span className="block text-xs font-semibold text-gray-700">{f.label}</span>
      {children}
      {err ? <span className="block text-xs font-medium text-danger">{err}</span> : f.hint ? <span className="block text-[0.6875rem] text-gray-400">{f.hint}</span> : null}
    </label>
  );
}

function FieldView({ f, path, doc, update, errors }: { f: FieldDef; path: Path; doc: Doc; update: (p: Path, v: unknown) => void; errors: Errors }) {
  const value = getAt(doc, path);

  switch (f.kind) {
    case "text": {
      const v = (value as string) ?? "";
      return (
        <Shell f={f} path={path} errors={errors} wide={f.wide ?? Boolean(f.rows)}>
          {f.rows ? (
            <textarea className={cn(inputCls, "resize-y")} rows={f.rows} value={v} placeholder={f.placeholder} onChange={(e) => update(path, e.target.value)} />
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
        <Shell f={f} path={path} errors={errors}>
          <select className={inputCls} value={(value as string) ?? ""} onChange={(e) => update(path, e.target.value)}>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Shell>
      );
    case "icon": {
      const Icon = iconByName(value as string);
      return (
        <Shell f={f} path={path} errors={errors}>
          <span className="flex items-center gap-2">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-strong">
              <Icon className="size-4" aria-hidden />
            </span>
            <select className={inputCls} value={(value as string) ?? ""} onChange={(e) => update(path, e.target.value)}>
              {ICON_NAMES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </span>
        </Shell>
      );
    }
    case "lines": {
      const arr = (value as string[]) ?? [];
      return (
        <Shell f={{ ...f, hint: f.hint ?? "One per line" }} path={path} errors={{ ...errors, [pathKey(path)]: errors[pathKey(path)] ?? Object.entries(errors).find(([k]) => k.startsWith(`${pathKey(path)}.`))?.[1] ?? "" }} wide={f.wide ?? true}>
          <textarea
            className={cn(inputCls, "resize-y")}
            rows={f.rows ?? Math.min(8, Math.max(3, arr.length + 1))}
            value={arr.join("\n")}
            onChange={(e) => update(path, e.target.value.split("\n"))}
          />
        </Shell>
      );
    }
    case "levels": {
      const arr = (value as number[]) ?? [];
      return (
        <Shell f={f} path={path} errors={errors} wide>
          <span className="grid gap-3 sm:grid-cols-3">
            {f.labels.map((l, i) => (
              <span key={l} className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
                <span className="min-w-0 flex-1 truncate text-xs text-gray-600">{l}</span>
                <input
                  type="range"
                  min={0}
                  max={f.max}
                  value={arr[i] ?? 0}
                  onChange={(e) => update([...path, i], Number(e.target.value))}
                  className="w-20 accent-[rgb(var(--color-primary))]"
                  aria-label={l}
                />
                <span className="w-3 text-right font-mono text-xs text-gray-700">{arr[i] ?? 0}</span>
              </span>
            ))}
          </span>
        </Shell>
      );
    }
    case "link": {
      const v = value as { label: string; href: string } | null;
      return (
        <div className={cn("space-y-2 rounded-xl border border-gray-100 bg-gray-50/60 p-4", "sm:col-span-2")}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-700">{f.label}</span>
            {f.optional && (
              <label className="flex items-center gap-2 text-xs text-gray-600">
                <input type="checkbox" checked={Boolean(v)} onChange={(e) => update(path, e.target.checked ? { label: "Learn more", href: "/" } : null)} className="accent-[rgb(var(--color-primary))]" />
                Show this button
              </label>
            )}
          </div>
          {v && (
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldView f={{ kind: "text", key: "label", label: "Button text" }} path={[...path, "label"]} doc={doc} update={update} errors={errors} />
              <FieldView f={{ kind: "text", key: "href", label: "Link", hint: "/contact, /#offerings or https://…" }} path={[...path, "href"]} doc={doc} update={update} errors={errors} />
            </div>
          )}
        </div>
      );
    }
    case "group":
      return (
        <div className="space-y-3 rounded-xl border border-gray-100 bg-gray-50/60 p-4 sm:col-span-2">
          <span className="block text-xs font-semibold text-gray-700">{f.label}</span>
          <Fields fields={f.fields} base={path} doc={doc} update={update} errors={errors} />
        </div>
      );
    case "repeater":
      return <Repeater f={f} path={path} doc={doc} update={update} errors={errors} />;
  }
}

function Repeater({ f, path, doc, update, errors }: { f: Extract<FieldDef, { kind: "repeater" }>; path: Path; doc: Doc; update: (p: Path, v: unknown) => void; errors: Errors }) {
  const items = (getAt(doc, path) as Record<string, unknown>[]) ?? [];
  const [open, setOpen] = useState<number | null>(null);
  const err = errors[pathKey(path)];
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j]!, next[i]!];
    update(path, next);
    setOpen(j);
  };
  return (
    <div className="space-y-2 sm:col-span-2" data-field-error={err ? "" : undefined}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-semibold text-gray-700">
          {f.label} <span className="font-normal text-gray-400">({items.length})</span>
        </span>
        {f.hint && <span className="text-[0.6875rem] text-gray-400">{f.hint}</span>}
      </div>
      {err && <p className="text-xs font-medium text-danger">{err}</p>}
      <ul className="space-y-2">
        {items.map((item, i) => {
          const itemPath = [...path, i];
          const hasErr = Object.keys(errors).some((k) => k.startsWith(`${pathKey(itemPath)}.`));
          const isOpen = open === i || hasErr;
          return (
            <li key={i} className={cn("rounded-xl border bg-surface", hasErr ? "border-danger/40" : "border-gray-200")}>
              <div className="flex items-center gap-2 px-3 py-2">
                <button type="button" onClick={() => setOpen(isOpen ? null : i)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-expanded={isOpen}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-gray-100 font-mono text-[0.6875rem] text-gray-500">{i + 1}</span>
                  <span className="truncate text-sm font-medium text-gray-900">{f.itemTitle(item, i) || "Untitled"}</span>
                  <ChevronDown className={cn("ml-auto size-4 shrink-0 text-gray-400 transition-transform", isOpen && "rotate-180")} aria-hidden />
                </button>
                {!f.fixed && (
                  <>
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
                  </>
                )}
              </div>
              {isOpen && (
                <div className="border-t border-gray-100 p-4">
                  <Fields fields={f.fields} base={itemPath} doc={doc} update={update} errors={errors} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!f.fixed && f.newItem && (!f.max || items.length < f.max) && (
        <button
          type="button"
          onClick={() => {
            update(path, [...items, f.newItem!()]);
            setOpen(items.length);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-primary-strong hover:bg-primary/10"
        >
          <Plus className="size-4" aria-hidden /> Add
        </button>
      )}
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
