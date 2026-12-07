import type { Metadata } from "next";
import { ContactSection } from "@/components/sections/contact";
import { metadataFor } from "@/lib/server/seo";
import { requireModule } from "@/lib/server/modules";

/** Title, description, keywords and sharing text come from Admin → Contact → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("contact");
}

/** Project brief (contact form) + offices, emails and addresses. */
export default async function ContactPage() {
  await requireModule("contact");
  return <ContactSection />;
}
