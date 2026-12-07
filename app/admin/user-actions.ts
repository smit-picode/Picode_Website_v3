"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { requireAdmin, startAdminSession } from "@/lib/server/auth";
import { roleFormSchema, roleKeyFrom, SUPER_ADMIN } from "@/lib/content/roles";
import { createRole, deleteRole, getRole, roleLabelTaken, updateRole } from "@/lib/server/roles";
import {
  changeOwnPassword,
  createUser,
  deleteUser,
  getUser,
  loginTaken,
  otherActiveSuperAdmins,
  renameUser,
  updateUser,
} from "@/lib/server/users";
import { requestPasswordReset, resetPasswordWithToken } from "@/lib/server/password-reset";
import { getClientIp, rateLimitShared } from "@/lib/server/rate-limit";
import type { FormState } from "@/app/admin/actions";

/**
 * Admin → Users & roles (the "users" permission), My account (everyone signed in), and the
 * signed-out "Forgot password" pages. Only Super Admins can create, change or remove Super Admins.
 */

const PASSWORD_MIN = 10;
const password = z.string().min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`).max(200, "That's too long");

const userSchema = z.object({
  id: z.string().max(64).optional().default(""),
  name: z.string().trim().max(80, "Keep it under 80 characters").default(""),
  login: z
    .string()
    .trim()
    .min(3, "Enter an email or username (at least 3 characters)")
    .max(120, "Keep it under 120 characters")
    .regex(/^[^\s]+$/, "No spaces"),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email").max(160)]).default(""),
  role: z.string().min(1, "Pick a role").max(40),
  active: z.preprocess((v) => v === "on" || v === "true", z.boolean()),
  password: z.string().max(200).optional().default(""),
});

function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

const ONLY_SUPER = "Only a Super Admin can do that to a Super Admin account.";

export async function saveUserAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin("users");
  const parsed = userSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { id, name, login, email, role, active, password: pw } = parsed.data;
  const iAmSuper = me.role === SUPER_ADMIN;

  if (!(await getRole(role))) return { fieldErrors: { role: "Pick a role" } };
  if (role === SUPER_ADMIN && !iAmSuper) return { fieldErrors: { role: "Only a Super Admin can give someone the Super Admin role" } };
  if (pw || !id) {
    const check = password.safeParse(pw);
    if (!check.success) return { fieldErrors: { password: check.error.issues[0]!.message } };
  }
  if (await loginTaken(login, id || undefined)) return { fieldErrors: { login: "Someone already signs in with this" } };

  if (!id) {
    await createUser({ login, name, email, role, password: pw });
    revalidatePath("/admin");
    return { ok: true, message: "User added. Share the password with them privately; they can change it under My account." };
  }

  const existing = await getUser(id);
  if (!existing) return { error: "That user no longer exists." };
  if (existing.role === SUPER_ADMIN && !iAmSuper) return { error: ONLY_SUPER };
  if (id === me.id && (role !== existing.role || !active)) {
    return { error: "You can't change your own role or switch yourself off. Ask a Super Admin." };
  }
  if (existing.role === SUPER_ADMIN && existing.active && (role !== SUPER_ADMIN || !active) && (await otherActiveSuperAdmins(id)) === 0) {
    return { error: "There must always be at least one active Super Admin." };
  }

  await updateUser(id, { login, name, email, role, active, password: pw || undefined });
  revalidatePath("/admin");
  return { ok: true, message: pw ? "Saved. The new password signed them out everywhere." : "Saved." };
}

export async function deleteUserAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const me = await requireAdmin("users");
  const target = await getUser(z.string().max(64).parse(id));
  if (!target) return { ok: true };
  if (target.id === me.id) return { ok: false, error: "You can't delete your own account." };
  if (target.role === SUPER_ADMIN && me.role !== SUPER_ADMIN) return { ok: false, error: ONLY_SUPER };
  if (target.role === SUPER_ADMIN && target.active && (await otherActiveSuperAdmins(target.id)) === 0) {
    return { ok: false, error: "There must always be at least one active Super Admin." };
  }
  await deleteUser(target.id);
  revalidatePath("/admin");
  return { ok: true };
}

/* ------------------------------- Roles ------------------------------ */

export type RoleSaveResult = { ok: true; key: string } | { ok: false; error: string; field?: "label" | "permissions" };

export async function saveRoleAction(input: unknown): Promise<RoleSaveResult> {
  await requireAdmin("users");
  const parsed = roleFormSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    return { ok: false, error: issue.message, field: issue.path[0] === "label" ? "label" : undefined };
  }
  const { key, label, description } = parsed.data;
  const permissions = [...new Set(parsed.data.permissions)];
  if (key === SUPER_ADMIN) return { ok: false, error: "The Super Admin role always has every permission and can't be changed." };
  if (key && !(await getRole(key))) return { ok: false, error: "That role no longer exists." };
  if (await roleLabelTaken(label, key)) return { ok: false, error: "Another role already has this name", field: "label" };

  const saved = key ? (await updateRole(key, { label, description, permissions }), key) : await createRole(roleKeyFrom(label), { label, description, permissions });
  revalidatePath("/admin", "layout");
  return { ok: true, key: saved };
}

export async function deleteRoleAction(key: unknown): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin("users");
  const k = z.string().max(40).parse(key);
  if (k === SUPER_ADMIN) return { ok: false, error: "The Super Admin role can't be deleted." };
  await deleteRole(k);
  if (await getRole(k)) return { ok: false, error: "People still have this role. Give them another role first." };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/* ---------------------------- My account ---------------------------- */

export async function saveMyNameAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const name = z.string().trim().max(80, "Keep it under 80 characters").safeParse(formData.get("name") ?? "");
  if (!name.success) return { fieldErrors: { name: name.error.issues[0]!.message } };
  await renameUser(me.id, name.data);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}

export async function changeMyPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireAdmin();
  const current = String(formData.get("current") ?? "");
  const next = password.safeParse(String(formData.get("next") ?? ""));
  if (!current) return { fieldErrors: { current: "Enter your current password" } };
  if (!next.success) return { fieldErrors: { next: next.error.issues[0]!.message } };
  if (next.data !== formData.get("confirm")) return { fieldErrors: { confirm: "The passwords don't match" } };

  const version = await changeOwnPassword(me.id, current, next.data);
  if (version === null) return { fieldErrors: { current: "That isn't your current password" } };
  // Other browsers are signed out; this one gets a fresh session.
  await startAdminSession({ id: me.id, sessionVersion: version });
  return { ok: true, message: "Password changed. You've been signed out on other devices." };
}

/* -------------------------- Forgot password -------------------------- */

const RESET_SENT =
  "If that account exists and has an email address, a reset link is on its way. It works once and expires in 30 minutes. Nothing arriving? Check spam, or ask a Super Admin to reset your password.";

export async function requestPasswordResetAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const identifier = z.string().trim().min(1).max(160).safeParse(formData.get("identifier") ?? "");
  if (!identifier.success) return { fieldErrors: { identifier: "Enter your email or username" } };

  const limit = await rateLimitShared(`admin-reset:${getClientIp(headers())}`, { limit: 5, windowMs: 15 * 60_000 });
  if (!limit.success) return { error: "Too many requests. Please wait 15 minutes and try again." };

  // Same answer and roughly the same time whether or not the account exists.
  const started = Date.now();
  await requestPasswordReset(identifier.data);
  const wait = 1500 - (Date.now() - started);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  return { ok: true, message: RESET_SENT };
}

export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const limit = await rateLimitShared(`admin-reset-use:${getClientIp(headers())}`, { limit: 10, windowMs: 15 * 60_000 });
  if (!limit.success) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  const token = String(formData.get("token") ?? "");
  const next = password.safeParse(String(formData.get("next") ?? ""));
  if (!next.success) return { fieldErrors: { next: next.error.issues[0]!.message } };
  if (next.data !== formData.get("confirm")) return { fieldErrors: { confirm: "The passwords don't match" } };

  if (!(await resetPasswordWithToken(token, next.data))) {
    return { error: "This reset link has expired or was already used. Ask for a new one." };
  }
  return { ok: true, message: "Password changed. You can sign in with it now." };
}
