import { z } from "zod";
import { sampleSlide } from "@/lib/content/social-samples";

/**
 * LinkedIn posts and carousels (Admin → Marketing → Social posts).
 * The slide model matches marketing/linkedin-carousels/carousels.data.js:
 * every slide is 1080×1350 and a carousel renders as one continuous panorama.
 */

export const SLIDE_W = 1080;
export const SLIDE_H = 1350;
/** Content must stay inside this vertical band (the footer sits below it). */
export const BAND_TOP = 96;
export const BAND_BOTTOM = 1100;

/** Image shapes a post can be exported in. Portrait 4:5 is LinkedIn's best-performing size. */
export const RATIOS = [
  { id: "1:1", w: 1080, h: 1080, label: "Square" },
  { id: "4:5", w: 1080, h: 1350, label: "Portrait" },
  { id: "3:4", w: 1080, h: 1440, label: "Tall" },
  { id: "9:16", w: 1080, h: 1920, label: "Story" },
  { id: "16:9", w: 1920, h: 1080, label: "Landscape" },
] as const;
export type Ratio = (typeof RATIOS)[number]["id"];
export const RATIO_IDS = RATIOS.map((r) => r.id) as [Ratio, ...Ratio[]];
export const DEFAULT_RATIO: Ratio = "4:5";

/** Slide size and the vertical layout for a ratio: content band, wavy line and footer. */
export function frameOf(ratio: Ratio | undefined) {
  const r = RATIOS.find((x) => x.id === ratio) ?? RATIOS[1];
  return { w: r.w, h: r.h, label: r.label, bandTop: BAND_TOP, bandBottom: r.h - 250, waveY: r.h - 200, footerTop: r.h - 114 };
}
export const MAX_SLIDES = 20;
export const LINKEDIN_LIMIT = 3000;

const text = (max: number) => z.string().max(max).default("");
const line = text(200);
const size = (min: number, max: number) => z.number().int().min(min).max(max).optional();
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #0D9488");

/** Text alignment of a slide's content (the call-to-action slide is always centred). */
const align = z.enum(["left", "center"]).optional();

const titled = {
  align,
  eb: line,
  title: text(160),
  hl: line,
  size: size(48, 130),
};

/** Building blocks of the rich single-image layouts. */
const item = z.object({ h: text(80), x: text(220) });
const items = (max: number) => z.array(item).max(max).default([]);
const strs = (max: number, len: number) => z.array(text(len)).max(max).default([]);
const tier = z.object({ h: text(40), x: text(220), tag: text(24), badge: text(20), pts: strs(3, 40) });
const phase = z.object({ h: text(30), x: text(100), tag: text(24) });
const valueItem = z.object({ h: text(40), x: text(140), icon: z.string().max(20).default("bulb") });

const compareSide = z.object({
  h: text(40),
  bad: z.boolean().optional(),
  icon: z.string().max(4).optional(),
  items: z.array(text(80)).max(6).default([]),
});

