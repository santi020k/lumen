---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": patch
---

Add scroll-linked speed to `Marquee`, shaped by santi020k.com's GSAP velocity band.

- `velocity="boost"` speeds the loop up with window scroll speed, one extra loop speed per 220 px/s
  up to seven times, and eases it back over about a second. `velocity="follow"` also reverses the
  loop while the page scrolls up.
- It changes the CSS animation's playback rate, so the pause control, hover and focus pausing, and
  reduced motion keep working. It reacts only while the band is on screen, catches up when the band
  scrolls back into view, and covers vertical bands too.
- Astro requires `<UIPrimitives />`, which loads a small controller only for bands that set
  `velocity`; React adds a
  hidden client binder only then, so other bands still render on the server; Elements bind in the
  element. Core exports `bindLumenMarqueeVelocity`, `resolveLumenMarqueeBoost`,
  `easeLumenMarqueeRate`, and `normalizeLumenMarqueeVelocity`.
