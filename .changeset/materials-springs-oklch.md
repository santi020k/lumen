---
"@santi020k/lumen": minor
"@santi020k/lumen-core": minor
"@santi020k/lumen-astro": minor
"@santi020k/lumen-react": minor
"@santi020k/lumen-elements": minor
"@santi020k/lumen-mcp": patch
"@santi020k/lumen-tokens": minor
"@santi020k/lumen-react-native": minor
---

Add spring motion, OKLCH color values and a layered material treatment.

- **Springs.** The token document has a `motion.spring` group (`fast`, `standard`, `slow`, `bouncy`). Each spring is a unit-mass `dampingRatio` and `stiffness`.
  - The web gets `--ui-spring-<name>` `linear()` easings plus matching `--ui-spring-<name>-duration` values. Browsers without `linear()` fall back to `--ui-ease-emphasized`.
  - Core and React Native export `lumenSprings`, and `lumenMotion` gains `spring*` strings.
  - SwiftUI adds `LumenSpring` and `LumenMotion.<name>Spring` with an `animation`. Compose adds `LumenSpring.spec()` and `LumenMotion.<Name>Spring`. ArkUI gains the same values.
  - Spatial movement now uses springs: button press, interactive cards, menus, popovers, selects, dialogs, sheets, drawers, toasts and the switch thumb. Color and opacity keep the cubic Bézier easings.
  - Reduced motion still removes the movement.
- **OKLCH.** The generator now derives OKLCH values from the canonical sRGB colors.
  - Core and React Native export `lumenOklchColorTokens` and `lumenChartOklchColorTokens`.
  - CSS adds `--ui-color-<name>` aliases for every semantic color. They are derived with relative color syntax from the HSL channel tokens, so theme and preset overrides still apply. Browsers without relative color get the sRGB value.
  - The HSL channel tokens (`--brand`, `--surface` and the rest) remain the source of truth.
  - Filled actions retain contrast-fitted palette colors during hover; tactile shadows provide state feedback.
- **Materials.**
  - The default theme's `--ui-shadow-sm`, `-md` and `-lg` are now layered contact and ambient shadows.
  - In dark mode each shadow adds a 1px inset top highlight in place of a heavier drop shadow.
  - Filled buttons get a 1px tactile edge and an inset pressed state.
  - `lumenShadow` and the default preset follow the new values. Classic, the reading themes, the santi020k themes and generated themes keep their own shadows.