export const slideSchema = z.discriminatedUnion("t", [
  z.object({ t: z.literal("cover"), ...titled, sub: text(240) }),
  z.object({ t: z.literal("text"), ...titled, body: text(320) }),
  z.object({
    t: z.literal("stat"),
    align,
    eb: line,
    big: text(16),
    bigSize: size(80, 260),
    text: text(160),
    textSize: size(32, 72),
    body: text(240),
    src: text(120),
  }),
  z.object({
    t: z.literal("list"),
    ...titled,
    tags: z.boolean().optional(),
    items: z.array(z.tuple([text(60), text(120)])).max(6).default([]),
  }),
  z.object({ t: z.literal("check"), ...titled, items: z.array(text(90)).max(7).default([]) }),
  z.object({ t: z.literal("compare"), ...titled, left: compareSide, right: compareSide }),
  z.object({ t: z.literal("quote"), align, text: text(200), hl: line, by: text(80), size: size(48, 110) }),
  z.object({
    t: z.literal("chips"),
    ...titled,
    groups: z.array(z.tuple([text(40), z.array(text(40)).max(8)])).max(4).default([]),
  }),
  z.object({ t: z.literal("cta"), ...titled, body: text(240), btn: z.string().max(40).optional(), btn2: z.string().max(40).optional() }),
  // ---------------- Rich single-image layouts ----------------
  z.object({ t: z.literal("browser"), ...titled, sub: text(240), url: text(40), mTitle: text(60), mHl: line, mSub: text(140), chips: strs(4, 24), btn: text(30), tiles: strs(3, 30) }),
  z.object({ t: z.literal("grid4"), ...titled, sub: text(240), items: items(4) }),
  z.object({ t: z.literal("timeline"), ...titled, sub: text(240), items: items(6) }),
  z.object({ t: z.literal("tiers"), ...titled, sub: text(240), items: z.array(tier).max(3).default([]) }),
  z.object({ t: z.literal("case"), ...titled, tags: text(80), body: text(320), outLabel: text(30), outcome: text(200), items: items(3), btn: text(30) }),
  z.object({
    t: z.literal("industries"),
    ...titled,
    sub: text(240),
    list: strs(8, 40),
    active: z.number().int().min(0).max(7).default(0),
    cEb: text(60),
    cTitle: text(40),
    cBody: text(220),
    cBig: text(12),
    cBigLabel: text(40),
    pts: strs(4, 80),
  }),
  z.object({ t: z.literal("job"), ...titled, role: text(60), body: text(220), meta: items(4), doTitle: text(40), pts: strs(4, 90), chips: strs(6, 20), btn: text(30) }),
  z.object({ t: z.literal("article"), ...titled, tag: text(40), body: text(260), listTitle: text(60), pts: strs(4, 90), btn: text(30) }),
  z.object({ t: z.literal("dashboard"), ...titled, sub: text(240), nav: strs(7, 20), items: items(4), panel: text(30) }),
  z.object({ t: z.literal("testimonial"), align, quote: text(280), hl: line, size: size(32, 90), name: text(40), role: text(60), company: text(40) }),
  z.object({ t: z.literal("stats"), ...titled, sub: text(240), items: items(4) }),
  z.object({ t: z.literal("event"), ...titled, day: text(4), month: text(10), time: text(40), place: text(60), items: items(3), btn: text(30) }),
  z.object({ t: z.literal("app"), ...titled, sub: text(240), badge: text(20), appTitle: text(30), items: items(4), btn: text(30) }),
  z.object({ t: z.literal("faq"), ...titled, items: items(4) }),
  z.object({ t: z.literal("tips"), ...titled, items: items(6) }),
  z.object({ t: z.literal("team"), ...titled, sub: text(240), items: items(6) }),
  z.object({ t: z.literal("logos"), ...titled, sub: text(240), list: strs(12, 24), foot: text(100) }),
  z.object({ t: z.literal("code"), ...titled, sub: text(240), lang: text(20), lines: strs(10, 80), foot: text(140) }),
  z.object({ t: z.literal("chat"), ...titled, sub: text(240), items: items(5) }),
  z.object({ t: z.literal("offer"), ...titled, big: text(16), bigLabel: text(40), pts: strs(5, 80), btn: text(30), foot: text(100) }),
  z.object({ t: z.literal("poll"), ...titled, items: items(4), foot: text(100) }),
  z.object({ t: z.literal("bars"), ...titled, sub: text(240), items: items(6) }),
  z.object({ t: z.literal("roadmap"), ...titled, sub: text(240), items: z.array(phase).max(4).default([]) }),
  z.object({ t: z.literal("values"), ...titled, sub: text(240), items: z.array(valueItem).max(3).default([]) }),
  z.object({ t: z.literal("greet"), ...titled, body: text(260), sign: text(60) }),
]);

export type Slide = z.infer<typeof slideSchema>;
export type SlideType = Slide["t"];
export type SlideOf<T extends SlideType> = Extract<Slide, { t: T }>;

/** Carousel background designs (components/social/templates.tsx), all in the website's colours. */
export const TEMPLATE_GROUPS = ["Classic", "Dark & bold", "Tech & devices", "Work & ideas", "Shapes & patterns", "Festivals"] as const;

