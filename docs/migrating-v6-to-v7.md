# Migrating from Lumen 6 to 7

> Draft for the unreleased Lumen 7.0.0. The [versioned contract](../registry/lumen-7-contract.json)
> lists every change; this guide grows with it until release.

Lumen 7 slims down what an app loads. The core root entry no longer pulls in the phone number
engine or the icon catalog. Phone flags and named icons load one at a time, instead of all of them
on every page that shows one, browser phone inputs load the phone engine when they render, and Elements loads chart and phone
elements only when a page registers one. The React Native root entry drops the icon catalog and
the phone field, and its themes render the system font unless the app opts in to bundled fonts. Web
component APIs don't change. Start by updating packages together, then run `lumen doctor` and fix
the imports it reports.

The [release notes](releases/v7.0.0.md) and package changelogs describe the upgrade. Lumen 7 has no
`lumen migrate v7` source rewrite. `lumen doctor` reports every moved import it recognizes, with
the replacement.

## At a glance

| Area                      | What changes                                                                                 | Action                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Core phone helpers        | `@santi020k/lumen-core` no longer re-exports the phone helpers and types                     | Import them from `@santi020k/lumen-core/phone`                                                 |
| `getLumenPhoneFlagSource` | Moved out of `@santi020k/lumen-core` and `/phone`                                            | Use [`loadLumenPhoneFlagSource`](#phone-flags), or the eager map on servers and native         |
| Web phone flags           | React, Elements and the Astro runtime load each flag after render, about a kilobyte per flag | Wait for the image in tests; see [flag loading](#flag-loading)                                 |
| Core icon catalog         | `@santi020k/lumen-core` no longer re-exports `getLumenIcon`, `lumenIcons` and their helpers  | Import them from `@santi020k/lumen-core/icons`; see [icon catalog](#icon-catalog)              |
| Named web icons           | React `Icon` and the Elements `lumen-icon` load each named icon after render                 | Wait for the svg in tests; see [icon loading](#icon-loading)                                   |
| Web phone engine          | React `PhoneInput` and the Elements phone elements load libphonenumber-js after render       | Await `loadLumenPhoneEngine` in tests; see [phone engine](#phone-engine-loading)               |
| Elements chart and phone  | Their constructors leave the root entry; `defineLumenElements` loads them on demand          | Import from `/charts` or `/phone`; see [Elements families](#elements-chart-and-phone-elements) |
| `typescript`              | An optional peer dependency of `@santi020k/lumen` instead of a dependency                    | Install it as a development dependency; see [TypeScript](#typescript-peer-dependency)          |
| `lumen migrate v5`        | Removed, with its programmatic API, `--dependencies` and the MCP `5.0.0` contract            | Run it with `npx @santi020k/lumen@6`; see [retired v5 migration](#retired-v5-migration)        |
| React Native icons        | The catalog leaves the root entry; root icon props take a graphic instead of a name          | Pass per-icon graphics; see [React Native icons](#react-native-icons)                          |
| React Native phone        | The phone field, flags and country helpers leave the root entry and load on demand           | Import from `/phone`; see [React Native phone field](#react-native-phone-field)                |
| React Native fonts        | Themes render the system font unless the app opts in to bundled fonts                        | Pass `fonts="bundled"`; see [React Native fonts](#react-native-fonts)                          |
| React Native Kanban       | `onMove` reports the core move detail that web Kanban uses                                   | Read the card by `itemId`; see [Kanban moves](#react-native-kanban-moves)                      |

## 1. Update packages together

Every published package shares the Lumen major, so every npm package, the Compose and Wear
artifacts, the Swift package and the Rust crates move to 7.0.0 together.

```bash
pnpm add @santi020k/lumen-astro@7 @santi020k/lumen-react@7 @santi020k/lumen-elements@7
pnpm add -D @santi020k/lumen@7
```

Move `@santi020k/lumen-core` to 7 as well if you import it directly.

## 2. Run the doctor

```bash
pnpm exec lumen doctor --json
pnpm exec lumen audit-consumer . --version 7.0.0 --json
```

The audit adds the doctor findings to its review of package versions, patches and `ui-*` CSS
overrides. For a consumer still below Lumen 6, it also includes the
[v6 behavior reviews](migrating-v5-to-v6.md#2-run-the-doctor).

| Doctor id                   | Severity | Finds                                                                             | Fix                                                                                    |
| --------------------------- | -------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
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

The first icon a page loads also loads the map of icon modules, about 35 KB gzip; each icon is a
chunk of a few hundred bytes. `loadLumenIcon` resolves to `null` for an unknown name, including the
former Lucide names Lumen 6 removed, and when a chunk fails to load; a later call retries.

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

Import the graphic for each icon the app draws:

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
`getLumenPhoneCountries`, `getLumenPhoneCountry`, `resolveLumenPhoneNumber` and the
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

### TypeScript peer dependency

`@santi020k/lumen` no longer installs TypeScript. `lumen doctor`, `add`, `audit-consumer` and
`rollout`, and the diagnostics APIs behind them, parse sources with the project's own `typescript`,
`^5.9.0 || ^6.0.0`, and load it on the first parse. Importing the package doesn't load it. Most
projects already have TypeScript; otherwise add it:

```bash
pnpm add -D typescript
```

Without it, those commands stop and print that install hint.

### Retired v5 migration

Lumen 7 removes `lumen migrate v5`, as Lumen 6 removed `migrate v2` to `v4`. `lumen migrate` now
runs no migration and names the CLI that still ships the one you asked for. A project still on
Lumen 4 runs the v5 step with the Lumen 6 CLI before upgrading:

```bash
npx @santi020k/lumen@6 migrate v5 --dry-run
```

Also removed:

- `migrateLumenVersion`, `formatLumenVersionMigration` and the `LumenMigrationVersion`,
  `LumenVersionMigrationFinding`, `LumenVersionMigrationOptions`, `LumenVersionMigrationReport` and
  `LumenVersionSourceMigration` types from `@santi020k/lumen`.
- The `--dependencies` option, the bundled `v5-migration.json` and `registry/lumen-5-contract.json`.
  The [versioned v5 contract](https://github.com/santi020k/lumen/blob/v6.1.0/registry/lumen-5-contract.json)
  stays at the `v6.1.0` tag.
- `lumen rollout` and `lumen audit-consumer` targets in 5.x, which needed the bundled v5
  publication graph. They point to `npx @santi020k/lumen@6`.
- The MCP `lumen_get_migration` `5.0.0` target. It serves `6.0.0` and `7.0.0`, and defaults to
  `7.0.0`.

## 4. Review changed behavior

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

The icon artwork doesn't change. When a named icon appears does:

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
