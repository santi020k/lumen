---
"@santi020k/lumen": patch
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": patch
---

`ButtonLink` gains an `outline` variant that matches Button's outline style, and it now takes its
height from the shared Button token. It used to fix every styled ButtonLink at 44px, 4px taller than
the Buttons beside it on desktop; it now measures 40px there and still rises to 44px on touch
screens and narrow viewports. Icon-shaped links follow the same size as icon Buttons. In the
santi020k theme, outline Buttons and ButtonLinks use the theme's 0.75rem button radius like the
other filled variants.

`ShareLinks` actions now use the same control height as Buttons, so they reach 44px on touch
screens and narrow viewports instead of staying at 40px.

To keep the previous fixed 44px ButtonLink, set `min-height: 2.75rem` on `.ui-button-link` in your
application CSS.
