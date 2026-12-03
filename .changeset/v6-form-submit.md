---
"@santi020k/lumen-astro": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-elements": patch
---

Keep Astro and Elements form errors from moving a submit button during a pointer press, including
pages where both runtimes initialize. Their shared form helper validates
the current values on submission, including custom validators and externally associated submit
buttons. Canceled or abandoned clicks still complete field validation without stealing focus;
accepted resets and detached controls discard deferred feedback. Keyboard blur and submission
retain their existing behavior.
