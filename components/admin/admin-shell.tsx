"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, Suspense, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  Building2,
  Contact,
  CornerDownLeft,
  ExternalLink,
  FileText,
  FolderKanban,
  HelpCircle,
  Home,
  Inbox,
  Info,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Navigation,
  Newspaper,
  PenSquare,
  Scale,
  Search,
  Share2,
  SlidersHorizontal,
  UserRoundSearch,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { logoutAction } from "@/app/admin/actions";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { PAGE_ADMIN_HREF, PAGE_KEYS, PAGE_LABELS } from "@/lib/content/page-content";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Navigation model                                                     */
/* ------------------------------------------------------------------ */

type NavItem = { id: string; label: string; icon: LucideIcon; hint: string; badge?: "inquiries" | "applications" };
const GROUPS: { title: string | null; items: NavItem[] }[] = [
  { title: null, items: [{ id: "overview", label: "Overview", icon: LayoutDashboard, hint: "What's happening on the website" }] },
  {
    title: "Inbox",
    items: [
      { id: "inquiries", label: "Inquiries", icon: Inbox, hint: "Project briefs and messages", badge: "inquiries" },
      { id: "applications", label: "Applications", icon: UserRoundSearch, hint: "Job applications and resumes", badge: "applications" },
    ],
  },
  {
    title: "Website",
    items: [
      { id: "home", label: "Home", icon: Home, hint: "Hero, offerings, AI lifecycle, tech stack" },
      { id: "about", label: "About", icon: Info, hint: "Mission, values, why Picode" },
      { id: "services", label: "Services", icon: Layers, hint: "Services, industries, engagement models, FAQs, page text" },
      { id: "case-studies", label: "Case studies", icon: FolderKanban, hint: "Projects shown on the homepage" },
      { id: "blog", label: "Blog", icon: Newspaper, hint: "Articles and the blog page header" },
      { id: "careers", label: "Careers", icon: Briefcase, hint: "Job posts and the careers page text" },
      { id: "contact", label: "Contact", icon: Contact, hint: "Project brief and offices headings" },
      { id: "legal", label: "Legal pages", icon: Scale, hint: "Privacy policy and terms of service" },
    ],
  },
  {
    title: "Site-wide",
    items: [
      { id: "navigation", label: "Navigation & footer", icon: Navigation, hint: "Header links and footer" },
      { id: "assistant", label: "Assistant FAQs", icon: HelpCircle, hint: "What the site assistant answers" },
      { id: "offices", label: "Offices", icon: Building2, hint: "Addresses, phones and the globe" },
    ],
  },
  {
    title: "Marketing",
    items: [{ id: "social", label: "Social posts", icon: Share2, hint: "LinkedIn post & carousel templates" }],
  },
  {
    title: "Settings",
    items: [
      { id: "settings", label: "Contact settings", icon: Mail, hint: "Emails, WhatsApp, reply time" },
      { id: "preferences", label: "Settings", icon: SlidersHorizontal, hint: "Formats, email (SMTP), backup & restore" },
      { id: "users", label: "Users & roles", icon: Users, hint: "Who can sign in and what they can do" },
    ],
  },
];
const ALL = GROUPS.flatMap((g) => g.items);
/** Admin sections with an SEO tab (label, tab id). */
const SEO_ADMIN: [string, string][] = [
  ["Home", "home"],
  ["About", "about"],
  ["Services", "services"],
  ["Blog", "blog"],
  ["Careers", "careers"],
  ["Contact", "contact"],
  ["Legal pages", "legal"],
];
/** Whether an admin link leads to a section the user can open. */
function allowedHref(href: string, allowed: string[]) {
  if (href.startsWith("/admin/blog")) return allowed.includes("blog");
  const tab = new URL(href, "http://x").searchParams.get("tab") ?? "overview";
  return allowed.includes(tab);
}
const hrefFor = (id: string) => (id === "overview" ? "/admin" : `/admin?tab=${id}`);

type Counts = { inquiries: number; applications: number };
export type ShellUser = { name: string; login: string; roleLabel: string };

/** Which section the current URL belongs to (sub-pages like /admin/blog/<slug> → "blog"). */
function useCurrent() {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  if (tab === "jobs") return "careers";
  if (tab) return tab;
  if (pathname.startsWith("/admin/blog")) return "blog";
  return "overview";
}

