---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": patch
---

Add two CSS-only scroll-linked components shaped by santi020k.com's GSAP effects.

- `Parallax` moves its direct children while the root crosses the viewport, with `from` and
  `to` offsets as percentages of each child's height, a constant `zoom`, and `clip` for framed
  images. The root names a view timeline and never moves; children use the individual
  `translate` and `scale` properties, and a `figcaption` or nested `Parallax` stays put.
- `ViewProgress` scrubs a registered, non-inherited `--ui-view-progress` number from 0 to 1 on
  its own root across a `cover`, `contain`, `entry`, or `exit` range, for consumer styles such
  as flattening a sheet's arc.
- Both run on CSS scroll-driven animations with no JavaScript, and stay static where those are
  unsupported or motion is reduced (`Parallax` children rest in place; `ViewProgress` rests at 1).
- Core exports `resolveLumenParallax`, `lumenParallaxStyleProperties`, and
  `normalizeLumenViewProgressRange` so adapters clamp input the same way.
