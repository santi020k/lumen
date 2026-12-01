---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Modernize tables, editing chrome, and dashboard primitives.

- **Table and DataTable**
  - Header rows lose their grey band; labels are muted 0.8125rem text.
  - Rows are 2.5rem with hairline dividers only. The pinned column edge is an inset line that fades in once rows scroll beneath it.
  - Row headers use weight 500.
  - DataTable right-aligns number-sorted columns with tabular figures, and the checkbox column is 2.5rem.
  - Captions now render as a muted footnote below the table.
- **Toolbar and RichTextEditor**
  - Toolbar controls are compact 2rem ghost buttons, with separators between groups instead of boxed groups.
  - The editor is one frame: a single toolbar row above an unframed writing area that restores list markers and heading sizes under CSS resets.
  - Toolbar rules move into the `lumen.components` layer.
- **Stat family**
  - Every variant shares one label, value, and description scale.
  - StatIcon is a tinted 2rem tile beside the label.
  - StatTrend is a compact tinted pill.
  - Stat is now a grid, and its rules, along with Rating and Meter, move into the `lumen.components` layer so glass, theme, and consumer overrides apply.
  - The accent variant no longer recolors the value; use `tone="brand"` for that.
- **Meter and Rating**
  - Meter is an 8px rounded bar filled with the brand color, and maps low, high, and optimum ranges to warning and danger.
  - Rating shows solid 20px stars with focus and hover states.
- **Terminal, Note, and HeadingAnchor**
  - Terminal's copy action is compact.
  - Note is a hairline panel with a clipped accent bar.
  - HeadingAnchor headings keep a type scale under CSS resets.
