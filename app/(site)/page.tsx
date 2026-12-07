import { AINativeSection } from "@/components/sections/ai-native";
import { CaseStudiesSection } from "@/components/sections/case-studies";
import { ClosingCta } from "@/components/sections/closing-cta";
import { HeroSection } from "@/components/sections/hero";
import { OfferingsSection } from "@/components/sections/offerings";
import { TechStackSection } from "@/components/sections/tech-stack";
import type { Metadata } from "next";
import { getPageContent } from "@/lib/server/page-content";
import { metadataFor } from "@/lib/server/seo";
import { sectionShown, shownItems } from "@/lib/content/page-content";
import { getModules } from "@/lib/server/modules";

/** Title, description, keywords and sharing text come from Admin → Home → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("home");
}

/** Homepage. All copy comes from the database (Admin → Home). */
export default async function HomePage() {
  const [home, modules] = await Promise.all([getPageContent("home"), getModules()]);
  // Sections and items switched off in Admin → Home aren't rendered.
  const show = (key: string) => sectionShown(home, key);
  const offerings = shownItems(home.offerings.items);
  return (
    <>
      {show("hero") && <HeroSection content={{ ...home.hero, stats: shownItems(home.hero.stats) }} />}
      {show("offerings") && offerings.length > 0 && <OfferingsSection content={{ ...home.offerings, items: offerings }} />}
      {show("lifecycle") && <AINativeSection content={home.lifecycle} />}
      {show("techStack") && <TechStackSection content={home.techStack} />}
      {modules.caseStudies && show("caseStudies") && <CaseStudiesSection heading={home.caseStudies} />}
      {show("closing") && <ClosingCta content={home.closing} />}
    </>
  );
}
