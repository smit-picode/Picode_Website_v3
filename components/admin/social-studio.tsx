"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, ChevronDown, Copy, GalleryHorizontal, Image as ImageIcon, Layers, Plus, Search, Trash2, X } from "lucide-react";
import { deleteSocialPostAction, duplicateSocialPostAction } from "@/app/admin/social-actions";
import { SocialEditor } from "@/components/admin/social-editor";
import { blankPost, DRAFT_KEY, StatusPill, useWidth } from "@/components/admin/social-shared";
import { ScaledPanorama } from "@/components/social/panorama";
import { Button } from "@/components/ui/button";
import { categoryOf, frameOf, POST_CATEGORIES, POST_STATUSES, STATUS_LABEL, UNCATEGORISED, type PostStatus, type SocialPost } from "@/lib/content/social";
import { formatDate, type DateFormat } from "@/lib/format";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Entry                                                                */
/* ------------------------------------------------------------------ */

export function SocialStudio({ posts, editId, dateFormat }: { posts: SocialPost[]; editId?: string; dateFormat: DateFormat }) {
  const router = useRouter();
  const [fresh, setFresh] = useState<SocialPost | null>(null);

  const open = useCallback((id: string) => router.push(`/admin?tab=social&post=${id}`), [router]);
  const back = useCallback(() => router.push("/admin?tab=social"), [router]);

  if (editId) {
    const stored = posts.find((p) => p.id === editId);
    const post = stored ?? (fresh?.id === editId ? fresh : null);
    if (!post) {
      return (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-surface p-10 text-center">
          <p className="font-medium text-gray-900">This post doesn&apos;t exist (it may have been deleted).</p>
          <Button variant="outline" className="mt-4" onClick={back} leftIcon={<ArrowLeft className="size-4" />}>
            Back to posts
          </Button>
        </div>
      );
    }
    return <SocialEditor key={post.id} initial={post} isNew={!stored} onBack={back} />;
  }

  return (
    <SocialList
      posts={posts}
      dateFormat={dateFormat}
      onOpen={open}
      onNew={(p) => {
        setFresh(p);
        open(p.id);
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* List view                                                            */
/* ------------------------------------------------------------------ */

function SocialList({ posts, dateFormat, onOpen, onNew }: { posts: SocialPost[]; dateFormat: DateFormat; onOpen: (id: string) => void; onNew: (p: SocialPost) => void }) {
  const router = useRouter();
  const [filter, setFilter] = useState<PostStatus | "all">("all");
  const [kind, setKind] = useState<"all" | "carousel" | "single">("all");
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isCarousel = (p: SocialPost) => p.slides.length > 1;
  const query = q.trim().toLowerCase();
  // Each filter's counts reflect the other active filters, so the numbers always add up.
  const byKind = (p: SocialPost) => kind === "all" || (kind === "carousel") === isCarousel(p);
  const byStatus = (p: SocialPost) => filter === "all" || p.status === filter;
  const byCat = (p: SocialPost) => cat === "all" || categoryOf(p) === cat;
  const bySearch = (p: SocialPost) => !query || p.title.toLowerCase().includes(query) || categoryOf(p).toLowerCase().includes(query);
  const shown = posts.filter((p) => byKind(p) && byStatus(p) && byCat(p) && bySearch(p));
  const catCounts = new Map<string, number>();
  for (const p of posts.filter((x) => byKind(x) && byStatus(x) && bySearch(x))) catCounts.set(categoryOf(p), (catCounts.get(categoryOf(p)) ?? 0) + 1);
  const cats = [...POST_CATEGORIES, UNCATEGORISED].filter((c) => catCounts.has(c));
  const filtered = kind !== "all" || filter !== "all" || cat !== "all" || Boolean(query);

  const duplicate = (id: string) =>
    start(async () => {
      setError(null);
      const r = await duplicateSocialPostAction(id);
      if (!r.ok) return setError(r.error);
      router.refresh();
      onOpen(r.post.id);
    });

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Post type */}
          <div className="flex gap-1 rounded-xl border border-gray-200 bg-surface p-1" role="radiogroup" aria-label="Post type">
            {(
              [
                ["all", "All posts", null],
                ["carousel", "Carousels", Layers],
                ["single", "Single images", ImageIcon],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={cn("inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors", kind === k ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-500 hover:text-gray-900")}
              >
                {Icon && <Icon className="size-3.5" aria-hidden />}
                {label}
                <span className="text-xs opacity-60">{posts.filter((p) => byStatus(p) && byCat(p) && bySearch(p) && (k === "all" || (k === "carousel") === isCarousel(p))).length}</span>
              </button>
            ))}
          </div>
          {/* Status */}
          <div className="flex gap-1 rounded-xl border border-gray-200 bg-surface p-1" role="radiogroup" aria-label="Status">
            {(["all", ...POST_STATUSES] as const).map((f) => (
              <button
                key={f}
                type="button"
                role="radio"
                aria-checked={filter === f}
                onClick={() => setFilter(f)}
                className={cn("rounded-lg px-3 py-1.5 text-sm transition-colors", filter === f ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-500 hover:text-gray-900")}
              >
                {f === "all" ? "Any status" : STATUS_LABEL[f]}
                <span className="ml-1.5 text-xs opacity-60">{posts.filter((p) => byKind(p) && byCat(p) && bySearch(p) && (f === "all" || p.status === f)).length}</span>
              </button>
            ))}
          </div>
          <label className="relative min-w-[12rem] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts" className="w-full rounded-xl border border-gray-200 bg-surface py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
          </label>
          <div className="relative ml-auto">
            <Button onClick={() => setMenu((m) => !m)} leftIcon={<Plus className="size-4" aria-hidden />} rightIcon={<ChevronDown className="size-4" aria-hidden />} aria-expanded={menu}>
              New post
            </Button>
            {menu && <NewMenu posts={posts} onClose={() => setMenu(false)} onBlank={(k) => onNew(blankPost(k))} onCopy={duplicate} />}
          </div>
        </div>

        {/* Categories */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Category">
          <span className="shrink-0 text-xs font-medium uppercase tracking-wider text-gray-400">Category</span>
          {(["all", ...cats] as string[]).map((c) => {
            const on = cat === c;
            const count = c === "all" ? [...catCounts.values()].reduce((a, b) => a + b, 0) : catCounts.get(c) ?? 0;
            return (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setCat(c)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors",
                  on ? "border-primary bg-primary/10 text-primary-strong" : "border-gray-200 bg-surface text-gray-600 hover:border-gray-300 hover:text-gray-900",
                )}
              >
                {c === "all" ? "All" : c}
                <span className="text-xs opacity-60">{count}</span>
              </button>
            );
          })}
          {cat !== "all" && !catCounts.has(cat) && (
            <span className="shrink-0 text-xs text-gray-400">No “{cat}” posts match the other filters.</span>
          )}
        </div>

        <div className="flex items-center gap-3 text-sm text-gray-500">
          <span>
            Showing <span className="text-gray-900">{shown.length}</span> of {posts.length} posts
          </span>
          {filtered && (
            <button
              type="button"
              onClick={() => {
                setKind("all");
                setFilter("all");
                setCat("all");
                setQ("");
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            >
              <X className="size-3.5" /> Clear filters
            </button>
          )}
        </div>
      </div>

      {error && <p className="rounded-xl bg-danger/10 px-4 py-2 text-sm text-danger">{error}</p>}

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-surface p-10 text-center">
          <GalleryHorizontal className="mx-auto size-8 text-gray-300" aria-hidden />
          <p className="mt-3 font-medium text-gray-900">{posts.length ? "No posts match" : "No posts yet"}</p>
          <p className="mt-1 text-sm text-gray-500">Create a carousel or a single image with “New post”.</p>
        </div>
      ) : (
        <ul className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4", pending && "pointer-events-none opacity-70")}>
          {shown.map((p) => (
            <li key={p.id} className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-surface shadow-soft transition-shadow hover:shadow-float">
              <button type="button" onClick={() => onOpen(p.id)} className="relative block text-left" aria-label={`Edit ${p.title}`}>
                <Thumb post={p} />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-gray-950/70 px-2 py-0.5 text-[0.6875rem] text-white backdrop-blur">
                  {p.slides.length > 1 ? <Layers className="size-3" /> : <ImageIcon className="size-3" />}
                  {p.slides.length > 1 ? `${p.slides.length} slides` : "Single image"}
                </span>
              </button>
              <div className="flex flex-1 flex-col gap-2 p-4">
                <button type="button" onClick={() => onOpen(p.id)} className="text-left font-medium leading-snug text-gray-900 hover:text-primary-strong">
                  {p.title}
                </button>
                <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-gray-500">
                  <StatusPill status={p.status} />
                  <button type="button" onClick={() => setCat(categoryOf(p))} className="rounded-full bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-medium text-primary-strong hover:bg-primary/15" title="Show this category">
                    {categoryOf(p)}
                  </button>
                  <span>Updated {formatDate(p.updatedAt, dateFormat)}</span>
                </div>
                <div className="flex items-center gap-1 border-t border-gray-100 pt-2">
                  <button type="button" onClick={() => onOpen(p.id)} className="rounded-lg px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900">
                    Edit
                  </button>
                  <button type="button" onClick={() => duplicate(p.id)} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900">
                    <Copy className="size-3.5" /> Duplicate
                  </button>
                  <span className="ml-auto">
                    {confirm === p.id ? (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirm(null);
                            start(async () => {
                              await deleteSocialPostAction(p.id);
                              try {
                                localStorage.removeItem(DRAFT_KEY(p.id));
                              } catch {}
                              router.refresh();
                            });
                          }}
                          className="rounded-lg bg-danger px-2.5 py-1.5 text-xs font-medium text-white"
                        >
                          Delete
                        </button>
                        <button type="button" onClick={() => setConfirm(null)} className="rounded-lg px-2 py-1.5 text-xs text-gray-500 hover:bg-gray-100">
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirm(p.id)} className="inline-flex size-8 items-center justify-center rounded-lg text-gray-400 hover:bg-danger/10 hover:text-danger" aria-label={`Delete ${p.title}`} title="Delete">
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Thumb({ post }: { post: SocialPost }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  return (
    <div ref={ref} className="flex aspect-[4/5] w-full items-center justify-center overflow-hidden bg-gray-100">
      {w > 0 && <ScaledPanorama post={post} scale={Math.min(w / frameOf(post.ratio).w, (w * 1.25) / frameOf(post.ratio).h)} only={0} width={1} />}
    </div>
  );
}

function NewMenu({ posts, onClose, onBlank, onCopy }: { posts: SocialPost[]; onClose: () => void; onBlank: (k: "single" | "carousel") => void; onCopy: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [onClose]);
  const list = posts.filter((p) => p.title.toLowerCase().includes(q.trim().toLowerCase()));
  const item = "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-gray-100";
  return (
    <div ref={ref} className="absolute right-0 z-30 mt-2 w-80 rounded-2xl border border-gray-200 bg-surface p-2 shadow-float">
      <button type="button" className={item} onClick={() => onBlank("carousel")}>
        <Layers className="mt-0.5 size-4 text-primary-strong" />
        <span>
          <span className="block text-sm text-gray-900">Blank carousel</span>
          <span className="block text-xs text-gray-500">Cover, one statement and a call to action</span>
        </span>
      </button>
      <button type="button" className={item} onClick={() => onBlank("single")}>
        <ImageIcon className="mt-0.5 size-4 text-primary-strong" />
        <span>
          <span className="block text-sm text-gray-900">Blank single image</span>
          <span className="block text-xs text-gray-500">One image (pick its shape in the editor)</span>
        </span>
      </button>
      <div className="mt-1 border-t border-gray-100 px-3 pb-1 pt-3 text-xs text-gray-500">Or start from a copy of…</div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a post" className="mx-1 mb-1 w-[calc(100%-0.5rem)] rounded-lg border border-gray-200 bg-surface px-2.5 py-1.5 text-sm outline-none focus:border-primary" />
      <div className="max-h-56 overflow-y-auto">
        {list.map((p) => (
          <button
            key={p.id}
            type="button"
            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-100"
            onClick={() => {
              onClose();
              onCopy(p.id);
            }}
          >
            <span className="truncate">{p.title}</span>
            <span className="shrink-0 text-xs text-gray-400">{p.slides.length}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
