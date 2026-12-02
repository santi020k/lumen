---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Polish site chrome, review rows, and citations.

- **SiteHeader**
  - The header collapses into its menu toggle below a 40rem container width (previously 48rem), matching AppHeader, so tablet widths keep inline navigation and actions.
- **SiteFooter**
  - The brand name is semibold and its tagline muted.
  - Group headings use a smaller semibold label.
  - Group links are muted 0.875rem rows of at least 2rem, or the density touch target when it is larger.
- **KanbanBoard**
  - Cards use 0.875rem text with semibold titles.
- **ChangeSummary**
  - The state is a small pill (brand for changed, neutral for unchanged) instead of a tinted row.
  - Changed rows strike through the old value and emphasize the new one, and unchanged values recede.
  - The heading is semibold, with a muted summary line.
- **Item**
  - Strong text is ink, and `small` metadata is muted.
  - A trailing Badge, Button, or ButtonLink aligns to the end edge.
- **SourceCitation**
  - Renders as a compact neutral chip with a globe mark that darkens on hover. Links keep their accessible name.
