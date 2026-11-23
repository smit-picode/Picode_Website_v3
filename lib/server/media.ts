import "server-only";

import { randomUUID } from "node:crypto";
import path from "node:path";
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
}

/** Saves an uploaded image and returns its public path (/api/media/<file>). */
export async function saveUpload(file: File): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError("Images must be 8 MB or smaller.");
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniffImage(buf);
  if (!ext) throw new UploadError("Upload a PNG, JPG, WebP or AVIF image.");
  const name = `${randomUUID()}.${ext}`;
  await putMedia(name, buf);
  return `/api/media/${name}`;
}

export async function readMedia(publicPathOrName: string): Promise<{ data: Buffer; type: string } | null> {
  const name = mediaName(publicPathOrName);
  if (!name) return null;
  const { rows } = await query<{ data: Buffer; mime_type: string }>("SELECT data, mime_type FROM media WHERE name = $1", [name]);
  return rows[0] ? { data: rows[0].data, type: rows[0].mime_type } : null;
}

export async function deleteUpload(publicPath: string) {
  const name = publicPath ? mediaName(publicPath) : null;
  if (name) await query("DELETE FROM media WHERE name = $1", [name]);
}
