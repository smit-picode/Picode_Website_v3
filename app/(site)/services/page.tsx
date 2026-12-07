import type { Metadata } from "next";
import { ServicesContentProvider } from "@/components/services/content-context";
import { EngagementModels, ServicesCta, ServicesFaq } from "@/components/services/engage";
import { IndustriesExplorer } from "@/components/services/industries";
import { ServiceChapters } from "@/components/services/service-chapters";
import { ServicesHero } from "@/components/services/services-hero";
import { visibleServicesContent } from "@/lib/content/services-content";
import { getPageContent } from "@/lib/server/page-content";
import { getServicesContent } from "@/lib/server/site-content";
import { metadataFor } from "@/lib/server/seo";
import { sectionShown } from "@/lib/content/page-content";
import { requireModule } from "@/lib/server/modules";

/** Title, description, keywords and sharing text come from Admin → Services → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("services");
}

// Cached (ISR, see the site layout's revalidate); admin saves refresh it straight away.

export default async function ServicesPage() {
  await requireModule("services");
  const [content, copy] = await Promise.all([getServicesContent(), getPageContent("servicesPage")]);
  // Sections switched off in Admin → Services aren't rendered at all.
  const show = content.sections;
  return (
    <ServicesContentProvider content={visibleServicesContent(content)} copy={copy}>
      {sectionShown(copy, "hero") && <ServicesHero />}
      {show.services && <ServiceChapters />}
      {show.industries && <IndustriesExplorer />}
      {show.engagements && <EngagementModels />}
      {show.faqs && <ServicesFaq />}
      {sectionShown(copy, "cta") && <ServicesCta />}
    </ServicesContentProvider>
  );
}
