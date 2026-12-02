---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-mcp": patch
---

Make the `Transfer` empty state translatable and name each Astro list by its title.

- An empty list now shows a `.ui-transfer__empty` paragraph instead of the English `No items` text
  that the stylesheet generated, so translations and screen readers get the real message. Astro and
  React accept `emptyLabel` (default `No items`); pass a translated label for other locales.
- The message carries `data-ui-transfer-empty="source"` or `"target"` and the `hidden` attribute
  while its list has items. The Astro runtime and `lumen-transfer` update it after every move and
  when they bind, so authored Elements markup can include the paragraph for each list.
- Astro lists now set `aria-labelledby` to their visible `sourceTitle` and `targetTitle`, matching
  React. The title ids derive from the root `id`, or from a per-render counter when it has none.