export const TEMPLATES = [
  { id: "flow", group: "Classic", name: "Flow", hint: "Light and airy: soft glows and one flowing line" },
  { id: "sunrise", group: "Classic", name: "Sunrise", hint: "Sky gradient with light beams and a horizon" },
  { id: "geometric", group: "Classic", name: "Geometric", hint: "The logo's diamond, sharp outlined cards" },
  { id: "diagonal", group: "Classic", name: "Diagonal", hint: "Slanted bands, edge-accent cards, marker words" },
  { id: "mint", group: "Classic", name: "Fresh mint", hint: "Mint background, pill cards, thick underlines" },
  { id: "lineart", group: "Classic", name: "Line art", hint: "White, outlined cards and outlined words" },
  { id: "midnight", group: "Dark & bold", name: "Midnight neon", hint: "Dark navy, neon grid and glowing outlines" },
  { id: "ocean", group: "Dark & bold", name: "Ocean", hint: "Bold teal → sky gradient, white text, glass cards" },
  { id: "glass", group: "Dark & bold", name: "Glass", hint: "Deep gradient, colour light and frosted cards" },
  { id: "ink", group: "Dark & bold", name: "Ink", hint: "Flat ink, solid cards, huge slide numbers" },
  { id: "blocks", group: "Dark & bold", name: "Bold blocks", hint: "Neo-brutalist: ink outlines, hard shadows, teal markers" },
  { id: "sunburst", group: "Dark & bold", name: "Sunburst", hint: "Bold teal with rays rising from every edge" },
  { id: "devices", group: "Tech & devices", name: "Devices", hint: "Laptops, phones, monitors and tablets" },
  { id: "mobile", group: "Tech & devices", name: "Mobile app", hint: "Giant phones straddling each edge" },
  { id: "datacenter", group: "Tech & devices", name: "Data center", hint: "Rows of server racks with glowing LEDs" },
  { id: "databases", group: "Tech & devices", name: "Databases", hint: "Database cylinders on a data pipeline" },
  { id: "clouds", group: "Tech & devices", name: "Cloud", hint: "Clouds syncing with phones and laptops" },
  { id: "code", group: "Tech & devices", name: "Code editor", hint: "Editor windows, </> glyphs, IDE colours" },
  { id: "terminal", group: "Tech & devices", name: "Terminal", hint: "Terminals, servers and a command line" },
  { id: "chips", group: "Tech & devices", name: "Chips", hint: "Processors linked by circuit traces" },
  { id: "network", group: "Tech & devices", name: "Network", hint: "A constellation of connected nodes and globes" },
  { id: "neural", group: "Tech & devices", name: "Neural net", hint: "AI network layers, robots and ideas" },
  { id: "security", group: "Tech & devices", name: "Security", hint: "Shields, locks and a hex mesh" },
  { id: "binary", group: "Tech & devices", name: "Binary", hint: "Streams of 0s and 1s, terminal green" },
  { id: "charts", group: "Tech & devices", name: "Analytics", hint: "A growth chart rising across the carousel" },
  { id: "rocket", group: "Tech & devices", name: "Launch", hint: "A rocket's dotted path through the stars" },
  { id: "chat", group: "Work & ideas", name: "Conversation", hint: "Chat bubbles, perfect for assistants" },
  { id: "docs", group: "Work & ideas", name: "Documents", hint: "Paper pages and a marker highlight" },
  { id: "flowchart", group: "Work & ideas", name: "Workflow", hint: "Process steps and decisions joined by arrows" },
  { id: "gears", group: "Work & ideas", name: "Gears", hint: "Interlocking gears for automation" },
  { id: "hexagons", group: "Shapes & patterns", name: "Honeycomb", hint: "Hexagon cells, some filled with colour" },
  { id: "isometric", group: "Shapes & patterns", name: "Isometric", hint: "Stacked 3D cubes in teal, sky and mint" },
  { id: "topo", group: "Shapes & patterns", name: "Topographic", hint: "Contour lines with summit flags" },
  { id: "confetti", group: "Shapes & patterns", name: "Confetti", hint: "Playful shapes, hard shadows, mint markers" },
  { id: "orbit", group: "Shapes & patterns", name: "Orbit", hint: "Planets and orbits in deep space" },
  { id: "pixels", group: "Shapes & patterns", name: "Pixels", hint: "Pixel mosaics growing from every edge" },
  { id: "blobs", group: "Shapes & patterns", name: "Blobs", hint: "Soft organic shapes and gradient colour" },
  { id: "diwali", group: "Festivals", name: "Diwali", hint: "Diyas, marigold toran and rangoli on a warm night" },
  { id: "holi", group: "Festivals", name: "Holi", hint: "Bursts of colour powder" },
  { id: "christmas", group: "Festivals", name: "Christmas", hint: "Ornaments, snowflakes, pine trees and snow" },
  { id: "newyear", group: "Festivals", name: "New Year", hint: "Fireworks over a glittering skyline" },
  { id: "eidfitr", group: "Festivals", name: "Eid al-Fitr", hint: "Crescent moon, lanterns and a mosque skyline" },
  { id: "eidadha", group: "Festivals", name: "Eid al-Adha", hint: "Eight-point stars, crescent and arches" },
  { id: "independence", group: "Festivals", name: "Independence Day", hint: "Tricolour ribbons and the Ashoka Chakra" },
  { id: "republic", group: "Festivals", name: "Republic Day", hint: "Tricolour bunting and balloons" },
  { id: "ganesh", group: "Festivals", name: "Ganesh Chaturthi", hint: "Marigold strands, lotus and modaks" },
  { id: "navratri", group: "Festivals", name: "Navratri", hint: "Dandiya, mirror work and festive magenta" },
  { id: "dussehra", group: "Festivals", name: "Dussehra", hint: "Bow, flaming arrows and rising sparks" },
  { id: "durgapuja", group: "Festivals", name: "Durga Puja", hint: "Red and white alpona" },
  { id: "rakhi", group: "Festivals", name: "Raksha Bandhan", hint: "One rakhi thread across every slide" },
  { id: "onam", group: "Festivals", name: "Onam", hint: "Pookalam and a gold kasavu border" },
  { id: "pongal", group: "Festivals", name: "Pongal & Sankranti", hint: "Kites, sunshine and sugarcane" },
  { id: "janmashtami", group: "Festivals", name: "Janmashtami", hint: "Peacock feathers and a flute" },
  { id: "gurpurab", group: "Festivals", name: "Guru Nanak Jayanti", hint: "Candles and golden rays" },
  { id: "lohri", group: "Festivals", name: "Lohri", hint: "A bonfire with rising sparks" },
] as const;
export type TemplateId = (typeof TEMPLATES)[number]["id"];
export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id) as [TemplateId, ...TemplateId[]];

