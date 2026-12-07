import "server-only";

import type { Pool } from "pg";
import { query } from "@/lib/server/db";
import { DEFAULT_ROLES, PERMISSION_KEYS, SUPER_ADMIN, type Permission, type Role } from "@/lib/content/roles";

/** Admin roles (table admin_roles). Super Admin always has every permission, whatever is stored. */

export type RoleWithUsers = Role & { users: number };

type Row = { key: string; label: string; description: string; permissions: string[] };

const VALID = new Set<string>(PERMISSION_KEYS);

/** Stored permissions, cleaned up; Super Admin gets all of them. */
export function permissionsOf(key: string | null | undefined, stored: readonly string[] | null | undefined): Permission[] {
  if (key === SUPER_ADMIN) return [...PERMISSION_KEYS];
  return (stored ?? []).filter((p): p is Permission => VALID.has(p));
}

function fromRow(r: Row): Role {
  return { key: r.key, label: r.label, description: r.description, permissions: permissionsOf(r.key, r.permissions) };
}

/** Called once during database setup: the starting roles, if there are none yet. */
export async function seedRolesIfEmpty(pool: Pool) {
  const { rows } = await pool.query<{ n: number }>("SELECT count(*)::int AS n FROM admin_roles");
  if ((rows[0]?.n ?? 0) > 0) return;
  for (const [i, r] of DEFAULT_ROLES.entries()) {
    await pool.query(
      "INSERT INTO admin_roles (key, label, description, permissions, sort_order) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (key) DO NOTHING",
      [r.key, r.label, r.description, r.permissions, i],
    );
  }
}

export async function listRoles(): Promise<RoleWithUsers[]> {
  const { rows } = await query<Row & { users: number }>(
    `SELECT r.key, r.label, r.description, r.permissions,
            (SELECT count(*)::int FROM admin_users u WHERE u.role = r.key) AS users
       FROM admin_roles r
      ORDER BY (r.key = $1) DESC, r.sort_order, r.label`,
    [SUPER_ADMIN],
  );
  return rows.map((r) => ({ ...fromRow(r), users: r.users }));
}

export async function getRole(key: string): Promise<Role | null> {
  const { rows } = await query<Row>("SELECT key, label, description, permissions FROM admin_roles WHERE key = $1", [key]);
  return rows[0] ? fromRow(rows[0]) : null;
}

export async function roleLabelTaken(label: string, exceptKey: string) {
  const { rows } = await query("SELECT 1 FROM admin_roles WHERE lower(label) = lower($1) AND key <> $2", [label.trim(), exceptKey]);
  return rows.length > 0;
}

/** Creates a role; the key is made unique ("editor", "editor-2", …). Returns the key. */
export async function createRole(baseKey: string, input: Omit<Role, "key">) {
  const { rows } = await query<{ key: string }>("SELECT key FROM admin_roles WHERE key = $1 OR key LIKE $2", [baseKey, `${baseKey}-%`]);
  const taken = new Set(rows.map((r) => r.key));
  let key = baseKey;
  for (let i = 2; taken.has(key) || key === SUPER_ADMIN; i++) key = `${baseKey}-${i}`;
  await query(
    `INSERT INTO admin_roles (key, label, description, permissions, sort_order)
     VALUES ($1, $2, $3, $4, (SELECT COALESCE(max(sort_order), 0) + 1 FROM admin_roles))`,
    [key, input.label, input.description, input.permissions],
  );
  return key;
}

export async function updateRole(key: string, input: Omit<Role, "key">) {
  if (key === SUPER_ADMIN) return;
  await query("UPDATE admin_roles SET label = $2, description = $3, permissions = $4, updated_at = now() WHERE key = $1", [
    key,
    input.label,
    input.description,
    input.permissions,
  ]);
}

export async function deleteRole(key: string) {
  if (key === SUPER_ADMIN) return;
  await query("DELETE FROM admin_roles WHERE key = $1 AND NOT EXISTS (SELECT 1 FROM admin_users WHERE role = $1)", [key]);
}
