import type { Permission } from "./permissions";

/** Admin navigation; an item shows when the user holds ANY listed permission (empty = everyone). */
export const ADMIN_NAV: { label: string; href: string; any: Permission[] }[] = [
  { label: "Dashboard", href: "/admin", any: ["dashboard.view"] },
  { label: "Enquiries (CRM)", href: "/admin/enquiries", any: ["enquiry.read", "enquiry.read.all", "enquiry.read.restricted"] },
  { label: "Partnership applications", href: "/admin/applications", any: ["partnership.review"] },
  { label: "Verticals", href: "/admin/verticals", any: ["content.edit", "departments.manage"] },
  { label: "Pages & SEO", href: "/admin/content", any: ["content.edit"] },
  { label: "FAQs", href: "/admin/content/faqs", any: ["content.edit"] },
  { label: "Insights", href: "/admin/content/insights", any: ["content.edit"] },
  { label: "Locations & offices", href: "/admin/registry/locations", any: ["registry.locations.edit"] },
  { label: "Contact directory", href: "/admin/registry/contacts", any: ["registry.contacts.edit"] },
  { label: "Platforms", href: "/admin/registry/platforms", any: ["registry.platforms.edit"] },
  { label: "Social accounts", href: "/admin/registry/social", any: ["registry.social.edit"] },
  { label: "Departments", href: "/admin/departments", any: ["departments.manage"] },
  { label: "Users & roles", href: "/admin/users", any: ["users.manage"] },
  { label: "Privacy requests", href: "/admin/privacy", any: ["privacy.manage"] },
  { label: "Notifications", href: "/admin/notifications", any: ["notifications.read"] },
  { label: "Audit log", href: "/admin/audit", any: ["audit.read"] },
  { label: "System settings", href: "/admin/settings", any: ["settings.manage"] },
  { label: "My security", href: "/admin/security", any: [] },
];

