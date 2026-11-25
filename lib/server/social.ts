import "server-only";

import type { Pool } from "pg";
import { socialPostSchema, type SocialPost, type SocialPostInput } from "@/lib/content/social";
import { SOCIAL_SEED } from "@/lib/content/social-seed";
import { query } from "@/lib/server/db";

type Row = { id: string; data: unknown; updated_at: Date };

/** Rows are re-validated on the way out so a bad record never reaches the editor. */
function toPost(r: Row): SocialPost | null {
  const parsed = socialPostSchema.safeParse({ ...(r.data as object), id: r.id, updatedAt: r.updated_at.toISOString() });
  if (!parsed.success) {
    console.error(`[social] Skipping invalid post ${r.id}:`, parsed.error.issues[0]);
    return null;
  }
  return parsed.data;
}

const kindOf = (p: SocialPostInput) => (p.slides.length > 1 ? "carousel" : "single");

/**
 * The website popup asks for today's greeting on every page view, so the list it chooses from is
 * kept for a minute instead of being read from the database each time. Saving or deleting a post
 * clears it right away; the admin screens and the popup preview always read fresh data.
 */
const POPUP_LIST_TTL_MS = 60_000;
const popupStore = globalThis as unknown as { popupPosts?: { at: number; posts: SocialPost[] } | null };

export async function listSocialPosts(): Promise<SocialPost[]> {
  const { rows } = await query<Row>("SELECT id, data, updated_at FROM social_posts ORDER BY sort_order, updated_at DESC");
  return rows.map(toPost).filter((p): p is SocialPost => p !== null);
}

export async function getSocialPost(id: string): Promise<SocialPost | null> {
  const { rows } = await query<Row>("SELECT id, data, updated_at FROM social_posts WHERE id = $1", [id]);
  return rows[0] ? toPost(rows[0]) : null;
}

/** Insert or update; new posts go to the top of the list. Returns the saved post. */
export async function saveSocialPost(p: SocialPostInput): Promise<SocialPost> {
  const { id, ...rest } = p;
  const data = { ...rest, kind: kindOf(p) };
  const { rows } = await query<Row>(
    `INSERT INTO social_posts (id, data, sort_order)
     VALUES ($1, $2, (SELECT COALESCE(MIN(sort_order), 0) - 1 FROM social_posts))
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()
     RETURNING id, data, updated_at`,
    [id, JSON.stringify(data)],
  );
  popupStore.popupPosts = null;
  const saved = toPost(rows[0]);
  if (!saved) throw new Error("Saved post failed validation");
  return saved;
}

export async function deleteSocialPost(id: string) {
  await query("DELETE FROM social_posts WHERE id = $1", [id]);
  popupStore.popupPosts = null;
}

/** First run only: the 13 carousels and the single-image starters (a flag keeps deleted ones from coming back). */
export async function seedSocialIfEmpty(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'social_seeded'");
  if (done.rowCount) return;
  await pool.query("INSERT INTO app_meta (key, value) VALUES ('social_seeded', now()::text) ON CONFLICT DO NOTHING");
  const existing = await pool.query("SELECT 1 FROM social_posts LIMIT 1");
  if (existing.rowCount) return;
  let order = 0;
  for (const seed of SOCIAL_SEED) {
    const p = socialPostSchema.parse({ ...seed, updatedAt: new Date().toISOString() });
    const data: Partial<SocialPost> = { ...p };
    delete data.id;
    delete data.updatedAt;
    await pool.query("INSERT INTO social_posts (id, data, sort_order) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING", [p.id, JSON.stringify(data), order++]);
  }
}

/** Old wording → new. The company is "PiCode"; there's no "picode.ai" in posts. */
const RENAMES: [string, string][] = [
  ["Start a conversation → picode.ai/contact", "Start a conversation with PiCode"],
  ["More at picode.ai", "More from PiCode"],
  ["See open roles and join our talent pool at picode.ai/careers.", "See open roles and join the PiCode talent pool."],
  ["Open roles → picode.ai/careers", "See open roles at PiCode"],
  ["Take a look at picode.ai.", "Take a look at the new PiCode website."],
  ["Explore it → picode.ai", "Explore the new PiCode website"],
  ["picode.ai/careers", "PiCode careers"],
  ["picode.ai", "PiCode"],
];

/** One-time update of posts saved before the rename (a flag keeps it from running twice). */
export async function renameSocialDomain(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'social_picode_rename'");
  if (done.rowCount) return;
  const { rows } = await pool.query<{ id: string; data: unknown }>("SELECT id, data FROM social_posts");
  for (const r of rows) {
    const before = JSON.stringify(r.data);
    let after = before;
    for (const [a, b] of RENAMES) after = after.split(a).join(b);
    after = after.replace(/picode\.ai/gi, "PiCode");
    if (after !== before) await pool.query("UPDATE social_posts SET data = $2, updated_at = now() WHERE id = $1", [r.id, after]);
  }
  await pool.query("INSERT INTO app_meta (key, value) VALUES ('social_picode_rename', now()::text) ON CONFLICT DO NOTHING");
}