/** Background design and its layers; each layer is on unless switched off. */
export const postStyleSchema = z
  .object({
    // Free text so an unknown or retired template simply falls back to Flow.
    template: z.string().max(24).optional(),
    glows: z.boolean().optional(),
    rings: z.boolean().optional(),
    wave: z.boolean().optional(),
    counter: z.boolean().optional(),
  })
  .default({});
export type PostStyle = z.infer<typeof postStyleSchema>;

/** The template's own size for each slide type's headline (or big number). */
export const DEFAULT_SIZE: Record<SlideType, number> = {
  cover: 110,
  text: 92,
  stat: 250,
  list: 78,
  check: 84,
  compare: 84,
  quote: 72,
  chips: 84,
  cta: 96,
  browser: 76,
  grid4: 76,
  timeline: 76,
  tiers: 76,
  case: 76,
  industries: 76,
  job: 76,
  article: 76,
  dashboard: 76,
  testimonial: 54,
  stats: 76,
  event: 76,
  app: 76,
  faq: 76,
  tips: 76,
  team: 76,
  logos: 76,
  code: 76,
  chat: 76,
  offer: 76,
  poll: 76,
  bars: 76,
  roadmap: 76,
  values: 76,
  greet: 100,
};
/** Allowed range of the headline size (stat: the big number). */
export const SIZE_RANGE: Record<SlideType, [number, number]> = {
  cover: [48, 130],
  text: [48, 130],
  stat: [80, 260],
  list: [48, 130],
  check: [48, 130],
  compare: [48, 130],
  quote: [48, 110],
  chips: [48, 130],
  cta: [48, 130],
  browser: [40, 120],
  grid4: [40, 120],
  timeline: [40, 120],
  tiers: [40, 120],
  case: [40, 120],
  industries: [40, 120],
  job: [40, 120],
  article: [40, 120],
  dashboard: [40, 120],
  testimonial: [32, 90],
  stats: [40, 120],
  event: [40, 120],
  app: [40, 120],
  faq: [40, 120],
  tips: [40, 120],
  team: [40, 120],
  logos: [40, 120],
  code: [40, 120],
  chat: [40, 120],
  offer: [40, 120],
  poll: [40, 120],
  bars: [40, 120],
  roadmap: [40, 120],
  values: [40, 120],
  greet: [48, 140],
};

