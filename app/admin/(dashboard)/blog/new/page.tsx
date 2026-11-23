import type { Metadata } from "next";
import { BlogEditor } from "@/components/admin/blog-editor";
import { getPreferences } from "@/lib/server/store";

export const metadata: Metadata = { title: "New article · Admin" };

export default async function NewBlogPostPage() {
  const prefs = await getPreferences();
  return <BlogEditor post={null} dateFormat={prefs.dateFormat} />;
}
