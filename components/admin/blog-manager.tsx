"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ExternalLink, Eye, EyeOff, FileText, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { deleteBlogPostAction, setBlogPostPublishedAction } from "@/app/admin/actions";
import { BlogCover } from "@/components/blog/cover";
import { ButtonLink } from "@/components/ui/button";
import { readingMinutes, type BlogPost } from "@/lib/content/blog";
import { formatDate, type DateFormat } from "@/lib/format";
import { cn } from "@/lib/utils";

export function BlogManager({ posts, dateFormat }: { posts: BlogPost[]; dateFormat: DateFormat }) {
  const [confirm, setConfirm] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const now = Date.now();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          {posts.filter((p) => p.published).length} published · {posts.filter((p) => !p.published).length} drafts
        </p>
        <ButtonLink href="/admin/blog/new" leftIcon={<Plus className="size-4" aria-hidden />}>
          New article
        </ButtonLink>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-surface p-10 text-center">
          <FileText className="mx-auto size-8 text-gray-300" aria-hidden />
          <p className="mt-3 font-semibold text-gray-900">No articles yet</p>
        </div>
      ) : (
        <ul className={cn("divide-y divide-gray-100 rounded-2xl border border-gray-100 bg-surface shadow-soft", pending && "opacity-70")}>
          {posts.map((p) => {
            const scheduled = p.published && Date.parse(p.publishedAt) > now;
            return (
              <li key={p.slug} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <BlogCover style={p.cover} image={p.coverImage} category={p.category} seed={p.slug} className="h-16 w-28 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/blog/${p.slug}`} className="font-semibold text-gray-900 hover:text-primary-strong">
                      {p.title}
                    </Link>
                    {p.featured && <Star className="size-4 fill-amber-400 text-amber-400" aria-label="Featured" />}
                    <span className={cn("rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold", !p.published ? "bg-gray-100 text-gray-500" : scheduled ? "bg-amber-500/10 text-amber-700 dark:text-amber-300" : "bg-success/10 text-success")}>
                      {!p.published ? "Draft" : scheduled ? "Scheduled" : "Live"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {p.category} · {formatDate(p.publishedAt, dateFormat)} · {readingMinutes(p.body)} min
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <IconBtn label={p.published ? "Unpublish" : "Publish"} onClick={() => start(() => setBlogPostPublishedAction(p.slug, !p.published))}>
                    {p.published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </IconBtn>
                  {p.published && !scheduled && (
                    <a href={`/blog/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex size-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900" aria-label="View on site" title="View on site">
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                  <Link href={`/admin/blog/${p.slug}`} className="inline-flex size-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900" aria-label="Edit" title="Edit">
                    <Pencil className="size-4" />
                  </Link>
                  {confirm === p.slug ? (
                    <span className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirm(null);
                          start(() => deleteBlogPostAction(p.slug));
                        }}
                        className="rounded-lg bg-danger px-2.5 py-1.5 text-xs font-semibold text-white"
                      >
                        Delete
                      </button>
                      <button type="button" onClick={() => setConfirm(null)} className="rounded-lg px-2 py-1.5 text-xs text-gray-500 hover:bg-gray-100">
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <IconBtn label="Delete" danger onClick={() => setConfirm(p.slug)}>
                      <Trash2 className="size-4" />
                    </IconBtn>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("inline-flex size-9 items-center justify-center rounded-lg text-gray-500 transition-colors", danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-gray-100 hover:text-gray-900")}
    >
      {children}
    </button>
  );
}
