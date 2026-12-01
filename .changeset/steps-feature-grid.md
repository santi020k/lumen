---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `Steps` and `FeatureGrid` for the numbered quick-start lists and feature grids you used to build
by hand. `Steps` renders an ordered list of `StepsItem` children, each with a title heading, a body
for text, code, or an install command, and a marker that shows the step number or your own "01",
letter, or icon. Set `start` to begin at another number and `layout="rail"` to draw a line between
markers. Markers stay hidden from screen readers, which already announce each position; use
`announceMarker` when a custom marker means something more. Use `Stepper` instead to show progress
through a task. `FeatureGrid` renders a list of `FeatureGridItem` children with an optional
decorative icon or index, a title, a description, and an optional title link. `columns` caps the
grid at 2, 3, or 4 columns and it drops to fewer as it narrows; `variant="card"` frames each feature
and makes the whole card clickable when it has a link. Both work without JavaScript. Core exports
the resolvers they share.
