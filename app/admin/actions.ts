"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  legacyFromScreens,
  MAX_SCREENS,
  previewKinds,
  SCREEN_AS,
  type PreviewKind,
  type Screen,
} from "@/lib/content/types";
import { caseStudySchema, isLinkedImage, officeSchema, officeTitle, OPTIONAL_SETTINGS, siteSettingsSchema, type CaseStudy, type InquiryStatus } from "@/lib/content/types";
import { checkCredentials, endAdminSession, requireAdmin, startAdminSession } from "@/lib/server/auth";
import { permissionForPage } from "@/lib/content/roles";
import { deleteUpload, saveUpload, UploadError, warmAllVariants } from "@/lib/server/media";
import { clearReadCache } from "@/lib/server/db";
import { SEO_PAGES } from "@/lib/content/seo";
import { APPLICATION_STATUSES, jobFormSchema } from "@/lib/content/careers";
import { servicesContentSchema } from "@/lib/content/services-content";
import { LEGAL_KEYS, LEGAL_LABEL, LEGAL_PATH, legalDocSchema } from "@/lib/content/legal-schema";
import { resetLegalDocument, saveLegalDocument } from "@/lib/server/legal-content";
import { DATE_FORMATS, TIME_FORMATS } from "@/lib/format";
import { smtpFormSchema } from "@/lib/content/mail";
import { blogFormSchema } from "@/lib/content/blog";
import { deletePost, savePost, setPostPublished, slugTaken } from "@/lib/server/blog";
import { sendTestEmail } from "@/lib/server/inquiry-email";
import { seal } from "@/lib/server/secret-box";
import { resetServicesContent, saveServicesContent } from "@/lib/server/site-content";
import { PAGE_KEYS, PAGE_LABELS, PAGE_SCHEMAS } from "@/lib/content/page-content";
import { getPageContent, resetPageContent, savePageContent } from "@/lib/server/page-content";
import {
  deleteApplication,
  deleteJob,
  jobIdTaken,
  moveJob,
  saveJob,
  setApplicationStatus,
  setJobPublished,
} from "@/lib/server/careers";
import { getClientIp, rateLimit, rateLimitShared } from "@/lib/server/rate-limit";
import {
  deleteCaseStudy,
  deleteInquiry,
  deleteOffice,
  getCaseStudy,
  moveCaseStudy,
  referencedMedia,
  upsertCaseStudy,
  saveSettings,
  savePreferences,
  getSmtp,
  saveSmtp,
  setInquiryStatus,
  upsertOffice,
} from "@/lib/server/store";
import { MODULES, type ModuleKey } from "@/lib/content/modules";
import { setModule } from "@/lib/server/modules";

export type FormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  message?: string;
};

function fieldErrorsFrom(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Shown when a save fails for a reason the editor can't fix (e.g. the database is busy). */
const SAVE_FAILED = "Could not save right now. Please try again in a moment.";

/**
 * Runs a save and turns an unexpected failure into a message the form can show, instead of the
 * whole page falling over. Next.js's own redirects and not-found signals pass straight through.
 */
async function guarded<T extends { error?: string }>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (String((error as { digest?: unknown })?.digest ?? "").startsWith("NEXT_")) throw error;
    console.error("[admin] Save failed:", error);
    return { error: SAVE_FAILED } as T;
  }
}

/** Public site content changed → re-render home, footer, etc. */
/**
 * Public pages are cached (ISR). Any content change refreshes the whole public site, because
 * shared parts (header, footer, home teasers, sitemap, assistant) show data from many sections.
 */
function refreshPublicSite() {
  revalidatePath("/", "layout");
}

/**
 * Admin → Settings → Refresh website: drop every cached copy of the public pages and the
 * server's short data cache, so the next visit to each page is rendered from the database.
 * Also makes any missing resized copies of uploaded images. Returns the main pages so the browser can visit them once and have them rebuilt straight away.
 */
