import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/server/auth";
import { countNewApplications } from "@/lib/server/careers";
import { listInquiries } from "@/lib/server/store";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const newCount = (await listInquiries().catch(() => [])).filter((q) => q.status === "new").length;
  const newApplications = await countNewApplications().catch(() => 0);

  return (
    <AdminShell user={session.sub} counts={{ inquiries: newCount, applications: newApplications }}>
      {children}
    </AdminShell>
  );
}
