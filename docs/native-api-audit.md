# Native API audit

This audit records the reviewed native API inventory and the external evidence required for
publication. The [current release policy](native-release-runbook.md#current-release-policy) governs
native publication; the archived [v4 readiness record](archive/lumen-4-readiness.md) and
[Lumen 2 readiness](archive/lumen-2-readiness.md) preserve earlier graduation history.

The reviewed defaults, state semantics, ownership boundaries, and intentional platform differences
are recorded in the [Native contract review](archive/native-contract-review.md).

## Classification vocabulary

- **Supported:** documented public API covered by compatibility checks. Breaking corrections
  require release notes, a migration, and the versioning policy appropriate to the release stage.
- **Experimental:** public evaluation API that may change in a minor pre-2 or stable release and is
  labeled as Experimental in source and documentation.
- **Deprecated:** supported public API with a documented replacement and migration path. After
  native graduation it remains available until the next major release.
- **Internal:** implementation detail that is not exported from the package entrypoint or public
  module interface.

Generated tokens and icon catalogs are public API. Generated symbols are classified and checked in
the same way as handwritten exports; their generator remains the editing source of truth.

## Adapter progress

| Adapter      | Public inventory                                                                                                                  | Classification                                                                                     | Compatibility enforcement                                                                                                                                                                                                                           | Remaining work                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| React Native | Public exports across the root, datetime, foundations, graphics, icons, phone, fonts, themes, summary charts and icon entrypoints | 3501 Supported; 0 Experimental phone exports; 0 Deprecated                                         | `pnpm run check:native-api-baseline` compares the TypeScript entrypoints and every classified icon-family member with `registry/native-api-baseline.json`                                                                                           | Retain the approved baseline across two ordinary stability iterations                                                      |
| SwiftUI      | `LumenUI` symbol graphs: 2,192 macOS, 2,187 iOS, 1,529 tvOS, 2,187 visionOS, 1,654 watchOS                                        | Every classified symbol is Supported on each platform; 0 Experimental, Deprecated, or Unclassified | `pnpm run check:swift-api-baseline` rebuilds every declared platform and compares it with `registry/swift-api-baseline.json`; `pnpm run check:swift-source-compatibility` checks reviewed source changes against the v6 contract baseline, `v5.4.0` | Keep the current major contract and migration guidance aligned with intentional signature changes                          |
| WidgetKit    | Reviewed `LumenWidgetUI` symbol graphs: 35 each on macOS, iOS, and watchOS                                                        | 35 Supported; 0 Experimental, Deprecated, or Unclassified on every supported widget platform       | `pnpm run check:swift-api-baseline` rebuilds both Swift products and compares `registry/swift-widget-api-baseline.json`                                                                                                                             | Keep the focused product independent from the complete `LumenUI` application catalog                                       |
| Compose      | 526 classified public declarations in the foundation, icons, phone, QR and fonts dumps                                            | 526 Supported; 0 Experimental or Deprecated                                                        | `./gradlew apiCheck` compares each release artifact with its reviewed binary API dump; `pnpm run check:compose-api-classification` enforces declaration maturity                                                                                    | Retain the approved baseline across two ordinary stability iterations                                                      |
| Wear OS      | 10 classified declarations in `packages/compose/wear/api/wear.api`                                                                | 10 Supported; 0 Experimental; 6 implementation helpers made Internal                               | Root `./gradlew apiCheck` compares the separate artifact dump; `pnpm run check:wear-api-classification` enforces classifications                                                                                                                    | Confirm active-product and physical-watch behavior, then retain the approved dump across two ordinary stability iterations |

SwiftUI, WidgetKit, Compose, and Wear OS inventories were regenerated from the combined v6
sources. Platform-specific symbol counts reflect their intentional availability differences.

The optional Skeleton pattern accepts solid and dotted fills. Existing calls keep their solid
fill and motion. SwiftUI and Compose retain the original entry points for existing clients.

## React Native baseline rules

`registry/native-api-baseline.json` is reviewed API metadata, not generated output. Every named
export from the root or an approved subpath must appear in exactly one classification, arrays remain
sorted, and wildcard exports are rejected because they can bypass classification. An optional entrypoint may re-export an existing symbol while retaining the same reviewed
classification. An intentional API change updates implementation, types,
documentation, tests, the baseline, and migration notes together.

The approved `./icons/*` package path is a bounded family, not a TypeScript wildcard export.
Its aggregate source names every graphic, and the checker compares each member's single named
export, its aggregate module path and the package export targets with the reviewed classification.
Additional files, extra exports, missing members and changed mappings fail the gate.

The baseline check is part of `pnpm run validate`. A changed entrypoint therefore fails before a
new symbol can be published without an explicit classification.

## Compose and Wear OS baseline rules

The reviewed `.api` files are the declaration-level inventory for the two Kotlin artifacts. The
phone and tablet declarations are Supported, including `LumenPhoneInput` and its related country,
number, and resolution contracts. ContracTrack exercises the Wear theme, tone, action, progress,
and status APIs, while the clean artifact consumer verifies the artifact in isolation. Metric and
list-row compositions retain their Supported classification. Sizing, progress-normalization, and color
helpers remain Internal and absent from the public ABI.

Both dumps are generated from each release classes JAR with JetBrains' binary compatibility
validator. Android resource classes and compiler-generated Compose singleton holders are excluded.
`registry/compose-api-classification.json` classifies every public phone/tablet declaration, while
`registry/wear-api-classification.json` classifies every public Wear declaration and the reviewed
implementation helpers that must remain internal. The classification checks reject an unclassified
declaration or an internal Wear helper that leaks into the ABI. If a future Experimental API is
introduced, the same checks require an explicit classification and visible source opt-in.

Run `./gradlew apiCheck` from `packages/compose` to check both artifacts. Use `./gradlew apiDump`
only after reviewing an intentional public API change and updating implementation, documentation,
tests, and migration notes together. Keeping the Wear dump separate prevents wearable-only API from
being mistaken for phone and tablet surface.

### Migrating selection controls to 7.2

Existing calls retain their initializers. To adopt the new tab options in Compose, pass
`style = LumenTabsStyle(...)` in place of the separate `appearance` argument. Pass icons by
option value. Update exhaustive branches over checkbox and radio appearances to include the new
cases. Numeric ratings highlight one value, and stepped sliders report the snapped value.
On Apple platforms, use the selection layout and mark modifiers to opt in. Existing calls
with custom step labels can use `LumenSlider.displayedValue(_:in:step:)` to format the thumb value.

## SwiftUI baseline rules

`registry/swift-api-baseline.json` records normalized declaration fingerprints and an explicit
classification for every public symbol emitted by macOS, iOS, tvOS, visionOS, and watchOS. The checker builds
fresh modules for all five destinations, extracts their public symbol graphs with Xcode, and rejects
removed, added, changed, duplicated, or unclassified declarations. The update command preserves
existing classifications and places new identifiers in Unclassified for deliberate review.

Swift Package Manager's API diagnostic compares the current `LumenUI` product with the immutable
baseline named by the current major contract. The v6 contract uses `v5.4.0` and records its reviewed
source changes. `pnpm run check:swift-source-compatibility` rejects additional or missing diagnostics.
Earlier major contracts retain their historical baselines. Together, these checks cover repository
history and target-conditional APIs that a host-only package build cannot see.

The v6 changes are deliberately classified Supported in the generated symbol inventories; the
release contract remains draft until its exact final revision is approved. Existing calls generally
retain default behavior, but function references and binary clients must adopt the new signatures.
The changed Swift and Compose baselines restart native stability qualification; no historical
consumer or physical-device evidence is relabeled as v6 evidence.

The comparison-chart addition introduces `LumenComparisonDatum`, `LumenLollipopChart`, and
`LumenDumbbellChart` on all three native adapters, plus React Native's shared props type. The
reviewed inventories contain only additive declarations; existing chart signatures are unchanged.
The stability ledger records these new baseline hashes and retains its empty iteration list.
Simulator, emulator, and local test results do not count as a published stability iteration.

## Freeze exit conditions

The native contract-freeze gate remains In progress until:

- every inventory entry has one classification;
- the accepted [Native contract review](archive/native-contract-review.md) remains aligned with every
  supported declaration and documented platform boundary;
- all intentional pre-2 breakages have migration notes;
- Experimental APIs are visibly labeled in source and documentation; and
- the approved baselines remain free of unapproved breakage through two consecutive ordinary
  stability iterations.

The stability-soak ledger and its checkers were retired with the
[current release policy](native-release-runbook.md#current-release-policy); the last recorded soak
ledger is available at the
[`v5.4.0` tag](https://github.com/santi020k/lumen/blob/v5.4.0/registry/native-stability-soak.json).

Studio adds Supported controlled media viewport, thumbnail and filmstrip contracts with focused
behavior tests. Native device captures and consuming application qualification remain separate
from API classification. See [Studio media workspaces](studio-media-workspaces.md).

## Native v6 visual additions

Optional trend labels, labeled sheet close actions, framed settings groups, current-time markers,
and Kanban metadata preserve existing calls and host state ownership. React Native menus additionally
support decorative separators. React Native and Compose dialogs support a labeled close button;
SwiftUI system confirmation alerts retain their native cancel action, while `lumenSheet` supports a
custom labeled close button. Labels are supplied by the host for localization. Visible Kanban move
controls remain available. Classic named themes opt into flat cards and full-strength surface borders.
