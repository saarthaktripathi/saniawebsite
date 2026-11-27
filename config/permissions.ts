/**
 * Role-based access control. Deny by default: an action is allowed only when one of the user's
 * roles grants the permission. Grants live in code so changes are reviewed like any other code.
 *
 * Enquiry visibility is ALSO resource-scoped (lib/auth/authorize.ts):
 * - `enquiry.read` covers only departments the user is a member of;
 * - `enquiry.read.all` covers every non-restricted department;
 * - restricted queues (payroll, privacy) additionally require `enquiry.read.restricted` AND
 *   membership of that department — no role sees payroll enquiries by default.
 */
export const PERMISSIONS = {
  "dashboard.view": "View the admin dashboard",
  "enquiry.read": "View enquiries in own departments",
  "enquiry.read.all": "View enquiries in all non-restricted departments",
  "enquiry.read.restricted": "View enquiries in restricted departments the user belongs to",
  "enquiry.update": "Update enquiry status, priority, notes and follow-ups",
  "enquiry.assign": "Assign enquiries and hand off between departments",
  "enquiry.export": "Export enquiry lists",
  "enquiry.referral": "Create cross-vertical referrals",
  "partnership.review": "Move partnership applications through review stages",
  "partnership.decide": "Approve or decline partnership applications",
  "content.edit": "Create and edit content drafts",
  "content.submit": "Submit content drafts for review",
  "content.publish": "Publish reviewed content",
  "content.publish.sensitive": "Publish legal and corporate-information content",
  "files.upload": "Upload CMS images",
  "registry.locations.edit": "Edit the city and office registry",
  "registry.locations.verify": "Verify, publish or suspend locations and offices",
  "registry.contacts.edit": "Edit the contact directory",
  "registry.contacts.verify": "Verify and publish contact directory entries",
  "registry.platforms.edit": "Edit the platform registry",
  "registry.platforms.verify": "Verify platform URLs and release status",
  "registry.social.edit": "Edit the social registry",
  "registry.social.verify": "Verify and publish social accounts",
  "departments.manage": "Manage department owners, members and SLAs",
  "users.manage": "Create, disable and edit admin users",
  "roles.assign": "Assign roles (except Super Admin)",
  "roles.assign.super": "Assign the Super Admin role",
  "privacy.manage": "Handle privacy requests and grievances",
  "audit.read": "Read audit logs",
  "notifications.read": "View notification queue and delivery logs",
  "notifications.retry": "Retry failed notifications",
  "settings.manage": "Change system configuration",
  "ai.use": "Request AI-assisted suggestions on enquiries",
} as const;

export type Permission = keyof typeof PERMISSIONS;

export const ROLES = {
  SUPER_ADMIN: { name: "Super Admin", description: "Full access including Super Admin role grants." },
  ADMIN: { name: "Admin", description: "Administration without payroll records or Super Admin grants." },
  CONTENT_MANAGER: { name: "Content Manager", description: "Drafts and submits website content. No CRM access." },
  RECRUITMENT_MANAGER: { name: "Recruitment Manager", description: "Works recruitment-related queues." },
  PAYROLL_MANAGER: { name: "Payroll Manager", description: "Works the restricted payroll queue only." },
  PARTNERSHIPS_MANAGER: { name: "Partnerships Manager", description: "Reviews partnership and franchise applications." },
  OPERATIONS_MANAGER: { name: "Operations Manager", description: "Oversees queues, routing, locations and contacts." },
  SUPPORT_AGENT: { name: "Support Agent", description: "Works support and general enquiry queues." },
  AUDITOR: { name: "Read-only Auditor", description: "Read-only access to audit logs and non-restricted records." },
} as const;

export type RoleKey = keyof typeof ROLES;

const ALL = Object.keys(PERMISSIONS) as Permission[];

const ROLE_GRANTS: Record<RoleKey, readonly Permission[]> = {
  SUPER_ADMIN: ALL,
  ADMIN: ALL.filter((p) => p !== "roles.assign.super" && p !== "enquiry.read.restricted"),
  CONTENT_MANAGER: ["dashboard.view", "content.edit", "content.submit", "files.upload", "registry.social.edit"],
  RECRUITMENT_MANAGER: ["dashboard.view", "enquiry.read", "enquiry.update", "enquiry.assign", "enquiry.referral"],
  PAYROLL_MANAGER: ["dashboard.view", "enquiry.read", "enquiry.read.restricted", "enquiry.update", "enquiry.assign"],
  PARTNERSHIPS_MANAGER: [
    "dashboard.view",
    "enquiry.read",
    "enquiry.update",
    "enquiry.assign",
    "enquiry.referral",
    "partnership.review",
    "partnership.decide",
  ],
  OPERATIONS_MANAGER: [
    "dashboard.view",
    "enquiry.read",
    "enquiry.read.all",
    "enquiry.update",
    "enquiry.assign",
    "enquiry.export",
    "enquiry.referral",
    "registry.locations.edit",
    "registry.locations.verify",
    "registry.contacts.edit",
    "registry.contacts.verify",
    "departments.manage",
    "notifications.read",
    "notifications.retry",
  ],
  SUPPORT_AGENT: ["dashboard.view", "enquiry.read", "enquiry.update"],
  AUDITOR: ["dashboard.view", "enquiry.read.all", "audit.read", "notifications.read"],
};

export function permissionsFor(roles: readonly string[]): Set<Permission> {
  const out = new Set<Permission>();
  for (const r of roles) {
    const grants = ROLE_GRANTS[r as RoleKey];
    if (grants) for (const p of grants) out.add(p);
  }
  return out;
}

export function hasPermission(roles: readonly string[], permission: Permission): boolean {
  return permissionsFor(roles).has(permission);
}

export function isRoleKey(value: string): value is RoleKey {
  return Object.hasOwn(ROLES, value);
}

/** Paths whose content changes need `content.publish.sensitive` (legal and corporate facts). */
export const SENSITIVE_CONTENT_PREFIXES = ["/privacy", "/terms-of-use", "/grievance", "/security", "/corporate-information", "/leadership", "/company-profile"];

export function isSensitiveContentPath(path: string): boolean {
  return SENSITIVE_CONTENT_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
}
