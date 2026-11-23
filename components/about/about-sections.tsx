import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/primitives";
import { Accent } from "@/components/ui/accent";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section";
import { iconByName } from "@/lib/content/icon-registry";
import type { AboutContent } from "@/lib/content/page-content";
import { cn } from "@/lib/utils";

/** "Why Picode": heading on the left, reasons on the right (copy from Admin → Pages → About). */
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

/** Dark closing banner with one or two buttons. */
export function CtaBand({ content }: { content: AboutContent["cta"] }) {
  return (
    <section className="relative py-20 lg:py-28">
      <Container>
        <Reveal>
          <div className="noise relative isolate overflow-hidden rounded-[2.5rem] bg-[#050A14] px-6 py-16 text-center sm:px-16 lg:py-24">
            <div aria-hidden className="absolute inset-0 -z-10">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(56_189_248/0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgb(56_189_248/0.08)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
              <div className="absolute left-1/2 top-1/2 size-[40rem] -translate-x-1/2 -translate-y-1/2 animate-aurora rounded-full bg-glow-brand opacity-30" />
            </div>
            <h2 className="mx-auto max-w-3xl font-display text-[clamp(2rem,1.2rem+3vw,3.75rem)] font-semibold leading-tight tracking-tight text-white">
              <Accent text={content.title} />
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-body-md text-[rgb(148_163_184)]">{content.body}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/contact" size="lg" rightIcon={<ArrowRight className="size-4" aria-hidden />}>
                {content.primaryLabel}
              </ButtonLink>
              {content.secondary && (
                <Link
                  href={content.secondary.href}
                  className="inline-flex h-14 items-center rounded-full border border-white/20 px-8 font-display text-base font-semibold text-white transition-colors hover:bg-white/10"
                >
                  {content.secondary.label}
                </Link>
              )}
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
