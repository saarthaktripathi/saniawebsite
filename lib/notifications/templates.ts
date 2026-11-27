import { DEPARTMENTS, type DepartmentKey } from "@/config/departments";
import { siteUrl } from "@/lib/site";

/**
 * Plain-text transactional emails. Content is deliberately minimal: references and next steps,
 * never the submitted form contents (data minimisation, and avoids echoing attacker text).
 * Copy must be approved before EMAIL_PROVIDER=smtp is enabled in production (DEV-054).
 */
export function renderEmail(type: string, p: Record<string, unknown>): { subject: string; text: string } {
  const ref = String(p.reference ?? "");
  switch (type) {
    case "enquiry.acknowledgement":
      return {
        subject: `We have received your enquiry — ${ref}`,
        text: [
          `Dear ${String(p.name ?? "").slice(0, 80) || "Sir/Madam"},`,
          "",
          `Thank you for contacting Sania Job Bowl. Your "${String(p.formTitle ?? "enquiry")}" has been received and recorded with reference ${ref}.`,
          "A member of the relevant team will review it and contact you. Please quote this reference in any follow-up.",
          "",
          "Sania Job Bowl will never ask you to pay a fee to secure a job offer or a partnership approval through an enquiry.",
          "",
          `Privacy notice: ${siteUrl()}/privacy-policy`,
          `Manage communication preferences: ${siteUrl()}/privacy/choices`,
          "",
          "Sania Job Bowl Pvt. Ltd.",
        ].join("\n"),
      };
    case "enquiry.internal_alert": {
      const dept = DEPARTMENTS[p.departmentKey as DepartmentKey]?.name ?? String(p.departmentKey);
      return {
        subject: `[CRM] New ${String(p.formTitle ?? "enquiry")} — ${ref}`,
        text: `A new enquiry (${ref}) is waiting in the ${dept} queue.\n\nOpen it in the admin console: ${siteUrl()}/admin/enquiries?q=${encodeURIComponent(ref)}`,
      };
    }
    case "crm.fallback_alert":
      return {
        subject: `[CRM] Unowned queue — ${ref} needs an owner`,
        text: `Enquiry ${ref} arrived in the "${String(p.departmentKey)}" queue, which has no active owner. It is listed in the fallback queue: ${siteUrl()}/admin/enquiries?routing=FALLBACK\n\nAssign department owners in Admin → Departments.`,
      };
    case "privacy.acknowledgement":
      return {
        subject: `Your privacy request has been received — ${ref}`,
        text: [
          `Dear ${String(p.name ?? "").slice(0, 80) || "Sir/Madam"},`,
          "",
          `Your privacy request has been recorded with reference ${ref}.`,
          "Before acting on it, we may contact you to verify your identity. Please quote this reference in any follow-up.",
          "",
          "Sania Job Bowl Pvt. Ltd.",
        ].join("\n"),
      };
    case "privacy.internal_alert":
      return {
        subject: `[Privacy] New request — ${ref}`,
        text: `A new privacy request (${ref}) is waiting. Open it in the admin console: ${siteUrl()}/admin/privacy?q=${encodeURIComponent(ref)}`,
      };
    case "auth.password_reset":
      return {
        subject: "Set or reset your Sania admin password",
        text: [
          `Hello ${String(p.name ?? "").slice(0, 80)},`,
          "",
          "Use the link below to set a new password for the Sania Job Bowl admin console. It can be used once and expires in 60 minutes.",
          "",
          String(p.url ?? ""),
          "",
          "If you did not expect this message, ignore it — your password will not change.",
        ].join("\n"),
      };
    case "ops.delivery_failure":
      return {
        subject: `[CRM] Notification delivery failed (${String(p.failedType)})`,
        text: `A notification could not be delivered after all retries. Review it in Admin → Notifications: ${siteUrl()}/admin/notifications?status=DEAD`,
      };
    default:
      return { subject: "Sania Job Bowl notification", text: "" };
  }
}
