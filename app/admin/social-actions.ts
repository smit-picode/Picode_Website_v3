"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { newPostId, socialPostInputSchema, type SocialPost } from "@/lib/content/social";
import { deleteSocialPost, getSocialPost, saveSocialPost } from "@/lib/server/social";

/** Admin → Social posts. Same rules as the other admin actions: session check first, zod on every input. */

const idSchema = z.string().regex(/^[a-z0-9-]{1,64}$/);

export type SocialSaveResult = { ok: true; post: SocialPost } | { ok: false; error: string };

export async function saveSocialPostAction(input: unknown): Promise<SocialSaveResult> {
  await requireAdmin("social");
  const parsed = socialPostInputSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `${issue.path.join(" › ") || "Post"}: ${issue.message}` };
  }
  const post = await saveSocialPost(parsed.data);
  revalidatePath("/admin");
  return { ok: true, post };
}

export async function duplicateSocialPostAction(id: unknown): Promise<SocialSaveResult> {
  await requireAdmin("social");
  const source = await getSocialPost(idSchema.parse(id));
  if (!source) return { ok: false, error: "That post no longer exists." };
  const post = await saveSocialPost({
    ...socialPostInputSchema.parse(source),
    id: newPostId(),
    title: `${source.title} (copy)`.slice(0, 120),
    status: "draft",
  });
  revalidatePath("/admin");
  return { ok: true, post };
}

export async function deleteSocialPostAction(id: unknown) {
  await requireAdmin("social");
  await deleteSocialPost(idSchema.parse(id));
  revalidatePath("/admin");
}
