---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
"@santi020k/lumen-mcp": minor
---

Close three component gaps found while building the application shell starters.

- `Sheet` takes `side="start"` to dock to and slide in from the inline start, for panels such as
  filters. The default stays `end`, and right-to-left pages mirror both edges, including the entry
  transition. Astro, React, Elements (`side` attribute), and `lumen-dioxus` (`SheetSide`) add the
  `ui-sheet--start` class. App navigation keeps using `Sidebar collapse="sheet"`.
- Elements `lumen-button-link` now has the `variant` and `shape` contract of the Astro and React
  `ButtonLink`. Wrap one native `<a href>` in it: the host renders no box of its own and gives the
  link the same classes, so calls to action look like buttons and keep native navigation. The host
  keeps `ui-button-link`; `data-slot="button-link"` moves to the link.
- Elements `lumen-back-to-top` is a `role="button"` host in the tab order that activates on Enter and
  Space like a native button. Remove any native `<button>` nested inside it.
- The Elements `marketing-shell`, `commerce-dashboard`, and `project-workspace` starters use
  `lumen-button-link` calls to action, and the marketing shell's `lumen-back-to-top` no longer nests a
  native button.
