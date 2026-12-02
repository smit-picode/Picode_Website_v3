import "server-only";

import { defaultCaseStudies, defaultOffices, defaultSettings } from "@/lib/content/defaults";
import { DEFAULT_PREFERENCES, type Preferences } from "@/lib/format";
import type { StoredSmtp } from "@/lib/content/mail";
import { OPTIONAL_SETTINGS, type CaseStudy, type Inquiry, type InquiryStatus, type Office, type SiteSettings, withCaseStudyDefaults } from "@/lib/content/types";
import { query, skipCacheAfterDbError, transaction } from "@/lib/server/db";

/**
 * Site data in PostgreSQL: offices, contact settings, preferences, SMTP settings,
 * inquiries and case studies. Records are stored as JSONB documents (validated by the
 * zod schemas in lib/content/types before they're written), with the columns we sort or
 * filter on kept alongside. Data from the old JSON file (data/db.json) is imported once,
 * automatically — see lib/server/store-migrate.ts.
 *
 * Public reads fall back to the built-in defaults if the database is unreachable, so the
 * website still renders; admin writes surface the error.
 */

async function fallback<T>(label: string, read: () => Promise<T>, otherwise: () => T): Promise<T> {
  try {
    return await read();
  } catch (error) {
    console.error(`[store] Could not load ${label}; using defaults.`, error);
    skipCacheAfterDbError(error);
    return otherwise();
  }
}

/* ------------------------- Key/value documents ------------------------- */

async function getDoc<T>(key: string): Promise<T | undefined> {
  const { rows } = await query<{ data: T }>("SELECT data FROM site_content WHERE key = $1", [key]);
  return rows[0]?.data;
}

async function setDoc(key: string, data: unknown) {
  await query(
    `INSERT INTO site_content (key, data, updated_at) VALUES ($1, $2::jsonb, now())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [key, JSON.stringify(data)],
  );
}

/* ----------------------------- Offices ----------------------------- */

const sortOffices = (offices: Office[]) =>
  // HQ first, then alphabetical.
  [...offices].sort((a, b) => Number(b.isHeadquarters) - Number(a.isHeadquarters) || a.city.localeCompare(b.city));

export async function getOffices(): Promise<Office[]> {
  return fallback(
    "offices",
    async () => sortOffices((await query<{ data: Office }>("SELECT data FROM offices")).rows.map((r) => r.data)),
    () => sortOffices(structuredClone(defaultOffices)),
  );
}

export async function upsertOffice(office: Office) {
  await transaction(async (c) => {
    if (office.isHeadquarters) {
      await c.query(
        `UPDATE offices SET data = jsonb_set(data, '{isHeadquarters}', 'false'), updated_at = now()
          WHERE id <> $1 AND (data->>'isHeadquarters')::boolean`,
        [office.id],
      );
    }
    await c.query(
      `INSERT INTO offices (id, data, updated_at) VALUES ($1, $2::jsonb, now())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
      [office.id, JSON.stringify(office)],
    );
  });
  return office;
}

export async function deleteOffice(id: string) {
  await query("DELETE FROM offices WHERE id = $1", [id]);
}

/* ----------------------------- Settings ---------------------------- */

export async function getSettings(): Promise<SiteSettings> {
  return fallback(
    "contact settings",
    async () => {
      const s = await getDoc<Partial<SiteSettings>>("contact_settings");
      return { ...defaultSettings, ...s, show: { ...defaultSettings.show, ...s?.show } };
    },
    () => structuredClone(defaultSettings),
  );
}

/**
 * Settings as the public website should see them: fields switched off in the admin
 * panel come back empty, so every page simply hides them.
 */
export async function getPublicSettings(): Promise<SiteSettings> {
  const s = await getSettings();
  const out = { ...s };
  for (const key of OPTIONAL_SETTINGS) if (!s.show[key]) out[key] = "";
  return out;
}

/**
 * WhatsApp number for buttons: only the one an admin has set (Contact settings), never a guess.
 * `null` = WhatsApp is switched off (no button); `""` = switched on but no number added yet
 * (the button shows, and tells the visitor WhatsApp isn't available).
 */
export async function getWhatsAppNumber(): Promise<string | null> {
  const s = await getSettings();
  if (!s.show.whatsapp) return null;
  return (s.whatsapp ?? "").trim();
}

