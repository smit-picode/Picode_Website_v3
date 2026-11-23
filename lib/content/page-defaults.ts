import { FAQ_TOPICS, FAQS, GREETING_REPLIES } from "@/lib/content/assistant-faq";
import { companyValues, differentiators, perks } from "@/lib/content/company";
import { defaultHomeContent } from "@/lib/content/home-defaults";
import { iconName } from "@/lib/content/icon-registry";
import { offerings } from "@/lib/content/offerings";
import {
  DEFAULT_ASSISTANT_WELCOME,
  type AboutContent,
  type BlogPageContent,
  type CareersContent,
  type ContactContent,
  type PageContentMap,
  type PageKey,
  type ServicesPageContent,
  type SiteContent,
} from "@/lib/content/page-content";
import { footerNav, mainNav } from "@/lib/site";

/**
 * Built-in page content: seeds the database on first run and is the fallback when the
 * database can't be reached. The live copy is edited in /admin → Pages.
 */

const about: AboutContent = {
  hero: {
    eyebrow: "About Picode",
    title: "We engineer the *intelligent core* of modern businesses",
    description:
      "Picode is a software engineering company specialising in intelligent, data-driven web and mobile applications. We help organisations modernise what they have, build what they need and automate what slows them down.",
  },
  mission: {
    label: "Our mission",
    text: "To make intelligent software practical for every business: engineered around real problems, delivered with craft, and measured by the value it creates.",
    highlights: ["intelligent", "software", "value"],
  },
  offerings: {
    eyebrow: "What we do",
    title: "Four offerings, *one focus: outcomes*",
    items: offerings.map((o) => ({ icon: iconName(o.icon), title: o.shortTitle, tagline: o.tagline })),
  },
  values: { eyebrow: "Our values", title: "What we *stand for*", items: companyValues.map((v) => ({ ...v })) },
  why: {
    eyebrow: "Why Picode",
    title: "Engineering partners, *not just developers*",
    description:
      "We combine business understanding, AI-native engineering and reusable accelerators to deliver software that pays for itself.",
    items: differentiators.map((d) => ({ icon: iconName(d.icon), title: d.title, body: d.body })),
  },
  officesLabel: "Where we are",
  cta: {
    title: "Have a business problem worth solving?",
    body: "Tell us where it hurts. We'll come back within 24 hours with ideas, an approach and next steps.",
    primaryLabel: "Start a conversation",
    secondary: { label: "See our services", href: "/services" },
  },
};

const careers: CareersContent = {
  hero: {
    eyebrow: "Careers",
    title: "Build what's *next* with us",
    description:
      "Join a team of engineers, designers and AI builders shipping intelligent applications for real businesses. Modern stacks, meaningful problems and room to grow.",
  },
  openings: { eyebrow: "Open roles", title: "Current *openings*" },
  talentPool: {
    eyebrow: "Talent pool",
    titleWithJobs: "Don't see your role? *Send your resume.*",
    titleNoJobs: "Be first in line for *what's next.*",
    body: "We review our talent pool every time a new role opens. Tell us about your skills and where you're based, and we'll reach out when there's a fit.",
  },
  perks: { label: "Life at Picode", title: "Why you'll love it here", items: [...perks] },
  values: { label: "How we work", items: companyValues.map((v) => ({ ...v })) },
};

const site: SiteContent = {
  nav: mainNav.map((n) => ({ ...n })),
  footer: {
    description: "An AI-native software engineering company. We design, build and scale digital products that accelerate your growth.",
    groups: footerNav.map((g) => ({ title: g.title, items: g.items.map((i) => ({ ...i })) })),
  },
};

const servicesPage: ServicesPageContent = {
  hero: {
    eyebrow: "Services",
    title: "Engineering that moves the *business forward.*",
    description:
      "We modernize what you have, build what you need, automate how you work and help you see what is coming. AI is part of every step, and senior engineers own every outcome.",
    primaryCta: { label: "Start a project", href: "/contact" },
    secondaryCta: { label: "Industries", href: "#industries" },
  },
  chapters: {
    eyebrow: "What we do",
    title: "Core services, *built around outcomes.*",
    description:
      "Each service can stand alone, but they work best together: modernize the core, build the experience, automate the work and measure what matters.",
  },
  industries: {
    eyebrow: "Industries",
    title: "Deep in your industry, *fluent in its rules.*",
    description:
      "Every sector has its own regulations, users and edge cases. We bring patterns that already work, and adapt them to how your business really runs.",
  },
  engagements: {
    eyebrow: "Ways to work together",
    title: "Start small, *scale with confidence.*",
    description: "Pick the model that fits where you are today. Most clients start with a discovery sprint.",
  },
  faq: { eyebrow: "FAQ", title: "Questions we hear often", description: "Something else on your mind? We reply within one business day.", buttonLabel: "Ask us anything" },
  cta: {
    label: "Your project, next",
    title: "Tell us the problem. We'll come back with a plan.",
    description: "Six quick questions, about two minutes. A Picode lead replies within one business day.",
    primaryCta: { label: "Start your brief", href: "/contact" },
    secondaryCta: { label: "See our work", href: "/#work" },
  },
};

const contact: ContactContent = {
  brief: {
    eyebrow: "Contact us",
    title: "Let's build *together*",
    description: "Six quick questions, about two minutes. Watch your project take shape as you go, and we'll come back with a plan {reply}.",
  },
  offices: {
    eyebrow: "Our offices",
    title: "Two hubs. *One codebase.*",
    description: "Engineering from Bengaluru and Dubai, shipping around the clock. Click a hub to get directions.",
  },
};

const blog: BlogPageContent = {
  eyebrow: "Insights",
  titleLead: "Notes from",
  rotating: ["the build", "the lab", "the field", "the team"],
  description: "Practical writing on AI agents, modernisation, automation and data, from the people shipping it every week.",
};

export const PAGE_DEFAULTS: { [K in PageKey]: () => PageContentMap[K] } = {
  home: () => structuredClone(defaultHomeContent),
  about: () => structuredClone(about),
  servicesPage: () => structuredClone(servicesPage),
  careers: () => structuredClone(careers),
  contact: () => structuredClone(contact),
  blog: () => structuredClone(blog),
  assistant: () => ({
    welcome: DEFAULT_ASSISTANT_WELCOME,
    greetings: [...GREETING_REPLIES],
    topics: FAQ_TOPICS.map((t) => ({ ...t })),
    faqs: FAQS.map((f) => ({ ...f, keys: [...f.keys] })),
  }),
  site: () => structuredClone(site),
};
