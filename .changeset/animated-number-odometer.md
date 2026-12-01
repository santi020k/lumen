---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": patch
---

Add an odometer variant to `AnimatedNumber`, shaped by santi020k.com's year marks.

- `variant="odometer"` puts each digit on a reel that rolls a full turn into place the first
  time the number is seen, staggered by digit, over the `scene` duration unless `duration` is
  set. Separators, affixes, and non-ASCII digits stay plain text, and one visually hidden copy is
  read aloud.
- Each digit keeps a hidden copy of itself, so the number keeps its width and text baseline while
  a generated reel rolls behind a `clip-path`; copying or searching the page finds the number
  once. The number stays one left-to-right run that never wraps between digits. Without
  JavaScript, with reduced motion (system or `data-ui-motion="reduce"`), and in print the reels
  rest on the final value.
- `grouping` (default `true`; Elements `grouping="false"`) turns the thousands separator off for
  years and identifiers, in both variants.
- The reels use the shared reveal controller in the Astro runtime, React, and Elements. Core
  exports `splitLumenOdometer`, `lumenOdometerMaxReels`, and `normalizeLumenAnimatedNumberVariant`.
- React's count animation now cancels its frame on cleanup.
