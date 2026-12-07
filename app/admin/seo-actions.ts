"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { permissionForPage } from "@/lib/content/roles";
import { SEO_KEYS, SEO_PAGES, seoPageSchema } from "@/lib/content/seo";
import { saveSeoPage } from "@/lib/server/seo";

export type SeoSaveResult = { ok: true } | { ok: false; error: string };

/** Admin → page → SEO: save one page's search & sharing settings. */
export async function saveSeoAction(key: unknown, input: unknown): Promise<SeoSaveResult> {
  const k = z.enum(SEO_KEYS).safeParse(key);
  if (!k.success) return { ok: false, error: "Unknown page." };
  await requireAdmin(permissionForPage(k.data));
  const parsed = seoPageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the fields." };
  await saveSeoPage(k.data, parsed.data);
  revalidatePath(SEO_PAGES.find((p) => p.key === k.data)!.path);
  // Titles also appear in shared metadata; refresh the cached public pages.
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  return { ok: true };
}