export async function saveSettings(settings: SiteSettings) {
  await setDoc("contact_settings", settings);
  return settings;
}

/* --------------------------- Preferences --------------------------- */

export async function getPreferences(): Promise<Preferences> {
  return fallback(
    "preferences",
    async () => ({ ...DEFAULT_PREFERENCES, ...(await getDoc<Partial<Preferences>>("preferences")) }),
    () => ({ ...DEFAULT_PREFERENCES }),
  );
}

export async function savePreferences(preferences: Preferences) {
  await setDoc("preferences", preferences);
}

/* ------------------------------ Email ------------------------------ */

export async function getSmtp(): Promise<StoredSmtp | undefined> {
  return getDoc<StoredSmtp>("smtp");
}

export async function saveSmtp(smtp: StoredSmtp) {
  await setDoc("smtp", smtp);
}

/* ---------------------------- Inquiries ---------------------------- */

const MAX_INQUIRIES = 5_000;

export async function listInquiries(): Promise<Inquiry[]> {
  const { rows } = await query<{ data: Inquiry; status: InquiryStatus }>("SELECT data, status FROM inquiries ORDER BY received_at DESC");
  return rows.map((r) => ({ ...r.data, status: r.status }));
}

async function writeInquiries(items: Inquiry[], onConflict: "update" | "skip") {
  if (!items.length) return;
  await transaction(async (c) => {
    for (const q of items) {
      await c.query(
        `INSERT INTO inquiries (id, data, status, received_at) VALUES ($1, $2::jsonb, $3, $4)
         ON CONFLICT (id) DO ${onConflict === "update" ? "UPDATE SET data = EXCLUDED.data, status = EXCLUDED.status, received_at = EXCLUDED.received_at" : "NOTHING"}`,
        [q.id, JSON.stringify(q), q.status, q.receivedAt],
      );
    }
    // Keep the table bounded (oldest go first).
    await c.query("DELETE FROM inquiries WHERE id IN (SELECT id FROM inquiries ORDER BY received_at DESC OFFSET $1)", [MAX_INQUIRIES]);
  });
}

export async function addInquiry(inquiry: Inquiry) {
  await writeInquiries([inquiry], "skip");
  return inquiry;
}

export async function setInquiryStatus(id: string, status: InquiryStatus) {
  await query("UPDATE inquiries SET status = $2, data = jsonb_set(data, '{status}', to_jsonb($2::text)) WHERE id = $1", [id, status]);
}

export async function deleteInquiry(id: string) {
  await query("DELETE FROM inquiries WHERE id = $1", [id]);
}

/* --------------------------- Case studies --------------------------- */

const byOrder = (a: CaseStudy, b: CaseStudy) => a.order - b.order || a.name.localeCompare(b.name);
type StudyRow = { data: CaseStudy; sort_order: number };
const fromRow = (r: StudyRow) => withCaseStudyDefaults({ ...r.data, order: r.sort_order });

async function readCaseStudies(): Promise<CaseStudy[]> {
  const { rows } = await query<StudyRow>("SELECT data, sort_order FROM case_studies");
  return rows.map(fromRow).sort(byOrder);
}

export async function getCaseStudies({ publishedOnly = false } = {}): Promise<CaseStudy[]> {
  const all = publishedOnly
    ? await fallback("case studies", readCaseStudies, () => structuredClone(defaultCaseStudies).map(withCaseStudyDefaults))
    : await readCaseStudies();
  return all.filter((c) => !publishedOnly || c.published);
}

export async function getCaseStudy(id: string): Promise<CaseStudy | undefined> {
  const { rows } = await query<StudyRow>("SELECT data, sort_order FROM case_studies WHERE id = $1", [id]);
  return rows[0] ? fromRow(rows[0]) : undefined;
}

/** Returns the previous version, so replaced uploads can be cleaned up. */
export async function upsertCaseStudy(study: CaseStudy) {
  return transaction(async (c) => {
    const prev = await c.query<StudyRow>("SELECT data, sort_order FROM case_studies WHERE id = $1 FOR UPDATE", [study.id]);
    const previous = prev.rows[0] ? fromRow(prev.rows[0]) : undefined;
    let order = previous?.order;
    if (order === undefined) {
      const { rows } = await c.query<{ n: number }>("SELECT COALESCE(MAX(sort_order), -1) + 1 AS n FROM case_studies");
      order = Number(rows[0]?.n ?? 0);
    }
    const next = { ...study, order };
    await c.query(
      `INSERT INTO case_studies (id, data, sort_order, updated_at) VALUES ($1, $2::jsonb, $3, now())
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, sort_order = EXCLUDED.sort_order, updated_at = now()`,
      [next.id, JSON.stringify(next), order],
    );
    return previous;
  });
}

