import "server-only";

import type { Pool } from "pg";
import { SEED_POSTS, type BlogCategory, type BlogFormInput, type BlogPost, type CoverStyle } from "@/lib/content/blog";
import { query, transaction } from "@/lib/server/db";

type Row = {
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  tags: string[];
  author_name: string;
  author_role: string;
  cover: CoverStyle;
  cover_image: string;
  body: string;
  featured: boolean;
  published: boolean;
  published_at: Date;
  updated_at: Date;
};

const toPost = (r: Row): BlogPost => ({
  slug: r.slug,
  title: r.title,
  excerpt: r.excerpt,
  category: r.category,
  tags: r.tags,
  authorName: r.author_name,
  authorRole: r.author_role,
  cover: r.cover,
  coverImage: r.cover_image ?? "",
  body: r.body,
  featured: r.featured,
  published: r.published,
  publishedAt: r.published_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});

/** Newest first; drafts and future-dated posts only when `includeDrafts`. */
export async function listPosts({ includeDrafts = false } = {}): Promise<BlogPost[]> {
  const { rows } = await query<Row>(
    `SELECT * FROM blog_posts ${includeDrafts ? "" : "WHERE published AND published_at <= now()"} ORDER BY published_at DESC, slug`,
  );
  return rows.map(toPost);
}

export async function getPost(slug: string, { includeDrafts = false } = {}): Promise<BlogPost | null> {
  const { rows } = await query<Row>(
    `SELECT * FROM blog_posts WHERE slug = $1 ${includeDrafts ? "" : "AND published AND published_at <= now()"}`,
    [slug],
  );
  return rows[0] ? toPost(rows[0]) : null;
}

export async function slugTaken(slug: string, exceptSlug?: string) {
  const { rowCount } = await query("SELECT 1 FROM blog_posts WHERE slug = $1 AND slug IS DISTINCT FROM $2", [slug, exceptSlug ?? null]);
  return Boolean(rowCount);
}

export async function savePost(p: BlogFormInput, originalSlug?: string) {
  const values = [
    p.slug, p.title, p.excerpt, p.category, p.tags, p.authorName, p.authorRole, p.cover, p.body, p.featured, p.published, p.publishedAt, p.coverImage,
  ];
  // One transaction: the previous featured post is only un-featured if this save goes through.
  await transaction(async (c) => {
    if (p.featured) await c.query("UPDATE blog_posts SET featured = false WHERE featured"); // one featured post
    if (originalSlug) {
      const { rowCount } = await c.query(
        `UPDATE blog_posts SET slug=$1, title=$2, excerpt=$3, category=$4, tags=$5, author_name=$6, author_role=$7, cover=$8,
                body=$9, featured=$10, published=$11, published_at=$12::date, cover_image=$13, updated_at=now()
          WHERE slug=$14`,
        [...values, originalSlug],
      );
      if (rowCount) return;
    }
    await c.query(
      `INSERT INTO blog_posts (slug, title, excerpt, category, tags, author_name, author_role, cover, body, featured, published, published_at, cover_image)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::date,$13)`,
      values,
    );
  });
}

export async function setPostPublished(slug: string, published: boolean) {
  await query("UPDATE blog_posts SET published=$2, updated_at=now() WHERE slug=$1", [slug, published]);
}

export async function deletePost(slug: string) {
  await query("DELETE FROM blog_posts WHERE slug=$1", [slug]);
}

/** Bulk import (Admin → Settings → Import). */
export async function importPosts(posts: BlogPost[], mode: "merge" | "replace") {
  if (mode === "replace") await query("DELETE FROM blog_posts");
  for (const p of posts) {
    await query(
      `INSERT INTO blog_posts (slug, title, excerpt, category, tags, author_name, author_role, cover, body, featured, published, published_at, cover_image, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,now())
       ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title, excerpt=EXCLUDED.excerpt, category=EXCLUDED.category, tags=EXCLUDED.tags,
         author_name=EXCLUDED.author_name, author_role=EXCLUDED.author_role, cover=EXCLUDED.cover, body=EXCLUDED.body,
         featured=EXCLUDED.featured, published=EXCLUDED.published, published_at=EXCLUDED.published_at, cover_image=EXCLUDED.cover_image, updated_at=now()`,
      [p.slug, p.title, p.excerpt, p.category, p.tags, p.authorName, p.authorRole, p.cover, p.body, p.featured, p.published, p.publishedAt, p.coverImage ?? ""],
    );
  }
}

/** First run only: adds the starter articles (a flag keeps deleted posts from coming back). */
export async function seedBlogIfEmpty(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'blog_seeded'");
  if (done.rowCount) return;
  await pool.query("INSERT INTO app_meta (key, value) VALUES ('blog_seeded', now()::text) ON CONFLICT DO NOTHING");
  const existing = await pool.query("SELECT 1 FROM blog_posts LIMIT 1");
  if (existing.rowCount) return;
  for (const p of SEED_POSTS) {
    await pool.query(
      `INSERT INTO blog_posts (slug, title, excerpt, category, tags, author_name, author_role, cover, body, featured, published, published_at, cover_image)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::date,$13) ON CONFLICT (slug) DO NOTHING`,
      [p.slug, p.title, p.excerpt, p.category, p.tags, p.authorName, p.authorRole, p.cover, p.body, p.featured, p.published ?? true, p.publishedAt, p.coverImage],
    );
  }
}

/**
 * One time (a flag keeps it from running twice): replace every blog post with the articles from
 * /blogs_data (Dec 2026). Runs on the next start of each environment, so the live site gets them too.
 */
export async function replaceBlogWithImported(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'blog_import_2026_12'");
  if (done.rowCount) return;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const claimed = await client.query("INSERT INTO app_meta (key, value) VALUES ('blog_import_2026_12', now()::text) ON CONFLICT DO NOTHING");
    if (!claimed.rowCount) {
      await client.query("ROLLBACK");
      return;
    }
    await client.query("DELETE FROM blog_posts");
    for (const p of SEED_POSTS) {
      await client.query(
        `INSERT INTO blog_posts (slug, title, excerpt, category, tags, author_name, author_role, cover, body, featured, published, published_at, cover_image)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::date,$13)`,
        [p.slug, p.title, p.excerpt, p.category, p.tags, p.authorName, p.authorRole, p.cover, p.body, p.featured, p.published ?? true, p.publishedAt, p.coverImage],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
