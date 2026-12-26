---
"@santi020k/lumen": patch
---

Name every existing file when `lumen add --fail-on-conflict` stops, instead of only the first. `lumen show <name> --json` now reports an unknown name on stderr, so stdout never holds text that is not JSON.
