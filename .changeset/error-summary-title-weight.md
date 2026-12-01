---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Keep the `ErrorSummary` title bold when a CSS reset, such as Tailwind's preflight, makes headings
inherit normal weight. The title now uses the heading weight token, so it no longer reads lighter
than the linked errors below it.
