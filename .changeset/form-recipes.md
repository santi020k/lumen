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

`normalizeLumenSchemaIssues` reports an issue whose path is longer than 32 segments as a form-level
message instead of truncating it onto an ancestor field. The schema-form recipe shows a validator that
throws or rejects during revalidation as the form-level failure message and passes the error to
`onFailure`, instead of leaving an unhandled rejection. The captcha recipe holds `mount` in a ref, so an
inline function no longer remounts the widget on every render.
