---
"@santi020k/lumen": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-elements": patch
---

Keep `Form` and `DialogForm` pending until every `waitUntil` request finishes in Astro and Web Components. If a request fails, show one failure message and keep the field errors returned by the other requests.
