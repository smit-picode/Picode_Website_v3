import Link from "next/link";
import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { BackToTop, FooterWordmark } from "@/components/layout/footer-extras";
import { Container } from "@/components/ui/container";
import { CountryBadge } from "@/components/ui/country-badge";
import { officePlace } from "@/lib/content/types";
import { getOffices, getPublicSettings } from "@/lib/server/store";
import { getPageContent } from "@/lib/server/page-content";
import { shownItems } from "@/lib/content/page-content";
import { cn } from "@/lib/utils";
import { siBehance, siDribbble, siFacebook, siGithub, siInstagram, siLinkedin, siMedium, siThreads, siWhatsapp, siX, siYoutube } from "simple-icons";
import { getModules } from "@/lib/server/modules";
import { linkEnabled } from "@/lib/content/modules";

/** Brand icon for a social link, from its address (LinkedIn, X, Instagram…); a generic arrow otherwise. */
const SOCIAL_ICONS: [RegExp, { path: string }][] = [
  [/linkedin\.com/i, siLinkedin],
  [/(^|\.)(x|twitter)\.com/i, siX],
  [/instagram\.com/i, siInstagram],
  [/facebook\.com|fb\.com/i, siFacebook],
  [/youtube\.com|youtu\.be/i, siYoutube],
  [/github\.com/i, siGithub],
  [/wa\.me|whatsapp\.com/i, siWhatsapp],
  [/behance\.net/i, siBehance],
  [/dribbble\.com/i, siDribbble],
  [/medium\.com/i, siMedium],
  [/threads\.(net|com)/i, siThreads],
];

function SocialIcon({ href }: { href: string }) {
  let host = "";
  try {
    host = new URL(href).hostname;
  } catch {
    /* not a full URL */
  }
  const icon = SOCIAL_ICONS.find(([re]) => re.test(host))?.[1];
  if (!icon) return <ArrowUpRight className="size-4 text-primary" aria-hidden />;
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="size-4 text-primary" aria-hidden>
      <path d={icon.path} />
    </svg>
  );
}

const external = (href: string) => /^https?:\/\//.test(href);

export async function Footer() {
  const [offices, settings, site, modules] = await Promise.all([getOffices(), getPublicSettings(), getPageContent("site"), getModules()]);
  // Links into switched-off modules (Admin → Settings → Website modules) are dropped too.
  const on = <T extends { href: string }>(l: T) => linkEnabled(modules, l.href);
  const f = site.footer;
  // Everything switched off in Admin → Navigation & footer is left out.
  const groups = shownItems(f.groups)
    .map((g) => ({ ...g, items: shownItems(g.items).filter(on) }))
    .filter((g) => g.items.length > 0);
  const social = shownItems(f.social);
  const legal = shownItems(f.legal).filter(on);
  const showOffices = f.showOffices && offices.length > 0;
  const cta = f.cta.hidden || !on(f.cta) ? null : f.cta;
  const emails = f.showEmails ? [settings.generalEmail, settings.salesEmail] : ["", ""];
  const columns = groups.length + (showOffices ? 1 : 0);
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-white/5 bg-dark-900 text-[rgb(148_157_171)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[48rem] -translate-x-1/2 bg-glow-brand opacity-25"
      />
      {/* brand hairline along the top edge */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(var(--color-primary)/0.7),rgb(var(--color-secondary)/0.7),transparent)]"
      />

      <Container className="relative pt-16 lg:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo className="h-10" />
            <p className="mt-6 max-w-sm text-body-sm">{f.description}</p>
            {(emails[0] || emails[1] || social.length > 0) && (
              <div className="mt-8 space-y-3 text-sm">
                {emails[0] && (
                  <a href={`mailto:${emails[0]}`} className="flex items-center gap-3 transition-colors hover:text-white">
                    <Mail className="size-4 text-primary" aria-hidden />
                    {emails[0]}
                  </a>
                )}
                {emails[1] && (
                  <a href={`mailto:${emails[1]}`} className="flex items-center gap-3 transition-colors hover:text-white">
                    <Mail className="size-4 text-primary" aria-hidden />
                    {emails[1]}
                    <span className="rounded-full bg-white/5 px-2 py-0.5 text-[0.6875rem]">Sales</span>
                  </a>
                )}
                {social.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    {...(external(l.href) ? { target: "_blank", rel: "noopener noreferrer", "aria-label": `Picode on ${l.label} (opens in a new tab)` } : {})}
                    className="flex items-center gap-3 transition-colors hover:text-white"
                  >
                    <SocialIcon href={l.href} />
                    {l.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          {columns > 0 && (
            <div className={cn("grid grid-cols-2 gap-8 lg:col-span-8", columns >= 3 ? "sm:grid-cols-3" : columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-1")}>
              {groups.map((group) => (
                <div key={group.title}>
                  <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">{group.title}</h3>
                  <ul className="mt-5 space-y-3">
                    {group.items.map((item) => (
                      <li key={item.href + item.label}>
                        <Link href={item.href} className="link-underline text-sm transition-colors duration-300 hover:text-white">
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              {showOffices && (
                <div className="col-span-2 sm:col-span-1">
                  <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">Offices</h3>
                  <ul className="mt-5 space-y-5">
                    {offices.map((office) => (
                      <li key={office.id} className="text-sm">
                        <p className="flex items-center gap-2 font-display font-medium text-white">
                          <CountryBadge code={office.countryCode} />
                          {officePlace(office)}
                        </p>
                        {office.phone && (
                          <a
                            href={`tel:${office.phone.replace(/[^\d+]/g, "")}`}
                            className="mt-1.5 flex items-center gap-2 transition-colors hover:text-white"
                          >
                            <Phone className="size-3.5 text-primary" aria-hidden />
                            {office.phone}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                  {cta && (
                    <Link href={cta.href} className="group mt-6 inline-flex items-center gap-1.5 font-display text-sm font-semibold text-gradient-primary">
                      {cta.label}
                      <ArrowUpRight
                        className="size-4 text-secondary transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs sm:flex-row sm:items-center">
          <p>© {year} Picode. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {legal.map((l) => (
              <Link key={l.href + l.label} href={l.href} className="link-underline transition-colors hover:text-white">
                {l.label}
              </Link>
            ))}
            <BackToTop />
          </div>
        </div>
      </Container>
      <FooterWordmark />
    </footer>
  );
}
