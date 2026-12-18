# Migrating from Lumen 6 to 7

> Draft for the unreleased Lumen 7.0.0. The [versioned contract](../registry/lumen-7-contract.json)
> lists every change; this guide grows with it until release.

Lumen 7 slims down what an app loads. The core root entry no longer pulls in the phone number
engine or the icon catalog. Phone flags and named icons load one at a time, instead of all of them
on every page that shows one. Component APIs don't change. Start by updating packages together, then run `lumen doctor`
and fix the imports it reports.

The [release notes](releases/v7.0.0.md) and package changelogs describe the upgrade. Lumen 7 has no
`lumen migrate v7` source rewrite. `lumen doctor` reports every moved import it recognizes, with
the replacement.

## At a glance

| Area                      | What changes                                                                                 | Action                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Core phone helpers        | `@santi020k/lumen-core` no longer re-exports the phone helpers and types                     | Import them from `@santi020k/lumen-core/phone`                                         |
| `getLumenPhoneFlagSource` | Moved out of `@santi020k/lumen-core` and `/phone`                                            | Use [`loadLumenPhoneFlagSource`](#phone-flags), or the eager map on servers and native |
| Web phone flags           | React, Elements and the Astro runtime load each flag after render, about a kilobyte per flag | Wait for the image in tests; see [flag loading](#flag-loading)                         |
| Core icon catalog         | `@santi020k/lumen-core` no longer re-exports `getLumenIcon`, `lumenIcons` and their helpers  | Import them from `@santi020k/lumen-core/icons`; see [icon catalog](#icon-catalog)      |
| Named web icons           | React `Icon` and the Elements `lumen-icon` load each named icon after render                 | Wait for the svg in tests; see [icon loading](#icon-loading)                           |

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
```

| Doctor id                   | Severity | Finds                                                                       | Fix                                       |
| --------------------------- | -------- | --------------------------------------------------------------------------- | ----------------------------------------- |
| `moved-phone-export`        | Error    | A phone helper or type imported from `@santi020k/lumen-core`                | [Core phone helpers](#core-phone-helpers) |
| `moved-phone-flag-source`   | Error    | `getLumenPhoneFlagSource` imported from `@santi020k/lumen-core` or `/phone` | [Phone flags](#phone-flags)               |
| `moved-icon-catalog-export` | Error    | An icon catalog helper imported from `@santi020k/lumen-core`                | [Icon catalog](#icon-catalog)             |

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
- **React Native** is unchanged: its country sheet shows every flag at once, so it keeps the eager
  map.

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
