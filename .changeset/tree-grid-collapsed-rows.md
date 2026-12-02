---
"@santi020k/lumen": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-mcp": patch
---

Hide the rows under a collapsed `TreeGrid` row. Tree grid rows are flat siblings, so the Astro
runtime now treats each row as belonging to the nearest earlier row with a lower `aria-level`. It
hides the rows under a row with `aria-expanded="false"` when it binds and again whenever a row
expands or collapses, from the keyboard or from application code. Arrow keys skip the hidden rows,
and focus and the tab stop move to the row that collapsed. Rows the runtime hides carry
`data-ui-tree-grid-collapsed`; render rows under a collapsed row with that attribute and `hidden`
to start closed without a flash. Rows you hide yourself stay hidden.
