import type { Metadata } from "next";
import { CtaBand, WhyPicodeSection } from "@/components/about/about-sections";
import { ScrollRevealText } from "@/components/home/interactive";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { NeuralCoreStage } from "@/components/three/neural-core-stage";
import { Accent } from "@/components/ui/accent";
import { Container } from "@/components/ui/container";
import { HudLabel, PageHero, SectionHeading } from "@/components/ui/section";
import { MissionVisual } from "@/components/about/mission-visual";
import { ValuesGrid } from "@/components/about/values-grid";
import { iconByName } from "@/lib/content/icon-registry";
import { getPageContent } from "@/lib/server/page-content";
import { getOffices } from "@/lib/server/store";
import { officeTitle } from "@/lib/content/types";
import { metadataFor } from "@/lib/server/seo";
import { sectionShown, shownItems } from "@/lib/content/page-content";
import { requireModule } from "@/lib/server/modules";

/** Title, description, keywords and sharing text come from Admin → About → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("about");
}

export default async function AboutPage() {
  await requireModule("about");
  const [offices, c] = await Promise.all([getOffices(), getPageContent("about")]);
  // Sections and items switched off in Admin → About aren't rendered.
  const show = (key: string) => sectionShown(c, key);
  const offerings = shownItems(c.offerings.items);
  const values = shownItems(c.values.items);
  const why = { ...c.why, items: shownItems(c.why.items) };
  return (
    <>
      {show("hero") && (
        <PageHero
          eyebrow={c.hero.eyebrow}
          title={<Accent text={c.hero.title} className="text-gradient-ai" />}
          description={c.hero.description}
          aside={<NeuralCoreStage />}
        />
      )}

      {show("mission") && (
        <section className="py-24 lg:py-32">
          <Container className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <HudLabel>{c.mission.label}</HudLabel>
            </div>
            <div className="lg:col-span-6">
              <ScrollRevealText text={c.mission.text} highlight={c.mission.highlights} />
            </div>
            <Reveal className="flex justify-center lg:col-span-3 lg:justify-end">
              <MissionVisual />
            </Reveal>
          </Container>
        </section>
      )}

      {/* Who we help: one card per audience (icon, who it's for, their problem). */}
      {show("offerings") && offerings.length > 0 && (
        <section className="bg-surface-muted/60 py-20 lg:py-28">
          <Container>
            <SectionHeading eyebrow={c.offerings.eyebrow} title={<Accent text={c.offerings.title} className="text-gradient-ai" />} />
            <Stagger className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {offerings.map((o) => {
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
      )}

      {show("values") && values.length > 0 && (
        <section className="py-20 lg:py-28">
          <Container>
            <SectionHeading eyebrow={c.values.eyebrow} title={<Accent text={c.values.title} className="text-gradient-ai" />} />
            <ValuesGrid items={values} />
          </Container>
        </section>
      )}

      {show("why") && why.items.length > 0 && <WhyPicodeSection content={why} />}

      {show("offices") && offices.length > 0 && (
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
      )}

      {show("cta") && <CtaBand content={c.cta} />}
    </>
  );
}
