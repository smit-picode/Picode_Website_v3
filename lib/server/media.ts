import "server-only";

import { randomUUID } from "node:crypto";
import path from "node:path";
import { MEDIA_WIDTHS, widthsFor } from "@/lib/content/media-url";
import { MEDIA_PATH_RE } from "@/lib/content/types";
import { query } from "@/lib/server/db";

/**
 * Uploaded images (case-study screenshots & logos) are stored in PostgreSQL (media table)
 * and served by /api/media/[file], so they survive deploys and work on every server.
 */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export const MEDIA_TYPES = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
} as const;

type Ext = keyof typeof MEDIA_TYPES;

/** Identify the format from the file's magic bytes — never trust the name or MIME type. */
export function sniffImage(buf: Buffer): Ext | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString("ascii", 1, 4) === "PNG") return "png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (buf.toString("ascii", 4, 8) === "ftyp" && /^avi[fs]$/.test(buf.toString("ascii", 8, 12))) return "avif";
  return null;
}

export class UploadError extends Error {}

/** The stored file name for a /api/media path (or bare name), or null if it isn't one of ours. */
export function mediaName(publicPathOrName: string) {
  const name = path.posix.basename(publicPathOrName);
  return MEDIA_PATH_RE.test(`/api/media/${name}`) ? name : null;
}

/** Stores image bytes under a given name (used by uploads, imports and the one-off migration). */
export async function putMedia(name: string, buf: Buffer) {
  const ext = sniffImage(buf);
  if (!ext || !mediaName(name)) throw new UploadError("Upload a PNG, JPG, WebP or AVIF image.");
  await query(
    `INSERT INTO media (name, mime_type, size_bytes, data) VALUES ($1, $2, $3, $4)
     ON CONFLICT (name) DO UPDATE SET mime_type = EXCLUDED.mime_type, size_bytes = EXCLUDED.size_bytes, data = EXCLUDED.data`,
    [name, MEDIA_TYPES[ext], buf.length, buf],
  );
  // Replaced bytes: the old resized copies are stale.
  await query("DELETE FROM media_variants WHERE name = $1", [name]);
}

/** Saves an uploaded image and returns its public path (/api/media/<file>). */
export async function saveUpload(file: File): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Images must be 8 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniffImage(buf);
  if (!ext) throw new UploadError("Upload a PNG, JPG, WebP or AVIF image.");
  const name = `${randomUUID()}.${ext}`;
  await putMedia(name, buf);
  // Start making the resized copies now (not awaited: saving shouldn't wait for them).
  void warmVariants(name);
  return `/api/media/${name}`;
}

export async function readMedia(publicPathOrName: string): Promise<{ data: Buffer; type: string } | null> {
  const name = mediaName(publicPathOrName);
  if (!name) return null;
  const { rows } = await query<{ data: Buffer; mime_type: string }>("SELECT data, mime_type FROM media WHERE name = $1", [name]);
  return rows[0] ? { data: rows[0].data, type: rows[0].mime_type } : null;
}

export async function deleteUpload(publicPath: string) {
  // Only our own uploads; image URLs on other sites are just links.
  const name = publicPath && MEDIA_PATH_RE.test(publicPath) ? mediaName(publicPath) : null;
  if (name) await query("DELETE FROM media WHERE name = $1", [name]);
}

/* ------------------------------------------------------------------ */
/* Resized copies                                                       */
/* ------------------------------------------------------------------ */

const WIDTHS = new Set<number>(MEDIA_WIDTHS);
/** WebP can't be taller than this; taller images are resized to JPEG instead. */
const WEBP_MAX = 16383;
/** Widths the site asks for (case-study screens, phones, own images, logos, blog images). */
const COMMON_WIDTHS = [...new Set([720, 240, 760, 160].flatMap(widthsFor))];

/** Resizes an image to `width` (never larger than the original) as WebP, or JPEG when it's very tall. */
async function resize(data: Buffer, width: number): Promise<{ data: Buffer; type: string }> {
  const sharp = (await import("sharp")).default;
  const meta = await sharp(data).metadata();
  const w = Math.min(width, meta.width ?? width);
  const h = meta.width && meta.height ? Math.round((meta.height * w) / meta.width) : 0;
  const img = sharp(data, { limitInputPixels: false }).rotate().resize({ width: w, withoutEnlargement: true });
  if (h > WEBP_MAX) {
    return { data: await img.flatten({ background: "#ffffff" }).jpeg({ quality: 78, mozjpeg: true }).toBuffer(), type: "image/jpeg" };
  }
  return { data: await img.webp({ quality: 78, effort: 4 }).toBuffer(), type: "image/webp" };
}

/** In-flight resizes, so many visitors asking at once only make each copy once (per server). */
const making = new Map<string, Promise<{ data: Buffer; type: string } | null>>();

/**
 * A resized copy of an uploaded image at one of MEDIA_WIDTHS, made on first request and stored.
 * Null when the image doesn't exist; falls back to the original if resizing fails.
 */
export async function readMediaVariant(publicPathOrName: string, width: number): Promise<{ data: Buffer; type: string } | null> {
  const name = mediaName(publicPathOrName);
  if (!name || !WIDTHS.has(width)) return name ? readMedia(name) : null;

  const { rows } = await query<{ data: Buffer; mime_type: string }>("SELECT data, mime_type FROM media_variants WHERE name = $1 AND width = $2", [name, width]);
  if (rows[0]) return { data: rows[0].data, type: rows[0].mime_type };

  const key = `${name}@${width}`;
  let job = making.get(key);
  if (!job) {
    job = (async () => {
      const original = await readMedia(name);
      if (!original) return null;
      try {
        const out = await resize(original.data, width);
        // Only keep the copy when it's actually smaller than the original.
        if (out.data.length >= original.data.length) return original;
        await query(
          "INSERT INTO media_variants (name, width, mime_type, data) VALUES ($1, $2, $3, $4) ON CONFLICT (name, width) DO NOTHING",
          [name, width, out.type, out.data],
        );
        return out;
      } catch (error) {
        console.error(`[media] Couldn't resize ${name} to ${width}px:`, error);
        return original;
      }
    })().finally(() => making.delete(key));
    making.set(key, job);
  }
  return job;
}

/** Makes the copies the site asks for most, so the first visitor doesn't wait. Never throws. */
export async function warmVariants(name: string) {
  for (const w of COMMON_WIDTHS) await readMediaVariant(name, w).catch(() => undefined);
}

/** Makes missing copies for every stored image (Admin → Refresh website). */
export async function warmAllVariants() {
  const { rows } = await query<{ name: string }>("SELECT name FROM media");
  for (const r of rows) await warmVariants(r.name);
}
