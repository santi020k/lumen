---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Keep bullets and numbers on lists written inside `Prose` when a CSS reset removes list markers,
such as Tailwind's preflight. Lists without a class get disc, decimal, and nested circle markers;
component lists that carry their own class keep their styling.
