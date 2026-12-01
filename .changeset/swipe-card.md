---
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
"@santi020k/lumen-react-native": minor
---

Add `SwipeCard`, a card people swipe toward the start or end to choose one of two actions, such as
skip or save. A cue fades in while dragging; the card commits past 35% of its width or on a quick
flick and springs back otherwise. Every action is also a visible button below the card, and the
focused card accepts ArrowLeft and ArrowRight, following the writing direction in RTL. Each commit
fires `ui:swipe` (Astro and Elements) or `onSwipe` (React) once and is announced politely. Vertical
drags keep scrolling the page, and reduced motion commits without the fly-out. React Native adds
`LumenSwipeCard`, built on `PanResponder` and `Animated` with accessibility actions and the same
visible buttons. The pure decision helpers are exported from `@santi020k/lumen-core/swipe-card`.
