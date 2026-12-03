---
"@santi020k/lumen": minor
---

Add `lumen add` starters for the `error-handling`, `context-navigation`, and `data-visualization`
recipes in Astro, React, and Web Components. Installing these recipes previously failed with "does
not have starter files yet".

- `error-handling` places a persistent `Alert`, a compact `ErrorState` with a guarded retry, an
  invite form with `ErrorSummary` and `FieldError`, and a `Toast` in one editable section.
- `context-navigation` renders a workspace switcher above the links for the chosen workspace, with
  a no-JavaScript fallback in Astro and React.
- `data-visualization` renders key metrics with sparklines and a quota meter, then an aligned line
  chart and bar chart that keep their data tables.

The `context-navigation` recipe now lists `Button` instead of `Link`, which it never used.