/** One-time: add the 30 example single-image posts (a flag keeps deleted ones from coming back). */
export async function seedSingleExamples(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'social_single_examples'");
  if (done.rowCount) return;
  const { SINGLE_EXAMPLES } = await import("@/lib/content/social-samples");
  // Put them at the top of the list, in order.
  const { rows } = await pool.query<{ m: number | null }>("SELECT MIN(sort_order) AS m FROM social_posts");
  let order = (rows[0]?.m ?? 0) - SINGLE_EXAMPLES.length - 1;
  for (const seed of SINGLE_EXAMPLES) {
    const p = socialPostSchema.parse({ ...seed, updatedAt: new Date().toISOString() });
    const data: Partial<SocialPost> = { ...p };
    delete data.id;
    delete data.updatedAt;
    await pool.query("INSERT INTO social_posts (id, data, sort_order) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING", [p.id, JSON.stringify(data), order++]);
  }
  await pool.query("INSERT INTO app_meta (key, value) VALUES ('social_single_examples', now()::text) ON CONFLICT DO NOTHING");
}

/** One-time: add the festival greeting posts (a flag keeps deleted ones from coming back). */
export async function seedFestivalExamples(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'social_festival_examples'");
  if (done.rowCount) return;
  const { FESTIVAL_EXAMPLES } = await import("@/lib/content/social-samples");
  const { rows } = await pool.query<{ m: number | null }>("SELECT MIN(sort_order) AS m FROM social_posts");
  let order = (rows[0]?.m ?? 0) - FESTIVAL_EXAMPLES.length - 1;
  for (const seed of FESTIVAL_EXAMPLES) {
    const p = socialPostSchema.parse({ ...seed, updatedAt: new Date().toISOString() });
    const data: Partial<SocialPost> = { ...p };
    delete data.id;
    delete data.updatedAt;
    await pool.query("INSERT INTO social_posts (id, data, sort_order) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING", [p.id, JSON.stringify(data), order++]);
  }
  await pool.query("INSERT INTO app_meta (key, value) VALUES ('social_festival_examples', now()::text) ON CONFLICT DO NOTHING");
}

/** One-time: the second set of festival posts (variants + more occasions). */
export async function seedFestivalExamples2(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'social_festival_examples_2'");
  if (done.rowCount) return;
  const { FESTIVAL_EXAMPLES_2 } = await import("@/lib/content/social-samples");
  const { rows } = await pool.query<{ m: number | null }>("SELECT MIN(sort_order) AS m FROM social_posts");
  let order = (rows[0]?.m ?? 0) - FESTIVAL_EXAMPLES_2.length - 1;
  for (const seed of FESTIVAL_EXAMPLES_2) {
    const p = socialPostSchema.parse({ ...seed, updatedAt: new Date().toISOString() });
    const data: Partial<SocialPost> = { ...p };
    delete data.id;
    delete data.updatedAt;
    await pool.query("INSERT INTO social_posts (id, data, sort_order) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING", [p.id, JSON.stringify(data), order++]);
  }
  await pool.query("INSERT INTO app_meta (key, value) VALUES ('social_festival_examples_2', now()::text) ON CONFLICT DO NOTHING");
}

/** One-time: the first 18 festival greetings become website popups on their festival dates. */
export async function enableFestivalPopups(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'social_festival_popups'");
  if (done.rowCount) return;
  const { rows } = await pool.query<{ id: string; data: Record<string, unknown> }>("SELECT id, data FROM social_posts WHERE id ~ '^f(0[1-9]|1[0-8])-'");
  for (const r of rows) {
    if (r.data.popup) continue;
    const festival = r.id.replace(/^f\d\d-/, "");
    await pool.query("UPDATE social_posts SET data = $2 WHERE id = $1", [r.id, JSON.stringify({ ...r.data, popup: { enabled: true, festival } })]);
  }
  await pool.query("INSERT INTO app_meta (key, value) VALUES ('social_festival_popups', now()::text) ON CONFLICT DO NOTHING");
}

/**
 * The post to show as a website popup today: enabled, and today inside its festival (or custom)
 * window. When several match, the one whose festival is closest to today wins.
 * `previewId` shows that post regardless of date (only if its popup is switched on).
 */
export async function getActivePopup(today: string, previewId?: string): Promise<SocialPost | null> {
  const { popupWindow } = await import("@/lib/content/festivals");
  if (previewId) return (await listSocialPosts()).find((p) => p.id === previewId && p.popup?.enabled) ?? null;
  let cached = popupStore.popupPosts;
  if (!cached || Date.now() - cached.at > POPUP_LIST_TTL_MS) {
    cached = { at: Date.now(), posts: await listSocialPosts() };
    popupStore.popupPosts = cached;
  }
  const posts = cached.posts;
  const live = posts
    .map((p) => ({ p, w: popupWindow(p.popup, today) }))
    .filter((x): x is { p: SocialPost; w: { from: string; to: string; date: string } } => x.w !== null && x.w.from <= today && today <= x.w.to)
    .sort((a, b) => Math.abs(Date.parse(a.w.date) - Date.parse(today)) - Math.abs(Date.parse(b.w.date) - Date.parse(today)));
  return live[0]?.p ?? null;
}
