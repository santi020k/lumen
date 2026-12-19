---
"@santi020k/lumen": minor
---

`lumen doctor` reports an advisory (`appearance-runtime-only`) when code sets `data-ui-density`,
`data-lumen-preset` or `data-lumen-palette` at run time and the root document's `<html>` has no
default. `lumen init` prints the page base rule and the `<html>` defaults to write.