export async function refreshWebsiteAction(): Promise<{ ok: true; paths: string[] } | { ok: false; error: string }> {
  await requireAdmin("settings");
  try {
    clearReadCache();
    refreshPublicSite();
    // Make any missing resized images (capped: the rest are made on their first visit).
    await Promise.race([warmAllVariants().catch(() => undefined), new Promise((r) => setTimeout(r, 8000))]);
    return { ok: true, paths: SEO_PAGES.map((p) => p.path) };
  } catch (error) {
    console.error("[admin] Refresh website failed:", error);
    return { ok: false, error: "Couldn't refresh the website. Try again in a moment." };
  }
}

/** Admin → Settings → Website modules: switch a whole module on or off on the website. */
export async function setModuleAction(key: string, on: boolean) {
  await requireAdmin("settings");
  const k = z.enum(MODULES.map((m) => m.key) as [ModuleKey, ...ModuleKey[]]).parse(key);
  await setModule(k, z.boolean().parse(on));
  refreshPublicSite();
  revalidatePath("/admin", "layout");
}

/* ------------------------------- Auth ------------------------------- */

const loginSchema = z.object({
  email: z.string().trim().min(1, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
  next: z.string().optional(),
});

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const ip = getClientIp(headers());
  const limit = await rateLimitShared(`admin-login:${ip}`, { limit: 5, windowMs: 15 * 60_000 });
  if (!limit.success) {
    return { error: "Too many attempts. Please wait 15 minutes and try again." };
  }

  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };

  const { email, password, next } = parsed.data;
  const user = await checkCredentials(email, password);
  if (!user) return { error: "Invalid username or password." };

  await startAdminSession(user);
  // Only allow redirects back into the admin area (no open redirects).
  redirect(next && /^\/admin(\/|$)/.test(next) && !next.startsWith("/admin/login") ? next : "/admin");
}

export async function logoutAction() {
  endAdminSession();
  redirect("/admin/login");
}

/* ----------------------------- Inquiries ---------------------------- */

const statusSchema = z.enum(["new", "read", "archived"]);

export async function setInquiryStatusAction(id: string, status: InquiryStatus) {
  await requireAdmin("inquiries");
  await setInquiryStatus(z.string().uuid().parse(id), statusSchema.parse(status));
  revalidatePath("/admin");
}

export async function deleteInquiryAction(id: string) {
  await requireAdmin("inquiries");
  await deleteInquiry(z.string().uuid().parse(id));
  revalidatePath("/admin");
}

/* ------------------------------ Offices ----------------------------- */

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 40);
}

export async function saveOfficeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("pages");
  return guarded(() => saveOfficeSave(formData));
}

async function saveOfficeSave(formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = officeSchema.safeParse({
    ...raw,
    id: raw.id || `${slugify(raw.city || raw.country || "office")}-${crypto.randomUUID().slice(0, 6)}`,
    isHeadquarters: raw.isHeadquarters === "on",
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };

  await upsertOffice(parsed.data);
  refreshPublicSite();
  revalidatePath("/admin");
  return { ok: true, message: `${officeTitle(parsed.data)} office saved.` };
}

export async function deleteOfficeAction(id: string) {
  await requireAdmin("pages");
  await deleteOffice(z.string().min(1).parse(id));
  refreshPublicSite();
  revalidatePath("/admin");
}

/* ----------------------------- Settings ----------------------------- */

export async function saveSettingsAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("pages");
  return guarded(() => saveSettingsSave(formData));
}

async function saveSettingsSave(formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const show = Object.fromEntries(OPTIONAL_SETTINGS.map((k) => [k, raw[`show_${k}`] === "on"]));
  const parsed = siteSettingsSchema.safeParse({ ...raw, show });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };

  await saveSettings(parsed.data);
  refreshPublicSite();
  revalidatePath("/admin");
  return { ok: true, message: "Contact settings saved." };
}

/* --------------------------- Case studies --------------------------- */

const IMAGE_FIELDS = ["logo", "desktopImage", "mobileImage", "showcaseImage"] as const;

/** Every image a case study points at (logo, the single-image fields and its image list). */
const studyMedia = (c: CaseStudy) => [...IMAGE_FIELDS.map((f) => c[f]), ...(c.screens ?? []).map((s) => s.src)];

/** Removes uploads that no case study points at any more. */
async function cleanUpMedia(paths: string[]) {
  const inUse = await referencedMedia();
  await Promise.all(paths.filter((p) => p && !inUse.has(p)).map((p) => deleteUpload(p).catch(() => undefined)));
}

