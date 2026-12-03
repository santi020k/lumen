---
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen": minor
---

Finish the starter's text, feedback, and motion contracts. SplitText keeps one real text copy
while drawing its decorative fragments from attributes. VisuallyHidden preserves adjacent
punctuation. RevealGroup keeps already visible controls stationary when enhancement loads, and
ScrollProgress waits for its first measured value before showing the track.

Toast and programmatic toast APIs accept `announce: 'off' | 'polite' | 'assertive'`. Use `off`
when another status region announces the same outcome. Individual toast defaults are unchanged;
ToastViewport now defaults to `aria-live="off"` so it does not duplicate child announcements.
Explicit static `aria-live` and `role` overrides remain authoritative. Dioxus mirrors the text
contract and exposes `ToastAnnounce` with the same announcement ownership. Unsupported Dioxus
renderers retain a visible static SplitText label without relying on CSS-generated attribute text.
