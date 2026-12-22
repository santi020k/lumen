# Framework Contracts

Read only the setup reference for the application target:

- [Astro](astro.md)
- [React](react.md)
- [Web Components](elements.md)
- [Dioxus](dioxus.md)
- [GPUI (`lumen-gpui-theme`)](gpui.md)
- [Tauri v2](rust-desktop.md)
- [React Native and Expo, including the HarmonyOS preview](react-native.md)
- [SwiftUI on iOS, macOS, tvOS, visionOS, and watchOS](swiftui.md)
- [WidgetKit presentation](widgetkit.md)
- [Jetpack Compose on Android](compose.md)
- [Wear OS](wearos.md)
- [HarmonyOS ArkUI pilot](arkui.md)

For `lumen_get_setup`, use `astro`, `react`, `elements`, `dioxus`, `gpui`, `react-native`, `swiftui`,
`widgetkit`, `compose`, `wearos`, or `harmonyos` for the matching entry. Tauri has no target of its
own: use `astro`, `react`, `elements`, or `dioxus` according to its frontend. Native component
lookup groups WidgetKit under `swiftui` and Wear OS under `compose`; inspect `supportedPlatforms` and the
returned product/artifact. `harmonyos` selects the ArkUI pilot, not the React Native preview.
A missing or empty `supportedPlatforms` list does not establish availability on every OS; inspect
the installed product's source or documentation for the requested target.

## Shared Rules

- Inspect resolved installed versions first, including Cargo.lock, Package.resolved, or Gradle
  dependency resolution for native targets. A workspace or catalog version does not prove publication.
- On Astro, React, and Elements, v5 and later support component CSS and selected public JavaScript
  entries; v4 consumers retain their existing stylesheet and runtime contract.
- Use verified public granular exports where available. Check moved v7 exports before using a
  package root. The CLI marks catalog fallbacks when no granular export exists.
- In v7 browser code, use `@santi020k/lumen-core/phone-loader` for country helpers and
  `loadLumenPhoneEngine`, and `loadLumenPhoneFlagSource` from `@santi020k/lumen-core/phone-flags`
  for flags. Server and native code can use `/phone` and the eager `/phone-flag-sources` map.
- Install `@santi020k/lumen` separately only when the web registry or CLI is needed; Rust and native
  consumers do not need the npm CLI for ordinary compilation or platform validation.
- For web consumers, keep Tailwind optional. When present, import Lumen alongside Tailwind in the shared CSS entry.
- On web components, use HTML attributes such as `required`, `type`, `min`, `max`, `pattern`, `aria-*`, and `data-*`
  where the component contract permits them.
- Keep state in the host framework or app. Lumen supplies primitives and behavior contracts, not
  product-specific data architecture.
