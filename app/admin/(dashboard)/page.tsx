import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Briefcase, Database, Download, FileText, FolderKanban, Inbox, Lock, Mail, MailOpen, PenSquare, Share2, UserRoundSearch, Users } from "lucide-react";
import { AccountPanel } from "@/components/admin/account-panel";
import { UsersManager } from "@/components/admin/users-manager";
import { canOpenTab, SUPER_ADMIN, type Permission } from "@/lib/content/roles";
import { RolesManager } from "@/components/admin/roles-manager";
import { listRoles } from "@/lib/server/roles";
import { listUsers } from "@/lib/server/users";
import { ApplicationsBoard } from "@/components/admin/applications-board";
import { BlogManager } from "@/components/admin/blog-manager";
import { CaseStudiesManager } from "@/components/admin/case-studies-manager";
import { InquiryList } from "@/components/admin/inquiry-list";
import { LegalEditor } from "@/components/admin/legal-editor";
import { getLegalDocumentForAdmin } from "@/lib/server/legal-content";
import { ServicesEditor } from "@/components/admin/services-editor";
import { SiteSettings } from "@/components/admin/site-settings";
import { JobsManager } from "@/components/admin/jobs-manager";
import { OfficesManager } from "@/components/admin/offices-manager";
import { PageEditor } from "@/components/admin/page-editor";
import { SettingsForm } from "@/components/admin/settings-form";
import { SeoEditor } from "@/components/admin/seo-editor";
import { DEFAULT_SEO, SEO_PAGES, type SeoPageKey } from "@/lib/content/seo";
import { getSeo } from "@/lib/server/seo";
import { siteConfig } from "@/lib/site";
import { SocialStudio } from "@/components/admin/social-studio";
import { listSocialPosts } from "@/lib/server/social";
import { requireAdmin } from "@/lib/server/auth";
import { stripImages } from "@/lib/content/blog";
import { listPosts } from "@/lib/server/blog";
import { listApplications, listJobs } from "@/lib/server/careers";
import { formatDate, formatDateTime, type Preferences } from "@/lib/format";
import { getServicesContent, servicesContentIsCustom } from "@/lib/server/site-content";
import { mailStatus } from "@/lib/server/mail-config";
import { PAGE_ADMIN_HREF, PAGE_KEYS, PAGE_LABELS, type PageKey } from "@/lib/content/page-content";
import { getPageContent, pageContentUpdatedAt } from "@/lib/server/page-content";
import { getCaseStudies, getOffices, getPreferences, getSettings, getSmtp, listInquiries } from "@/lib/server/store";
import { officePlace } from "@/lib/content/types";
import { getModules } from "@/lib/server/modules";

const TABS = [
  "overview",
  "inquiries",
  "applications",
  "home",
  "about",
  "services",
  "case-studies",
  "blog",
  "careers",
  "contact",
  "legal",
  "navigation",
  "assistant",
  "offices",
  "social",
  "settings",
  "preferences",
  "users",
  "account",
] as const;
type Tab = (typeof TABS)[number];

