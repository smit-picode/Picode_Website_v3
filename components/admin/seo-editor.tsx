"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Check, ChevronDown, Globe, Loader2, RotateCcw, Save, Search, Share2, X } from "lucide-react";
import { saveSeoAction } from "@/app/admin/seo-actions";
import { Toggle } from "@/components/admin/social-fields";
import { Button } from "@/components/ui/button";
import { DESCRIPTION_IDEAL, TITLE_IDEAL, type SeoPage, type SeoPageKey } from "@/lib/content/seo";
import { cn } from "@/lib/utils";

type PageProps = { pageKey: SeoPageKey; label: string; path: string; value: SeoPage; defaults: SeoPage };

/** One SEO form per page (Legal pages shows Privacy and Terms). */
export function SeoEditor({ pages, siteUrl }: { pages: PageProps[]; siteUrl: string }) {
  return (
    <div className="space-y-6">
      {pages.map((p) => (
        <SeoPageForm key={p.pageKey} {...p} siteUrl={siteUrl} />
      ))}
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-gray-200 bg-surface px-3 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20";

function Counter({ n, ideal, min }: { n: number; ideal: number; min: number }) {
  const state = n === 0 ? "empty" : n < min ? "short" : n <= ideal ? "good" : "long";
  const color = { empty: "text-gray-400", short: "text-amber-600", good: "text-success", long: "text-danger" }[state];
  const hint = { empty: "", short: "a little short", good: "good length", long: "may be cut off in results" }[state];
  return (
    <span className={cn("text-[0.6875rem] tabular-nums", color)}>
      {n}/{ideal}
      {hint && ` · ${hint}`}
    </span>
  );
}

function SeoPageForm({ pageKey, label, path, value, defaults, siteUrl }: PageProps & { siteUrl: string }) {
  const [v, setV] = useState<SeoPage>(value);
  const [saved, setSaved] = useState(JSON.stringify(value));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [kw, setKw] = useState("");
  const [social, setSocial] = useState(Boolean(value.ogTitle || value.ogDescription));
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(v) !== saved;
  const set = <K extends keyof SeoPage>(k: K, x: SeoPage[K]) => setV((o) => ({ ...o, [k]: x }));

  const addKeyword = (text = kw) => {
    const parts = text
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (parts.length) set("keywords", [...v.keywords, ...parts.filter((x) => !v.keywords.some((k) => k.toLowerCase() === x.toLowerCase()))].slice(0, 20));
    setKw("");
  };

  const save = () =>
    start(async () => {
      setStatus(null);
      const r = await saveSeoAction(pageKey, v);
      if (r.ok) {
        setSaved(JSON.stringify(v));
        setStatus({ ok: true, text: "Saved — live on the page" });
      } else setStatus({ ok: false, text: r.error });
    });

  const host = siteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const crumbs = [host, ...path.split("/").filter(Boolean)].join(" › ");
  const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
  const ogTitle = v.ogTitle || v.title;
  const ogDescription = v.ogDescription || v.description;

  return (
    <section className="rounded-2xl border border-gray-100 bg-surface shadow-soft">
      <header className="flex flex-wrap items-center gap-3 border-b border-gray-100 px-5 py-4">
        <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-primary-soft text-primary-strong">
          <Globe className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-h3">{label}</h2>
          <p className="text-xs text-gray-500">
            {path}
            {v.noindex && <span className="ml-2 rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-300">Hidden from search engines</span>}
          </p>
        </div>
        {status && (
          <span className={cn("inline-flex items-center gap-1 text-sm", status.ok ? "text-success" : "text-danger")}>
            {status.ok ? <Check className="size-4" /> : <AlertTriangle className="size-4" />} {status.text}
          </span>
        )}
        <button
          type="button"
          onClick={() => {
            setV(defaults);
            setStatus(null);
          }}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          title="Put the suggested title, description and keywords back"
        >
          <RotateCcw className="size-3.5" /> Use suggested
        </button>
        <Button size="sm" disabled={!dirty || pending} onClick={save} leftIcon={pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}>
          {pending ? "Saving…" : dirty ? "Save" : "Saved"}
        </Button>
      </header>

      <div className="grid gap-6 p-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="space-y-5">
          <label className="block">
            <span className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
              Page title <Counter n={v.title.length} ideal={TITLE_IDEAL} min={30} />
            </span>
            <input value={v.title} maxLength={90} onChange={(e) => set("title", e.target.value)} className={inputCls} />
            <span className="mt-1 block text-[0.6875rem] text-gray-400">The blue link in Google and the browser tab. Put the most important words first.</span>
          </label>

          <label className="block">
            <span className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
              Meta description <Counter n={v.description.length} ideal={DESCRIPTION_IDEAL} min={110} />
            </span>
            <textarea value={v.description} maxLength={320} rows={3} onChange={(e) => set("description", e.target.value)} className={cn(inputCls, "resize-y leading-relaxed")} />
            <span className="mt-1 block text-[0.6875rem] text-gray-400">The grey text under the title. Say what the page offers and why someone should click.</span>
          </label>

          <div>
            <span className="mb-1 flex items-center justify-between text-xs font-medium text-gray-700">
              Keywords <span className="font-normal text-gray-400">{v.keywords.length}/20 · phrases people search for</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-surface p-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
              {v.keywords.map((k, i) => (
                <span key={`${k}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-primary/10 py-1 pl-3 pr-1 text-xs text-primary-strong">
                  {k}
                  <button type="button" onClick={() => set("keywords", v.keywords.filter((_, j) => j !== i))} className="rounded-full p-0.5 hover:bg-primary/20" aria-label={`Remove ${k}`}>
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                value={kw}
                onChange={(e) => (e.target.value.endsWith(",") ? addKeyword(e.target.value) : setKw(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addKeyword();
                  } else if (e.key === "Backspace" && !kw && v.keywords.length) set("keywords", v.keywords.slice(0, -1));
                }}
                onBlur={() => addKeyword()}
                placeholder={v.keywords.length ? "Add another…" : "Type a phrase and press Enter"}
                className="min-w-[12rem] flex-1 bg-transparent px-1.5 py-1 text-sm outline-none placeholder:text-gray-400"
              />
            </div>
            <span className="mt-1 block text-[0.6875rem] text-gray-400">Use the words in the title, description and page text too. Search engines read the page itself.</span>
          </div>

          <div className="rounded-xl border border-gray-100">
            <button type="button" onClick={() => setSocial((s) => !s)} className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-gray-900" aria-expanded={social}>
              <Share2 className="size-4 text-primary-strong" /> Sharing on LinkedIn, WhatsApp & X
              <span className="ml-auto text-xs text-gray-400">{v.ogTitle || v.ogDescription ? "Custom" : "Uses the title & description"}</span>
              <ChevronDown className={cn("size-4 text-gray-400 transition-transform", social && "rotate-180")} />
            </button>
            {social && (
              <div className="space-y-3 border-t border-gray-100 p-4">
                <label className="block text-xs font-medium text-gray-700">
                  Share title
                  <input value={v.ogTitle} maxLength={90} onChange={(e) => set("ogTitle", e.target.value)} placeholder={v.title} className={cn(inputCls, "mt-1")} />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Share text
                  <textarea value={v.ogDescription} maxLength={320} rows={2} onChange={(e) => set("ogDescription", e.target.value)} placeholder={v.description} className={cn(inputCls, "mt-1 resize-y")} />
                </label>
              </div>
            )}
          </div>

          <Toggle checked={v.noindex} onChange={(x) => set("noindex", x)} label="Hide this page from search engines" hint="Adds noindex. Use for pages you don't want in Google results." />
        </div>

        {/* Previews */}
        <div className="space-y-4">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">
              <Search className="size-3.5" /> Google preview
            </p>
            <div className="rounded-xl border border-gray-200 bg-white p-4 dark:bg-gray-950">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-full bg-gray-100 text-[0.625rem] font-semibold text-primary-strong dark:bg-gray-800">Pi</span>
                <div className="min-w-0">
                  <p className="text-[0.8125rem] leading-tight text-[#202124] dark:text-gray-200">PiCode</p>
                  <p className="truncate text-xs leading-tight text-[#4d5156] dark:text-gray-400">{crumbs}</p>
                </div>
              </div>
              <p className="mt-2 text-[1.1rem] leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{cut(v.title || "Page title", TITLE_IDEAL)}</p>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-[#4d5156] dark:text-gray-400">{cut(v.description || "Meta description", DESCRIPTION_IDEAL)}</p>
            </div>
          </div>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[0.6875rem] font-medium uppercase tracking-wider text-gray-400">
              <Share2 className="size-3.5" /> Share preview
            </p>
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:bg-gray-950">
              <div className="flex aspect-[1.91/1] items-center justify-center bg-gradient-to-br from-[#0D9488] to-[#0284C7] p-6 text-center">
                <p className="font-display text-xl font-semibold leading-tight text-white">{cut(ogTitle, 70)}</p>
              </div>
              <div className="space-y-0.5 px-3 py-2.5">
                <p className="text-[0.6875rem] uppercase tracking-wide text-gray-400">{host}</p>
                <p className="text-sm font-medium leading-snug text-gray-900">{cut(ogTitle, 80)}</p>
                <p className="text-xs leading-snug text-gray-500">{cut(ogDescription, 110)}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
