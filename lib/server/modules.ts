import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";
import { DEFAULT_MODULES, modulesSchema, type ModuleKey, type Modules } from "@/lib/content/modules";
import { query, skipCacheAfterDbError } from "@/lib/server/db";

/** Which website modules are switched on (site_content key "modules"); all on when unset or unreadable. */
async function load(): Promise<Modules> {
  try {
    const { rows } = await query<{ data: unknown }>("SELECT data FROM site_content WHERE key = 'modules'");
    const parsed = modulesSchema.safeParse(rows[0]?.data ?? {});
    return parsed.success ? parsed.data : { ...DEFAULT_MODULES };
  } catch (error) {
    console.error("[modules] Could not load module switches; showing everything.", error);
    skipCacheAfterDbError(error);
    return { ...DEFAULT_MODULES };
  }
}

export const getModules = typeof cache === "function" ? cache(load) : load;

export async function setModule(key: ModuleKey, on: boolean) {
  await query(
    `INSERT INTO site_content (key, data, updated_at) VALUES ('modules', jsonb_build_object($1::text, $2::boolean), now())
     ON CONFLICT (key) DO UPDATE SET data = site_content.data || jsonb_build_object($1::text, $2::boolean), updated_at = now()`,
    [key, on],
  );
}

/** For a module's pages: show "not found" while the module is switched off. */
export async function requireModule(key: ModuleKey) {
  if (!(await getModules())[key]) notFound();
}
