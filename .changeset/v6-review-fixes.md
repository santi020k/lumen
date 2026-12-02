---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-mcp": patch
---

Fix issues found reviewing the Lumen 6 surface, field, tree, transfer and chart changes:

- **Tree and TreeGrid:** the Astro runtime now expands and collapses a branch or row on click, so
  pointer and touch users can open collapsed content. Clicks on links, buttons and form controls
  inside an item, canceled clicks, and `aria-disabled` branches are left alone. A focused item
  takes the tab stop, and plain trees now follow `aria-expanded` changes made by application code,
  moving focus out of a hidden group. Roots marked `data-ui-owner` are left to their adapter. The
  last visible TreeGrid row no longer draws a second bottom line when the rows after it are hidden.
- **Transfer:** the empty message also follows items that application code adds or removes, in the
  Astro runtime and `lumen-transfer`.
- **PhoneInput** matches the other fields at 40px, and at 44px on touch screens and phones.
- **Open Select and DatePicker triggers** keep their ring while hovered, and use the danger ring
  when invalid.
- **High contrast** keeps the full surface line inside presets nested in Classic or Signal.
- **Cards:** `--ui-card-shadow` set on any ancestor now wins in Classic, Voltage and Signal too.
- **Glass fields** inside an input group draw only the group's ring.
- **Descriptions** dividers and menu separators use the softened surface line, matching their frames.
- **Chart labels** no longer grow on plots wider than about 900px; they stay at 11px.
- **CalendarHeatmap:** one malformed tag in a `lang` preference list is skipped instead of making
  the whole list fall back to English.
