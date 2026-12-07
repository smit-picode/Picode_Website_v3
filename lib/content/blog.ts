import { z } from "zod";
import { BLOG_POSTS_DATA } from "@/lib/content/blog-posts-data";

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
  /** Optional cover photo (https URL or an uploaded image); empty = the generated cover art. */
  coverImage: string;
  /** Markdown subset: # to #### headings, paragraphs, lists, > quotes, ``` code, ---, **bold**, *italic*, ~~strike~~, `code`, [links](url) and ![images](data:image/…;base64,…). */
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
  coverImage: z
    .string()
    .trim()
    .max(600)
    .refine((v) => v === "" || /^https:\/\/\S+$/.test(v) || /^\/api\/media\/[\w-]+\.(png|jpe?g|webp|avif)$/.test(v), "Use a full https:// image link, or leave empty")
    .default(""),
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

/** The starter articles (also loaded once over the old ones; see replaceBlogWithImported). */
export const SEED_POSTS: Seed[] = BLOG_POSTS_DATA;