export async function saveCaseStudyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("pages");
  return guarded(() => saveCaseStudySave(formData));
}

async function saveCaseStudySave(formData: FormData): Promise<FormState> {
  const text = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : "";
  };

  const id = text("id");
  const existing = id ? await getCaseStudy(id) : undefined;
  if (id && !existing) return { error: "This case study no longer exists. Reload the page." };

  const services = [0, 1, 2]
    .map((i) => ({ title: text(`service${i}Title`).trim(), description: text(`service${i}Description`).trim() }))
    .filter((s) => s.title || s.description);

  // Logo: keep it, replace it with a new upload, or remove it.
  let logo = existing?.logo ?? "";
  // The image list: each entry is a new upload or one of this study's saved images, with how it's shown.
  const own = new Set(existing ? studyMedia(existing).filter(Boolean) : []);
  const screens: { src: string; as: string }[] = [];
  const uploaded: string[] = [];
  try {
    const logoFile = formData.get("logoFile");
    if (logoFile instanceof File && logoFile.size > 0) {
      logo = await saveUpload(logoFile);
      uploaded.push(logo);
    } else if (text("logoUrl").trim()) {
      logo = text("logoUrl").trim();
      if (!isLinkedImage(logo)) return { fieldErrors: { logo: "Use an https:// image address or a path like /case_studies/name.webp" } };
    } else if (text("logoRemove") === "1") {
      logo = "";
    }
    const count = Math.min(MAX_SCREENS, Number(text("screenCount")) || 0);
    for (let i = 0; i < count; i++) {
      const file = formData.get(`screen${i}File`);
      let src = "";
      if (file instanceof File && file.size > 0) {
        src = await saveUpload(file);
        uploaded.push(src);
      } else if (text(`screen${i}Url`).trim()) {
        // An image on another site, linked by its address.
        src = text(`screen${i}Url`).trim();
        if (!isLinkedImage(src)) {
          await Promise.all(uploaded.map((p) => deleteUpload(p)));
          return { error: `Image ${i + 1}: use an https:// image address or a path like /case_studies/name.webp` };
        }
      } else if (own.has(text(`screen${i}Saved`))) {
        src = text(`screen${i}Saved`);
      }
      if (src) screens.push({ src, as: text(`screen${i}As`) });
    }
  } catch (error) {
    await Promise.all(uploaded.map((p) => deleteUpload(p)));
    if (error instanceof UploadError) return { error: error.message };
    throw error;
  }
  const validScreens = screens.filter((x): x is Screen => (SCREEN_AS as readonly string[]).includes(x.as));
  const fallbackPreview = (previewKinds as readonly string[]).includes(text("preview")) ? (text("preview") as PreviewKind) : "both";

  const name = text("name");
  const list = (key: string) => [...new Set(text(key).split(",").map((v) => v.trim()).filter(Boolean))];
  const facts = [0, 1, 2]
    .map((i) => ({ value: text(`fact${i}Value`).trim(), label: text(`fact${i}Label`).trim() }))
    .filter((f) => f.value || f.label);
  const parsed = caseStudySchema.safeParse({
    id: id || `${slugify(name || "project")}-${crypto.randomUUID().slice(0, 6)}`,
    name,
    category: text("category"),
    headline: text("headline"),
    headlineAccent: text("headlineAccent"),
    summary: text("summary"),
    services,
    accent: text("accent"),
    url: text("url"),
    logo,
    screens: validScreens,
    // The single-image fields and "Devices shown" follow the image list.
    ...legacyFromScreens(validScreens, fallbackPreview),
    published: text("published") === "on",
    order: existing?.order ?? 0,
    location: text("location"),
    challenge: text("challenge"),
    outcome: text("outcome"),
    facts,
    stack: list("stack"),
    features: list("features"),
  });

  if (!parsed.success) {
    await Promise.all(uploaded.map((p) => deleteUpload(p)));
    const fieldErrors = fieldErrorsFrom(parsed.error);
    for (const issue of parsed.error.issues) {
      if (issue.path[0] === "services" && typeof issue.path[1] === "number") {
        fieldErrors[`service${issue.path[1]}`] ??= issue.message;
      }
      if (issue.path[0] === "facts" && typeof issue.path[1] === "number") {
        fieldErrors[`fact${issue.path[1]}`] ??= issue.message;
      }
      if (issue.path[0] === "stack" || issue.path[0] === "features") {
        fieldErrors[String(issue.path[0])] = issue.path.length > 1 ? "Keep each item under 30 characters" : issue.message;
      }
    }
    return { fieldErrors, error: "Please fix the highlighted fields." };
  }

  const previous = await upsertCaseStudy(parsed.data);
  if (previous) await cleanUpMedia(studyMedia(previous));

  refreshPublicSite();
  revalidatePath("/admin");
  return { ok: true, message: `${parsed.data.name} saved.` };
}

