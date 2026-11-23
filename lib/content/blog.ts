import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Types & validation                                                   */
/* ------------------------------------------------------------------ */

export const BLOG_CATEGORIES = ["AI & Agents", "Engineering", "Product & Design", "Automation", "Data", "Company"] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

/** Generative cover art styles (no image uploads needed). */
export const COVER_STYLES = ["orbits", "grid", "waves", "nodes", "blocks", "rings"] as const;
export type CoverStyle = (typeof COVER_STYLES)[number];

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  tags: string[];
  authorName: string;
  authorRole: string;
  cover: CoverStyle;
  /** Markdown subset: ## / ### headings, paragraphs, lists, > quotes, ``` code, ---, **bold**, *italic*, ~~strike~~, `code`, [links](url) and ![images](data:image/…;base64,…). */
  body: string;
  featured: boolean;
  published: boolean;
  publishedAt: string;
  updatedAt: string;
};

/** Bodies can carry base64 images, so allow ~18 MB (the server-action limit is 26 MB). */
export const MAX_BODY = 18_000_000;

/** Markdown image syntax, incl. long base64 data URLs. */
const IMAGE_MD = /!\[[^\]]*\]\((?:[^()\s]|\([^()]*\))+(?:\s+"[^"]*")?\)/g;

/** The body without images, for word counts, search and lightweight client payloads. */
export function stripImages(body: string) {
  return body.replace(IMAGE_MD, " ");
}

export const blogFormSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes")
    .max(90),
  title: z.string().trim().min(5, "Add a title").max(140),
  excerpt: z.string().trim().min(20, "One or two sentences (min. 20 characters)").max(320),
  category: z.enum(BLOG_CATEGORIES),
  tags: z
    .string()
    .default("")
    .transform((s) => [...new Set(s.split(",").map((t) => t.trim()).filter(Boolean))].slice(0, 8)),
  authorName: z.string().trim().min(2).max(80),
  authorRole: z.string().trim().max(80).default(""),
  cover: z.enum(COVER_STYLES),
  body: z
    .string()
    .trim()
    .max(MAX_BODY, "The article is too large. Use fewer or smaller images.")
    .refine((b) => stripImages(b).replace(/[#>*_`~\-\s]/g, "").length >= 50, "Write the article (min. 50 characters)"),
  featured: z.boolean(),
  published: z.boolean(),
  publishedAt: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
});
export type BlogFormInput = z.infer<typeof blogFormSchema>;

/** ~220 words a minute, at least one. */
export function readingMinutes(body: string) {
  return Math.max(1, Math.round(stripImages(body).split(/\s+/).filter(Boolean).length / 220));
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 90);

/* ------------------------------------------------------------------ */
/* Starter articles (seeded once into the database)                     */
/* ------------------------------------------------------------------ */

type Seed = Omit<BlogPost, "updatedAt" | "published"> & { published?: boolean };

export const SEED_POSTS: Seed[] = [
  {
    slug: "ai-agents-inside-business-apps",
    title: "AI agents inside business apps: where they actually help",
    excerpt:
      "Agents are most useful when they work inside the tools your team already uses, with clear permissions and a human approving what matters. Here's how we decide where they fit.",
    category: "AI & Agents",
    tags: ["AI agents", "LLMs", "Guardrails"],
    authorName: "Picode Engineering",
    authorRole: "AI Lab",
    cover: "orbits",
    featured: true,
    publishedAt: "2026-11-12",
    body: `Most conversations about AI agents start with what they *could* do. We find it more useful to start with what slows a team down today, and then ask whether an agent is the right tool for that specific job.

## Start from the work, not the model

Before we write a single prompt, we map one real workflow end to end: who touches it, which systems are involved, where people wait, and where they copy information from one place to another. The best candidates for an agent usually share three traits:

- The task is **repetitive but not identical** every time, so simple rules break down.
- The inputs are **unstructured**: emails, PDFs, notes, tickets.
- A mistake is **cheap to catch** before it reaches a customer.

If a task fails one of these tests, a plain integration or a well-designed form is often the better answer.

## Agents work best inside existing tools

People don't want another dashboard. An agent that drafts a reply inside the support desk, pre-fills a claim in the case system, or summarises a thread in the CRM gets used. An agent that lives in a separate chat window usually doesn't.

That's why we design agents as **features of the application**, not as products of their own. They read from the same data, respect the same roles, and leave the same audit trail as everything else.

## Guardrails are part of the design

Every agent we ship has three things defined up front:

1. **Permissions**: exactly which data it can read and which actions it can take.
2. **Approval points**: the steps where a person confirms before anything is sent, paid or changed.
3. **Logging**: what it saw, what it proposed and who approved it.

> An agent without an approval step is a liability. An agent with one is a very fast assistant.

## Measure the boring numbers

We judge success with plain operational metrics: time to resolve a case, how many items a person handles per day, and how often a draft is accepted without edits. If those don't move within a few weeks, we change the design rather than add more AI.

## Where to begin

Pick one workflow, one team and one measurable outcome. Ship a narrow agent that does that job well, watch how people use it, and expand from there. It's slower to announce and much faster to deliver value.`,
  },
  {
    slug: "modernize-legacy-without-big-bang-rewrite",
    title: "Modernising a legacy system without a big-bang rewrite",
    excerpt:
      "Rewrites promise a clean slate and often deliver a long delay. A step-by-step approach keeps the business running while the system gets better every month.",
    category: "Engineering",
    tags: ["Modernization", "Architecture", "APIs"],
    authorName: "Picode Engineering",
    authorRole: "Architecture",
    cover: "blocks",
    featured: false,
    publishedAt: "2026-11-05",
    body: `Almost every company has a system that everyone complains about and nobody dares to touch. The tempting answer is to rebuild it from scratch. In our experience, the better answer is usually to **surround it, then replace it piece by piece**.

## Why big-bang rewrites struggle

A full rewrite has to reach feature parity before it can go live, and the old system keeps changing while you build. Teams end up chasing a moving target for a year or more, with nothing in production to show for it.

## The incremental path

We follow a simple pattern that keeps risk low:

1. **Wrap** the legacy system with a clean, documented API.
2. **Build new features** against that API instead of inside the old code.
3. **Move one capability at a time** behind the API to a modern service.
4. **Retire** each old module only when nothing depends on it.

Users see improvements every few weeks, and the business never has to pause.

## Pick the first slice carefully

The first slice should be valuable, visible and low-risk. Good examples are a reporting view people struggle with, a manual export someone runs every week, or an approval step that lives in email. Avoid starting with the core transaction engine.

## Data is the hard part

Code is easier to move than data. We plan data ownership early: which system is the source of truth for each record, how changes flow between old and new, and how we reconcile them. A short period of **dual writes with daily reconciliation** is often safer than a single cut-over weekend.

## Add intelligence where it pays off

Once the new layer is in place, adding AI and automation becomes straightforward: an agent can read through the API, propose actions and hand them to a person for approval, without touching fragile legacy screens.

## The result

After a few months the old system is smaller, the new one is doing real work, and every release has reduced risk instead of adding it. That's modernisation you can actually finish.`,
  },
  {
    slug: "automate-a-manual-process-in-weeks",
    title: "How to automate a manual process in weeks, not months",
    excerpt:
      "Spreadsheets, email chains and copy-paste hide a lot of cost. A focused automation project can remove most of it quickly, if you choose the right process and scope it tightly.",
    category: "Automation",
    tags: ["Workflow", "Document AI", "ROI"],
    authorName: "Picode Delivery",
    authorRole: "Automation",
    cover: "waves",
    featured: false,
    publishedAt: "2026-10-28",
    body: `Manual work rarely looks expensive because it's spread across many people in small pieces. Add up the minutes, though, and a single process can quietly cost a full-time role.

## Find the right candidate

Good first automation projects have a clear start and end, happen often, and follow mostly the same steps. Invoice intake, employee onboarding, customer onboarding and approval requests are classic examples.

A quick way to rank candidates:

- **Volume**: how many times a week does it happen?
- **Effort**: how many minutes does each one take?
- **Error cost**: what happens when someone gets it wrong?

Multiply the first two and you have a rough weekly cost. Start with the biggest number that has a manageable error cost.

## Scope one path, not every exception

The fastest projects automate the **common path** fully and route unusual cases to a person with all the context attached. Trying to handle every exception on day one is what turns a six-week project into a six-month one.

## Let AI read, let rules decide

Document AI is very good at pulling fields out of invoices, forms and emails. Business rules are better at deciding what happens next. We combine them: AI extracts and checks, rules route and approve, and people handle what's left.

## Make it visible

Every automated process we build comes with a simple view of what's in progress, what's waiting on someone and what failed. When people can see the work, they trust the automation, and they stop keeping a parallel spreadsheet "just in case".

## Measure before and after

Record how long the process takes today before you change anything. After launch, the same measurement tells you, and your finance team, exactly what the project returned.

Most focused automation projects are live within **six to ten weeks**, and the first one usually funds the next.`,
  },
  {
    slug: "dashboards-people-actually-use",
    title: "Building dashboards people actually use",
    excerpt:
      "Most dashboards are opened twice and forgotten. The ones that stick answer a specific question for a specific person, on data they trust.",
    category: "Data",
    tags: ["Dashboards", "Analytics", "Data quality"],
    authorName: "Picode Data",
    authorRole: "Data & Analytics",
    cover: "grid",
    featured: false,
    publishedAt: "2026-10-20",
    body: `A dashboard is only useful if it changes what someone does on a Monday morning. That sounds obvious, but many reporting projects start with the data that's available instead of the decision that needs making.

## Start with one question per person

Before we design a chart, we interview the people who'll use it and write down the questions they ask every week. "Which branches are behind target?" "Which orders are at risk of shipping late?" Each question becomes a view, and each view has one owner.

## Trust comes before design

If the numbers on the dashboard don't match the numbers in finance's spreadsheet, nobody will use it, however good it looks. We spend real effort on:

- A single, agreed definition for every metric.
- Automated checks that flag missing or unusual data.
- A visible "last updated" time on every view.

## Fewer charts, clearer actions

Good dashboards are short. We aim for a handful of numbers at the top, a clear trend, and a list of items that need attention, with a link straight to the record so people can act without hunting.

> If a chart doesn't lead to an action, it's decoration.

## Alerts beat dashboards for urgent things

Some questions need an answer the moment something changes. For those, we send an alert to the place people already work, and keep the dashboard for context and trends.

## Add prediction once the basics work

When the data is reliable and people trust the views, forecasting and AI-driven insights become genuinely useful: predicted demand, likely late payments, customers at risk. Adding them earlier usually just adds noise.

## The payoff

Teams stop arguing about whose numbers are right and start discussing what to do about them. That shift is the real return on a data project.`,
  },
  {
    slug: "what-a-discovery-sprint-gives-you",
    title: "What a discovery sprint actually gives you",
    excerpt:
      "Two to three weeks of focused discovery replaces guesswork with a scoped plan, a clickable prototype and an estimate you can rely on. Here's what happens in that time.",
    category: "Product & Design",
    tags: ["Discovery", "Prototyping", "Estimation"],
    authorName: "Picode Product",
    authorRole: "Product & Design",
    cover: "nodes",
    featured: false,
    publishedAt: "2026-10-09",
    body: `Most projects that go over budget were under-scoped from the start. A short, structured discovery sprint is the cheapest way we know to avoid that.

## Week one: understand the problem

We talk to the people who'll use the product and the people who'll pay for it. We map today's process, collect the documents and systems involved, and agree what success looks like in numbers: time saved, revenue, errors avoided.

## Week two: shape the solution

With the problem clear, we sketch flows, then turn the most important ones into a **clickable prototype**. Real users try it, and we change it based on what confuses them. In parallel, engineers review the systems we'll need to integrate with and spot technical risks early.

## Week three: plan and estimate

The sprint ends with a plan you can act on:

- A prioritised feature list, split into a first release and later phases.
- A target architecture and the integrations it needs.
- A timeline with milestones and weekly demos.
- A fixed-price or milestone-based estimate for the first release.

## Why a prototype matters

Written requirements hide disagreements. A prototype exposes them while changes are still cheap. It's common for a team to rethink a key screen in week two, which is far better than discovering it in month four.

## What you walk away with

Even if you decide not to build with us, you keep everything: the research, the prototype and the plan. Many clients use the output to secure budget internally before the build starts.

Discovery isn't a delay before the real work. It's the part that makes the real work predictable.`,
  },
  {
    slug: "choosing-native-or-cross-platform",
    title: "Native or cross-platform? Choosing how to build your mobile app",
    excerpt:
      "Flutter and React Native cover most business apps well; native still wins for some features. A practical guide to choosing, without the tribal debates.",
    category: "Engineering",
    tags: ["Mobile", "Flutter", "React Native"],
    authorName: "Picode Engineering",
    authorRole: "Mobile",
    cover: "rings",
    featured: false,
    publishedAt: "2026-09-30",
    body: `The native versus cross-platform question gets heated online. For most business apps, the answer is simpler than the debate suggests.

## When cross-platform is the right call

Frameworks like **Flutter** and **React Native** let one team ship to iOS and Android from a single codebase. They're a strong fit when:

- The app is mostly forms, lists, dashboards and content.
- You want both platforms at launch with one team.
- Fast iteration matters more than squeezing out the last bit of performance.

Most customer portals, booking apps, field-service tools and internal apps fall into this group.

## When native is worth it

We recommend native Swift and Kotlin when the app depends heavily on:

- Advanced camera, AR or audio processing.
- Deep integration with platform features on day one of their release.
- Very demanding graphics or background processing.

## The part that matters more: the backend

Whichever you choose, the app is only as good as the services behind it: authentication, push notifications, offline sync and a well-designed API. We plan these first, because they decide how reliable the app feels in a basement with one bar of signal.

## Plan for the store process

App Store and Google Play reviews, release tracks and staged rollouts all affect your launch date. We build them into the timeline from the start, along with crash reporting and analytics, so the first release isn't flying blind.

## Our usual recommendation

Start cross-platform for speed and reach, write native modules only where a feature truly needs them, and invest in a solid backend. It's the combination that gets most teams to a great app fastest.`,
  },
];
