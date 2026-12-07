"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, CalendarClock, CheckCircle2, Clock, ExternalLink, Eye, Loader2, PenLine, Save, Star, X } from "lucide-react";
import { saveBlogPostAction, type FormState } from "@/app/admin/actions";
import { RichTextEditor, type RichTextHandle } from "@/components/admin/rich-text-editor";
import { BlogCover } from "@/components/blog/cover";
import { Markdown } from "@/components/blog/markdown";
import { Button } from "@/components/ui/button";
import { BLOG_CATEGORIES, COVER_STYLES, slugify, type BlogCategory, type BlogPost, type CoverStyle } from "@/lib/content/blog";
import { formatDate, type DateFormat } from "@/lib/format";
import { cn } from "@/lib/utils";

/** YYYY-MM-DD in the viewer's time zone (an ISO slice would shift dates stored at local midnight). */
function localYmd(d: Date | string) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

const STARTER = "## Why this matters\n\nStart with the problem your reader has, then show how you'd solve it.\n";

export function BlogEditor({ post, dateFormat }: { post: BlogPost | null; dateFormat: DateFormat }) {
  const router = useRouter();
  const editorRef = useRef<RichTextHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [saving, startSave] = useTransition();
  const [state, setState] = useState<FormState>({});
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [previewBody, setPreviewBody] = useState("");
  const [words, setWords] = useState(0);

  const [title, setTitle] = useState(post?.title ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [category, setCategory] = useState<BlogCategory>(post?.category ?? "Engineering");
  const [cover, setCover] = useState<CoverStyle>(post?.cover ?? "orbits");
  const [coverImage, setCoverImage] = useState(post?.coverImage ?? "");
  const [tags, setTags] = useState<string[]>(post?.tags ?? []);
  const [authorName, setAuthorName] = useState(post?.authorName ?? "Picode Engineering");
  const [authorRole, setAuthorRole] = useState(post?.authorRole ?? "");
  const [publishedAt, setPublishedAt] = useState(localYmd(post?.publishedAt ?? new Date()));
  const [published, setPublished] = useState(post ? post.published : true);
  const [featured, setFeatured] = useState(post?.featured ?? false);

  const e = state.fieldErrors ?? {};
  const touch = () => setDirty(true);
  const minutes = Math.max(1, Math.round(words / 220));
  const scheduled = published && publishedAt > localYmd(new Date());
  const status = !published ? "Draft" : scheduled ? "Scheduled" : "Live";


  // Ctrl/Cmd+S saves.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "s") {
        ev.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const save = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const fd = new FormData();
    fd.set("originalSlug", post?.slug ?? "");
    fd.set("title", title);
    fd.set("slug", slug);
    fd.set("excerpt", excerpt);
    fd.set("category", category);
    fd.set("cover", cover);
    fd.set("coverImage", coverImage);
    fd.set("tags", tags.join(", "));
    fd.set("authorName", authorName);
    fd.set("authorRole", authorRole);
    fd.set("publishedAt", publishedAt);
    if (published) fd.set("published", "on");
    if (featured) fd.set("featured", "on");
    fd.set("body", editorRef.current?.getMarkdown() ?? "");
    startSave(async () => {
      try {
        const res = await saveBlogPostAction({}, fd);
        setState(res);
        if (res.ok) {
          setDirty(false);
          const next = slugify(slug) || slug;
          if (!post || next !== post.slug) router.replace(`/admin/blog/${next}`);
          router.refresh();
        }
      } catch {
        setState({ error: "Could not save. The article may be too large; try fewer or smaller images." });
      }
    });
  };

  const openPreview = () => {
    setPreviewBody(editorRef.current?.getMarkdown() ?? "");
    setMode("preview");
  };

  return (
    <form ref={formRef} onSubmit={save} noValidate onChange={touch}>
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/admin?tab=blog" className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-surface text-gray-600 transition-colors hover:text-gray-900" aria-label="Back to all articles">
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">{post ? "Edit article" : "New article"}</p>
            <p className="truncate font-display text-lg font-semibold text-gray-900">{title || "Untitled article"}</p>
          </div>
          <StatusPill status={status} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SaveState dirty={dirty} saving={saving} state={state} />
          <div className="flex rounded-full border border-gray-200 bg-surface p-1 text-sm font-medium">
            {(
              [
                ["write", "Write", PenLine],
                ["preview", "Preview", Eye],
              ] as const
            ).map(([m, label, Icon]) => (
              <button
                key={m}
                type="button"
                onClick={() => (m === "preview" ? openPreview() : setMode("write"))}
                className={cn("relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors", mode === m ? "text-surface" : "text-gray-500 hover:text-gray-900")}
              >
                {mode === m && <motion.span layoutId="editor-mode" className="absolute inset-0 rounded-full bg-gray-900" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <Icon className="relative size-4" aria-hidden />
                <span className="relative">{label}</span>
              </button>
            ))}
          </div>
          {post && post.published && (
            <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className="inline-flex size-10 items-center justify-center rounded-full border border-gray-200 bg-surface text-gray-600 hover:text-gray-900" aria-label="View on site" title="View on site">
              <ExternalLink className="size-4" />
            </a>
          )}
          <Button type="submit" disabled={saving} leftIcon={saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}>
            {saving ? "Saving…" : post ? "Save changes" : published ? "Publish" : "Save draft"}
          </Button>
        </div>
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        {/* Writing canvas */}
        <div className="min-w-0 rounded-[1.75rem] border border-gray-200/80 bg-surface shadow-soft">
          <div className="relative overflow-hidden rounded-t-[1.75rem]">
            <BlogCover style={cover} image={coverImage.startsWith("https://") ? coverImage : undefined} category={category} seed={slug || "preview"} label={category.split(" ")[0]} className="h-36 w-full sm:h-44" />
          </div>
          <div className="px-5 pb-10 pt-8 sm:px-10 lg:px-14">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-strong">{category}</p>
            <AutoTextarea
              value={title}
              onChange={(v) => {
                setTitle(v);
                if (!slugTouched) setSlug(slugify(v));
              }}
              placeholder="Article title"
              aria-label="Title"
              className="mt-3 font-display text-[clamp(1.8rem,1.2rem+1.8vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.025em] text-gray-900"
            />
            <FieldError msg={e.title} />
            <AutoTextarea value={excerpt} onChange={setExcerpt} placeholder="A one or two sentence summary, shown on cards and in search results…" aria-label="Summary" className="mt-4 text-body-lg text-gray-500" />
            <FieldError msg={e.excerpt} />
            <div className="my-8 h-px bg-gray-200/80" />

            <div className={cn(mode !== "write" && "hidden")}>
              <RichTextEditor
                ref={editorRef}
                initialMarkdown={post?.body ?? STARTER}
                onChange={(n, edited) => {
                  setWords(n);
                  if (edited) setDirty(true);
                }}
              />
            </div>
            {mode === "preview" && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="site-preview mx-auto max-w-3xl">
                <Markdown body={previewBody} />
              </motion.div>
            )}
            <FieldError msg={e.body} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-[1.75rem] border-t border-gray-100 bg-surface-muted/60 px-5 py-3 text-xs text-gray-500 sm:px-10 lg:px-14">
            <span>
              {words.toLocaleString()} words · <Clock className="inline size-3.5 -translate-y-px" aria-hidden /> {minutes} min read
            </span>
            <span className="hidden sm:inline">Paste or drop images straight into the article · Ctrl+S to save</span>
          </div>
        </div>

        {/* Settings */}
        <aside className="grid gap-5 lg:sticky lg:top-24">
          <Panel title="Publishing">
            <Toggle checked={published} onChange={(v) => (setPublished(v), touch())} label="Published" hint={published ? (scheduled ? "Goes live on the publish date" : "Visible on /blog") : "Only you can see drafts"} />
            <Toggle checked={featured} onChange={(v) => (setFeatured(v), touch())} label="Featured story" hint="Shown large at the top of /blog" icon={<Star className={cn("size-3.5", featured && "fill-amber-400 text-amber-400")} aria-hidden />} />
            <Field label="Publish date" error={e.publishedAt} hint={<span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" aria-hidden />{formatDate(`${publishedAt}T12:00`, dateFormat)}</span>}>
              <input type="date" value={publishedAt} onChange={(ev) => setPublishedAt(ev.target.value)} className={inputCls} />
            </Field>
          </Panel>

          <Panel title="Link">
            <Field label="Address" error={e.slug} hint={`/blog/${slug || "…"}`}>
              <input
                value={slug}
                onChange={(ev) => {
                  setSlug(ev.target.value);
                  setSlugTouched(true);
                }}
                className={inputCls}
                aria-label="Link"
              />
            </Field>
          </Panel>

          <Panel title="Topic & cover">
            <Field label="Category">
              <select value={category} onChange={(ev) => setCategory(ev.target.value as BlogCategory)} className={inputCls}>
                {BLOG_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <div>
              <p className="text-sm font-semibold text-gray-800">Cover art</p>
              <div className="mt-2 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Cover art">
                {COVER_STYLES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={cover === c}
                    title={c[0]!.toUpperCase() + c.slice(1)}
                    onClick={() => (setCover(c), touch())}
                    className={cn("overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-surface transition-all", cover === c ? "ring-primary" : "ring-transparent opacity-70 hover:opacity-100")}
                  >
                    <BlogCover style={c} category={category} seed={slug || "preview"} className="aspect-[4/3] w-full" />
                  </button>
                ))}
              </div>
            </div>
            <Field label="Cover photo (optional)" hint="An https:// image link. Shown instead of the cover art." error={e.coverImage}>
              <input
                value={coverImage}
                onChange={(ev) => (setCoverImage(ev.target.value), touch())}
                placeholder="https://images.unsplash.com/…"
                className={inputCls}
              />
            </Field>
            <Field label="Tags" hint="Press Enter or comma to add (up to 8)">
              <TagInput tags={tags} onChange={(t) => (setTags(t), touch())} />
            </Field>
          </Panel>

          <Panel title="Author">
            <Field label="Name" error={e.authorName}>
              <input value={authorName} onChange={(ev) => setAuthorName(ev.target.value)} className={inputCls} />
            </Field>
            <Field label="Role">
              <input value={authorRole} onChange={(ev) => setAuthorRole(ev.target.value)} placeholder="e.g. Head of Engineering" className={inputCls} />
            </Field>
          </Panel>
        </aside>
      </div>
    </form>
  );
}

