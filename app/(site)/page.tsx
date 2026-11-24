import { AINativeSection } from "@/components/sections/ai-native";
import { CaseStudiesSection } from "@/components/sections/case-studies";
import { ClosingCta } from "@/components/sections/closing-cta";
import { HeroSection } from "@/components/sections/hero";
import { OfferingsSection } from "@/components/sections/offerings";
import { TechStackSection } from "@/components/sections/tech-stack";
import type { Metadata } from "next";
import { getPageContent } from "@/lib/server/page-content";
import { metadataFor } from "@/lib/server/seo";

/** Title, description, keywords and sharing text come from Admin → Home → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("home");
}

/** Homepage. All copy comes from the database (Admin → Home). */
export default async function HomePage() {
  const home = await getPageContent("home");
  return (
    <>
      <HeroSection content={home.hero} />
      <OfferingsSection content={home.offerings} />
      <AINativeSection content={home.lifecycle} />
      <TechStackSection content={home.techStack} />
      <CaseStudiesSection heading={home.caseStudies} />
      <ClosingCta content={home.closing} />
    </>
  );
}
