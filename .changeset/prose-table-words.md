---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Keep whole words in `Prose` and Markdown table cells. Prose wraps long tokens anywhere, which let
auto-sized table columns shrink until ordinary words split across lines, such as "Sever / ity".
Cells now break only words that overflow, and wide tables keep scrolling horizontally.
