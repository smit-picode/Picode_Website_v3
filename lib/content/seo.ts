import { z } from "zod";

/**
 * Search & social settings per public page (Admin → each page → SEO tab).
 * Stored as one JSON document (site_content key "seo"); pages fall back to these defaults.
 */

export const SEO_PAGES = [
  { key: "home", label: "Home", path: "/" },
  { key: "about", label: "About", path: "/about" },
  { key: "services", label: "Services", path: "/services" },
  { key: "blog", label: "Blog", path: "/blog" },
  { key: "careers", label: "Careers", path: "/careers" },
  { key: "contact", label: "Contact", path: "/contact" },
  { key: "privacy", label: "Privacy Policy", path: "/privacy" },
  { key: "terms", label: "Terms of Service", path: "/terms" },
] as const;
export type SeoPageKey = (typeof SEO_PAGES)[number]["key"];
export const SEO_KEYS = SEO_PAGES.map((p) => p.key) as [SeoPageKey, ...SeoPageKey[]];

/** Search engines show about 60 characters of a title and 160 of a description. */
export const TITLE_IDEAL = 60;
export const DESCRIPTION_IDEAL = 160;

export const seoPageSchema = z.object({
  title: z.string().trim().min(1, "Add a page title").max(90),
  description: z.string().trim().min(1, "Add a description").max(320),
  keywords: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  /** Title and text shown when the page is shared (LinkedIn, WhatsApp, X…); empty = use the above. */
  ogTitle: z.string().trim().max(90).default(""),
  ogDescription: z.string().trim().max(320).default(""),
  /** Keep the page out of search results. */
  noindex: z.boolean().default(false),
});
export type SeoPage = z.infer<typeof seoPageSchema>;

export const DEFAULT_SEO: Record<SeoPageKey, SeoPage> = {
  home: {
    title: "PiCode | AI-Native Software Development Company in Bengaluru",
    description:
      "We design and build web apps, mobile apps, workflow automation and AI agents for growing businesses. Engineering teams in Bengaluru and Dubai.",
    keywords: [
      "software development company Bengaluru",
      "AI software development company India",
      "custom web application development",
      "mobile app development company",
      "AI agent development",
      "legacy application modernization",
      "workflow automation services",
      "software development company Dubai",
      "product engineering services",
      "Next.js development company",
    ],
    ogTitle: "PiCode | Your Vision, Our Expertise",
    ogDescription: "Tell us the problem. We design and build the software: web, mobile, automation, data and AI.",
    noindex: false,
  },
  about: {
    title: "About PiCode | Software Engineers in Bengaluru & Dubai",
    description:
      "Meet PiCode, a software engineering team building practical AI, web and mobile products for businesses in India, the UAE and beyond. Here's how we work.",
    keywords: [
      "about PiCode",
      "software engineering company",
      "AI-native development team",
      "custom software company Bengaluru",
      "software development company UAE",
      "technology partner for startups",
      "offshore development team India",
    ],
    ogTitle: "",
    ogDescription: "",
    noindex: false,
  },
  services: {
    title: "Software Development Services | Web, Mobile, AI & Automation",
    description:
      "Application modernization, custom web and mobile apps, workflow automation and data platforms, built for healthcare, finance, retail, logistics and more.",
    keywords: [
      "legacy system modernization",
      "custom web app development",
      "mobile app development India",
      "workflow automation company",
      "business process automation",
      "data analytics dashboards",
      "AI integration services",
      "enterprise application development",
      "healthcare software development",
      "fintech app development",
    ],
    ogTitle: "What we build at PiCode",
    ogDescription: "Modernize what you have, build what you need and automate the busywork. See our four core services.",
    noindex: false,
  },
  blog: {
    title: "PiCode Blog | AI Agents, Modernization & Engineering",
    description:
      "Practical write-ups from our engineers on AI agents, modernizing old systems, automating workflows and shipping better software.",
    keywords: [
      "AI agents in business",
      "software engineering blog",
      "legacy modernization guide",
      "workflow automation tips",
      "RAG explained",
      "product development insights",
    ],
    ogTitle: "Notes from the build | PiCode Blog",
    ogDescription: "",
    noindex: false,
  },
  careers: {
    title: "Careers at PiCode | Software Engineering Jobs in Bengaluru",
    description:
      "Join PiCode and build real products with React, Next.js, Node and AI. See open engineering and design roles in Bengaluru, or send us your CV.",
    keywords: [
      "software engineer jobs Bengaluru",
      "full stack developer jobs",
      "React developer jobs Bangalore",
      "AI engineer jobs India",
      "tech jobs Dubai",
      "hybrid developer jobs",
    ],
    ogTitle: "Build what's next with PiCode",
    ogDescription: "",
    noindex: false,
  },
  contact: {
    title: "Contact PiCode | Start Your Software Project",
    description:
      "Tell us what you want to build. Share a short project brief and we'll reply within 24 hours. Offices in Bengaluru and Dubai.",
    keywords: [
      "hire software developers",
      "software development quote",
      "start a software project",
      "app development company contact",
      "software company Bengaluru contact",
      "software company Dubai",
    ],
    ogTitle: "",
    ogDescription: "",
    noindex: false,
  },
  privacy: {
    title: "Privacy Policy | PiCode",
    description: "How PiCode collects, uses and protects personal data when you use our website or work with us, and the choices you have.",
    keywords: ["PiCode privacy policy", "data protection", "personal data"],
    ogTitle: "",
    ogDescription: "",
    noindex: false,
  },
  terms: {
    title: "Terms of Service | PiCode",
    description: "The terms that apply when you use the PiCode website and its content.",
    keywords: ["PiCode terms of service", "website terms"],
    ogTitle: "",
    ogDescription: "",
    noindex: false,
  },
};
