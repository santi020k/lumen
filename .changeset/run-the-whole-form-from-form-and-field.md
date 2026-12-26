---
"@santi020k/lumen": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

Let `Form` and `Field` run a whole form. `Field label` renders the label, required mark, hint and error and connects them to the control. React `Form submit` validates, stays pending, shows returned errors and moves focus; Astro and Elements do the same with a `ui:form-submit` event and `waitUntil`. `ErrorSummary` fills itself.

An invalid submit now fills and focuses an `ErrorSummary` that starts hidden, instead of focusing the first invalid control. A field with an error is checked again on every edit. A form no longer stays locked in `submitting` after an application cancels the submit, a `method="dialog"` or new-tab submit, or a return through the back button.
