---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Compound dialogs reset the spacing of their body and later parts without `:has()`, so inserting
elements anywhere on the page no longer restyles the whole document.
