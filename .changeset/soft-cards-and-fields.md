---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Soften cards and fields:

- Cards use a border a step lighter than fields, mixed from the theme line, plus the theme's small
  shadow. Override them with the new `--ui-card-border-color` and `--ui-card-shadow` hooks.
  High-contrast mode restores the full line color. Classic keeps flat Lumen 5 cards, Signal keeps
  its ink border, and Voltage keeps cards without its ring shadow.
- Fields drop the inset shadow for a soft drop shadow, hover in a neutral tone, and draw focus as a
  2px brand edge with a halo attached to the field instead of an offset outline. Invalid fields use
  the same ring in danger, and input groups and glass fields share it.
- Outside a density scope, fields now match buttons at 2.5rem (40px). Both grow to 2.75rem on
  touch screens and viewports up to 40rem. Set `data-ui-density="comfortable"` to keep 44px
  fields everywhere.
