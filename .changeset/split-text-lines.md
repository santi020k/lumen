---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": patch
---

Give `SplitText` a stagger budget and a line mode, shaped by santi020k.com's GSAP headings.

- `maxDelay` (Elements: `max-delay`) caps the delay of the last item in milliseconds. CSS
  derives the step as `min(stagger, maxDelay / last index)`, so long headings shorten the
  stagger instead of dragging on. Adapters write `--ui-split-last` and `--ui-split-max-delay`
  beside `--ui-split-stagger`.
- `by="line"` renders words and staggers each rendered line as one step. The Astro runtime,
  React, and Elements group the words after layout with Core's `bindLumenSplitTextLines` and
  regroup after resizes and font loads; without JavaScript the words rise one by one.
- Core exports `lumenSplitTextStyleProperties` and `normalizeLumenSplitTextMaxDelay`.
