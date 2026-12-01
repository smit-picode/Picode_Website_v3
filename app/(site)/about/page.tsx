import type { Metadata } from "next";
import { CtaBand, WhyPicodeSection } from "@/components/about/about-sections";
import { ScrollRevealText } from "@/components/home/interactive";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { NeuralCoreStage } from "@/components/three/neural-core-stage";
import { Accent } from "@/components/ui/accent";
import { Container } from "@/components/ui/container";
import { HudLabel, PageHero, SectionHeading } from "@/components/ui/section";
import { PhoneFrame } from "@/components/visuals/video-frames";
import { aboutClip } from "@/lib/content/media";
import { iconByName } from "@/lib/content/icon-registry";
import { getPageContent } from "@/lib/server/page-content";
import { getOffices } from "@/lib/server/store";
import { officeTitle } from "@/lib/content/types";
import { metadataFor } from "@/lib/server/seo";

/** Title, description, keywords and sharing text come from Admin → About → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("about");
}

export default async function AboutPage() {
  const [offices, c] = await Promise.all([getOffices(), getPageContent("about")]);
  return (
    <>
      <PageHero
        eyebrow={c.hero.eyebrow}
        title={<Accent text={c.hero.title} className="text-gradient-ai" />}
        description={c.hero.description}
        aside={<NeuralCoreStage />}
      />

      <section className="py-24 lg:py-32">
        <Container className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-3">
            <HudLabel>{c.mission.label}</HudLabel>
          </div>
          <div className="lg:col-span-6">
            <ScrollRevealText text={c.mission.text} highlight={c.mission.highlights} />
          </div>
          <Reveal className="flex justify-center lg:col-span-3 lg:justify-end">
            <PhoneFrame clip={aboutClip} className="rotate-2" />
          </Reveal>
        </Container>
      </section>

      {/* Who we help: one card per audience (icon, who it's for, their problem). */}
      <section className="bg-surface-muted/60 py-20 lg:py-28">
        <Container>
          <SectionHeading eyebrow={c.offerings.eyebrow} title={<Accent text={c.offerings.title} className="text-gradient-ai" />} />
          <Stagger className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {c.offerings.items.map((o) => {
              const Icon = iconByName(o.icon);
              return (
                <StaggerItem key={o.title}>
                  <div className="h-full rounded-3xl border border-gray-200/70 bg-surface p-7">
                    <Icon className="size-7 text-secondary" strokeWidth={1.5} aria-hidden />
                    <h3 className="mt-5 text-h3">{o.title}</h3>
                    <p className="mt-2 text-body-sm text-gray-500">{o.tagline}</p>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </Container>
      </section>

      <section className="py-20 lg:py-28">
        <Container>
          <SectionHeading eyebrow={c.values.eyebrow} title={<Accent text={c.values.title} className="text-gradient-ai" />} />
          <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-gray-200/70 bg-gray-200/70 sm:grid-cols-2">
            {c.values.items.map((v, i) => (
              <Reveal key={v.title} delay={i * 0.08} className="bg-surface p-8 sm:p-10">
                <span className="font-mono text-sm text-secondary-strong">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 font-display text-2xl font-semibold">{v.title}</h3>
                <p className="mt-2 text-body-sm text-gray-500">{v.body}</p>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <WhyPicodeSection content={c.why} />

      <section className="pb-20">
        <Container>
          <HudLabel>{c.officesLabel}</HudLabel>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {offices.map((o) => (
              <div key={o.id} className="rounded-2xl border border-gray-200/70 bg-surface p-6">
                <p className="font-display text-xl font-semibold">{officeTitle(o)}</p>
                <p className="text-sm text-gray-500">{[o.city && o.country, o.label].filter(Boolean).join(" · ") || o.name}</p>
                {o.address && <p className="mt-3 text-sm text-gray-600">{o.address}</p>}
              </div>
            ))}
          </div>
        </Container>
      </section>

      <CtaBand content={c.cta} />
    </>
  );
}
