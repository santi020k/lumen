---
"@santi020k/lumen-elements": patch
"@santi020k/lumen": patch
---

`lumen-sidebar` now takes `role="complementary"` unless you set its own `role`, matching the
`<aside>` landmark Astro and React render. The Elements dashboard and docs shell starters no longer
add the role by hand.
