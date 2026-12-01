---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Add `PageHeader`, `SectionHeader`, and `Hero` for the eyebrow, title, description, and actions block
you used to build by hand. In Astro and React, `PageHeader` renders a `<header>` with an `h1` by
default, an optional leading icon or avatar, and actions that sit at the end on wide containers and
wrap under the text on narrow ones. `SectionHeader` uses the same parts with an `h2`, a smaller
title, and an optional count that screen readers hear as part of the heading. `Hero` is a landing
section labelled by its heading, with a description, actions, a footnote block that can hold an
`InstallCommand`, and an aside that sits beside the copy in the default `split` layout or under it
in `centered`. Pick the heading element with `headingLevel`; values outside 1 to 6 are clamped. In
Web Components, `lumen-page-header` and `lumen-section-header` have no landmark role and
`lumen-hero` is a region labelled by its title. Set `heading`, `eyebrow`, `description`,
`heading-level`, and `count` (section header) to generate the parts, or author them as `data-slot`
children. Core exports `resolveLumenHeadingLevel`, `resolveLumenHeroLayout`, and
`resolveLumenOptionalText`.
