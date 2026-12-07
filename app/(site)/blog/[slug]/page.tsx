import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { BlogCover } from "@/components/blog/cover";
import { Markdown, parse } from "@/components/blog/markdown";
import { ReadingProgress, ShareButtons, TableOfContents } from "@/components/blog/post-chrome";
import { Reveal } from "@/components/motion/primitives";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { BlogPost } from "@/lib/content/blog";
import { formatDate } from "@/lib/format";
import { getPost, listPosts } from "@/lib/server/blog";
import { getPreferences } from "@/lib/server/store";
import { siteConfig } from "@/lib/site";
import { requireModule } from "@/lib/server/modules";

// Cached (ISR, see the site layout's revalidate); admin saves refresh it straight away.
// No pages are built ahead of time: each one is rendered on its first visit, then served from cache.
export function generateStaticParams() {
  return [];
}

type Props = { params: { slug: string } };

async function load(slug: string) {
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) return null;
  try {
    return await getPost(slug);
  } catch (error) {
    console.error("[blog] Could not load post:", error);
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await load(params.slug);
  if (!post) return { title: "Article not found" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.excerpt, publishedTime: post.publishedAt, tags: post.tags },
  };
}

export default async function BlogPostPage({ params }: Props) {
  await requireModule("blog");
  const post = await load(params.slug);
  if (!post) notFound();
  const [all, prefs] = await Promise.all([listPosts().catch(() => [] as BlogPost[]), getPreferences()]);
  const { headings } = parse(post.body);
  const url = `${siteConfig.url.replace(/\/$/, "")}/blog/${post.slug}`;

  // Older / newer neighbours (list is newest first), and up to 3 related (same topic first).
  const idx = all.findIndex((p) => p.slug === post.slug);
  const newer = idx > 0 ? all[idx - 1] : undefined;
  const older = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : undefined;
  const related = [...all.filter((p) => p.slug !== post.slug)]
    .sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category))
    .slice(0, 3);

  return (
    <>
      <ReadingProgress />

      {/* Header */}
      <header className="relative pb-10 pt-32 sm:pt-36">
        <Container>
          <Reveal>
            <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
              <ArrowLeft className="size-4" aria-hidden /> All articles
            </Link>
            <p className="mt-8 font-display text-sm font-semibold uppercase tracking-[0.16em] text-primary-strong">{post.category}</p>
            <h1 className="mt-4 font-display text-[clamp(2.1rem,1.3rem+2.8vw,3.6rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-gray-900 max-w-5xl">{post.title}</h1>
            <p className="mt-5 max-w-3xl text-body-lg text-gray-500">{post.excerpt}</p>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-6 border-y border-gray-200/80 py-5">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-gradient-primary font-display text-sm font-bold text-white">
                  {post.authorName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-gray-900">{post.authorName}</span>
                  <span className="flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
                    {post.authorRole && <span>{post.authorRole}</span>}
                    {post.authorRole && <span aria-hidden>·</span>}
                    <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, prefs.dateFormat)}</time>
                  </span>
                </span>
              </div>
              <ShareButtons url={url} title={post.title} />
            </div>
          </Reveal>
        </Container>
      </header>

      {/* Cover */}
      <Container>
        <Reveal>
          <BlogCover style={post.cover} image={post.coverImage} category={post.category} seed={post.slug} label={post.category.split(" ")[0]} className="aspect-[21/9] w-full rounded-[2rem] shadow-float" />
        </Reveal>
      </Container>

      {/* Body + table of contents */}
      <Container className="grid gap-12 py-16 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-16 lg:py-20">
        <article className="w-full max-w-3xl">
          <Markdown body={post.body} />
          {post.tags.length > 0 && (
            <p className="mt-12 flex flex-wrap gap-x-4 gap-y-2 border-t border-gray-200/80 pt-6 text-sm text-gray-500">
              {post.tags.map((t) => (
                <span key={t}>#{t.replace(/\s+/g, "")}</span>
              ))}
            </p>
          )}
          <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-surface-muted p-5">
            <p className="text-sm font-medium text-gray-700">Found this useful? Share it with your team.</p>
            <ShareButtons url={url} title={post.title} />
          </div>
        </article>
        <aside className="hidden lg:block">
          <div className="sticky top-28">
            <TableOfContents headings={headings} />
          </div>
        </aside>
      </Container>

      {/* Older / newer */}
      {(newer || older) && (
        <Container>
          <div className="grid gap-4 border-t border-gray-200/80 pt-10 sm:grid-cols-2">
            {older ? (
              <Link href={`/blog/${older.slug}`} className="group rounded-2xl p-5 transition-colors hover:bg-surface-muted">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-1" aria-hidden /> Previous
                </span>
                <span className="mt-2 block font-display text-lg font-semibold text-gray-900 group-hover:text-primary-strong">{older.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {newer && (
              <Link href={`/blog/${newer.slug}`} className="group rounded-2xl p-5 text-right transition-colors hover:bg-surface-muted">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Next <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
                <span className="mt-2 block font-display text-lg font-semibold text-gray-900 group-hover:text-primary-strong">{newer.title}</span>
              </Link>
            )}
          </div>
        </Container>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="py-20 lg:py-24">
          <Container>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-gray-900">Keep reading</h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-3">
              {related.map((p, i) => (
                <li key={p.slug}>
                  <Reveal delay={i * 0.06}>
                    <Link href={`/blog/${p.slug}`} className="group block">
                      <div className="aspect-[16/10] overflow-hidden rounded-2xl ring-1 ring-black/5">
                        <div className="size-full transition-transform duration-700 group-hover:scale-110">
                          <BlogCover style={p.cover} image={p.coverImage} category={p.category} seed={p.slug} className="size-full" />
                        </div>
                      </div>
                      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-primary-strong">{p.category}</p>
                      <p className="mt-1.5 font-display text-lg font-semibold leading-snug text-gray-900 group-hover:text-primary-strong">{p.title}</p>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      {/* CTA */}
      <section className="pb-24">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-gray-200/90 bg-surface p-8 shadow-soft sm:flex-row sm:items-center lg:p-10">
            <div>
              <p className="font-display text-2xl font-semibold text-gray-900">Working on something similar?</p>
              <p className="mt-2 text-body-md text-gray-500">Tell us about it. We&apos;ll come back with a plan, a timeline and an estimate.</p>
            </div>
            <ButtonLink href="/contact#contact" size="lg" rightIcon={<ArrowUpRight className="size-4" aria-hidden />}>
              Start a project
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
