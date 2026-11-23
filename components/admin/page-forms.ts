import type { FieldDef, PageFormDef } from "@/components/admin/content-form";
import { OFFERING_SCENES, type PageKey } from "@/lib/content/page-content";

/** What each page's admin form looks like. Field keys mirror lib/content/page-content.ts. */

const ACCENT = "Wrap words in *asterisks* to colour them, e.g. From pixels to *servers*";
const t = (key: string, label: string, extra: Partial<Extract<FieldDef, { kind: "text" }>> = {}): FieldDef => ({ kind: "text", key, label, ...extra });
const area = (key: string, label: string, rows = 3, hint?: string): FieldDef => ({ kind: "text", key, label, rows, hint });
const heading = (eyebrowLabel = "Small label above the title"): FieldDef[] => [t("eyebrow", eyebrowLabel), t("title", "Title", { hint: ACCENT })];
const str = (v: unknown) => (typeof v === "string" ? v : "");

const titleBody = (titleLabel = "Title", bodyLabel = "Text"): FieldDef[] => [t("title", titleLabel), area("body", bodyLabel)];

export const PAGE_FORMS: Record<PageKey, PageFormDef> = {
  /* ------------------------------ Home ------------------------------ */
  home: {
    sections: [
      {
        key: "hero",
        title: "Hero",
        description: "The first screen: headline, intro, buttons and the three short stats.",
        fields: [
          t("line1", "Headline, line 1", { hint: ACCENT }),
          t("line2", "Headline, line 2", { hint: ACCENT }),
          area("intro", "Intro", 2),
          t("introEmphasis", "Intro, emphasised ending", { wide: true }),
          { kind: "link", key: "primaryCta", label: "Main button" },
          { kind: "link", key: "secondaryCta", label: "Second button" },
          {
            kind: "repeater",
            key: "stats",
            label: "Stats",
            max: 3,
            itemTitle: (i) => `${str(i.value)} · ${str(i.label)}`,
            newItem: () => ({ value: "New", label: "Label" }),
            fields: [t("value", "Value"), t("label", "Label")],
          },
        ],
      },
      {
        key: "offerings",
        title: "Core offerings",
        description: "The rotating sentence and the list of offerings, each with its own animation.",
        fields: [
          t("eyebrow", "Small label"),
          t("lead", "Sentence", { hint: "It's completed by each offering's ending, e.g. “…apps that will think for themselves.”" }),
          {
            kind: "repeater",
            key: "items",
            label: "Offerings",
            max: 8,
            itemTitle: (i) => str(i.title),
            newItem: () => ({ icon: "Sparkles", will: "Do something new", title: "New offering", description: "What this offering does for clients.", points: ["Point one"], scene: "apps" }),
            fields: [
              t("title", "Title"),
              t("will", "Sentence ending", { hint: "Completes “…apps that will ___.”" }),
              { kind: "icon", key: "icon", label: "Icon" },
              { kind: "select", key: "scene", label: "Animation", options: OFFERING_SCENES.map((s) => ({ value: s, label: s[0]!.toUpperCase() + s.slice(1) })) },
              area("description", "Description"),
              { kind: "lines", key: "points", label: "Key points", hint: "One per line, up to 4" },
            ],
          },
        ],
      },
      {
        key: "lifecycle",
        title: "AI-driven lifecycle",
        description: "The five phases on the road, from discovery to launch.",
        fields: [
          ...heading(),
          area("intro", "Intro (desktop)", 2),
          area("introCompact", "Intro (mobile & reduced motion)", 2),
          t("ctaLabel", "Button text (mobile)"),
          {
            kind: "repeater",
            key: "phases",
            label: "Phases",
            fixed: true,
            hint: "Five phases, each with its own illustration",
            itemTitle: (i) => str(i.title),
            fields: [
              t("title", "Phase name"),
              { kind: "icon", key: "icon", label: "Icon" },
              area("text", "Summary", 2),
              t("outcome", "Outcome", { hint: "e.g. Clickable prototype" }),
              { kind: "lines", key: "ai", label: "What the AI copilot is doing", hint: "One per line, up to 4" },
              { kind: "levels", key: "lanes", label: "Involvement (0–3)", labels: ["You", "Picode team", "AI copilots"], max: 3 },
              {
                kind: "group",
                key: "story",
                label: "Story mode",
                fields: [t("headline", "Headline", { wide: true }), area("you", "You", 2), area("team", "Picode team", 2), area("copilot", "AI copilot", 2)],
              },
            ],
          },
        ],
      },
      {
        key: "techStack",
        title: "Tech stack",
        description: "Six layers, one per 3D scene. The first eight tools of each are shown around the scene.",
        fields: [
          ...heading(),
          {
            kind: "repeater",
            key: "categories",
            label: "Layers",
            fixed: true,
            itemTitle: (i) => `${str(i.label)} · ${str(i.layer)}`,
            fields: [
              t("label", "Tab name"),
              t("layer", "Layer", { hint: "e.g. Experience, Services" }),
              area("blurb", "One-line description", 2),
              {
                kind: "repeater",
                key: "items",
                label: "Tools",
                max: 12,
                itemTitle: (i) => `${str(i.name)} — ${str(i.use)}`,
                newItem: () => ({ name: "New tool", icon: "", use: "What we use it for", color: "" }),
                fields: [
                  t("name", "Name"),
                  t("use", "What we use it for"),
                  t("icon", "Logo (simple-icons name)", { hint: "e.g. siReact, siDocker. Leave empty for a monogram." }),
                  t("color", "Colour when there's no logo", { placeholder: "#0078D4" }),
                ],
              },
            ],
          },
        ],
      },
      { key: "caseStudies", title: "Case studies heading", description: "The projects themselves are in Admin → Case studies.", fields: heading() },
      {
        key: "closing",
        title: "Closing call to action",
        fields: [t("title", "Title"), area("body", "Text", 2), t("primaryLabel", "Button text"), t("whatsappLabel", "WhatsApp button text"), area("whatsappMessage", "WhatsApp pre-filled message", 2)],
      },
    ],
  },

  /* ------------------------------ About ----------------------------- */
  about: {
    sections: [
      { key: "hero", title: "Page header", fields: [t("eyebrow", "Small label"), t("title", "Title", { hint: ACCENT, wide: true }), area("description", "Description")] },
      {
        key: "mission",
        title: "Mission",
        fields: [t("label", "Label"), area("text", "Mission statement"), { kind: "lines", key: "highlights", label: "Words to highlight", hint: "One per line; they light up as you scroll" }],
      },
      {
        key: "offerings",
        title: "What we do",
        fields: [
          ...heading(),
          {
            kind: "repeater",
            key: "items",
            label: "Offerings",
            max: 8,
            itemTitle: (i) => str(i.title),
            newItem: () => ({ icon: "Sparkles", title: "New offering", tagline: "One line about it." }),
            fields: [t("title", "Title"), { kind: "icon", key: "icon", label: "Icon" }, area("tagline", "Tagline", 2)],
          },
        ],
      },
      {
        key: "values",
        title: "Our values",
        fields: [
          ...heading(),
          { kind: "repeater", key: "items", label: "Values", max: 8, itemTitle: (i) => str(i.title), newItem: () => ({ title: "New value", body: "What it means." }), fields: titleBody() },
        ],
      },
      {
        key: "why",
        title: "Why Picode",
        fields: [
          ...heading(),
          area("description", "Description", 2),
          {
            kind: "repeater",
            key: "items",
            label: "Reasons",
            max: 8,
            itemTitle: (i) => str(i.title),
            newItem: () => ({ icon: "Sparkles", title: "New reason", body: "Why it matters." }),
            fields: [t("title", "Title"), { kind: "icon", key: "icon", label: "Icon" }, area("body", "Text", 2)],
          },
        ],
      },
      {
        key: null,
        title: "Offices & closing banner",
        description: "Office addresses are managed in Admin → Offices.",
        fields: [
          t("officesLabel", "Offices label"),
          {
            kind: "group",
            key: "cta",
            label: "Closing banner",
            fields: [t("title", "Title", { wide: true }), area("body", "Text", 2), t("primaryLabel", "Main button text"), { kind: "link", key: "secondary", label: "Second button", optional: true }],
          },
        ],
      },
    ],
  },

  /* -------------------------- Services page ------------------------- */
  servicesPage: {
    sections: [
      {
        key: "hero",
        title: "Page header",
        fields: [t("eyebrow", "Small label"), t("title", "Title", { hint: ACCENT, wide: true }), area("description", "Description"), { kind: "link", key: "primaryCta", label: "Main button" }, { kind: "link", key: "secondaryCta", label: "Second button" }],
      },
      { key: "chapters", title: "Core services heading", fields: [...heading(), area("description", "Intro", 2)] },
      { key: "industries", title: "Industries heading", fields: [...heading(), area("description", "Intro", 2)] },
      { key: "engagements", title: "Engagement models heading", fields: [...heading(), area("description", "Intro", 2)] },
      { key: "faq", title: "FAQ heading", fields: [...heading(), area("description", "Intro", 2), t("buttonLabel", "Button text")] },
      {
        key: "cta",
        title: "Closing banner",
        fields: [t("label", "Small label"), t("title", "Title", { wide: true }), area("description", "Text", 2), { kind: "link", key: "primaryCta", label: "Main button" }, { kind: "link", key: "secondaryCta", label: "Second button" }],
      },
    ],
  },

  /* ----------------------------- Contact ---------------------------- */
  contact: {
    sections: [
      {
        key: "brief",
        title: "Project brief heading",
        fields: [t("eyebrow", "Small label"), t("title", "Title", { hint: ACCENT }), area("description", "Intro", 3, "{reply} becomes the reply time from Contact settings, e.g. “within one business day”")],
      },
      { key: "offices", title: "Offices heading", description: "The offices themselves are in Admin → Offices.", fields: [...heading(), area("description", "Intro", 2)] },
    ],
  },

  /* ------------------------------- Blog ----------------------------- */
  blog: {
    sections: [
      {
        key: null,
        title: "Page header",
        fields: [
          t("eyebrow", "Small label"),
          t("titleLead", "Title, first words", { hint: "e.g. “Notes from”" }),
          { kind: "lines", key: "rotating", label: "Rotating words", hint: "One per line; they take turns after the first words" },
          area("description", "Intro", 2),
        ],
      },
    ],
  },

  /* ----------------------------- Careers ---------------------------- */
  careers: {
    sections: [
      { key: "hero", title: "Page header", fields: [t("eyebrow", "Small label"), t("title", "Title", { hint: ACCENT, wide: true }), area("description", "Description")] },
      { key: "openings", title: "Open roles heading", description: "Jobs themselves are in Admin → Jobs.", fields: heading() },
      {
        key: "talentPool",
        title: "Talent pool",
        fields: [
          t("eyebrow", "Small label"),
          t("titleWithJobs", "Title when roles are open", { hint: ACCENT, wide: true }),
          t("titleNoJobs", "Title when there are no roles", { hint: ACCENT, wide: true }),
          area("body", "Text"),
        ],
      },
      { key: "perks", title: "Perks", fields: [t("label", "Label"), t("title", "Title"), { kind: "lines", key: "items", label: "Perks", hint: "One per line" }] },
      {
        key: "values",
        title: "How we work",
        fields: [
          t("label", "Label"),
          { kind: "repeater", key: "items", label: "Principles", max: 8, itemTitle: (i) => str(i.title), newItem: () => ({ title: "New principle", body: "What it means." }), fields: titleBody() },
        ],
      },
    ],
  },

  /* ---------------------------- Assistant --------------------------- */
  assistant: {
    sections: [
      {
        key: null,
        title: "Welcome & greetings",
        fields: [
          area("welcome", "Welcome message", 3, "Shown when the chat opens, after “Good morning/afternoon/evening! 👋”"),
          { kind: "lines", key: "greetings", label: "Replies when someone says hi", rows: 4, hint: "One per line; one is picked at random" },
        ],
      },
      {
        key: null,
        title: "Topics",
        description: "The topic chips visitors can pick from.",
        fields: [
          {
            kind: "repeater",
            key: "topics",
            label: "Topics",
            max: 10,
            itemTitle: (i) => str(i.label),
            newItem: () => ({ id: "new-topic", label: "New topic" }),
            fields: [t("label", "Label"), t("id", "Topic ID", { hint: "Lowercase letters and dashes; FAQs refer to it" })],
          },
        ],
      },
      {
        key: null,
        title: "Questions & answers",
        description: "Answers support **bold**, [links](/path) and lines starting with “- ” for bullets.",
        fields: [
          {
            kind: "repeater",
            key: "faqs",
            label: "FAQs",
            max: 80,
            itemTitle: (i) => str(i.q),
            newItem: () => ({ id: `faq-${Date.now().toString(36)}`, topic: "about", q: "New question?", a: "The answer.", keys: ["keyword"] }),
            fields: [
              t("q", "Question", { wide: true }),
              t("topic", "Topic ID", { hint: "Must match a topic above" }),
              t("id", "FAQ ID", { hint: "Lowercase letters and dashes" }),
              area("a", "Answer", 5),
              { kind: "lines", key: "keys", label: "Trigger words", hint: "One per line. Matched at the start of words, so “price” also matches “pricing”. Advanced: regular expressions work too." },
            ],
          },
        ],
      },
    ],
  },

  /* ------------------------------ Site ------------------------------ */
  site: {
    sections: [
      {
        key: null,
        title: "Header navigation",
        fields: [
          {
            kind: "repeater",
            key: "nav",
            label: "Links",
            max: 8,
            itemTitle: (i) => `${str(i.label)} → ${str(i.href)}`,
            newItem: () => ({ label: "New link", href: "/" }),
            fields: [t("label", "Text"), t("href", "Link")],
          },
        ],
      },
      {
        key: "footer",
        title: "Footer",
        fields: [
          area("description", "Company description", 2),
          {
            kind: "repeater",
            key: "groups",
            label: "Link groups",
            max: 4,
            itemTitle: (i) => str(i.title),
            newItem: () => ({ title: "New group", items: [{ label: "Link", href: "/" }] }),
            fields: [
              t("title", "Group title"),
              {
                kind: "repeater",
                key: "items",
                label: "Links",
                max: 10,
                itemTitle: (i) => `${str(i.label)} → ${str(i.href)}`,
                newItem: () => ({ label: "New link", href: "/" }),
                fields: [t("label", "Text"), t("href", "Link")],
              },
            ],
          },
        ],
      },
    ],
  },
};

