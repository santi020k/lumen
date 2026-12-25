---
"@santi020k/lumen": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react": minor
---

Deprecate `AnimatedPortrait`, `Affix`, `Direction`, `Marker` and `Note`. They keep working for the rest of Lumen 7. Use `Image` with `Badge`, `position: sticky`, the `dir` attribute, `Badge` with `dot` or `StatusDot`, and `Callout` instead. `lumen doctor` lists their imports, elements and stylesheets as `deprecated-component` notices.
