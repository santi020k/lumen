# Lumen 7 native and Rust survey

On December 18, 2026, read-only audits followed the [consumer survey](lumen-7-consumer-survey.md)
into the native apps and the Rust projects in the santi020k workspace, and into Lumen's own native
and Rust packages on `release/v7.0.0`. They looked for size, speed and API friction rather than
for UI the apps build themselves. Consumer repositories were left unchanged.

The [open backlog](../feature-roadmap.md#lumen-7-native-and-rust-survey) holds the resulting work.
This file keeps the evidence. Paths in consumer findings are relative to each project root.

## Scope and method

- **Apple apps:** komori, doppel, betweencontractions, post-lens and coolstead.
- **Android and Expo apps:** betweencontractions `apps/android` (Compose and Wear), kinjar
  `apps/mobile` and roadscore `apps/mobile` (React Native).
- **Rust projects:** tilde, quality and dep-beacon.
- **Lumen packages:** `packages/swift`, `packages/compose`, `packages/react-native`,
  `packages/arkui`, `packages/dioxus`, `packages/gpui-theme`, `packages/gpui` and
  `packages/gpui-ce`.
- **Method:** source reading, `du` and `git ls-files` sizes, and build outputs already on disk. The
  only build was a `cargo check` of `lumen-gpui-theme` on Rust 1.85.0, with its target folder
  outside the repository. Nothing measured APK, AAB, `Assets.car` or real `cargo package` sizes.
- **Installed versions:** the Apple apps pin `6.1.0` exactly, except doppel, which pins `6.0.0`. The
  Compose app uses `6.1.0` from Maven Central. kinjar and roadscore pin `lumen-react-native` `6.0.0`,
  whose `lumen-core ^6.0.0` range resolves to `6.1.0`, a pairing nobody tested. No Rust project
  depends on a Lumen crate.

## Summary

| Finding                                                 | Evidence                                     | Shape                                  |
| ------------------------------------------------------- | -------------------------------------------- | -------------------------------------- |
| Every SwiftPM consumer clones the whole repository      | 7.0 GiB pack, 6.6 GB of it snapshot history  | Slim Swift source, decision needed     |
| The React Native root loads every icon and phone helper | About 2.4 MB, 53% of kinjar's web JavaScript | Icons and phone subpaths (breaking)    |
| `LumenUI` processes 26 MB of resources for every app    | 9.3 MB bundle in coolstead, which uses none  | Opt-in resource products (breaking)    |
| The Compose AAR can't be shrunk                         | 5.98 MB AAR, 2,723 drawables kept by R8      | Split artifacts (breaking)             |
| Bundled fonts go unused                                 | Used by post-lens only, on any platform      | Fonts opt-in (breaking)                |
| `LUMEN_CSS` embedded each Inter face three times        | 357 KB of 1.71 MB                            | Fixed on `release/v7.0.0`              |
| npm packages published unreachable files                | 3,529 declaration maps, about 1.85 MB        | Fixed on `release/v7.0.0`              |
| Rust CI caches never refreshed after a toolchain update | Keys named only the OS and `Cargo.lock`      | Fixed on `release/v7.0.0`              |
| GPUI palette starters drifted from core                 | Three seeds differ and `field` is missing    | Fixed on `release/v7.0.0`              |
| Platform names disagree                                 | Compose `enabled` 45 times, `disabled` 15    | Naming pass in the 7.0.0 contract      |
| English defaults are hard-coded in each adapter         | About 275 in `LumenUI` alone                 | String catalogs, then generated labels |

## Repository weight for SwiftPM

The repository-root `Package.swift` makes the whole monorepo the Swift package.

- **Pack size:** `git count-objects` reports a 7.0 GiB pack. About 6.6 GB of it is the history of
  the Playwright baselines in `tests/visual`: 7,237 blob versions.
- **Current tree:** 680 MB tracked at `HEAD`, of which 467 MB is `tests/` and 7.2 MB is Swift
  source. The visual suite keeps 526 darwin-only PNGs (466 MB).
- **Consumers:** each SwiftPM consumer stores a 6.6 to 7.0 GB bare clone plus a 744 MB checkout.
- **CI:** the Apple native workflow runs the `visual` and `framework-visual` suites on macOS
  against these darwin baselines, so CI still needs them. An earlier draft of this record said no
  workflow used them, which was wrong.
- **Options:**
  - Keep new baselines out of Git, through Git LFS, a separate repository or local-only storage.
    This stops the growth but keeps the history.
  - Publish the Swift package from a slim mirror repository. Consumers change the package URL once,
    and the monorepo's tags and SHAs stay intact.
  - Rewrite history. This breaks the SHAs and tags that SwiftPM pins, so every consumer re-resolves.

## Apple apps

- **Usage:** about 80 distinct symbols out of 393 public `LumenUI` types. `LumenSpacing` (425
  references), `LumenButton` (about 173) and `\.lumenTheme` reads (155) lead. No app uses a phone or
  flag component, and only about 30 catalog icons are referenced; most icon calls pass SF Symbols.
- **Resources:** `LumenUI` processes 26 MB of resources with no platform condition:
  - `LumenIcons.xcassets`: 21 MB, 2,723 icons.
  - `LumenFlags.xcassets`: 2.0 MB, 259 flags, 14 of them byte-identical duplicates.
  - Fonts: 2.3 MB.
  - `LumenPhoneMetadata.json`: 328 KB.
- **What an app ships:** the 55 MB `Coolstead.app` carries a 9.3 MB Lumen bundle (6.7 MB
  `Assets.car`, 2.3 MB fonts, 328 KB phone data) and uses none of it. Each app target that links
  `LumenUI` gets its own copy, so komori and betweencontractions ship three each, watch apps
  included.
- **Bundle copied by hand:** doppel (`Scripts/bundle.sh:43`) and coolstead
  (`scripts/build-app.sh:72`) copy the resource bundle into their app. coolstead's readiness notes
  hold back Lumen icons until bundle lookup is verified across SwiftPM versions.
- **Duplicate tokens:** `LumenWidgetUI` has no resources but its own copy of the tokens
  (`LumenWidgetSpacing`, `LumenWidgetColors`). Apps use its spacing 43 times out of 62 references.
- **Theme default:** all 11 `.lumenTheme(` calls pass `enforceColorScheme: false`.
- **API workarounds:**
  - post-lens re-implements `LumenTextContent` to `Text` because `LumenTextContent.text` is internal
    (`TextContent.swift:20`).
  - post-lens pads tile buttons by `-horizontalPadding` to remove Lumen's inset.
  - post-lens forces a 44-pt target at 30 call sites. `.sm` buttons are 36 pt on iOS with no larger
    tap area.
- **Localization:** `LumenUI` ships no string catalog but about 275 English defaults. `LumenProgress`
  builds its spoken value as `"\(n) percent"` (`SharedComponents.swift:245`). Consumers pass 43
  overrides.
- **watchOS:** `FormControls.swift` and `SelectionControls.swift` compile only for iOS, macOS and
  visionOS, so 13 types, including `LumenToggle`, `LumenPicker`, `LumenSlider` and
  `LumenSettingsRow`, are missing on watchOS.
- **Open requests:** betweencontractions still asks for a slider tone (P0) and for the icon
  catalog's binary and build-time cost (P2.4). This survey answers the second.
- **No friction found:** no concurrency workarounds, no Lumen-specific availability guards and no
  deprecated APIs. komori builds with Swift 6, complete strict concurrency and warnings as errors.

## Android and Expo apps

- **React Native root entry:**
  - Every component import pulls all 2,723 icons, because `primitives.tsx` imports
    `icons.generated` (1.99 MB built).
  - `phone-components.tsx` loads the eager `/phone-flag-sources` map (302 KB) and the root
    re-exports `libphonenumber-js/max`.
  - kinjar's web `__common` chunk holds about 2.0 MB of icons, 292 KB of flags and 150 KB of phone
    metadata: about 2.4 MB of its 4.56 MB of web JavaScript. Both Android Hermes bundles contain
    every icon and the flag data.
  - The two apps use about 34 icon names and no phone API, and import only from the root. Metro
    doesn't tree-shake, and `lumenIcons[name]` is a dynamic lookup.
- **React Native package:** 6.0.0 installs 40 MB in 8,674 files. Icons ship twice (`static-icons/`
  next to the full map), and `lumen-core` brings `@lucide/icons` (44 MB on disk), which React
  Native never imports. Core's `/icons` and `/icon-loader` subpaths do import it.
- **Compose artifact:** the 6.1.0 AAR is 5.98 MB. `Icons.generated.kt` resolves icons through a
  string `when` over all 2,723 drawables and the generated theme always references the fonts, so
  resource shrinking keeps both. libphonenumber (360 KB) and zxing (610 KB) are forced
  dependencies. betweencontractions uses no phone, QR, chart or adaptive API and about 30 icons.
- **Wear:** `wear/build.gradle.kts` declares `api(project(":"))` but uses only theme tokens and
  `LumenIcon`.
- **Fonts:** none of the three apps uses Lumen's bundled fonts. betweencontractions sets
  `FontFamily.SansSerif`, kinjar sets `typography: null` and roadscore keeps the system font so text
  renders on the first frame.
- **Compose gaps:**
  - `LumenText` has no `maxLines`, `overflow`, `textAlign` or `autoSize`. betweencontractions wraps
    `BasicText` at 81 call sites against 32 for `LumenText`.
  - Fields take no `TextFieldState`, input transformations or line limits, and `LumenTextarea` has
    no keyboard options or placeholder.
  - betweencontractions keeps 17 font-scale branches, switches controls from pill to rounded at font
    scale 1.3 and falls back from segmented to radio by measuring labels.
  - It uses a Material `Slider` because `LumenSlider` has no tone.
- **React Native gaps:** roadscore skips `LumenEntrance` on the web, because a statically exported
  page must be visible before hydration.

## Rust projects

- **No shared crate:** tilde and dep-beacon print no colors, and quality's hand-rolled terminal
  palette has two truecolor values that aren't Lumen colors. A token crate would cost a CLI about
  1.36 MB of download for two colors.
- **Sites:** all three sites use `lumen-astro` 6.1.0 and keep a hand-written theme script that Lumen
  7's `ThemeScript` replaces. Together they hold 78 hand-tuned HSL values, 68 of them Lumen token
  names.
- **Practices compared:** all four projects already publish with crates-io-auth-action and run
  `cargo package --locked` in CI. quality runs cargo-audit and Dependabot for Cargo; Lumen ran
  neither. dep-beacon keys its cache on the compiler version.

## Lumen's Rust crates

| Crate                    | Direct dependencies | Default features | MSRV | Estimated `.crate`              |
| ------------------------ | ------------------: | ---------------- | ---- | ------------------------------- |
| `lumen-dioxus` 6.2.0     |                  9+ | `icon-names`     | 1.88 | 2.62 MB gz, 10.98 MB raw        |
| `lumen-gpui-theme` 6.0.0 |                   0 | none             | 1.88 | 1.36 MB gz, 1.16 MB of it fonts |
| `lumen-gpui` 6.0.0       |                   4 | `fonts`, `icons` | none | 0.03 MB gz                      |
| `lumen-gpui-ce` 6.0.0    |                   4 | `fonts`          | 1.95 | 0.04 MB gz                      |

- **`LUMEN_CSS`:** `include_str!` puts the whole stylesheet in every app that renders `LumenStyles`.
  Before this pass it was 1.71 MB, and 357 KB of that repeated the Inter faces, because Lumen,
  Studio and Voltage each import them. After deduplication it is 1.36 MB, of which 0.68 MB is ten
  base64 WOFF2 faces. They are embedded on purpose, because Dioxus Native has no font loader.
- **Unconditional data:** `src/content/unit_locales_data.rs` is 1.78 MB with 657 locales, and the
  ICU4X `icu_experimental` stack compiles with no feature gate. Only icons are feature-gated.
- **Package contents:** `lumen-dioxus` shipped `tests/` (1.68 MB) and `examples/` (0.16 MB).
  `lumen-gpui-theme` ships its 2.36 MB of TTF files even with `fonts` off.
- **MSRV:** `lumen-gpui-theme` passes `cargo check --all-features --ignore-rust-version` on Rust
  1.85.0. Its tests weren't checked.
- **Duplicates:** `LumenColor` and `LumenOwnedColor` repeat the same constructors and contrast
  helpers, as do `LumenPalette` and `LumenOwnedPalette`. `lumen-gpui` falls back to `gpui-kit`
  assets implicitly while `lumen-gpui-ce` needs `LumenAssets::with_fallback`, and only `lumen-gpui`
  has an `icons` feature.

## Lumen's native packages

- **Deprecated APIs:** none in any native or Rust package, so nothing is removed on deprecation
  grounds.
- **Copies per platform:**
  - The same five fonts (2.36 MB) are committed for SwiftUI, Compose, React Native, ArkUI and
    `lumen-gpui-theme`.
  - Icons ship as xcassets, drawables, JSX, ArkUI resources and two Rust modules.
  - Phone metadata ships as JSON, TypeScript, Rust and the Java and JavaScript libphonenumber builds.
- **Slow to compile:** Swift `ChartComponents.swift` (1,974 lines) is the only hand-written
  file over 1,500 lines. React Native's `icons.generated.tsx` is 63,814 lines of JSX that every
  build type-checks.
- **Names that disagree:**
  - Compose takes `disabled: Boolean` in 15 public composables and `enabled` in 45.
  - Compose has four orientation enums for the same two values (ButtonGroup, Choice, Divider and
    Toolbar). Swift uses `Axis` for Divider and Toolbar and custom enums elsewhere, and calls the
    selection one `LumenSelectionOrientation` where Compose says `LumenChoiceOrientation`.
  - Swift `LumenBoxPlotLabels` against Compose `LumenBoxPlotStatisticLabels`, and Swift
    `LumenTableColumnAlignment` against React Native `LumenTableCellAlignment`.
  - `LumenKanbanMoveDetail` is `{card, fromColumnId, toColumnId, fromIndex, toIndex}` in SwiftUI,
    Compose and React Native, but `{itemId, fromColumn, toColumn, beforeId, input}` in core and
    Dioxus.
- **Shared logic not shared:** React Native's kanban, schedule and calendar recipes import nothing
  from core's `kanban.ts`, `schedule.ts` or `dates.ts`, and default English labels such as
  "Show password" are hand-written in every adapter.

## Changed on `release/v7.0.0`

- `ed11040a7` keeps each `@font-face` rule once in `LUMEN_CSS` (1.71 MB to 1.36 MB) and leaves
  `tests/` and `examples/` out of the `lumen-dioxus` package.
- `757fcf38b` stops publishing declaration maps from eight npm packages, and React Native's
  unreachable `static-icon-exports.generated` files.
- `07ba9e22d` keys the Rust CI caches on the exact compiler and adds restore keys.
- `ec2a4920c` adds Dependabot for the seven `Cargo.lock` files.
- `806f28a56` matches the `lumen-gpui-theme` palette starters to core's `lumenPaletteStarters`, adds
  `field()` and adds a script test that compares the two lists.

## Adoption that needs no new Lumen API

- doppel: upgrade from 6.0.0.
- coolstead: drop the `.tint(theme.colors.brand)` that `lumenTheme` already applies.
- betweencontractions: enable R8 in the Wear app, which points at a missing `proguard-rules.pro`;
  replace Material `ModalBottomSheet` and `SwipeToDismissBox` with `LumenSheet` and
  `LumenSwipeActions`.
- roadscore: remove `@react-native-community/datetimepicker`, which it never imports.
- tilde, quality and dep-beacon: adopt `ThemeScript` with Lumen 7, bump the exact 6.1.0 pins and
  quality's `stack.json` recommendation, and decide quality's CLI accent, which is still blue while
  its site is plum.

## What wasn't verified

- Real APK, AAB, `Assets.car`, `.crate` and npm tarball sizes.
- R8 resource shrinking, and `actool` and Rust compile times.
- What Expo's experimental tree shaking would change.
- Whether `NSApplication.shared` in `LumenUI`'s announcement helpers is safe in app extensions.
- The remote clone size, as opposed to the local pack, which includes local-only refs.
