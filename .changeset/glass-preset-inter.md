---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-tokens": patch
---

The `glass` appearance preset now uses the bundled Inter foundation font, like the default preset.
It previously kept the Lumen 5 `"Montserrat", "Avenir Next", "Segoe UI", sans-serif` stack.
Lumen doesn't register the plain `Montserrat` family, so most browsers rendered a system fallback. The
canonical tokens, the generated `theme-presets` definitions, `styles/effects/glass.css`, the full
and critical stylesheets, and the Dioxus stylesheet all change. To keep the previous glass
typography, set `--ui-font` inside `[data-lumen-preset="glass"]` in your application CSS. Native
presets don't carry a font and are unchanged.