/* ------------------------------------------------------------------ */
/* Shell                                                                */
/* ------------------------------------------------------------------ */

/** Sidebar items whose website module is switched off (Admin → Settings → Website modules). */
const OffModules = createContext<string[]>([]);
/** Admin sections the signed-in user's role can open (everything else is left out of the menus). */
const Allowed = createContext<string[]>([]);

export function AdminShell({
  user,
  counts,
  off = [],
  allowed,
  children,
}: {
  user: ShellUser;
  counts: Counts;
  off?: string[];
  allowed: string[];
  children: ReactNode;
}) {
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const pathname = usePathname();

  // Ctrl/Cmd+K opens the quick-jump search anywhere in the admin.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        // The blog editor uses Ctrl+K for links while typing in the article.
        if ((e.target as HTMLElement)?.closest?.(".ProseMirror")) return;
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the mobile drawer after navigating.
  useEffect(() => setDrawer(false), [pathname]);

  return (
    <Allowed.Provider value={allowed}>
    <OffModules.Provider value={off}>
    <div className="admin-ui min-h-screen bg-surface-muted lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-gray-200/70 bg-background/70 backdrop-blur-xl lg:flex">
        <Sidebar user={user} counts={counts} onSearch={() => setPalette(true)} />
      </aside>

      {/* Drawer (mobile) */}
      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-gray-950/40 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              className="absolute inset-y-0 left-0 flex w-72 flex-col bg-background shadow-2xl"
            >
              <Sidebar
                user={user}
                counts={counts}
                onSearch={() => {
                  setDrawer(false);
                  setPalette(true);
                }}
                onClose={() => setDrawer(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-gray-200/70 bg-background/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <button type="button" onClick={() => setDrawer(true)} className="-ml-1 inline-flex size-10 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 lg:hidden" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <Logo href="/admin" className="h-7 lg:hidden" />
          <Suspense>
            <Crumb />
          </Suspense>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPalette(true)}
              className="hidden h-10 items-center gap-2 rounded-xl border border-gray-200 bg-surface px-3 text-sm text-gray-400 transition-colors hover:border-gray-300 hover:text-gray-600 md:inline-flex md:w-64"
            >
              <Search className="size-4" aria-hidden />
              Jump to…
              <kbd className="ml-auto rounded-md border border-gray-200 px-1.5 py-0.5 font-mono text-[0.6875rem]">Ctrl K</kbd>
            </button>
            <button type="button" onClick={() => setPalette(true)} className="inline-flex size-10 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100 md:hidden" aria-label="Search the admin">
              <Search className="size-5" />
            </button>
            <a href="/" target="_blank" rel="noreferrer" className="hidden h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 sm:inline-flex">
              View site <ExternalLink className="size-3.5" aria-hidden />
            </a>
            <ThemeToggle />
          </div>
        </header>

        <main className="w-full px-4 py-8 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>

      <Suspense>
        <CommandPalette open={palette} onClose={() => setPalette(false)} counts={counts} />
      </Suspense>
    </div>
    </OffModules.Provider>
    </Allowed.Provider>
  );
}

function Crumb() {
  const current = useCurrent();
  const pathname = usePathname();
  const item = ALL.find((i) => i.id === current);
  const sub = pathname.startsWith("/admin/blog/") ? (pathname.endsWith("/new") ? "New article" : "Edit article") : null;
  return (
    <p className="hidden min-w-0 items-center gap-2 truncate text-sm text-gray-500 lg:flex">
      <span>Admin</span>
      <span aria-hidden>/</span>
      <span className={cn(!sub && "font-medium text-gray-900")}>{item?.label ?? (current === "account" ? "My account" : "")}</span>
      {sub && (
        <>
          <span aria-hidden>/</span>
          <span className="font-medium text-gray-900">{sub}</span>
        </>
      )}
    </p>
  );
}

function Sidebar({ user, counts, onSearch, onClose }: { user: ShellUser; counts: Counts; onSearch: () => void; onClose?: () => void }) {
  // (onClose also closes the mobile drawer after picking a section)
  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Logo href="/admin" className="h-8" />
        {onClose && (
          <button type="button" onClick={onClose} className="inline-flex size-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Close menu">
            <X className="size-5" />
          </button>
        )}
      </div>
      <div className="px-3">
        <button
          type="button"
          onClick={onSearch}
          className="flex w-full items-center gap-2 rounded-xl border border-gray-200 bg-surface px-3 py-2 text-sm text-gray-400 transition-colors hover:border-gray-300 hover:text-gray-600 lg:hidden"
        >
          <Search className="size-4" aria-hidden /> Jump to…
        </button>
      </div>
      <nav aria-label="Admin sections" className="no-scrollbar flex-1 overflow-y-auto px-3 py-3">
        <Suspense>
          <NavGroups counts={counts} onNavigate={onClose} />
        </Suspense>
      </nav>
      <div className="shrink-0 border-t border-gray-200/70 p-3">
        <div className="flex items-center gap-1 rounded-xl">
          <Link
            href="/admin?tab=account"
            onClick={onClose}
            title="My account"
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-gray-100/80"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-primary font-display text-sm font-bold uppercase text-white">
              {(user.name || user.login).charAt(0)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-gray-900">{user.name || user.login}</span>
              <span className="block truncate text-xs text-gray-500">{user.roleLabel}</span>
            </span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="inline-flex size-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-danger/10 hover:text-danger" aria-label="Sign out" title="Sign out">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </div>
    </>
  );
}

function NavGroups({ counts, onNavigate }: { counts: Counts; onNavigate?: () => void }) {
  const off = useContext(OffModules);
  const allowed = useContext(Allowed);
  const current = useCurrent();
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => allowed.includes(i.id)) })).filter((g) => g.items.length > 0);
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.title ?? "top"}>
          {g.title && <p className="mb-1.5 px-3 font-display text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-gray-400">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map(({ id, label, icon: Icon, badge }) => {
              const on = current === id;
              const n = badge ? counts[badge] : 0;
              const disabled = off.includes(id);
              return (
                <li key={id}>
                  <Link
                    href={hrefFor(id)}
                    onClick={onNavigate}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                      on ? "text-gray-900" : "text-gray-500 hover:bg-gray-100/80 hover:text-gray-900",
                    )}
                  >
                    {on && <motion.span layoutId="admin-nav-active" className="absolute inset-0 rounded-xl bg-surface shadow-soft ring-1 ring-gray-200/80" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                    <Icon className={cn("relative size-4", on && "text-primary-strong")} aria-hidden />
                    <span className={cn("relative flex-1 truncate", disabled && "opacity-60")}>{label}</span>
                    {disabled && (
                      <span className="relative rounded-full bg-gray-200/80 px-1.5 py-px text-[0.625rem] font-semibold uppercase tracking-wide text-gray-500" title="Switched off on the website (Settings → Website modules)">
                        Off
                      </span>
                    )}
                    {n > 0 && <span className="relative rounded-full bg-gradient-primary px-1.5 py-px text-[0.6875rem] font-semibold text-white">{n}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Quick-jump palette (Ctrl/Cmd+K)                                       */
/* ------------------------------------------------------------------ */

type Cmd = { id: string; label: string; hint: string; group: string; icon: LucideIcon; href: string; external?: boolean; keywords?: string };

function CommandPalette({ open, onClose, counts }: { open: boolean; onClose: () => void; counts: Counts }) {
  const router = useRouter();
  const allowed = useContext(Allowed);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const commands: Cmd[] = useMemo(
    () => [
      ...ALL.map((i) => ({
        id: i.id,
        label: i.label,
        hint: i.badge && counts[i.badge] ? `${counts[i.badge]} new · ${i.hint}` : i.hint,
        group: "Go to",
        icon: i.icon,
        href: hrefFor(i.id),
      })),
      ...PAGE_KEYS.map((k) => ({
        id: `page-${k}`,
        label: `Edit ${PAGE_LABELS[k].title} content`,
        hint: PAGE_LABELS[k].description,
        group: "Page content",
        icon: FileText,
        href: PAGE_ADMIN_HREF[k],
        keywords: "page text copy content headings",
      })),
      ...SEO_ADMIN.map(([label, tab]) => ({
        id: `seo-${tab}`,
        label: `${label} SEO`,
        hint: "Search title, meta description, keywords and sharing",
        group: "SEO",
        icon: Search,
        href: `/admin?tab=${tab}&view=seo`,
        keywords: "seo google meta description keywords title search ranking",
      })),
      { id: "new-article", label: "Write a new article", hint: "Opens the blog editor", group: "Actions", icon: PenSquare, href: "/admin/blog/new", keywords: "blog post create" },
      { id: "backup", label: "Back up or restore data", hint: "Export or import everything as JSON", group: "Actions", icon: SlidersHorizontal, href: "/admin?tab=preferences", keywords: "export import json backup" },
      { id: "smtp", label: "Email (SMTP) settings", hint: "Where inquiry notifications are sent from", group: "Actions", icon: Mail, href: "/admin?tab=preferences", keywords: "mail smtp mailjet notifications" },
      { id: "account", label: "My account", hint: "Your name and password", group: "Actions", icon: Users, href: "/admin?tab=account", keywords: "password profile sign in" },
      { id: "site", label: "Open the website", hint: "In a new tab", group: "Actions", icon: ExternalLink, href: "/", external: true },
    ].filter((c: Cmd) => c.external || allowedHref(c.href, allowed)),
    [counts, allowed],
  );

  const results = useMemo(() => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return commands;
    return commands
      .map((c) => {
        const hay = `${c.label} ${c.hint} ${c.group} ${c.keywords ?? ""}`.toLowerCase();
        const ok = terms.every((t) => hay.includes(t));
        const score = c.label.toLowerCase().startsWith(terms[0]!) ? 2 : c.label.toLowerCase().includes(terms[0]!) ? 1 : 0;
        return ok ? { c, score } : null;
      })
      .filter((x): x is { c: Cmd; score: number } => Boolean(x))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.c);
  }, [q, commands]);

  useEffect(() => {
    if (!open) return;
    setQ("");
    setSel(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(t);
  }, [open]);
  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const run = (c: Cmd | undefined) => {
    if (!c) return;
    onClose();
    if (c.external) window.open(c.href, "_blank", "noopener");
    else router.push(c.href);
  };

  let lastGroup = "";
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Jump to">
          <motion.button type="button" aria-label="Close" tabIndex={-1} className="absolute inset-0 cursor-default bg-gray-950/40 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-gray-200 bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-gray-100 px-4">
              <Search className="size-5 shrink-0 text-gray-400" aria-hidden />
              <input
                ref={inputRef}
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSel((s) => Math.min(results.length - 1, s + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSel((s) => Math.max(0, s - 1));
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    run(results[sel]);
                  } else if (e.key === "Escape") onClose();
                }}
                placeholder="Search sections, pages and actions…"
                aria-label="Search the admin"
                className="h-14 min-w-0 flex-1 bg-transparent text-[0.9375rem] text-gray-900 placeholder:text-gray-400 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              <kbd className="rounded-md border border-gray-200 px-1.5 py-0.5 font-mono text-[0.6875rem] text-gray-400">Esc</kbd>
            </div>
            <ul ref={listRef} className="max-h-[55vh] overflow-y-auto p-2" role="listbox" data-lenis-prevent>
              {results.length === 0 && <li className="px-3 py-10 text-center text-sm text-gray-500">Nothing matches “{q}”.</li>}
              {results.map((c, i) => {
                const header = c.group !== lastGroup ? c.group : null;
                lastGroup = c.group;
                const Icon = c.icon;
                return (
                  <li key={c.id} role="option" aria-selected={i === sel}>
                    {header && <p className="px-3 pb-1 pt-3 font-display text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-gray-400">{header}</p>}
                    <button
                      type="button"
                      data-index={i}
                      onMouseMove={() => setSel(i)}
                      onClick={() => run(c)}
                      className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left", i === sel ? "bg-primary/10" : "")}
                    >
                      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", i === sel ? "bg-surface text-primary-strong shadow-soft" : "bg-gray-100 text-gray-500")}>
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-gray-900">{c.label}</span>
                        <span className="block truncate text-xs text-gray-500">{c.hint}</span>
                      </span>
                      {i === sel && <CornerDownLeft className="size-4 shrink-0 text-gray-400" aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center gap-4 border-t border-gray-100 px-4 py-2.5 text-[0.6875rem] text-gray-400">
              <span>↑↓ to move</span>
              <span>Enter to open</span>
              <span className="ml-auto">Ctrl K anywhere in the admin</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
