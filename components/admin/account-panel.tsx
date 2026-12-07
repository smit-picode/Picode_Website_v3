"use client";

import { useFormState } from "react-dom";
import { type FormState } from "@/app/admin/actions";
import { changeMyPasswordAction, saveMyNameAction } from "@/app/admin/user-actions";
import { FormError, SavedToast, SaveButton } from "@/components/admin/form-bits";
import { Input } from "@/components/ui/input";
import { PERMISSIONS } from "@/lib/content/roles";

/** Admin → My account: your name, password and what your role lets you do. */
export function AccountPanel({ name, login, roleLabel, permissions }: { name: string; login: string; roleLabel: string; permissions: string[] }) {
  const [nameState, nameAction] = useFormState<FormState, FormData>(saveMyNameAction, {});
  const [pwState, pwAction] = useFormState<FormState, FormData>(changeMyPasswordAction, {});
  const pe = pwState.fieldErrors ?? {};

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form action={nameAction} noValidate className="rounded-2xl border border-gray-100 bg-surface p-6 shadow-soft">
        <h2 className="text-h3">Profile</h2>
        <div className="mt-5 space-y-5">
          <Input name="name" label="Name" defaultValue={name} placeholder="Your name" error={nameState.fieldErrors?.name} />
          <Input label="Email or username" value={login} readOnly disabled hint="Ask a Super Admin to change how you sign in" />
          <div>
            <p className="font-display text-sm font-semibold text-gray-800">Role</p>
            <p className="mt-1 text-sm text-gray-900">{roleLabel}</p>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {PERMISSIONS.filter((p) => permissions.includes(p.key)).map((p) => (
                <li key={p.key} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700" title={p.hint}>
                  {p.label}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <SaveButton label="Save name" />
          <SavedToast message={nameState.message} stamp={nameState} />
          <FormError message={nameState.error} />
        </div>
      </form>

      <form action={pwAction} noValidate className="rounded-2xl border border-gray-100 bg-surface p-6 shadow-soft">
        <h2 className="text-h3">Password</h2>
        <p className="mt-1 text-sm text-gray-500">Changing it signs you out on every other device.</p>
        <div className="mt-5 space-y-5">
          <Input name="current" type="password" autoComplete="current-password" label="Current password" error={pe.current} />
          <Input name="next" type="password" autoComplete="new-password" label="New password" hint="At least 10 characters" error={pe.next} />
          <Input name="confirm" type="password" autoComplete="new-password" label="Repeat new password" error={pe.confirm} />
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <SaveButton label="Change password" />
          <SavedToast message={pwState.message} stamp={pwState} />
          <FormError message={pwState.error} />
        </div>
      </form>
    </div>
  );
}
