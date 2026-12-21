import "server-only";

import { unstable_noStore as noStore } from "next/cache";
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";

/**
 * PostgreSQL connection (DATABASE_URL). Holds all site data: content, settings, offices,
 * case studies, inquiries, blog, careers and uploaded media.
 *
 * The pool is cached on globalThis so dev hot-reloads don't open new connections.
 */
const globalForDb = globalThis as unknown as { pgPool?: Pool; readCache?: Map<string, { at: number; value: unknown }> };

/**
 * Short-lived cache for the public content reads (page text, offices, case studies), so each
 * page navigation doesn't repeat the same round trips to the database. Any write through this
 * module clears it straight away, so admin edits show up immediately; other server instances
 * catch up within CACHE_TTL_MS. Kept on globalThis so every bundle shares one cache.
 */
const CACHE_TTL_MS = 30_000;
const CACHEABLE = /^\s*SELECT[\s\S]*FROM\s+(site_content|offices|case_studies)/i;
const readCache = () => (globalForDb.readCache ??= new Map());
/** A plain copy of a query result: its rows (deep-copied) and metadata, without pg internals. */
function withRows<T extends QueryResultRow>(r: QueryResult<T>): QueryResult<T> {
  return { command: r.command, rowCount: r.rowCount, oid: r.oid, fields: r.fields, rows: structuredClone(r.rows) };
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not set.");
  }
}

/**
 * Call when a public read failed and the page is about to use built-in defaults instead.
 * Pages that are pre-rendered and refreshed in the background must not store that fallback
 * version (it would replace the real content until the next refresh), so this makes the
 * current render uncacheable. It does nothing on pages that are already rendered per request.
 */
export function skipCacheAfterDbError(error: unknown) {
  if (!(error instanceof DatabaseNotConfiguredError)) noStore();
}

function pool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new DatabaseNotConfiguredError();
  if (!globalForDb.pgPool) {
    const local = /@(localhost|127\.0\.0\.1)(:\d+)?\//.test(url);
    const useTls = !local && !/sslmode=disable/.test(url);
    globalForDb.pgPool = new Pool({
      // pg treats `sslmode=require` in the URL as full certificate verification and lets it
      // override the `ssl` option below, which breaks hosts with a private CA (e.g. Aiven).
      // Drop it so the explicit `ssl` setting decides; the connection is still encrypted.
      connectionString: useTls ? url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "") : url,
      // The hosted database allows only ~15 connections in total, and most are used by the
      // provider itself, so only a couple are free for the app. Keep every pool tiny (on Vercel
      // each server instance has its own) and hand idle connections back quickly.
      max: process.env.VERCEL ? 1 : 2,
      idleTimeoutMillis: IDLE_TIMEOUT_MS,
      // Fail fast instead of hanging until the host kills the request (Vercel: 10 s). Public
      // pages then fall back to defaults and are retried, and admin actions show the error.
      connectionTimeoutMillis: 5_000,
      // Names this app's connections, so they can be told apart in the database's activity list.
      application_name: "picode-web",
      // Hosted Postgres (Neon, Supabase, RDS…) requires TLS; local doesn't.
      ssl: local || /sslmode=disable/.test(url) ? undefined : { rejectUnauthorized: false },
    });
    const p = globalForDb.pgPool;
    // An idle connection the server closed (e.g. a database restart) must only be dropped from the
    // pool. Without this listener the "error" event would crash the whole app.
    p.on("error", (error) => console.warn("[db] An idle database connection was closed:", error.message));
    p.on("release", () => stayAwakeUntilIdleClosed());
  }
  return globalForDb.pgPool;
}

/*
 * The database accepts only a handful of connections. On Vercel a server instance is paused as
 * soon as it has answered, and a paused instance can't run the timer that closes its idle
 * connection, so the connection stays open for minutes. A few such instances fill every slot and
 * then every request fails ("remaining connection slots are reserved…").
 */
const IDLE_TIMEOUT_MS = process.env.VERCEL ? 3_000 : 2_000;

/**
 * On Vercel, keep the instance awake just long enough for the idle timer to close the connection
 * (what Vercel's own `attachDatabasePool` helper does). Does nothing anywhere else.
 */
