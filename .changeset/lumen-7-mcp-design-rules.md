---
"@santi020k/lumen-mcp": minor
---

`lumen_validate` now warns about design composition, following the brand guidelines: a contained
Card inside another (`nested-card`), a second primary action in one group
(`multiple-primary-actions`), glass on a form or behind three or more fields (`glass-dense-form`),
literal font sizes and spacing outside the `--ui-text-*` and `--ui-space-*` scales
(`raw-font-size`, `raw-spacing`), a heading that skips a level on the way down
(`heading-level-skip`) and more than three motion components in one source (`excess-motion`). Each
is a warning, so `valid` still turns false only on errors. `lumen_get_tokens` lists the eleven type
roles with their sizes, line heights and fluid ranges, and the `page` spacing role.
