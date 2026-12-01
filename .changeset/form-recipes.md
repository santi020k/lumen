---
"@santi020k/lumen-core": minor
"@santi020k/lumen": minor
---

Add `normalizeLumenSchemaIssues`, which maps Standard Schema issues (Zod, Valibot, ArkType) to
`LumenFormErrors` without a schema dependency: issue paths become field names such as
`contacts.0.email`, and path-less issues become form-level messages. Add three React recipes:
`schema-form` validates with any Standard Schema and links errors to controls, `form-dialog` puts a
form in a Dialog or destructive AlertDialog that can't be dismissed while pending, and
`captcha-field` gives a captcha widget such as Cloudflare Turnstile a labelled Field with reserved
height, status text, retry, and FieldError. Lumen loads no captcha script. Install them with
`lumen add <name> --target react`; see `docs/form-recipes.md`.
