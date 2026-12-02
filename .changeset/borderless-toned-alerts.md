---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
---

Drop two more borders that added weight without adding structure.

- Inline success, warning and destructive alerts drop their border and use a slightly stronger tint.
  Toasts keep their toned hairline because they float over content, and forced colors still draws
  the alert border.
- The chart data table no longer draws a second frame inside the chart; its row dividers carry the
  structure.
