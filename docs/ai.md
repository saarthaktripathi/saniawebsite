# AI assistance (optional, disabled by default)

`lib/ai/service.ts` offers staff a **classification + summary suggestion** for a non-restricted enquiry. It is off unless `AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY` are set — which should happen only after the provider, data-processing agreement and use case are approved (workbook LG-20, V3-091).

## Guardrails
- Server-side only; the key is never exposed to browsers.
- **Data minimisation:** names, emails, phones and organization names are never sent; only the form type and its category answers, with emails/phones/URLs redacted.
- **Restricted records (payroll, privacy) are never sent** to an external provider.
- Submitted text is wrapped as untrusted data; the system prompt forbids following instructions inside it (prompt-injection defence).
- Output is validated against a Zod schema (structured outputs) and stored as a `PROPOSED` `ai_recommendation`.
- **Human decision required:** staff mark a suggestion useful or reject it; nothing on the enquiry changes automatically. AI never approves partners, rejects candidates, makes payroll/legal decisions or contacts anyone.
- Per-user rate limit (20/hour); every request and review is audited.
- Uses Claude Opus 5.5 at low effort with the server-side refusal fallback (`fallbacks: "default"`); refusals are handled and never stored as suggestions.
- No training on candidate or payroll data.
