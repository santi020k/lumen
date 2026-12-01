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
links stay visible and wrap below the brand. A sticky header gets `data-scrolled` once the page
scrolls so it can add a border and shrink. `SiteFooter` lays out a brand column, link groups, and a
legal row. `AppHeader` frames an app shell's top bar with leading, title, status, and actions parts;
long titles truncate and status wraps below on narrow widths.
