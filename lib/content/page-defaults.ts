import { FAQ_TOPICS, FAQS, GREETING_REPLIES } from "@/lib/content/assistant-faq";
import { differentiators, perks } from "@/lib/content/company";
import { defaultHomeContent } from "@/lib/content/home-defaults";
import { iconName } from "@/lib/content/icon-registry";
import {
  DEFAULT_ASSISTANT_WELCOME,
  DEFAULT_FOOTER_CTA,
  DEFAULT_FOOTER_LEGAL,
  DEFAULT_FOOTER_SOCIAL,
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
    title: "We build the *smart software* behind growing businesses",
    description:
      "Picode is a software engineering company specialising in intelligent, data-driven web and mobile applications. We help organisations modernise what they have, build what they need and automate what slows them down.",
  },
  mission: {
    label: "Our mission",
    text: "To make intelligent software practical for any business. We start from real problems, build with care and judge our work by the value it creates.",
    highlights: ["intelligent", "software", "value"],
  },
  // "Who we help": the people we work with and the problem each brings, so it doesn't repeat
  // the service names and descriptions shown on Home and Services.
  offerings: {
    eyebrow: "Who we help",
    title: "The problems we're *best at solving*",
    items: [
      { icon: "Server", title: "IT & technology leaders", tagline: "For companies whose core systems are too important to switch off and too dated to leave alone." },
      { icon: "Rocket", title: "Founders & product teams", tagline: "For businesses launching a new product, or replacing one their customers have outgrown." },
      { icon: "Users", title: "Operations & back-office teams", tagline: "For teams losing hours every week to copy-paste, chasing approvals and manual checks." },
      { icon: "BarChart3", title: "Leadership & finance teams", tagline: "For leaders who need reliable numbers in one place before they make the next decision." },
    ],
  },
  values: {
    eyebrow: "Our values",
    title: "What we *stand for*",
    items: [
      { title: "Keep our word", body: "Clear commitments on scope, cost and timelines, and we stick to them. If anything changes, you hear it from us first." },
      { title: "Simple over clever", body: "We pick the plainest solution that does the job, so your software stays easy to run, change and hand over." },
      { title: "Built to last", body: "We write software as if we'll look after it for years: clean code, proper documentation and no lock-in." },
      { title: "People first", body: "Every screen is designed for the person using it on a busy day, not for a demo." },
    ],
  },
  why: {
    eyebrow: "Why Picode",
    title: "A team that *owns the outcome*",
    description:
      "We take the time to understand your business, use AI throughout our engineering and reuse proven building blocks, so the software earns back what you spend on it.",
    items: differentiators.map((d) => ({ icon: iconName(d.icon), title: d.title, body: d.body })),
  },
  officesLabel: "Where we are",
  cta: {
    title: "Want to meet the people behind the work?",
    body: "Have a short call with the team. We'll listen to what you're planning, share how we'd approach it and tell you honestly if we're not the right fit.",
    primaryLabel: "Talk to the team",
    secondary: { label: "See our services", href: "/services" },
  },
};

const careers: CareersContent = {
  hero: {
    eyebrow: "Careers",
    title: "Come build *real products* with us",
    description:
      "Join a team of engineers, designers and AI builders who ship software for real businesses. You'll work with modern tools on problems that matter, with plenty of room to grow.",
  },
  openings: { eyebrow: "Open roles", title: "Current *openings*" },
  talentPool: {
    eyebrow: "Talent pool",
    titleWithJobs: "Don't see your role? *Send your resume.*",
    titleNoJobs: "Be first in line for *what's next.*",
    body: "We review our talent pool every time a new role opens. Tell us about your skills and where you're based, and we'll reach out when there's a fit.",
  },
  perks: { label: "Life at Picode", title: "Why you'll love it here", items: [...perks] },
  // Day-to-day team habits; the company values themselves live on the About page.
  values: {
    label: "How we work",
    items: [
      { title: "Small, senior teams", body: "You'll work in a small team with direct access to clients, designers and decision makers, without layers of hand-offs." },
      { title: "Ship every week", body: "We show working software every week, so what you build reaches real users quickly and feedback comes fast." },
      { title: "Own your work", body: "You'll take features from idea to production and see their impact yourself, with help close by whenever you need it." },
      { title: "Honest feedback", body: "Clear expectations, regular one-to-ones and feedback that helps you grow, given kindly and often." },
    ],
  },
};

const site: SiteContent = {
  nav: mainNav.map((n) => ({ ...n })),
  footer: {
    description: "An AI-native software engineering company. We design, build and run digital products that help businesses grow.",
    groups: footerNav.map((g) => ({ title: g.title, items: g.items.map((i) => ({ ...i })) })),
    showEmails: true,
    social: DEFAULT_FOOTER_SOCIAL.map((l) => ({ ...l })),
    showOffices: true,
    cta: { ...DEFAULT_FOOTER_CTA },
    legal: DEFAULT_FOOTER_LEGAL.map((l) => ({ ...l })),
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
    title: "Four services, *each built around results.*",
    description:
      "Each service can stand alone, but they work best together: modernize the core, build the experience, automate the work and measure what matters.",
  },
  industries: {
    eyebrow: "Industries",
    title: "We know your industry *and its rules.*",
    description:
      "Every sector has its own regulations, users and edge cases. We bring patterns that already work, and adapt them to how your business really runs.",
  },
  engagements: {
    eyebrow: "Ways to work together",
    title: "Start small, *grow when you're ready.*",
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
    description: "Answer a few questions about your idea and watch your brief take shape as you go. A Picode lead will personally reply {reply}.",
  },
  offices: {
    eyebrow: "Our offices",
    title: "Two offices, *one team.*",
    description: "Our engineers work from Bengaluru and Dubai, so there's always someone on it. Click an office to get directions.",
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
