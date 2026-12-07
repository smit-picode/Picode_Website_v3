import "server-only";

import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { query } from "@/lib/server/db";
import type { Permission } from "@/lib/content/roles";
import { permissionsOf } from "@/lib/server/roles";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number) => Promise<Buffer>;

/** Admin users (Admin → Users). Passwords are stored as `scrypt.<salt>.<hash>` (base64url). */
export type AdminUser = {
  id: string;
  login: string;
  name: string;
  /** Recovery address for "Forgot password" (empty = the login, when it's an email). */
  email: string;
  role: string;
  roleLabel: string;
  permissions: Permission[];
  active: boolean;
  sessionVersion: number;
  createdAt: string;
  lastLoginAt: string | null;
};

type Row = {
  id: string;
  login: string;
  name: string;
  email: string;
  role: string;
  role_label: string | null;
  role_permissions: string[] | null;
  active: boolean;
  session_version: number;
  created_at: Date;
  last_login_at: Date | null;
};

const COLUMNS = `u.id, u.login, u.name, u.email, u.role, r.label AS role_label, r.permissions AS role_permissions,
  u.active, u.session_version, u.created_at, u.last_login_at`;
const FROM = "admin_users u LEFT JOIN admin_roles r ON r.key = u.role";

function fromRow(r: Row): AdminUser {
  return {
    id: r.id,
    login: r.login,
    name: r.name,
    email: r.email,
    role: r.role,
    roleLabel: r.role_label ?? r.role,
    // A user whose role was removed has no permissions until they get a new one.
    permissions: r.role_label === null ? [] : permissionsOf(r.role, r.role_permissions),
    active: r.active,
    sessionVersion: r.session_version,
    createdAt: new Date(r.created_at).toISOString(),
    lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
  };
}

export const normalizeLogin = (login: string) => login.trim().toLowerCase();

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Where "Forgot password" emails go: the recovery email, else the login when it's an email. */
export function recoveryAddress(u: Pick<AdminUser, "email" | "login">) {
  if (u.email) return u.email;
  return looksLikeEmail(u.login) ? u.login : "";
}

