"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { iconByName } from "@/lib/content/icon-registry";
import type { Industry, Service } from "@/lib/content/services";
import type { ServicesPageContent } from "@/lib/content/page-content";
import type { Point, ServicesContent } from "@/lib/content/services-content";
import type { LucideIcon } from "lucide-react";

export type Engagement = {
  icon: LucideIcon;
  name: string;
  duration: string;
  text: string;
  points: string[];
  featured?: boolean;
};

type Resolved = {
  services: Service[];
  industries: Industry[];
  engagements: Engagement[];
  faqs: { q: string; a: string }[];
  /** Headings and buttons (Admin → Services → Page content). */
  copy: ServicesPageContent;
  /** Which whole sections are switched on (Admin → Services). */
  sections: ServicesContent["sections"];
};

const Ctx = createContext<Resolved | null>(null);

/** Services page content from the database, with icon names turned back into icons. */
export function ServicesContentProvider({ content, copy, children }: { content: ServicesContent; copy: ServicesPageContent; children: ReactNode }) {
  const value = useMemo<Resolved>(() => {
    // Items and points switched off in the admin are left out entirely.
    const on = <T extends { enabled?: boolean }>(a: T[]) => a.filter((x) => x.enabled !== false);
    const texts = (a: Point[]) => on(a).map((p) => p.text);
    const services = on(content.services);
    const liveIds = new Set(services.map((s) => s.id));
    return {
      services: services.map((s) => ({
        ...s,
        icon: iconByName(s.icon),
        capabilities: on(s.capabilities).map((c) => ({ ...c, icon: iconByName(c.icon) })),
        value: { headline: s.value.headline, outcomes: on(s.value.outcomes) },
        deliverables: texts(s.deliverables),
      })),
      industries: on(content.industries).map((i) => ({
        ...i,
        icon: iconByName(i.icon),
        challenges: texts(i.challenges),
        standards: texts(i.standards),
        // A solution that points at a hidden service would link nowhere.
        solutions: on(i.solutions).filter((x) => !x.service || liveIds.has(x.service)),
      })),
      engagements: on(content.engagements).map((e) => ({ ...e, icon: iconByName(e.icon), points: texts(e.points) })),
      faqs: on(content.faqs),
      copy,
      sections: content.sections,
    };
  }, [content, copy]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useServicesContent(): Resolved {
  const v = useContext(Ctx);
  if (!v) throw new Error("useServicesContent must be used inside <ServicesContentProvider>");
  return v;
}
