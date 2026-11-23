import { readMedia } from "@/lib/server/media";

export const runtime = "nodejs";

/** Serves images uploaded from the admin panel (stored in Postgres). Names are random UUIDs, so they're cacheable forever. */
export async function GET(_req: Request, { params }: { params: { file: string } }) {
  try {
    const media = await readMedia(params.file);
    if (!media) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(media.data), {
      headers: {
        "Content-Type": media.type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