/* ------------------------------ Passwords ------------------------------ */

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt.${salt.toString("base64url")}.${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algo, saltB64, hashB64] = stored.split(".");
  if (algo !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64url");
  const actual = await scrypt(password, Buffer.from(saltB64, "base64url"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Checked when the login doesn't exist, so a wrong username takes as long as a wrong password. */
let dummyHash: Promise<string> | null = null;

/* -------------------------------- Reads -------------------------------- */

export async function listUsers(): Promise<AdminUser[]> {
  const { rows } = await query<Row>(`SELECT ${COLUMNS} FROM ${FROM} ORDER BY u.created_at, u.login`);
  return rows.map(fromRow);
}

export async function getUser(id: string): Promise<AdminUser | null> {
  const { rows } = await query<Row>(`SELECT ${COLUMNS} FROM ${FROM} WHERE u.id = $1`, [id]);
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function loginTaken(login: string, exceptId?: string) {
  const { rows } = await query("SELECT 1 FROM admin_users WHERE login = $1 AND id <> $2", [normalizeLogin(login), exceptId ?? ""]);
  return rows.length > 0;
}

/** An active user by login or recovery email (for "Forgot password"). */
export async function findUserForReset(identifier: string): Promise<AdminUser | null> {
  const key = normalizeLogin(identifier);
  const { rows } = await query<Row>(
    `SELECT ${COLUMNS} FROM ${FROM} WHERE u.active AND (u.login = $1 OR lower(u.email) = $1) ORDER BY (u.login = $1) DESC LIMIT 1`,
    [key],
  );
  return rows[0] ? fromRow(rows[0]) : null;
}

/** Active Super Admins other than `exceptId` (there must always be at least one). */
export async function otherActiveSuperAdmins(exceptId: string) {
  const { rows } = await query<{ n: number }>(
    "SELECT count(*)::int AS n FROM admin_users WHERE role = 'superAdmin' AND active AND id <> $1",
    [exceptId],
  );
  return rows[0]?.n ?? 0;
}

/* ------------------------------- Sign in ------------------------------- */

/**
 * Returns the user when the login and password match an active account.
 *
 * First sign-in after the switch to database users: while there are no users yet, the old
 * ADMIN_EMAIL / ADMIN_PASSWORD_HASH from the environment still work once, and that account is
 * saved as the first Super Admin. After that the environment values are no longer used.
 */
export async function checkCredentials(login: string, password: string): Promise<AdminUser | null> {
  const key = normalizeLogin(login);
  await bootstrapFromEnv();

  const { rows } = await query<Row & { password_hash: string }>(
    `SELECT ${COLUMNS}, u.password_hash FROM ${FROM} WHERE u.login = $1`,
    [key],
  );
  const row = rows[0];
  dummyHash ??= hashPassword(randomBytes(12).toString("hex"));
  const ok = await verifyPassword(password, row?.password_hash ?? (await dummyHash));
  if (!row || !ok || !row.active) return null;

  await query("UPDATE admin_users SET last_login_at = now() WHERE id = $1", [row.id]);
  return fromRow(row);
}

async function bootstrapFromEnv() {
  const login = process.env.ADMIN_EMAIL?.trim();
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (!login || !hash) return;
  const { rows } = await query<{ n: number }>("SELECT count(*)::int AS n FROM admin_users");
  if ((rows[0]?.n ?? 0) > 0) return;
  await query(
    `INSERT INTO admin_users (id, login, name, role, password_hash) VALUES ($1, $2, $3, 'superAdmin', $4)
     ON CONFLICT (login) DO NOTHING`,
    [randomUUID(), normalizeLogin(login), "", hash],
  );
  console.info("[users] Created the first Super Admin from ADMIN_EMAIL / ADMIN_PASSWORD_HASH.");
}

/* -------------------------------- Writes ------------------------------- */

export async function createUser(input: { login: string; name: string; email: string; role: string; password: string }) {
  const id = randomUUID();
  await query("INSERT INTO admin_users (id, login, name, email, role, password_hash) VALUES ($1, $2, $3, $4, $5, $6)", [
    id,
    normalizeLogin(input.login),
    input.name.trim(),
    input.email.trim().toLowerCase(),
    input.role,
    await hashPassword(input.password),
  ]);
  return id;
}

/**
 * Updates a user. A new password or switching the account off signs that user out everywhere
 * (their session version goes up); a role change applies on their next click.
 */
export async function updateUser(
  id: string,
  input: { login: string; name: string; email: string; role: string; active: boolean; password?: string },
) {
  const hash = input.password ? await hashPassword(input.password) : null;
  await query(
    `UPDATE admin_users SET
       login = $2, name = $3, role = $4, active = $5,
       password_hash = COALESCE($6, password_hash),
       session_version = session_version + CASE WHEN $6::text IS NOT NULL OR (active AND NOT $5) THEN 1 ELSE 0 END,
       email = $7,
       updated_at = now()
     WHERE id = $1`,
    [id, normalizeLogin(input.login), input.name.trim(), input.role, input.active, hash, input.email.trim().toLowerCase()],
  );
}

export async function deleteUser(id: string) {
  await query("DELETE FROM admin_users WHERE id = $1", [id]);
}

/** My account: change my own name. */
export async function renameUser(id: string, name: string) {
  await query("UPDATE admin_users SET name = $2, updated_at = now() WHERE id = $1", [id, name.trim()]);
}

/** "Forgot password" link used: set the new password and sign the user out everywhere. */
export async function setPasswordFromReset(id: string, next: string) {
  await query(
    "UPDATE admin_users SET password_hash = $2, session_version = session_version + 1, updated_at = now() WHERE id = $1",
    [id, await hashPassword(next)],
  );
}

/** My account: change my own password after checking the current one. Returns the new session version. */
export async function changeOwnPassword(id: string, current: string, next: string): Promise<number | null> {
  const { rows } = await query<{ password_hash: string }>("SELECT password_hash FROM admin_users WHERE id = $1", [id]);
  if (!rows[0] || !(await verifyPassword(current, rows[0].password_hash))) return null;
  const { rows: updated } = await query<{ session_version: number }>(
    `UPDATE admin_users SET password_hash = $2, session_version = session_version + 1, updated_at = now()
     WHERE id = $1 RETURNING session_version`,
    [id, await hashPassword(next)],
  );
  return updated[0]?.session_version ?? null;
}
