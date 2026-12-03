---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": minor
---

Keep chart value labels readable in compact containers: reserve gutters at the same coordinate
font size as rendered labels, and scroll plots inside their keyboard-accessible viewport when the
available width cannot preserve readable text. Line and Combo charts render declared solid,
dashed, and dotted series strokes. PieChart accepts bare presentation across the web adapters.

Elements DataTable accepts typed `columns` and `rows` properties or JSON attributes using Astro's
text-only cell contract. It generates semantic records labels, preserves numeric presentation,
and reuses sorting and selection behavior. Authored table children remain supported when columns
are not supplied.
