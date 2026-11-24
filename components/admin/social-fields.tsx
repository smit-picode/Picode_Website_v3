"use client";

import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Keyboard, Plus, Trash2, X } from "lucide-react";
import { DEFAULT_SIZE, SIZE_RANGE, type Slide, type SlideOf, type SlideType } from "@/lib/content/social";
import { LAYOUT_SAMPLES } from "@/lib/content/social-samples";
import { ICON_KINDS } from "@/components/social/slides-more";
import { cn } from "@/lib/utils";

/** Form fields for each slide type (Admin → Social posts → Slide tab). */


const inputCls =
  "w-full rounded-xl border border-gray-200 bg-surface px-3 py-2 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20";

export function Field({ label, hint, warn, children, className }: { label: string; hint?: string; warn?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block min-w-0", className)}>
      <span className="mb-1 flex items-baseline justify-between gap-2 text-xs font-medium text-gray-700">
        {label}
        {hint && <span className="text-right font-normal text-gray-400">{hint}</span>}
      </span>
      {children}
      {warn && <span className="mt-1 block text-xs text-amber-600 dark:text-amber-400">{warn}</span>}
    </label>
  );
}

export function TextInput({ value, onChange, placeholder, max, className, edit }: { value: string; onChange: (v: string) => void; placeholder?: string; max?: number; className?: string; edit?: string }) {
  return <input data-edit={edit} value={value} maxLength={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cn(inputCls, className)} />;
}

