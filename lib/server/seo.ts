import "server-only";

import type { Metadata } from "next";
import { DEFAULT_SEO, SEO_PAGES, seoPageSchema, type SeoPage, type SeoPageKey } from "@/lib/content/seo";
import { query, skipCacheAfterDbError } from "@/lib/server/db";

/** All pages' SEO settings: saved values merged over the defaults (bad or missing entries fall back). */
export async function getSeo(): Promise<Record<SeoPageKey, SeoPage>> {
  const out = { ...DEFAULT_SEO };
  try {
    const { rows } = await query<{ data: Record<string, unknown> }>("SELECT data FROM site_content WHERE key = 'seo'");
    const stored = rows[0]?.data ?? {};
    for (const { key } of SEO_PAGES) {
      if (!stored[key]) continue;
      const parsed = seoPageSchema.safeParse(stored[key]);
      if (parsed.success) out[key] = parsed.data;
      else console.error(`[seo] Stored settings for ${key} are invalid; using defaults.`);
    }
  } catch (error) {
    // Database down: pages still get the built-in metadata.
    console.error("[seo] Could not load SEO settings:", error);
    skipCacheAfterDbError(error);
  }
  return out;
}

export async function seoUpdatedAt(): Promise<string | null> {
  const { rows } = await query<{ updated_at: Date }>("SELECT updated_at FROM site_content WHERE key = 'seo'");
  return rows[0]?.updated_at.toISOString() ?? null;
}

export async function saveSeoPage(key: SeoPageKey, page: SeoPage) {
  await query(
    `INSERT INTO site_content (key, data, updated_at) VALUES ('seo', jsonb_build_object($1::text, $2::jsonb), now())
     ON CONFLICT (key) DO UPDATE SET data = site_content.data || jsonb_build_object($1::text, $2::jsonb), updated_at = now()`,
    [key, JSON.stringify(page)],
  );
}

/** Next.js metadata for a page, from its SEO settings. */
export async function metadataFor(key: SeoPageKey): Promise<Metadata> {
  const seo = (await getSeo())[key];
  const path = SEO_PAGES.find((p) => p.key === key)!.path;
  const ogTitle = seo.ogTitle || seo.title;
  const ogDescription = seo.ogDescription || seo.description;
  return {
    // The full title as written in the admin (the layout's " · Picode" suffix isn't added).
    title: { absolute: seo.title },
    description: seo.description,
    keywords: seo.keywords.length ? seo.keywords : undefined,
    alternates: { canonical: path },
    openGraph: { title: ogTitle, description: ogDescription, url: path, type: "website", siteName: "PiCode" },
    twitter: { card: "summary_large_image", title: ogTitle, description: ogDescription },
    robots: seo.noindex ? { index: false, follow: true } : undefined,
  };
}
