---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Polish toast dismissal, option highlights, chart chrome, and shell highlighting.

- Toast dismiss buttons that carry an `aria-label` (every built-in adapter sets one) render as a
  compact x icon button, and the accessible name is unchanged.
- Select and Combobox options use a neutral highlight on hover and keyboard focus, matching menus.
  The selected option keeps the brand tint. Option and ListBox text use full ink.
- The chart data disclosure is a compact inline control, and headings placed directly in a chart
  header get the title and subtitle styles.
- The shell code tokenizer only treats word-initial dashes as flags, so package names such as
  `@santi020k/lumen-astro` are no longer split into a `-astro` flag.
