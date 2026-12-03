---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-react-native": minor
"@santi020k/lumen-tokens": minor
---

Add Studio, a dense and quiet product theme for pro tools such as editors, consoles and admin
workspaces. It replaces the color-only Lumen 5 Studio preset with a theme that changes shape, density,
elevation and type, as well as color:

- **Color:** pure grays with ink primary actions, one blue for links, selection, focus and the first chart
  series, and a violet accent for the second series.
- **Shape and elevation:** 4, 6 and 8px radii. Surfaces are flat, with full-strength hairline borders and no
  card shadows. Menus, popovers and dialogs keep a ring and shadow so they stand apart from the page.
- **Density and type:** 32px controls and 13px control text on fine pointers. Touch screens keep 44px
  targets and 16px field text. Inter is the font, with tabular figures in stats and tables.

Apply it with `data-lumen-preset="studio"`. Full CSS includes it; selective installs import
`styles/themes/studio.css` from the umbrella, Core, Astro, React or Elements package. Native apps use
`LumenNamedTheme.studio` on SwiftUI, `LumenNamedThemes.Studio` on Compose and `studioTheme` from
`@santi020k/lumen-react-native/themes/studio`.
