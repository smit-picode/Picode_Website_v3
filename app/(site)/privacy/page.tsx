import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/legal/legal-document";
import { getLegalDocument } from "@/lib/server/legal-content";
import { getOffices, getPreferences, getPublicSettings } from "@/lib/server/store";
import { metadataFor } from "@/lib/server/seo";

/** Title, description, keywords and sharing text come from Admin → Legal pages → SEO. */
export function generateMetadata(): Promise<Metadata> {
  return metadataFor("privacy");
}

// Cached (ISR, see the site layout's revalidate); admin saves refresh it straight away.

export default async function PrivacyPage() {
  const [settings, offices, preferences, doc] = await Promise.all([getPublicSettings(), getOffices(), getPreferences(), getLegalDocument("privacy")]);
  const hq = offices.find((o) => o.isHeadquarters) ?? offices[0];

  return (
    <LegalDocumentView
      doc={doc}
      email={settings.generalEmail || settings.supportEmail || settings.salesEmail}
      address={hq?.address || "our registered office"}
      dateFormat={preferences.dateFormat}
      related={{ label: "Terms of Service", href: "/terms" }}
    />
  );
}
