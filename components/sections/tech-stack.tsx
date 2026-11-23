import * as icons from "simple-icons";
import { type TechCategory } from "@/components/sections/tech-stack-explorer";
import { TechStackStory } from "@/components/sections/tech-stack-story";
import type { HomeContent } from "@/lib/content/page-content";

type SimpleIcon = { title: string; hex: string; path: string };

/**
 * Tech stack. The layers and tools come from the database (Admin → Pages → Home);
 * logo data is resolved here on the server so only the handful of SVG paths we use are
 * sent to the browser (simple-icons itself is several MB).
 */
function resolve(content: HomeContent["techStack"]): TechCategory[] {
  const lib = icons as unknown as Record<string, SimpleIcon | undefined>;
  const order = ["frontend", "mobile", "ai", "backend", "data", "cloud"];
  const sorted = [...content.categories].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return sorted.map((c) => ({
    id: c.id,
    label: c.label,
    layer: c.layer,
    icon: c.icon,
    blurb: c.blurb,
    items: c.items.map(({ name, icon: key, use, color }) => {
      const icon = key ? lib[key] : undefined;
      return {
        name,
        use,
        hex: `#${icon?.hex ?? (color.replace("#", "") || "64748B")}`,
        path: icon?.path ?? null,
      };
    }),
  }));
}

export function TechStackSection({ content }: { content: HomeContent["techStack"] }) {
  return (
    <section id="tech" className="relative isolate overflow-clip bg-surface-muted">
      <div aria-hidden className="absolute -right-48 top-10 size-[40rem] bg-glow-secondary opacity-[0.12]" />
      <div aria-hidden className="absolute -left-48 bottom-10 size-[36rem] bg-glow-primary opacity-[0.1]" />
      <TechStackStory categories={resolve(content)} eyebrow={content.eyebrow} title={content.title} />
    </section>
  );
}
