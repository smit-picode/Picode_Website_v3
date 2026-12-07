import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/auth-shell";
import { ResetPasswordForm } from "@/components/admin/password-reset-forms";
import { userIdForResetToken } from "@/lib/server/password-reset";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
  // The link carries a one-time token: don't pass it on to other sites.
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = (searchParams.token ?? "").slice(0, 120);
  const valid = Boolean(token) && Boolean(await userIdForResetToken(token).catch(() => null));
  return (
    <AuthShell>
      <ResetPasswordForm token={token} valid={valid} />
    </AuthShell>
  );
}
