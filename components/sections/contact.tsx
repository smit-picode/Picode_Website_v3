import { Clock3 } from "lucide-react";
import { BriefWizard } from "@/components/contact/brief-wizard";
import { OfficesBand } from "@/components/contact/offices-band";
import { Reveal } from "@/components/motion/primitives";
import { Accent } from "@/components/ui/accent";
import { Container, Eyebrow } from "@/components/ui/container";
import { getPageContent } from "@/lib/server/page-content";
import { getOffices, getPreferences, getPublicSettings } from "@/lib/server/store";
import { replyWhen } from "@/lib/utils";
import { sectionShown } from "@/lib/content/page-content";

export async function ContactSection() {
  const [offices, settings, preferences, copy] = await Promise.all([getOffices(), getPublicSettings(), getPreferences(), getPageContent("contact")]);

  return (
    <section className="relative isolate z-20">
      <div aria-hidden className="absolute inset-0 -z-20 bg-surface-muted" />

      {sectionShown(copy, "brief") && (
      <Container id="contact" className="scroll-mt-24 pt-24">
        {/* Left-aligned heading with the reply note as a small card, instead of the centred
            heading pattern used on other pages. */}
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="max-w-2xl">
            <Eyebrow>{copy.brief.eyebrow}</Eyebrow>
            <h1 className="mt-5 text-display-3">
              <Accent text={copy.brief.title} />
            </h1>
          </div>
          <div className="flex max-w-md items-start gap-3 rounded-2xl border border-gray-200/80 bg-surface/80 p-5 shadow-soft backdrop-blur lg:mb-1">
            <span aria-hidden className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-primary-soft text-primary-strong">
              <Clock3 className="size-4" />
            </span>
            <p className="text-sm leading-relaxed text-gray-600">{copy.brief.description.replace("{reply}", replyWhen(settings.responseTime))}</p>
          </div>
        </Reveal>

        <div className="mt-14 lg:mt-16">
          <BriefWizard responseTime={settings.responseTime} />
        </div>

      </Container>
      )}

      {/* Offices: night-side planet, boarding passes, departures board — runs into the footer */}
      {sectionShown(copy, "offices") && (
        <OfficesBand offices={offices} settings={settings} timeFormat={preferences.timeFormat} heading={copy.offices} />
      )}
    </section>
  );
}