/** Tabs that are just one page's text. */
const TEXT_TABS: Partial<Record<Tab, PageKey>> = { home: "home", about: "about", contact: "contact", navigation: "site", assistant: "assistant" };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: { tab?: string; job?: string; page?: string; view?: string; post?: string; denied?: string };
}) {
  const me = await requireAdmin();
  // Old addresses (the former "Pages" module and the "Jobs" tab) still work.
  if (searchParams.tab === "pages") {
    const k = (PAGE_KEYS as readonly string[]).includes(searchParams.page ?? "") ? (searchParams.page as PageKey) : "home";
    redirect(PAGE_ADMIN_HREF[k]);
  }
  if (searchParams.tab === "jobs") redirect("/admin?tab=careers");
  const tab: Tab = (TABS as readonly string[]).includes(searchParams.tab ?? "") ? (searchParams.tab as Tab) : "overview";
  // Sections outside this user's role (e.g. HR opening Inquiries from an old link).
  if (!canOpenTab(me.permissions, tab)) return <NoAccess role={me.roleLabel} />;
  const allowedTo = (perm: Permission) => me.permissions.includes(perm);
  const textView = searchParams.view === "text";
  const seoView = searchParams.view === "seo";

  if (tab === "account") {
    return (
      <>
        <PageTitle title="My account" subtitle="Your name and password." />
        <AccountPanel name={me.name} login={me.login} roleLabel={me.roleLabel} permissions={me.permissions} />
      </>
    );
  }

  if (tab === "users") {
    const rolesView = searchParams.view === "roles";
    const [users, roles, prefs] = await Promise.all([listUsers(), listRoles(), getPreferences()]);
    const subTabs = (
      <nav aria-label="Views" className="-mt-3 mb-8 flex gap-1 border-b border-gray-200">
        {[
          { label: `Users (${users.length})`, href: "/admin?tab=users", on: !rolesView },
          { label: `Roles (${roles.length})`, href: "/admin?tab=users&view=roles", on: rolesView },
        ].map((v) => (
          <Link
            key={v.href}
            href={v.href}
            aria-current={v.on ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm transition-colors ${v.on ? "border-primary text-gray-900" : "border-transparent text-gray-500 hover:text-gray-900"}`}
          >
            {v.label}
          </Link>
        ))}
      </nav>
    );
    const isSuper = me.role === SUPER_ADMIN;
    return (
      <>
        <PageTitle
          title="Users & roles"
          subtitle={
            rolesView
              ? "Roles decide what each person can see and change. Edit them, or add your own."
              : "Who can sign in to the admin and what each person can see and change."
          }
        />
        {subTabs}
        {rolesView ? (
          <RolesManager roles={roles} />
        ) : (
          <UsersManager
            meId={me.id}
            isSuper={isSuper}
            roles={roles.map(({ key, label, description }) => ({ key, label, description }))}
            users={users.map((u) => ({
              id: u.id,
              login: u.login,
              name: u.name,
              email: u.email,
              role: u.role,
              roleLabel: u.roleLabel,
              active: u.active,
              lastLogin: u.lastLoginAt ? formatDateTime(u.lastLoginAt, prefs) : null,
            }))}
          />
        )}
      </>
    );
  }

  const [inquiries, offices, settings, caseStudies, preferences] = await Promise.all([
    allowedTo("inquiries") ? listInquiries() : Promise.resolve([]),
    getOffices(),
    getSettings(),
    getCaseStudies(),
    getPreferences(),
  ]);

  if (tab === "inquiries") {
    return (
      <>
        <PageTitle
          title="Inquiries"
          subtitle="Messages submitted through the website contact form."
          action={
            <a
              href="/admin/export"
              className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-surface px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Download className="size-4" aria-hidden /> Export CSV
            </a>
          }
        />
        <InquiryList inquiries={inquiries} preferences={preferences} />
      </>
    );
  }

  const pageText = async (page: PageKey, title: string, views?: React.ReactNode) => {
    const [doc, updatedAt] = await Promise.all([getPageContent(page), pageContentUpdatedAt().catch(() => ({}) as Partial<Record<PageKey, string>>)]);
    return (
      <>
        <PageTitle title={title} subtitle={pageSubtitle(page, updatedAt[page], preferences)} />
        {views}
        <PageEditor page={page} doc={doc as Record<string, unknown>} />
      </>
    );
  };

  /** The SEO tab: search & sharing settings for the page(s) behind this admin section. */
  const seoPage = async (keys: SeoPageKey[], title: string, views: React.ReactNode) => {
    const seo = await getSeo();
    return (
      <>
        <PageTitle title={title} subtitle="How this page shows up in Google and when it's shared. Saving updates the live page." />
        {views}
        <SeoEditor
          siteUrl={siteConfig.url}
          pages={keys.map((k) => {
            const info = SEO_PAGES.find((x) => x.key === k)!;
            return { pageKey: k, label: info.label, path: info.path, value: seo[k], defaults: DEFAULT_SEO[k] };
          })}
        />
      </>
    );
  };

  const textPage = TEXT_TABS[tab];
  const SEO_FOR: Partial<Record<Tab, SeoPageKey>> = { home: "home", about: "about", contact: "contact" };
  const seoKey = SEO_FOR[tab];
  if (seoKey && seoView) return seoPage([seoKey], PAGE_LABELS[textPage!].title, <Views tab={tab} active="seo" />);
  if (textPage) return pageText(textPage, PAGE_LABELS[textPage].title, seoKey ? <Views tab={tab} active="main" /> : undefined);

  if (tab === "careers" && seoView) return seoPage(["careers"], "Careers", <Views tab="careers" active="seo" first="Job posts" />);
  if (tab === "careers" && textView) return pageText("careers", "Careers", <Views tab="careers" active="text" first="Job posts" />);

  if (tab === "careers" || tab === "applications") {
    const careers = await loadCareers();
    if (!careers) return <CareersUnavailable />;
    const { jobs, applications } = careers;
    if (tab === "careers") {
      const counts: Record<string, number> = {};
      for (const a of applications) if (a.jobId) counts[a.jobId] = (counts[a.jobId] ?? 0) + 1;
      return (
        <>
          <PageTitle title="Careers" subtitle="Roles shown on the careers page. Each post gets its own page with an apply form." />
          <Views tab="careers" active="main" first="Job posts" />
          <JobsManager jobs={jobs} applicationCounts={counts} />
        </>
      );
    }
    return (
      <>
        <PageTitle
          title="Applications"
          subtitle="Job applications and talent-pool resumes. Filter by skills, languages, location and experience."
        />
        <ApplicationsBoard applications={applications} jobs={jobs} initialJob={searchParams.job} preferences={preferences} />
      </>
    );
  }

  if (tab === "services" && seoView) return seoPage(["services"], "Services", <Views tab="services" active="seo" first="Services & sections" />);
  if (tab === "services" && textView) return pageText("servicesPage", "Services", <Views tab="services" active="text" first="Services & sections" />);

  if (tab === "services") {
    const isCustom = await servicesContentIsCustom().catch(() => null);
    if (isCustom === null) return <CareersUnavailable />;
    const content = await getServicesContent();
    return (
      <>
        <PageTitle title="Services" subtitle="Pick a section on the left, then edit its content on the right. Switches show or hide things on /services without deleting them." />
        <Views tab="services" active="main" first="Services & sections" />
        <ServicesEditor initial={content} isCustom={isCustom} />
      </>
    );
  }

  if (tab === "legal" && seoView) return seoPage(["privacy", "terms"], "Legal pages", <Views tab="legal" active="seo" />);

  if (tab === "legal") {
    const docs = await Promise.all([getLegalDocumentForAdmin("privacy"), getLegalDocumentForAdmin("terms")]).catch((error) => {
      console.error("[admin] Legal pages unavailable:", error);
      return null;
    });
    if (!docs) return <CareersUnavailable />;
    return (
      <>
        <PageTitle title="Legal pages" subtitle="Edit the Privacy Policy and Terms of Service shown on /privacy and /terms." />
        <Views tab="legal" active="main" />
        <LegalEditor docs={{ privacy: docs[0], terms: docs[1] }} />
      </>
    );
  }

  if (tab === "blog" && seoView) return seoPage(["blog"], "Blog", <Views tab="blog" active="seo" first="Articles" />);
  if (tab === "blog" && textView) return pageText("blog", "Blog", <Views tab="blog" active="text" first="Articles" />);

  if (tab === "blog") {
    const posts = await listPosts({ includeDrafts: true }).catch(() => null);
    if (!posts) return <CareersUnavailable />;
    return (
      <>
        <PageTitle title="Blog" subtitle="Articles on /blog. Click an article to edit it; a future publish date schedules it." />
        <Views tab="blog" active="main" first="Articles" />
        <BlogManager posts={posts.map((p) => ({ ...p, body: stripImages(p.body) }))} dateFormat={preferences.dateFormat} />
      </>
    );
  }

  if (tab === "social") {
    const posts = await listSocialPosts().catch((error) => {
      console.error("[admin] Social posts unavailable:", error);
      return null;
    });
    if (!posts) return <CareersUnavailable />;
    const editId = searchParams.post?.slice(0, 64);
    return (
      <>
        {!editId && (
          <PageTitle
            title="Social posts"
            subtitle="LinkedIn carousels and single images in Picode branding. Edit the text, preview it live, then download PNGs (ZIP) or a PDF."
          />
        )}
        <SocialStudio posts={posts} editId={editId} dateFormat={preferences.dateFormat} />
      </>
    );
  }

  if (tab === "preferences") {
    const stored = await getSmtp();
    const smtpView = stored ? (({ passwordSealed, ...rest }) => ({ ...rest, hasPassword: Boolean(passwordSealed) }))(stored) : null;
    return (
      <>
        <PageTitle title="Settings" subtitle="Date & time formats, email (SMTP), and exporting or importing the website's data." />
        <SiteSettings preferences={preferences} smtp={smtpView} mailStatus={await mailStatus()} modules={await getModules()} />
      </>
    );
  }

  if (tab === "case-studies") {
    return (
      <>
        <PageTitle
          title="Case studies"
          subtitle="Projects shown in the Case Studies section of the home page: copy, screenshots and logos."
        />
        <CaseStudiesManager studies={caseStudies} />
      </>
    );
  }

  if (tab === "offices") {
    return (
      <>
        <PageTitle title="Offices" subtitle="Addresses, phone numbers and emails shown on the website (contact section, footer & map)." />
        <OfficesManager offices={offices} />
      </>
    );
  }

  if (tab === "settings") {
    return (
      <>
        <PageTitle title="Contact settings" subtitle="Company-wide email addresses and response time shown on the website." />
        <SettingsForm settings={settings} />
      </>
    );
  }

  // Overview
  const overviewApplications = allowedTo("careers") ? (await listApplications().catch(() => [])).length : 0;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newInquiries = inquiries.filter((q) => q.status === "new").length;
  const stats = [
    { label: "Total inquiries", value: inquiries.length, icon: Inbox, need: "inquiries" as Permission },
    { label: "Unread", value: inquiries.filter((q) => q.status === "new").length, icon: Mail, need: "inquiries" as Permission },
    { label: "Last 7 days", value: inquiries.filter((q) => Date.parse(q.receivedAt) > weekAgo).length, icon: MailOpen, need: "inquiries" as Permission },
    { label: "Case studies", value: caseStudies.filter((c) => c.published).length, icon: FolderKanban, need: "pages" as Permission },
    { label: "Job applications", value: overviewApplications, icon: UserRoundSearch, need: "careers" as Permission },
  ].filter((x) => allowedTo(x.need));
  const quickActions = [
    { href: "/admin?tab=inquiries", icon: Inbox, title: "Read inquiries", text: newInquiries ? `${newInquiries} waiting for a reply` : "You're all caught up", need: "inquiries" as Permission },
    { href: "/admin?tab=applications", icon: UserRoundSearch, title: "Review applications", text: "Applicants and resumes", need: "careers" as Permission },
    { href: "/admin/blog/new", icon: PenSquare, title: "Write an article", text: "Opens the blog editor", need: "blog" as Permission },
    { href: "/admin?tab=home", icon: FileText, title: "Edit the homepage", text: "Hero, offerings, tech stack…", need: "pages" as Permission },
    { href: "/admin?tab=case-studies", icon: FolderKanban, title: "Add a case study", text: "Show off a shipped project", need: "pages" as Permission },
    { href: "/admin?tab=careers", icon: Briefcase, title: "Post a job", text: "Add a role to the careers page", need: "careers" as Permission },
    { href: "/admin?tab=social", icon: Share2, title: "Make a social post", text: "LinkedIn posts and carousels", need: "social" as Permission },
    { href: "/admin?tab=users", icon: Users, title: "Manage users", text: "Who can sign in and their roles", need: "users" as Permission },
  ]
    .filter((x) => allowedTo(x.need))
    .slice(0, 4);

  return (
    <>
      <PageTitle title="Overview" subtitle="A quick look at what's happening on the website. Press Ctrl K anywhere to jump to a section." />
      {searchParams.denied && <DeniedNote role={me.roleLabel} />}

      <section aria-label="Quick actions" className="mb-8 grid gap-3 sm:grid-cols-2">
        {quickActions.map(({ href, icon: Icon, title, text }) => (
          <Link
            key={title}
            href={href}
            className="group flex items-center gap-4 rounded-2xl border border-gray-100 bg-surface p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-float"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-primary text-white">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-gray-900">{title}</span>
              <span className="block text-sm leading-snug text-gray-500">{text}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-strong" aria-hidden />
          </Link>
        ))}
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-gray-100 bg-surface p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{label}</p>
              <span className="inline-flex size-9 items-center justify-center rounded-xl bg-gradient-primary-soft text-primary-strong">
                <Icon className="size-4" aria-hidden />
              </span>
            </div>
            <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
        {allowedTo("inquiries") && (
        <section className="rounded-2xl border border-gray-100 bg-surface p-6 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-h3">Latest inquiries</h2>
            <Link href="/admin?tab=inquiries" className="inline-flex items-center gap-1 text-sm font-medium text-primary-strong hover:underline">
              View all <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          {inquiries.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-gray-200 p-8 text-center text-sm text-gray-500">
              No inquiries yet. Submissions from the website contact form will appear here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-gray-100">
              {inquiries.slice(0, 5).map((q) => (
                <li key={q.id} className="flex items-start gap-3 py-3">
                  <span
                    className={`mt-2 size-2 shrink-0 rounded-full ${q.status === "new" ? "bg-primary" : "bg-gray-200"}`}
                    aria-label={q.status === "new" ? "Unread" : undefined}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                      <span className="font-semibold text-gray-900">{q.name}</span>
                      <span className="text-gray-500">{q.company || q.email}</span>
                    </p>
                    <p className="truncate text-sm text-gray-500">{q.message}</p>
                  </div>
                  <time className="shrink-0 text-xs text-gray-400" dateTime={q.receivedAt}>
                    {formatDate(q.receivedAt, preferences.dateFormat)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
        )}

        {allowedTo("pages") && (
        <section className="rounded-2xl border border-gray-100 bg-surface p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="text-h3">Offices</h2>
            <Link href="/admin?tab=offices" className="inline-flex items-center gap-1 text-sm font-medium text-primary-strong hover:underline">
              Manage <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
          <ul className="mt-4 space-y-4">
            {offices.map((o) => (
              <li key={o.id} className="text-sm">
                <p className="font-semibold text-gray-900">
                  {officePlace(o)} {o.isHeadquarters && <span className="ml-1 text-xs font-medium text-primary-strong">HQ</span>}
                </p>
                {o.phone && <p className="text-gray-500">{o.phone}</p>}
                {o.email && <p className="text-gray-500">{o.email}</p>}
              </li>
            ))}
          </ul>
          <div className="mt-6 border-t border-gray-100 pt-4 text-sm">
            <p className="text-gray-500">General email</p>
            <p className="font-medium text-gray-900">
              {settings.generalEmail || "—"}
              {settings.generalEmail && !settings.show.generalEmail && <span className="ml-2 text-xs font-normal text-gray-400">(hidden)</span>}
            </p>
          </div>
        </section>
        )}
      </div>
    </>
  );
}

function pageSubtitle(page: PageKey, savedAt: string | undefined, preferences: Preferences) {
  const info = PAGE_LABELS[page];
  return savedAt ? `${info.description} Last saved ${formatDateTime(savedAt, preferences)}.` : info.description;
}

/**
 * Tabs of one admin section: its own content (e.g. Job posts) when it has one, the text on its
 * website page ("Page content"), and the page's search & sharing settings ("SEO").
 */
function Views({ tab, active, first }: { tab: Tab; active: "main" | "text" | "seo"; first?: string }) {
  const items = first
    ? [
        { label: first, href: `/admin?tab=${tab}`, on: active === "main" },
        { label: "Page content", href: `/admin?tab=${tab}&view=text`, on: active === "text" },
        { label: "SEO", href: `/admin?tab=${tab}&view=seo`, on: active === "seo" },
      ]
    : [
        { label: "Page content", href: `/admin?tab=${tab}`, on: active !== "seo" },
        { label: "SEO", href: `/admin?tab=${tab}&view=seo`, on: active === "seo" },
      ];
  return (
    <nav aria-label="Views" className="-mt-3 mb-8 flex gap-1 border-b border-gray-200">
      {items.map((v) => (
        <Link
          key={v.href}
          href={v.href}
          aria-current={v.on ? "page" : undefined}
          className={`-mb-px border-b-2 px-4 py-2.5 text-sm transition-colors ${v.on ? "border-primary text-gray-900" : "border-transparent text-gray-500 hover:text-gray-900"}`}
        >
          {v.label}
        </Link>
      ))}
    </nav>
  );
}

function PageTitle({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-h1">{title}</h1>
        <p className="mt-1 text-body-sm text-gray-500">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

async function loadCareers() {
  try {
    const [jobs, applications] = await Promise.all([listJobs(), listApplications()]);
    return { jobs, applications };
  } catch (error) {
    console.error("[admin] Careers data unavailable:", error);
    return null;
  }
}

function NoAccess({ role }: { role: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-200 bg-surface p-10 text-center">
      <Lock className="mx-auto size-8 text-gray-300" aria-hidden />
      <p className="mt-3 font-semibold text-gray-900">You don&apos;t have access to this section</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
        Your role ({role}) can&apos;t open it. Ask a Super Admin if you need access.
      </p>
      <Link href="/admin" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary-strong hover:underline">
        Back to overview <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

function DeniedNote({ role }: { role: string }) {
  return (
    <p role="alert" className="-mt-4 mb-6 flex items-center gap-2 rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-700">
      <Lock className="size-4 shrink-0" aria-hidden /> That needs more access than your role ({role}) has. Ask a Super Admin if you need it.
    </p>
  );
}

function CareersUnavailable() {
  return (
    <div className="rounded-2xl border border-dashed border-gray-200 bg-surface p-10 text-center">
      <Database className="mx-auto size-8 text-gray-300" aria-hidden />
      {/* Deliberately generic: the real cause is logged on the server, never shown in the browser. */}
      <p className="mt-3 font-semibold text-gray-900">Internal server error</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">
        This section couldn&apos;t be loaded right now. Please reload in a moment. If it keeps happening, contact your developer.
      </p>
    </div>
  );
}