export const POST_KINDS = ["single", "carousel"] as const;
export const POST_STATUSES = ["draft", "ready", "posted"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const socialPostSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,64}$/),
  title: z.string().trim().min(1, "Give the post a name").max(120),
  kind: z.enum(POST_KINDS),
  status: z.enum(POST_STATUSES),
  accent: z.tuple([hex, hex]),
  darkFrom: z.number().int().min(0).max(MAX_SLIDES).nullable(),
  style: postStyleSchema,
  ratio: z.enum(RATIO_IDS).default(DEFAULT_RATIO),
  /** One of POST_CATEGORIES (free text so old or custom values never break a post). */
  category: z.string().max(40).optional(),
  /** Show this post as a popup on the website around a festival (lib/content/festivals.ts) or custom dates. */
  popup: z
    .object({
      enabled: z.boolean().default(false),
      festival: z.string().max(24).optional(),
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    })
    .optional(),
  slides: z.array(slideSchema).min(1, "Add at least one slide").max(MAX_SLIDES, `At most ${MAX_SLIDES} slides`),
  caption: text(LINKEDIN_LIMIT),
  hashtags: text(LINKEDIN_LIMIT),
  firstComment: text(LINKEDIN_LIMIT),
  updatedAt: z.string(),
});

export type SocialPost = z.infer<typeof socialPostSchema>;
/** What the editor sends; the server sets `updatedAt` and `kind`. */
export const socialPostInputSchema = socialPostSchema.omit({ updatedAt: true, kind: true });
export type SocialPostInput = z.infer<typeof socialPostInputSchema>;

/* ------------------------------------------------------------------ */
/* Editor helpers                                                       */
/* ------------------------------------------------------------------ */

export const SLIDE_TYPES: { t: SlideType; label: string; hint: string }[] = [
  { t: "cover", label: "Cover", hint: "Big title, subtitle and a swipe hint" },
  { t: "text", label: "Statement", hint: "A headline and a short paragraph" },
  { t: "stat", label: "Big number", hint: "A stat with context and a source" },
  { t: "list", label: "Numbered list", hint: "Up to 6 steps with a title and detail" },
  { t: "check", label: "Checklist", hint: "Ticked points in a card" },
  { t: "compare", label: "Comparison", hint: "Two columns side by side" },
  { t: "quote", label: "Quote", hint: "A pull quote with attribution" },
  { t: "chips", label: "Tag groups", hint: "Groups of tools or keywords" },
  { t: "cta", label: "Call to action", hint: "Closing slide with a button" },
  { t: "browser", label: "Website mockup", hint: "Headline above a browser window with a mini landing page" },
  { t: "grid4", label: "Four cards", hint: "A 2×2 grid of numbered cards" },
  { t: "timeline", label: "Timeline", hint: "Numbered steps joined by a line" },
  { t: "tiers", label: "Packages", hint: "Stacked offers with durations, badges and ticks" },
  { t: "case", label: "Case study", hint: "Story, outcome box, three metrics and a button" },
  { t: "industries", label: "Industries", hint: "A list with one highlighted detail card" },
  { t: "job", label: "Job post", hint: "Role card with details, duties and skills" },
  { t: "article", label: "Blog article", hint: "Illustrated header, headline and key points" },
  { t: "dashboard", label: "Product mockup", hint: "An admin dashboard with stats" },
  { t: "testimonial", label: "Testimonial", hint: "Client quote with name, role and stars" },
  { t: "stats", label: "Stat tiles", hint: "Up to four big numbers" },
  { t: "event", label: "Event", hint: "Webinar or meetup with date, speakers and a button" },
  { t: "app", label: "App launch", hint: "Phone mockup with an app screen" },
  { t: "faq", label: "FAQ", hint: "Questions and short answers" },
  { t: "tips", label: "Tips", hint: "Numbered tips in a grid" },
  { t: "team", label: "Team", hint: "Avatars with names and roles" },
  { t: "logos", label: "Logo wall", hint: "Client or partner names in tiles" },
  { t: "code", label: "Code snippet", hint: "A code card for dev tips" },
  { t: "chat", label: "AI chat", hint: "A conversation between a user and an assistant" },
  { t: "offer", label: "Offer", hint: "One highlighted offer with what's included" },
  { t: "poll", label: "Poll", hint: "Options with result bars" },
  { t: "bars", label: "Bar chart", hint: "A simple chart with labels and values" },
  { t: "roadmap", label: "Roadmap", hint: "Phases side by side" },
  { t: "values", label: "Values", hint: "Three principles with icons" },
  { t: "greet", label: "Greeting", hint: "Festival or occasion wishes, centred" },
];
export const SLIDE_LABEL = Object.fromEntries(SLIDE_TYPES.map((s) => [s.t, s.label])) as Record<SlideType, string>;

