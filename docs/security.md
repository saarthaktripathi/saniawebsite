# Security

Designed against OWASP ASVS L2 / Top 10 principles. Status of each control below reflects what is **implemented and tested in this repository**; production verification (penetration test, infrastructure review) is still required before the "Sensitive Data Security" gate.

## Authentication
- better-auth with database sessions; **sign-up disabled** (staff accounts created by authorized admins only).
- Argon2id (m=19 MiB, t=2, p=1). Minimum 12 characters.
- **TOTP MFA** with backup codes; `MFA_REQUIRED=true` forces enrolment before any admin page loads.
- Throttling (DB-backed, shared across instances): sign-in 5/min, TOTP 5/min, reset request 3/5 min.
- Generic sign-in and reset responses (no account enumeration). Failed logins are audited without storing unknown emails.
- Sessions: 8 h, HttpOnly, SameSite=Lax, `Secure` in production, prefix `sjb`. Sessions are **revoked on role change, disable, MFA reset and password reset**.
- New accounts receive a single-use, 60-minute set-password link that also verifies the email address.

## Authorization
- Deny-by-default RBAC with 33 granular permissions and 9 roles (`config/permissions.ts`).
- Resource-level scoping in every enquiry query (`lib/auth/authorize.ts`): department membership; restricted payroll/privacy queues need an extra permission **and** membership — not even Super Admin sees payroll without joining that queue.
- Server actions and pages re-check permissions; denials are audited. Users cannot change their own roles; only Super Admins can grant Super Admin.
- Four-eyes publishing for content; legal/corporate pages need `content.publish.sensitive`.
- Phase C tenancy primitives (`organizationScope`) with tests for cross-organization and payroll-role isolation.

## Web/API protections
- Public CSP (static pages): `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`; **accepted risk:** `script-src 'unsafe-inline'` is required for statically generated Next.js pages. Mitigations: React output encoding everywhere, no user-supplied HTML is ever rendered (CMS and insights are plain text), JSON-LD is built from config only with `<` escaped.
- Admin CSP: per-request nonce + `strict-dynamic`, `no-store`, `noindex`.
- HSTS (prod, preload), X-Frame-Options DENY, nosniff, strict Referrer-Policy, Permissions-Policy (geolocation self only).
- JSON APIs: same-origin check, content-type check, 32 KB body cap, Zod validation with strict objects, honeypot, IP + per-email rate limits, idempotency keys.
- Server actions: Next.js origin checking (CSRF) + permission checks + Zod.
- Prisma parameterised queries; the two raw SQL statements use tagged templates.
- No open redirects (redirect targets are internal constants); no server-side fetching of user URLs (no SSRF surface).
- Webhooks: HMAC-SHA256, 5-minute tolerance, unique event-id replay protection.
- Uploads (admin CMS images): extension + MIME allow-list + magic-byte check, 5 MB cap, SVG excluded, randomized storage keys, quarantined until scanned (ClamAV hook).
- CSV exports neutralise formula injection.

## Logging and audit
- JSON logs with key-based redaction (passwords, tokens, emails, phones, names, messages, details).
- `audit_log`: logins (success/failure), MFA, authorization denials, every admin change, restricted-record reads, exports, AI requests and reviews. Never stores form contents, passwords or tokens.

## Retention
`scripts/retention.ts` (daily) removes expired idempotency/rate-limit/webhook rows and erases contacts on enquiries closed longer than `retention.closedEnquiryDays` (default 730 — **pending legal confirmation**).

## Test evidence (automated)

| Workbook QA | Test |
|---|---|
| QA-022/023 cross-tenant & payroll isolation | `tests/integration/crm-workflow.test.ts` "tenant isolation" |
| QA-024 admin op without role | `tests/unit/permissions.test.ts`, integration "enforces department scope" (audited denial) |
| QA-025 malicious attachment | `tests/unit/security.test.ts` upload validation |
| QA-026 webhook replay | `tests/integration/notifications-privacy-security.test.ts` |
| QA-027 location minimisation | design: coordinates never leave the browser (`components/locations/city-search.tsx`) |
| QA-030 secret leak scan | `.env` git-ignored; `lib/env.ts` rejects example secrets in production; CI runs gitleaks |
| Injection / validation | unit + integration validation tests; strict Zod objects |

## Dependency audit
`npm audit` reports 3 high-severity advisories in `effect` (ReDoS), reachable only through the **Prisma CLI** (dev tooling, not bundled at runtime). The suggested fix downgrades Prisma to v6; it is deferred until Prisma ships a patched release. Track in CI.

## Outstanding before production
Penetration test; infrastructure hardening review; ClamAV (or provider scanning) for uploads; WAF/DDoS protection at the edge; RLS for Phase C tenant data; incident-response contacts.