const inputCls =
  "block h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-transparent focus:bg-surface focus:outline-none focus:ring-2 focus:ring-primary";

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200/80 bg-surface p-5 shadow-soft">
      <h2 className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-gray-400">{title}</h2>
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}

function Field({ label, hint, error, children }: { label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold text-gray-800">{label}</span>
      {children}
      {error ? <span className="block text-xs font-medium text-danger">{error}</span> : hint ? <span className="block text-xs text-gray-500">{hint}</span> : null}
    </label>
  );
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1.5 text-sm font-medium text-danger">{msg}</p> : null;
}

function Toggle({ checked, onChange, label, hint, icon }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string; icon?: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex items-start justify-between gap-4 text-left">
      <span>
        <span className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
          {icon}
          {label}
        </span>
        <span className="mt-0.5 block text-xs text-gray-500">{hint}</span>
      </span>
      <span className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-gradient-primary" : "bg-gray-200")}>
        <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 32 }} className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow", checked ? "right-0.5" : "left-0.5")} />
      </span>
    </button>
  );
}

function AutoTextarea({ value, onChange, className, ...rest }: { value: string; onChange: (v: string) => void; className?: string; placeholder?: string; "aria-label"?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
      className={cn("block w-full resize-none overflow-hidden border-0 bg-transparent p-0 placeholder:text-gray-300 focus:outline-none focus:ring-0", className)}
      {...rest}
    />
  );
}