export const CTA_BODY = "Tell us where it hurts. We’ll come back within 24 hours with ideas, an approach and next steps.";

export function blankSlide(t: SlideType): Slide {
  switch (t) {
    default:
      // The rich single-image layouts start from their example content.
      return sampleSlide(t as Parameters<typeof sampleSlide>[0]);
    case "cover":
      return { t, eb: "Topic", title: "A headline that stops the scroll.", hl: "stops the scroll.", sub: "One line on what the reader will learn.", size: undefined };
    case "text":
      return { t, eb: "Point", title: "Say one thing per slide.", hl: "one thing", body: "Back it up in a sentence or two.", size: undefined };
    case "stat":
      return { t, eb: "By the numbers", big: "42%", text: "of teams say something worth knowing.", body: "", src: "Source: …", bigSize: undefined, textSize: undefined };
    case "list":
      return { t, eb: "How it works", title: "Three simple steps", hl: "simple", items: [["Step one", "What happens first."], ["Step two", "What happens next."], ["Step three", "The result."]], size: undefined };
    case "check":
      return { t, eb: "What you get", title: "The checklist", hl: "checklist", items: ["First point", "Second point", "Third point"], size: undefined };
    case "compare":
      return {
        t, eb: "Side by side", title: "Before vs. after", hl: "after", size: undefined,
        left: { h: "Before", bad: true, items: ["Slow", "Manual", "Error-prone"] },
        right: { h: "After", items: ["Fast", "Automated", "Reliable"] },
      };
    case "quote":
      return { t, text: "A line worth remembering.", hl: "worth remembering.", by: "Picode", size: undefined };
    case "chips":
      return { t, eb: "Built with", title: "Our toolbox", hl: "toolbox", groups: [["Group", ["One", "Two", "Three"]]], size: undefined };
    case "cta":
      return { t, eb: "", title: "Ready to talk?", hl: "talk?", body: CTA_BODY, btn: undefined, size: undefined };
  }
}

/** Changing a slide's type keeps whatever text carries over (title, eyebrow, highlight…). */
export function convertSlide(s: Slide, t: SlideType): Slide {
  if (s.t === t) return s;
  const next = blankSlide(t) as Record<string, unknown>;
  const old = s as Record<string, unknown>;
  for (const k of ["eb", "title", "hl"]) if (k in next && typeof old[k] === "string" && old[k]) next[k] = old[k];
  if ("title" in next && !("title" in old) && typeof old.text === "string") next.title = old.text;
  if (t === "quote" && "title" in old) next.text = old.title;
  if ("body" in next && typeof old.body === "string" && old.body) next.body = old.body;
  if ("body" in next && typeof old.sub === "string" && old.sub) next.body = old.sub;
  if ("sub" in next && typeof old.body === "string" && old.body) next.sub = old.body;
  // Keep list content where the layouts have something in common.
  const points: string[] | null =
    s.t === "list" ? s.items.map(([h, x]) => (x ? `${h}: ${x}` : h)) : s.t === "check" ? s.items : s.t === "compare" ? s.right.items : null;
  if (points?.length) {
    if (t === "check") next.items = points.slice(0, 7);
    if (t === "list") next.items = s.t === "list" ? s.items : points.slice(0, 6).map((x) => [x, ""]);
    if (t === "compare") next.right = { ...(next.right as object), items: points.slice(0, 6) };
  }
  return next as Slide;
}

export const ACCENT_PRESETS: { name: string; accent: [string, string] }[] = [
  { name: "Picode", accent: ["#0D9488", "#0284C7"] },
  { name: "Deep teal", accent: ["#0F766E", "#0284C7"] },
  { name: "Emerald", accent: ["#059669", "#0284C7"] },
  { name: "Indigo", accent: ["#0284C7", "#6366F1"] },
  { name: "Sunset", accent: ["#E11D48", "#D97706"] },
];

