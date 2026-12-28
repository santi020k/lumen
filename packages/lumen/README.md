<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · CLI &amp; Registry</h1>

<p align="center">Component discovery · Recipes · Integration diagnostics</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen"><img src="https://img.shields.io/npm/v/@santi020k/lumen?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/lumen">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `@santi020k/lumen`

**On this page:** [Install](#install) · [Commands](#commands) · [Appearance presets](#appearance-presets) · [Resources](#resources)

<details>
<summary>Browse all sections</summary>

- [Install](#install)
- [Lu mascot](#lu-mascot)
- [Typography](#typography)
- [Web density and control states](#web-density-and-control-states)
- [Commands](#commands)
- [Version migrations](#version-migrations)
- [Coordinated consumer rollout](#coordinated-consumer-rollout)
- [Consumer upgrade and theme audits](#consumer-upgrade-and-theme-audits)
- [Content flow](#content-flow)
- [Appearance presets](#appearance-presets)
- [Dashboard header recipes](#dashboard-header-recipes)
- [Visual interactions and product blocks](#visual-interactions-and-product-blocks)
- [Presence motion](#presence-motion)
- [Studio media workspace](#studio-media-workspace)
- [Resources](#resources)

</details>

Shared foundation and umbrella package for Lumen UI.

## Install

Use Node.js 22.12 or newer. To render components, install your
[framework adapter](https://lumen.santi020k.com/docs/packages) directly. The web adapters
include their own styles. Install the CLI separately for component discovery and diagnostics.

```bash
pnpm add -D @santi020k/lumen
pnpm exec lumen show Button
```

Use a regular dependency if your application imports the registry, styles or diagnostics APIs.

```bash
pnpm add @santi020k/lumen
```

These commands install the published npm release. Match the CLI major to your adapter.
See [upgrading from Lumen 6](#upgrading-from-lumen-6-to-7) for Lumen 7 changes.

### TypeScript for source checks

In Lumen 7, `typescript` is an optional peer dependency. `lumen doctor`, `add`, `audit-consumer`,
`rollout`, `codemod` and the diagnostics APIs load the project's TypeScript compiler API on
the first source parse. Keep an existing `^5.9.0 || ^6.0.0` installation. For a project
without TypeScript, install the compiler API and run a first check.

```bash
pnpm add -D typescript@6
pnpm exec lumen doctor
```

Run through `npx`, the CLI uses the TypeScript of the project it checks. In a project without
one, add the compiler to the command for that run.

```bash
npx -p @santi020k/lumen -p typescript@6 lumen doctor
```

The TypeScript 7 package entry point lacks `createSourceFile`, which these commands need.
Projects using `tsc` 7 can keep both versions. With the following development dependencies,
`tsc` comes from TypeScript 7 and tools that load `typescript` get the TypeScript 6 API.

```json
{
  "devDependencies": {
    "typescript": "npm:@typescript/typescript6@~6.0.2",
    "typescript-7": "npm:typescript@^7.0.0"
  }
}
```

Set direction with the `dir` attribute on `html` or a containing element. Select and NativeSelect
place their chevron from the nearest `dir="rtl"` or `dir="ltr"` ancestor, so nested LTR regions
inside RTL work even when a consumer CSS pipeline compiles `:dir()` into language selectors.

## Lu mascot

Import `@santi020k/lumen/lu` to reuse Lu's idle, thinking, and celebration animations.
The entry point is optional, has no runtime dependencies, and is not imported by
the package root or framework adapters.

```ts
import { mountLu } from '@santi020k/lumen/lu'
import '@santi020k/lumen/lu/styles.css'
import atlas from '@santi020k/lumen/lu/sprites.webp?url'

const element = document.querySelector<HTMLElement>('[data-lu]')

if (element) {
  const lu = mountLu(element, { atlas })
  lu.setState('thinking')
  lu.play()
  // lu.setState('celebration') // One hop, then idle.
  // lu.pause()
  // lu.destroy() // On unmount.
}
```

Keep an image child using `@santi020k/lumen/lu/still.webp` inside a
`class="lumen-lu"` host, with an accessible name or `aria-hidden="true"` for decoration.
The `?url` syntax above is for Vite/Astro; other bundlers can copy the exported
artwork to their public directory and pass its URL. Set `--lu-size` to control width.

Playback starts paused. Bind a visible Lumen Button to play/pause when enabling
autoplay. The player honors reduced motion, loads the atlas when visible, pauses
offscreen and in hidden tabs, and preserves the still on loading errors.
`onChange(snapshot)` reports state, requested playback, reduced motion and
`loading | ready | error` status. Each mount owns its state; destroy it before remounting.

The `lu/manifest.json` export supplies atlas dimensions and frame timings for other
renderers, including native projects. Keep meaningful progress and result text in
your application.

## Typography

Lumen's foundation self-hosts variable Inter with `font-display: swap`; importing the normal
stylesheet is enough. There is no font-service request or separate font installation. Browsers fetch
only the faces and Latin or Latin Extended subsets used by the page.

| Appearance               | Bundled family      |
| ------------------------ | ------------------- |
| Default, Voltage, Studio | Inter               |
| Luminous                 | Manrope             |
| Signal                   | Bricolage Grotesque |
| Classic                  | Montserrat          |
| Aura and Dots            | Geist               |

The named-theme stylesheets register their own fonts. To use one of these families without adopting
its palette, import its face stylesheet and set the existing font token:

```css
@import "@santi020k/lumen/fonts/manrope.css";

:root {
  --ui-font: "Lumen Manrope", "Manrope", system-ui, sans-serif;
}
```

The family IDs are `inter`, `manrope`, `bricolage-grotesque`, `montserrat`, and `geist`. Face stylesheets only
register fonts; they do not change a theme or select a family. Lumen's private family names avoid
replacing an application's own font registration. To use a custom font, load it through your app's
existing font pipeline and override `--ui-font` at the intended theme boundary.

For an optional preload in Vite or Astro, import the exported subset URL:

```ts
import interLatinUrl from '@santi020k/lumen/fonts/inter-latin.woff2?url'
```

Use it in `<link rel="preload" as="font" type="font/woff2" crossorigin href={interLatinUrl} />`.
Preload only the font used above the fold; other bundlers can resolve the exported asset through
their own asset pipeline. Adapter foundation styles resolve assets from `@santi020k/lumen-core/fonts/`;
use that package's URL when preloading an adapter foundation font. Code text defaults to system
monospace; override `--ui-font-mono` to use a code font you have loaded. See the
[font guide](https://lumen.santi020k.com/docs/fonts) for selection, overrides, and native setup.
Bundled fonts use the SIL Open Font License 1.1; see [FONT_NOTICES.md](FONT_NOTICES.md).

Hero, PageHeader and SectionHeader follow the active preset's heading typography. To tune one
Hero, set its title size, line length, gap and vertical padding through the
[public CSS properties](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md#headers-and-hero-composition).

## Web density and control states

Set `data-ui-density="compact"`, `"comfortable"`, or `"spacious"` on a container to coordinate
web control heights, form gaps, card padding, menus, and table cells. Density can be nested
independently of the palette and is included in both full and selective styles. Explicit
component size props keep priority; narrow and coarse-pointer layouts preserve control targets
and readable input text. Without the attribute, buttons and fields share a 2.5rem height
(2.75rem with 1rem field text on touch screens and narrow viewports).

Readonly controls use a muted surface while remaining focusable and
selectable. Invalid and disabled controls retain distinct hover/focus treatment, and keyboard
focus in menus remains visible independently of selection. See the
[density and state guidance](../../docs/appearance-presets.md#coordinated-web-density) for examples.

## Commands

The umbrella package also exposes typed registry metadata and the `lumen` CLI:

```bash
lumen list
lumen list recipes --target react
lumen show Button
lumen inspect Button
lumen add dashboard --target react
lumen add dashboard-shell records-workbench form-dialog --target react
lumen add Button
lumen add Button --target react
lumen add Button --target elements
lumen add scheduler
lumen add scheduler --target react
lumen add scheduler --target elements
lumen add analytics-dashboard
lumen add saas-admin --target react
lumen add commerce-dashboard --target elements
lumen audit-tokens ./src
lumen audit-unused --build-report .cache/lumen/build-report.json
lumen doctor --json
lumen doctor --fix --dry-run
lumen doctor-native --json
lumen context --cwd ./apps/web
lumen init
lumen init --framework astro --tailwind
lumen theme import brand.json --dry-run
lumen upgrade --preview --version 7.1.0
lumen create --framework react --theme paper --template saas-admin --cwd ./my-app --dry-run
lumen create --framework react-native --theme glass --cwd ./my-native-app --dry-run
lumen create --framework react --template desktop --cwd ./my-desktop-app --dry-run
lumen create --framework swiftui --template settings --cwd ./my-settings --dry-run
lumen audit-consumer . --version 7.0.0
```

Use [Lumen Create](https://lumen.santi020k.com/create) to connect framework, theme, template, preview,
and local setup. Remove `--dry-run` after reviewing its files. Creation never overwrites existing
files or installs dependencies. A downloaded configuration works with
`lumen create --config ./lumen-create.json --cwd ./my-app --dry-run`. SwiftUI outputs an editable
screen package. Compose outputs a screen and dependency snippet for an existing Android project
using compile SDK 37.1 or newer.

React has six application starters: `saas`, `finance`, `productivity`, `commerce`, `ai` and
`desktop`. Other frameworks reject them. They run on in-memory sample data, call no services, and
reset on reload; only `desktop` saves notes, to the webview's `localStorage`. The SaaS sign-in
asks for no password and the commerce checkout collects no card details. `desktop` adds a Tauri 2
shell in `src-tauri/` that loads the built `dist/`: with the Tauri prerequisites installed, run
`pnpm run build`, then `cargo run --manifest-path src-tauri/Cargo.toml`. Its identifier is an
example. The build creates missing PNG and ICO window icons. Replace them with your artwork and
configure bundling and signing before distribution. If the notebook detects a newer saved
copy, it keeps the local edits in the editor so you can copy them before reloading.

The `settings` template works with React Native, SwiftUI and Compose only. Each version has the
same profile, notification and privacy screens with validation and pending, saved and offline
failure states. React Native resets on restart. SwiftUI and Compose keep saved profiles and
preferences locally in `UserDefaults` and `SharedPreferences`, respectively. SwiftUI scene
restoration and Compose activity restoration can also recover a small unsaved draft when
the original profile still matches. Use sample data.
See the [Create guide](../../docs/create.md) for supported combinations and validation.

`lumen context [path]` (or `--cwd <path>`) prints what a new page or sibling app has to match in an
existing one: Lumen packages and versions, the theme, preset, palette and density attributes on
`<html>` and the code that sets them at runtime, Lumen stylesheet imports and page base, global
custom properties, and each component's variant, tone, size, density, layout and appearance values.
Give the path once; a `[path]` and a `--cwd` that name different directories are an error. Add
`--json` for the same data. It is the summary of the MCP tool `lumen_get_project`, loaded from
`@santi020k/lumen-mcp/project` in the directory you run the command from, then from the CLI's own
install, never from the scanned path, so summarizing a cloned repository doesn't run its code.
Install `@santi020k/lumen-mcp` as a development dependency there, or run
`npx -p @santi020k/lumen -p @santi020k/lumen-mcp lumen context`. Without it the command exits 1 and
prints the install command. The scanned path needs a `package.json` at its root.
The v7 scanner limits the text report and compact JSON to 32,000 characters each. A partial
summary includes a note and sets `scan.truncated`. Point the command at a smaller app directory
for more detail.

`lumen list recipes` prints each recipe with a one-line description and its components; add
`--target react` (or `astro`, `elements`) to keep only recipes with starters for that target.
`lumen add` accepts several names and checks every name, the target, and every file path before
writing, so an unknown name writes nothing. After installing it prints a Next block for the target,
deduplicated across the items: the install command for the needed packages, the stylesheet imports
in order (adapter foundation, component styles, then recipe stylesheets, leaving out any an
installed module already imports), the import line for each installed module, and the registry
setup notes. Add `--json` for the same result as structured data (`items` with `added`, `merged`,
`skipped` and `conflicts`, plus `dependencies`, `cssImports`, `moduleImports`, `instructions` and
`installCommand`); the `LumenAddReport` and `LumenRecipeSummary` types describe both outputs.

Install `lumen add adaptive-overlay --target astro|react|elements` for an editable dialog that
becomes a bottom sheet on narrow screens while retaining the same content tree and focus.

Lumen 5 wrappers use verified selective component entries and their required CSS. Elements wrappers
register only the selected constructor. Unavailable selective entries carry a catalog-fallback
comment. See [selective installation](../../docs/selective-installation.md) for automatic Astro CSS,
manual markup setup, source doctor version evidence, and the full stylesheet convenience option.
For selective styles, add Paper, Luminous, Voltage, Signal, Classic, Studio, Mono, Aura, Dots, santi020k or glass using the [appearance imports](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#web).

Use `lumen add <component>` for a local Astro wrapper, `--target react` for a React wrapper, or
`--target elements` for a custom-elements starter. Recipe availability varies by family; the editorial family supports Astro. With `--fail-on-conflict`, existing target files are checked before any recipe
files are written. Use `--merge` to add missing files and review a diff for each edited file.
Edited files are preserved and the CLI exits 1 on conflicts. Add `--dry-run` to preview the whole install.

Complete product recipes are also bundled for `analytics-dashboard`, `saas-admin`,
`commerce-dashboard`, `project-workspace`, `auth-onboarding`, and `validated-form`. The
`dashboard-shell`, `docs-shell`, and `marketing-shell` recipes install editable application frames
for Astro, React, and Elements that wrap your own pages; see
[application shells](../../docs/consumer-ui-recipes.md#application-shells). The `error-handling`,
`context-navigation`, and `data-visualization` recipes install editable sections for the same three
targets; each recipe guide describes its starter.

External registry manifests are treated as untrusted input. Inline recipe files must use unique,
relative forward-slash paths with portable filenames. Paths must remain distinct when normalized to NFC
and converted to lowercase. Windows device names, alternate data streams,
and trailing spaces or periods are rejected on every host. Inline sources take precedence over bundled recipes of the same name.
Only a matching packaged catalog entry can select a bundled template. The installer checks all
destinations before writing, including paths used as both files and directories. It rejects symbolic
links and special files, and refuses to merge or overwrite a file with multiple hard links. `loadLumenRegistry` bounds local and remote manifests to 5 MiB by
default; programmatic consumers can set `maxBytes` and `timeoutMs` for tighter deployment limits.
Component wrapper names must be ASCII identifiers containing letters, digits, or underscores,
starting with a letter or underscore, and cannot be reserved module keywords. Invalid names are
rejected before generating or writing any wrapper; recipe names retain their existing format.

For Vite 8 and Astro client builds, `@santi020k/lumen/vite/build-report` exports the optional
`lumenBuildReport()` plugin. Pass its build report to `lumen audit-rendered --build-report` to see
the modules and import chains associated with requested scripts. See the [rendered audit guide](../../docs/rendered-audit.md).

Run `lumen doctor` to check adapter/style agreement, duplicate stylesheet entrypoints, Tailwind
layer order, Astro runtime mounts, and fragile internal selector dependencies. In a workspace,
diagnostics are scoped to the nearest package boundary, generated build trees are ignored, and
application-controlled Astro `Toggle` instances do not require the shared runtime. It also suggests
matching Lumen primitives for likely hand-built dropdown, theme, dialog-focus, and keyboard-menu
behavior. These suggestions stay advisory because product-specific composition can be intentional.
Astro runtime mount detection follows default-import aliases, including `default as` imports.
Type-only imports, front matter example strings, and HTML comments do not establish a runtime mount.
A layout that renders `SiteDocument` from `@santi020k/site` counts as mounted, because `SiteDocument`
mounts `UIPrimitives` itself. Doctor reports a second `<UIPrimitives />` beside it, or in a route below
it, as a duplicate.
Publishable shared UI libraries are not required to load global styles. Private wrapper packages
can declare `"lumen": { "styleOwnership": "consumer" }` when their applications own adapter CSS,
or `"application"` when the package itself owns setup.
Use `--json` for CI and rollout automation. `lumen init --framework <astro|react|elements>
[--tailwind]` prints the canonical non-destructive setup. Without `--framework`, it reads the
project's `package.json`: an installed Lumen adapter decides, then Astro, React or Next.js, then
Vite for Elements. It never writes files; `--json` returns the framework, whether it was detected,
and the setup text.

### Developer workflows

`lumen inspect <component>` prints what you need to use one component in each web adapter: the
import line, the stylesheets to import (Astro components load their own), a usage example, the
`lumen add` command for a local wrapper, its documented props, events and slots when the registry
has a contract, its stable `data-slot` hooks and custom properties, and whether Astro needs
`<UIPrimitives />`. Recipes list their components. `--json` returns the same report.

`lumen add` also accepts short names: `lumen add dashboard` installs `dashboard-shell`
with a wide sidebar, a tablet rail and a phone sheet. An exact
registry name always wins over a short name, and an unknown name writes nothing and suggests close
matches.

When your app declares `next` in its `package.json`, `lumen add --target react` omits
the `.js` suffix on imports between sibling TypeScript files in bundled recipes. For example, the
recoverable form imports `./recoverable-form-model` so Next.js can resolve the
installed `.ts` file. Other projects keep the `.js` suffix used by NodeNext.

`lumen audit-unused [path]` reads local source only and never changes files. It reports:

- wrappers in a `lumen/` folder that `lumen add` installed and nothing imports, by relative path or
  path alias such as `@/lumen/button`;
- Lumen packages in `package.json` that no scanned source imports;
- local components whose file name matches a Lumen component or a common role, such as `Modal.tsx`
  for Dialog, and that import nothing from Lumen. Keep a local component when its behavior differs;
- with a build report from `lumenBuildReport()`, the assets each component contributes. It reads
  `.cache/lumen/build-report.json` by default, or `--build-report <file>`, and measures assets in
  `dist`, `build` or `.output/public`, or `--build-dir <path>`. An asset shared by several
  components is split evenly between them, so sizes are estimates. Foundation CSS and the runtime
  are listed as shared.

Every finding is advisory and the command exits 0. `lumen doctor` covers hand-built dropdown, dialog
and menu behavior.

`lumen doctor --fix` applies the fixes that can't change behavior: it removes a repeated adapter
stylesheet import or a repeated `<UIPrimitives />` mount in the same file, and replaces the
deprecated `particles.css` import with `dot-field.css`. Add `--dry-run` to print each line it would
change without writing. It edits only regular files inside the project, refuses symbolic links,
writes through a temporary file, and skips a file that changed after the plan was made. Imports with
bindings or media queries and every other finding are listed for a manual change. After applying,
it exits 1 only if a blocking finding remains.

`lumen upgrade --preview [--version <semver>]` builds on `lumen audit-consumer` and leaves the project unchanged by default.
It prints each dependency line that changes as a diff, keeping your range style (`^`, `~`, `>=` or
an exact pin), then the moved, removed or retired imports to update with their replacements, the
remaining reviews, and the commands to run next: `lumen rollout <version> <path> --apply` to update
dependencies, `lumen doctor --fix --dry-run`, and `lumen audit-consumer --version <version>`. Git,
file, `workspace:` and `catalog:` references are left out of the diff. It exits 1 when a source
change is required. `lumen upgrade` without `--preview`, or with `--apply`, is an error.

For a visual review, capture the same screen at the same viewport, theme and data state on both
versions. Pass both local screenshots and a new report path together.

```bash
lumen upgrade --preview --before old.png --after new.png --out comparison.html
```

Open the report offline. Use the slider with the arrow keys or view both images side by side.
The report embeds both screenshots, so treat it as private when they show sensitive content.
It never overwrites an existing file. You decide whether the visual changes are acceptable.

`lumen theme import <brand.json>` turns brand colors into a Lumen palette stylesheet with
`createLumenPalette` and checks text contrast in light and dark. The file needs a `brand` color and
can set a `name`, which defaults to the file name. `primary`, `secondary`, `accent` and a `colors`
object also work:

```json
{
  "name": "acme",
  "brand": "#4f46e5",
  "accent": "#f59e0b",
  "neutralHue": 240,
  "neutralTint": 0.3,
  "contrast": "AA",
  "actions": "brand",
  "brandGradient": { "to": "#db2777" }
}
```

It writes `src/styles/lumen-<name>.css`, or `--out <file>` inside the project, and never replaces an
existing file without `--force`. `--dry-run` prints the stylesheet instead. Import it after the
Lumen stylesheet and set `data-lumen-palette="<name>"` on `<html>`. The command exits 1 when the
file exists or a contrast pair needs review.

Run `lumen doctor-native` in an Apple or Android consumer to report the resolved Swift package
tag/revision or Compose artifact version, compare it with Lumen's bundled cross-platform release
manifest, and audit public theme placement. It also groups likely direct SwiftUI and Compose
primitives that have public Lumen equivalents; these remain non-authoritative suggestions and do
not classify application-owned navigation or controls as failures. Android consumers receive a
read-only preflight for the documented JDK, SDK, platform packages, optional NDK requirement, and
compatible Gradle/AGP/Kotlin baseline before native compilation begins. Missing required toolchain
pieces are failures, optional evidence and migration candidates are warnings or suggestions. Pass
`--manifest` to audit against a prerelease manifest and `--json` for CI.

The same machine-readable metadata is published as
`@santi020k/lumen/release-manifest.json`. It records every npm package version and peer range, the
Swift tag, Maven coordinates, required stylesheet/runtime setup, deprecations, removals, and
codemod availability.

Run `lumen audit-tokens [path]` before incremental adoption when an existing stylesheet may already
declare names such as `--surface`, `--ink`, or `--line`. The audit reports complete CSS colors that
are incompatible with Lumen's HSL-channel token format and exits non-zero when it finds conflicts.

The [visual product recipes](../../docs/visual-product-recipes.md) add `card-detail`, `metric-card`,
and `task-progress` for Astro, React, and Elements. They include scoped styles, complete product
states, and application-owned callbacks. Preview them in the
[product recipes workbench](https://lumen.santi020k.com/docs/visual-playground/recipes).

## Version migrations

### Upgrading from Lumen 6 to 7

After upgrading, run `lumen doctor --json` to find imports and re-exports that moved or were
removed. `lumen audit-consumer . --version 7.0.0 --json` includes these findings in its review
of package versions, patches and CSS. Lumen 7 has no `migrate v7` command.

| Doctor id                   | Finds                                                                             |
| --------------------------- | --------------------------------------------------------------------------------- |
| `retired-migration-export`  | Retired v5 migration functions and types from `@santi020k/lumen`                  |
| `moved-phone-export`        | Phone helpers and types imported from `@santi020k/lumen-core`                     |
| `moved-phone-flag-source`   | `getLumenPhoneFlagSource` imported from `@santi020k/lumen-core` or `/phone`       |
| `moved-icon-catalog-export` | Icon catalog helpers imported from `@santi020k/lumen-core`                        |
| `moved-elements-export`     | Chart and phone element constructors imported from the Elements root or `/define` |
| `moved-react-native-export` | Icon catalog and phone names imported from the React Native root entry            |

For React Native, install the Lumen 7 adapter and preview the icon changes before applying them.

```bash
lumen codemod react-native-icons --cwd ./mobile --dry-run --json
lumen codemod react-native-icons --cwd ./mobile --apply
```

The command previews changes by default. It scans `.tsx`, `.jsx` and `.js` files under `--cwd`
(the current directory by default). It rewrites literal `name` props on the root `LumenIcon` and
`LumenIconButton`, including aliased and namespace imports. It resolves each graphic from the
installed adapter's per-icon declaration. Review skipped names, spreads and conflicting props
manually. Components from `@santi020k/lumen-react-native/icons` keep their runtime names.

See the
[v6-to-v7 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-v6-to-v7.md).

### Upgrading from Lumen 5 to 6

Lumen 6 has no `migrate v6` command. After upgrading, run `lumen doctor --json`, which reports each
removed surface with its replacement, and `lumen audit-consumer . --version 6.0.0 --json`, which
adds those findings to advisory reviews of changed behavior such as React Select, DataTable,
Popconfirm, theme toggles, trees and chart tones:

| Doctor id                    | Finds                                                          |
| ---------------------------- | -------------------------------------------------------------- |
| `removed-icon-export`        | Static icon imports renamed to current Lucide names            |
| `removed-icon-name`          | String icon names that no longer resolve                       |
| `removed-core-export`        | Imports of removed core aliases such as `lumenColors`          |
| `removed-card-glass-variant` | Card `variant="glass"`                                         |
| `removed-phone-countries`    | PhoneInput `countries`                                         |
| `removed-theme-import`       | Imports of retired theme stylesheets and React Native subpaths |
| `removed-theme-preset`       | Retired `data-lumen-preset` values and legacy Studio presets   |

The Lumen 1.x and 2.x checks `deprecated-surface-glass`, `deprecated-datatable-event` and
`removed-root-export` no longer run. See the
[v5-to-v6 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-v5-to-v6.md)
for every replacement, including native icon renames.

### Earlier migrations

`lumen migrate` runs no migration in Lumen 7. Lumen 7 removed `lumen migrate v5`, its bundled v5
contract and its `--dependencies` rollout, and Lumen 6 removed `lumen migrate v2`, `v3` and `v4`.
Run each one with the last CLI that ships it:

| From      | Command                                                         |
| --------- | --------------------------------------------------------------- |
| Lumen 4.x | `npx @santi020k/lumen@6 migrate v5 --dry-run`                   |
| Lumen 3.x | `npx @santi020k/lumen@5 migrate v4 --dry-run`, then the 4.x row |
| Lumen 2.x | `npx @santi020k/lumen@5 migrate v3 --dry-run`, then the 3.x row |
| Lumen 1.x | `npx @santi020k/lumen@5 migrate v2 --dry-run`, then the 2.x row |

The [v1-to-v2](https://github.com/santi020k/lumen/blob/main/docs/migrating-v1-to-v2.md),
[v2-to-v3](https://github.com/santi020k/lumen/blob/main/docs/migrating-v2-to-v3.md),
[v3-to-v4](https://github.com/santi020k/lumen/blob/main/docs/migrating-v3-to-v4.md) and
[v4-to-v5](https://github.com/santi020k/lumen/blob/main/docs/migrating-v4-to-v5.md) guides remain
available as manual references. Review the application at mobile and desktop widths after each
step.

## Coordinated consumer rollout

Inventory one or more pnpm consumers before a release:

```bash
lumen rollout 0.2.0 ../site ../dashboard --exclude ../legacy
```

The report separates manifest, workspace-catalog, and lockfile references; identifies each
framework; checks the declared pnpm and Node contracts; includes the same integration diagnostics
as `lumen doctor`; and reports the complete resolved Lumen package graph. Add
`--report ./lumen-rollout.json` for a durable JSON record.

After committing an intentional baseline in each consumer, apply the upgrade serially:

```bash
lumen rollout 0.2.0 ../site ../dashboard --apply --report ./lumen-rollout.json
```

For the bundled release, pass its exact umbrella version. Rollout reads each npm package's
target from `release-manifest.json`, so companions can have their own minor and patch versions.
Apply stops before running pnpm if a declared minimum or locked resolution exceeds its target.
Use the Lumen 6 CLI for a 5.x target. For a pre-v5 release, supply its manifest to use the
historical package map and report Swift and Compose separately.

```bash
git show v4.2.0:registry/release-manifest.json > /tmp/lumen-4.2-release.json
lumen rollout 4.2.0 ../site --manifest /tmp/lumen-4.2-release.json --dry-run
```

Historical manifest rollout preserves compatible ranges, named catalog references, and the consumer's
release-age policy. It refuses to downgrade a newer declared minimum or locked resolution. Apply
runs pnpm through Corepack, verifies a frozen install and the requested graph, and runs available
framework checks. Use `lumen doctor-native` to inspect consumer-native pins.

A pre-v5 target without a manifest uses the historical uniform-package rollout, which
updates pinned/caret ranges and refreshes existing release-age exceptions. Both modes require an
exact pnpm declaration and a supported Node runtime. `--allow-dirty` permits a dirty worktree.

Apply first runs `corepack pnpm --version` in the consumer to check that its package manager can
start, before changing manifests, workspace catalogs, or the lockfile. A failed preflight leaves those
files unchanged; inventory and dry-run do not launch the package manager. Standard Windows npm/Node,
local `.bin`, and bundled Corepack shims use their adjacent JavaScript entry through Node without a
shell. Unsupported or incomplete installations fail preflight. A later update, install, or
verification failure can leave partial changes: inspect the command report and restore the recorded
baseline and lockfile before retrying when recovery is needed.

## Consumer upgrade and theme audits

```bash
lumen audit-consumer ../my-app --json
lumen audit-consumer ../my-app --version 7.0.0 --json
lumen audit-theme ./semantic-theme-scopes.json --json
lumen add validated-form --target react
lumen add operational-records --target react
lumen add recoverable-form --target react
lumen add workspace-panels --target react
```

To upgrade to Lumen 7, use the v7 CLI and review the
[v6 to v7 guide](https://lumen.santi020k.com/docs/migrations/v6-to-v7). The audit reads the
bundled release manifest by default. For MCP migration guidance, specify `targetVersion: "7.0.0"`
on a compatible server or `"6.0.0"` for the previous major.

The CLI limits the printed `doctor` and `audit-consumer` reports to 100 findings and a
32,000-character budget. Blocking findings take priority. A partial JSON report includes
`omittedFindings`. If the report metadata itself exceeds the limit, the CLI returns a short
summary with `omittedMetadata: true`. Run against a smaller application directory for details.
The programmatic reports and the doctor's exit status still use the complete findings.

The consumer audit reports declared and resolved versions, patch configuration and `ui-*` CSS
review signals without rewriting files. Selectors are advisory customization review signals.
It defaults to the bundled release. Use `--version <version> --manifest <path>` for a historical
release map. The audit reads `pnpm-lock.yaml` or npm's `package-lock.json` (versions 2 and 3),
including nested installations. It suggests a targeted update if a transitive umbrella is stale
even when direct adapter versions already match. Applying a `rollout` still requires pnpm.
A Lumen 5 target needs the Lumen 6 CLI, which still bundles the Lumen 5 publication graph.

The audit follows local CSS imports to `styles/critical.css` and reports uncovered components.
Importing a component stylesheet separately counts toward coverage. The audit also examines
authored SCSS and Less, and skips recognizable Lumen stylesheet copies and generated bundles.

For v6 targets, the audit also includes doctor findings for removed imports, props and themes, plus
behavior reviews for imported React Select, DataTable and Popconfirm components and web charts/stats.
For v7 targets, it includes moved phone, icon, Elements and React Native imports, and the v6 behavior reviews when the
installed web adapter is older than Lumen 6.
Each behavior advisory includes a replacement example, a verification step and a migration-guide
link. Named aliases and selective component imports are recognized; an import is a review signal,
not proof of a broken flow. The audit never rewrites source or evaluates application callbacks.

`lumen doctor` detects retired Field, Clay and KinJar stylesheet imports and literal
`data-lumen-preset` values, and recognizes retired React Native theme imports and the old Studio
factory/provider presets. Studio product-theme imports and `data-lumen-preset="studio"` remain
supported. It suggests current theme or palette replacements while retaining the appearance review. Dynamic values,
namespace imports, custom wrappers and native SwiftUI/Compose members need manual review. See the
[v6 upgrade checks](https://github.com/santi020k/lumen/blob/main/docs/migrating-v5-to-v6.md#2-run-the-doctor) for detection limits and the
complete behavior contracts.

The theme file maps scope names to complete semantic-token objects, such as
`{ "light": { "canvas": "0 0% 100%", "ink": "0 0% 0%", ... } }`. Supply every semantic color
mapping with resolved opaque HSL channels. Missing or unresolved values and failing normal-text
contrast produce findings and a failing theme-audit exit status. Inspect computed mappings with
`inspectLumenTheme` from core for CSS variable resolution in actual light, dark and nested scopes.

See [consumer workflows](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#executable-consumer-workflows) for
the installable React form and operational-record recipes.

## Content flow

Stack and Grid own sibling spacing. Their gap accepts `related`, `group` (default) and `section`,
or canonical `none`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl` sizes. Card owns the inset and gap
between its visible parts; use `density="compact"`, `"comfortable"` (default) or `"spacious"`.
Elements uses the same names as attributes. Use a nested Stack for CardContent groups and Field
for label/control/feedback. In Astro and React, render Grid as a list with `as="ul"`
or `as="ol"` and `role="list"`: Lumen removes the bullets and indent, and the role keeps the list
announced in Safari. See [content flow](https://github.com/santi020k/lumen/blob/main/docs/content-flow.md) and the
[v4 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-to-lumen.md) for ownership and changed explicit gaps.

### Reading and complete compositions

Prose and Typography trim outer child margins and separate headings from preceding text.
Container gutters grow from 16px to 32px with viewport width; override `--ui-container-gutter`
when a product needs fixed gutters. Card allows interactive overflow; use AspectRatio to clip media.
Install `content-flow-header`, `content-flow-settings`, `content-flow-list` or `content-flow-actions`
with `lumen add <recipe> --target astro|react|elements`. MCP returns the same complete examples.
Connect application actions and replace sample IDs before reuse. See
[content flow](https://github.com/santi020k/lumen/blob/main/docs/content-flow.md) for composition and migration guidance.

React is an optional peer for the published React starter templates. Astro and Elements consumers
do not need it; React consumers should follow the React adapter's existing installation contract.

## Appearance presets

Choose Default or Glass with `data-lumen-preset` on a scoped web container.
Use the [appearance guide](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md) for semantic overrides,
ThemeBuilder controls and native fallbacks. For brand colors, generate a palette with
`createLumenPalette` from `@santi020k/lumen-core` and apply it with `data-lumen-palette` on top of
any preset; see [custom palettes](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#custom-palettes).
For the santi020k website’s editorial cards and ink-colored actions, import
`styles/themes/santi020k.css` and select `santi020k-light` or `santi020k-dark` on the document root.

## Rendered route audit

Add `--text-scale 200` to check root-relative enlarged text and clipped controls.
Use `lumen audit-rendered <local-url> --cwd <project> --json` for explicit loopback layout,
console, and asset-request inspection through the target project's existing Playwright tool.
Each route is also checked in light and dark themes for words broken mid-word, text below WCAG
contrast, and a summary of the colors, font sizes, radii and control heights it uses, including
values that match no Lumen token. Pick themes with `--theme` and leave checks out with `--skip`.
Supply exact asset expectations to classify known Lumen files. See the
[rendered audit guide](../../docs/rendered-audit.md) for setup, redirect policy, and exit codes.

## Product workflow recipes

Install the CLI separately from the Astro runtime adapter, then use
`lumen add code-example --target astro`, `lumen add share --target astro`, or
`lumen add editorial --target astro`. The [workflow guide](../../docs/product-workflow-recipes.md)
covers video, captions, long highlighted examples, and sharing. Recipe registry entries expose
dependencies and per-framework setup instructions, including the runtime module where needed.

## Editorial recipes

Run `pnpm exec lumen add editorial --target astro` to copy nine independent content components and
one example page into `src/lumen/`. The components include a cover spread, introduction, card,
replacement notice, contact panel, testimonial spotlight, linked timeline, site footer, and
video dialog. They use public Lumen primitives and scoped semantic-token CSS. They need no
Tailwind setup, website data, or private package. See the copied `EDITORIAL.md` and the
[editorial guide](https://github.com/santi020k/lumen/blob/main/docs/editorial-recipes.md) for props,
slots, unique heading IDs, media ownership, and runtime setup. React and Elements ports are not included.

For a vendor-neutral captcha slot, install `captcha-field` for Astro, React or Elements.
The [form recipes](../../docs/form-recipes.md#captcha-slot) show how to mount and dispose a widget
and pass the token to your application.

Install `article-reading`, `legal-page`, `site-search-dialog`, or `image-viewer` with
`--target astro`, `--target react` or `--target elements`. The
[editorial recipe guide](../../docs/interactive-editorial-recipes.md) covers policy layouts,
search providers, chapter IDs and media slots.

## Dashboard header recipes

Install `page-header` and `section-header` with `lumen add <recipe> --target astro|react|elements`.
These compositions provide page identity, optional breadcrumbs and metadata, translated action-group
labels, and responsive action wrapping using the existing primitives. The application owns its
routes and action handlers. See the [header recipe guide](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#page-and-section-headers).

The `auth-onboarding` recipe includes visual email-code sign-in, code verification, and passkey
recovery examples for Astro, React, and Elements. Controls stay disabled until the consumer connects
its authentication service. See the [login and Auth integration reference](https://lumen.santi020k.com/templates/auth-onboarding#login-examples-title).

## Visual interactions and product blocks

The [liquid interactions](https://lumen.santi020k.com/docs/motion-playground#liquid)
on `Button`, `Tabs`, `Progress` and `DotTransition` are opt-in. Each takes `liquid` and
respects reduced motion.

See [visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md) for keyed motion, semantic effects,
chart continuity, AI surfaces, optional SDK integrations, and the four installable product recipes.

## Presence motion

`animateLumenPresence` is available from the umbrella package or `@santi020k/lumen-core` for
optional browser-based enter/exit effects. See the [core motion contract](https://github.com/santi020k/lumen/blob/main/packages/core/README.md#presence-motion)
for presets, semantic timing, cancellation, reduced motion, and consumer-owned DOM/focus behavior.
Accordion and Collapsible animate to their natural content height in supporting browsers.
Older browsers and people who prefer reduced motion get an immediate native toggle.

Import `@santi020k/lumen/styles/motion.css` alongside the base stylesheet to extend the
`data-ui-motion="reduce"` scope to all motion within a subtree. Disclosures and the presence
helper respect system and local reduced motion without this optional import.

Import `@santi020k/lumen/styles/route-motion.css` as well to give page view transitions directional
presets. They act only while the document root carries `data-ui-route-motion`, which
`runLumenViewTransition(document, update, { routeMove })` or the Astro `bindLumenRouteMotion` hook
sets from `resolveLumenRouteMove`. See [visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md).

Import `@santi020k/lumen/styles/page-transitions.css` to turn on cross-document view transitions
for same-origin navigations. Elements with the same `transitionName` on both pages morph between
them with the motion move spring; reduced motion turns the transitions off.

Set `data-ui-motion="calm"`, `"standard"` or `"expressive"` on the root or a subtree to choose how
much components move. Aura and Signal default to expressive and Studio to calm.

## Studio media workspace

Compose MediaViewport, MediaThumbnail, MediaFilmstrip and ImageComparison modes with the
[Studio media workspace recipes](https://github.com/santi020k/lumen/blob/main/docs/studio-media-workspaces.md). Applications retain
media loading, selection, adjustment algorithms, processing, export and persistence.

## Resources

| Guide                                                                                      | What you will find                                       |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| [AI usage examples](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md)         | Setup and composition contracts for coding agents.       |
| [Consumer adoption](https://github.com/santi020k/lumen/blob/main/docs/project-adoption.md) | Adoption boundaries and staged migration guidance.       |
| [MCP server](https://github.com/santi020k/lumen/blob/main/packages/mcp/README.md)          | Catalog discovery, transport setup, and agent workflows. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)               | Setup, checks, and contribution workflow.                |
| [Release history](https://github.com/santi020k/lumen/releases)                             | Published releases and version notes.                    |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.

## Tailwind CSS v4 complement

Tailwind is optional. For utility-based customization, load these imports once in your global CSS:

```css
@import "@santi020k/lumen/layers.css";
@import "tailwindcss";
@import "@santi020k/lumen/styles.css";
@import "@santi020k/lumen/tailwind.css";
```

The optional `tailwind.css` bridge (Lumen 4.3+) maps semantic colors to utilities such as
`bg-surface`, `text-ink`, and `border-line`. Inline aliases follow root and nested Lumen themes.
Use component props for behavior and utilities for local presentation. The standalone stylesheet
does not require Tailwind. See the [Tailwind guide](https://lumen.santi020k.com/docs/web/tailwind)
for framework examples, source detection, and Preflight choices.

## Lumen Classic

Use `data-lumen-preset="classic"` for the previous warm-paper and teal appearance while
keeping the redesigned v6 default elsewhere. Import `styles/themes/classic.css` from this
package when using selective styles; full Lumen CSS already includes it. Light/dark follows
the surrounding scheme. Classic restores Montserrat, 6/10/12px radii, historical chart colors
and shadows; explicit preset boundaries keep the new default-only control treatments out.
The new v6 APIs and behavior remain available: Classic is an appearance, not a v5 runtime.

Status colors use the v6 accessible values, so status text meets AA contrast on Classic
surfaces.

## Notification and changelog starters

```bash
pnpm exec lumen add notification-bell --target astro
pnpm exec lumen add changelog --target astro
```

Both recipes also support `--target react` and `--target elements`. They install editable source,
typed data models, and a small scoped stylesheet. Keep global adapter styles and runtime registration
at the application entry. The [recipe guide](https://lumen.santi020k.com/docs/web/changelog-and-notifications)
also shows the primitive compositions.

Every starter accepts a unique, stable `id` and a `snapshot`: `{ state: 'loading' }`,
`{ state: 'error', message }`, or ready data. Notifications use
`{ state: 'ready', items: [{ id, title, href, sentAt, unread }] }`; changelogs use
`{ state: 'ready', releases: [{ version, date, notes: [{ id, kind, text }] }] }`, where `kind` is
`added`, `fixed`, or `breaking`. An empty ready array produces the empty state. Dates use ISO input
and UTC display; edit the installed formatters and labels for your locale.

React exports `NotificationBell` and `Changelog`. Supply `onRetry()` and, for notifications,
`onRead(id)`. `NotificationBellDemo` demonstrates local read-state updates; replace its callbacks
with your application service. Keep `pendingIds` set while saving, retain unread state on failure,
and show safe feedback through `readError`. Change `announcement` once after a meaningful update
for the polite live region. Opening the panel never marks notifications read.

Astro components emit bubbling, composed `lumen:notification-read-request` events with `{ id }`
detail, `lumen:notification-retry-request`, and `lumen:changelog-retry-request` from their recipe
root. The host handles each request and supplies updated props on its next render. With JavaScript
disabled, content remains visible but request buttons need application-owned form actions to submit.

Elements exports `renderNotificationBell(root, options)` and `renderChangelog(root, options)`.
Call them with fresh snapshots after application state changes; they emit the same request events
as Astro. The included HTML starters show local event handling. The notification renderer keeps its
popover shell mounted across updates and restores focused action context when a row changes.

No starter installs a backend, initiates requests, stores read state, or publishes release notes.
Treat provider data as untrusted at your application's input boundary; links reject executable
schemes and content is rendered as text. `allHref` optionally links the notification bell to your
full inbox. Release headings have stable self-links and releases display newest first without
mutating the input array.

## Shared utility colors

The optional Tailwind v4 bridge also maps shadcn utilities such as `bg-background`, `text-foreground`,
`bg-card`, `bg-primary`, `text-primary-foreground`, `text-muted-foreground`, `border-input`,
`ring-ring`, `bg-sidebar-accent` and `fill-chart-1` through `fill-chart-5` to Lumen tokens.
Import `@santi020k/lumen/tailwind.css` after Tailwind and Lumen. Keep product-specific overrides
after the bridge. The aliases resolve against the current palette, including nested themes.

The `auth-onboarding` recipe includes InputOTP and a resend helper. See the
[form recipes](../../docs/form-recipes.md#sign-in-codes-and-provider-slots) for OAuth and captcha slots.

## Question and sentence forms

`lumen add question-form` installs a form that asks one question at a time, and
`lumen add sentence-form` one that reads as sentences with the fields inline. Both support
`astro`, `react` and `elements`. See the [form recipes](../../docs/form-recipes.md#one-question-at-a-time).

## Support feedback

Install `lumen add support-feedback --target astro` or choose `react` or `elements`.
Supply your endpoint, validate the message on the server and return the draft on failure.
The [form recipe](../../docs/form-recipes.md#support-feedback) describes the request and error handling.
