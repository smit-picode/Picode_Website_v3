import type { Metadata } from "next";
import { BlogExplorer } from "@/components/blog/blog-explorer";
import { stripImages, type BlogPost } from "@/lib/content/blog";
import { listPosts } from "@/lib/server/blog";
import { getPageContent } from "@/lib/server/page-content";
import { getPreferences } from "@/lib/server/store";
import { metadataFor } from "@/lib/server/seo";
import { requireModule } from "@/lib/server/modules";

/** Title, description, keywords and sharing text come from Admin → Blog → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("blog");
}

// Cached (ISR, see the site layout's revalidate); admin saves refresh it straight away.

async function posts(): Promise<BlogPost[]> {
  try {
    return await listPosts();
  } catch (error) {
    console.error("[blog] Could not load posts:", error);
    return [];
  }
}

export default async function BlogPage() {
  await requireModule("blog");
  const [list, prefs, copy] = await Promise.all([posts(), getPreferences(), getPageContent("blog")]);
  // Bodies are only used for search and reading time; drop inline images to keep the payload small.
  return <BlogExplorer posts={list.map((p) => ({ ...p, body: stripImages(p.body) }))} dateFormat={prefs.dateFormat} copy={copy} />;
}