export async function deleteCaseStudy(id: string) {
  const { rows } = await query<{ data: CaseStudy }>("DELETE FROM case_studies WHERE id = $1 RETURNING data", [id]);
  return rows[0]?.data;
}

async function writeOrder(list: CaseStudy[]) {
  await transaction(async (c) => {
    for (const [k, s] of list.entries()) {
      await c.query("UPDATE case_studies SET sort_order = $2, data = jsonb_set(data, '{order}', to_jsonb($2::int)) WHERE id = $1", [s.id, k]);
    }
  });
}

/** Swap a study with its neighbour in the display order. */
export async function moveCaseStudy(id: string, direction: -1 | 1) {
  const list = await readCaseStudies();
  const i = list.findIndex((c) => c.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j]!, list[i]!];
  await writeOrder(list);
}

/** Every uploaded file still referenced by content (used to clean up orphans). */
export async function referencedMedia(): Promise<Set<string>> {
  const studies = await readCaseStudies();
  return new Set(studies.flatMap((c) => [c.logo, c.desktopImage, c.mobileImage, c.showcaseImage, ...(c.screens ?? []).map((s) => s.src)]).filter(Boolean));
}

/* ------------------------ Export / import -------------------------- */

export type StoreSnapshot = {
  settings: SiteSettings;
  preferences: Preferences;
  offices: Office[];
  caseStudies: CaseStudy[];
  inquiries: Inquiry[];
};

export async function readStoreSnapshot(): Promise<StoreSnapshot> {
  const [settings, preferences, offices, caseStudies, inquiries] = await Promise.all([
    getSettings(),
    getPreferences(),
    getOffices(),
    readCaseStudies(),
    listInquiries(),
  ]);
  return { settings, preferences, offices, caseStudies, inquiries };
}

/**
 * Applies imported data. "merge" adds new records and updates ones with the same id;
 * "replace" swaps each provided collection wholesale.
 */
export async function importStoreData(data: Partial<StoreSnapshot>, mode: "merge" | "replace") {
  if (data.settings) await saveSettings(data.settings);
  if (data.preferences) await savePreferences(data.preferences);

  if (data.offices) {
    // At most one headquarters (the last one in the file wins).
    const incoming = structuredClone(data.offices);
    let seenHq = false;
    for (const o of [...incoming].reverse()) {
      if (o.isHeadquarters && seenHq) o.isHeadquarters = false;
      else if (o.isHeadquarters) seenHq = true;
    }
    await transaction(async (c) => {
      if (mode === "replace") await c.query("DELETE FROM offices");
      else if (seenHq) await c.query("UPDATE offices SET data = jsonb_set(data, '{isHeadquarters}', 'false')");
      for (const o of incoming) {
        await c.query(
          `INSERT INTO offices (id, data, updated_at) VALUES ($1, $2::jsonb, now())
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
          [o.id, JSON.stringify(o)],
        );
      }
    });
  }

  if (data.caseStudies) {
    const merged = mode === "replace" ? [] : await readCaseStudies();
    for (const s of data.caseStudies) {
      const i = merged.findIndex((c) => c.id === s.id);
      if (i >= 0) merged[i] = s;
      else merged.push(s);
    }
    merged.sort(byOrder).forEach((c, k) => (c.order = k));
    await transaction(async (c) => {
      if (mode === "replace") await c.query("DELETE FROM case_studies");
      for (const s of merged) {
        await c.query(
          `INSERT INTO case_studies (id, data, sort_order, updated_at) VALUES ($1, $2::jsonb, $3, now())
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, sort_order = EXCLUDED.sort_order, updated_at = now()`,
          [s.id, JSON.stringify(s), s.order],
        );
      }
    });
  }

  if (data.inquiries) {
    if (mode === "replace") await query("DELETE FROM inquiries");
    await writeInquiries(data.inquiries, "update");
  }
}
