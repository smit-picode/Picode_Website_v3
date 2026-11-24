import { ArrowRight, MessagesSquare } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Accent } from "@/components/ui/accent";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section";
import { iconByName } from "@/lib/content/icon-registry";
import type { AboutContent } from "@/lib/content/page-content";
import { cn } from "@/lib/utils";

/** "Why Picode": heading on the left, reasons on the right (copy from Admin → About). */
export function WhyPicodeSection({ content }: { content: AboutContent["why"] }) {
  return (
    <section className="relative py-24 lg:py-32">
      <Container className="grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <SectionHeading eyebrow={content.eyebrow} title={<Accent text={content.title} className="text-gradient-ai" />} description={content.description} />
          </div>
        </div>
        <Stagger className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          {content.items.map((d, i) => {
            const Icon = iconByName(d.icon);
            return (
              <StaggerItem key={d.title} className={cn(i === 0 && "sm:col-span-2")}>
                <article className="group relative h-full overflow-hidden rounded-3xl border border-gray-200/70 bg-surface p-7 transition-colors duration-500 hover:border-secondary/40">
                  <div aria-hidden className="absolute -right-16 -top-16 size-48 rounded-full bg-glow-secondary opacity-0 transition-opacity duration-700 group-hover:opacity-20" />
                  <Icon className="relative size-7 text-secondary" strokeWidth={1.5} aria-hidden />
                  <h3 className="relative mt-5 text-h3">{d.title}</h3>
                  <p className="relative mt-2 text-body-sm text-gray-500">{d.body}</p>
                </article>
              </StaggerItem>
            );
          })}
        </Stagger>
      </Container>
    </section>
  );
}

/**
 * Closing panel: a light, split layout (question left, text and buttons right), so it doesn't
 * look like the dark, centred closing banners on the Home and Services pages.
 */
export function CtaBand({ content }: { content: AboutContent["cta"] }) {
  return (
    <section className="relative py-20 lg:py-28">
      <Container>
        <Reveal>
          <div className="relative isolate overflow-hidden rounded-[2rem] border border-gray-200/80 bg-surface p-8 shadow-soft sm:p-12 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12 lg:p-16">
            <div aria-hidden className="absolute -right-32 -top-32 -z-10 size-96 rounded-full bg-glow-primary opacity-[0.18]" />
            <div aria-hidden className="absolute -bottom-40 -left-24 -z-10 size-80 rounded-full bg-glow-secondary opacity-[0.12]" />
            <span aria-hidden className="inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-primary-soft text-primary-strong lg:hidden">
              <MessagesSquare className="size-5" />
            </span>
            <h2 className="mt-6 font-display text-[clamp(1.875rem,1.2rem+2.4vw,3rem)] font-semibold leading-tight tracking-tight text-gray-900 lg:col-span-7 lg:mt-0">
              <Accent text={content.title} />
            </h2>
            <div className="mt-6 lg:col-span-5 lg:mt-0 lg:border-l lg:border-gray-200 lg:pl-12">
              <span aria-hidden className="hidden size-12 items-center justify-center rounded-2xl bg-gradient-primary-soft text-primary-strong lg:inline-flex">
                <MessagesSquare className="size-5" />
              </span>
              <p className="text-body-md text-gray-500 lg:mt-6">{content.body}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/contact" size="lg" rightIcon={<ArrowRight className="size-4" aria-hidden />}>
                  {content.primaryLabel}
                </ButtonLink>
                {content.secondary && (
                  <ButtonLink href={content.secondary.href} size="lg" variant="outline">
                    {content.secondary.label}
                  </ButtonLink>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
