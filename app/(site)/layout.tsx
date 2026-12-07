import { JarvisLauncher } from "@/components/jarvis/jarvis-launcher";
import { FestivalPopup } from "@/components/site/festival-popup";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { getPageContent } from "@/lib/server/page-content";
import { getPublicSettings, getWhatsAppNumber } from "@/lib/server/store";
import { shownItems } from "@/lib/content/page-content";
import { getModules } from "@/lib/server/modules";
import { linkEnabled } from "@/lib/content/modules";

// Page content lives in the database (each page has its own entry in the admin sidebar). Admin saves refresh pages immediately;
// this also picks up changes made any other way within a minute.
export const revalidate = 60;

/** Public marketing site chrome (the /admin area has its own layout). */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // The assistant's WhatsApp button: the number set in admin, else the HQ phone (none if switched off).
  const [settings, whatsapp, site, modules] = await Promise.all([getPublicSettings(), getWhatsAppNumber(), getPageContent("site"), getModules()]);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:shadow-float"
      >
        Skip to content
      </a>
      <SmoothScroll />
      <ScrollProgress />
      <Navbar nav={shownItems(site.nav).filter((l) => linkEnabled(modules, l.href))} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      {modules.assistant && <JarvisLauncher whatsapp={whatsapp} responseTime={settings.responseTime} />}
      <FestivalPopup />
    </>
  );
}