export function TextArea({ value, onChange, rows = 2, max, placeholder, edit }: { value: string; onChange: (v: string) => void; rows?: number; max?: number; placeholder?: string; edit?: string }) {
  return (
    <textarea
      data-edit={edit}
      value={value}
      rows={rows}
      maxLength={max}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={cn(inputCls, "resize-y leading-relaxed")}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Friendly controls                                                    */
/* ------------------------------------------------------------------ */

const PRESETS: { label: string; f: number | null }[] = [
  { label: "Smaller", f: 0.78 },
  { label: "Small", f: 0.9 },
  { label: "Normal", f: null },
  { label: "Large", f: 1.12 },
];

/** Text size as plain presets, plus a slider for fine-tuning. undefined = the template's own size. */
export function SizePicker({ label, value, fallback, min, max, onChange }: { label: string; value?: number; fallback: number; min: number; max: number; onChange: (v: number | undefined) => void }) {
  const [fine, setFine] = useState(false);
  const clamp = (x: number) => Math.max(min, Math.min(max, Math.round(x / 2) * 2));
  const v = value ?? fallback;
  const presetOf = (f: number | null) => (f === null ? undefined : clamp(fallback * f));
  return (
    <div className="min-w-0">
      <span className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
        {label}
        <button type="button" onClick={() => setFine((x) => !x)} className="font-normal text-gray-400 hover:text-gray-700">
          {v}px · {fine ? "hide slider" : "fine-tune"}
        </button>
      </span>
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-gray-200 bg-surface p-1">
        {PRESETS.map((p) => {
          const target = presetOf(p.f);
          const on = target === value;
          return (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(target)}
              className={cn("rounded-lg py-1.5 text-xs transition-colors", on ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-600 hover:bg-gray-100")}
            >
              <span style={{ fontSize: `${0.6 + (p.f ?? 1) * 0.2}rem` }} className="font-display">
                Aa
              </span>{" "}
              {p.label}
            </button>
          );
        })}
      </div>
      {fine && <input type="range" min={min} max={max} step={2} value={v} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 w-full accent-[rgb(var(--color-primary))]" aria-label={label} />}
    </div>
  );
}

/** Click words of the text to colour them with the accent gradient (a continuous run of words). */
export function HighlightPicker({ text, hl, onChange }: { text: string; hl: string; onChange: (hl: string) => void }) {
  const [typing, setTyping] = useState(false);
  // Word spans with their character offsets.
  const words: { w: string; a: number; b: number }[] = [];
  for (const m of text.matchAll(/\S+/g)) words.push({ w: m[0], a: m.index ?? 0, b: (m.index ?? 0) + m[0].length });
  const k = hl ? text.indexOf(hl) : -1;
  const sel = k < 0 ? null : (() => {
    const inside = words.map((x, i) => (x.a < k + hl.length && x.b > k ? i : -1)).filter((i) => i >= 0);
    return inside.length ? [inside[0], inside[inside.length - 1]] : null;
  })();
  const pick = (i: number) => {
    let a = i,
      b = i;
    if (sel) {
      const [s0, s1] = sel;
      if (i < s0) [a, b] = [i, s1];
      else if (i > s1) [a, b] = [s0, i];
      else if (s0 === s1) return onChange(""); // clicking the only highlighted word clears it
    }
    onChange(text.slice(words[a].a, words[b].b));
  };
  const missing = hl && k < 0;

  return (
    <div className="min-w-0">
      <span className="mb-1 flex items-center justify-between gap-2 text-xs font-medium text-gray-700">
        Coloured words
        <span className="flex items-center gap-2 font-normal">
          {hl && (
            <button type="button" onClick={() => onChange("")} className="text-gray-400 hover:text-gray-700">
              Clear
            </button>
          )}
          <button type="button" onClick={() => setTyping((t) => !t)} className="inline-flex items-center gap-1 text-gray-400 hover:text-gray-700" title="Type the phrase instead">
            <Keyboard className="size-3" /> {typing ? "Pick words" : "Type it"}
          </button>
        </span>
      </span>
      {typing ? (
        <TextInput value={hl} onChange={onChange} max={200} placeholder="Part of the text to colour" />
      ) : words.length ? (
        <div className="flex flex-wrap gap-1 rounded-xl border border-dashed border-gray-200 p-2">
          {words.map((x, i) => {
            const on = sel && i >= sel[0] && i <= sel[1];
            return (
              <button
                key={`${x.a}-${x.w}`}
                type="button"
                onClick={() => pick(i)}
                className={cn("rounded-md px-1.5 py-0.5 text-sm transition-colors", on ? "bg-gradient-primary text-white" : "text-gray-700 hover:bg-gray-100")}
              >
                {x.w}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-gray-200 p-2 text-xs text-gray-400">Write the text first.</p>
      )}
      <span className={cn("mt-1 block text-[0.6875rem]", missing ? "text-amber-600 dark:text-amber-400" : "text-gray-400")}>
        {missing ? `“${hl}” isn't in the text any more — pick the words again.` : "Click a word, then another to colour everything between them."}
      </span>
    </div>
  );
}

/** A list of strings: add, remove and reorder. Enter adds the next item. */
export function StringList({ items, onChange, max, placeholder, itemMax = 90, noun = "item", edit }: { items: string[]; onChange: (v: string[]) => void; max: number; placeholder: string; itemMax?: number; noun?: string; edit?: string }) {
  const update = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  return (
    <div className="space-y-1.5">
      {items.map((x, i) => (
        <div key={i} className="group flex items-center gap-1.5">
          <span className="w-5 shrink-0 text-right text-xs tabular-nums text-gray-400">{i + 1}</span>
          <input
            data-edit={edit ? `${edit}.${i}` : undefined}
            value={x}
            maxLength={itemMax}
            placeholder={placeholder}
            onChange={(e) => update(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && items.length < max) {
                e.preventDefault();
                const row = e.currentTarget.parentElement;
                const next = [...items];
                next.splice(i + 1, 0, "");
                onChange(next);
                requestAnimationFrame(() => row?.nextElementSibling?.querySelector("input")?.focus());
              }
            }}
            className={inputCls}
          />
          <RowTools i={i} n={items.length} onMove={move} onRemove={() => onChange(items.filter((_, j) => j !== i))} />
        </div>
      ))}
      <AddRow disabled={items.length >= max} onClick={() => onChange([...items, ""])} label={items.length >= max ? `Maximum ${max}` : `Add ${noun}`} />
    </div>
  );
}

function RowTools({ i, n, onMove, onRemove }: { i: number; n: number; onMove: (i: number, d: -1 | 1) => void; onRemove: () => void }) {
  const btn = "inline-flex size-7 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30";
  return (
    <span className="flex shrink-0 items-center">
      <button type="button" className={btn} disabled={i === 0} onClick={() => onMove(i, -1)} aria-label="Move up" title="Move up">
        <ArrowUp className="size-3.5" />
      </button>
      <button type="button" className={btn} disabled={i === n - 1} onClick={() => onMove(i, 1)} aria-label="Move down" title="Move down">
        <ArrowDown className="size-3.5" />
      </button>
      <button type="button" className={cn(btn, "hover:bg-danger/10 hover:text-danger")} onClick={onRemove} aria-label="Remove" title="Remove">
        <Trash2 className="size-3.5" />
      </button>
    </span>
  );
}

function AddRow({ onClick, disabled, label }: { onClick: () => void; disabled?: boolean; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="ml-6 inline-flex items-center gap-1.5 rounded-lg border border-dashed border-gray-300 px-3 py-1.5 text-xs text-gray-600 transition-colors hover:border-primary hover:text-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Plus className="size-3.5" /> {label}
    </button>
  );
}

/** Chips typed one by one: Enter or comma adds, × removes. */
function ChipInput({ items, onChange, max = 8, edit }: { items: string[]; onChange: (v: string[]) => void; max?: number; edit?: string }) {
  const [draft, setDraft] = useState("");
  const commit = (text = draft) => {
    const v = text.trim();
    if (v && items.length < max) onChange([...items, v.slice(0, 40)]);
    setDraft("");
  };
  return (
    <div data-edit={edit} className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-surface p-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
      {items.map((x, i) => (
        <span key={`${x}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-gray-100 py-0.5 pl-2.5 pr-1 text-xs text-gray-700">
          {x}
          <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-full p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-700" aria-label={`Remove ${x}`}>
            <X className="size-3" />
          </button>
        </span>
      ))}
      {items.length < max && (
        <input
          value={draft}
          onChange={(e) => (e.target.value.endsWith(",") ? commit(e.target.value.slice(0, -1)) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Backspace" && !draft && items.length) onChange(items.slice(0, -1));
          }}
          onBlur={() => commit()}
          placeholder={items.length ? "Add…" : "Type a tag and press Enter"}
          className="min-w-[6rem] flex-1 bg-transparent px-1.5 py-1 text-sm outline-none placeholder:text-gray-400"
        />
      )}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-start gap-3 text-left">
      <span className={cn("relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors", checked ? "bg-primary" : "bg-gray-300")}>
        <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow transition-all", checked ? "left-[1.125rem]" : "left-0.5")} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-gray-900">{label}</span>
        {hint && <span className="block text-xs text-gray-500">{hint}</span>}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Per-type styling (the text itself is edited right on the slide)      */
/* ------------------------------------------------------------------ */

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 flex w-full items-baseline justify-between gap-2 text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">
        {title}
        {hint && <span className="text-right normal-case tracking-normal text-gray-400">{hint}</span>}
      </legend>
      {children}
    </fieldset>
  );
}

/** Coloured words + size for a headline-like text. */
function HeadlineStyle({ text, hl, size, fallback, min = 48, max = 130, label = "Headline size", onChange }: { text: string; hl: string; size?: number; fallback: number; min?: number; max?: number; label?: string; onChange: (p: { hl?: string; size?: number }) => void }) {
  return (
    <>
      <HighlightPicker text={text} hl={hl} onChange={(v) => onChange({ hl: v })} />
      <SizePicker label={label} value={size} fallback={fallback} min={min} max={max} onChange={(v) => onChange({ size: v })} />
    </>
  );
}

/**
 * Items of a list as compact rows: the text is edited on the slide (click a row to jump there);
 * here you add, remove and reorder.
 */
function ItemRows({ labels, fieldOf, focusText, onAdd, onRemove, onMove, max, noun }: {
  labels: string[];
  fieldOf: (i: number) => string;
  focusText: (field: string) => void;
  onAdd: () => void;
  onRemove: (i: number) => void;
  onMove: (i: number, d: -1 | 1) => void;
  max: number;
  noun: string;
}) {
  return (
    <div className="space-y-1">
      {labels.map((label, i) => (
        <div key={i} className="group flex items-center gap-1.5 rounded-lg border border-gray-100 py-1 pl-2 pr-1 hover:border-gray-200">
          <span className="w-4 shrink-0 text-right text-[0.6875rem] tabular-nums text-gray-400">{i + 1}</span>
          <button type="button" onClick={() => focusText(fieldOf(i))} className="min-w-0 flex-1 truncate text-left text-sm text-gray-700 hover:text-primary-strong" title="Edit on the slide">
            {label.trim() || <span className="italic text-gray-400">Empty — click to write</span>}
          </button>
          <RowTools i={i} n={labels.length} onMove={onMove} onRemove={() => onRemove(i)} />
        </div>
      ))}
      <AddRow disabled={labels.length >= max} onClick={onAdd} label={labels.length >= max ? `Maximum ${max}` : `Add ${noun}`} />
    </div>
  );
}

const moved = <T,>(xs: T[], i: number, d: -1 | 1) => {
  const next = [...xs];
  [next[i], next[i + d]] = [next[i + d], next[i]];
  return next;
};

/** Styling and structure for the open slide. `focusText` puts the cursor in a text on the slide. */
export function SlideStyle({ s, onChange, focusText }: { s: Slide; onChange: (s: Slide) => void; focusText: (field: string) => void }) {
  const set = (patch: Partial<Slide>) => onChange({ ...s, ...patch } as Slide);
  // After adding an item, wait for the slide to render it, then start typing in it.
  const addThen = (patch: Partial<Slide>, field: string) => {
    set(patch);
    requestAnimationFrame(() => requestAnimationFrame(() => focusText(field)));
  };

  switch (s.t) {
    case "cover":
    case "text":
    case "cta":
      return (
        <Group title="Headline">
          <HeadlineStyle text={s.title} hl={s.hl} size={s.size} fallback={DEFAULT_SIZE[s.t]} onChange={set} />
        </Group>
      );
    case "stat":
      return (
        <Group title="Sizes">
          <SizePicker label="Number size" value={s.bigSize} fallback={250} min={80} max={260} onChange={(bigSize) => set({ bigSize })} />
          <SizePicker label="Sentence size" value={s.textSize} fallback={50} min={32} max={72} onChange={(textSize) => set({ textSize })} />
        </Group>
      );
    case "quote":
      return (
        <Group title="Quote">
          <HeadlineStyle text={s.text} hl={s.hl} size={s.size} fallback={72} max={110} label="Quote size" onChange={set} />
        </Group>
      );
    case "list":
      return (
        <>
          <Group title="Headline">
            <HeadlineStyle text={s.title} hl={s.hl} size={s.size} fallback={78} onChange={set} />
          </Group>
          <Group title="Steps" hint={`${s.items.length}/6`}>
            <Toggle checked={Boolean(s.tags)} onChange={(tags) => set({ tags: tags || undefined })} label="Show a tag instead of a number" hint="For “who does what” lists: write AI or People as each step's title." />
            <ItemRows
              labels={s.items.map(([h, x]) => h || x)}
              fieldOf={(i) => `items.${i}.0`}
              focusText={focusText}
              onAdd={() => addThen({ items: [...s.items, ["", ""]] }, `items.${s.items.length}.0`)}
              onRemove={(i) => set({ items: s.items.filter((_, j) => j !== i) })}
              onMove={(i, d) => set({ items: moved(s.items, i, d) })}
              max={6}
              noun="step"
            />
          </Group>
        </>
      );
    case "check":
      return (
        <>
          <Group title="Headline">
            <HeadlineStyle text={s.title} hl={s.hl} size={s.size} fallback={84} onChange={set} />
          </Group>
          <Group title="Ticked points" hint={`${s.items.length}/7`}>
            <ItemRows
              labels={s.items}
              fieldOf={(i) => `items.${i}`}
              focusText={focusText}
              onAdd={() => addThen({ items: [...s.items, ""] }, `items.${s.items.length}`)}
              onRemove={(i) => set({ items: s.items.filter((_, j) => j !== i) })}
              onMove={(i, d) => set({ items: moved(s.items, i, d) })}
              max={7}
              noun="point"
            />
          </Group>
        </>
      );
    case "compare":
      return (
        <>
          <Group title="Headline">
            <HeadlineStyle text={s.title} hl={s.hl} size={s.size} fallback={84} onChange={set} />
          </Group>
          {(["left", "right"] as const).map((key) => {
            const side = s[key];
            const put = (p: Partial<typeof side>) => set({ [key]: { ...side, ...p } } as Partial<SlideOf<"compare">>);
            return (
              <Group key={key} title={key === "left" ? "Left column" : "Right column"} hint={key === "right" ? "outlined, the “winner”" : undefined}>
                <Toggle checked={Boolean(side.bad)} onChange={(bad) => put({ bad: bad || undefined })} label="Negative side" hint="Red title and ✕ marks" />
                {!side.bad && (
                  <div className="flex flex-wrap gap-1">
                    {ICONS.map((ic) => (
                      <button key={ic.label} type="button" onClick={() => put({ icon: ic.v })} className={cn("rounded-full border px-2 py-0.5 text-[0.6875rem]", side.icon === ic.v ? "border-primary bg-primary/10 text-primary-strong" : "border-gray-200 text-gray-500 hover:text-gray-800")}>
                        {ic.label}
                      </button>
                    ))}
                  </div>
                )}
                <ItemRows
                  labels={side.items}
                  fieldOf={(i) => `${key}.items.${i}`}
                  focusText={focusText}
                  onAdd={() => {
                    const items = [...side.items, ""];
                    set({ [key]: { ...side, items } } as Partial<SlideOf<"compare">>);
                    requestAnimationFrame(() => requestAnimationFrame(() => focusText(`${key}.items.${side.items.length}`)));
                  }}
                  onRemove={(i) => put({ items: side.items.filter((_, j) => j !== i) })}
                  onMove={(i, d) => put({ items: moved(side.items, i, d) })}
                  max={6}
                  noun="point"
                />
              </Group>
            );
          })}
        </>
      );
    case "chips":
      return (
        <>
          <Group title="Headline">
            <HeadlineStyle text={s.title} hl={s.hl} size={s.size} fallback={84} onChange={set} />
          </Group>
          <Group title="Tag groups" hint={`${s.groups.length}/4 · up to 8 tags each`}>
            <div className="space-y-2">
              {s.groups.map(([name, chips], i) => (
                <div key={i} className="rounded-xl border border-gray-200 p-2">
                  <div className="mb-1.5 flex items-center gap-1.5">
                    <button type="button" onClick={() => focusText(`groups.${i}.0`)} className="min-w-0 flex-1 truncate text-left text-sm font-medium text-gray-800 hover:text-primary-strong" title="Edit on the slide">
                      {name.trim() || <span className="font-normal italic text-gray-400">Unnamed group</span>}
                    </button>
                    <RowTools i={i} n={s.groups.length} onMove={(j, d) => set({ groups: moved(s.groups, j, d) })} onRemove={() => set({ groups: s.groups.filter((_, j) => j !== i) })} />
                  </div>
                  <ChipInput items={chips} onChange={(v) => set({ groups: s.groups.map((g, j) => (j === i ? ([g[0], v] as [string, string[]]) : g)) })} />
                </div>
              ))}
              <AddRow disabled={s.groups.length >= 4} onClick={() => addThen({ groups: [...s.groups, ["", []]] }, `groups.${s.groups.length}.0`)} label={s.groups.length >= 4 ? "Maximum 4" : "Add group"} />
            </div>
          </Group>
        </>
      );
    default:
      return <RichStyle s={s} set={set} addThen={addThen} focusText={focusText} />;
  }
}


/* ------------------------------------------------------------------ */
/* Rich single-image layouts: styling + item lists                      */
/* ------------------------------------------------------------------ */

const LIST_FIELDS: { key: string; label: string; noun: string }[] = [
  { key: "items", label: "Items", noun: "item" },
  { key: "list", label: "List", noun: "entry" },
  { key: "pts", label: "Points", noun: "point" },
  { key: "chips", label: "Tags", noun: "tag" },
  { key: "tiles", label: "Feature tiles", noun: "tile" },
  { key: "nav", label: "Menu", noun: "menu item" },
  { key: "meta", label: "Details", noun: "detail" },
  { key: "lines", label: "Code lines", noun: "line" },
];

/** Most entries each list may hold (matches the schema). */
const LIST_MAX: Record<string, Record<string, number>> = {
  items: { grid4: 4, timeline: 6, tiers: 3, case: 3, dashboard: 4, stats: 4, event: 3, app: 4, faq: 4, tips: 6, team: 6, chat: 5, poll: 4, bars: 6, roadmap: 4, values: 3 },
  list: { industries: 8, logos: 12 },
  pts: { industries: 4, job: 4, article: 4, offer: 5 },
  chips: { browser: 4, job: 6 },
  tiles: { browser: 3 },
  nav: { dashboard: 7 },
  meta: { job: 4 },
  lines: { code: 10 },
};

const blankLike = (v: unknown): unknown => (typeof v === "string" ? "" : Array.isArray(v) ? [] : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "icon" ? x : blankLike(x)])) : v);

function RichStyle({ s, set, addThen, focusText }: { s: Slide; set: (p: Partial<Slide>) => void; addThen: (p: Partial<Slide>, field: string) => void; focusText: (f: string) => void }) {
  const o = s as Record<string, unknown> & { t: SlideType };
  const sample = LAYOUT_SAMPLES[o.t as keyof typeof LAYOUT_SAMPLES] as Record<string, unknown> | undefined;
  const [min, max] = SIZE_RANGE[o.t];
  return (
    <>
      {typeof o.title === "string" && (
        <Group title="Headline">
          <HeadlineStyle text={o.title} hl={(o.hl as string) ?? ""} size={o.size as number | undefined} fallback={DEFAULT_SIZE[o.t]} min={min} max={max} onChange={set} />
        </Group>
      )}
      {o.t === "testimonial" && (
        <Group title="Quote">
          <HeadlineStyle text={o.quote as string} hl={(o.hl as string) ?? ""} size={o.size as number | undefined} fallback={DEFAULT_SIZE.testimonial} min={min} max={max} label="Quote size" onChange={set} />
        </Group>
      )}
      {o.t === "industries" && (
        <Group title="Highlighted industry">
          <div className="flex flex-wrap gap-1">
            {(o.list as string[]).map((x, i) => (
              <button key={i} type="button" onClick={() => set({ active: i } as Partial<Slide>)} className={cn("rounded-full border px-2.5 py-1 text-xs", o.active === i ? "border-primary bg-primary/10 text-primary-strong" : "border-gray-200 text-gray-600 hover:text-gray-900")}>
                {x || `Item ${i + 1}`}
              </button>
            ))}
          </div>
        </Group>
      )}
      {LIST_FIELDS.filter((f) => Array.isArray(o[f.key])).map((f) => {
        const arr = o[f.key] as unknown[];
        const isObj = arr.length ? typeof arr[0] === "object" : typeof (sample?.[f.key] as unknown[] | undefined)?.[0] === "object";
        const proto = (sample?.[f.key] as unknown[] | undefined)?.[0] ?? (isObj ? { h: "", x: "" } : "");
        const fieldOf = (i: number) => (isObj ? `${f.key}.${i}.h` : `${f.key}.${i}`);
        const mx = LIST_MAX[f.key]?.[o.t] ?? 6;
        return (
          <Group key={f.key} title={f.label} hint={`${arr.length}/${mx}`}>
            <ItemRows
              labels={arr.map((v) => (typeof v === "string" ? v : String((v as { h?: string }).h ?? "")))}
              fieldOf={fieldOf}
              focusText={focusText}
              onAdd={() => addThen({ [f.key]: [...arr, blankLike(proto)] } as Partial<Slide>, fieldOf(arr.length))}
              onRemove={(i) => set({ [f.key]: arr.filter((_, j) => j !== i) } as Partial<Slide>)}
              onMove={(i, d) => set({ [f.key]: moved(arr, i, d) } as Partial<Slide>)}
              max={mx}
              noun={f.noun}
            />
            {o.t === "values" && f.key === "items" && (
              <div className="space-y-1.5">
                {(arr as { h: string; icon: string }[]).map((v, i) => (
                  <label key={i} className="flex items-center gap-2 text-xs text-gray-600">
                    <span className="w-28 truncate">{v.h || `Item ${i + 1}`}</span>
                    <select
                      value={v.icon}
                      onChange={(e) => set({ items: (arr as { icon: string }[]).map((x, j) => (j === i ? { ...x, icon: e.target.value } : x)) } as Partial<Slide>)}
                      className="flex-1 rounded-lg border border-gray-200 bg-surface px-2 py-1 text-xs"
                    >
                      {ICON_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
          </Group>
        );
      })}
    </>
  );
}

const ICONS = [
  { v: undefined, label: "✓ Ticks" },
  { v: "•", label: "• Dots" },
  { v: "✦", label: "✦ Sparks" },
] as const;
