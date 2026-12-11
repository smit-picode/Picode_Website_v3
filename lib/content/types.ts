import { z } from "zod";

const blankToUndefined = (v: unknown) => (v === "" || v === null || v === undefined ? undefined : v);

export const officeSchema = z.object({
  id: z.string().min(1),
  /** Display name, e.g. "Picode India". */
  name: z.string().trim().max(80).default(""),
  /** Short tag shown on the globe beacon and office card, e.g. "BLR". */
  code: z
    .string()
    .trim()
    .max(4, "Use up to 4 letters")
    .regex(/^[A-Za-z]*$/, "Letters only")
    .transform((v) => v.toUpperCase())
    .default(""),
  /** Optional: a city or area ("Bengaluru", "Shams"). Empty = the office is shown by country only. */
  city: z.string().trim().max(60).default(""),
  country: z.string().trim().min(2, "Country is required").max(60),
  /** ISO 3166-1 alpha-2 (shown as a country badge). */
  countryCode: z
    .string()
    .trim()
    .length(2, "Use a 2-letter country code")
    .transform((v) => v.toUpperCase()),
  label: z.string().trim().max(40).default(""),
  /** Address, phone and email are optional: leave them empty to keep the office generic. */
  address: z.string().trim().max(300).default(""),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{5,30}$/, "Use digits with the country code, e.g. +91 80 1234 5678")
    .or(z.literal(""))
    .default(""),
  email: z.string().trim().email("Enter a valid email").max(120).or(z.literal("")).default(""),
  timezone: z.string().trim().max(60).default(""),
  /** Optional exact location. Without it the globe pin sits on the country and there's no map link. */
  lat: z.preprocess(blankToUndefined, z.coerce.number().min(-90).max(90).optional()),
  lng: z.preprocess(blankToUndefined, z.coerce.number().min(-180).max(180).optional()),
  isHeadquarters: z.boolean().default(false),
});

export type Office = z.infer<typeof officeSchema>;

/** Contact settings that can be switched off (hidden on the website) from the admin panel. */
export const OPTIONAL_SETTINGS = ["generalEmail", "salesEmail", "careersEmail", "supportEmail", "responseTime", "whatsapp"] as const;
export type OptionalSetting = (typeof OPTIONAL_SETTINGS)[number];

const optionalEmail = z.string().trim().email("Enter a valid email").or(z.literal("")).default("");

export const siteSettingsSchema = z
  .object({
    generalEmail: optionalEmail,
    salesEmail: optionalEmail,
    careersEmail: optionalEmail,
    supportEmail: optionalEmail,
    responseTime: z.string().trim().max(60).default(""),
    /** WhatsApp number with country code; the site assistant links to it. Empty = use the HQ office phone. */
    whatsapp: z
      .string()
      .trim()
      .regex(/^\+?[\d\s()-]{7,22}$/, "Use digits with the country code, e.g. +971 50 123 4567")
      .or(z.literal(""))
      .default(""),
    /** Which of the fields above appear on the website. Unticked = hidden (and not required). */
    show: z
      .object({
        generalEmail: z.boolean(),
        salesEmail: z.boolean(),
        careersEmail: z.boolean(),
        supportEmail: z.boolean(),
        responseTime: z.boolean(),
        whatsapp: z.boolean(),
      })
      .default({ generalEmail: true, salesEmail: true, careersEmail: true, supportEmail: true, responseTime: true, whatsapp: true }),
  })
  .superRefine((s, ctx) => {
    for (const key of ["generalEmail", "salesEmail", "careersEmail", "supportEmail"] as const) {
      if (s.show[key] && !s[key]) ctx.addIssue({ code: "custom", path: [key], message: "Add an email, or untick “Show on website”" });
    }
    if (s.show.responseTime && s.responseTime.length < 2) {
      ctx.addIssue({ code: "custom", path: ["responseTime"], message: "Add a message, or untick “Show on website”" });
    }
  });

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export type InquiryStatus = "new" | "read" | "archived";

export type Inquiry = {
  id: string;
  name: string;
  email: string;
  company?: string;
  message: string;
  /** Answers from the contact questionnaire, when sent through it. */
  brief?: { types: string[]; stage?: string; timeline?: string; budget?: string };
  status: InquiryStatus;
  receivedAt: string;
  ip: string;
  userAgent: string | null;
};

/** Google Maps link for the office's exact coordinates, or null when it has none. */
export function mapsUrl(office: Pick<Office, "lat" | "lng">) {
  if (office.lat === undefined || office.lng === undefined) return null;
  return `https://www.google.com/maps/search/?api=1&query=${office.lat},${office.lng}`;
}

