# WidgetKit Presentation

Use the `LumenWidgetUI` Swift Package product in the widget extension target. Follow the version
resolution policy in [SwiftUI setup](swiftui.md); preserve existing pins and verify the selected
tag before adoption or upgrades. This focused product supports iOS, macOS, and watchOS widgets,
not tvOS or visionOS. Do not link `LumenUI` merely to reuse application controls in a widget.

Use `lumen_get_setup` with `target: "widgetkit"`; retrieve native components with
`platform: "swiftui"` and select the widget contracts whose product is `LumenWidgetUI`.
Check `supportedPlatforms` and the returned Swift imports. The product supplies semantic colors,
spacing, radii, text, SF Symbol treatments, badges, compact stats, and determinate progress. It does not expose the
application's whole icon or control catalog. Preserve its rendering-mode adaptation rather than
forcing an application theme into full-color, accented, or vibrant widgets.

The consumer owns widget families, timelines, App Intents, deep links, backgrounds, privacy,
and data. Do not generate timeline refresh or background behavior as a Lumen API.
See the [WidgetKit package README](https://github.com/santi020k/lumen/blob/main/packages/swift-widget/README.md)
for the selected release's presentation contracts.

Compile the widget extension for its selected Apple destination. Inspect the affected widget
families in supported rendering modes, with enlarged text and accessibility labels. Check host-owned
actions and URLs only when changed by the task. Main-app compilation or screenshots do not verify
the widget extension, and `lumen_validate` does not validate Swift.
