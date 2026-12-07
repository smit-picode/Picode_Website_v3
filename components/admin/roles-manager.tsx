"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, KeyRound, Loader2, Lock, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { deleteRoleAction, saveRoleAction } from "@/app/admin/user-actions";
import { FormError } from "@/components/admin/form-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PERMISSIONS, SUPER_ADMIN, type Permission } from "@/lib/content/roles";
import { cn } from "@/lib/utils";

type RoleRow = { key: string; label: string; description: string; permissions: Permission[]; users: number };

/** Admin → Users & roles → Roles: what each role can open, editable (Super Admin is fixed). */
export function RolesManager({ roles }: { roles: RoleRow[] }) {
  const [editing, setEditing] = useState<RoleRow | "new" | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button leftIcon={<Plus className="size-4" aria-hidden />} onClick={() => setEditing("new")}>
          Add role
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {editing && (
          <motion.div key={editing === "new" ? "new" : editing.key} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <RoleForm
              role={editing === "new" ? null : editing}
              onClose={() => setEditing(null)}
              onSaved={() => {
                setEditing(null);
                router.refresh();
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {error && <FormError message={error} />}

      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-surface shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-400">
                <th className="px-6 py-3 font-semibold">Role</th>
                {PERMISSIONS.map((p) => (
                  <th key={p.key} className="px-2 py-3 text-center font-semibold" title={p.hint}>
                    {p.label}
                  </th>
                ))}
                <th className="px-6 py-3" aria-label="Actions" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {roles.map((r) => {
                const locked = r.key === SUPER_ADMIN;
                return (
                  <tr key={r.key} className="align-top">
                    <td className="px-6 py-4">
                      <p className="flex items-center gap-2 font-semibold text-gray-900">
                        {locked && <KeyRound className="size-3.5 text-primary-strong" aria-hidden />}
                        {r.label}
                      </p>
                      {r.description && <p className="mt-0.5 max-w-xs text-xs text-gray-500">{r.description}</p>}
                      <p className="mt-1 text-xs text-gray-400">{r.users === 1 ? "1 person" : `${r.users} people`}</p>
                      {confirm === r.key && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-danger/10 p-2.5 text-xs text-danger">
                          Delete the {r.label} role?
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() =>
                              startTransition(async () => {
                                const res = await deleteRoleAction(r.key);
                                setConfirm(null);
                                setError(res.ok ? null : (res.error ?? "Couldn't delete that role."));
                                router.refresh();
                              })
                            }
                            className="rounded-full bg-danger px-2.5 py-0.5 font-semibold text-white"
                          >
                            Delete
                          </button>
                          <button type="button" onClick={() => setConfirm(null)} className="font-medium">
                            Cancel
                          </button>
                        </div>
                      )}
                    </td>
                    {PERMISSIONS.map((p) => (
                      <td key={p.key} className="px-2 py-4 text-center">
                        {r.permissions.includes(p.key) ? (
                          <Check className="mx-auto size-4 text-success" aria-label="Yes" />
                        ) : (
                          <span className="text-gray-300" aria-label="No">
                            –
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="px-6 py-4">
                      {locked ? (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-gray-400" title="Super Admin always has every permission">
                          <Lock className="size-3.5" aria-hidden /> Fixed
                        </span>
                      ) : (
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditing(r)}
                            aria-label={`Edit ${r.label}`}
                            className="inline-flex size-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-900"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => (r.users ? setError(`${r.users === 1 ? "1 person has" : `${r.users} people have`} the ${r.label} role. Give them another role first.`) : setConfirm(r.key))}
                            aria-label={`Delete ${r.label}`}
                            className="inline-flex size-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition-colors hover:border-danger/40 hover:text-danger"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <p className="text-xs text-gray-500">
        Everyone can open the overview and their own account. Changes apply straight away, including for people who are signed in.
      </p>
    </div>
  );
}

function RoleForm({ role, onClose, onSaved }: { role: RoleRow | null; onClose: () => void; onSaved: () => void }) {
  const [label, setLabel] = useState(role?.label ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [perms, setPerms] = useState<Permission[]>(role?.permissions ?? []);
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const toggle = (p: Permission) => setPerms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  const save = () =>
    startTransition(async () => {
      const res = await saveRoleAction({ key: role?.key ?? "", label, description, permissions: perms });
      if (res.ok) onSaved();
      else setError({ text: res.error, field: res.field });
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      noValidate
      className="rounded-2xl border border-primary/30 bg-surface p-6 shadow-float sm:p-8"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-h3">{role ? `Edit ${role.label}` : "New role"}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="inline-flex size-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900">
          <X className="size-4" />
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Name" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Content writer" error={error?.field === "label" ? error.text : undefined} />
        <Input label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this role is for" />
      </div>

      <fieldset className="mt-6">
        <legend className="font-display text-sm font-semibold text-gray-800">Can open</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PERMISSIONS.map((p) => {
            const on = perms.includes(p.key);
            return (
              <label
                key={p.key}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-xl border p-3 text-sm transition-colors",
                  on ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-gray-200 hover:border-gray-300",
                )}
              >
                <input type="checkbox" checked={on} onChange={() => toggle(p.key)} className="mt-0.5 size-4 shrink-0 rounded border-gray-300 accent-[rgb(45_212_191)]" />
                <span>
                  <span className="block font-semibold text-gray-900">{p.label}</span>
                  <span className="mt-0.5 block text-xs text-gray-500">{p.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
        {perms.length === 0 && <p className="mt-2 text-xs text-gray-500">With nothing ticked, people with this role only see the overview and their account.</p>}
      </fieldset>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending} leftIcon={pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}>
          {pending ? "Saving…" : role ? "Save role" : "Add role"}
        </Button>
        {error && !error.field && <FormError message={error.text} />}
      </div>
    </form>
  );
}
