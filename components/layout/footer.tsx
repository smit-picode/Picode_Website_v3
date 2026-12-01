import Link from "next/link";
import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { BackToTop, FooterWordmark } from "@/components/layout/footer-extras";
import { Container } from "@/components/ui/container";
import { CountryBadge } from "@/components/ui/country-badge";
import { officePlace } from "@/lib/content/types";
import { getOffices, getPublicSettings } from "@/lib/server/store";
import { getPageContent } from "@/lib/server/page-content";

export async function Footer() {
  const [offices, settings, site] = await Promise.all([getOffices(), getPublicSettings(), getPageContent("site")]);
  const footerNav = site.footer.groups;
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
            <p className="mt-6 max-w-sm text-body-sm">{site.footer.description}</p>
            <div className="mt-8 space-y-3 text-sm">
              {settings.generalEmail && (
              <a
                href={`mailto:${settings.generalEmail}`}
                className="flex items-center gap-3 transition-colors hover:text-white"
              >
                <Mail className="size-4 text-primary" aria-hidden />
                {settings.generalEmail}
              </a>
              )}
              {settings.salesEmail && (
              <a
                href={`mailto:${settings.salesEmail}`}
                className="flex items-center gap-3 transition-colors hover:text-white"
              >
                <Mail className="size-4 text-primary" aria-hidden />
                {settings.salesEmail}
                <span className="rounded-full bg-white/5 px-2 py-0.5 text-[0.6875rem]">Sales</span>
              </a>
              )}
              <a
                href="https://www.linkedin.com/company/picode-llc/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Picode on LinkedIn (opens in a new tab)"
                className="flex items-center gap-3 transition-colors hover:text-white"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="size-4 text-primary" aria-hidden>
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
                LinkedIn
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            {footerNav.map((group) => (
              <div key={group.title}>
                <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
                  {group.title}
                </h3>
                <ul className="mt-5 space-y-3">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className="link-underline text-sm transition-colors duration-300 hover:text-white">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="col-span-2 sm:col-span-1">
              <h3 className="font-display text-sm font-semibold uppercase tracking-[0.14em] text-white">
                Offices
              </h3>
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
              <Link
                href="/contact"
                className="group mt-6 inline-flex items-center gap-1.5 font-display text-sm font-semibold text-gradient-primary"
              >
                Start a project
                <ArrowUpRight
                  className="size-4 text-secondary transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs sm:flex-row sm:items-center">
          <p>© {year} Picode. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/privacy" className="link-underline transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="link-underline transition-colors hover:text-white">
              Terms and Conditions
            </Link>
            <Link href="/sitemap" className="link-underline transition-colors hover:text-white">
              Sitemap
            </Link>
            <BackToTop />
          </div>
        </div>
      </Container>
      <FooterWordmark />
    </footer>
  );
}
