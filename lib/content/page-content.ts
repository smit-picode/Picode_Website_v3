import { z } from "zod";

/**
 * Editable page content, stored in PostgreSQL (site_content table, one JSON document per
 * page) and edited in /admin → Pages. The schemas here validate every save; the built-in
 * defaults (lib/content/page-defaults.ts) seed the database and are the fallback when it
 * can't be reached.
 *
 * Titles can mark an accent with *asterisks*: "From pixels to *servers*".
 */

const text = (max = 200) => z.string().trim().max(max);
const req = (max = 200) => z.string().trim().min(1, "Required").max(max);
const icon = z.string().trim().min(1).max(40);
const href = z
  .string()
  .trim()
  .min(1, "Required")
  .max(200)
  .refine((v) => /^(\/|#|https?:\/\/|mailto:|tel:)/.test(v), "Use a path like /contact or a full https:// link");
const link = z.object({ label: req(40), href });
const list = (max: number, itemMax = 120) => z.array(req(itemMax)).max(max);

/*
 * Show / hide (Admin → each page). Nothing is deleted: a hidden section or item stays in the
 * admin, switched off, and simply isn't rendered on the website.
 */
/** On a list item: true = not shown on the website. */
const hiddenFlag = { hidden: z.boolean().optional() };
/** On a page: keys of the top-level sections that are switched off. */
const hiddenSections = { hidden: z.array(z.string().trim().max(40)).max(30).optional() };
/** A link that can be switched off (navigation, footer). */
const toggleLink = link.extend(hiddenFlag);

/** Is this section of the page switched on? */
export function sectionShown(content: { hidden?: string[] }, key: string) {
  return !content.hidden?.includes(key);
}

/** The items that are switched on. */
export function shownItems<T extends { hidden?: boolean }>(items: T[]): T[] {
  return items.filter((i) => !i.hidden);
}

/* ------------------------------- Home ------------------------------- */

export const OFFERING_SCENES = ["modernize", "apps", "automation", "data", "design", "cloud"] as const;
export const TECH_SCENES = ["frontend", "mobile", "ai", "backend", "cloud", "data"] as const;

export const homeContentSchema = z.object({
  hero: z.object({
    line1: req(40),
    line2: req(40),
    intro: req(240),
    introEmphasis: text(160),
    primaryCta: link,
    secondaryCta: link,
    stats: z.array(z.object({ value: req(20), label: req(40), ...hiddenFlag })).max(3),
  }),
  offerings: z.object({
    eyebrow: req(40),
    lead: req(120),
    items: z
      .array(
        z.object({
          icon,
          will: req(40),
          title: req(60),
          description: req(320),
          points: list(4, 60),
          scene: z.enum(OFFERING_SCENES),
          ...hiddenFlag,
        }),
      )
      .min(1)
      .max(8),
  }),
  lifecycle: z.object({
    eyebrow: req(40),
    title: req(80),
    intro: req(320),
    introCompact: req(320),
    ctaLabel: req(40),
    /** Exactly five: each phase has its own illustration on the road. */
    phases: z
      .array(
        z.object({
          icon,
          title: req(40),
          text: req(240),
          ai: list(4, 60),
          outcome: req(60),
          lanes: z.tuple([z.number().int().min(0).max(3), z.number().int().min(0).max(3), z.number().int().min(0).max(3)]),
          story: z.object({ headline: req(80), you: req(140), team: req(140), copilot: req(140) }),
        }),
      )
      .length(5),
  }),
  techStack: z.object({
    eyebrow: req(40),
    title: req(80),
    /** Exactly six, one per 3D scene (frontend, mobile, AI, backend, cloud, data). */
    categories: z
      .array(
        z.object({
          id: z.enum(TECH_SCENES),
          label: req(30),
          layer: req(30),
          icon: z.enum(["layout", "smartphone", "server", "brain", "cloud", "database"]),
          blurb: req(200),
          items: z
            .array(
              z.object({
                name: req(40),
                /** simple-icons export name, e.g. "siReact"; empty = coloured monogram. */
                icon: text(60).refine((v) => v === "" || /^si[A-Z0-9][A-Za-z0-9]*$/.test(v), 'Use a simple-icons name like "siReact", or leave empty'),
                use: req(60),
                color: text(7).refine((v) => v === "" || /^#[0-9a-fA-F]{6}$/.test(v), "Use a hex colour like #0078D4"),
              }),
            )
            .min(1)
            .max(12),
        }),
      )
      .length(6)
      .refine((cats) => new Set(cats.map((c) => c.id)).size === 6, "Each 3D scene needs exactly one category"),
  }),
  caseStudies: z.object({ eyebrow: req(40), title: req(80) }),
  closing: z.object({
    title: req(80),
    body: req(240),
    primaryLabel: req(40),
    whatsappLabel: req(40),
    whatsappMessage: req(200),
  }),
  ...hiddenSections,
});
export type HomeContent = z.infer<typeof homeContentSchema>;

/* ------------------------------- About ------------------------------ */

const heading = z.object({ eyebrow: req(40), title: req(100) });

export const aboutContentSchema = z.object({
  hero: z.object({ eyebrow: req(40), title: req(120), description: req(400) }),
  mission: z.object({ label: req(40), text: req(400), highlights: list(6, 30) }),
  offerings: heading.extend({ items: z.array(z.object({ icon, title: req(50), tagline: req(160), ...hiddenFlag })).min(1).max(8) }),
  values: heading.extend({ items: z.array(z.object({ title: req(60), body: req(240), ...hiddenFlag })).min(1).max(8) }),
  why: heading.extend({ description: req(320), items: z.array(z.object({ icon, title: req(60), body: req(240), ...hiddenFlag })).min(1).max(8) }),
  officesLabel: req(40),
  cta: z.object({ title: req(100), body: req(260), primaryLabel: req(40), secondary: link.nullable() }),
  ...hiddenSections,
});
export type AboutContent = z.infer<typeof aboutContentSchema>;

/* ------------------------------ Careers ----------------------------- */

export const careersContentSchema = z.object({
  hero: z.object({ eyebrow: req(40), title: req(120), description: req(400) }),
  openings: heading,
  talentPool: z.object({ eyebrow: req(40), titleWithJobs: req(100), titleNoJobs: req(100), body: req(400) }),
  perks: z.object({ label: req(40), title: req(80), items: list(12, 120).min(1) }),
  values: z.object({ label: req(40), items: z.array(z.object({ title: req(60), body: req(240), ...hiddenFlag })).min(1).max(8) }),
  ...hiddenSections,
});
export type CareersContent = z.infer<typeof careersContentSchema>;

/* ----------------------------- Assistant ---------------------------- */

const validPattern = (v: string) => {
  try {
    new RegExp(v);
    return true;
  } catch {
    return false;
  }
};

export const DEFAULT_ASSISTANT_WELCOME = "I'm Picode's assistant. Pick a topic below, or type your question and I'll make sure our team gets back to you.";

export const assistantContentSchema = z.object({
  /** First message when the chat opens, after "Good morning/afternoon/evening! 👋". */
  welcome: req(300).default(DEFAULT_ASSISTANT_WELCOME),
  greetings: list(6, 240).min(1),
  topics: z
    .array(z.object({ id: z.string().trim().regex(/^[a-z0-9-]{1,30}$/, "Lowercase letters, numbers and dashes"), label: req(40) }))
    .min(1)
    .max(10),
  faqs: z
    .array(
      z.object({
        id: z.string().trim().regex(/^[a-z0-9-]{1,40}$/, "Lowercase letters, numbers and dashes"),
        topic: req(30),
        q: req(160),
        a: req(1500),
        keys: z.array(z.string().trim().min(1).max(160).refine(validPattern, "Not a valid pattern")).max(40),
      }),
    )
    .max(80),
});
export type AssistantContent = z.infer<typeof assistantContentSchema>;

/* ------------------------------- Site ------------------------------- */

export const DEFAULT_FOOTER_SOCIAL = [{ label: "LinkedIn", href: "https://www.linkedin.com/company/picode-llc/" }];
export const DEFAULT_FOOTER_CTA = { label: "Start a project", href: "/contact" };
export const DEFAULT_FOOTER_LEGAL = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms and Conditions", href: "/terms" },
  { label: "Sitemap", href: "/sitemap" },
];

export const siteContentSchema = z.object({
  /** Main navigation (header and mobile menu). */
  nav: z.array(toggleLink).min(1).max(8),
  footer: z.object({
    description: req(300),
    groups: z.array(z.object({ title: req(40), items: z.array(toggleLink).max(10), ...hiddenFlag })).max(4),
    /** The general and sales emails under the description (each also follows Contact settings). */
    showEmails: z.boolean().default(true),
    /** Social profiles under the emails; the icon follows the site (LinkedIn, X, Instagram…). */
    social: z.array(toggleLink).max(6).default(DEFAULT_FOOTER_SOCIAL),
    /** The Offices column (offices come from Admin → Offices). */
    showOffices: z.boolean().default(true),
    /** The link under the offices. */
    cta: toggleLink.default(DEFAULT_FOOTER_CTA),
    /** Small links in the bottom bar, next to the copyright. */
    legal: z.array(toggleLink).max(6).default(DEFAULT_FOOTER_LEGAL),
  }),
});
export type SiteContent = z.infer<typeof siteContentSchema>;

/* --------------------------- Services page -------------------------- */

const sectionCopy = z.object({ eyebrow: req(40), title: req(100), description: text(400) });

/** Headings and calls to action on /services (the services, industries etc. are in Admin → Services). */
export const servicesPageContentSchema = z.object({
  hero: z.object({ eyebrow: req(40), title: req(100), description: req(400), primaryCta: link, secondaryCta: link }),
  chapters: sectionCopy,
  industries: sectionCopy,
  engagements: sectionCopy,
  faq: sectionCopy.extend({ buttonLabel: req(40) }),
  cta: z.object({ label: req(40), title: req(120), description: req(240), primaryCta: link, secondaryCta: link }),
  ...hiddenSections,
});
export type ServicesPageContent = z.infer<typeof servicesPageContentSchema>;

/* ------------------------------ Contact ----------------------------- */

export const contactContentSchema = z.object({
  /** {reply} becomes "within one business day" (from the response time in contact settings). */
  brief: z.object({ eyebrow: req(40), title: req(100), description: req(300) }),
  offices: sectionCopy,
  ...hiddenSections,
});
export type ContactContent = z.infer<typeof contactContentSchema>;

/* -------------------------------- Blog ------------------------------ */

export const blogPageContentSchema = z.object({
  eyebrow: req(40),
  titleLead: req(40),
  /** Words that rotate after the lead, e.g. "Notes from" + "the build" / "the lab". */
  rotating: list(6, 30).min(1),
  description: req(300),
});
export type BlogPageContent = z.infer<typeof blogPageContentSchema>;

/* ------------------------------ Registry ---------------------------- */

export const PAGE_KEYS = ["home", "about", "servicesPage", "careers", "contact", "blog", "assistant", "site"] as const;
export type PageKey = (typeof PAGE_KEYS)[number];

export const PAGE_SCHEMAS = {
  home: homeContentSchema,
  about: aboutContentSchema,
  servicesPage: servicesPageContentSchema,
  careers: careersContentSchema,
  contact: contactContentSchema,
  blog: blogPageContentSchema,
  assistant: assistantContentSchema,
  site: siteContentSchema,
} as const;

export type PageContentMap = {
  home: HomeContent;
  about: AboutContent;
  servicesPage: ServicesPageContent;
  careers: CareersContent;
  contact: ContactContent;
  blog: BlogPageContent;
  assistant: AssistantContent;
  site: SiteContent;
};

export const PAGE_LABELS: Record<PageKey, { title: string; description: string; href: string }> = {
  home: { title: "Home", description: "Hero, core offerings, AI lifecycle, tech stack and closing call to action.", href: "/" },
  about: { title: "About", description: "Mission, what we do, values, why Picode and the closing banner.", href: "/about" },
  servicesPage: { title: "Services", description: "Headings and buttons on the services page.", href: "/services" },
  careers: { title: "Careers", description: "Page header, talent pool, perks and how we work.", href: "/careers" },
  contact: { title: "Contact", description: "The project brief heading and the offices heading.", href: "/contact" },
  blog: { title: "Blog", description: "The header at the top of the blog page.", href: "/blog" },
  assistant: { title: "Assistant FAQs", description: "Greetings, topics and the answers the site assistant gives.", href: "/" },
  site: { title: "Navigation & footer", description: "Header links, footer description and footer link groups.", href: "/" },
};

/**
 * Where each page's text is edited in the admin sidebar. Pages that also have their own
 * module (services, blog, careers) keep their text in that module's "Page content" tab.
 */
export const PAGE_ADMIN_HREF: Record<PageKey, string> = {
  home: "/admin?tab=home",
  about: "/admin?tab=about",
  servicesPage: "/admin?tab=services&view=text",
  careers: "/admin?tab=careers&view=text",
  contact: "/admin?tab=contact",
  blog: "/admin?tab=blog&view=text",
  assistant: "/admin?tab=assistant",
  site: "/admin?tab=navigation",
};

/** Splits "From pixels to *servers*" into plain and accented parts. */
export function accentParts(s: string): { text: string; accent: boolean }[] {
  return s
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map((p) => (p.startsWith("*") && p.endsWith("*") && p.length > 2 ? { text: p.slice(1, -1), accent: true } : { text: p, accent: false }));
}