/** Categories for filtering the post list. */
export const POST_CATEGORIES = [
  "Company news",
  "Services",
  "Case studies",
  "Industries",
  "AI & tech",
  "Tips & insights",
  "How we work",
  "Hiring & culture",
  "Events",
  "Community",
  "Calls to action",
  "Festivals",
] as const;
export const UNCATEGORISED = "Uncategorised";

/** Starter posts' categories, so existing posts are sorted without a database change. */
const SEED_CATEGORY: Record<string, string> = {
  c01: "AI & tech", c02: "Services", c03: "Tips & insights", c04: "How we work", c05: "AI & tech", c06: "AI & tech", c07: "Industries",
  c08: "Services", c09: "Tips & insights", c10: "Tips & insights", c11: "AI & tech", c12: "AI & tech", c13: "Hiring & culture",
  s01: "Company news", s02: "Services", s03: "Services", s04: "Services", s05: "Services", s06: "Hiring & culture", s07: "Calls to action",
  x01: "Company news", x02: "Services", x03: "How we work", x04: "Services", x05: "Case studies", x06: "Industries", x07: "Hiring & culture",
  x08: "AI & tech", x09: "Company news", x10: "Case studies", x11: "Company news", x12: "Events", x13: "Case studies", x14: "Tips & insights",
  x15: "Tips & insights", x16: "Hiring & culture", x17: "Company news", x18: "AI & tech", x19: "AI & tech", x20: "Services", x21: "Community",
  x22: "Case studies", x23: "How we work", x24: "Hiring & culture", x25: "Calls to action", x26: "AI & tech", x27: "How we work",
  x28: "Services", x29: "How we work", x30: "How we work",
  f19: "Festivals", f20: "Festivals", f21: "Festivals", f22: "Festivals", f23: "Festivals", f24: "Festivals", f25: "Festivals", f26: "Festivals", f27: "Festivals",
  f28: "Festivals", f29: "Festivals", f30: "Festivals", f31: "Festivals", f32: "Festivals", f33: "Festivals", f34: "Festivals", f35: "Festivals", f36: "Festivals",
  f01: "Festivals", f02: "Festivals", f03: "Festivals", f04: "Festivals", f05: "Festivals", f06: "Festivals", f07: "Festivals", f08: "Festivals", f09: "Festivals", f10: "Festivals", f11: "Festivals", f12: "Festivals", f13: "Festivals", f14: "Festivals", f15: "Festivals", f16: "Festivals", f17: "Festivals", f18: "Festivals",

};

/** The post's category: the one set in the editor, else the starter's, else a guess from its text. */
export function categoryOf(p: Pick<SocialPost, "id" | "title" | "category" | "slides">): string {
  if (p.category) return p.category;
  const seeded = SEED_CATEGORY[p.id.slice(0, 3)];
  if (seeded) return seeded;
  const t = p.slides.map((s) => s.t).join(" ");
  const text = `${p.title} ${JSON.stringify(p.slides)}`.toLowerCase();
  if (/\bjob\b|hiring|careers|join us/.test(`${t} ${text}`)) return "Hiring & culture";
  if (/case study|\bcase\b/.test(`${t} ${text}`)) return "Case studies";
  if (/webinar|\bevent\b/.test(`${t} ${text}`)) return "Events";
  if (/\bpoll\b/.test(t)) return "Community";
  if (/\bai\b|agent|llm|\brag\b|model/.test(text)) return "AI & tech";
  return UNCATEGORISED;
}

export const STATUS_LABEL: Record<PostStatus, string> = { draft: "Draft", ready: "Ready to post", posted: "Posted" };

export function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "post"
  );
}

export function newPostId() {
  return `post-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Caption, hashtags and first comment as one text file / clipboard block. */
export function captionText(p: Pick<SocialPost, "caption" | "hashtags" | "firstComment">) {
  return [p.caption.trim(), p.hashtags.trim(), p.firstComment.trim() && `First comment:\n${p.firstComment.trim()}`].filter(Boolean).join("\n\n") + "\n";
}

/** A slide is dark when it's at or after `darkFrom`. */
export const isDark = (darkFrom: number | null, i: number) => darkFrom != null && i >= darkFrom;

/** Loose input shape (missing text fields default to ""), used by the seed data. */
export type SocialPostSeed = Omit<z.input<typeof socialPostSchema>, "updatedAt">;
