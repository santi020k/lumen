---
"@santi020k/lumen": patch
"@santi020k/lumen-core": patch
"@santi020k/lumen-astro": patch
"@santi020k/lumen-react": patch
"@santi020k/lumen-elements": patch
"@santi020k/lumen-react-native": major
"@santi020k/lumen-tokens": major
---

Complete the prepared Lumen 6 breaking migration from the Field, Clay and KinJar themes and the Lumen 5 Studio preset to generated palettes. Lumen retains Santi020k Mono and the style presets that change
typography, shape, elevation or density (Paper, Luminous, Voltage, Signal, Classic, santi020k, Default and
Glass) and generates colors for everything else.

**Added.** `createLumenPalette(seeds)` in `@santi020k/lumen-core` builds light and dark semantic colors
from a brand color. You can also pass an accent, a neutral hue and tint, monochrome ink actions, and an
AA or AAA contrast target. Every text and action pair meets that target in both schemes.
- `exportLumenPaletteCss(name, palette)` emits CSS that applies with `data-lumen-palette="<name>"`, on its
  own or with any `data-lumen-preset` style.
- `lumenPaletteToThemePack(name, palette)` feeds the Figma and native theme-pack exporters.
- `parseLumenPaletteSeeds`, `parseLumenPalette` and `auditLumenPalette` validate and check stored input.
- `lumenPaletteStarters` offers Field, Clay, KinJar and Studio starting points based on the retired themes.
- The docs add an interactive palette generator at `/docs/palettes`.

**Removed (breaking).**
- The Field, Clay and KinJar reading themes are gone everywhere:
  - their stylesheets and `data-lumen-preset` values;
  - React Native `fieldTheme`, `clayTheme` and `kinjarTheme` and their `./themes/*` subpaths;
  - `LumenNamedTheme.field`, `.clay` and `.kinjar` on SwiftUI;
  - `LumenNamedThemes.Field`, `.Clay` and `.Kinjar` on Compose;
  - the Dioxus `LumenPreset` variants.
- The Studio appearance preset is gone: `createThemePreset('studio')` and the ThemeBuilder option, plus
  `LumenThemePreset.studio` and `LumenThemePreset.Studio` on native. `data-lumen-preset="studio"` now selects
  the new Studio product theme, which has its own changeset.

**Migration.**
- Field or Clay: keep the default style and apply a palette generated from the matching starter.
- KinJar: switch to `data-lumen-preset="luminous"` (or the Luminous named theme on native) and apply the
  KinJar starter palette.
- Studio: switch to the Studio product theme (`LumenNamedTheme.studio` on SwiftUI, `LumenNamedThemes.Studio` on
  Compose, `studioTheme` on React Native). For a look closer to Lumen 5, apply the Studio starter palette with
  flat elevation and a 0.6 radius scale from the theme builder instead.
- On native, export the palette with `lumenPaletteToThemePack` and `exportLumenThemePackNative`.

Starters keep the retired brand and accent colors but use the generator's neutral scale, so surfaces can
shift slightly. Copy the old values into your own CSS or theme pack if you need an exact match.