export async function deleteCaseStudyAction(id: string) {
  await requireAdmin("pages");
  const removed: CaseStudy | undefined = await deleteCaseStudy(z.string().min(1).parse(id));
  if (removed) await cleanUpMedia(studyMedia(removed));
  refreshPublicSite();
  revalidatePath("/admin");
}

export async function moveCaseStudyAction(id: string, direction: -1 | 1) {
  await requireAdmin("pages");
  await moveCaseStudy(z.string().min(1).parse(id), z.union([z.literal(-1), z.literal(1)]).parse(direction));
  refreshPublicSite();
  revalidatePath("/admin");
}

export async function setCaseStudyPublishedAction(id: string, published: boolean) {
  await requireAdmin("pages");
  const study = await getCaseStudy(z.string().min(1).parse(id));
  if (!study) return;
  await upsertCaseStudy({ ...study, published: z.boolean().parse(published) });
  refreshPublicSite();
  revalidatePath("/admin");
}

/* ------------------------------ Careers ----------------------------- */

function refreshCareers(jobIds: string[] = []) {
  refreshPublicSite();
  revalidatePath("/careers");
  for (const id of jobIds) revalidatePath(`/careers/${id}`);
  revalidatePath("/admin");
}

export async function saveJobAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("careers");
  return guarded(() => saveJobSave(formData));
}

