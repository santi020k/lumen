<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · WidgetKit</h1>

<p align="center">Semantic presentation · Adaptive metrics · Clear progress</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/tree/main/packages/swift-widget"><img src="https://img.shields.io/badge/platform-WidgetKit-0369a0?style=flat-square" alt="WidgetKit package"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/Package.swift"><img src="https://img.shields.io/badge/SwiftPM-Package.swift-e34c26?style=flat-square" alt="Swift Package Manager manifest"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/apple">Documentation</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/swift-widget">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `LumenWidgetUI for WidgetKit`

**On this page:** [Install](#install) · [Usage](#usage) · [Progress](#progress) · [Rendering and accessibility](#rendering-and-accessibility) · [Preview tools](#preview-tools) · [Resources](#resources)

`LumenWidgetUI` is a focused Swift Package product for WidgetKit presentation. It contains text,
SF Symbol, badge, compact-stat, and determinate-progress treatments, and re-exports the generated
semantic colors, spacing, and radii it shares with `LumenUI`: `LumenColors`, `LumenSpacing`, and
`LumenRadius` are the same types in an app and its widget. It carries no resources and does not
link `LumenUI`, application controls, timelines, App Intents, deep links, or container-background
policy.

## Install

Use Swift Package Manager with Swift 6. If your app already uses Lumen, select its existing
package and add the **LumenWidgetUI** product to the widget extension target.

In Xcode, choose **File → Add Package Dependencies**. For Lumen 7, use
`https://github.com/santi020k/lumen-swift` once the release appears in the
[Swift mirror tags](https://github.com/santi020k/lumen-swift/tags) and select `LumenWidgetUI`
for the extension. For [v6.1.0](https://github.com/santi020k/lumen/releases/tag/v6.1.0),
use `https://github.com/santi020k/lumen` at **Exact Version** `6.1.0`.

Copy the Lumen 7 package URL for Xcode.

```text
https://github.com/santi020k/lumen-swift
```

For a Swift package, add the [v7 package dependency](../swift/README.md#lumen-7-in-packageswift)
once, then include this product in the widget target's dependencies.

```swift
.product(name: "LumenWidgetUI", package: "lumen-swift")
```

## Usage

Add the `LumenWidgetUI` product to an iOS, macOS, or watchOS widget extension:

```swift
import LumenWidgetUI
import SwiftUI
import WidgetKit

struct StatusWidgetView: View {
    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.sm) {
            LumenWidgetBadge(
                .verbatim("Ready"),
                iconSystemName: "checkmark.circle.fill",
                tone: .success
            )
            LumenWidgetCompactStat(
                label: .verbatim("Duration"),
                value: .verbatim("01:15"),
                iconSystemName: "timer"
            )
        }
        .containerBackground(for: .widget) { Color.clear }
    }
}
```

## Progress

Use `LumenWidgetProgress` for a snapshot of a session, goal, download, or other bounded value:

```swift
LumenWidgetProgress(
    .verbatim("Session"),
    value: 18,
    maximum: 25,
    valueLabel: .verbatim("18 of 25 minutes")
)
```

`value` clamps to `0...maximum`. A nonfinite value resolves to zero; a nonfinite or nonpositive
maximum resolves to one. Without `valueLabel`, the component displays a percentage formatted for
the environment's locale. `showsValue: false` hides that visible value while retaining the value for
assistive technology. The label and value form one accessibility element. The shape-based track fills
from the leading edge, including right-to-left layouts, and also renders in ImageRenderer. Progress is determinate:
Lumen does not start a timer, request updates, or imply that background work is running.

For richer compact metrics, pass `detail` after `tone`:

```swift
LumenWidgetCompactStat(
    label: .verbatim("Minutes left"),
    value: .verbatim("07:00"),
    tone: .primary,
    detail: .verbatim("One thing at a time")
)
```

Existing initializer calls retain their defaults. An unapplied reference to
`LumenWidgetCompactStat.init(label:value:iconSystemName:tone:)` must use the new selector with
`detail:` or a closure in Lumen 6.

## Rendering and accessibility

The components adapt semantic tones for full-color, accented, and vibrant rendering. Native text
styles preserve Dynamic Type. Badges wrap long labels instead of shrinking them, and their borders
strengthen under Increase Contrast. Compact-stat values wrap without shrinking at accessibility
sizes; progress labels and values stack vertically. Constrained widget families should show fewer
supporting details at large text sizes rather than capping the user's text size.

Apply SwiftUI's `.redacted(reason: .placeholder)` when the host is showing placeholder content.
Use `.privacySensitive()` only when the host's data requires it, and verify the result in the actual
WidgetKit host. Lumen does not decide which data is private. Applications still own widget families,
timelines, actions, URLs, backgrounds, privacy, and domain state.

visionOS is intentionally not part of the Lumen 6 widget contract. The rendering-mode environment
used by these components starts at visionOS 26, while the main `LumenUI` application product keeps
the broader visionOS 1 baseline.

The initial contract was extracted only after repeated presentation patterns were confirmed in the
maintained Between Contractions status, quick-start, and Mac widgets. Consumer adoption remains a
separate repository change and is not required merely to use Lumen elsewhere in the application.

## Preview tools

The Apple playground includes a focus-session sample in small, medium, rectangular, circular, and
inline widget families. It uses an illustrative snapshot, not an active focus timer. Accessory
families retain WidgetKit's native presentation and the host owns its container background.

For local SwiftUI primitive previews:

```bash
swift run --package-path apps/playground-apple LumenWidgetCaptures /tmp/lumen-widget-previews
```

The command keeps the existing four light-mode filenames and additionally renders dark mode,
progress, a detailed stat, placeholder redaction, right-to-left and accented/vibrant progress, and
accessibility text. These are ImageRenderer previews, not WidgetKit Home Screen captures or proof
of timeline, privacy, or assistive-technology behavior. Verify Increase Contrast through the system
accessibility setting in the installed widget; the preview command does not override that setting.

## Resources

| Guide                                                                                               | What you will find                                  |
| --------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| [Swift package installation](https://github.com/santi020k/lumen/blob/main/packages/swift/README.md) | Xcode and Swift Package Manager setup.              |
| [Native compatibility](https://github.com/santi020k/lumen/blob/main/docs/native-compatibility.md)   | Supported operating systems, peers, and toolchains. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)                        | Setup, checks, and contribution workflow.           |
| [Release history](https://github.com/santi020k/lumen/releases)                                      | Published releases and version notes.               |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.
