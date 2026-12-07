import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { notFound } from "next/navigation";
import { BlogEditor } from "@/components/admin/blog-editor";
import { getPost } from "@/lib/server/blog";
import { getPreferences } from "@/lib/server/store";

export const metadata: Metadata = { title: "Edit article · Admin" };

export default async function EditBlogPostPage({ params }: { params: { slug: string } }) {
  await requireAdmin("blog");
  if (!/^[a-z0-9-]{1,90}$/.test(params.slug)) notFound();
  const [post, prefs] = await Promise.all([getPost(params.slug, { includeDrafts: true }), getPreferences()]);
  if (!post) notFound();
  return <BlogEditor key={post.slug} post={post} dateFormat={prefs.dateFormat} />;
}
