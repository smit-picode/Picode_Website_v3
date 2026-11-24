import { NextResponse } from "next/server";
import { z } from "zod";
import { todayInIndia } from "@/lib/content/festivals";
import { getActivePopup } from "@/lib/server/social";

/**
 * Festival greeting for the website popup (Admin → Social posts → Design → Website popup).
 * Decided per request from today's date in India, so it works on pre-rendered pages too.
 * `?preview=<post id>` shows that post regardless of the date (its popup must be switched on).
 */
export const dynamic = "force-dynamic";

const previewSchema = z.string().regex(/^[a-z0-9-]{1,64}$/).optional();

export async function GET(request: Request) {
  const url = new URL(request.url);
  const preview = previewSchema.safeParse(url.searchParams.get("preview") ?? undefined);
  const today = todayInIndia();
  try {
    const post = await getActivePopup(today, preview.success ? preview.data : undefined);
    const body = post
      ? { post: { id: post.id, title: post.title, accent: post.accent, darkFrom: post.darkFrom, style: post.style, ratio: post.ratio, slides: post.slides.slice(0, 1) }, today }
      : { post: null, today };
    return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[festival] popup lookup failed:", error);
    return NextResponse.json({ post: null, today }, { headers: { "Cache-Control": "no-store" } });
  }
}
