# API

All responses are JSON with `Cache-Control: no-store`. Errors use `{ "error": <code>, "message": <human text>, "fields"?: { "<path>": "<message>" } }`.

## POST /api/v1/enquiries

Single endpoint for all 14 public forms.

Headers: `Content-Type: application/json`, `Idempotency-Key: <16–128 chars [A-Za-z0-9_-]>`, same-origin `Origin`.

Body: `{ formKey, fullName, email, phone, organization?, city, details: { …form-specific… }, noticeAcknowledged: true, marketingOptIn: boolean, sourcePath, utm? }`. Field definitions: `config/forms.ts`.

| Status | Meaning |
|---|---|
| 201 | Persisted. `{ reference, token, formKey }` |
| 200 | Idempotent replay of an earlier identical request (same reference) |
| 400 | Unknown form, missing/invalid idempotency key, malformed JSON, or rejected (bot) submission |
| 403 | Cross-origin request |
| 409 | Idempotency key reused with different content |
| 413 / 415 | Body over 32 KB / wrong media type |
| 422 | Validation failed — `fields` maps each field path to an accessible message |
| 429 | Rate limited (`Retry-After` header) |
| 503 | **Not stored.** No reference is ever returned; the client must show a retry state |

## POST /api/v1/privacy-requests

Data-rights requests and grievances. Same idempotency/origin rules. 201 → `{ reference }` (`SJB-PR-YYYY-XXXXXX`).

## POST /api/v1/privacy/preferences

`{ email, action: "withdraw_marketing" }` → always the same neutral message (no account enumeration). Opt-in is only possible on a form, alongside its notice.

## GET /api/v1/admin/enquiries/export

Session + `enquiry.export` permission. Scoped to the caller's authorized queues; CSV cells are protected against formula injection; every export is audited.

## POST /api/v1/internal/outbox

`Authorization: Bearer $OUTBOX_WORKER_SECRET`. Processes one batch; returns `{ claimed, sent, skipped, retried, dead }`.

## POST /api/v1/webhooks/email

Headers `x-sania-signature: t=<unix>,v1=<hex HMAC-SHA256(secret, "t.body")>` and `x-sania-event-id`. Rejects bad signatures (401), timestamps older than 5 minutes (401) and replays (409). Adapters map a provider's native signing scheme to this contract.

## GET /api/live

Liveness only (`200 {status:"ok"}`), never touches the database — used by the hosting health check so a serverless database can suspend.

## GET /api/health

`200 {status:"ok"}` when the database is reachable and UTF-8; `503` otherwise.

## /api/auth/*

better-auth endpoints (sign-in, TOTP, password reset, change password, sign-out). Sign-up is disabled.