function stayAwakeUntilIdleClosed() {
  if (!process.env.VERCEL) return;
  try {
    type RequestContext = { get?: () => { waitUntil?: (p: Promise<unknown>) => void } | undefined };
    const ctx = (globalThis as unknown as Record<symbol, RequestContext | undefined>)[Symbol.for("@vercel/request-context")]?.get?.();
    ctx?.waitUntil?.(new Promise((r) => setTimeout(r, IDLE_TIMEOUT_MS + 300)));
  } catch {
    /* not available on this host */
  }
}

/** Postgres "too many connections" (53300): a slot usually frees up within a second, so wait and retry. */
async function whenSlotFree<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if ((error as { code?: string }).code !== "53300" || attempt >= 4) throw error;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}

/** Forget the short-lived read cache (Admin → Settings → Refresh website). */
export function clearReadCache() {
  readCache().clear();
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  await ensureSchema();
  if (!CACHEABLE.test(text)) {
    const result = await whenSlotFree(() => pool().query<T>(text, params));
    if (!/^\s*SELECT/i.test(text)) readCache().clear();
    return result;
  }
  const key = text + " " + JSON.stringify(params);
  const hit = readCache().get(key);
  // Copy the rows on the way out: callers may mutate them.
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return withRows(hit.value as QueryResult<T>);
  const result = await whenSlotFree(() => pool().query<T>(text, params));
  // Only plain data is cached: a pg result also carries row-parser functions, which can't be cloned.
  readCache().set(key, { at: Date.now(), value: withRows(result) });
  return result;
}

