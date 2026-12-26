---
"@santi020k/lumen": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

Check rules that involve more than one field, and write validation messages in the page's language. React `Form` and `DialogForm` accept `validate`; Astro and Elements use `setLumenFormValidator(form, validator)`. Its errors show with the native ones and leave once any edit fixes them. `createLumenSchemaValidator(schema)` makes a validator from a Zod, Valibot or ArkType schema.

`resolveLumenValidationMessages(locale)` has texts for native constraints in five languages. Pass them to `Form messages` in Astro and React, or write `data-error-*` attributes on any enhanced form. `{min}`, `{max}`, `{minlength}`, `{maxlength}` and `{step}` in a message are replaced by the control's own limits.

Errors returned as `{ fields: [...] }` without `form` now show. They were read as no errors, so a rejected submission looked saved. `form` can also be a single message.

In Astro and Elements, a `DialogForm` error returned by field name now links to its field and focuses it, as React does. Focus goes to the ErrorSummary when there is a form-level message, which only the summary shows.

A `DialogForm` lists each `lumen-*` control once in its ErrorSummary, also when the form has no `data-ui-form`.

In Elements, an error a form returns for a `lumen-*` control also marks the element, so `lumen-input-group` shows it on its frame.