async function saveJobSave(formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const originalId = raw.originalId || undefined;
  const parsed = jobFormSchema.safeParse({
    ...raw,
    id: raw.id || slugify(raw.title ?? ""),
    published: raw.published === "on",
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  if (await jobIdTaken(parsed.data.id, originalId)) {
    return { fieldErrors: { id: "Another job already uses this link. Pick a different one." } };
  }

  await saveJob(parsed.data, originalId);
  refreshCareers([parsed.data.id, ...(originalId && originalId !== parsed.data.id ? [originalId] : [])]);
  return { ok: true, message: `${parsed.data.title} saved.` };
}

export async function setJobPublishedAction(id: string, published: boolean) {
  await requireAdmin("careers");
  const jobId = z.string().min(1).parse(id);
  await setJobPublished(jobId, z.boolean().parse(published));
  refreshCareers([jobId]);
}

export async function deleteJobAction(id: string) {
  await requireAdmin("careers");
  const jobId = z.string().min(1).parse(id);
  await deleteJob(jobId);
  refreshCareers([jobId]);
}

export async function moveJobAction(id: string, direction: -1 | 1) {
  await requireAdmin("careers");
  await moveJob(z.string().min(1).parse(id), z.union([z.literal(-1), z.literal(1)]).parse(direction));
  refreshCareers();
}

export async function setApplicationStatusAction(id: string, status: string) {
  await requireAdmin("careers");
  await setApplicationStatus(z.string().uuid().parse(id), z.enum(APPLICATION_STATUSES).parse(status));
  revalidatePath("/admin");
}

export async function deleteApplicationAction(id: string) {
  await requireAdmin("careers");
  await deleteApplication(z.string().uuid().parse(id));
  revalidatePath("/admin");
}

/* ---------------------------- Preferences --------------------------- */

const preferencesFormSchema = z.object({
  dateFormat: z.enum(DATE_FORMATS),
  timeFormat: z.enum(TIME_FORMATS),
});

export async function savePreferencesAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("settings");
  return guarded(() => savePreferencesSave(formData));
}

async function savePreferencesSave(formData: FormData): Promise<FormState> {
  const parsed = preferencesFormSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  await savePreferences(parsed.data);
  refreshPublicSite();
  revalidatePath("/admin");
  return { ok: true, message: "Preferences saved." };
}

/* ------------------------------ Services ---------------------------- */

export type ServicesSaveState = { ok?: boolean; error?: string; message?: string; issues?: string[] };

export async function saveServicesContentAction(json: string): Promise<ServicesSaveState> {
  await requireAdmin("pages");
  return guarded(() => saveServicesContentSave(json));
}

async function saveServicesContentSave(json: string): Promise<ServicesSaveState> {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { error: "Couldn't read the content." };
  }
  const parsed = servicesContentSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: "Some fields need attention.",
      issues: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join(" › ")}: ${i.message}`),
    };
  }
  const ids = parsed.data.services.map((s) => s.id);
  if (new Set(ids).size !== ids.length) return { error: "Two services share the same id." };
  const indIds = parsed.data.industries.map((s) => s.id);
  if (new Set(indIds).size !== indIds.length) return { error: "Two industries share the same id." };

  await saveServicesContent(parsed.data);
  refreshPublicSite();
  revalidatePath("/services");
  revalidatePath("/admin");
  return { ok: true, message: "Services page saved." };
}

export async function resetServicesContentAction(): Promise<ServicesSaveState> {
  await requireAdmin("pages");
  await resetServicesContent();
  refreshPublicSite();
  revalidatePath("/services");
  revalidatePath("/admin");
  return { ok: true, message: "Restored the original services content." };
}

/* ---------------------- Legal pages (privacy / terms) ---------------------- */

export async function saveLegalContentAction(key: string, json: string): Promise<ServicesSaveState> {
  await requireAdmin("pages");
  return guarded(() => saveLegalContentSave(key, json));
}

async function saveLegalContentSave(key: string, json: string): Promise<ServicesSaveState> {
  const k = z.enum(LEGAL_KEYS).safeParse(key);
  if (!k.success) return { error: "Unknown page." };
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { error: "Couldn't read the content." };
  }
  const parsed = legalDocSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      error: "Some fields need attention.",
      issues: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join(" › ")}: ${i.message}`),
    };
  }
  const ids = parsed.data.sections.map((s) => s.id);
  if (new Set(ids).size !== ids.length) return { error: "Two sections share the same id." };

  await saveLegalDocument(k.data, parsed.data);
  refreshPublicSite();
  revalidatePath(LEGAL_PATH[k.data]);
  revalidatePath("/admin");
  return { ok: true, message: `${LEGAL_LABEL[k.data]} saved.` };
}

export async function resetLegalContentAction(key: string): Promise<ServicesSaveState> {
  await requireAdmin("pages");
  const k = z.enum(LEGAL_KEYS).safeParse(key);
  if (!k.success) return { error: "Unknown page." };
  await resetLegalDocument(k.data);
  refreshPublicSite();
  revalidatePath(LEGAL_PATH[k.data]);
  revalidatePath("/admin");
  return { ok: true, message: `Restored the original ${LEGAL_LABEL[k.data]}.` };
}

/* ------------------------------- Email ------------------------------ */

export async function saveSmtpAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("settings");
  return guarded(() => saveSmtpSave(formData));
}

async function saveSmtpSave(formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = smtpFormSchema.safeParse({ ...raw, enabled: raw.enabled === "on", password: raw.password ?? "" });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  const { password, ...rest } = parsed.data;
  const current = await getSmtp();
  // Blank password = keep the saved one; "clearPassword" removes it.
  const passwordSealed = raw.clearPassword === "on" ? "" : password ? seal(password) : (current?.passwordSealed ?? "");
  await saveSmtp({ ...rest, passwordSealed, updatedAt: new Date().toISOString() });
  revalidatePath("/admin");
  return { ok: true, message: rest.enabled ? "Email settings saved and in use." : "Saved. Email uses the .env settings while this is off." };
}

