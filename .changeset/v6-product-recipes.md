---
"@santi020k/lumen": minor
---

Rebuild the analytics, SaaS admin, commerce, project workspace and onboarding recipes for Astro,
React and Web Components on the Lumen 6 foundation.

- Dashboards use FilterBar with DatePicker and Select, StatGroup summaries with trends, Meter,
  Progress, Timeline, Item rows and SectionHeader. Charts use compact axis formatting.
- Tables use domain column labels (for example Annual value, Role, Order total and Progress) with
  end-aligned numbers and a row-actions column. React recipes use `DataTable` with the records
  layout; Astro keeps `Table layout="records"`. Web Components tables use the scrolling layout
  until Elements can emit the records roles itself.
- Onboarding uses RadioGroup with RadioCard and an inline FieldError. The returning-member login
  examples stay inert through an `aria-disabled` group instead of disabled buttons.
- The shared `lumen-template.css` uses tokens only and no longer restyles tables, cards or choice
  controls. Its `lumen-template--product`, `__metric(s)`, `__eyebrow`, `__table` and
  `__focus-progress` classes are removed; re-add them in your copy if you depend on them.
- The Web Components recipes now render stats, timeline items, labels and links that work. The
  theme-builder recipe uses Slider, and the rich text editor uses Toggle.
