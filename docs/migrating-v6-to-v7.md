# Migrating from Lumen 6 to 7

> **Upgrading to 7.0.0** — Review your app before changing dependency ranges. Read the
> [release notes](releases/v7.0.0.md) for what is new and the
> [versioned contract](../registry/lumen-7-contract.json) for the breaking changes.

Lumen 7 moves large catalogs, phone utilities and native resources out of the default install
or initial load. Start with the parts your app uses.

- **Astro, React and Elements** — Check [moved imports](#3-replace-moved-surfaces),
  [asynchronous rendering](#4-review-changed-behavior) and [page spacing](#type-roles-and-page-rhythm).
- **Mobile and wearables** — Review [React Native icons](#react-native-icons), [phone fields](#react-native-phone-field),
  [fonts](#react-native-fonts) and [Kanban moves](#react-native-kanban-moves).
  Choose the [Compose artifacts](#jetpack-compose) or [SwiftUI products](#5-update-swiftui-apps) you need.
- **Rust** — Check [Dioxus fonts](#dioxus-fonts), [translated routes](#dioxus-language-routes),
  [GPUI Kit 1.0](#gpui-kit-10), [GPUI palette types](#gpui-palette-types) and [GPUI CE assets](#gpui-ce-icon-assets).
- **CLI and agents** — Review the [TypeScript peer](#typescript-peer-dependency),
  [retired v5 migration](#retired-v5-migration) and [MCP response format](#mcp-text-results).

There is no `lumen migrate v7` rewrite. Use the v7 doctor to find moved imports, then update
the source and [verify the result](#6-verify-the-upgrade). If you are on v5, complete the
[v5 to v6 upgrade](migrating-v5-to-v6.md) first.

## At a glance

| Area                      | What changes                                                                                 | Action                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Core phone helpers        | `@santi020k/lumen-core` no longer re-exports the phone helpers and types                     | Import them from `@santi020k/lumen-core/phone`                                                 |
| `getLumenPhoneFlagSource` | Moved out of `@santi020k/lumen-core` and `/phone`                                            | Use [`loadLumenPhoneFlagSource`](#phone-flags), or the eager map on servers and native         |
| Web phone flags           | React, Elements and the Astro runtime load each flag after render, about a kilobyte per flag | Wait for the image in tests; see [flag loading](#flag-loading)                                 |
| Core icon catalog         | `@santi020k/lumen-core` no longer re-exports `getLumenIcon`, `lumenIcons` and their helpers  | Import them from `@santi020k/lumen-core/icons`; see [icon catalog](#icon-catalog)              |
| Named web icons           | React `Icon` and the Elements `lumen-icon` load each named icon after render                 | Wait for the svg in tests; see [icon loading](#icon-loading)                                   |
| Lucide icons              | Lucide 1.94 renames 11 icons and redraws others, such as `mountain` and `send`               | None: the former names draw the renamed icons; see [Lucide icons](#lucide-icons)               |
| Web phone engine          | React `PhoneInput` and the Elements phone elements load libphonenumber-js after render       | Await `loadLumenPhoneEngine` in tests; see [phone engine](#phone-engine-loading)               |
| Elements chart and phone  | Their constructors leave the root entry; `defineLumenElements` loads them on demand          | Import from `/charts` or `/phone`; see [Elements families](#elements-chart-and-phone-elements) |
| DataTable loading         | A generated table carries `aria-busy` so screen readers can hear the adjacent status         | Update [loading selectors](#datatable-loading) in custom styles and tests                      |
| React Hook Form           | The v7 form adapter requires Lumen React 7                                                   | [Update both packages together](#react-hook-form)                                              |
| Dioxus fonts              | `LUMEN_CSS` drops the theme fonts, and text falls back to the system font                    | Enable the `fonts` feature; see [Dioxus fonts](#dioxus-fonts)                                  |
| GPUI Kit                  | `open_window` now opens a window asynchronously                                              | [Upgrade GPUI Kit](#gpui-kit-10) and await or detach the task                                  |
| GPUI and GPUI CE          | Palette types and icon setup change                                                          | Check [palette construction](#gpui-palette-types) and [CE icon assets](#gpui-ce-icon-assets)   |
| `typescript`              | An optional peer dependency of `@santi020k/lumen` instead of a dependency                    | Install it as a development dependency; see [TypeScript](#typescript-peer-dependency)          |
| `lumen migrate v5`        | Removed, with its programmatic API, `--dependencies` and the MCP `5.0.0` contract            | Run it with `npx @santi020k/lumen@6`; see [retired v5 migration](#retired-v5-migration)        |
| MCP results               | Tools return text only; `structuredContent` and output schemas need `--structured`           | Add `--structured` for a client that parses JSON; see [MCP results](#mcp-text-results)         |
| Jetpack Compose           | Phone, QR, icons and fonts move to add-on artifacts; icons become resource references        | Add the artifacts you use; see [Jetpack Compose](#jetpack-compose)                             |
| SwiftUI package URL       | The package moves to `https://github.com/santi020k/lumen-swift`                              | Change the package URL; see [SwiftUI package URL](#swiftui-package-url)                        |
| SwiftUI packages          | `LumenUI` has no resources; icons, phone and fonts are separate products                     | Link the products you use; see [SwiftUI](#5-update-swiftui-apps)                               |
| SwiftUI themes            | System font until `LumenFonts.register()`; appearance left to the app                        | Register fonts at launch; see [SwiftUI fonts](#swiftui-fonts)                                  |
| React Native icons        | The catalog leaves the root entry; root icon props take a graphic instead of a name          | Pass per-icon graphics; see [React Native icons](#react-native-icons)                          |
| React Native phone        | The phone field, flags and country helpers leave the root entry and load on demand           | Import from `/phone`; see [React Native phone field](#react-native-phone-field)                |
| React Native fonts        | Themes render the system font unless the app opts in to bundled fonts                        | Pass `fonts="bundled"`; see [React Native fonts](#react-native-fonts)                          |
| React Native Kanban       | `onMove` reports the core move detail that web Kanban uses                                   | Read the card by `itemId`; see [Kanban moves](#react-native-kanban-moves)                      |

## 1. Update packages together

**Before upgrading**, save your working dependency files and lockfiles, record versions for each
target and run the app's usual checks on v6. Capture a few representative screens for comparison,
including forms, navigation and any custom theme.

**To upgrade**, update every Lumen package your app already uses in the same change.
For example, an Astro app using the CLI can run the following commands.

```bash
pnpm add @santi020k/lumen-astro@7.0.0
pnpm add -D @santi020k/lumen@7.0.0 typescript@^6.0.0
```

For React or Elements, substitute `@santi020k/lumen-react` or `@santi020k/lumen-elements`.
Update direct dependencies on `@santi020k/lumen-core` and any other Lumen packages to the
same major. If you use a workspace catalog, update its entries before reinstalling. An
existing [compatible TypeScript installation](#typescript-peer-dependency) is sufficient.

## 2. Run the doctor

```bash
pnpm exec lumen doctor --json
pnpm exec lumen audit-consumer . --version 7.0.0 --json
```

The audit adds the doctor findings to its review of package versions, patches and `ui-*` CSS
overrides. For a consumer still below Lumen 6, it also includes the
[v6 behavior reviews](migrating-v5-to-v6.md#2-run-the-doctor).

If the CLI reports omitted findings, run it from a narrower app directory. JSON output includes
`omittedFindings` for a partial report. Recheck any custom patch that added
`@santi020k/lumen-react/styles/workspace-panel.css`. Version 7 exports the stylesheet directly.

| Doctor id                   | Severity | Finds                                                                             | Fix                                                                                    |
| --------------------------- | -------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `retired-migration-export`  | Error    | A retired migration function or type from `@santi020k/lumen`                      | [Retired v5 migration](#retired-v5-migration)                                          |
| `moved-phone-export`        | Error    | A phone helper or type imported from `@santi020k/lumen-core`                      | [Core phone helpers](#core-phone-helpers)                                              |
| `moved-phone-flag-source`   | Error    | `getLumenPhoneFlagSource` imported from `@santi020k/lumen-core` or `/phone`       | [Phone flags](#phone-flags)                                                            |
| `moved-icon-catalog-export` | Error    | An icon catalog helper imported from `@santi020k/lumen-core`                      | [Icon catalog](#icon-catalog)                                                          |
| `moved-elements-export`     | Error    | A chart or phone element constructor imported from the Elements root or `/define` | [Elements constructors](#elements-chart-and-phone-constructors)                        |
| `moved-react-native-export` | Error    | An icon catalog or phone name imported from the React Native root entry           | [React Native icons](#react-native-icons) and [phone field](#react-native-phone-field) |

The doctor checks named and default imports and re-exports. It doesn't follow a namespace import
such as `import * as core from '@santi020k/lumen-core'`, an `export * from '@santi020k/lumen-core'`,
or a dynamic `import()`. Search for those by hand: TypeScript reports a moved name read through a
namespace import, but JavaScript fails only at runtime.

## 3. Replace moved surfaces

### Core phone helpers

The root entry stopped re-exporting `createEmptyLumenPhoneNumber`, `formatLumenPhoneNumber`,
`getLumenPhoneCountries`, `getLumenPhoneCountry`, `getLumenPhoneFlag`, `resolveLumenPhoneNumber`,
`sanitizeLumenPhoneInput` and the `LumenPhoneCountry`, `LumenPhoneCountryOptions` and
`LumenPhoneNumber` types. Import them from the existing `/phone` subpath:

```ts
// Before
import { getLumenPhoneCountry, type LumenPhoneCountry } from '@santi020k/lumen-core'

// After
import { getLumenPhoneCountry, type LumenPhoneCountry } from '@santi020k/lumen-core/phone'
```

The phone helpers are built on libphonenumber-js and add about 54 KB gzip to a browser bundle.
Keeping them on their own entry means an app that never formats a phone number doesn't load them,
even in dev servers and server rendering, which don't tree-shake.

### Phone flags

`getLumenPhoneFlagSource` returned a flag from a map of every flag, about 200 KB gzip. Lumen 7
stores each flag in its own module and offers two entries:

- `@santi020k/lumen-core/phone-flags` exports `loadLumenPhoneFlagSource(regionCode)`, which resolves
  to a data URI, and `hasLumenPhoneFlag(regionCode)`. Bundlers split each flag into a chunk of about
  a kilobyte that loads only when shown. Use it in browser code.
- `@santi020k/lumen-core/phone-flag-sources` exports the synchronous `getLumenPhoneFlagSource`. It
  imports every flag, so use it only on a server or in a native app.

```ts
// Before
import { getLumenPhoneFlagSource } from '@santi020k/lumen-core'

image.src = getLumenPhoneFlagSource('CO') ?? ''

// After, in the browser
import { loadLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flags'

image.src = (await loadLumenPhoneFlagSource('CO')) ?? ''

// After, on a server or in a native app
import { getLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flag-sources'
```

`loadLumenPhoneFlagSource` resolves to `null` for a region without artwork and when a chunk fails to
load; a later call retries.

### Icon catalog

The root entry stopped re-exporting `getLumenIcon`, `lumenIconNames`, `lumenIcons`,
`renderLumenIconSvg` and `resolveLumenIconName`. They build a map of every Lucide icon, about 170 KB
gzip, so any browser bundle that used one shipped every icon. The root entry keeps
`registerLumenIconPack`, `getLumenIconPack`, `getRegisteredLumenIconNames`, `createLumenIconElement`
and the icon types, and adds `renderLumenIconDataSvg`, which renders one icon definition as a string.

- `@santi020k/lumen-core/icons` exports the catalog helpers unchanged. Use it on a server, in build
  scripts and on pages that list every icon.
- `@santi020k/lumen-core/icon-loader` exports `loadLumenIcon(name)`, which loads one icon on demand,
  and `getLoadedLumenIcon(name)` and `renderLoadedLumenIconSvg(name)`, which read an icon that has
  loaded. They take the same names as `getLumenIcon`. Use it in browser code.
- `@santi020k/lumen-core/icon-data` still exports each icon definition, such as `Search`, for icons
  known at build time.

```ts
// Before
import { renderLumenIconSvg } from '@santi020k/lumen-core'

element.innerHTML = renderLumenIconSvg('search')

// After, in the browser
import { loadLumenIcon, renderLoadedLumenIconSvg } from '@santi020k/lumen-core/icon-loader'

await loadLumenIcon('search')
element.innerHTML = renderLoadedLumenIconSvg('search') ?? ''

// After, on a server or in a build script
import { renderLumenIconSvg } from '@santi020k/lumen-core/icons'
```

The first icon a page loads also loads the map of icon modules. Core ships the generated definitions
and no longer installs `@lucide/icons` in consumer apps. `loadLumenIcon` resolves to `null` for an
unknown name, including the former Lucide names Lumen 6 removed. If a chunk fails to load, it
returns `null` and a later call retries.

Static definitions now type SVG attribute values as `string | number`. If you read an attribute
directly, check `typeof value === 'string'` before calling string methods. Code that passes an icon
to a Lumen renderer can keep using the same import and props.

### Elements chart and phone constructors

`@santi020k/lumen-elements` and `@santi020k/lumen-elements/define` stopped exporting the sixteen
chart constructors, such as `LumenBarChartElement` and `LumenSparklineElement`, and
`LumenPhoneInputElement`, `LumenCountryFlagElement` and `LumenPhoneNumberElement`. Keeping them in
the root entry would load their code on every page.

- `@santi020k/lumen-elements/charts` exports the chart constructors, `defineLumenChartElements`,
  `lumenChartElementNames` and `lumenChartElementDefinitions`.
- `@santi020k/lumen-elements/phone` exports the three phone constructors and
  `defineLumenPhoneElements`.
- `lumenElementDefinitions` lists only the elements the define module registers itself; combine it
  with `lumenChartElementDefinitions` and `LumenPhoneInputElement` for the full catalog.

```ts
// Before
import { defineLumenElements, LumenFunnelChartElement } from '@santi020k/lumen-elements'

defineLumenElements(['FunnelChart'])

// After
import { defineLumenChartElements, LumenFunnelChartElement } from '@santi020k/lumen-elements/charts'

defineLumenChartElements(['FunnelChart'])
```

### Dioxus fonts

`lumen-dioxus` no longer embeds the theme fonts in `LUMEN_CSS`, so `LumenStyles` renders text in
the system font. The stylesheet every app embeds is about 706 kB. To keep the Lumen 6
look, turn on the `fonts` feature:

```toml
lumen-dioxus = { version = "7.0", features = ["fonts"] }
```

`LumenStyles` then adds the faces in a second `<style>` element. An app that loads `LUMEN_CSS`
itself also loads `LUMEN_FONTS_CSS`. Dioxus Native has no font loader, so it draws Inter, Manrope,
Bricolage Grotesque, Montserrat, Geist and JetBrains Mono only with `fonts`. Web, desktop and mobile apps can load
the fonts another way instead.

### Dioxus locale data and Rust presets

If you disable default features, add `locale-data` to retain locale-aware number output and
accessible slider and zoom readings. Without it, `FormattedNumber`, `ImageComparison` and
`MediaViewport` use English display formatting. Editable numeric inputs use separate data.
Enable `icon-names` independently when icons are resolved by name.

```toml
lumen-dioxus = { version = "7.0", default-features = false, features = ["locale-data"] }
```

Handle `LumenPreset::Mono` in custom Dioxus and GPUI pickers. Keep the fallback for future variants. The existing GPUI
`fonts` feature now pulls in `lumen-gpui-fonts`. Include the new crate in offline mirrors or
vendor directories. The public font registration calls stay the same.

For a full `LumenThemeProps` struct literal, add `native_svg_palette: None`. To customize the
colors in isolated Native SVGs, pass `Some(tokens)` using the same `ThemeBuilderTokens` as the
subtree's CSS. Existing RSX calls can omit the property.

### Dioxus language routes

For a `LanguageToggleLocale` struct literal, add `href: None` or use
`LanguageToggleLocale::new("English", "en")`. The constructor keeps the existing change handler.
To navigate to translated pages, call `.href("/en/")` on each locale and pass the current
language as `value`. Use `segmented: true` to show all available translations.

### GPUI Kit 1.0

Upgrade `lumen-gpui` and `gpui-kit` together. Kit 1.0 uses Zed's `gpui` 0.3. Its Linux backend
requires Rust 1.95 or newer. Import types such as `App`, `Entity` and `Window` from `gpui_kit`
and remove direct `gpui-pre` imports. Apps using only `lumen-gpui-theme` or `lumen-gpui-ce`
can skip this step.

```toml
[dependencies]
lumen-gpui = "7.0"
gpui-kit = "1.0"
```

`gpui_kit::open_window` now returns a task. Dropping it before completion cancels the request.
If you need the window handle, await the task and handle the result. Otherwise, replace the
old `.expect(...)` call with `.detach_and_log_err(cx)`. Move any owned values the builder needs
into its closure so the builder can run after the caller returns.

```rust
use gpui_kit::{AppContext as _, TaskExt as _};

gpui_kit::open_window(options, cx, move |_, cx| cx.new(|_| home))
    .detach_and_log_err(cx);
```

See the [workbench example](../packages/gpui/examples/workbench.rs) for a complete launch sequence.

### GPUI palette types

Preset and custom colors share `LumenColor`. Replace
`LumenColor::rgb("#123456", 0x12, 0x34, 0x56)` with `LumenColor::rgb(0x12, 0x34, 0x56)` and
remove the first argument from `rgba` as well. Use `color.to_hex_string()` for an owned
`#RRGGBB` value. Remove the old `hex` field from struct literals. The `LumenOwnedColor` and
`LumenOwnedPalette` aliases allow existing custom palette code to keep its imports.

### GPUI CE icon assets

With `default-features = false`, CE embeds the glyphs its widgets draw. Enable
`features = ["icons"]` to keep the full Lucide catalog without bundled fonts. Both GPUI
adapters accept `LumenAssets::with_fallback(app_assets)` for application images.

### GPUI desktop controls

`lumen_gpui::prelude::*` now includes [21 core controls](../packages/gpui/README.md#core-controls-in-lumen-7).
If another glob import also exports `Button`, `Input` or a similar name, choose the type explicitly.
These imports let you keep existing kit buttons while adopting Lumen one control at a time.

```rust
use gpui_kit::component::button::Button;
use lumen_gpui::Button as LumenButton;
```

For a toolbar that switches between a row of options and a menu, pass the layout decision to
`Segmented::compact`. Both layouts take the same `SelectOption` values and `on_value_change`
callback. These controls require `gpui-kit` 1.0 and only ship in `lumen-gpui`.

For [image comparisons](../packages/gpui/README.md#reviewing-images), pass a percentage of the
after layer from 0 to 100. If your existing slider stores the opacity of the before layer as a
fraction, use `(1.0 - before_opacity) * 100.0` for the after opacity. For a reveal with the
original on the left in a left-to-right layout, swap the two layers, pass `before_fraction * 100.0`
and provide a matching `value_label`.

If your window binds arrow keys for navigation, use the [GPUI key contexts](../packages/gpui/README.md#keyboard-shortcuts)
to let focused controls handle their own keys. Use `LumenImageComparison` for the slider,
`LumenFilmstrip` for frames, `LumenChangeMinimap` for markers and `LumenCodeDiff` for patch scrolling.

If your app uses a local copy of the crate, move any embedded browser and its platform
dependencies into the app before removing the Cargo patch. The published controls accept
rendered captures. The host owns live web views, navigation and capture.

Use [`apply_brand`](../packages/gpui/README.md#brand-colors-and-code-fonts) after installing
a preset to replace manual edits to the light and dark theme configurations. On macOS, code
views can use `cx.theme().mono_font_family` without enumerating installed fonts.

### React Native icons

`@santi020k/lumen-react-native` stopped exporting `lumenIcons`, `lumenIconNames`,
`getLumenIconGraphic` and `LumenIconName` from its root entry. Metro doesn't tree-shake, so any app
that imported the root bundled all 2,723 icons. The root `LumenIcon` and `LumenIconButton` now take
`icon` only, like `/graphics`, and every root component icon prop takes a graphic:

- `LumenIcon` and `LumenIconButton` take `icon={Graphic}` instead of `name="search"`.
- `LumenNavigationBar` items take `icon` and `selectedIcon`; `iconName` and `selectedIconName` are
  gone.
- `LumenStatusBar` takes `icon` instead of `iconName`.
- `LumenToggleButton`, `LumenToggleGroup` items, `LumenCheckboxCard`, `LumenRadioCardGroup`
  options, `LumenSpeedDial` actions and `LumenAttachment` take a graphic as `icon` instead of a name.

With the Lumen 7 CLI, React Native adapter and TypeScript installed, preview the changes from
the app directory. The second command writes the reviewed changes.

```bash
lumen codemod react-native-icons --dry-run
lumen codemod react-native-icons --apply
```

The command rewrites literal `name` props on root `LumenIcon` and `LumenIconButton` imports in
`.tsx`, `.jsx` and `.js` files. It reports dynamic names, unknown graphics, spreads and conflicting
props for manual review. Update the other components above by hand. Each static icon uses its
own graphic import.

```tsx
// Before
import { LumenIconButton } from '@santi020k/lumen-react-native'

const search = <LumenIconButton label="Search" name="search" />

// After
import { LumenIconButton } from '@santi020k/lumen-react-native'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'

const search = <LumenIconButton icon={LumenSearchIconGraphic} label="Search" />
```

Code that picks icons by name at runtime, such as a settings screen that stores icon names, imports
`LumenIcon`, `LumenIconButton`, `lumenIcons` or `getLumenIconGraphic` from
`@santi020k/lumen-react-native/icons`. That entry still bundles the whole catalog, so keep it to the
screens that need it. TypeScript reports each `name` or string `icon` left at the root.

### React Native phone field

`@santi020k/lumen-react-native` stopped exporting `LumenPhoneInput`, `LumenPhoneInputProps`,
`LumenCountryFlag`, `LumenPhoneNumberView`, `createEmptyLumenPhoneNumber`,
`getLumenPhoneCountries`, `getLumenPhoneCountry` and the
`LumenPhoneCountry`, `LumenPhoneCountryOptions` and `LumenPhoneNumber` types. Import them from
`@santi020k/lumen-react-native/phone`, which also exports `loadLumenPhoneEngine`:

```ts
// Before
import { getLumenPhoneCountry, LumenPhoneInput } from '@santi020k/lumen-react-native'

// After
import { getLumenPhoneCountry, LumenPhoneInput } from '@santi020k/lumen-react-native/phone'
```

`/phone` loads the phone engine on demand, so it doesn't export the synchronous
`resolveLumenPhoneNumber`. Native-only code imports it from `@santi020k/lumen-core/phone`. Code
that also runs on the web awaits `loadLumenPhoneEngine()` and calls the engine's
`resolveLumenPhoneNumber`.

### React Native fonts

React Native themes now render the platform font unless the app opts in. Lumen 6 rendered bundled
Inter for the default and Glass presets and `santi020kTheme`, and each named theme's family, so an
app that never registered the font showed system text on iOS and could see an Expo warning.

`createLumenTheme` takes `fonts: 'system' | 'bundled'`, and `LumenProvider` a `fonts` prop. Both
default to `system`. With `system`, typography that names a bundled font is ignored with its heading
weight and tracking. Typography without a bundled `font`, your own family, still applies.
`LumenThemeScope` follows its provider. Apps that register the fonts opt back in:

```tsx
import { useFonts } from 'expo-font'
import { LumenProvider } from '@santi020k/lumen-react-native'
import { lumenThemeFontSources } from '@santi020k/lumen-react-native/fonts'
import { luminousTheme } from '@santi020k/lumen-react-native/themes/luminous'

const fonts = lumenThemeFontSources(luminousTheme)

export function App() {
  const [loaded, error] = useFonts(fonts)

  if (!loaded && !error) return null

  return (
    <LumenProvider definition={luminousTheme} fonts="bundled">
      <Root />
    </LumenProvider>
  )
}
```

An app that set `typography: null` or never registered the fonts needs no change.

### React Native Kanban moves

`LumenKanbanBoard` and `LumenKanbanColumn` call `onMove` with the core `LumenKanbanMoveDetail`, the
shape web Kanban reports, instead of their own:

```ts
// Before
{ card, fromColumnId, toColumnId, fromIndex, toIndex }

// After
{ itemId, fromColumn, toColumn, beforeId?, input }
```

`beforeId` names the card the moved card lands before and is left out when it lands last. `input`
is `pointer` for a drag and `keyboard` for the move buttons. Read the card from your controlled
columns by `itemId`. `LumenKanbanModel.movingWithDetail` takes the input as a fourth argument, and
the root entry exports the `LumenKanbanMoveInput` type.

### React Hook Form

Update `@santi020k/lumen-react-hook-form` and `@santi020k/lumen-react` together. Version 7 of
the adapter requires Lumen React `^7.0.0`. Keep the adapter on major 6 in apps that use Lumen
React 4, 5 or 6. The separate `react-hook-form` peer stays at `>=7.76.0 <8`.

### TypeScript peer dependency

`@santi020k/lumen` no longer installs TypeScript. `lumen doctor`, `add`, `audit-consumer`,
`rollout`, `codemod` and the diagnostics APIs parse sources with the project's own `typescript`,
`^5.9.0 || ^6.0.0`, and load it on the first parse. Importing the package doesn't load it. Most
projects already have TypeScript; otherwise add it:

```bash
pnpm add -D typescript@6
```

For a single run in a project without TypeScript, add the compiler to the command:
`npx -p @santi020k/lumen -p typescript@6 lumen doctor`.

Projects that run `tsc` 7 can use separate development dependencies. Map `typescript` to
`npm:@typescript/typescript6@~6.0.2` for the compiler API and `typescript-7` to
`npm:typescript@~7.1.2` for the compiler. Without a compatible API the commands stop at the
first source parse and print an install hint.

### Retired v5 migration

Lumen 7 removes `lumen migrate v5`, as Lumen 6 removed `migrate v2` to `v4`. `lumen migrate` now
runs no migration and names the CLI that still ships the one you asked for. A project still on
Lumen 4 runs the v5 step with the Lumen 6 CLI before upgrading:

```bash
npx @santi020k/lumen@6 migrate v5 --dry-run
```

For each `retired-migration-export` error, remove the import or re-export from `@santi020k/lumen`.
Replace scripts that still perform a v5 migration with the Lumen 6 CLI. Lumen 7 removes
`migrateLumenVersion`, `formatLumenVersionMigration` and the `LumenMigrationVersion`,
`LumenVersionMigrationFinding`, `LumenVersionMigrationOptions`, `LumenVersionMigrationReport` and
`LumenVersionSourceMigration` types.

Lumen 7 also removes the following migration features.

- The `--dependencies` option, the bundled `v5-migration.json` and `registry/lumen-5-contract.json`.
  The [versioned v5 contract](https://github.com/santi020k/lumen/blob/v6.1.0/registry/lumen-5-contract.json)
  stays at the `v6.1.0` tag.
- `lumen rollout` and `lumen audit-consumer` targets in 5.x, which needed the bundled v5
  publication graph. They point to `npx @santi020k/lumen@6`.
- The MCP `lumen_get_migration` `5.0.0` target. It serves `6.0.0` and `7.0.0`, and defaults to
  `7.0.0`.

### MCP text results

`@santi020k/lumen-mcp` tools return only their text, which is written for the model. Lumen 6 also
returned `structuredContent` and declared each tool's output schema, and clients such as Claude Code
gave the model that JSON instead of the text. A client that parses the JSON turns it back on:

```json
{ "command": "npx", "args": ["-y", "@santi020k/lumen-mcp", "--structured"] }
```

`LUMEN_MCP_STRUCTURED=1` does the same, and so does `structured=1` in a hosted or HTTP URL, such as
`https://mcp.lumen.santi020k.com/mcp?target=react&structured=1`. Clients that read the text need no
change.

### Jetpack Compose

Compose BOM 2026.12.00 requires compile SDK 37.1 or newer. If your app uses 37.0, install
`platforms;android-37.1` with SDK Manager and update each phone and watch module's
`build.gradle.kts`. Keep your existing `minSdk` and `targetSdk`.

```kotlin
android {
    compileSdk {
        version = release(37) { minorApiLevel = 1 }
    }
}
```

`com.santi020k:lumen-compose` keeps the theme, tokens and components. Four add-on artifacts share
its version and expose it, so an app adds only what it uses:

| Artifact                            | Holds                                                           |
| ----------------------------------- | --------------------------------------------------------------- |
| `com.santi020k:lumen-compose-icons` | The icon catalog, as `LumenIcons.Search` and other references   |
| `com.santi020k:lumen-compose-phone` | `LumenPhoneInput`, `LumenCountryFlag`, the phone helpers, flags |
| `com.santi020k:lumen-compose-qr`    | `LumenQRCode`, `LumenQRCodeStyle` and `encodeLumenQRCode`       |
| `com.santi020k:lumen-compose-fonts` | The bundled theme fonts and `withBundledFont()`                 |

```kotlin
dependencies {
    implementation("com.santi020k:lumen-compose:7.0.0")
    implementation("com.santi020k:lumen-compose-icons:7.0.0")
    implementation("com.santi020k:lumen-compose-phone:7.0.0")
}
```

The Kotlin package stays `com.santi020k.lumen`, so imports don't change. `lumen-compose-wear`
depends on the foundation only.

#### Icons

Components take `LumenIconResource`, a drawable reference, instead of `LumenIconName`. Each catalog
icon is a property of `LumenIcons`, so R8 keeps only the icons the app references. Wrap an app
drawable with `LumenIconResource(R.drawable.logo)`. Parameter names don't change.

```kotlin
// Before
LumenIconButton(LumenIconName.Settings, "Settings", onClick = ::openSettings)

// After
LumenIconButton(LumenIcons.Settings, "Settings", onClick = ::openSettings)
```

`LumenIconName.entries` and lookups by name keep every icon in the app. They move to
`LumenIconCatalog`, which needs an explicit opt-in:

```kotlin
@OptIn(LumenIconCatalogApi::class)
val icon = LumenIconCatalog.resource("search")
```

#### Fonts

Themes draw the system font. To draw a theme's bundled family, add `lumen-compose-fonts` and call
`withBundledFont()`:

```kotlin
LumenThemeScope(LumenNamedThemes.Classic.withBundledFont()) { App() }
```

`LumenThemeTypography` takes an optional `fontFamily` instead of `fontResource`. The new
optional `headingFamily` follows the body family by default. Set it explicitly to pair two
faces. Recompile any library that calls the previous JVM constructor.
`lumenBundledTypography()` builds a Material 3 `Typography` in a bundled family.

#### Slider and appearance settings

Recompile any Android library that calls `LumenSlider`. Its JVM signature adds `tone` and
`showsLabel` with defaults, so ordinary Kotlin calls still work. Remove duplicate
`contentDescription` modifiers from slider containers. The adjustable control now owns its name
and formatted value. Pass `showsLabel = false` if the app supplies the heading.

An app with a System, Light and Dark picker can pass `darkTheme = preference.isDark()` to
`LumenTheme` with a `LumenColorScheme` preference. Existing Boolean arguments still work.

#### Parameters

Recompile modules using `LumenText`, `LumenTextField`, `LumenTextarea`, `LumenRadioGroup` or
`LumenSegmentedControl`. New parameters have defaults for named calls. Use named arguments for
callbacks if a positional call becomes ambiguous. At a font scale of 2 or higher, segmented
options stack vertically. Pass `adaptive = false` to keep the track. Use the new `TextFieldState`
overloads to configure input transformations and line limits.

- `disabled: Boolean = false` becomes `enabled: Boolean = true` on `LumenPromptComposer`,
  `LumenMessageActions`, `LumenPromptSuggestions`, `LumenApprovalCard`, `LumenCarousel`,
  `LumenColorPicker`, `LumenToggleButton`, `LumenToggleGroup`, `LumenCheckboxGroup`,
  `LumenCheckboxCard`, `LumenRadioCardGroup`, `LumenMentions`, `LumenThemeToggle`,
  `LumenLanguageToggle` and `LumenListBox`. Replace `disabled = value` with `enabled = !value`.
  Option models such as `LumenToggleOption` keep `disabled`.
- `LumenButtonGroup`, `LumenCheckboxGroup`, `LumenRadioCardGroup`, `LumenDivider` and
  `LumenToolbar` take `androidx.compose.foundation.gestures.Orientation`. The
  `LumenButtonGroupOrientation`, `LumenChoiceOrientation`, `LumenDividerOrientation` and
  `LumenToolbarOrientation` enums are removed.
- `LumenKanbanMoveDetail` matches the other platforms: `itemId`, `fromColumn`, `toColumn`,
  `beforeId` and `input`, a `LumenKanbanMoveInput` of `Keyboard` or `Pointer`. `fromIndex` and
  `toIndex` are removed; read the new order from `onColumnsChange`.

## 4. Review changed behavior

### Optional React parts and native workflows

React keeps `TabsPanel`, native table markup and `Button size="icon"`. The additional
`TabsContent`, `TableHeader`, `TableBody`, `TableRow`, `DialogDescription` and `IconButton`
exports are React-specific. Supply a nonempty `aria-label` for `IconButton`. For an initial
server-rendered description relationship pass an explicit ID and the same `aria-describedby` to
the parent dialog.

Static web pages using React Native `LumenEntrance` now stay visible during hydration.
Client-only mounts retain entrance motion. Use the [native workflows](../packages/react-native/README.md#search-and-editing)
when the app needs provider cancellation, pending dismissal guards or draft editing. On SwiftUI,
copy the [string catalog](../packages/swift/Localization/Localizable.xcstrings) into the host
target or merge its keys with your own catalog. Pass localized strings explicitly to verbatim
`String` parameters.

### DataTable loading

Keep passing `loading` as before. In Astro, React, Elements and Dioxus, a `DataTable` that
renders rows from columns now puts `aria-busy` on the generated table. This lets the adjacent
`role="status"` announce loading while the rows are still busy.

If your tests or styles use `.ui-data-table[aria-busy="true"]`, switch to
`.ui-data-table > table[aria-busy="true"]` for generated tables. Wrappers around your own
table markup still carry the attribute. Lumen's styles handle both cases.

### Flag loading

The flag artwork and its size don't change. When it appears does:

- **React** `CountryFlag`, `PhoneNumber` and `PhoneInput` render an empty 24 × 18 image slot and
  fill it once the flag loads. A flag that already loaded shows on the first render. Server-rendered
  HTML contains a flag only if the server awaited `loadLumenPhoneFlagSource` for it before
  rendering.
- **Elements** `lumen-country-flag`, `lumen-phone-number` and `lumen-phone-input` do the same.
- **Astro** still renders the first flag on the server. When the country changes in the browser,
  the runtime loads the next flag on demand.
- In all three, the slot is empty while a new country's flag loads, and stays empty if it can't
  load, rather than showing the previous country's flag.
- **React Native** `LumenCountryFlag` and the `LumenPhoneInput` country sheet load each flag the same
  way. React Native web is browser code, and Expo web splits each flag into its own chunk. Metro
  still bundles every flag in a native app, but loads none until it is shown.

A test that reads the flag `src` right after rendering now needs to wait for it, for example with
`await vi.waitFor(...)`, or by awaiting `loadLumenPhoneFlagSource` for the same region inside
`act()`.

Pages with a phone input request the flag chunk from the same origin as the rest of the bundle.
A strict Content Security Policy that already allows your bundle's scripts needs no change.

### Icon loading

Loading doesn't change the icon artwork; [Lucide icons](#lucide-icons) lists what Lucide redrew.
When a named icon appears does:

- **React** `Icon name="search"` renders its children inside its own Suspense boundary until the
  icon loads, then the icon. An icon that already loaded shows on the first render, and `Icon` also
  takes `icon={Search}` to draw imported artwork at once. `SpeedDial` action icons load the same way.
  Server-rendered HTML contains a named icon if the server awaited `loadLumenIcon` for it before
  rendering, or if it streams the page or renders it with `prerender`, which wait for the icon.
- **Elements** `lumen-icon` keeps its first content, such as server-rendered artwork, until the icon
  loads. When its `name` changes it empties at once, so it never shows the previous icon, and an
  unknown name or an icon that can't load leaves it empty.
- **Astro** still renders icons on the server from the catalog, so pages ship no icon code.

A test that reads the icon `svg` right after rendering now needs to wait for it, for example with
`await vi.waitFor(...)`, or by awaiting `loadLumenIcon` for the same name before rendering.

### Lucide icons

Lumen 7 moves from Lucide 1.84 to 1.94, which adds 50 icons and redraws others, such as `mountain`,
`mountain-snow`, `send`, `navigation` and `mouse-pointer`. Lucide also renamed 11 icons, and merged two
of them into the existing `square-axis-*` icons. Their former names still work on every platform and
draw the icon under its new name: the web `Icon` and `/icon-data` exports, such as `Unlink`, React
Native, SwiftUI, Compose, ArkUI, Dioxus and GPUI. Use the new name in new code.

| Former name               | Draws                        |
| ------------------------- | ---------------------------- |
| `accessibility`           | `person-wheelchair-mobility` |
| `bike`                    | `person-cycling`             |
| `link-2`                  | `link-horizontal`            |
| `link-2-off`              | `link-horizontal-off`        |
| `navigation-2`            | `navigation-vertical`        |
| `navigation-2-off`        | `navigation-vertical-off`    |
| `person-standing`         | `person-arms-spread`         |
| `square-split-horizontal` | `square-axis-vertical`       |
| `square-split-vertical`   | `square-axis-horizontal`     |
| `unlink`                  | `link-broken`                |
| `unlink-2`                | `link-horizontal-broken`     |

### Phone engine loading

Formatting and validation don't change. The phone engine, libphonenumber-js with its full metadata,
about 53 KB gzip, now loads when a browser phone field first renders instead of with the bundle:

- **React** `PhoneInput` accepts typing and country choices at once. Until the engine loads, it
  keeps the number as typed, reports `isValid: false` and `e164: null` through `onValueChange`, and
  shows no validation error. Once the engine loads, it formats and validates the number and reports
  it again. Streaming server rendering and `prerender` wait for the engine, and so does hydration,
  so the markup matches. `renderToString` and `renderToStaticMarkup` send the number as typed
  unless the server awaited `loadLumenPhoneEngine` before rendering.
- **Elements** `lumen-phone-input` updates the country and calling code at once, and sets
  `data-e164`, `data-valid` and its validity, and dispatches `ui:phone-change`, once the engine
  loads. `lumen-phone-number` shows the number as written until then.
- **Astro** formats phone numbers on the server as before, and its browser phone controller already
  loads only on pages with a phone input.
- **React Native** `LumenPhoneInput` behaves like React `PhoneInput`: it keeps the number as typed,
  reports no validation error until the engine loads, then formats the number and reports it again.

A test that reads validity, `e164` or the formatted number right after rendering or typing now
needs to await `loadLumenPhoneEngine` from `@santi020k/lumen-core/phone-loader` first. Browser code
that lists countries or formats a stored number can import those helpers from
`@santi020k/lumen-core/phone-loader`, which doesn't load the engine; `@santi020k/lumen-core/phone`
keeps every helper synchronous for servers and native apps.

### Elements chart and phone elements

`defineLumenElements` registers every other element at once, and loads the chart module and the
phone module the first time it registers a chart or `PhoneInput`. Their tags upgrade when the module
arrives, about 28 KB gzip for charts and 8 KB for phone inputs, and properties assigned before then,
such as a chart's `series` or `data`, reach the element. Registering any other component now loads
about 143 KB gzip instead of 179 KB.

A script that checks `instanceof` or a test that reads a chart right after registering needs the
tag defined first: register it with `defineLumenChartElements` or `defineLumenPhoneElements`, which
define their elements at once, or await `customElements.whenDefined('lumen-bar-chart')`. A module
that fails to load is reported through `reportError` and requested again by the next registration.

### Type roles and page rhythm

Component text sizes now come from `--ui-text-<role>` variables and render as before. Three
places look different:

- In Paper, WorkspacePanel, ErrorState and Empty titles join the other headings in its serif, since
  every heading slot now reads `--ui-font-heading`.
- Hero's block padding on a phone grows from 40px to 48px, the `page` spacing role. A page that
  sets `--ui-hero-padding-block` keeps its value.
- A page that set a literal font size on a component part to match the old scale can set the role
  variable instead, for example `--ui-text-body-sm`, so the change reaches every component.

Screenshot tests of Paper pages and phone-width heroes need new baselines.

## 5. Update SwiftUI apps

Lumen 7 splits the Swift package so an app bundles only the resources it uses. `LumenUI` drops from
about 26 MB of resources to none.

### SwiftUI package URL

Lumen 7 publishes the Swift package from `https://github.com/santi020k/lumen-swift`, a mirror that
holds only `Package.swift` and the Swift package folders. SwiftPM clones the whole repository at a
package URL, so resolving the Lumen 6 URL downloads about 7 GB, mostly test screenshot history; the
mirror is a few megabytes. Its tags match the Lumen releases, from `v7.0.0`.

Replace the URL, and the package name SwiftPM derives from it, in each manifest that depends on
Lumen:

```swift
// Before
.package(url: "https://github.com/santi020k/lumen", from: "6.2.0")
.product(name: "LumenUI", package: "lumen")

// After
.package(url: "https://github.com/santi020k/lumen-swift", from: "7.0.0")
.product(name: "LumenUI", package: "lumen-swift")
```

In Xcode, remove the `lumen` package dependency under the project's **Package Dependencies**, add
`https://github.com/santi020k/lumen-swift`, and link the same products again. XcodeGen projects
rename the package key and its `url` in `project.yml`.

SwiftPM uses the manifest name `LumenUI` for resource bundles. If your app copies bundles
manually, copy only the ones for the products you link. The new bundles are
`LumenUI_LumenIcons.bundle`, `LumenUI_LumenPhone.bundle` and `LumenUI_LumenFonts.bundle`.
`LumenUI`, `LumenTokens` and `LumenWidgetUI` have no resources to copy.

### SwiftUI products

| Product         | Holds                                                              | Link it when the app                     |
| --------------- | ------------------------------------------------------------------ | ---------------------------------------- |
| `LumenUI`       | Themes, tokens and components, with SF Symbols and the system font | Uses Lumen                               |
| `LumenIcons`    | `LumenIconName`, its images and the `name:` and `icon:` arguments  | Shows icons from the shared catalog      |
| `LumenPhone`    | `LumenPhoneInput`, the phone types, flags and metadata             | Has a phone field or shows phone numbers |
| `LumenFonts`    | Six bundled font families, including JetBrains Mono                | Wants the theme fonts                    |
| `LumenWidgetUI` | WidgetKit presentation                                             | Has a widget extension                   |

```swift
.target(
    name: "YourApp",
    dependencies: [
        .product(name: "LumenUI", package: "lumen-swift"),
        .product(name: "LumenIcons", package: "lumen-swift")
    ]
)
```

Catalog icons need `import LumenIcons`. Without it, these calls don't compile:

- `LumenIcon(name:)`, `LumenIconButton(name:)` and `Image(lumenIcon:)`.
- `LumenNavigationItem(_:value:icon:selectedIcon:)`.
- The `icon: LumenIconName` initializers of `LumenEmptyState`, `LumenBanner`, `LumenStat`,
  `LumenGauge`, `LumenStatusBar`, `LumenSettingsRow`, `LumenMenuItem`, `LumenAttachment`,
  `LumenToggleButton`, `LumenCheckboxCard`, `LumenSelectionCardOption`, `LumenSpeedDialAction`,
  `LumenTooltip`, `LumenTooltipTopic` and `LumenWatchStatus`.

Each of these components also takes `systemName:` for an SF Symbol, so an app that doesn't need the
shared catalog can switch to that instead.

Also changed:

- Lumen's own chevrons, check marks, close buttons and status icons are SF Symbols. Update
  screenshot baselines.
- `LumenAttachment` without an icon shows the `doc` symbol, and `LumenTooltip` with an icon button
  defaults to `info.circle`.
- The `icon` and `selectedIcon` properties of `LumenNavigationItem`, and the `icon` property of
  `LumenSelectionCardOption`, `LumenTooltipTopic` and `LumenSpeedDialAction`, are no longer public.
  `systemName` and `selectedSystemName` stay public.

Phone fields need `import LumenPhone`, for `LumenPhoneInput`, `LumenPhoneNumberView`,
`LumenCountryFlag`, `LumenPhoneNumber`, `LumenPhoneCountry` and `LumenPhoneCountries`.

### SwiftUI widget tokens

`LumenUI` and `LumenWidgetUI` both re-export one token module, so a widget uses the app's token
types. The values don't change.

| Lumen 6                   | Lumen 7             |
| ------------------------- | ------------------- |
| `LumenWidgetColors`       | `LumenColors`       |
| `LumenWidgetColorPalette` | `LumenColorPalette` |
| `LumenWidgetSpacing`      | `LumenSpacing`      |
| `LumenWidgetRadius`       | `LumenRadius`       |

The token types, such as `LumenColors`, `LumenMotion` and `LumenColorPalette`, now belong to the
`LumenTokens` module. Code that writes them without a module name doesn't change. Replace
`LumenUI.LumenColors` and other module-qualified names with `LumenTokens.LumenColors`.

### SwiftUI fonts

Themes draw text in the system font until their family is enabled. To keep the Lumen 6 fonts
and enable JetBrains Mono for the Mono theme, link `LumenFonts` and register the faces once
at launch, before the first theme is built.

```swift
import LumenFonts
import SwiftUI

@main
struct ExampleApp: App {
    init() {
        LumenFonts.register()
    }

    var body: some Scene {
        WindowGroup { ContentView() }
    }
}
```

`LumenThemeTypography` drops `resource:`. A theme with its own face takes
`LumenThemeTypography(family:headingWeight:headingTracking:)`; register the font with Core Text or
`UIAppFonts`, then call `LumenFontRegistry.enable(family:)`.

### SwiftUI appearance

`lumenTheme(_:enforceColorScheme:applyTint:)` now defaults `enforceColorScheme` to `false`. The
scene keeps the system or app appearance, and Lumen components still read the theme's palette.
Pass `enforceColorScheme: true` where the theme should set the appearance. A call that passes
`false` can drop the argument.

Handle the new `LumenColorScheme.system` case in exhaustive switches. Use
`.lumenTheme(.system)` or `LumenTheme(.studio, scheme: .system)` to track the host appearance
without setting a window preference. For a settings picker, bind a `LumenColorScheme` and pass
it to the theme. Its `preferredColorScheme` is nil for System. Outside a view, use
`preference.resolved(for: colorScheme)` for the concrete value. A single custom palette stays
fixed. Supply both palettes with `LumenNamedTheme(light:dark:)` to switch colors.

`LumenColorScheme` still conforms to `Hashable`. Sets, dictionary keys and calls to
`hash(into:)` and `hashValue` keep working. Swift now provides those members through
`RawRepresentable` because the enum has string raw values.

### SwiftUI names

| Lumen 6                                                    | Lumen 7                                              |
| ---------------------------------------------------------- | ---------------------------------------------------- |
| `LumenTableColumnAlignment`                                | `LumenTableCellAlignment`                            |
| `LumenBoxPlotLabels`                                       | `LumenBoxPlotStatisticLabels`                        |
| `LumenSelectionOrientation`, `LumenButtonGroupOrientation` | SwiftUI `Axis`                                       |
| `LumenKanbanMoveDetail.card`, `fromColumnId`, `toColumnId` | `itemId`, `fromColumn`, `toColumn`                   |
| `LumenKanbanMoveDetail.fromIndex`, `toIndex`               | `beforeId`, the card it now sits before, and `input` |

`orientation: .horizontal` and `.vertical` compile unchanged. `input` is `.pointer` for a drag and
`.keyboard` for the move buttons. Where `onMove` shows the card's label, look the card up by
`itemId`.

### Lumen 7.1 selection card variants

Lumen 7.1 adds two cases to `LumenSelectionCardVariant`. A tile stacks a large icon above the
label. A chip displays a short choice in a compact pill.

- In Swift, handle `.tile` and `.chip` in exhaustive `switch` statements.
- In Kotlin, handle `LumenSelectionCardVariant.Tile` and `LumenSelectionCardVariant.Chip` in
  exhaustive `when` expressions.

A Swift `default` case or a Kotlin `else` branch also covers both variants. Code that only passes
a variant to a card compiles unchanged.

## 6. Verify the upgrade

Run the doctor and consumer audit again, then run your app's type checks, tests and production
build. Check the installed artifacts in a clean checkout using the new lockfile. Review the
following paths on the platforms you ship.

| Surface              | What to verify                                                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web                  | Open a page with a cold cache. Confirm named icons, country flags and the phone field become usable. Check that unrelated pages avoid loading the phone engine. |
| Forms and navigation | Submit, clear and reset searchable selects. Test keyboard focus, back navigation and translated links with the mobile menu open.                                |
| Native               | Launch without registered fonts, then with your chosen fonts. Exercise phone input, icons, safe areas and theme changes on a device or simulator.               |
| Rust                 | Build with your selected features. Check font fallbacks, icon assets, palette switching and localized links.                                                    |
| MCP                  | Inspect `lumen_get_meta` on the connected server and confirm a representative tool call returns the format the client reads.                                    |

## Roll back

Restore the saved v6 manifests, workspace catalog, patches and lockfiles together with the v6
imports and configuration. Reinstall from those lockfiles. For SwiftPM, restore the original
package URL and product identities too. Rebuild the app and repeat the same checks against
the v6 baseline before retrying the upgrade.

## Published consumer checks

These checks are for maintainers testing the sibling projects before changing their dependency ranges.

With the sibling checkouts next to Lumen, run
`node scripts/stage-v7-consumers.mjs 7.0.0` from Lumen. It verifies the registry metadata,
exports each committed consumer revision into a temporary directory, pins the Lumen versions
and removes the obsolete Fenix patch in that copy. In Fenix, the script also moves the known
phone-only imports to `@santi020k/lumen-core/phone` if the committed revision still uses the root
entry. It lists those edits under `migratedPhoneImports` alongside revisions and directories. Installation, browser exercises and recording results are separate steps.

For a local rehearsal, use `node scripts/stage-v7-consumers.mjs --packed <directory>`
with the four 7.0.0 tarballs for Astro, Core, Elements and React. The script reads their
manifests and adds local overrides to the copied workspaces. Record this separately from
public registry results.

Run each consumer from a disposable checkout with its own pnpm version. Pin all direct Lumen
dependencies, peer ranges and catalog entries in that copy to the same candidate. Inspect the
installed package versions before running each project's build, type checks and tests.
Record the package version, consumer revision, results and browser coverage before widening peers.

- **auth**. Exercise the Astro and Elements integrations, including code paste, retry after a
  failed resend and focus after an invalid code. Check the sign-in page with the website header.
- **fenix**. Keep the phone imports on `@santi020k/lumen-core/phone`. Remove the React 6.1.0
  workspace panel stylesheet patch in the trial copy. Check the shared UI, Cartera, Cuentas
  and the website. Test accent-insensitive search, disabled options, clear, reset, required
  validation and form refs. Check keyboard date entry, currency values, row menus in a scrolling
  table and the panel rail at narrow widths.
- **site**. Exercise the Astro peer with a document using translated routes, a submenu, collapsed
  navigation and a grouped footer. Check long archive notices at narrow widths and after zooming.

A workspace source mapping cannot confirm the published export map, CSS files or peer resolution.
