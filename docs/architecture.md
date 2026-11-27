# Architecture

## Layout

```
app/
  (site)/                 public website (shared header/footer layout)
    (corporate)/ (verticals)/ (partnerships)/ (platforms)/ (enquiry)/ (legal)/ (locations)/ (discovery)/
  admin/                  login, password reset, forbidden
    (console)/            authenticated admin modules (dynamic, nonce CSP)
  api/
    auth/[...all]         better-auth
    v1/enquiries          public enquiry submission
    v1/privacy-requests   data-rights requests and grievances
    v1/privacy/preferences marketing-consent withdrawal
    v1/admin/enquiries/export  CSV (permission-checked)
    v1/internal/outbox    cron trigger (bearer secret)
    v1/webhooks/email     signed delivery-status webhook
    health                liveness/readiness (DB + UTF-8 check)
components/               ui/, layout/, navigation/, homepage/, verticals/, forms/, admin/, content/, locations/, search/, seo/
config/                   brand, routes (generated manifest), verticals, forms, departments, permissions, platforms, partnerships, navigation, audiences, geo
content/                  typed copy: verticals/*.ts, partnerships, platforms, corporate, legal
lib/                      auth/, crm/, notifications/, privacy/, security/, validation/, admin/, ai/, database/, logging/
prisma/                   schema.prisma, migrations/, seed.ts
scripts/                  db-local, create-admin, outbox-worker, retention, check-routes, guard-non-production
tests/                    unit/, integration/, e2e/, support/
```

## Rendering model

- **Public pages are static with ISR** (`revalidate = 300`). Database-backed fragments (CMS overrides, FAQs, platform status, verified locations/contacts/social) are read through `lib/public-data.ts`, which **fails safe**: if the database is unavailable the page renders code content and shows *no* unverified details.
- **Admin pages are dynamic** and receive a per-request nonce CSP from `proxy.ts` (Next 16's replacement for middleware).
- Admin changes call `revalidatePath` so public pages refresh immediately.

## Route manifest

`config/route-manifest.ts` is **generated from the workbook's Complete Page Map** (PG-001…PG-111). `tests/unit/routes.test.ts` proves every manifest route maps to a page file, nested vertical slugs match the content in order, and every CTA/link in content and configuration resolves to a registered route. `scripts/check-routes.ts` verifies all 111 against a running server.

Template routes (`/locations/[city]`, `/offices/[slug]`, `/job-mitra/locations/[slug]`, `/insights/[slug]`) render **only verified, published records** and are otherwise 404 and excluded from the sitemap.

Legacy prototype URLs (workbook "Page-by-Page QA") permanently redirect to V3 routes (`LEGACY_REDIRECTS`).

## Content model

All public copy is typed (`content/types.ts`) and rendered by shared templates, so the seven verticals share one design system while keeping distinct structure:

- `VerticalContent.sectionOrder` — each vertical orders the 14 landing sections differently.
- `features` — per-vertical blocks (audience tabs, model comparison table, responsibility notices, authorization pathway, qualification checklist).
- `topics` — nested guides with eligibility, procedure, disclosures, related links and a unique CTA.

The CMS can override headings, lead text and SEO per route, and add FAQs and Insights, through a draft → review → publish workflow.

## Brand system

`config/brand.ts` holds values extracted from the brand book (page references in comments); `app/globals.css` mirrors them as Tailwind v4 `@theme` tokens. `tests/unit/brand.test.ts` fails if any colour outside the brand book's tone scales is introduced, or if a vertical's text pairing drops below WCAG AA. Logos are the brand book's vector artwork, extracted unaltered (`public/brand/`).

## Request flow: enquiry submission

```
Browser form (Zod schema from config/forms.ts)
  → POST /api/v1/enquiries  [same-origin, JSON ≤32 KB, Idempotency-Key, IP rate limit]
  → server Zod validation (same schema) + honeypot + per-email rate limit
  → submitEnquiry(): ONE transaction
       routing (department/owner/fallback) → contact → organization (never auto-linked)
       → enquiry (reference generated here) → consent ledger ×2 → partnership application
       → activities → outbox rows → idempotency record
  → 201 { reference, token }   |  503 on any failure (no reference, "nothing was submitted")
  → /enquiry/confirmation verifies HMAC token AND the persisted row before showing success
```

## Discrepancies resolved

- The prompt listed `/verticals/talent-solutions/employer-solutions`; the workbook Page Map (authoritative) has `recruitment-models`, `industries-and-roles`, `hiring-process` instead. The Page Map was followed.
- Partner forms live at `/enquiry/partners/*` per the Page Map (the prototype used `/enquiry/<type>`; those redirect).
- The brand book describes "five sister companies"; the workbook warns against implying legal subsidiaries. Copy uses "business verticals".
