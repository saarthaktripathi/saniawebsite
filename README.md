# Sania Job Bowl — Corporate Website, Enquiry CRM & Admin

Production-grade corporate platform for **Sania Job Bowl Pvt. Ltd.** — *One Company. Seven Specialized Verticals. One Connected Ecosystem.*

Built from two authoritative sources:

- **Sania Brand Guidelines** (PDF) — colours, Urbanist typography, grid, spacing, logo usage.
- **SANIA _ FINAL Corporate Website Master Checklist 2026 — V3.xlsx** — the 111-route Complete Page Map, 14 Form-to-CRM workflows, registries, legal/consent items, QA cases and release gates.

> **Release status: pre-release preview.** The site runs with a preview banner and blocks search indexing until the workbook's release gates are approved. See [`docs/release-status.md`](docs/release-status.md).

## What's included

| Area | Summary |
|---|---|
| Public site | All **111 manifest routes**: homepage (stakeholder selector, ecosystem diagram), 7 vertical landing pages (14 sections each, distinct order and feature blocks) + 40 nested guides, 7 partnership pages, 4 platform pages with truthful status, corporate, business, legal (drafts), locations, search, solution finder |
| Enquiries | **14 secure forms** → one validated API → PostgreSQL in a single transaction → reference only after commit; idempotency, rate limits, honeypot, same-origin checks, consent ledger with notice versions |
| CRM | Scoped enquiry list/search/filters, status, priority, notes, follow-ups, assignment, handoff accept/reject, cross-vertical referral, partnership review (never auto-approved), activity history, CSV export, fallback queue |
| Admin | Dashboard (live scoped metrics), Pages & SEO CMS with four-eyes publishing + version history, FAQs, Insights, verticals, locations/offices/hubs, contacts, platforms, social, departments, users & 9 roles, privacy requests, notifications monitor, audit log, settings, MFA |
| Security | better-auth sessions (Argon2id, sign-up disabled, TOTP MFA, DB-backed throttling), deny-by-default RBAC + department/restricted-queue scoping, tenant-isolation primitives, CSP/HSTS/headers, signed webhooks with replay protection, redacted logging, audit trail |
| Notifications | Transactional outbox with retries, exponential backoff, dead-letter + human escalation, minimised payloads, hashed recipients |
| AI (off by default) | Server-only, PII-redacted, schema-validated classification/summary suggestions that staff accept or reject; never auto-applied |

## Tech stack (pinned)

Next.js 16.4.6 (App Router) · React 19.3.1 · TypeScript 5.9 (strict) · Tailwind CSS 4.3 · PostgreSQL (UTF-8) · Prisma 7.10.1 · better-auth 1.7.28 · Zod 4.6 · Vitest 5 · Playwright 1.65 · @anthropic-ai/sdk 1.14 (optional).

## Quick start (local)

Requires Node.js ≥ 22. No Docker needed.

```bash
npm install
cp .env.example .env                 # then generate secrets (see comments in the file)
npm run db:start                     # terminal 1: embedded PostgreSQL (UTF-8) on 127.0.0.1:54329
npm run db:deploy && npm run db:seed # terminal 2: schema + reference data
ADMIN_EMAIL=you@company.com ADMIN_NAME="Your Name" ADMIN_PASSWORD='a long passphrase' npm run admin:create
npm run local                        # build + production server: http://localhost:3000 (admin: /admin)
npm run outbox:work                  # optional: deliver queued notifications
```

Use `npm run local` to browse or test the site: every page is prebuilt and opens instantly. Use `npm run dev` only while editing code.

### Troubleshooting local runs
- **Pages keep "compiling" or reloading in `npm run dev`.** This is how development mode works: each page is compiled the first time you open it, and the hot-reload client reloads open tabs whenever the server restarts or files change. Browser tabs left open from an earlier server also reconnect and reload. Close old tabs and use `npm run local` instead.
- **"Port 3000 is in use" / a stopped server still answers.** Stopping `npm` can leave the Next.js child process running. Find it with `netstat -ano | findstr :3000` and end that PID.
- **Database won't start or resets connections.** Stop it cleanly with `node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe -D .data/postgres stop -m fast`, then `npm run db:start`.

`MFA_REQUIRED=true` (the default) forces TOTP enrolment at first admin sign-in.

## Quality checks

