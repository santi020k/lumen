# WidgetKit foundations

`LumenWidgetUI` is the small WidgetKit-safe presentation product in the repository-root Swift
package. It exists separately from `LumenUI` so a widget extension does not acquire the complete
application component catalog or its resources.

The contract threshold was met by an August 2026 audit of maintained Between Contractions widgets:

- the iOS status widget and quick-start widget both adapt semantic accent colors through
  `widgetRenderingMode`, use compact label/value hierarchy, and retain native container ownership;
- the macOS status and quick-start widgets use the same rendering-mode, compact-stat, badge, and
  Dynamic Type patterns.

The shared layer therefore owns only generated semantic colors, spacing, radii, text, SF Symbol,
badge, compact-stat, and determinate-progress treatments. The application continues to own timelines,
App Intents, deep links, container backgrounds, family-specific layout, privacy, and domain state.

Automated tests cover full-color, accented, vibrant, increased-contrast, and accessibility text
decisions. Physical widget-gallery and device testing remains recorded in
[`native-device-validation.md`](native-device-validation.md), never inferred from unit tests.

## Lumen 6 presentation

`LumenWidgetProgress` presents a finite, clamped snapshot with a locale-formatted percentage or
application-supplied value label. It retains one accessible label/value pair when the visible value
is hidden and fills from the leading edge in right-to-left layouts. `LumenWidgetCompactStat` adds
optional supporting detail, and badges wrap without shrinking accessibility text. See the
[package examples](../packages/swift-widget/README.md#progress) for usage.

The playground includes small and medium Home Screen compositions plus rectangular, circular,
and inline accessory examples. The documentation captures show the real medium WidgetKit host on
an iPhone simulator; ImageRenderer fixtures separately cover individual primitives, dark appearance,
accented/vibrant rendering, placeholders, large text, and right-to-left layout. The v6 review also
inspected the medium host with accessibility text and increased contrast. Accessory-family hosts,
physical devices, and screen-reader behavior remain separate verification work. The sample focus
session is static demonstration data; the library does not run a timer or schedule background work.
