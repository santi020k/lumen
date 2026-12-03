---
"@santi020k/lumen": minor
---

Add `lumen add` starters for the `dashboard-shell`, `docs-shell`, and `marketing-shell` recipes
in Astro, React, and Web Components. Each shell is an editable application frame that wraps the
consumer's own pages: the dashboard shell pairs a sticky `AppHeader` with a `Sidebar` that becomes a
`Sheet` on narrow screens, the docs shell adds grouped navigation, an "On this page" outline, and
previous/next links around `Prose`, and the marketing shell wraps pages in `SiteHeader`, `SiteFooter`,
and `BackToTop`. Installing these recipes previously failed with "does not have starter files yet".
The React shells are also published to the shadcn-compatible registry.
