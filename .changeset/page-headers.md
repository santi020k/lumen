---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `PageHeader`, `SectionHeader`, and `Hero` for the eyebrow, title, description, and actions block
you used to build by hand. `PageHeader` renders a `<header>` with an `h1` by default, an optional
leading icon or avatar, and actions that sit at the end on wide containers and wrap under the text on
narrow ones. `SectionHeader` uses the same parts with an `h2`, a smaller title, and an optional count
that screen readers hear as part of the heading. `Hero` is a landing section labelled by its heading,
with a lede, actions, a footnote for an install command, and an aside that sits beside the copy in the
default `split` layout or under it in `centered`. Pick the heading element with `headingLevel`; values
outside 1 to 6 are clamped. Core exports `resolveLumenHeadingLevel` and `resolveLumenHeroLayout`.
