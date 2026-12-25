---
"@santi020k/lumen-astro": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-react": patch
---

Keep an error your server rendered when a valid field loses focus, in Elements forms and React `useFormValidation`. Resetting a form now clears the errors validation added, and in Elements a canceled reset no longer changes the form's status. If you pass your own `onReset` after spreading `formProps`, call `formProps.onReset` from it.
