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

export const metadata: Metadata = {
  title: "Careers",
  description: "Build intelligent applications with Picode. Explore open roles in engineering, AI and design, or join our talent pool.",
};

// Job posts are managed in /admin, so always render the latest.
export const dynamic = "force-dynamic";

async function openJobs(): Promise<JobPost[]> {
  try {
    return await listJobs({ publishedOnly: true });
  } catch (error) {
    console.error("[careers] Could not load jobs:", error);
    return [];
  }
}

export default async function CareersPage() {
  const [settings, jobs, c] = await Promise.all([getPublicSettings(), openJobs(), getPageContent("careers")]);
  return (
    <>
      <PageHero
        eyebrow={c.hero.eyebrow}
        title={<Accent text={c.hero.title} className="text-gradient-ai" />}
        description={c.hero.description}
      />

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

      {/* Talent pool: resumes without a specific role */}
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

      <section className="py-20 lg:py-28">
        <Container className="grid gap-12 lg:grid-cols-2">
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
          <div>
            <HudLabel>{c.values.label}</HudLabel>
            <div className="mt-6 space-y-4">
              {c.values.items.map((v) => (
                <Reveal key={v.title} className="rounded-2xl border border-gray-200/70 bg-surface p-6">
                  <h3 className="text-h3">{v.title}</h3>
                  <p className="mt-1.5 text-body-sm text-gray-500">{v.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