export async function transaction<T>(fn: (client: PoolClient) => Promise<T>) {
  await ensureSchema();
  const client = await whenSlotFree(() => pool().connect());
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    readCache().clear();
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/* ------------------------------------------------------------------ */
/* Schema (idempotent; runs once per server process)                   */
/* ------------------------------------------------------------------ */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_posts (
  slug         TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  excerpt      TEXT NOT NULL,
  category     TEXT NOT NULL,
  tags         TEXT[] NOT NULL DEFAULT '{}',
  author_name  TEXT NOT NULL,
  author_role  TEXT NOT NULL DEFAULT '',
  cover        TEXT NOT NULL DEFAULT 'orbits',
  body         TEXT NOT NULL,
  featured     BOOLEAN NOT NULL DEFAULT FALSE,
  published    BOOLEAN NOT NULL DEFAULT TRUE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS blog_posts_published_idx ON blog_posts (published_at DESC);
-- Optional cover photo (empty = generated cover art).
ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_image TEXT NOT NULL DEFAULT '';

-- Site data (was data/db.json). Each record is a validated JSON document.
CREATE TABLE IF NOT EXISTS offices (
  id         TEXT PRIMARY KEY,
  data       JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS case_studies (
  id         TEXT PRIMARY KEY,
  data       JSONB NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inquiries (
  id          TEXT PRIMARY KEY,
  data        JSONB NOT NULL,
  status      TEXT NOT NULL DEFAULT 'new',
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inquiries_received_idx ON inquiries (received_at DESC);

-- Images uploaded in the admin panel (served by /api/media/<name>).
CREATE TABLE IF NOT EXISTS media (
  name       TEXT PRIMARY KEY,
  mime_type  TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  data       BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Resized WebP copies of those images (made once per width, then served from here and the CDN).
CREATE TABLE IF NOT EXISTS media_variants (
  name       TEXT NOT NULL REFERENCES media (name) ON DELETE CASCADE,
  width      INTEGER NOT NULL,
  mime_type  TEXT NOT NULL,
  data       BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (name, width)
);

-- Editable page content and settings (services page, contact settings, preferences, SMTP…) as JSON documents.
CREATE TABLE IF NOT EXISTS site_content (
  key        TEXT PRIMARY KEY,
  data       JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS jobs (
  id               TEXT PRIMARY KEY,
  title            TEXT NOT NULL,
  team             TEXT NOT NULL,
  location         TEXT NOT NULL,
  employment_type  TEXT NOT NULL,
  experience       TEXT NOT NULL DEFAULT '',
  summary          TEXT NOT NULL,
  about            TEXT NOT NULL DEFAULT '',
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  requirements     TEXT[] NOT NULL DEFAULT '{}',
  nice_to_have     TEXT[] NOT NULL DEFAULT '{}',
  skills           TEXT[] NOT NULL DEFAULT '{}',
  published        BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order       INTEGER NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS job_applications (
  id               UUID PRIMARY KEY,
  job_id           TEXT REFERENCES jobs(id) ON DELETE SET NULL ON UPDATE CASCADE,
  job_title        TEXT,
  name             TEXT NOT NULL,
  email            TEXT NOT NULL,
  phone            TEXT NOT NULL DEFAULT '',
  city             TEXT NOT NULL DEFAULT '',
  country          TEXT NOT NULL DEFAULT '',
  experience_years NUMERIC(4,1) NOT NULL DEFAULT 0,
  current_title    TEXT NOT NULL DEFAULT '',
  skills           TEXT[] NOT NULL DEFAULT '{}',
  languages        TEXT[] NOT NULL DEFAULT '{}',
  work_mode        TEXT NOT NULL DEFAULT '',
  notice_period    TEXT NOT NULL DEFAULT '',
  linkedin         TEXT NOT NULL DEFAULT '',
  portfolio        TEXT NOT NULL DEFAULT '',
  note             TEXT NOT NULL DEFAULT '',
  status           TEXT NOT NULL DEFAULT 'new',
  ip               TEXT,
  user_agent       TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS job_applications_created_idx ON job_applications (created_at DESC);
CREATE INDEX IF NOT EXISTS job_applications_job_idx ON job_applications (job_id);

-- Older databases: renaming a job's page link must carry its applications along (it used to be blocked).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'job_applications_job_id_fkey' AND confupdtype <> 'c') THEN
    ALTER TABLE job_applications DROP CONSTRAINT job_applications_job_id_fkey;
    ALTER TABLE job_applications ADD CONSTRAINT job_applications_job_id_fkey
      FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Resumes are kept apart so listing applications never loads file bytes.
CREATE TABLE IF NOT EXISTS application_resumes (
  application_id UUID PRIMARY KEY REFERENCES job_applications(id) ON DELETE CASCADE,
  file_name      TEXT NOT NULL,
  mime_type      TEXT NOT NULL,
  size_bytes     INTEGER NOT NULL,
  data           BYTEA NOT NULL
);

-- Request counters for the login, contact and application forms (shared by every server instance).
CREATE TABLE IF NOT EXISTS rate_limits (
  key      TEXT PRIMARY KEY,
  count    INTEGER NOT NULL,
  reset_at TIMESTAMPTZ NOT NULL
);

-- LinkedIn posts and carousels (Admin → Social posts). Each row is a validated JSON document.
CREATE TABLE IF NOT EXISTS social_posts (
  id         TEXT PRIMARY KEY,
  data       JSONB NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- People who can sign in to the admin (Admin → Users). login = lower-case email or username.
-- session_version goes up when a password is reset or the user is switched off, which signs
-- out every browser that user was signed in on.
CREATE TABLE IF NOT EXISTS admin_users (
  id              TEXT PRIMARY KEY,
  login           TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL DEFAULT '',
  role            TEXT NOT NULL,
  password_hash   TEXT NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT true,
  session_version INTEGER NOT NULL DEFAULT 1,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at   TIMESTAMPTZ
);
-- Where "Forgot password" links go when the login itself isn't an email address.
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';

-- Roles (Admin → Users & roles → Roles). permissions = keys from lib/content/roles.ts.
CREATE TABLE IF NOT EXISTS admin_roles (
  key         TEXT PRIMARY KEY,
  label       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  permissions TEXT[] NOT NULL DEFAULT '{}',
  sort_order  INTEGER NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- One-time "Forgot password" links. Only a SHA-256 of the token is stored.
CREATE TABLE IF NOT EXISTS admin_password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_password_resets_user ON admin_password_resets (user_id);
`;

/**
 * Identifies the current schema + seed steps. When it matches what the database recorded, a new
 * server instance skips the whole setup below with ONE query. That matters on Vercel, where most
 * requests start a fresh instance: running ~25 setup queries every time took about 10 seconds
 * against the hosted database, so pages (and their background refreshes) timed out and admin
 * edits never reached the cached website pages.
 * Bump SETUP_STEPS when adding a seed or migration below; schema changes are picked up automatically.
 */
const SETUP_STEPS = "legacy,seeders,pages,blog,social,single,festival,festival2,popups,blogimport,roles";
const SETUP_VERSION = `${hash(SCHEMA)}:${hash(SETUP_STEPS)}`;

/** Small, stable string hash (FNV-1a) — only used to notice that the setup changed. */
function hash(text: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** The setup version the database recorded ("<schema hash>:<steps hash>"), or "" for a new database. */
async function recordedSetup(): Promise<string> {
  try {
    const { rows } = await whenSlotFree(() => pool().query<{ value: string }>("SELECT value FROM app_meta WHERE key = 'setup_version'"));
    return rows[0]?.value ?? "";
  } catch (error) {
    // 42P01: app_meta doesn't exist yet (brand-new database) — run the full setup.
    if ((error as { code?: string }).code === "42P01") return "";
    throw error;
  }
}

let ready: Promise<void> | null = null;

function recordSetup() {
  return pool().query("INSERT INTO app_meta (key, value) VALUES ('setup_version', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [SETUP_VERSION]);
}

function ensureSchema() {
  ready ??= (async () => {
    const recorded = await recordedSetup();
    if (recorded === SETUP_VERSION) return;
    await whenSlotFree(() => pool().query(SCHEMA));
    // Only the schema changed (e.g. a new table): the CREATE … IF NOT EXISTS above is all that's
    // needed. Re-running every seed step as well took long enough on the hosted database that
    // requests timed out and the setup never got recorded, so every request kept retrying it.
    if (recorded.split(":")[1] === hash(SETUP_STEPS)) {
      await recordSetup();
      return;
    }
    const { migrateLegacyStore } = await import("@/lib/server/store-migrate");
    await migrateLegacyStore(pool());
    const { seedDatabase } = await import("@/lib/server/seeds");
    await seedDatabase(pool());
    const { seedPageContent } = await import("@/lib/server/page-content");
    await seedPageContent(pool());
    const { replaceBlogWithImported, seedBlogIfEmpty } = await import("@/lib/server/blog");
    await seedBlogIfEmpty(pool());
    await replaceBlogWithImported(pool());
    const { enableFestivalPopups, renameSocialDomain, seedFestivalExamples, seedFestivalExamples2, seedSingleExamples, seedSocialIfEmpty } = await import("@/lib/server/social");
    await seedSocialIfEmpty(pool());
    await renameSocialDomain(pool());
    await seedSingleExamples(pool());
    await seedFestivalExamples(pool());
    await seedFestivalExamples2(pool());
    await enableFestivalPopups(pool());
    const { seedRolesIfEmpty } = await import("@/lib/server/roles");
    await seedRolesIfEmpty(pool());
    await recordSetup();
  })().catch((error) => {
    ready = null; // retry on the next request
    throw error;
  });
  return ready;
}

/**
 * For /api/health?db=1: whether the database can be reached and is set up. Returns only an
 * error code (e.g. ECONNREFUSED, 53300 = too many connections, 28P01 = wrong password), never
 * the message, so nothing about the connection leaks.
 */
export async function databaseStatus(): Promise<{ ok: true; ms: number } | { ok: false; code: string; ms: number }> {
  const t = Date.now();
  try {
    await query("SELECT 1");
    return { ok: true, ms: Date.now() - t };
  } catch (error) {
    const e = error as { code?: string; name?: string };
    console.error("[db] Health check failed:", error);
    const code = error instanceof DatabaseNotConfiguredError ? "NOT_CONFIGURED" : (e.code ?? e.name ?? "ERROR");
    return { ok: false, code: String(code).replace(/[^\w.-]/g, "").slice(0, 40), ms: Date.now() - t };
  }
}
