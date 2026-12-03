<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200" height="184">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · ArkUI</h1>

<p align="center">HarmonyOS-native components · Semantic themes · Shared foundations</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/tree/main/packages/arkui"><img src="https://img.shields.io/badge/platform-ArkUI-0369a0?style=flat-square" alt="ArkUI package"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/blob/main/docs/harmonyos.md">Documentation</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/arkui">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `@santi020k/lumen-arkui`

**On this page:** [Status](#status) · [Install](#install) · [Usage](#usage) ·
[Components](#components) · [Maintainer checks](#maintainer-checks)

This HarmonyOS library is the pilot of Lumen's native ArkTS and ArkUI adapter. It carries the
foundations generated from Lumen's canonical design tokens and eighteen primitives that follow the same
semantic roles as the React Native, SwiftUI, and Jetpack Compose adapters.

## Action hierarchy and semantic tone

`LumenButton` accepts optional `tone: LumenButtonTone.Danger` or `LumenButtonTone.Success` alongside
its existing intent. Use `Primary` for a confirmed page-level destructive action or a positive
Connect action; use `Quiet` with danger tone for a row-level Remove action. `Secondary` retains its
muted surface and adds a semantic border and label. Quiet keeps a transparent container.

```typescript
LumenButton({
  label: 'Remove device',
  intent: LumenButtonIntent.Quiet,
  tone: LumenButtonTone.Danger,
  onPress: () => this.removeDevice()
})
```

Omitted tone preserves existing rendering. Explicit tone overrides the color of legacy Danger and
Success intents, which retain primary prominence. Loading, disabled state, and accessible labels
continue through the existing native Button. Tone does not implement confirmation behavior.
The TypeScript palette resolver covers this contract; `.ets` rendering still requires DevEco Studio.

## Status

**Pilot, not published.** The package isn't on ohpm, has no stability guarantee, and its API can
change in any release.

| Part                                              | State                                                                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tokens, theme values, and style resolvers (`.ts`) | Covered by unit tests in `tests/`                                                                                                                      |
| ArkUI components (`.ets`)                         | An earlier sixteen-component revision compiled with SDK 24; the current eighteen-component revision needs a fresh native build and device verification |

The December 3, 2026 [SDK 24 compatibility probe](../../docs/harmonyos.md#sdk-24-compatibility-probe)
compiled the HAR and all sixteen components with no ArkTS diagnostics in the consuming app.
This establishes compilation, not a device or accessibility pass. Everything a component decides,
such as colors, sizes, and error state, lives in the tested `.ts` resolvers.
The [native ArkUI playground](../../apps/playground-arkui/README.md) provides the repository
consumer and build commands for new verification. It is separate from the React Native Harmony host.
For a HarmonyOS application that needs the complete Lumen catalog today, use the
[React Native preview](../../docs/harmonyos.md).

## Install

The minimum is HarmonyOS NEXT 5.0 (API 12). Until the package is published, add the source module
to a DevEco Studio project from a checkout of this repository. In the consuming module's
`oh-package.json5`:

```json5
{
  dependencies: {
    "@santi020k/lumen-arkui": "file:../path/to/lumen/packages/arkui",
  },
}
```

Then run `ohpm install`.

## Usage

Render one `LumenTheme` inside the application's built-in root container. An `@Entry` component
requires a built-in container such as `Column` at the root of `build()`. The theme publishes its
palette to every Lumen component through `AppStorage`. Without it, components use the light palette.

```ts
import {
  LumenButton,
  LumenCard,
  LumenText,
  LumenTextField,
  LumenTextTone,
  LumenTextVariant,
  LumenTheme
} from '@santi020k/lumen-arkui'

@Entry
@Component
struct SignIn {
  @State email: string = ''
  @State error: string = ''

  build() {
    Column() {
      LumenTheme() {
        Column({ space: 16 }) {
          LumenText({ text: 'Sign in', variant: LumenTextVariant.Title })
          LumenCard({ fillsWidth: true }) {
            LumenTextField({
              value: this.email,
              label: 'Email',
              errorMessage: this.error,
              inputType: InputType.Email,
              onValueChange: (value: string) => {
                this.email = value
              }
            })
          }
          LumenButton({
            label: 'Continue',
            onPress: () => {
              this.error = this.email.length > 0 ? '' : 'Enter your email address'
            }
          })
          LumenText({ text: 'We never share your address.', tone: LumenTextTone.Muted })
        }
        .padding(24)
      }
    }
  }
}
```

`LumenTheme` follows the system color mode. Pass
`colorScheme: LumenColorSchemePreference.Dark` or `.Light` to force one, and `lightColors` or
`darkColors` to replace a palette; both are read once, when the theme appears. The palette is
application-wide, so a second `LumenTheme` replaces the first instead of scoping a subtree.
Success buttons preserve `onBrand` when it meets 4.5:1 contrast against an opaque `#RRGGBB`
`success` color; otherwise they select black or white for readable labels. Custom success colors
in other notations retain `onBrand`, so their contrast must be checked by the application.

ArkUI ignores universal attributes such as `.width()` on a component that takes a trailing closure.
`LumenTheme` fills its parent unless `fillsParent` is `false`. `LumenSurface` and `LumenCard` hug
their content unless `fillsWidth` is `true`.

Token groups are exported for custom components: `LumenColors`, `LumenSpacing`, `LumenRadius`,
`LumenTypography`, `LumenMotion`, `LumenElevation`, `LumenChartColors`, `LumenChartMetrics`, and
`LumenGraphics`. Lengths are `vp`, and font sizes are `fp`, so text follows the system font scale.

## Components

| Component         | Contract                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| `LumenTheme`      | Light and dark semantic foundations; follows the system color mode                                                  |
| `LumenText`       | Body, caption, label, and title roles with semantic tones                                                           |
| `LumenIcon`       | Complete shared interface and brand artwork, semantic tint, optional accessible label and native image escape hatch |
| `LumenIconButton` | Named native icon action with button intents, tones, loading and disabled states, and a minimum 44-vp target        |
| `LumenSurface`    | Canvas, surface, muted, and strong backgrounds with token padding and radius                                        |
| `LumenButton`     | Primary, secondary, quiet, success, and danger intents in three sizes; loading and disabled states                  |
| `LumenTextField`  | Labeled single-line entry with error and disabled states                                                            |
| `LumenTextarea`   | Labeled multiline entry with line-clamped minimum height, supporting copy, and error state                          |
| `LumenCard`       | Neutral or semantic bordered container; `onPress` renders a native button                                           |
| `LumenAlert`      | Non-live bordered feedback container in default, destructive, success, and warning variants                         |
| `LumenBadge`      | Noninteractive status text; neutral, accent, danger, success, and warning tones                                     |
| `LumenDivider`    | One-vp horizontal semantic separator; decorative for screen readers                                                 |
| `LumenSkeleton`   | Static text, rectangle, and circle placeholders; decorative unless labeled                                          |
| `LumenSpinner`    | Native indeterminate activity; brand tint by default, named unless decorative                                       |
| `LumenProgress`   | Native determinate progress bar with a named range and a configurable maximum                                       |
| `LumenCheckbox`   | Native Boolean selection with label, supporting description, and disabled state                                     |
| `LumenRadioGroup` | Named native single selection from labeled options with descriptions and disabled states                            |
| `LumenToggle`     | Native on/off switch with label, supporting description, and disabled state                                         |

Some property names differ from the other adapters because a custom component can't redeclare
ArkUI's universal attributes: `controlSize` instead of `size`, `inset` instead of `padding`,
`isDisabled` instead of `enabled`, and `onPress` instead of `onClick`.

Accessibility: `LumenTextField` exposes its label and `errorMessage` as the input's accessibility
description, so the entered value is still read. A loading `LumenButton` exposes `loadingLabel`
as its description and ignores activation. An interactive `LumenCard` is a native button.

Warning alerts retain their semantic fill and border while using readable text. Standalone warning
text falls back to `ink` when the warning token fails 4.5:1 contrast against an opaque hex canvas
or surface; custom color notations remain application-owned. Checkbox and radio boundaries and
inactive switch tracks use `inkMuted`, keeping enabled controls visible in both default schemes.
Replacement palettes still need application-level contrast verification.

### Icons and icon actions

```ts
LumenIcon({ name: LumenIconName.Search, label: 'Search', iconSize: 20 })
LumenIcon({ name: LumenIconName.BrandGithub, label: 'GitHub' })
LumenIconButton({
  name: LumenIconName.Plus,
  label: 'Add item',
  intent: LumenButtonIntent.Primary,
  onPress: () => this.addItem()
})
```

Import `LumenIcon`, `LumenIconButton`, and `LumenIconName` from the package root. Catalog artwork
is generated from the same canonical Lucide and namespaced brand packs as the other adapters.
Icons use native vector paths with semantic `tone` or an explicit `tint`; a `source` resource
provides an application-owned image with its own colors. `iconSize` defaults to 20 vp and invalid
dimensions fall back to that size. A blank icon `label` makes the artwork decorative.

Icon buttons require a meaningful nonblank action `label`; blank labels disable activation.
They use `controlSize` for 16/20/24-vp artwork and 44/44/52-vp targets. `intent`, `tone`,
`loading`, `loadingLabel`, `isDisabled`, and `onPress` follow the text button contract.
Loading preserves the action name, adds a progress description, and blocks repeat activation.
The new icon components require native compilation and rendered accessibility verification;
the historical sixteen-component probe does not cover them.

### Status and loading foundations

```ts
LumenBadge({ label: 'Saved', tone: LumenBadgeTone.Success })
LumenDivider()
LumenSkeleton({ blockWidth: 160, blockHeight: 16 })
LumenSkeleton({ shape: LumenSkeletonShape.Circle, blockHeight: 40 })
LumenSkeleton({ label: 'Account details', loadingLabel: 'Loading' })
LumenSpinner({ label: 'Loading account details', indicatorSize: 24 })
LumenProgress({ label: 'Uploading photos', value: 3, max: 8 })
```

Import these components and enums from the package root. Badge text follows native font scaling
and carries the status independently of its color. Skeleton dimensions use vp: invalid heights
fall back to 16, invalid or omitted widths fill the parent, and circles always have equal width
and height. `blockWidth` and `blockHeight` avoid ArkUI universal attribute name collisions.
Skeletons are static, so they need no motion preference or timer. Nonblank `label` values expose
one screen-reader node with the localized `loadingLabel` description; blank labels stay decorative.

`LumenSpinner` wraps native `LoadingProgress`: `indicatorSize` is a positive finite vp diameter
(default 24), `tint` accepts an ArkUI color string and defaults to the current brand color, and
`label` supplies the loading announcement (blank values fall back to `Loading`). Set `decorative`
only when a parent already announces loading. `LumenButton` uses a decorative spinner with its
existing foreground tint and 16-vp size, retaining the button's single loading description.

`LumenProgress` wraps the native linear `Progress` indicator. Pass a localized `label` to name
the range for screen readers. Blank labels default to `Progress`. The indicator accepts fractional
units and clamps `value` to the range from zero through `max`. Nonfinite values resolve to zero.
Nonpositive or nonfinite maxima default to 100. Its fill and track use the active theme’s
`brandSolid` and `surfaceStrong` colors.

These `.ets` additions passed SDK 24 compilation; device verification remains pending.

### Boolean selection

```ts
LumenCheckbox({
  checked: this.accepted,
  label: 'Accept the terms',
  description: 'Required to continue',
  onCheckedChange: (checked: boolean) => {
    this.accepted = checked
  }
})
LumenToggle({
  value: this.notifications,
  label: 'Notifications',
  onValueChange: (value: boolean) => {
    this.notifications = value
  }
})
```

Declare the example values as Boolean `@State` fields in the consuming component. Update them
in the callbacks to keep the native state synchronized. Both controls default to `false`, accept
`isDisabled`, and use `controlSize: LumenControlSize.Md` by default. `Sm` and `Md` reserve a
44-vp target; `Lg` reserves 52 vp. Only the native control is interactive; adjacent copy wraps
and provides the native control's accessible name and description without duplicate announcements.
Supply a meaningful `label` (default empty) and an optional `description` (default empty).
Native controls preserve their checked state and keyboard behavior; disabled or unchanged native
notifications do not call the consumer callback. When `groupName` is omitted, `LumenRadioGroup`
isolates each instance in its own generated native `Radio` group by default so sibling groups
(including groups with identical or blank labels) never deselect each other; pass an explicit
`groupName` when shared grouping is intentional. These controls passed SDK 24 compilation and still
need native interaction verification, including screen readers and touch-target behavior.

## Maintainer checks

`src/main/ets/tokens/Tokens.generated.ts` is generated. After changing
`tokens/lumen.tokens.json`, run:

```bash
pnpm run generate:platform-tokens
pnpm --filter @santi020k/lumen-arkui run typecheck
pnpm run lint:affected
pnpm --filter @santi020k/lumen-arkui run test
pnpm run check:native-contracts
```

The HAR compiles everything under `src/main`, so tests live in `tests/`. `.ohpmignore` lists the
tests and the workspace-only `package.json` and `tsconfig.json` for exclusion from a built HAR; a
`file:` dependency uses the directory as it is.
