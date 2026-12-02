---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Polish media pickers, the calendar heatmap, the world map, and chart values.

- **MediaThumbnail and MediaFilmstrip**
  - Thumbnails are photo tiles without a card frame: the image carries a hairline edge and the tile shows a neutral hover.
  - Selection is an inset brand ring with a check badge instead of a tinted card and a text check mark.
  - The order number is a small floating pill, captions are one truncated line, and unavailable media is grayed out.
  - The filmstrip heading is semibold, with a muted selection count.
- **CalendarHeatmap**
  - The legend shows five discrete steps that match the cell ramp instead of a gradient.
  - Weekday labels alternate (for example Mon, Wed, Fri, Sun) and missing-day marks are smaller.
- **WorldMap**
  - Zoom controls form one compact toolbar: ghost zoom steps around the level readout, then fit and reset after a divider.
  - Highlighted countries render as chips with a highlight-colored dot.
  - The heading, description, and caption have a clear type hierarchy.
- **Chart**
  - The header value is a calmer semibold figure with tabular digits.
  - An SVG placed directly in a Chart draws with the first series color instead of the text color.
