import { z } from "zod";

/**
 * Website modules that can be switched off as a whole (Admin → Settings → Website modules).
 * A switched-off module disappears from the website: its pages return "not found" and links to
 * it are dropped from the header, footer and sitemap. Nothing is deleted, and it stays editable
 * in the admin, so switching it back on restores everything.
 */
export const MODULES = [
  { key: "about", label: "About", path: "/about", admin: "about", hint: "The About page." },
  { key: "services", label: "Services", path: "/services", admin: "services", hint: "The Services page." },
  { key: "caseStudies", label: "Case studies", path: null, admin: "case-studies", hint: "The projects section on the home page." },
  { key: "blog", label: "Blog", path: "/blog", admin: "blog", hint: "The blog and every article." },
  { key: "careers", label: "Careers", path: "/careers", admin: "careers", hint: "Job posts and job applications." },
  { key: "contact", label: "Contact", path: "/contact", admin: "contact", hint: "The Contact page and project brief." },
  { key: "assistant", label: "Site assistant", path: null, admin: "assistant", hint: "The chat button on every page." },
] as const;

export type ModuleKey = (typeof MODULES)[number]["key"];
export type Modules = Record<ModuleKey, boolean>;

export const DEFAULT_MODULES: Modules = Object.fromEntries(MODULES.map((m) => [m.key, true])) as Modules;

export const modulesSchema = z.object(
  Object.fromEntries(MODULES.map((m) => [m.key, z.boolean().default(true)])) as Record<ModuleKey, z.ZodDefault<z.ZodBoolean>>,
);

/** False when the link points into a switched-off module (e.g. /blog/… while the blog is off). */
export function linkEnabled(modules: Modules, href: string) {
  const path = href.split(/[?#]/)[0] ?? "";
  return !MODULES.some((m) => m.path && !modules[m.key] && (path === m.path || path.startsWith(`${m.path}/`)));
}
