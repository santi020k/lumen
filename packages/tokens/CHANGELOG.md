# @santi020k/lumen-tokens

## 7.2.0

### Minor Changes

- Adapt native banners and statistics to larger text, handle pasted international phone numbers and share Spanish phone labels. Improve wearable progress and status readability.

## 7.1.0

### Minor Changes

- Add the Dots theme in light and dark. Import `styles/themes/dots.css` and set `data-lumen-preset="dots"` for orange actions, pill controls, halftone cards and dotted progress. Native adapters share the colors and Geist typography. Pair the theme with DotStatus and DotProgress for live feedback.

### Patch Changes

- Read the default labels of the Compose navigation bars, AI components and `LumenTour` from the shared strings, so TalkBack announces them in Spanish on Spanish devices. English text and labels you pass yourself stay the same. The shared string catalog gains 22 labels.

- Add seven English and Spanish carousel strings for native carousel controls and slide positions.

## 7.0.0

### Major Changes

- Align the token package with Lumen 7 under the shared major policy.

### Minor Changes

- Publish shared English and Spanish control labels through the lumen.strings.json subpath.

- Add the Mono preset with JetBrains Mono, square corners, flat cards and compact controls.

- Share named motion defaults across platforms. Aura and Signal start expressive, Studio starts calm, and explicit motion choices take priority.

- Add type roles and page rhythm. The canonical tokens gain eleven roles under
  `typography.text-style`, from `display` to `micro`, exposed on the web as `--ui-text-<role>` and
  `--ui-text-<role>-leading`. Components share these roles, including headings that previously used
  local sizes. `Typography` takes a `variant` to apply one role. Heading slots read `--ui-font-heading`,
  falling back to the face they inherit, and Paper sets its serif through it, so WorkspacePanel,
  ErrorState and Empty titles now share Paper's serif. Spacing gains `4xl`, `5xl` and a fluid `page`
  role: Stack and Grid accept them as `gap`, and Hero's block padding uses `page`, which grows from
  48px on phones to 96px. Theme presets, theme packs and the theme builder carry `ui-space-4xl` and
  `ui-space-5xl` and scale them with density; packs without them still import. Core exports
  `lumenTextRoles`, `lumenTextStyles` and `normalizeLumenTextRole`, and React Native gains the text
  size, line height and spacing constants.

## 6.0.0

### Major Changes

- Share the Lumen major version. This package moves from 4.x to 6.0.0 with the rest of Lumen 6, and every published Lumen package now keeps the `@santi020k/lumen` major version.

- Replace the default Lumen visual foundation with cool neutral surfaces, graphite primary actions,
  violet selection accents and bundled Inter typography; the 6/10/12px corner scale is unchanged.
  Theme exports and native foundations share the new defaults; existing named themes retain their own palettes.
  Applications using default tokens adopt this appearance automatically on upgrading to v6. Existing
  custom theme overrides remain authoritative. React Native custom fonts still require host font
  registration; Android keeps its system fallback unless static font weights are registered.

- Complete the prepared Lumen 6 breaking migration from the Field, Clay and KinJar themes and the Lumen 5 Studio preset to generated palettes. Lumen retains Santi020k Mono and the style presets that change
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
  - `lumen.tokens.json` drops `readingThemes.field` and `themePresets.studio` from its
    `com.santi020k.lumen` extension. Figma and token tools that read them should use a generated
    palette or the new `readingThemes.studio` entry.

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

### Minor Changes

- Add three optional product themes with bundled open-licensed fonts. Luminous pairs cool neutrals and cyan-teal actions with Manrope, pill buttons and soft brand-tinted shadows. Luminous remains an optional product theme. Voltage is a dense product theme with graphite neutrals, indigo actions, Inter, tabular numbers, ring outlines and compact controls on fine pointers. Signal is a graphic theme with vermilion actions, Bricolage Grotesque display headings, 1.5px ink borders and solid offset shadows. Import `styles/themes/<name>.css` and set `data-lumen-preset="luminous|voltage|signal"` on the web; each stylesheet self-hosts its OFL font from `fonts/` and loads it only when themed text renders. React Native, SwiftUI and Compose expose the same themes with bundled variable fonts. Font licenses ship in `FONT_NOTICES.md`.

