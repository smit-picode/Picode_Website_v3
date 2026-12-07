import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/server/auth";
import { countNewApplications } from "@/lib/server/careers";
import { listInquiries } from "@/lib/server/store";
import { getModules } from "@/lib/server/modules";
import { MODULES } from "@/lib/content/modules";
import { tabsFor } from "@/lib/content/roles";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  // Badges only for sections this user can open.
  const newCount = user.permissions.includes("inquiries") ? (await listInquiries().catch(() => [])).filter((q) => q.status === "new").length : 0;
  const newApplications = user.permissions.includes("careers") ? await countNewApplications().catch(() => 0) : 0;
  // Modules switched off on the website are marked "Off" in the sidebar.
  const modules = await getModules();
  const off = MODULES.filter((m) => !modules[m.key]).map((m) => m.admin);

  return (
    <AdminShell
      user={{ name: user.name, login: user.login, roleLabel: user.roleLabel }}
      counts={{ inquiries: newCount, applications: newApplications }}
      off={off}
      allowed={tabsFor(user.permissions)}
    >
      {children}
    </AdminShell>
  );
}
