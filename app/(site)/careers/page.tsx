import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { ApplyForm } from "@/components/careers/apply-form";
import { JobBoard } from "@/components/careers/job-board";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Accent } from "@/components/ui/accent";
import { Container, Eyebrow } from "@/components/ui/container";
import { HudLabel, PageHero, SectionHeading } from "@/components/ui/section";
import type { JobPost } from "@/lib/content/careers";
import { listJobs } from "@/lib/server/careers";
import { getPageContent } from "@/lib/server/page-content";
import { getPublicSettings } from "@/lib/server/store";
import { metadataFor } from "@/lib/server/seo";
import { sectionShown, shownItems } from "@/lib/content/page-content";
import { cn } from "@/lib/utils";
import { requireModule } from "@/lib/server/modules";

/** Title, description, keywords and sharing text come from Admin → Careers → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("careers");
}

// Cached (ISR, see the site layout's revalidate); admin saves refresh it straight away.

async function openJobs(): Promise<JobPost[]> {
  try {
    return await listJobs({ publishedOnly: true });
  } catch (error) {
    console.error("[careers] Could not load jobs:", error);
    return [];
  }
}

export default async function CareersPage() {
  await requireModule("careers");
  const [settings, jobs, c] = await Promise.all([getPublicSettings(), openJobs(), getPageContent("careers")]);
  // Sections and items switched off in Admin → Careers → Page content aren't rendered.
  const show = (key: string) => sectionShown(c, key);
  const principles = shownItems(c.values.items);
  const showPerks = show("perks") && c.perks.items.length > 0;
  const showValues = show("values") && principles.length > 0;
  return (
    <>
      {show("hero") && (
        <PageHero
          eyebrow={c.hero.eyebrow}
          title={<Accent text={c.hero.title} className="text-gradient-ai" />}
          description={c.hero.description}
        />
      )}

      {show("openings") && (
      <section id="openings" className="scroll-mt-24 py-20 lg:py-28">
        <Container>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading eyebrow={c.openings.eyebrow} title={<Accent text={c.openings.title} className="text-gradient-ai" />} />
            <p className="font-mono text-sm text-gray-400">
              {jobs.length} {jobs.length === 1 ? "position" : "positions"}
            </p>
          </div>
          <JobBoard jobs={jobs} />
        </Container>
      </section>
      )}

      {/* Talent pool: resumes without a specific role */}
      {show("talentPool") && (
      <section id="talent-pool" className="scroll-mt-24 bg-surface-muted/60 py-20 lg:py-28">
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>{c.talentPool.eyebrow}</Eyebrow>
            <h2 className="mt-5 text-display-3">
              <Accent text={jobs.length ? c.talentPool.titleWithJobs : c.talentPool.titleNoJobs} className="text-gradient-ai" />
            </h2>
            <p className="mt-4 text-body-md text-gray-500">{c.talentPool.body}</p>
          </div>
          <div className="mt-10">
            <ApplyForm responseTime={settings.responseTime} />
          </div>
        </Container>
      </section>
      )}

      {(showPerks || showValues) && (
      <section className="py-20 lg:py-28">
        <Container className={cn("grid gap-12", showPerks && showValues && "lg:grid-cols-2")}>
          {showPerks && (
          <div>
            <HudLabel>{c.perks.label}</HudLabel>
            <h2 className="mt-4 text-display-3 font-semibold">
              <Accent text={c.perks.title} className="text-gradient-ai" />
            </h2>
            <Stagger className="mt-10 grid gap-3 sm:grid-cols-2">
              {c.perks.items.map((p) => (
                <StaggerItem key={p} className="flex gap-3 rounded-2xl border border-gray-200/70 bg-surface p-5 text-sm text-gray-700">
                  <Sparkles className="mt-0.5 size-4 shrink-0 text-secondary" aria-hidden />
                  {p}
                </StaggerItem>
              ))}
            </Stagger>
          </div>
          )}
          {/* How we work: a vertical timeline (markers on a line), not cards, so it doesn't look
              like the values grid on the About page. */}
          {showValues && (
          <div>
            <HudLabel>{c.values.label}</HudLabel>
            <ol className="relative mt-8 space-y-9 border-l border-gray-200 pl-8">
              {principles.map((v, i) => (
                <li key={v.title} className="relative">
                  <span aria-hidden className="absolute -left-[2.66rem] top-1 flex size-5 items-center justify-center rounded-full border-2 border-primary bg-surface">
                    <span className="size-1.5 rounded-full bg-primary" />
                  </span>
                  <Reveal delay={i * 0.06}>
                    <h3 className="text-h3">{v.title}</h3>
                    <p className="mt-1.5 max-w-md text-body-sm text-gray-500">{v.body}</p>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
          )}
        </Container>
      </section>
      )}
    </>
  );
}