- Tune the default Lumen status and chart colors to the brand palette. Danger, success, and warning
  now meet 4.5:1 as text on light surfaces, destructive buttons use white text on a deeper red, and
  chart series 3–8 are less saturated while keeping 3:1 against surfaces.

  Polish component states: loading buttons keep their label, disabled buttons use flat neutral colors,
  only solid buttons lift on hover, the select chevron is a line chevron, glass fields keep a visible
  border and chevron, and an alert with a leading icon places it in its own column with a tone color.

  Remove doubled table borders: the last body row and its row header no longer draw a line under
  the frame, row headers share the body divider tone, prose table rules no longer restyle Table or
  DataTable markup, and sticky-column tables give the whole header row the pinned cell's fill.

- Add Lumen Classic, an opt-in theme that keeps the Lumen 5 default look on top of the v6 foundation:
  warm paper neutrals, a deep teal brand, bundled Montserrat typography, 6/10/12px radii, the Lumen 5
  shadows and teal chart emphasis, with the v6 accessible status colors. The redesigned v6 default is
  unchanged. Import `styles/themes/classic.css` and set `data-lumen-preset="classic"` on the web, or use
  `classicTheme` from `@santi020k/lumen-react-native/themes/classic`, `LumenNamedTheme.classic` and
  `LumenNamedThemes.Classic` on React Native, SwiftUI and Compose. Full CSS includes Classic.
  Montserrat joins the self-hosted OFL theme fonts in the web, React Native, SwiftUI and Compose packages.

  The docs and template toolbars now offer a searchable gallery of all fourteen web theme families,
  with light/dark palette swatches, descriptions, persistent selection, and keyboard focus return.

- Add an editorial motion layer shaped by santi020k.com's entrances.

  - Motion tokens gain `entrance` (700ms) and `scene` (1000ms) durations and `in-out` and
    `accelerate` easings across CSS (`--ui-duration-entrance`, `--ui-duration-scene`,
    `--ui-ease-in-out`, `--ui-ease-accelerate`), theme tokens, Core `lumenMotion`, and the
    Swift, Compose, React Native, and ArkUI token adapters.
  - `ScrollReveal` and `RevealGroup` accept `animation="curtain"`, which uncovers content from
    its bottom edge while direct media settles from a slight zoom, and `animation="rule"`, which
    draws a divider from the start edge. Both clip only while they animate and honor reduced
    motion. A new `distance` prop (`sm`, `md`, `lg`) sets slide-up travel; `md` keeps the
    previous 1.5rem.
  - `ScrollReveal`, `RevealGroup`, `SplitText`, and `AnimatedNumber` accept the `entrance` and
    `scene` durations. `animateLumenPresence` accepts them too. `MotionGroup` and `ChartMotion`
    keep the `fast`, `standard`, and `slow` interaction durations.
  - The optional Tailwind bridge adds `ease-ui`, `ease-ui-emphasized`, `ease-ui-in-out`, and
    `ease-ui-accelerate` utilities.

  Fixes:

  - Per-component CSS (`styles/components/scroll-reveal.css`, `reveal-group.css`,
    `split-text.css`, and `animated-number.css`) now includes the reveal variants and motion
    durations. Before, selective imports, the Astro default, dropped `slide-up` and `scale`
    and fell back to the slow duration for every `duration` value.
  - `lumen-reveal-group` honors `stagger="0"` instead of falling back to 80ms.
  - `lumen-scroll-reveal` and `lumen-reveal-group` observe `distance` changes after connection.

