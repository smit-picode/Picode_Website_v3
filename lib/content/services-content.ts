import { z } from "zod";
import { iconName } from "@/lib/content/icon-registry";
import { engagements, faqs, industries, services } from "@/lib/content/services";

/**
 * Services page content as stored in the database (and edited in /admin → Services).
 * Icons are stored by name (see icon-registry.ts). The built-in content in
 * lib/content/services.ts is the default until the first save.
 */

const text = (max: number) => z.string().trim().min(1, "Required").max(max);
/** Every item can be switched off in the admin without deleting it (older data has no flag → on). */
const enabled = z.boolean().default(true);
/** A point in a list: text plus an on/off switch. Plain strings (older data) are read as switched on. */
const point = (itemMax: number) =>
  z.preprocess((v) => (typeof v === "string" ? { text: v, enabled: true } : v), z.object({ text: text(itemMax), enabled }));
const list = (max: number, itemMax = 200) => z.array(point(itemMax)).max(max);
const id = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes")
  .max(60);
const icon = z.string().trim().min(1).max(40);

export const serviceDocSchema = z.object({
  enabled,
  id,
  number: z.string().trim().max(4),
  icon,
  title: text(120),
  short: text(60),
  tagline: text(160),
  summary: text(600),
  capabilities: z.array(z.object({ enabled, icon, title: text(120), text: text(400) })).max(10),
  value: z.object({
    headline: text(300),
    outcomes: z.array(z.object({ enabled, label: text(60), text: text(240) })).max(6),
  }),
  deliverables: list(12, 100),
});

export const industryDocSchema = z.object({
  enabled,
  id,
  icon,
  name: text(80),
  kicker: text(120),
  intro: text(600),
  challenges: list(8),
  solutions: z.array(z.object({ enabled, service: z.string().trim().max(60), text: text(240) })).max(10),
  standards: list(10, 60),
  metric: z.object({ value: text(30), label: text(60) }),
  accent: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Hex colour like #0d9488"),
});

export const engagementDocSchema = z.object({
  enabled,
  icon,
  name: text(80),
  duration: text(40),
  text: text(400),
  points: list(6, 100),
  featured: z.boolean().optional(),
});

export const faqDocSchema = z.object({ enabled, q: text(240), a: text(1500) });

/** Whole sections of /services that can be switched off (older data has none → all on). */
export const SERVICE_SECTIONS = ["services", "industries", "engagements", "faqs"] as const;
export type ServiceSection = (typeof SERVICE_SECTIONS)[number];
const sectionsSchema = z
  .object({ services: z.boolean().default(true), industries: z.boolean().default(true), engagements: z.boolean().default(true), faqs: z.boolean().default(true) })
  .default({ services: true, industries: true, engagements: true, faqs: true });

export const servicesContentSchema = z.object({
  sections: sectionsSchema,
  services: z.array(serviceDocSchema).min(1, "Keep at least one service").max(12),
  industries: z.array(industryDocSchema).max(20),
  engagements: z.array(engagementDocSchema).max(8),
  faqs: z.array(faqDocSchema).max(30),
});

export type ServiceDoc = z.infer<typeof serviceDocSchema>;
export type IndustryDoc = z.infer<typeof industryDocSchema>;
export type EngagementDoc = z.infer<typeof engagementDocSchema>;
export type FaqDoc = z.infer<typeof faqDocSchema>;
export type ServicesContent = z.infer<typeof servicesContentSchema>;
export type Point = { text: string; enabled: boolean };

const pts = (a: readonly string[]): Point[] => a.map((text) => ({ text, enabled: true }));

/** The built-in content, converted to the stored (icon-by-name) shape. */
export function defaultServicesContent(): ServicesContent {
  return {
    services: services.map((s) => ({
      ...s,
      enabled: true,
      icon: iconName(s.icon),
      capabilities: s.capabilities.map((c) => ({ ...c, enabled: true, icon: iconName(c.icon) })),
      value: { headline: s.value.headline, outcomes: s.value.outcomes.map((o) => ({ ...o, enabled: true })) },
      deliverables: pts(s.deliverables),
    })),
    industries: industries.map((i) => ({
      ...i,
      enabled: true,
      icon: iconName(i.icon),
      challenges: pts(i.challenges),
      solutions: i.solutions.map((x) => ({ ...x, enabled: true })),
      standards: pts(i.standards),
      metric: { ...i.metric },
    })),
    engagements: engagements.map((e) => ({
      enabled: true,
      icon: iconName(e.icon),
      name: e.name,
      duration: e.duration,
      text: e.text,
      points: pts(e.points),
      ...("featured" in e && e.featured ? { featured: true } : {}),
    })),
    faqs: faqs.map((f) => ({ ...f, enabled: true })),
    sections: { services: true, industries: true, engagements: true, faqs: true },
  };
}

/**
 * Only what's switched on, in the stored shape. Run on the server before content reaches the
 * page, so hidden services, industries and points are never sent to the browser at all.
 */
export function visibleServicesContent(c: ServicesContent): ServicesContent {
  const on = <T extends { enabled?: boolean }>(a: T[]) => a.filter((x) => x.enabled !== false);
  const services = on(c.services).map((s) => ({
    ...s,
    capabilities: on(s.capabilities),
    value: { ...s.value, outcomes: on(s.value.outcomes) },
    deliverables: on(s.deliverables),
  }));
  const live = new Set(services.map((s) => s.id));
  return {
    services,
    industries: on(c.industries).map((i) => ({
      ...i,
      challenges: on(i.challenges),
      standards: on(i.standards),
      solutions: on(i.solutions).filter((x) => !x.service || live.has(x.service)),
    })),
    engagements: on(c.engagements).map((e) => ({ ...e, points: on(e.points) })),
    faqs: on(c.faqs),
    sections: { ...c.sections },
  };
}
