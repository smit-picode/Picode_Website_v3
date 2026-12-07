import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/auth-shell";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage({ searchParams }: { searchParams: { next?: string; reset?: string } }) {
  return (
    <AuthShell>
      <LoginForm next={searchParams.next} notice={searchParams.reset === "done" ? "Password changed. Sign in with your new password." : undefined} />
    </AuthShell>
  );
}
