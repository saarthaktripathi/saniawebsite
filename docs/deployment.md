# Deployment and operations

## Environments

| Environment | Purpose | Settings |
|---|---|---|
| Development | Local work | embedded Postgres, `EMAIL_PROVIDER=console`, `MFA_REQUIRED` may be `false` |
| Staging | QA/UAT evidence, protected by access restriction (DEV-005) | separate DB + secrets, `RELEASE_STAGE=preview`, `SITE_INDEXING=disabled`, `MFA_REQUIRED=true` |
| Production | Live | `RELEASE_STAGE=production`; `SITE_INDEXING=enabled` **only** after the SEO gate |

Never share databases, secrets or email senders between environments.

## Infrastructure requirements
- Node.js 22+ host (the app builds as `output: "standalone"`): any container platform or VM.
- Managed PostgreSQL 16+ **with UTF-8 encoding**, TLS, automated daily backups + point-in-time recovery, encryption at rest.
- TLS at the edge (HTTPS only; HSTS is sent in production). Set `TRUST_PROXY=true` only behind a proxy that overwrites `X-Forwarded-For`.
- A scheduler for the outbox (every minute) and retention (daily).
- Uptime monitor on `/api/health`; error monitoring and log aggregation (logs are JSON on stdout/stderr).

## Environment variables
See `.env.example` — every variable is documented there. Secrets (`BETTER_AUTH_SECRET`, `HASH_PEPPER`, `OUTBOX_WORKER_SECRET`, `SMTP_URL`, `WEBHOOK_SECRET_EMAIL`, `ANTHROPIC_API_KEY`) belong in the platform's secret manager. `lib/env.ts` validates variables at first use and refuses example secrets in production.

## Release procedure
1. CI green on the commit (typecheck, lint, unit, integration, build, E2E, secret scan, audit).
2. `npm ci && npm run build`.
3. **Back up the database**, then `npm run db:deploy` (applies pending migrations only).
4. `npm run db:seed` (idempotent reference data).
5. Deploy the build; smoke-test: `/api/health`, homepage, one vertical, one enquiry submission on staging, admin sign-in with MFA.
6. `BASE_URL=https://<host> npm run routes:check`.
7. Monitor errors, outbox `DEAD` count and fallback queue for 24 h (DEV-074 aftercare).

First deployment only: `npm run admin:create` from a trusted shell to bootstrap the first Super Admin; then create staff accounts in **Admin → Users**, assign department owners in **Admin → Departments**.

## Scheduled jobs
```
* * * * *   curl -fsS -X POST -H "Authorization: Bearer $OUTBOX_WORKER_SECRET" https://<host>/api/v1/internal/outbox
15 2 * * *  npm run maintenance:retention
```

## Rollback
- **Application:** redeploy the previous build artifact/image (keep the last 5).
- **Database:** migrations are additive by convention; if a migration must be reversed, write a forward migration. For data corruption, restore from the pre-deployment backup / PITR to a new instance, verify, then switch `DATABASE_URL`.
- Rehearse a restore before go-live and quarterly afterwards (QA-035): restore into a scratch instance, run `npm run db:deploy` (should be a no-op) and `/api/health`.

## Incident response (summary)
1. Triage via `/api/health`, error monitor, audit log and outbox dashboard.
2. Contain: disable affected accounts (Admin → Users), rotate secrets, set `RELEASE_STAGE=preview` to restore the banner if public content is wrong.
3. Personal-data incidents: involve the privacy owner immediately; follow the approved breach plan and statutory notification timelines (to be confirmed by legal — LG-20).
4. Post-incident review recorded in the audit log and the workbook's Open Risks.

## CI/CD
`.github/workflows/ci.yml` runs on every push/PR with a Postgres service container: install → prisma generate → typecheck → lint → unit → integration → build → Playwright (Chromium) → gitleaks secret scan → `npm audit` (report).
