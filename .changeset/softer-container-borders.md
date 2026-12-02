---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
---

Lighten container borders so layouts carry fewer hard lines.

- Containers, overlays and the dividers inside them share the softened card line: the theme line
  mixed 55% toward the surface. This covers dialogs, popovers, menus, select and combobox lists,
  accordions, charts, code tabs, list boxes, trees, agendas, schedules, sidebars, site and app
  headers, footers, tables in prose, range pickers and media viewports.
- Inputs, textareas, selects, checkboxes, switches, outline buttons and other controls keep the full
  line, so their boundaries still meet WCAG non-text contrast.
- `prefers-contrast: more` restores the full line everywhere, and Signal and Classic keep full
  lines by design.
- Inline success, warning and destructive alerts drop their border and use a slightly stronger tint.
  Toasts keep their hairline because they float over content. Forced colors draws the alert border.
- The chart data table no longer draws a second frame inside the chart.
