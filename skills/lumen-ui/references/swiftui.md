# SwiftUI Setup

For Lumen 7, add `https://github.com/santi020k/lumen-swift` with Swift Package Manager and link the `LumenUI`
product to the application target. Link `LumenIcons` for the shared icon catalog, `LumenPhone` for
PhoneInput, and `LumenFonts` for the theme fonts only when the app uses them; `LumenUI` carries no
resources. Preserve an existing version or revision pin for ordinary UI
work. For initial adoption, verify that the selected release tag exists and supports the required
Apple platforms before pinning it; keep `Package.resolved` aligned. Use a branch or candidate
revision only for explicitly requested development evaluation, and identify that revision in the
handoff. A workspace version does not prove a release tag has been published.

Then import and theme near the root:

```swift
import LumenUI
import SwiftUI

struct AppRoot: View {
    let continueFlow: () -> Void

    var body: some View {
        LumenSurface {
            LumenText("Welcome", variant: .title)
            LumenButton("Continue", action: continueFlow)
        }
        .lumenTheme(.system)
    }
}
```

The system setting follows the host appearance. Pass `enforceColorScheme: true` only when the
theme should set the scene's appearance. Preserve SwiftUI navigation, bindings, environment
values, Dynamic Type, VoiceOver, and SF Symbols.
Do not reproduce DOM props or CSS concepts. Use `LumenIcon(systemName:)` for an SF Symbol, and
`import LumenIcons` before `LumenIcon(name: .search)` or an `icon:` catalog argument; check each
component's icon parameters before passing app graphics. Themes use the system font until the app
calls `LumenFonts.register()` at launch. In v7, `LumenTheme(.mono, scheme: .system)` then uses
JetBrains Mono for compact, square controls. Confirm whether a component is shared across Apple
platforms or limited to macOS before using it.

## Target availability

The application product declares iOS 16, macOS 13, tvOS 16, visionOS 1, and watchOS 9 baselines.
Confirm the installed package's declarations and each component's `supportedPlatforms` or Swift
availability guards; shared foundations do not imply that every input or navigation control exists
on every target. For example, PhoneInput belongs to iOS, macOS, and visionOS, not watchOS or tvOS.

Use `lumen_get_setup` with `target: "swiftui"` and native component lookup with
`platform: "swiftui"`. For a widget extension, read [WidgetKit](widgetkit.md) instead of linking
the application controls. WidgetKit is not a visionOS contract.

Verify on the selected Apple target: touch and Dynamic Type on iOS, keyboard and window behavior
on macOS, focus and remote navigation on tvOS, gaze/pointer interactions on visionOS, and compact
layout and supported Digital Crown behavior on watchOS. Keep scenes, navigation, gestures, and
domain state in the host app. A macOS `swift test` result alone does not verify the other targets.