- Add the v6 surface foundations that native adapters need to match the web design:

  - `shadow.light` and `shadow.dark` (`sm`, `md`, `lg`) mirror `--ui-shadow-sm`, `-md` and `-lg` as
    design-token shadow values.
  - `control.height` (`sm` 36, `md` 44, `lg` 48 on touch), `control.focus` (ring width, halo width
    and halo opacity) and `control.disabled-opacity`.
  - `mix` weights for sRGB color mixing: `card-border`, `invalid-border`, `tone-surface` and
    `tone-border`. Adapters mix theme colors at runtime, so custom themes derive matching surfaces.

  The platform generators emit these as `lumenShadows`, `lumenControlHeights`, `lumenControlMetrics`
  and `lumenColorMix` in TypeScript, and as `LumenShadows`, `LumenControlMetrics` and `LumenColorMix`
  in SwiftUI, Compose and ArkTS.

- Reorder the default categorical chart series so neighboring series stay distinct.

  - The series now run indigo, green, gold, teal, rose, purple, orange, slate (Lumen 5.4 ran deep teal,
    green, purple, orange, rose, teal, gold, slate). `series-1` changes from deep teal `#0E6077` to
    indigo `#4A2CDD` in light mode, so single-series charts change color too. Charts with two to four
    series no longer put two cool violets next to each other, and the first three colors stay apart
    under common color vision deficiencies.
  - Light, dark and santi020k mono themes use the new order. Lumen Classic keeps its Lumen 5 palette.
  - WaterfallChart decreases default to `series-5` (rose) instead of `series-3`, so they keep a warm
    decrease color against green increases. A `tone` set on a step still wins.

  Migration: charts that pin a tone by index, such as `tone="series-3"`, now draw gold instead of
  purple. Use `series-6` to keep purple, `series-7` for orange, `series-4` for teal and `series-3` for gold.

- Give TagGroup tags the control radius and keep the 6/10/12px corner scale under the new foundation.

  - The default radius scale stays 6/10/12px (`--ui-radius-sm`, `--ui-radius`, `--ui-radius-lg`).
    Buttons and fields use 6px, panels such as alerts, menus and accordion items use 10px, and cards
    and dialogs use 12px. The token document, generated SwiftUI, Compose, React Native, ArkUI and core
    values, and the Glass preset that scales from it all follow.
  - TagGroup tags are 6px rounded rectangles instead of full pills, so selectable and removable tags
    share the button corner. Read-only Badge, Pill, switches and segmented controls keep their rounded
    shape, which keeps status labels distinct from actions.
  - Named themes with their own radii (Paper, Luminous, Voltage, Signal, Studio and Classic) are
    unchanged.

- Add spring motion, OKLCH color values and a layered material treatment.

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

- Add Studio, a dense and quiet product theme for pro tools such as editors, consoles and admin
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

- Add the Aura reading theme, a `glow` elevation value and an optional `brandGradient` field to
  `readingThemes`: an angle and two or three HSL stops per scheme. Aura pairs Geist, glow elevation and
  a violet-to-blue gradient, with `brandSolid` as the solid fallback for adapters that can't draw it.
  Existing themes are unchanged.

### Patch Changes

- The `glass` appearance preset now uses the bundled Inter foundation font, like the default preset.
  It previously kept the Lumen 5 `"Montserrat", "Avenir Next", "Segoe UI", sans-serif` stack.
  Lumen doesn't register the plain `Montserrat` family, so most browsers rendered a system fallback. The
  canonical tokens, the generated `theme-presets` definitions, `styles/effects/glass.css`, the full
  and critical stylesheets, and the Dioxus stylesheet all change. To keep the previous glass
  typography, set `--ui-font` inside `[data-lumen-preset="glass"]` in your application CSS. React
  Native, SwiftUI and Compose use bundled Inter for Glass and the santi020k theme too.

- Add optional localized Stat trends, sheet and dialog close buttons, framed settings groups,
  schedule current-time markers, Kanban card metadata, and menu separators. Preserve visible
  Kanban move actions and keep Classic cards flat with full-strength borders.

## 4.1.0

### Minor Changes

- Share light and dark colors, native radii and editorial heading preferences for Paper and Field in the reading theme extension.

### Patch Changes

- Refresh the default light and dark palettes with warm paper surfaces, charcoal, and deep cyan actions. Chart accents and text roles follow the same palette across platforms.

## 4.0.0

