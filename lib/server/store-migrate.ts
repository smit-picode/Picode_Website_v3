import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import type { Pool } from "pg";
import { defaultCaseStudies, defaultOffices, defaultSettings } from "@/lib/content/defaults";
import { MEDIA_PATH_RE, withCaseStudyDefaults, type CaseStudy, type Inquiry, type Office } from "@/lib/content/types";

/**
 * One-off move of the old JSON-file store (DATA_DIR/db.json + DATA_DIR/uploads) into
 * PostgreSQL. Runs once per database (flag: app_meta.store_migrated), inside a transaction
 * guarded by an advisory lock, so two servers starting together can't both run it.
 * With no JSON file (fresh install) it seeds the built-in defaults instead.
 * The JSON file is left in place untouched, as a backup.
 */
const DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const LOCK_ID = 727_001;

type Legacy = Partial<{
  offices: Office[];
  settings: unknown;
  preferences: unknown;
  smtp: unknown;
  inquiries: Inquiry[];
  caseStudies: CaseStudy[];
}>;

async function readLegacy(): Promise<Legacy | null> {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, "db.json"), "utf8")) as Legacy;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", avif: "image/avif" };

export async function migrateLegacyStore(pool: Pool) {
  const done = await pool.query("SELECT 1 FROM app_meta WHERE key = 'store_migrated'");
  if (done.rowCount) return;

  const legacy = await readLegacy();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [LOCK_ID]);
    const again = await client.query("SELECT 1 FROM app_meta WHERE key = 'store_migrated'");
    if (again.rowCount) {
      await client.query("COMMIT");
      return;
    }

    const doc = (key: string, data: unknown) =>
      data === undefined
        ? Promise.resolve()
        : client.query(
            `INSERT INTO site_content (key, data, updated_at) VALUES ($1, $2::jsonb, now()) ON CONFLICT (key) DO NOTHING`,
            [key, JSON.stringify(data)],
          );
    await doc("contact_settings", legacy?.settings ?? defaultSettings);
    await doc("preferences", legacy?.preferences);
    await doc("smtp", legacy?.smtp);

    for (const o of legacy?.offices ?? defaultOffices) {
      await client.query("INSERT INTO offices (id, data) VALUES ($1, $2::jsonb) ON CONFLICT (id) DO NOTHING", [o.id, JSON.stringify(o)]);
    }

    const studies = (legacy?.caseStudies ?? defaultCaseStudies).map(withCaseStudyDefaults);
    [...studies].sort((a, b) => a.order - b.order).forEach((s, k) => (s.order = k));
    for (const s of studies) {
      await client.query("INSERT INTO case_studies (id, data, sort_order) VALUES ($1, $2::jsonb, $3) ON CONFLICT (id) DO NOTHING", [
        s.id,
        JSON.stringify(s),
        s.order,
      ]);
    }

    for (const q of legacy?.inquiries ?? []) {
      await client.query("INSERT INTO inquiries (id, data, status, received_at) VALUES ($1, $2::jsonb, $3, $4) ON CONFLICT (id) DO NOTHING", [
        q.id,
        JSON.stringify(q),
        q.status,
        q.receivedAt,
      ]);
    }

    // Uploaded images
    let images = 0;
    try {
      const dir = path.join(DATA_DIR, "uploads");
      for (const name of await fs.readdir(dir)) {
        if (!MEDIA_PATH_RE.test(`/api/media/${name}`)) continue;
        const buf = await fs.readFile(path.join(dir, name));
        const type = MIME[name.split(".").pop()!.toLowerCase()];
        if (!type) continue;
        await client.query("INSERT INTO media (name, mime_type, size_bytes, data) VALUES ($1, $2, $3, $4) ON CONFLICT (name) DO NOTHING", [
          name,
          type,
          buf.length,
          buf,
        ]);
        images++;
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }

    await client.query("INSERT INTO app_meta (key, value) VALUES ('store_migrated', $1)", [
      legacy ? `from db.json at ${new Date().toISOString()}` : `seeded defaults at ${new Date().toISOString()}`,
    ]);
    await client.query("COMMIT");
    console.info(
      legacy
        ? `[store] Imported data/db.json into Postgres: ${legacy.offices?.length ?? 0} offices, ${studies.length} case studies, ${legacy.inquiries?.length ?? 0} inquiries, ${images} images.`
        : "[store] Seeded Postgres with the default offices, settings and case studies.",
    );
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
