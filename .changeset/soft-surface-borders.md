---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
---

Soften the borders of surfaces to match cards. Tables, dialogs, drawers, sheets, menus, popovers,
accordions, code blocks, charts, calendars, alerts, toasts, attachments and the dividers inside
them now use a line a step lighter than controls: the theme line mixed toward the surface. Fields,
checkboxes, switches, buttons, chips and the rich text editor keep the full line. Override the
surface line with the new `--ui-surface-border-color` hook; high-contrast mode restores the full
line, and Classic and Signal keep it everywhere. Open Select and DatePicker triggers now keep the
same focus ring as a focused field.
