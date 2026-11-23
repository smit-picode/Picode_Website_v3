import type { Metadata } from "next";
import { BlogExplorer } from "@/components/blog/blog-explorer";
import { stripImages, type BlogPost } from "@/lib/content/blog";
import { listPosts } from "@/lib/server/blog";
import { getPageContent } from "@/lib/server/page-content";
import { getPreferences } from "@/lib/server/store";

export const metadata: Metadata = {
  title: "Blog",
  description: "Insights on AI agents, application modernisation, workflow automation and data from the Picode team.",
  alternates: { canonical: "/blog" },
};

// Posts are managed in /admin → Blog.
export const dynamic = "force-dynamic";

async function posts(): Promise<BlogPost[]> {
  try {
    return await listPosts();
  } catch (error) {
    console.error("[blog] Could not load posts:", error);
    return [];
  }
}

export default async function BlogPage() {
  const [list, prefs, copy] = await Promise.all([posts(), getPreferences(), getPageContent("blog")]);
  // Bodies are only used for search and reading time; drop inline images to keep the payload small.
  return <BlogExplorer posts={list.map((p) => ({ ...p, body: stripImages(p.body) }))} dateFormat={prefs.dateFormat} copy={copy} />;
}