### Minor Changes

- Add canonical Default, Studio and Glass appearance presets, scoped web styling and ThemeBuilder radius, spacing and border customization. Native adapters expose preset palettes and explicit surface material with opaque fallbacks. Swift and Compose consumers must rebuild for the updated theme and surface signatures; see the appearance presets guide.

- Prepare the v4 content-flow contract: canonical gap sizes, semantic related/group/section gaps,
  Card density and parent-owned part spacing, wrapping footer actions, and generated spacing tokens
  available through CSS and MCP. Explicit md/lg/xl layout gaps now mean 12/16/24px; migrate old
  16/24/32px layouts to group/xl/2xl. Default Stack/Grid spacing remains 16px. Comfortable Card
  insets become 24px, and direct child margins no longer stack with layout gaps.

### Appearance Presets

- Add Default, Studio and Glass appearance presets with semantic palette and surface customization.
  Glass remains explicit per surface with opaque native fallbacks. See the appearance presets guide;
  Swift and Compose consumers must rebuild for the updated initializer signatures.

### Major Changes

- Prepare the coordinated Lumen 4 family from twenty real consumer audits.

  - Make chart axes readable, preserve complete detail labels, center single observations, use
    deterministic duplicate handling, and expose formatted native axes and compact plot layouts.
  - Add controlled date-range drafting with strict calendar bounds, localized labels, and safe
    disabled/read-only behavior. Keep form labels and keyboard focus attached to the active control.
  - Keep server-paginated tables in supplied order with controlled manual sorting, and make dialog
    dismissal and opener restoration explicit for pending and nested workflows.
  - Preserve native hidden semantics, loading-button dimensions, and disabled slotted activation.
  - Give code-copy actions localized success and failure feedback, preserve normal navigation Tab
    order, and improve readable prose and code-theme defaults.
  - Add ImageComparison with a fixed image frame, native range control, RTL support, and matching
    Astro, React, and Web Component contracts.
  - Improve native slider announcements, long text layout, and contextual symbol selection.
  - Refresh usage examples, migration guidance, machine-readable contracts, and the public consumer
    showcase. Token, icon, and form-integration packages join the coordinated major family.

  Migration: use unique stable chart X values, rebuild native consumers for updated initializer
  contracts, and review custom button selectors against the content wrapper. Loading actions now
  prevent repeated activation. See `docs/migrating-to-lumen.md` for the full v4 migration. No
  application data migration is performed, and this candidate is not publication authorization.

## 3.0.0

### Major Changes

- Coordinate the canonical token document with the complete Lumen 3 package family. Existing token
  names remain available.

## 2.0.0

### Major Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Align the remaining public npm packages at the coordinated Lumen 2 production-support milestone.
  This keeps the initial package family on `2.0.0` while preserving independent semantic versioning
  for later 2.x releases.

## 0.2.0

### Minor Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Expand shared surface radii for app-owned mobile cards and media, and improve SwiftUI product
  adaptation with palette overrides, optional tint ownership, configurable card geometry, and
  status icons that do not communicate state through color alone.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

### Patch Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Make the authored Lumen light palette the canonical default across web, React Native, SwiftUI, and
  Compose, keep semantic theme overrides intact, and allow built-in web themes on nested boundaries.

## 0.2.0-rc.0

### Minor Changes

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

## 0.1.0

### Minor Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add canonical cross-platform design tokens, synchronized light and dark semantic palettes, and
  native foundation packages for React Native, SwiftUI, and Jetpack Compose. Ship the first shared
  native primitive slice with theme, text, icon, icon button, surface, button, text field, badge,
  divider, spinner, card, alert, progress, and avatar contracts while preserving each platform's
  native accessibility and interaction model. Adapt SwiftUI control density automatically for
  touch-first iOS and pointer-first macOS applications while keeping one shared component API. Add
  Apple-native settings, selection, empty state, row, banner, metric, section, and status primitives,
  plus macOS shortcut recording and SF Symbols selection based on recurring Lumen application needs.

### Patch Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Improve package discovery with framework-specific documentation homepages and npm search keywords.
