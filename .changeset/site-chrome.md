---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `SiteHeader`, `SiteFooter`, and `AppHeader` for website and app chrome. `SiteHeader` takes a
brand, primary links, and actions; on narrow widths the links and actions collapse behind a menu
toggle that closes on Escape, on link activation, or when the header widens. Without JavaScript the
links stay visible and wrap below the brand. Every `SiteHeader` gets `data-scrolled` once the page
scrolls, which adds a border; a sticky header also shrinks. `SiteFooter` lays out a brand column,
link groups, and a legal row. `AppHeader` frames an app shell's top bar with leading, title, status,
and actions parts; long titles truncate and status wraps below on narrow widths. In Web Components,
mark parts with `data-slot` (for example `data-slot="site-header-brand"` or
`data-slot="app-header-status"`); other children become the navigation or title. Like a native
`<header>` or `<footer>`, `lumen-site-header` and `lumen-app-header` are a banner landmark and
`lumen-site-footer` is a contentinfo landmark only outside `article`, `aside`, `main`, `nav`, and
`section`.