export async function sendTestEmailAction(to: string): Promise<{ ok: boolean; message: string }> {
  await requireAdmin("settings");
  const address = z.string().trim().email().safeParse(to);
  if (!address.success) return { ok: false, message: "Enter a valid email address to send the test to." };
  const ip = getClientIp(headers());
  if (!rateLimit(`smtp-test:${ip}`, { limit: 5, windowMs: 10 * 60_000 }).success) {
    return { ok: false, message: "Too many test emails. Try again in a few minutes." };
  }
  const r = await sendTestEmail(address.data);
  return r.ok
    ? { ok: true, message: `Test email sent to ${address.data} (using ${r.source === "admin" ? "these settings" : "the .env settings"}).` }
    : { ok: false, message: `Couldn't send: ${r.error}` };
}

/* -------------------------------- Blog ------------------------------ */

function refreshBlog(slugs: string[] = []) {
  refreshPublicSite();
  revalidatePath("/blog");
  for (const s of slugs) {
    revalidatePath(`/blog/${s}`);
    revalidatePath(`/admin/blog/${s}`);
  }
  revalidatePath("/admin");
}

export async function saveBlogPostAction(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin("blog");
  return guarded(() => saveBlogPostSave(formData));
}

async function saveBlogPostSave(formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const originalSlug = raw.originalSlug || undefined;
  const parsed = blogFormSchema.safeParse({
    ...raw,
    featured: raw.featured === "on",
    published: raw.published === "on",
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error) };
  if (await slugTaken(parsed.data.slug, originalSlug)) return { fieldErrors: { slug: "Another article already uses this link." } };
  await savePost(parsed.data, originalSlug);
  refreshBlog([parsed.data.slug, ...(originalSlug && originalSlug !== parsed.data.slug ? [originalSlug] : [])]);
  return { ok: true, message: `"${parsed.data.title}" saved.` };
}

export async function setBlogPostPublishedAction(slug: string, published: boolean) {
  await requireAdmin("blog");
  const s = z.string().min(1).max(90).parse(slug);
  await setPostPublished(s, z.boolean().parse(published));
  refreshBlog([s]);
}

export async function deleteBlogPostAction(slug: string) {
  await requireAdmin("blog");
  const s = z.string().min(1).max(90).parse(slug);
  await deletePost(s);
  refreshBlog([s]);
}

/* ------------------------------ Page content ------------------------------ */

/** Lists edited as "one per line" arrive with blank lines; drop empty strings from every string array. */
function dropBlankLines(v: unknown): unknown {
  if (Array.isArray(v)) {
    const allStrings = v.every((x) => typeof x === "string");
    return allStrings ? v.map((x: string) => x.trim()).filter(Boolean) : v.map(dropBlankLines);
  }
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dropBlankLines(x)]));
  return v;
}

export type PageSaveResult = { ok: true; message: string; doc?: Record<string, unknown> } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function savePageContentAction(key: string, doc: unknown): Promise<PageSaveResult> {
  await requireAdmin(permissionForPage(key));
  const k = z.enum(PAGE_KEYS).safeParse(key);
  if (!k.success) return { ok: false, error: "Unknown page." };
  const parsed = PAGE_SCHEMAS[k.data].safeParse(dropBlankLines(doc));
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: `Please fix ${Object.keys(fieldErrors).length === 1 ? "the highlighted field" : "the highlighted fields"}.`, fieldErrors };
  }
  try {
    await savePageContent(k.data, parsed.data as never);
  } catch (error) {
    console.error("[admin] Could not save page content:", error);
    return { ok: false, error: "Could not save. Check the database connection and try again." };
  }
  refreshPublicSite();
  revalidatePath("/admin");
  return { ok: true, message: `${PAGE_LABELS[k.data].title} saved. The live site is updated.` };
}

export async function resetPageContentAction(key: string): Promise<PageSaveResult> {
  await requireAdmin(permissionForPage(key));
  const k = z.enum(PAGE_KEYS).safeParse(key);
  if (!k.success) return { ok: false, error: "Unknown page." };
  await resetPageContent(k.data);
  refreshPublicSite();
  revalidatePath("/admin");
  return { ok: true, message: "Original text restored.", doc: (await getPageContent(k.data)) as Record<string, unknown> };
}
