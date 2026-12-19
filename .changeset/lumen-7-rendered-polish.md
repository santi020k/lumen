---
"@santi020k/lumen": minor
---

`lumen audit-rendered` checks each route in light and dark themes (`--theme light|dark`) for words
broken mid-word and text below WCAG contrast, and summarizes the text colors, backgrounds, font
sizes, radii and button and input heights in use, with the values that match no Lumen token. Its
findings exit 1; `--skip words,contrast,consistency` leaves checks out. Coding agents can read the
text report in place of a screenshot.
