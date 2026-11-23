import { BriefWizard } from "@/components/contact/brief-wizard";
import { OfficesBand } from "@/components/contact/offices-band";
import { Reveal } from "@/components/motion/primitives";
import { Accent } from "@/components/ui/accent";
import { Container, Eyebrow } from "@/components/ui/container";
import { getPageContent } from "@/lib/server/page-content";
import { getOffices, getPreferences, getPublicSettings } from "@/lib/server/store";
import { replyWhen } from "@/lib/utils";

export async function ContactSection() {
  const [offices, settings, preferences, copy] = await Promise.all([getOffices(), getPublicSettings(), getPreferences(), getPageContent("contact")]);

  return (
    <section className="relative isolate z-20">
      <div aria-hidden className="absolute inset-0 -z-20 bg-surface-muted" />

      <Container id="contact" className="scroll-mt-24 pt-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <Eyebrow center>{copy.brief.eyebrow}</Eyebrow>
          <h2 className="mt-5 text-display-3">
            <Accent text={copy.brief.title} />
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-body-md text-gray-500">{copy.brief.description.replace("{reply}", replyWhen(settings.responseTime))}</p>
        </Reveal>

        <div className="mt-14 lg:mt-16">
          <BriefWizard responseTime={settings.responseTime} />
        </div>

      </Container>

      {/* Offices: night-side planet, boarding passes, departures board — runs into the footer */}
      <OfficesBand offices={offices} settings={settings} timeFormat={preferences.timeFormat} heading={copy.offices} />
    </section>
  );
}
