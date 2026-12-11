import { readMedia, readMediaVariant } from "@/lib/server/media";

export const runtime = "nodejs";
// Making a resized copy of a large screenshot can take a few seconds the first time.
export const maxDuration = 30;

/**
 * Serves images uploaded from the admin panel (stored in Postgres). `?w=` returns a resized
 * WebP copy (see lib/content/media-url). Names are random UUIDs, so responses are cached
 * forever, by browsers and by the CDN (s-maxage).
 */
export async function GET(req: Request, { params }: { params: { file: string } }) {
  try {
    const w = Number(new URL(req.url).searchParams.get("w"));
    const media = w ? await readMediaVariant(params.file, w) : await readMedia(params.file);
    if (!media) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
    return new Response(new Uint8Array(media.data), {
      headers: {
        "Content-Type": media.type,
        "Content-Length": String(media.data.length),
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  } catch (error) {
    console.error("[media] Serving failed:", error);
    // A passing database hiccup shouldn't be cached as a missing image.
    return new Response("Temporarily unavailable", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "2" } });
  }
}