/** Rough centre of a country, used for the globe pin when an office has no exact location. */
const COUNTRY_CENTRE: Record<string, [number, number]> = {
  IN: [21.0, 78.5],
  AE: [24.4, 54.6],
  SA: [24.0, 45.0],
  QA: [25.3, 51.2],
  OM: [21.5, 57.0],
  BH: [26.0, 50.55],
  KW: [29.3, 47.7],
  US: [39.5, -98.5],
  CA: [56.0, -96.0],
  GB: [53.0, -1.5],
  IE: [53.3, -8.0],
  DE: [51.0, 10.0],
  FR: [46.5, 2.5],
  NL: [52.2, 5.5],
  SG: [1.35, 103.8],
  AU: [-25.0, 134.0],
  NZ: [-41.0, 174.0],
  ZA: [-29.0, 24.0],
  JP: [36.0, 138.0],
  MY: [4.0, 102.0],
  LK: [7.8, 80.7],
  NP: [28.2, 84.0],
  BD: [23.7, 90.3],
};

/** Where the office sits on the globe: its exact location, else its country's centre. */
export function officePoint(office: Pick<Office, "lat" | "lng" | "countryCode">): { lat: number; lng: number } | null {
  if (office.lat !== undefined && office.lng !== undefined) return { lat: office.lat, lng: office.lng };
  const c = COUNTRY_CENTRE[office.countryCode];
  return c ? { lat: c[0], lng: c[1] } : null;
}

/** The office's headline: its city or area, else the country ("India"). */
export function officeTitle(office: Pick<Office, "city" | "country">) {
  return office.city || office.country;
}

/** "Bengaluru, India", or just "India" when there's no city. */
export function officePlace(office: Pick<Office, "city" | "country">) {
  return office.city ? `${office.city}, ${office.country}` : office.country;
}

/** The office's short code, falling back to the first three letters of the city, else the country code. */
export function officeCode(office: Pick<Office, "code" | "city" | "countryCode">) {
  return (office.code || office.city.replace(/[^A-Za-z]/g, "").slice(0, 3) || office.countryCode).toUpperCase();
}

/** "12.9716° N, 77.5946° E" */
export function formatCoords(lat: number, lng: number) {
  const f = (v: number) => Math.abs(v).toFixed(4);
  return `${f(lat)}° ${lat >= 0 ? "N" : "S"}, ${f(lng)}° ${lng >= 0 ? "E" : "W"}`;
}

/* ---------------------------- Case studies --------------------------- */

/** Which device mock-ups the showcase renders for a project. */
/** "image" = the admin's own finished image (a mock-up or graphic), shown as-is without device frames. */
export const previewKinds = ["both", "web", "mobile", "image"] as const;
export type PreviewKind = (typeof previewKinds)[number];

/** Uploaded images are served from /api/media/<file>; empty = use the generated preview. */
export const MEDIA_PATH_RE = /^\/api\/media\/[\w-]+\.(png|jpe?g|webp|avif)$/;

/** An image on another site, linked by its address (https only, so it works on the https site). */
export function isImageUrl(v: string) {
  if (v.length > 1000 || /[\s"'<>\\]/.test(v)) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !!u.hostname && !u.username && !u.password;
  } catch {
    return false;
  }
}

/** An image in the site's own public folder, e.g. /case_studies/yla.webp (no "..", no query). */
export const PUBLIC_IMAGE_RE = /^\/(?!api\/|_next\/)(?:[\w-]+\/)*[\w.-]+\.(png|jpe?g|webp|avif|svg)$/i;
export const isPublicImage = (v: string) => PUBLIC_IMAGE_RE.test(v) && !v.includes("..");

/** An image address typed in the admin: an https URL or a path in the site's public folder. */
export const isLinkedImage = (v: string) => isImageUrl(v) || isPublicImage(v);

/** An uploaded image (/api/media/…), an https image URL or an image in the public folder. */
export const isImageSrc = (v: string) => MEDIA_PATH_RE.test(v) || isLinkedImage(v);

const mediaPath = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || isImageSrc(v), "Use an uploaded image, an https:// image URL or a path like /case_studies/name.webp")
  .default("");

export const caseStudyServiceSchema = z.object({
  title: z.string().trim().min(2, "Add a title").max(60),
  description: z.string().trim().min(5, "Add a short description").max(200),
});

export const caseStudyFactSchema = z.object({
  value: z.string().trim().min(1, "Add a value").max(16),
  label: z.string().trim().min(1, "Add a label").max(40),
});

