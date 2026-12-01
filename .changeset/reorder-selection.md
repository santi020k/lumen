---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `ReorderableList` and `SelectionBar`. `ReorderableList` reorders a vertical list by dragging a
handle, by keyboard (Space or Enter to grab, arrow keys to move, Space or Enter to drop, Escape to
cancel), or with optional Move up and Move down buttons, and announces each move politely with
localizable copy. React takes controlled `items` with `onReorder` or uncontrolled `defaultItems`;
Astro and Elements reorder the DOM and dispatch a cancelable `ui:reorder` event with
`{ id, from, to, order }`. `SelectionBar` is a floating bulk-action bar that shows a pluralized
selected count, your actions, and a clear button. It hides at a count of 0, announces count changes
without flooding screen readers, respects the bottom safe-area inset, and can stick to its scroll
container or pin to the viewport while reserving its own space so the last items stay reachable.

`SelectionBar` `locale` only formats the count: the root carries `data-locale` instead of `lang`. React
`SelectionBar` runs a consumer `onBlur` together with its own focus tracking instead of replacing it.
