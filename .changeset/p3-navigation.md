---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `PageNav`, `HeadingAnchor`, `RouteProgress`, and `LoadMore`. `PageNav` links to the previous and
next pages of a series with localizable direction labels, the destination title, and optional
position text such as "Part 2 of 5"; either side is optional, unsafe destinations are dropped, and
the arrows flip in right-to-left layouts. `HeadingAnchor` wraps an h2–h6 section heading with a
permalink that works as a plain fragment link without JavaScript; with script, a CopyButton copies
the section's absolute URL. Its controls appear on hover or focus and stay visible on touch screens.
`RouteProgress` is a thin top loading bar for page transitions that waits 150ms before showing,
trickles toward the end, and completes when the navigation finishes. Astro follows View Transitions
events and listens for `ui:route-progress-start` and `ui:route-progress-done`, React takes a
controlled `active` prop, and Elements exposes `active`, `start()`, and `done()`. It is a named
progressbar only while visible and stays static with reduced motion. `LoadMore` requests the next
page of a feed from a button or, with `auto`, an IntersectionObserver sentinel. It never fetches:
it emits `onLoadMore` or a cancelable `ui:load-more` event, and your code updates `loading`,
`hasMore`, and `error`. It shows idle, loading, error-with-retry, and done states, keeps focus on
the button or moves it to the first new item with `focusNewItems`, and politely announces how many
items were added. With `href` it works without JavaScript as a link to the next page.

`LoadMore` `locale` only formats counts: the root carries `data-locale` instead of `lang`, so it no
longer changes the language screen readers use for the surrounding content. React `LoadMore` forwards
a consumer `ref` to the root while keeping its own, and `HeadingAnchor` in Astro renders a plain
heading without a permalink when `id` is missing or blank instead of throwing.
