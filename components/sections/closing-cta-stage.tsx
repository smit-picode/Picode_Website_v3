"use client";

import { useState } from "react";
import { ArrowRight, Clock, Mail } from "lucide-react";
import { ButtonLink, buttonClasses } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { WHATSAPP_UNAVAILABLE, WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import type { HomeContent } from "@/lib/content/page-content";
import { replyWhen } from "@/lib/utils";

/** Homepage closer: a calm, single call to action. */
export function ClosingCtaStage({
  email,
  whatsapp,
  responseTime,
  content: c,
}: {
  email: string;
  whatsapp: string | null;
  responseTime: string;
  content: HomeContent["closing"];
}) {
  const wa = (whatsapp ?? "").replace(/\D/g, "");
  const [waNote, setWaNote] = useState(false);

  return (
    <section aria-labelledby="closing-cta-title" className="bg-surface-muted pb-24 pt-12 lg:pb-28">
      <Container>
        <div className="relative overflow-hidden rounded-3xl border border-gray-200/90 bg-surface px-6 py-12 shadow-soft sm:px-12 lg:px-16 lg:py-14">
          {/* a single quiet brand accent */}
          <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-primary" />

          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
            <div className="max-w-2xl">
              <h2 id="closing-cta-title" className="font-display text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
                {c.title}
              </h2>
              <p className="mt-3 text-body-md text-gray-500">
                {c.body}
              </p>
            </div>

            <div className="shrink-0">
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <ButtonLink href="/contact#contact" size="lg" rightIcon={<ArrowRight className="size-4" aria-hidden />}>
                {c.primaryLabel}
              </ButtonLink>
              {wa && (
                <a
                  href={`https://wa.me/${wa}?text=${encodeURIComponent(c.whatsappMessage)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonClasses({ variant: "outline", size: "lg" })}
                >
                  <WhatsAppIcon className="size-4 text-[#25D366]" />
                  {c.whatsappLabel}
                </a>
              )}
              {!wa && whatsapp === "" && (
                <button type="button" onClick={() => setWaNote(true)} className={buttonClasses({ variant: "outline", size: "lg" })}>
                  <WhatsAppIcon className="size-4 text-[#25D366]" />
                  {c.whatsappLabel}
                </button>
              )}
            </div>
            {waNote && (
              <p role="status" className="mt-3 max-w-xs text-sm text-gray-500">
                {WHATSAPP_UNAVAILABLE}
              </p>
            )}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 border-t border-gray-100 pt-6 text-sm text-gray-500">
            {email && (
              <a href={`mailto:${email}`} className="inline-flex items-center gap-2 transition-colors hover:text-gray-900">
                <Mail className="size-4 text-primary-strong" aria-hidden />
                {email}
              </a>
            )}
            <span className="inline-flex items-center gap-2">
              <Clock className="size-4 text-primary-strong" aria-hidden />
              We reply {replyWhen(responseTime)}
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}
