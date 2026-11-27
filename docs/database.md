# Database

PostgreSQL via Prisma 7 (`prisma/schema.prisma`, migrations in `prisma/migrations/`). **The database must use UTF-8 encoding** — `/api/health` reports `encoding_not_utf8` (HTTP 503) otherwise, because characters such as "₹" in valid enquiries would be rejected.

## Entity map (requested entities → implementation)

| Requested | Implemented as |
|---|---|
| Users, Roles, Permissions | `user` (better-auth), `role`, `permission` (catalogue), `user_role`. Grants are defined in `config/permissions.ts` so they are code-reviewed and cannot be escalated through the UI |
| Organizations, OrganizationMemberships | `organization` (typed: employer, institution, training provider, agency, …), `organization_membership` (Phase C tenancy, incl. a dedicated payroll role) |
| Employers, Institutions, TrainingPartners | `organization.type` (normalised — no duplicated tables) |
| Candidates | `contact` + careers enquiries. Candidate profiles are **not** stored (Phase C, not approved) |
| Enquiries, EnquiryCategories, EnquiryAssignments | `enquiry`, `enquiry_category` (one per form), `enquiry_assignment` (handoffs with accept/reject), plus `enquiry_note`, `enquiry_activity`, `opportunity`, `task` |
| Partnerships, PartnershipApplications, JobMitraApplications | `partnership` (approved, agreement-backed), `partnership_application` (all seven types incl. Job Mitra; `APPROVED` only via human decision) |
| ServiceLocations, OfficeRegistry | `service_location` (+ per-vertical availability `service_location_vertical`), `office` (corporate offices **and** independently operated Job Mitra hubs, distinguished by `kind`) |
| PlatformRegistry, ContactDirectory, SocialRegistry | `platform_registry`, `contact_directory`, `social_account` — all with verification + publication flags |
| ConsentRecords, PrivacyRequests | `consent_record` (append-only ledger: purpose, granted, notice key + version, source, timestamp), `privacy_request` |
| NotificationLogs | `outbox_message` (transactional outbox) + `notification_log` (hashed recipients only) |
| AuditLogs, AdminActivity | `audit_log` (admin activity = audit events by staff actors) |
| ContentPages, FAQs, BlogPosts | `content_page` (+ `content_revision` history), `faq`, `blog_post` |
| FileMetadata, WebhookEvents | `file_metadata` (quarantined by default), `webhook_event` (unique provider+event id for replay protection) |
| — | `department`, `department_member`, `idempotency_record`, `rateLimit`, `system_setting`, `ai_recommendation` |

## Data minimisation

- Public forms never collect identity documents, bank details, resumes or files (unit-tested).
- Location coordinates from browsers are never received: nearest-city matching runs in the browser.
- IP addresses are stored only as keyed hashes; notification recipients only as hashes; outbox payloads drop addresses and secret links after delivery.
- Restricted queues (`payroll-finance`, `privacy-grievance`) set `enquiry.restricted`, enforced in every query.
- Erasure overwrites contact fields and enquiry details; `scripts/retention.ts` applies the closed-enquiry retention period (setting `retention.closedEnquiryDays`, pending legal confirmation).

## Payroll data

No employee payroll records are stored in this release (no approved Phase C scope). The schema provides the isolation primitives (`organization_membership` with `ORG_PAYROLL_VIEWER`, `organizationScope()`), and tests prove cross-organization and payroll-role isolation. Database-level row-level security should be added when Phase C introduces tenant data.

## Migrations

- Development: `npm run db:migrate` (creates a migration from schema changes).
- Staging/production: `npm run db:deploy` (applies pending migrations only; never resets).
- Destructive resets are guarded (`npm run db:reset` refuses non-local URLs).
