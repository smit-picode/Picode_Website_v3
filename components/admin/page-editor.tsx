"use client";

import Link from "next/link";
import { ArrowRight, Globe, HelpCircle, Home, Info, Layers, Mail, Navigation, Newspaper, Users } from "lucide-react";
import { resetPageContentAction, savePageContentAction } from "@/app/admin/actions";
import { ContentForm } from "@/components/admin/content-form";
import { PAGE_FORMS } from "@/components/admin/page-forms";
import { PAGE_KEYS, PAGE_LABELS, type PageKey } from "@/lib/content/page-content";
import { formatDateTime, type Preferences } from "@/lib/format";
import { cn } from "@/lib/utils";

const ICONS: Record<PageKey, typeof Home> = {
  home: Home,
  about: Info,
  servicesPage: Layers,
  careers: Users,
  contact: Mail,
  blog: Newspaper,
  assistant: HelpCircle,
  site: Navigation,
};

/** Admin → Pages: pick a page, edit it with a friendly form. */
export function PageEditor({
  page,
  doc,
  updatedAt,
  preferences,
}: {
  page: PageKey;
  doc: Record<string, unknown>;
  updatedAt: Partial<Record<PageKey, string>>;
  preferences: Preferences;
}) {
  const info = PAGE_LABELS[page];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <nav aria-label="Pages" className="lg:sticky lg:top-24">
        <ul className="flex gap-1 overflow-x-auto lg:flex-col">
          {PAGE_KEYS.map((k) => {
            const Icon = ICONS[k];
            const on = k === page;
            return (
              <li key={k} className="shrink-0">
                <Link
                  href={`/admin?tab=pages&page=${k}`}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    on ? "bg-surface text-gray-900 shadow-soft ring-1 ring-gray-200/80" : "text-gray-500 hover:bg-surface/70 hover:text-gray-900",
                  )}
                >
                  <Icon className={cn("size-4", on && "text-primary-strong")} aria-hidden />
                  <span className="whitespace-nowrap">{PAGE_LABELS[k].title}</span>
                  {on && <ArrowRight className="ml-auto hidden size-3.5 text-gray-400 lg:block" aria-hidden />}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="mt-6 hidden items-start gap-2 text-xs leading-relaxed text-gray-400 lg:flex">
          <Globe className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Everything here is stored in the database and goes live as soon as you save.
        </p>
      </nav>

      <div className="min-w-0">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-semibold text-gray-900">{info.title}</h2>
          <p className="mt-1 text-sm text-gray-500">
            {info.description}
            {updatedAt[page] && <> · Last saved {formatDateTime(updatedAt[page]!, preferences)}</>}
          </p>
        </div>
        <ContentForm
          key={page}
          def={PAGE_FORMS[page]}
          initial={doc}
          viewHref={info.href}
          onSave={(d) => savePageContentAction(page, d)}
          onReset={() => resetPageContentAction(page)}
        />
      </div>
    </div>
  );
}
