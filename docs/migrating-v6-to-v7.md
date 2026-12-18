# Migrating from Lumen 6 to 7

> Draft for the unreleased Lumen 7.0.0. The [versioned contract](../registry/lumen-7-contract.json)
> lists every change; this guide grows with it until release.

Lumen 7 slims down what an app loads. The core root entry no longer pulls in the phone number
engine. Phone flags load one at a time, instead of all of them on every page that shows a phone
input. Component APIs don't change. Start by updating packages together, then run `lumen doctor`
and fix the imports it reports.

The [release notes](releases/v7.0.0.md) and package changelogs describe the upgrade. Lumen 7 has no
`lumen migrate v7` source rewrite. `lumen doctor` reports every moved import it recognizes, with
the replacement.

## At a glance

| Area                      | What changes                                                                                 | Action                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Core phone helpers        | `@santi020k/lumen-core` no longer re-exports the phone helpers and types                     | Import them from `@santi020k/lumen-core/phone`                                          |
| `getLumenPhoneFlagSource` | Moved out of `@santi020k/lumen-core` and `/phone`                                            | Use [`loadLumenPhoneFlagSource`](#phone-flags), or the eager map on servers and native  |
| Web phone flags           | React, Elements and the Astro runtime load each flag after render, about a kilobyte per flag | Wait for the image in tests; see [flag loading](#flag-loading)                          |
| `typescript`              | An optional peer dependency of `@santi020k/lumen` instead of a dependency                    | Install it as a development dependency; see [TypeScript](#typescript-peer-dependency)   |
| `lumen migrate v5`        | Removed, with its programmatic API, `--dependencies` and the MCP `5.0.0` contract            | Run it with `npx @santi020k/lumen@6`; see [retired v5 migration](#retired-v5-migration) |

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

| Doctor id                 | Severity | Finds                                                                       | Fix                                       |
| ------------------------- | -------- | --------------------------------------------------------------------------- | ----------------------------------------- |
| `moved-phone-export`      | Error    | A phone helper or type imported from `@santi020k/lumen-core`                | [Core phone helpers](#core-phone-helpers) |
| `moved-phone-flag-source` | Error    | `getLumenPhoneFlagSource` imported from `@santi020k/lumen-core` or `/phone` | [Phone flags](#phone-flags)               |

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
- **React Native** is unchanged: its country sheet shows every flag at once, so it keeps the eager
  map.

A test that reads the flag `src` right after rendering now needs to wait for it, for example with
`await vi.waitFor(...)`, or by awaiting `loadLumenPhoneFlagSource` for the same region inside
`act()`.

Pages with a phone input request the flag chunk from the same origin as the rest of the bundle.
A strict Content Security Policy that already allows your bundle's scripts needs no change.
