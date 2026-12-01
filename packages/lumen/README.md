<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200" height="184">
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
- [Version migration previews](#version-migration-previews)
- [Coordinated consumer rollout](#coordinated-consumer-rollout)
- [Consumer upgrade and theme audits](#consumer-upgrade-and-theme-audits)
- [Content flow](#content-flow)
- [Appearance presets](#appearance-presets)
- [Preview a v4 migration](#preview-a-v4-migration)
- [Dashboard header recipes](#dashboard-header-recipes)
- [Visual interactions and product blocks](#visual-interactions-and-product-blocks)
- [Presence motion](#presence-motion)
- [Studio media workspace](#studio-media-workspace)
- [Resources](#resources)

</details>

Shared foundation and umbrella package for Lumen UI.

## Install

Install the framework package directly:

- `@santi020k/lumen-astro`
- `@santi020k/lumen-react`
- `@santi020k/lumen-elements`

Each adapter includes the shared foundation, exposes its own stylesheet entry, and makes the
`lumen` CLI available to the consuming project. Install this umbrella package directly when you
also want to import its framework-neutral registry or diagnostics APIs:

```bash
pnpm add @santi020k/lumen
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
your application. See the [Lu guide](https://lumen.santi020k.com/docs/lu) for Astro,
React, accessibility, and asset integration.

## Typography

Lumen defaults `--ui-font` to the canonical Santi020k Montserrat family stack:

```css
--ui-font: "Montserrat", "Avenir Next", "Segoe UI", sans-serif;
```

The package declares the family but does not bundle or load font files. Applications should load
Montserrat once through their preferred delivery path, or override `--ui-font` when using another
typeface.

## Web density and control states

Set `data-ui-density="compact"`, `"comfortable"`, or `"spacious"` on a container to coordinate
web control heights, form gaps, card padding, menus, and table cells. Density can be nested
independently of the palette and is included in both full and selective styles. Explicit
component size props keep priority; narrow and coarse-pointer layouts preserve control targets
and readable input text. Without the attribute, existing dimensions are unchanged.

Readonly controls use a muted surface and dashed border while remaining focusable and
selectable. Invalid and disabled controls retain distinct hover/focus treatment, and keyboard
focus in menus remains visible independently of selection. See the
[density and state guidance](../../docs/appearance-presets.md#coordinated-web-density) for examples.

## Commands

The umbrella package also exposes typed registry metadata and the `lumen` CLI:

```bash
lumen list
lumen show Button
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
lumen doctor --json
lumen doctor-native --json
lumen init --framework astro --tailwind
lumen create --framework react --theme paper --template saas-admin --cwd ./my-app --dry-run
lumen create --framework react-native --theme studio --cwd ./my-native-app --dry-run
lumen migrate v2 --dry-run
lumen migrate v3 --dry-run
lumen migrate v4 --dry-run
lumen migrate v5 --dry-run
```

Use [Lumen Create](https://lumen.santi020k.com/create) to connect framework, theme, template, preview,
and local setup. Remove `--dry-run` after reviewing its files. Creation never overwrites existing
files or installs dependencies. A downloaded configuration works with
`lumen create --config ./lumen-create.json --cwd ./my-app --dry-run`. SwiftUI outputs an editable
screen package; Compose outputs a screen and dependency snippet for an existing Android project.
See the [Create guide](../../docs/create.md) for supported combinations and validation.

Install `lumen add adaptive-overlay --target astro|react|elements` for an editable dialog that
becomes a bottom sheet on narrow screens while retaining the same content tree and focus.

Lumen 5 wrappers use verified selective component entries and their required CSS. Elements wrappers
register only the selected constructor. Unavailable selective entries carry a catalog-fallback
comment. See [selective installation](../../docs/selective-installation.md) for automatic Astro CSS,
manual markup setup, source doctor version evidence, and the full stylesheet convenience option.
For selective styles, add Paper, Field, Clay, Luminous, Voltage, Signal, KinJar, Studio, santi020k or glass using the [appearance imports](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#web).

Use `lumen add <component>` for a local Astro wrapper, `--target react` for a React wrapper, or
`--target elements` for a custom-elements starter. Recipe availability varies by family; the editorial family supports Astro. With `--fail-on-conflict`, existing target files are checked before any recipe
files are written. Use `--merge` to add missing files and review a diff for each edited file.
Edited files are preserved and the CLI exits 1 on conflicts. Add `--dry-run` to preview the whole install.

Complete product recipes are also bundled for `analytics-dashboard`, `saas-admin`,
`commerce-dashboard`, `project-workspace`, `auth-onboarding`, `docs-shell`, `marketing-shell`,
`dashboard-shell`, and `validated-form`.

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
Publishable shared UI libraries are not required to load global styles. Private wrapper packages
can declare `"lumen": { "styleOwnership": "consumer" }` when their applications own adapter CSS,
or `"application"` when the package itself owns setup.
Use `--json` for CI and rollout automation. `lumen init --framework <astro|react|elements>
[--tailwind]` prints the canonical non-destructive setup.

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

## Version migration previews

Run `lumen migrate v3` for the v2-to-v3 review: no web source rewrites are needed. It reports
native rebuild and exhaustive Swift icon-switch boundaries. Run `lumen migrate v4` for the
v3-to-v4 source preview. Literal Stack/Grid gaps preserve v3 spacing (`md` → `group`, `lg` → `xl`,
`xl` → `2xl`); dynamic values, spreads, product CSS, charts, dialogs and native contracts need review.
Aliases are resolved from actual Lumen imports; unrelated components and source examples stay intact.

Both commands preview by default and accept `--cwd`, `--json`, and `--apply`. Add `--dependencies`
to include the existing coordinated pnpm rollout: v3 targets `3.0.1`, v4 targets `4.0.0`. Dependency
apply retains rollout's exact package-manager and dirty-worktree guards; `--allow-dirty` is explicit.
Installs run before source rewrites; a failed dependency command stops source apply. Run the
consumer's completion gate after both phases. Source-only migration works without a package manifest
or package-manager requirement. Native Swift/Maven pins remain application-owned.

Run `lumen migrate v5` to review the v4-to-v5 contract without automatic source rewrites. With
`--dependencies`, the bundled release manifest supplies each npm package's own target version;
companion packages and tokens can retain their v4 versions. Catalogs, package-manager update
arguments, release-age exceptions, lockfile verification, and the consumer audit use that same map.
An explicit v5 target must match the bundled manifest; native Swift/Maven pins remain application-owned.
See the [v4-to-v5 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-v4-to-v5.md)
for the upgrade sequence, asynchronous Astro initialization, optional selective delivery and recovery.

V4 apply records output fingerprints in `.lumen/migrations-v4.json`. Commit that ledger with the
source changes: repeated applies skip migrated files, and later edits to them require manual review.
Migration writers verify final-component regular single-link file identity and expected content
before writing source files or the v4 ledger.
The pure `migrateLumenVersionSource` API assumes v3 input and does not maintain that filesystem ledger.
Markup migrations preserve literal slash-star text; script comments and regex literals remain
excluded from rewrites. The umbrella package includes TypeScript as a runtime dependency so
the migration scanner can distinguish regex literals from division using compiler grammar.
Files that exceed the parser nesting limit remain unchanged and receive a manual-review finding.
Dependency inventory recognizes root and nested manifests using platform-native paths.
Review the actual application at mobile and desktop widths after applying a migration.

### Lumen v2 migration

Run `lumen migrate v2 [--cwd <path>]` to preview the candidate v2 source migrations. Previewing is
the safe default; `--dry-run` makes that intent explicit, and `--json` emits a machine-readable
report. The migrator currently:

- moves `UIPrimitives` from the `@santi020k/lumen-astro` root barrel to the default export from
  `@santi020k/lumen-astro/runtime`, including mixed and aliased named imports;
- renames literal `sm`, `default`, and `lg` visual `size` aliases to `visualSize` on imported Astro
  `Input` and `NativeSelect` components, and to `visual-size` on `lumen-input` and
  `lumen-native-select` elements; and
- rewrites `Sonner` and `SonnerProps` imports to the precise `ToastViewport` contract while
  preserving local aliases, and renames `lumen-sonner` to `lumen-toast-viewport` without changing
  placement, stack limits, or children;
- moves React Native date-field imports to `@santi020k/lumen-react-native/datetime`, preserving
  aliases and type-only imports; and
- preserves numeric native `size` values while reporting dynamic, conflicting, and otherwise
  ambiguous values for manual review.

After reviewing the report and committing a recoverable baseline, write the deterministic changes:

```bash
lumen migrate v2 --apply
```

The transform is idempotent. Re-running it after a successful apply produces no further changes.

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

For v5, rollout always uses the CLI's bundled npm package targets. For a pre-v5 release, supply
its manifest to use the historical package map and report Swift and Compose separately:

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
lumen audit-theme ./semantic-theme-scopes.json --json
lumen add validated-form --target react
lumen add operational-records --target react
```

The audit defaults to the bundled release manifest. Pass `--version 4.0.0` for an explicit historical
review. MCP migration discovery follows the same default and accepts an explicit target.

The consumer audit reports declared and resolved versions, patch configuration and `ui-*` CSS
review signals without rewriting files. Selectors are advisory customization review signals.
It defaults to the bundled release. Use `--version <version> --manifest <path>` for a historical
release map. A stale transitive umbrella can require a pnpm resolution update even when direct
adapter versions already match. Version migration previews report source and customization review.
Use `rollout` to review adoption of a specific release.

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
for label/control/feedback. See [content flow](https://github.com/santi020k/lumen/blob/main/docs/content-flow.md) and the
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

Choose Default, Studio or Glass with `data-lumen-preset` on a scoped web container.
Use the [appearance guide](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md) for semantic overrides,
ThemeBuilder controls and native fallbacks. The Studio preset uses PostLens as its visual reference.
For the santi020k website’s editorial cards and ink-colored actions, import
`styles/themes/santi020k.css` and select `santi020k-light` or `santi020k-dark` on the document root.
Select `santi020k-mono-light` or `santi020k-mono-dark` for the monochrome palette.

## Preview a v4 migration

```bash
pnpm exec lumen migrate v4 --dry-run --json
pnpm exec lumen migrate v4 --apply
```

The default is a preview. Deterministic edits cover four known static MCP SDK v1 import paths in
`.ts`, `.js`, and `.mjs` files. The report inventories resolved installed versions and lists v4
UI/native review triggers. SDK dependency manifests, comments, examples, dynamic imports, JSX, Astro,
and native SDK imports remain review tasks. Review triggers are not proof of a defect. The v2 migration
command remains available separately for older consumers.

The integrated `lumen migrate v4` command also retains the release's web spacing migrations and
optional coordinated dependency workflow. SDK edits compose into that command's source transform,
so its apply ledger fingerprints the final source and repeat runs do not rewrite spacing twice.
SDK import edits remain limited to `.ts`, `.js`, and `.mjs`; this restriction does not disable the
separate documented JSX/Astro spacing migration. The JSON report includes installed package
versions and explicit SDK dependency-review findings.

## Rendered route audit

Add `--text-scale 200` to check root-relative enlarged text and clipped controls.
Use `lumen audit-rendered <local-url> --cwd <project> --json` for explicit loopback layout,
console, and asset-request inspection through the target project's existing Playwright tool.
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

For interactive pages, install `article-reading`, `site-search-dialog`, or `image-viewer`
with `--target astro`. The [interactive editorial recipe guide](../../docs/interactive-editorial-recipes.md)
covers search providers, chapter IDs, and media slots.

## Dashboard header recipes

Install `page-header` and `section-header` with `lumen add <recipe> --target astro|react|elements`.
These compositions provide page identity, optional breadcrumbs and metadata, translated action-group
labels, and responsive action wrapping using the existing primitives. The application owns its
routes and action handlers. See the [header recipe guide](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#page-and-section-headers).

The `auth-onboarding` recipe includes visual email-code sign-in, code verification, and passkey
recovery examples for Astro, React, and Elements. Controls stay disabled until the consumer connects
its authentication service. See the [login and Auth integration reference](https://lumen.santi020k.com/templates/auth-onboarding#login-examples-title).

## Visual interactions and product blocks

See [visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md) for keyed motion, semantic effects,
chart continuity, AI surfaces, optional SDK integrations, and the four installable product recipes.
## Presence motion

`animateLumenPresence` is available from the umbrella package or `@santi020k/lumen-core` for
optional browser-based enter/exit effects. See the [core motion contract](https://github.com/santi020k/lumen/blob/main/packages/core/README.md#presence-motion)
for presets, semantic timing, cancellation, reduced motion, and consumer-owned DOM/focus behavior.
The optional motion stylesheet progressively enhances native disclosures with natural-height transitions;
unsupported browsers keep native immediate toggles.

Import `@santi020k/lumen/styles/motion.css` alongside the base stylesheet to opt into native
disclosure height transitions and the CSS reduction scope. This small optional stylesheet works
with Astro, React, and Elements and keeps those effects out of the default stylesheet. The presence
helper's system and local reduced-motion checks work without this CSS import.

## Studio media workspace

Compose MediaViewport, MediaThumbnail, MediaFilmstrip and ImageComparison modes with the
[Studio media workspace recipes](https://github.com/santi020k/lumen/blob/main/docs/studio-media-workspaces.md). Applications retain
media loading, selection, adjustment algorithms, processing, export and persistence.

## Resources

| Guide | What you will find |
| --- | --- |
| [AI usage examples](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md) | Setup and composition contracts for coding agents. |
| [Consumer adoption](https://github.com/santi020k/lumen/blob/main/docs/project-adoption.md) | Adoption boundaries and staged migration guidance. |
| [MCP server](https://github.com/santi020k/lumen/blob/main/packages/mcp/README.md) | Catalog discovery, transport setup, and agent workflows. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md) | Setup, checks, and contribution workflow. |
| [Release history](https://github.com/santi020k/lumen/releases) | Published releases and version notes. |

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
