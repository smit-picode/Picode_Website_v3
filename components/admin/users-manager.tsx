"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useFormState } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { KeyRound, Pencil, Plus, Trash2, X } from "lucide-react";
import { type FormState } from "@/app/admin/actions";
import { deleteUserAction, saveUserAction } from "@/app/admin/user-actions";
import { FormError, SavedToast, SaveButton } from "@/components/admin/form-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SUPER_ADMIN } from "@/lib/content/roles";
import { cn } from "@/lib/utils";

export type UserRow = {
  id: string;
  login: string;
  name: string;
  email: string;
  role: string;
  roleLabel: string;
  active: boolean;
  lastLogin: string | null;
};
type RoleOption = { key: string; label: string; description: string };

export function UsersManager({ users, roles, meId, isSuper }: { users: UserRow[]; roles: RoleOption[]; meId: string; isSuper: boolean }) {
  const [editing, setEditing] = useState<UserRow | "new" | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Only Super Admins can change Super Admin accounts.
  const canTouch = (u: UserRow) => isSuper || u.role !== SUPER_ADMIN;

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button leftIcon={<Plus className="size-4" aria-hidden />} onClick={() => setEditing("new")}>
          Add user
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {editing && (
          <motion.div key={editing === "new" ? "new" : editing.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <UserForm
              user={editing === "new" ? null : editing}
              roles={isSuper ? roles : roles.filter((r) => r.key !== SUPER_ADMIN)}
              isMe={editing !== "new" && editing.id === meId}
              onClose={() => setEditing(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {error && <FormError message={error} />}

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-surface shadow-soft">
        <ul className="divide-y divide-gray-100">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-4 p-4 sm:px-6">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-primary font-display text-sm font-bold uppercase text-white">
                {(u.name || u.login).charAt(0)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold text-gray-900">{u.name || u.login}</span>
                  {u.id === meId && <span className="rounded-full bg-primary/10 px-2 py-px text-[0.6875rem] font-semibold text-primary-strong">You</span>}
                  {!u.active && <span className="rounded-full bg-gray-200/80 px-2 py-px text-[0.6875rem] font-semibold text-gray-500">Switched off</span>}
                </p>
                <p className="truncate text-sm text-gray-500">
                  {u.name ? `${u.login} · ` : ""}
                  {u.lastLogin ? `Last signed in ${u.lastLogin}` : "Never signed in"}
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold",
                  u.role === SUPER_ADMIN ? "bg-gradient-primary text-white" : "bg-gray-100 text-gray-700",
                )}
              >
                {u.roleLabel}
              </span>
              {canTouch(u) && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing(u)}
                    aria-label={`Edit ${u.name || u.login}`}
                    className="inline-flex size-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
                  >
                    <Pencil className="size-4" />
                  </button>
                  {u.id !== meId && (
                    <button
                      type="button"
                      onClick={() => setConfirmId(u.id)}
                      aria-label={`Delete ${u.name || u.login}`}
                      className="inline-flex size-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition-colors hover:border-danger/40 hover:text-danger"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              )}
              {confirmId === u.id && (
                <div className="flex w-full flex-wrap items-center gap-3 rounded-xl bg-danger/10 p-3 text-sm text-danger">
                  Delete {u.name || u.login}? They won&apos;t be able to sign in any more.
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const r = await deleteUserAction(u.id);
                        setConfirmId(null);
                        setError(r.ok ? null : (r.error ?? "Couldn't delete that user."));
                      })
                    }
                    className="rounded-full bg-danger px-3 py-1 text-xs font-semibold text-white"
                  >
                    Delete
                  </button>
                  <button type="button" onClick={() => setConfirmId(null)} className="text-xs font-medium">
                    Cancel
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function UserForm({ user, roles, isMe, onClose }: { user: UserRow | null; roles: RoleOption[]; isMe: boolean; onClose: () => void }) {
  const [state, action] = useFormState<FormState, FormData>(saveUserAction, {});
  const [role, setRole] = useState<string>(user?.role ?? roles.find((r) => r.key !== SUPER_ADMIN)?.key ?? "");
  const e = state.fieldErrors ?? {};

  useEffect(() => {
    if (!state.ok) return;
    const t = window.setTimeout(onClose, 1400);
    return () => window.clearTimeout(t);
  }, [state, onClose]);

  return (
    <form action={action} noValidate className="rounded-2xl border border-primary/30 bg-surface p-6 shadow-float sm:p-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-h3">{user ? `Edit ${user.name || user.login}` : "New user"}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="inline-flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900">
          <X className="size-4" />
        </button>
      </div>

      <input type="hidden" name="id" value={user?.id ?? ""} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input name="name" label="Name" placeholder="e.g. Priya Sharma" defaultValue={user?.name} error={e.name} />
        <Input
          name="login"
          label="Email or username"
          placeholder="priya@picode.in"
          autoComplete="off"
          defaultValue={user?.login}
          error={e.login}
          hint="What they type to sign in"
        />
        <Input
          name="email"
          type="email"
          label="Recovery email (optional)"
          placeholder="Only needed when they sign in with a username"
          autoComplete="off"
          defaultValue={user?.email}
          error={e.email}
          hint="Where “Forgot password” links go. Empty = the sign-in email above"
        />
        <Input
          name="password"
          type="password"
          autoComplete="new-password"
          label={user ? "New password (optional)" : "Password"}
          placeholder={user ? "Leave empty to keep it" : "At least 10 characters"}
          error={e.password}
          hint={user ? "Setting one signs them out on every device" : "Share it with them privately; they can change it under My account"}
        />
        <label className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 text-sm sm:col-span-2">
          <input type="checkbox" name="active" defaultChecked={user?.active ?? true} disabled={isMe} className="size-4 rounded border-gray-300 accent-[rgb(45_212_191)]" />
          {isMe && <input type="hidden" name="active" value="on" />}
          <span>
            <span className="block font-semibold text-gray-900">Can sign in</span>
            <span className="block text-xs text-gray-500">Switch off to block access without deleting the account</span>
          </span>
        </label>
      </div>

      <fieldset className="mt-6" disabled={isMe}>
        <legend className="font-display text-sm font-semibold text-gray-800">Role</legend>
        <p className="mt-1 text-xs text-gray-500">
          {isMe ? "You can't change your own role. " : ""}
          <Link href="/admin?tab=users&view=roles" className="font-medium text-primary-strong hover:underline">
            See or edit what each role can do
          </Link>
        </p>
        {isMe && <input type="hidden" name="role" value={role} />}
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((r) => (
            <label
              key={r.key}
              className={cn(
                "cursor-pointer rounded-xl border p-3 text-sm transition-colors",
                role === r.key ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-gray-200 hover:border-gray-300",
                isMe && "cursor-not-allowed opacity-70",
              )}
            >
              <input type="radio" name={isMe ? undefined : "role"} value={r.key} checked={role === r.key} onChange={() => setRole(r.key)} className="sr-only" />
              <span className="flex items-center gap-2 font-semibold text-gray-900">
                {r.key === SUPER_ADMIN && <KeyRound className="size-3.5 text-primary-strong" aria-hidden />}
                {r.label}
              </span>
              {r.description && <span className="mt-0.5 block text-xs text-gray-500">{r.description}</span>}
            </label>
          ))}
        </div>
        {e.role && <p className="mt-1 text-xs font-medium text-danger">{e.role}</p>}
      </fieldset>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <SaveButton label={user ? "Save user" : "Add user"} />
        <SavedToast message={state.message} stamp={state} />
        <FormError message={state.error} />
      </div>
    </form>
  );
}
