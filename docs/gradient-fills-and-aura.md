# Brand gradient fills and the Aura theme

Status: proposed on 2026-12-04. Target: Lumen 6.1.0, an additive minor release. Nothing in this
plan changes the 6.0.0 contract; the [before 6.0.0 ships](#before-600-ships) section lists the
small changes that keep 6.1 additive.

This plan adds three things:

1. **Brand gradient fills.** Any named theme or [generated palette](appearance-presets.md#custom-palettes)
   can paint its large filled brand surfaces with a gradient. Themes and palettes that don't opt in
   render exactly as they do today.
2. **A `glow` elevation mode**, next to `soft`, `ring` and `offset`.
3. **Aura**, a new named theme built on both. It changes elevation, shape and typography as well as
   color, so it meets the rule that a theme must change more than color.

When the work lands, move this file to [`archive/`](archive/README.md) and remove its entry from the
[open backlog](feature-roadmap.md#open-backlog).

## Why

Gradient brand fills and lit, glowing surfaces are a common look in current product UI, especially
AI and developer tools. Lumen can't express either today without per-component overrides:

- No token holds a `background` or `background-image` value. Every brand fill uses
  `hsl(var(--brand-solid))` or `hsl(var(--brand))` directly.
- The three elevation modes don't cover brand-tinted light. Lumen 6 removed the glow from dark soft
  themes on purpose, so a glowing look has to be its own mode.

A theme that only swaps a solid brand for a gradient would be a color-only look, which Lumen ships
as a palette. So the gradient is a capability that palettes and themes both use, and Aura is a full
theme that also changes elevation, shape and type.

The [brand guidelines](brand-guidelines.md) say to avoid gradients on ordinary controls. That stays
true for the default look and every existing theme. Gradients are opt-in through Aura or a palette.

## Goals

- One gradient contract that works from a named theme and from `createLumenPalette`.
- `brandSolid` stays the canonical single brand color. It is the fallback wherever a gradient can't
  be drawn, and focus rings, borders, text and charts keep using it.
- Web, Dioxus, SwiftUI, Compose and React Native draw the gradient. GPUI, Figma variables and ArkUI
  fall back to the solid color, and the docs say so.
- No visual change for existing themes. Visual baselines for every current theme must not move.
- Text on a gradient meets WCAG 2.2 AA everywhere along the gradient, not only at its ends.

## Non-goals

- Gradient text, animated gradients and gradient focus rings.
- Gradients on outline, secondary, ghost, soft or status (danger, success, warning) controls.
- Gradient borders. Revisit after Aura ships if rendered review shows a need.
- A page background built into the theme. Aura pairs with the existing `VisualEffect` mesh and
  aurora effects and the aurora `Backdrop` instead.
- Changing the default look, Classic or any other existing theme.
- OKLCH color tokens. Tokens stay HSL triplets.

## Part 1: Brand gradient fills

### Token contract

A brand gradient is an angle and two or three color stops per scheme:

```json
"brandGradient": {
  "angle": 135,
  "light": ["262 72% 52%", "245 67% 55%", "222 82% 46%"],
  "dark": ["262 88% 76%", "241 87% 77%", "222 90% 70%"]
}
```

- Stops use the same `H S% L%` channel format as every other color token.
- Generators always emit three stops. When a source gives two, the generator inserts the Oklab
  midpoint. Natives interpolate in sRGB and the web in Oklab; with an explicit midpoint the two
  results are visually indistinguishable, so no adapter depends on its interpolation space.
- `brandSolid` must be the middle stop, or close to it. It is what a non-gradient surface shows, so
  it should look like the gradient's average.
- `onBrand` must reach 4.5:1 against the gradient at five evenly spaced points
  (0, 0.25, 0.5, 0.75 and 1) in Oklab, in both schemes. Contrast can dip between two passing stops,
  so checking the ends isn't enough.

### Web

Two new public custom properties, both unset by default:

| Property                | Value                                        | Used for                |
| ----------------------- | -------------------------------------------- | ----------------------- |
| `--ui-brand-fill`       | A full `<image>`, normally a linear gradient | Resting filled surfaces |
| `--ui-brand-fill-hover` | The same, with the hover lightness shift     | Hover and pressed fills |

Each component that takes the fill keeps its solid color and layers the gradient on top:

```css
.ui-button--primary {
  background-color: hsl(var(--brand-solid));
  background-image: var(--ui-brand-fill, none);
}

.ui-button--primary:hover {
  background-image: var(--ui-brand-fill-hover, var(--ui-brand-fill, none));
}
```

- With the properties unset, `background-image` is `none` and nothing changes.
- Rules that set the `background` shorthand on these components must become `background-color`,
  because the shorthand resets `background-image`. The default-scope hover override in
  `packages/lumen/styles.css` is one of them.
- Themes and palettes write the gradient as
  `linear-gradient(in oklab 135deg, hsl(…), hsl(…), hsl(…))`. A browser that doesn't support
  `in oklab` drops the declaration and shows the solid color.
- Browsers can't transition between two gradient images, so the hover swap is instant. Phase 1
  decides whether that reads as a flicker. If it does, hover adds a shade layer driven by a
  registered `@property` number that can transition, instead of swapping gradients.
- `@media (prefers-contrast: more)` sets `--ui-brand-fill: none` so contrast-sensitive users get the
  solid color.
- Forced-colors mode drops non-`url()` background images. Each affected component's existing
  forced-colors block also sets `background-image: none` explicitly, so the result doesn't depend
  on browser behavior.

### Components that take the fill

The fill goes only on large filled brand surfaces, where a gradient is visible:

| Takes the gradient                       | Stays solid, and why                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------ |
| Button and IconButton, primary           | Checkbox and Radio: too small for a visible gradient                     |
| Switch track when checked                | Slider: uses native `accent-color`, which only takes a color             |
| Progress bar and Meter value             | Calendar and RangeCalendar selected days: small, repeated cells          |
| ScrollProgress and RouteProgress         | DataTable sort arrows, Stepper markers, Pill, Tabs indicator: thin marks |
| SpeedDial trigger                        | Disabled and loading fills on every component: they keep today's style   |
| Badge, default tone (see open questions) |                                                                          |

Meter and RouteProgress currently fill with `--brand` rather than `--brand-solid`, and in the
default theme those differ (violet and graphite). Both keep their current `background-color`. The
gradient only appears where a theme or palette defines it, so the default look doesn't change.

### Named themes

`brandGradient` becomes an optional field in `readingThemes` in `tokens/lumen.tokens.json`.

- `scripts/lib/named-themes.mjs` validates it: two or three stops, an angle from 0 to 360, and the
  sampled `onBrand` contrast above. Like the other field checks, a failure throws.
- `readingCss` writes `--ui-brand-fill` and `--ui-brand-fill-hover` into the theme's existing
  `generated-light` and `generated-dark` blocks.
- The Swift, Kotlin and React Native emitters write the three stops and the angle into the
  generated theme definitions.

### Palette generator

`createLumenPalette` in `packages/core/src/theme-palette.ts` accepts an optional gradient seed:

```ts
export interface LumenPaletteSeeds {
  // …existing fields
  brandGradient?: { to: string; via?: string; angle?: number }
}

export interface LumenPaletteGradient {
  angle: number
  stops: readonly [string, string, string]
}

export interface LumenPalette {
  light: Record<LumenSemanticColorTokenName, string>
  dark: Record<LumenSemanticColorTokenName, string>
  gradient?: { light: LumenPaletteGradient; dark: LumenPaletteGradient }
}
```

- `brand` is the first stop, so existing seeds keep working.
- **Adding a gradient never changes the 17 color tokens.** The generator picks `brandSolid` and
  `onBrand` exactly as it does today. It then moves each stop's lightness with the existing
  `fitContrast` helper until the chosen label passes at every sample point. The middle stop is the
  Oklab midpoint unless `via` is given.
- The gradient sits next to the color record, not inside it. That keeps the existing tests valid:
  the color record's keys still equal `lumenSemanticColorTokenNames`, and `parseLumenPalette` still
  drops unknown color keys. `parseLumenPalette` learns to keep `gradient`.
- `brandGradient` with `actions: 'ink'` is a `TypeError`. An ink action can't also be a gradient.
- `exportLumenPaletteCss` writes `--ui-brand-fill` and `--ui-brand-fill-hover` through private
  `--_palette-<name>-fill` properties, in the same scheme blocks as the colors. The output still
  contains no `@layer`, `--ui-font`, `--ui-radius`, `--ui-shadow` or `--chart-` values.
- `auditLumenPalette` adds a finding for any sample point below the threshold.
- Theme packs accept only known HSL color tokens today. See [open questions](#open-questions) for
  how `lumenPaletteToThemePack` carries the gradient.
- The docs palette builder (`apps/docs/src/lib/palette-generator.ts` and
  `apps/docs/src/pages/docs/palettes.astro`) gains a gradient end color, an optional middle color
  and an angle, and its preview shows a primary button and a progress bar.

### Adapters

| Adapter      | How the gradient is drawn                                                                                                                                                                                                                                                                | Fallback                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Web          | `--ui-brand-fill` as above                                                                                                                                                                                                                                                               | Solid `background-color`                           |
| Dioxus       | The same CSS, from the generated `assets/lumen.css`. Verify that Dioxus Native (Blitz) renders `linear-gradient`                                                                                                                                                                         | Solid `background-color` declared first            |
| SwiftUI      | A `Hashable` gradient value on `LumenNamedTheme`, resolved into a new optional field on `LumenButtonPalette`. `Primitives.swift` passes a `LinearGradient` to `.background`. The copy that casts the shadow stays solid. Reuse the three-stop pattern in `AIInteractiveComponents.swift` | `brandSolid`                                       |
| Compose      | A gradient value on `LumenNamedTheme`. Material `Button` only takes a solid `containerColor`, so a gradient button follows the `LumenIconButton` pattern: transparent container, then `.clip(shape).background(Brush.linearGradient(…), shape)`                                          | `brandSolid`                                       |
| React Native | `brandGradient` on `LumenThemeDefinition`. `LumenButton` draws an absolutely positioned `react-native-svg` gradient behind its label, as `chart-components.tsx` does. Don't use `experimental_backgroundImage` while it carries the prefix                                               | `backgroundColor: brandSolid`                      |
| GPUI         | gpui-component `ThemeSet` JSON only holds flat colors                                                                                                                                                                                                                                    | `button.primary.background` is `brandSolid`        |
| Figma        | COLOR variables can't hold a gradient, and the plugin writes no paint styles. When reading designs, `collect.ts` skips gradient paints                                                                                                                                                   | `brandSolid` variable; paint styles are later work |
| ArkUI        | Has no named themes yet. Its `LumenTheme` takes palettes, scheme and font only                                                                                                                                                                                                           | Solid custom palette colors                        |

## Part 2: The `glow` elevation mode

`glow` lights raised layers with brand-tinted light instead of only darkening below them.

- **Light scheme:** a brand-tinted 1px hairline, a short neutral contact shadow, and brand-tinted
  ambient shadows on the larger levels.
- **Dark scheme:** the same hairline, a lit top edge (an inset highlight), and a soft brand bloom
  with no vertical offset on the larger levels.
- **Only raised layers glow.** Cards use the small level, which has no bloom. Menus, popovers and
  dialogs use the medium and large levels. Filled brand actions add a bloom tinted with the last
  gradient stop.

Starting values for `shadowRecipes.glow`, to tune in rendered review. In the table, `brand / 0.10`
means `hsl(var(--brand-solid) / 0.10)`, and `ink`, `white` and `black` follow the same pattern.

| Level | Light                                            | Dark                                                                      |
| ----- | ------------------------------------------------ | ------------------------------------------------------------------------- |
| sm    | `0 0 0 1px brand / 0.10`, `0 1px 2px ink / 0.06` | `0 0 0 1px brand / 0.22`, `inset 0 1px 0 white / 0.08`                    |
| md    | sm, plus `0 8px 24px -8px brand / 0.22`          | sm, plus `0 0 24px -6px brand / 0.35` and `0 12px 32px -12px black / 0.6` |
| lg    | md, plus `0 24px 56px -16px brand / 0.28`        | md, plus `0 0 48px -12px brand / 0.40`                                    |

The brand hairline is 1px at low opacity. Focus rings stay a 2px solid outline with an offset, so the
two remain easy to tell apart.

Adapters:

- **Web and Dioxus:** CSS shadows. Add `glow` to `elevations` and `shadowRecipes` in
  `scripts/lib/named-themes.mjs`.
- **SwiftUI:** shadows have no inset or spread. Draw the hairline as a `strokeBorder` and the top
  edge as a one-point stroke filled with a white-to-clear `LinearGradient`. Stack colored
  `.shadow(color:radius:y:)` calls for the bloom. Update the exhaustive switches in
  `ThemeTreatments.swift`.
- **Compose:** add `Glow` to `LumenThemeElevation` and `LumenDepth`. Use `dropShadow` with a
  brand-tinted `Shadow` color, and draw the top edge in `drawWithContent`.
- **React Native:** `boxShadow` already takes layered values, and `inset: true` is available on the
  supported React Native versions. Add a `glowShadows` recipe in `recipes.ts` next to
  `softShadows`.
- **GPUI:** elevation is metadata only. `LumenElevation` gains `Glow`, and the JSON keeps
  `shadow: true`.

## Part 3: The Aura theme

Aura is a bright, expressive theme for AI products, developer tools and launch pages.

| Trait      | Aura                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------- |
| Fill       | Violet-to-blue `brandGradient` at 135°                                                         |
| Light      | Faintly violet near-white canvas, white surfaces, deep indigo ink, white label on the gradient |
| Dark       | Deep indigo-black canvas, light violet-to-blue gradient with a dark indigo label               |
| Accent     | Coral, for the second chart series. It must not match any gradient stop                        |
| Elevation  | `glow`                                                                                         |
| Shape      | 8/12/20px radii, `rounded` controls (not pill), 1px borders, raised cards                      |
| Typography | A new OFL display sans (Geist proposed), heading weight 600, tracking -0.03                    |
| Density    | `comfortable`                                                                                  |

Proposed colors, checked with the sampled contrast rule:

| Scheme | Gradient stops                                | `brandSolid`  | `onBrand`     | Label contrast | `brandSolid` on canvas |
| ------ | --------------------------------------------- | ------------- | ------------- | -------------- | ---------------------- |
| Light  | `262 72% 52%` → `245 67% 55%` → `222 82% 46%` | `245 67% 55%` | White         | 6.75–6.86:1    | 6.55:1                 |
| Dark   | `262 88% 76%` → `241 87% 77%` → `222 90% 70%` | `241 87% 77%` | `248 50% 12%` | 6.53–7.05:1    | 7.15:1                 |

Dark mode uses light stops with a dark label, the way `createLumenPalette` builds dark palettes.
With a white label, the dark stops have to stay mid-tone, and `brandSolid` then reaches only about
3.4:1 on the canvas, which fails for links. The remaining neutrals and the coral accent come from
the theme generator and its audit, not from this table.

How Aura differs from the closest themes:

- **Luminous:** soft elevation, pill controls, Manrope, a solid cyan-teal brand.
- **Glass:** frosted translucent surfaces, Inter, no gradient fills.
- **Signal:** hard offset shadows, 1.5px ink borders, heavy Bricolage Grotesque.

## Where Aura is registered

When Studio was added, about 150 files changed across seven commits. Aura follows the same path.
Generated files are regenerated, never edited by hand.

- **Tokens and generators:**
  - `tokens/lumen.tokens.json`: add `readingThemes.aura`.
  - `scripts/lib/named-themes.mjs`: `readingNames`, `elevations` and `shadowRecipes`, and the
    `brandGradient` validation.
  - `scripts/named-themes.test.mjs`: the test that expects `glow` to throw now expects it to pass.
  - The theme lists in `scripts/generate-component-css.mjs`, `scripts/check-appearance-delivery.mjs`
    and `scripts/generate-gpui-theme.mjs`.
- **Web:**
  - Hand-write `packages/lumen/styles/themes/aura.css` with the `BEGIN:generated-*` markers in place;
    `readingCss` throws if a marker is missing. Then add the `@import` in `packages/lumen/styles.css`.
  - Stylesheet exports in the core, astro, react, elements and lumen `package.json` files, then
    `registry/web-api-baseline.json`.
  - `namedAppearance` in `packages/lumen/src/integration-diagnostics.ts`.
- **Fonts:**
  - Add `fonts/<id>/` and its catalog entry, then run `generate:platform-fonts`.
  - Update by hand: `packages/react-native/src/theme-fonts.ts`, the `LumenThemeFontId` union,
    `packages/gpui-theme/src/fonts.rs`, `apps/docs/src/pages/docs/fonts.astro` and the React Native
    playground fonts.
- **Natives:**
  - Regenerate the Swift and Kotlin named themes and add `packages/react-native/src/themes/aura.ts`
    with its package export.
  - `packages/dioxus/src/theme.rs` (`LumenPreset::Aura`) and `packages/gpui-theme/src/theme.rs`.
  - The playground theme lists and tests for Apple, Android and React Native.
  - The Swift, native and Compose API baselines. This Mac has no JDK, so edit
    `packages/compose/api/lumen-compose.api` by hand in binary-compatibility-validator order.
- **Docs, templates and starters:**
  - `apps/docs/src/data/site-themes.ts` (the MCP build fails if a stylesheet theme has no entry
    here), `apps/docs/src/data/playground-appearances.ts`, `apps/docs/src/lib/palette-generator.ts`
    and its test, and an `apps/docs/src/pages/internal/reading-themes/aura.astro` fixture.
  - `apps/templates/src/lib/themes.ts`, `examples/astro-starter/src/scripts/themes.ts` and the
    starter's stylesheet import.
  - `docs/appearance-presets.md`, `docs/brand-guidelines.md` (scope the gradient guidance to the
    default look), and the package READMEs that list themes.
- **AI surfaces:**
  - `packages/mcp/src/themes.test.ts` (its hard-coded theme list), then regenerate the MCP snapshot.
  - `llms.txt`, `docs/ai-usage.md` and the `skills/` references, then `generate:plugin-package`.
- **Figma plugin:** `apps/figma-plugin/src/targets.ts` and its listing.
- **Tests:** `tests/a11y/reading-themes.spec.ts`, `tests/a11y/appearance-presets.spec.ts` and
  `scripts/component-css.test.mjs` (themes with fonts).
- **Prose counts:** the theme and appearance counts in `README.md`,
  `examples/astro-starter/README.md` and `docs/figma-ai-working-guide.md`.

`lumen create` and ThemeBuilder don't offer product themes, so they don't change.

## Delivery

Each phase is its own branch, merged into `release/v6.1.0` once 6.0.0 has shipped.

1. **Fill contract.** The token field and validator, the web properties, the component changes, the
   palette generator and audit, and the docs palette builder. Exit check: visual baselines for every
   existing theme are unchanged, and a palette with a gradient renders it on every listed component.
2. **Glow and Aura on the web.** The `glow` recipe, `aura.css`, the font, Dioxus and the docs,
   templates and starter entries. Exit check: rendered review in both schemes at mobile and desktop
   sizes, and the a11y suites pass.
3. **Native adapters.** SwiftUI, Compose and React Native gradients and glow, playgrounds and
   captures. Exit check: simulator and emulator captures in both schemes, including the large-text
   setting.
4. **Remaining surfaces.** GPUI, Figma plugin, MCP, AI references, the changelog entries and a
   release note. No migration is needed.

## Tests and acceptance

- **Core:** `theme-palette.test.ts` covers gradient seeds, the unchanged 17 tokens, the sampled
  contrast fitting, the `actions: 'ink'` error, CSS output and parsing. Add an adversarial sweep
  across hues like the existing one.
- **Generators:** `scripts/named-themes.test.mjs` covers the new field, `glow`, and failing contrast;
  `scripts/component-css.test.mjs` covers the Aura output.
- **Native:** `NamedThemeTreatmentTests.swift`, `NamedThemeTest.kt` and the React Native
  `theme.test.ts` and `theme-appearance.test.tsx` cover Aura and the solid fallbacks.
- **Browser:** the a11y theme specs, a forced-colors pass that confirms brand fills fall back to
  system colors, and a `prefers-contrast: more` pass that confirms the solid fill.
- **Visual baselines:** add Aura pages. No existing baseline moves.

Aura is done when it renders correctly on web, Dioxus web, SwiftUI, Compose and React Native, falls
back cleanly on GPUI, Figma and ArkUI, and its docs, starter, templates and MCP entries are live.

## Before 6.0.0 ships

These small changes keep 6.1 additive:

- **Done: GPUI appearance enums are non-exhaustive.** `LumenPreset` already had
  `#[non_exhaustive]`. `LumenControlShape`, `LumenElevation` and `LumenDensity` in
  `packages/gpui-theme/src/theme.rs` now have it too, so adding `Glow` in 6.1 won't break
  downstream `match` expressions.
- **Decide on GPUI's fixed-length lists.** `LumenPreset::ALL` is `[Self; 7]` and `fonts::ALL` is
  `[LumenFontFace; 4]`. Adding Aura and its font changes those types to `[Self; 8]` and
  `[LumenFontFace; 5]`, which breaks code that names the length. Either say in the crate docs that
  these lengths can grow, or expose them as `&'static [_]` slices before 6.0.0 is published.
- **Say that theme enums can grow.** In the 6.0 contract and the native READMEs, note that
  elevation, font and preset enums can gain cases in minor releases, so consumers should include a
  default branch. Swift and Kotlin consumers with exhaustive switches would otherwise break on a
  minor release.

## Open questions

1. **Name.** Aura, Prism or Halo.
2. **Font.** Geist (OFL), Plus Jakarta Sans (OFL), or reuse Manrope or Inter to avoid a new font. A
   new font adds more than 20 generated files, including a license notice for each adapter.
3. **Colors.** Violet to blue as proposed, or magenta to violet.
4. **Badge and selected calendar days.** Include them in the gradient set, or keep them solid.
5. **Theme packs.** Add an optional `brandGradient` field to the theme pack format, or let packs
   fall back to the solid color in 6.1.
6. **Hover.** Accept the instant gradient swap, or add the shade layer that can transition.

## Later

- A **Mono** theme: a monospace face, 0–2px radii, hairline borders, no shadows and compact
  density, for developer and AI tools. It needs a mono font in the catalog and its own plan.
- Figma paint and effect styles, so gradients and shadows reach the Figma library.
- Named themes for ArkUI.
- Gradient borders, if rendered review of Aura shows a need.