```bash
npm run typecheck        # tsc --noEmit (strict)
npm run lint             # ESLint (next/core-web-vitals + typescript)
npm test                 # unit tests (no database)
npm run test:integration # DB-backed tests against TEST_DATABASE_URL (sania_test only)
npm run test:e2e         # Playwright against the production server (run `npm run build` first)
npm run routes:check     # all 111 manifest routes against a running server
npm run build            # production build
```

## Development history

The git history is organised by stage; every bug has its own `fix:` commit explaining symptom, root cause and fix. Run `git log --reverse` to read it in order.

| Stage | What was built | Problems found and how they were solved |
|---|---|---|
| 1. Audit & scaffold | Repo audited (empty), both reference documents extracted, stack pinned | npm "latest" pointed at Prisma 8 RC / TypeScript 7 → pinned proven majors. ESLint 10 broke `eslint-config-next` plugins → ESLint 9 |
| 2. Brand | Tokens, grid, Urbanist, vector logos extracted from the PDF | Brand book RGB ≠ HEX for Royal Blue → HEX used, logged. Three vertical colours fail AA with white text → AA-safe tones from their own scales. Two verticals have no brand assets → parent brand, logged |
| 3. Requirements as config | 111-route manifest generated from the workbook, 14 forms, registries, RBAC | Prompt and workbook disagreed on some routes → workbook (authoritative) followed, prototype URLs redirected |
| 4. Content | Typed content model, 7 verticals + 40 guides, partnerships, platforms, corporate, draft legal | Strict honesty rules: nothing invented; unknowns phrased as "published after verification" |
| 5. Data & backend | Prisma schema, transactional enquiry API, outbox, security primitives | Public forms could have injected data into existing organizations → never auto-link, review duplicates instead |
| 6. UI & pages | Site shell, templates, all public routes, SEO, location finder | Nonce CSP would make every page dynamic → static pages use a header CSP, admin gets nonces (documented trade-off) |
| 7. Auth & admin | better-auth + MFA, RBAC with restricted queues, CRM and admin modules, optional AI | Next.js rejected a non-standard export from a layout → moved to `config/` |
| 8. Smoke testing | curl scenarios against the running server | Honeypot leaked as a field error → generic rejection. **"₹" broke inserts: the local cluster was WIN1252** and port 5433 belonged to traefik → UTF-8 cluster on 127.0.0.1:54329, health check now flags non-UTF-8 databases |
| 9. Unit & integration tests | 51 unit + 22 DB-backed tests | Content heuristics flagged FAQ questions → test statements only. Prisma blocks AI-run `migrate reset` → non-destructive `migrate deploy`. `TRUNCATE … CASCADE` wiped seeded reference data → owners cleared first, no cascade on users |
| 10. Lint | ESLint clean | Ref read during render and a mutated render variable → state-based previous-value pattern and index-derived backgrounds |
| 11. E2E | Playwright desktop + mobile, 360–1920 px, axe WCAG 2.2 AA | **Header overflowed 69 px at 1024 px** → desktop nav from 1280 px. Ambiguous `getByLabel("Email")` → role-based selector |
| 12. Release prep | CI, docs, release-gate status | `npm audit` flags Prisma CLI tooling only → report-only step, documented |
| 13. Render & local production run | Render Blueprint; local production preview | `next start` warned about `output: "standalone"` → removed. HSTS/`upgrade-insecure-requests`/secure cookies were tied to NODE_ENV and broke `http://localhost` → tied to an https `SITE_URL`. **Admin sign-in was broken in production**: `/admin/login` was prerendered, so the nonce CSP blocked all its scripts. The dev server hid it → admin is always rendered per request, and E2E now runs against the production build with an admin sign-in test |

## Documentation

- [Architecture](docs/architecture.md) — structure, rendering model, content model, route manifest
- [Database](docs/database.md) — schema, entity mapping, data minimisation
- [API](docs/api.md) — endpoints, status codes, idempotency
- [Security](docs/security.md) — controls, threat model, test evidence, accepted risks
- [AI](docs/ai.md) — guardrails for the optional assistant
- [Deployment](docs/deployment.md) — environments, variables, CI/CD, backups, rollback, incidents
- [Content gaps](docs/content-gaps.md) — business information that must be supplied or verified
- [Release status](docs/release-status.md) — QA evidence and the workbook's release gates
