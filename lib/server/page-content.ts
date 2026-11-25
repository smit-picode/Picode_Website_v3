import "server-only";

import { cache } from "react";
import type { Pool } from "pg";
import { PAGE_KEYS, PAGE_SCHEMAS, type PageContentMap, type PageKey } from "@/lib/content/page-content";
import { PAGE_DEFAULTS } from "@/lib/content/page-defaults";
import { defaultServicesContent } from "@/lib/content/services-content";
import { query, skipCacheAfterDbError } from "@/lib/server/db";

/**
 * Page content documents in PostgreSQL (site_content, key "page:<name>").
 * Reads are validated; a missing, invalid or unreachable document falls back to the
 * built-in copy so the page always renders.
 */
const dbKey = (key: PageKey) => `page:${key}`;

async function load<K extends PageKey>(key: K): Promise<PageContentMap[K]> {
  try {
    const { rows } = await query<{ data: unknown }>("SELECT data FROM site_content WHERE key = $1", [dbKey(key)]);
    if (!rows[0]) return PAGE_DEFAULTS[key]();
    const parsed = PAGE_SCHEMAS[key].safeParse(rows[0].data);
    if (parsed.success) return parsed.data as PageContentMap[K];
    console.error(`[content] Stored "${key}" content is invalid; using the built-in copy.`, parsed.error.issues[0]);
  } catch (error) {
    console.error(`[content] Could not load "${key}" content; using the built-in copy.`, error);
    skipCacheAfterDbError(error);
  }
  return PAGE_DEFAULTS[key]();
}

/** Deduplicated per request, so several components can ask for the same page. */
export const getPageContent = (typeof cache === "function" ? cache(load) : load) as <K extends PageKey>(key: K) => Promise<PageContentMap[K]>;

export async function savePageContent<K extends PageKey>(key: K, content: PageContentMap[K]) {
  await query(
    `INSERT INTO site_content (key, data, updated_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [dbKey(key), JSON.stringify(content)],
  );
}

/** Puts the built-in copy back (it's saved to the database, not just deleted). */
export async function resetPageContent(key: PageKey) {
  await savePageContent(key, PAGE_DEFAULTS[key]());
}

export async function pageContentUpdatedAt(): Promise<Partial<Record<PageKey, string>>> {
  const { rows } = await query<{ key: string; updated_at: Date }>("SELECT key, updated_at FROM site_content WHERE key LIKE 'page:%'");
  return Object.fromEntries(rows.map((r) => [r.key.slice(5), r.updated_at.toISOString()]));
}

/** First run: store every page's built-in copy (and the services page) so the live site reads it from the database. */
export async function seedPageContent(pool: Pool) {
  for (const key of PAGE_KEYS) {
    await pool.query(`INSERT INTO site_content (key, data) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING`, [
      dbKey(key),
      JSON.stringify(PAGE_DEFAULTS[key]()),
    ]);
  }
  await pool.query(`INSERT INTO site_content (key, data) VALUES ('services', $1::jsonb) ON CONFLICT (key) DO NOTHING`, [
    JSON.stringify(defaultServicesContent()),
  ]);
}
