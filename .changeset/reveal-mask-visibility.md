---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Curtain and rule reveals hide with a mask instead of `clip-path`. Chromium applied the clip to the
observed element's intersection ratio, so a `ScrollReveal` curtain or rule never reached its
threshold and stayed hidden. A local `data-ui-motion="reduce"` scope now also shows split text at
rest.
