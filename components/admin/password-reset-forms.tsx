"use client";

import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";
import { motion } from "framer-motion";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2, MailQuestion } from "lucide-react";
import { type FormState } from "@/app/admin/actions";
import { requestPasswordResetAction, resetPasswordAction } from "@/app/admin/user-actions";
import { Input } from "@/components/ui/input";

/** The signed-out "Forgot password" pages: ask for a link, then choose a new password. */

function Card({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[26rem]"
    >
      <div className="relative overflow-hidden rounded-[1.75rem] border border-gray-200/80 bg-surface p-7 shadow-float sm:p-9">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-primary text-white shadow-glow">{icon}</span>
        <h1 className="mt-5 font-display text-[1.75rem] font-semibold leading-tight text-gray-900">{title}</h1>
        <p className="mt-1.5 text-sm text-gray-500">{text}</p>
        {children}
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href="/admin/login" className="inline-flex items-center gap-1.5 font-medium text-gray-500 hover:text-gray-900">
          <ArrowLeft className="size-4" aria-hidden /> Back to sign in
        </Link>
      </p>
    </motion.div>
  );
}

function Submit({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary font-display text-sm font-semibold text-white shadow-glow transition-opacity disabled:opacity-80"
    >
      {pending ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden /> {busy}
        </>
      ) : (
        label
      )}
    </button>
  );
}

function Alert({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`flex gap-2 rounded-xl px-4 py-3 text-sm ${tone === "error" ? "bg-danger/[0.08] text-danger" : "bg-success/10 text-gray-700"}`}
    >
      <Icon className={`mt-0.5 size-4 shrink-0 ${tone === "success" ? "text-success" : ""}`} aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useFormState<FormState, FormData>(requestPasswordResetAction, {});
  return (
    <Card
      icon={<MailQuestion className="size-6" aria-hidden />}
      title="Forgot password?"
      text="Enter the email or username you sign in with. We'll email you a link to choose a new password."
    >
      {state.ok ? (
        <div className="mt-7">
          <Alert tone="success">{state.message}</Alert>
        </div>
      ) : (
        <form action={action} noValidate className="mt-7 space-y-4">
          <Input
            name="identifier"
            label="Email or username"
            autoComplete="username"
            autoFocus
            placeholder="you@picode.in"
            error={state.fieldErrors?.identifier}
          />
          {state.error && <Alert tone="error">{state.error}</Alert>}
          <div className="pt-2">
            <Submit label="Email me a reset link" busy="Sending…" />
          </div>
        </form>
      )}
    </Card>
  );
}

export function ResetPasswordForm({ token, valid }: { token: string; valid: boolean }) {
  const [state, action] = useFormState<FormState, FormData>(resetPasswordAction, {});
  const e = state.fieldErrors ?? {};

  if (!valid && !state.ok) {
    return (
      <Card icon={<KeyRound className="size-6" aria-hidden />} title="Link expired" text="This reset link has expired or was already used. Links work once, for 30 minutes.">
        <Link
          href="/admin/forgot"
          className="mt-7 flex h-12 w-full items-center justify-center rounded-xl bg-gradient-primary font-display text-sm font-semibold text-white shadow-glow"
        >
          Send a new link
        </Link>
      </Card>
    );
  }

  return (
    <Card icon={<KeyRound className="size-6" aria-hidden />} title="Choose a new password" text="Use at least 10 characters. You'll be signed out on every other device.">
      {state.ok ? (
        <div className="mt-7 space-y-4">
          <Alert tone="success">{state.message}</Alert>
          <Link
            href="/admin/login?reset=done"
            className="flex h-12 w-full items-center justify-center rounded-xl bg-gradient-primary font-display text-sm font-semibold text-white shadow-glow"
          >
            Sign in
          </Link>
        </div>
      ) : (
        <form action={action} noValidate className="mt-7 space-y-4">
          <input type="hidden" name="token" value={token} />
          <Input name="next" type="password" label="New password" autoComplete="new-password" autoFocus error={e.next} />
          <Input name="confirm" type="password" label="Repeat new password" autoComplete="new-password" error={e.confirm} />
          {state.error && (
            <Alert tone="error">
              {state.error}{" "}
              <Link href="/admin/forgot" className="font-semibold underline">
                Get a new link
              </Link>
            </Alert>
          )}
          <div className="pt-2">
            <Submit label="Save new password" busy="Saving…" />
          </div>
        </form>
      )}
    </Card>
  );
}
