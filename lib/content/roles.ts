import { z } from "zod";

/**
 * Admin roles and what each one can open. Roles are stored in the database and edited in
 * Admin → Users & roles → Roles; the permissions below are the building blocks. The server
 * checks them on every admin page, action and download, and the sidebar only lists what the
 * signed-in user can open.
 */

export const PERMISSIONS = [
  { key: "inquiries", label: "Inquiries", hint: "Project briefs and messages from the contact form, CSV export." },
  { key: "careers", label: "Careers", hint: "Job posts, applications and resumes, the careers page." },
  { key: "pages", label: "Website pages", hint: "Home, About, Services, Contact, legal pages, navigation, offices, case studies, SEO." },
  { key: "blog", label: "Blog", hint: "Articles and the blog page." },
  { key: "social", label: "Social posts", hint: "LinkedIn posts and carousels." },
  { key: "settings", label: "Settings", hint: "Email (SMTP), website modules, refresh, backup & restore." },
  { key: "users", label: "Users & roles", hint: "Add people, reset passwords, edit roles. Only Super Admins can manage Super Admins." },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["key"];
export const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key) as [Permission, ...Permission[]];

/** The one role that always has every permission and can't be edited or deleted. */
export const SUPER_ADMIN = "superAdmin";

export type Role = { key: string; label: string; description: string; permissions: Permission[] };

/** Roles created the first time the database is set up; all but Super Admin can be changed later. */
export const DEFAULT_ROLES: Role[] = [
  { key: SUPER_ADMIN, label: "Super Admin", description: "Everything, including managing users and roles.", permissions: [...PERMISSION_KEYS] },
  { key: "admin", label: "Admin", description: "Everything except managing users.", permissions: ["inquiries", "careers", "pages", "blog", "social", "settings"] },
  { key: "developer", label: "Developer", description: "Website content and technical settings. No inquiries or applicants' personal data.", permissions: ["pages", "blog", "settings"] },
  { key: "hr", label: "HR", description: "Job posts, applications and resumes.", permissions: ["careers"] },
  { key: "marketing", label: "Marketing", description: "Website pages, blog and social posts.", permissions: ["pages", "blog", "social"] },
  { key: "sales", label: "Sales", description: "Inquiries from the contact form.", permissions: ["inquiries"] },
];

export const roleFormSchema = z.object({
  key: z.string().max(40).optional().default(""),
  label: z.string().trim().min(2, "Give the role a name").max(40, "Keep it under 40 characters"),
  description: z.string().trim().max(160, "Keep it under 160 characters").default(""),
  permissions: z.array(z.enum(PERMISSION_KEYS)).max(PERMISSION_KEYS.length),
});

/** A stable key for a new role, from its name ("Content writer" → "content-writer"). */
export function roleKeyFrom(label: string) {
  return (
    label
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "role"
  );
}

/**
 * Which permission each admin section (`/admin?tab=…`) needs. `null` = every signed-in user
 * (the overview and their own account).
 */
export const TAB_PERMISSION: Record<string, Permission | null> = {
  overview: null,
  account: null,
  inquiries: "inquiries",
  applications: "careers",
  careers: "careers",
  home: "pages",
  about: "pages",
  services: "pages",
  "case-studies": "pages",
  contact: "pages",
  legal: "pages",
  navigation: "pages",
  assistant: "pages",
  offices: "pages",
  settings: "pages",
  blog: "blog",
  social: "social",
  preferences: "settings",
  users: "users",
};

export function canOpenTab(permissions: readonly string[], tab: string) {
  const need = TAB_PERMISSION[tab];
  return need === undefined ? false : need === null || permissions.includes(need);
}

/** Admin sections someone with these permissions can open. */
export function tabsFor(permissions: readonly string[]) {
  return Object.keys(TAB_PERMISSION).filter((t) => canOpenTab(permissions, t));
}

/** Page-content and SEO keys belong to their section: the blog page to Blog, careers to Careers, the rest to Website pages. */
export function permissionForPage(key: string): Permission {
  return key === "blog" ? "blog" : key === "careers" ? "careers" : "pages";
}
