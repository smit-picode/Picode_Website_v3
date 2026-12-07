import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { BlogEditor } from "@/components/admin/blog-editor";
import { getPreferences } from "@/lib/server/store";

export const metadata: Metadata = { title: "New article · Admin" };

export default async function NewBlogPostPage() {
  await requireAdmin("blog");
  const prefs = await getPreferences();
  return <BlogEditor post={null} dateFormat={prefs.dateFormat} />;
}
