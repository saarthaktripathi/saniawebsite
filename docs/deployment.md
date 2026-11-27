# Deployment and operations

## Environments

| Environment | Purpose | Settings |
|---|---|---|
| Development | Local work | embedded Postgres, `EMAIL_PROVIDER=console`, `MFA_REQUIRED` may be `false` |
| Staging | QA/UAT evidence, protected by access restriction (DEV-005) | separate DB + secrets, `RELEASE_STAGE=preview`, `SITE_INDEXING=disabled`, `MFA_REQUIRED=true` |
| Production | Live | `RELEASE_STAGE=production`; `SITE_INDEXING=enabled` **only** after the SEO gate |

Never share databases, secrets or email senders between environments.

## Infrastructure requirements
- Node.js 22+ host running `npm run start:prod` (Render, any container platform or VM).
- Managed PostgreSQL 16+ **with UTF-8 encoding**, TLS, automated daily backups + point-in-time recovery, encryption at rest.
- TLS at the edge (HTTPS only; HSTS is sent in production). Set `TRUST_PROXY=true` only behind a proxy that overwrites `X-Forwarded-For`.
- A scheduler for the outbox (every minute) and retention (daily).
- Uptime monitor on `/api/health`; error monitoring and log aggregation (logs are JSON on stdout/stderr).

## Deploying to Render + Neon (preview / staging)

Website on **Render** (`render.yaml` Blueprint), PostgreSQL on **Neon**. Pick the same region for both (Render `singapore` = Neon `AWS Asia Pacific (Singapore)`).

### 1. Neon database
1. https://console.neon.tech → **New project** → name `sania`, Postgres 16 or newer, region **AWS Asia Pacific (Singapore)**.
2. Create a database named `sania` (or use the default `neondb`). Neon databases are UTF-8, which this app requires.
3. **Connect** → choose the **direct** connection (turn *Connection pooling* **off**; the host must not contain `-pooler`). Copy the string and make sure it ends with `?sslmode=require` (removing `&channel_binding=require` is fine):
   `postgresql://<user>:<password>@ep-xxxx.ap-southeast-1.aws.neon.tech/sania?sslmode=require`
   The direct connection is required for migrations; at runtime the app connects with full TLS certificate verification.

### 2. Render web service
1. https://dashboard.render.com → **New +** → **Blueprint** → select this repository (branch `main`).
2. Enter the prompted values: `DATABASE_URL` (the Neon string), `SITE_URL` (`https://sania-job-bowl.onrender.com`, no trailing slash), `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD` (12+ characters, must not contain the email name).
3. **Apply.** Build: `npm ci && npm run build` (does not touch the database). Start: `npm run start:prod` → migrations on Neon, reference data, first Super Admin, `next start`.

### 3. Verify and secure
1. `https://<service>.onrender.com/api/health` → `{"status":"ok","db":"ok"}` (proves Render ↔ Neon connectivity and UTF-8).
2. If Render assigned a different URL than `SITE_URL`, update `SITE_URL` and redeploy — forms reject other origins.
3. Submit a test enquiry, then sign in at `/admin`, enrol MFA, and confirm the enquiry appears in **Enquiries**.
4. Delete `ADMIN_PASSWORD` from the service environment.

Render's health check uses `/api/live`, which does not query the database, so Neon can suspend when the site is idle. Free-plan limits: the Render web service sleeps after ~15 minutes idle (first request ~1 minute) and Neon resumes a suspended database in about a second; Neon's free plan has a monthly compute allowance and short point-in-time restore history. Render cron jobs are not free, so queued notifications are not delivered (`EMAIL_PROVIDER=none` anyway). For production use paid plans, a custom domain, longer Neon restore history, and a cron job calling `POST /api/v1/internal/outbox` every minute with `Authorization: Bearer $OUTBOX_WORKER_SECRET`.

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
