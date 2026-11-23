import { getPageContent } from "@/lib/server/page-content";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The site assistant's greetings, topics and FAQs (Admin → Pages → Assistant FAQs). */
export async function GET() {
  const content = await getPageContent("assistant");
  return Response.json(content, { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } });
}