function TagInput({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim().replace(/,$/, "");
    if (t && !tags.includes(t) && tags.length < 8) onChange([...tags, t.slice(0, 60)]);
    setDraft("");
  };
  return (
    <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 p-1.5 focus-within:border-transparent focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary">
      <AnimatePresence initial={false}>
        {tags.map((t) => (
          <motion.span key={t} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="inline-flex items-center gap-1 rounded-lg bg-primary/10 py-1 pl-2.5 pr-1 text-xs font-semibold text-primary-strong">
            {t}
            <button type="button" onClick={() => onChange(tags.filter((x) => x !== t))} className="rounded p-0.5 hover:bg-primary/15" aria-label={`Remove ${t}`}>
              <X className="size-3" />
            </button>
          </motion.span>
        ))}
      </AnimatePresence>
      <input
        value={draft}
        onChange={(ev) => (ev.target.value.endsWith(",") ? (setDraft(ev.target.value), setTimeout(add)) : setDraft(ev.target.value))}
        onKeyDown={(ev) => {
          if (ev.key === "Enter") {
            ev.preventDefault();
            add();
          } else if (ev.key === "Backspace" && !draft && tags.length) onChange(tags.slice(0, -1));
        }}
        onBlur={add}
        placeholder={tags.length ? "" : "e.g. AI, Automation"}
        aria-label="Add tag"
        className="h-8 min-w-[6rem] flex-1 bg-transparent px-1.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
      />
    </div>
  );
}

function StatusPill({ status }: { status: "Draft" | "Scheduled" | "Live" }) {
  return (
    <span className={cn("hidden shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold sm:inline-flex", status === "Draft" ? "bg-gray-100 text-gray-500" : status === "Scheduled" ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-success/10 text-success")}>
      {status}
    </span>
  );
}

function SaveState({ dirty, saving, state }: { dirty: boolean; saving: boolean; state: FormState }) {
  const text = saving ? null : state.error ? state.error : state.fieldErrors ? "Fix the highlighted fields" : dirty ? "Unsaved changes" : state.ok ? "All changes saved" : null;
  return (
    <AnimatePresence mode="wait">
      {text && (
        <motion.span
          key={text}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className={cn("mr-1 inline-flex items-center gap-1.5 text-sm font-medium", state.error || state.fieldErrors ? "text-danger" : dirty ? "text-amber-600 dark:text-amber-300" : "text-success")}
        >
          {!dirty && state.ok && <CheckCircle2 className="size-4" aria-hidden />}
          {dirty && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
          {text}
        </motion.span>
      )}
    </AnimatePresence>
  );
}
