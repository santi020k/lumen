---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Reveals taller than the viewport now animate in once they fill the threshold's share of the
viewport instead of showing at rest, and the reveal controller reads layout once per resize
rather than on every observer step. Reduced motion also clears the curtain and rule masks.