/** How an image is displayed: in a browser window, in a phone frame, or as it is. */
export const SCREEN_AS = ["browser", "phone", "image"] as const;
export type ScreenAs = (typeof SCREEN_AS)[number];
export const MAX_SCREENS = 6;
const screenSchema = z.object({
  src: z.string().trim().min(1).max(1000).refine(isImageSrc, "Use an uploaded image, an https:// image URL or a path like /case_studies/name.webp"),
  as: z.enum(SCREEN_AS),
});
export type Screen = z.infer<typeof screenSchema>;

export const caseStudySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, "Project name is required").max(40),
  /** Eyebrow, e.g. "Fintech · Web & mobile". */
  category: z.string().trim().min(2, "Category is required").max(50),
  headline: z.string().trim().min(2, "Headline is required").max(40),
  headlineAccent: z.string().trim().max(40).default(""),
  summary: z.string().trim().min(10, "Add a short summary").max(320),
  services: z.array(caseStudyServiceSchema).min(1, "Add at least one service").max(3),
  /** Brand colour used for accents, the glow and the generated preview. */
  accent: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #0E5A5F"),
  preview: z.enum(previewKinds).default("both"),
  url: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), "Use a full URL starting with https://")
    .default(""),
  logo: mediaPath,
  desktopImage: mediaPath,
  mobileImage: mediaPath,
  /** Shown as-is when "Devices shown" is "image" (e.g. phones on a transparent background). */
  showcaseImage: mediaPath,
  /**
   * The project's images, in order, each with how it's displayed. When set, these drive the
   * stage (the three single-image fields above are kept in sync for older code and exports).
   */
  screens: z.array(screenSchema).max(MAX_SCREENS, `Up to ${MAX_SCREENS} images`).default([]),
  published: z.boolean().default(true),
  order: z.number().int().default(0),

  /* ---- Case-study write-up (all optional) ---- */
  /** Where the client is based, e.g. "Dubai, UAE". */
  location: z.string().trim().max(60).default(""),
  /** The problem the client brought to us. */
  challenge: z.string().trim().max(420).default(""),
  /** What changed once it shipped. Keep it factual. */
  outcome: z.string().trim().max(420).default(""),
  /** Up to three headline numbers or facts, e.g. { value: "23,000+", label: "activities to discover" }. */
  facts: z.array(caseStudyFactSchema).max(3).default([]),
  /** Platforms and technology, shown as chips. */
  stack: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
  /** Key product features; they also label the generated screens. */
  features: z.array(z.string().trim().min(1).max(30)).max(4).default([]),
});

export type CaseStudy = z.infer<typeof caseStudySchema>;
export type CaseStudyFact = z.infer<typeof caseStudyFactSchema>;

/** Fills fields added after a record was saved, so older data keeps working. */
export function withCaseStudyDefaults(c: CaseStudy): CaseStudy {
  return {
    ...c,
    showcaseImage: c.showcaseImage ?? "",
    screens: c.screens ?? [],
    location: c.location ?? "",
    challenge: c.challenge ?? "",
    outcome: c.outcome ?? "",
    facts: c.facts ?? [],
    stack: c.stack ?? [],
    features: c.features ?? [],
  };
}

/** The project's images: its image list, or (older records) the single website / app / own image. */
export function screensOf(c: Pick<CaseStudy, "screens" | "desktopImage" | "mobileImage" | "showcaseImage" | "preview">): Screen[] {
  if (c.screens?.length) return c.screens;
  const out: Screen[] = [];
  if (c.preview === "image" && c.showcaseImage) out.push({ src: c.showcaseImage, as: "image" });
  if (c.preview !== "mobile" && c.preview !== "image" && c.desktopImage) out.push({ src: c.desktopImage, as: "browser" });
  if (c.preview !== "web" && c.preview !== "image" && c.mobileImage) out.push({ src: c.mobileImage, as: "phone" });
  return out;
}

/** The single-image fields and "Devices shown" that match an image list. */
export function legacyFromScreens(screens: Screen[], fallback: PreviewKind) {
  const first = (as: ScreenAs) => screens.find((s) => s.as === as)?.src ?? "";
  const b = first("browser");
  const p = first("phone");
  const i = first("image");
  const preview: PreviewKind = !screens.length ? fallback : screens[0]!.as === "image" || (!b && !p) ? "image" : b && p ? "both" : b ? "web" : "mobile";
  return { desktopImage: b, mobileImage: p, showcaseImage: i, preview };
}
