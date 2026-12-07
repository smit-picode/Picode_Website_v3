import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, createSessionToken, verifySessionToken } from "@/lib/auth/session";
import type { Permission } from "@/lib/content/roles";
import { checkCredentials, getUser, type AdminUser } from "@/lib/server/users";

export { checkCredentials };
export type { AdminUser };

export async function startAdminSession(user: Pick<AdminUser, "id" | "sessionVersion">) {
  const token = await createSessionToken(user.id, user.sessionVersion);
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function endAdminSession() {
  cookies().delete(SESSION_COOKIE);
}

/**
 * The signed-in admin user, or null. The cookie only says who signed in; the account is read
 * from the database on every request, so switching a user off, deleting them or resetting their
 * password ends their sessions, and role changes apply straight away.
 */
export const getAdminUser = cache(async (): Promise<AdminUser | null> => {
  const session = await verifySessionToken(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await getUser(session.sub);
  if (!user || !user.active || user.sessionVersion !== session.v) return null;
  return user;
});

/** For route handlers (downloads): the user when they have this permission, otherwise null. */
export async function adminWith(permission: Permission) {
  const user = await getAdminUser();
  return user && user.permissions.includes(permission) ? user : null;
}

/**
 * Use at the top of every admin page and server action (defence in depth): signed in, and —
 * when a permission is given — allowed to use that part of the admin.
 */
export async function requireAdmin(permission?: Permission) {
  const user = await getAdminUser();
  // The cookie may still be valid while the account isn't (deleted, switched off, new password):
  // /admin/logout clears it, otherwise the login page would bounce straight back here.
  if (!user) redirect("/admin/logout");
  if (permission && !user.permissions.includes(permission)) redirect("/admin?denied=1");
  return user;
}
