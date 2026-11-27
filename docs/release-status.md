# Release status and QA evidence

Status date: 2026-11-27. **No release gate is approved.** Approval requires the named owner's sign-off and evidence on a staging deployment; this repository provides the engineering evidence only.

## V3 Release Gates

| Gate | Owner | Engineering state | Remaining to approve |
|---|---|---|---|
| Executive Governance | CEO | Scope boundaries implemented (Phase A + B built; C/D foundations only) | Named owners, signed scope |
| Corporate Brand | CEO / Content | Brand tokens, Urbanist, grid, official vector logos; brand test suite | Missing vertical assets; content sign-off |
| Operating Capability | Business Ops | Statuses shown as *declared, subject to verification*; location registry with verification workflow | Verify statuses and locations |
| Privacy & Legal | Legal / Privacy | Consent ledger with notice versions, separate unchecked marketing opt-in, withdrawal, requests/grievance workflow, draft notices | Legal review of all notices |
| Nested UI | Design / QA | 111/111 routes; responsive 360–1920 px and axe WCAG 2.2 AA automated passes | Manual screen-reader and device UAT |
| Enquiry & CRM | CRM / QA | Persistence-before-success, idempotency, routing, fallback queue, outbox retries — integration tested | Staging run with real owners and email |
| Sensitive Data Security | Security / Tech | RBAC, restricted queues, tenancy tests, MFA, audit, headers | Penetration test, infra review |
| Local Discovery | Ops / SEO | Only verified cities/offices/hubs render; noindex without unique content | Verify real locations |
| SEO & Performance | SEO / QA | Unique titles, canonicals, OG, JSON-LD, sitemap/robots gated | Enable indexing; measure Core Web Vitals in production |
| Infrastructure Recovery | Tech / DevOps | Health check, rollback and restore procedure documented | Provision infra; rehearse restore |
| Business UAT | Vertical owners | — | Scenario walkthroughs |
| Final Authorization | CEO / Release | — | All of the above |

## Automated evidence (local run, 2026-11-27)

| Suite | Result |
|---|---|
| TypeScript strict (`npm run typecheck`) | pass |
| ESLint (`npm run lint`) | pass, 0 problems |
| Unit (`npm test`) | 51 / 51 pass |
| Integration, real PostgreSQL (`npm run test:integration`) | 22 / 22 pass |
| E2E Playwright desktop + mobile (`npm run test:e2e`) | 69 pass, 11 intentionally skipped (device-specific) |
| Route manifest (`npm run routes:check`) | 111 / 111 as expected |
| Production build (`npm run build`) | pass |

## Expanded QA mapping

| QA | Scenario | Evidence |
|---|---|---|
| QA-001/002 | Homepage, verticals, nested breadcrumbs | e2e `navigation.spec.ts` |
| QA-003 | Standalone vertical page with affiliation | vertical landing "Part of Sania Job Bowl" panel; e2e vertical tests |
| QA-004 | Stakeholder selector | e2e |
| QA-005 | Unreleased app CTA | e2e + unit content test |
| QA-006/007/008 | Manual search, GPS denial, unsupported city | e2e |
| QA-009 | Office vs partner hub | separate queries/pages; e2e |
| QA-010 | Admin closes local service | registry suspend → revalidation (manual staging check pending) |
| QA-011 | City indexing | noindex unless unique content; sitemap filter |
| QA-012–021 | Forms and CRM | integration `enquiry-api`, `crm-workflow`, `notifications-privacy-security`; e2e forms |
| QA-022–030 | Security & privacy | see `docs/security.md` evidence table |
| QA-031/032 | Viewports and accessibility | e2e `quality.spec.ts` (automated); manual AT testing pending |
| QA-033 | Core Web Vitals | pending production measurement |
| QA-034 | Redirect/canonical/sitemap | unit routes test + e2e SEO test |
| QA-035/036 | Backup restore, prod smoke & alerts | pending infrastructure |

## Known issues / decisions
- Local Windows note: port 5433/5434 were occupied by another service on the build machine; local DB uses 127.0.0.1:54329 and is forced to UTF-8.
- `npm audit`: 3 high advisories in Prisma CLI tooling (`effect`), not in the runtime bundle — see `docs/security.md`.
