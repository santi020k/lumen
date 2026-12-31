# Native component reference

<!-- cspell:words Capacidad -->

Lumen's React Native, SwiftUI, and Jetpack Compose adapters share semantic contracts while using
each platform's rendering, image, focus, and accessibility systems. This reference covers setup,
the supported component surface, platform mappings, and the checks required for a component to be
considered supported.

> **Lumen 7** — The [release manifest](../registry/release-manifest.json) lists the version of each
> package. The [v6 to v7 guide](migrating-v6-to-v7.md) covers changes to
> icons, phone fields, fonts and native resource dependencies.

## Install and consume

### React Native

Install the package and mount one provider near the application root:

```bash
pnpm add @santi020k/lumen-react-native react-native-svg
```

```tsx
import { LumenProvider } from '@santi020k/lumen-react-native'

export function App() {
  return <LumenProvider scheme="system">{/* application */}</LumenProvider>
}
```

Add the optional picker peer only when importing date or time fields from the `/datetime` entry.

```bash
pnpm add @react-native-community/datetimepicker@^9.1.0
```

```tsx
import { LumenDateField, LumenDateRangeField, LumenTimeField } from '@santi020k/lumen-react-native/datetime'
```

Import `LumenSearchIconGraphic` from `@santi020k/lumen-react-native/icons/search` and use
`<LumenIcon icon={LumenSearchIconGraphic} />`. For names chosen at runtime, use the
[`/icons` catalog](migrating-v6-to-v7.md#react-native-icons). Phone fields live in
`@santi020k/lumen-react-native/phone`. The provider uses system fonts until the app registers
the font files and opts in with `fonts="bundled"`.

### SwiftUI

These examples target Lumen 7. For v6, keep the original `santi020k/lumen` repository. See the [SwiftUI migration](migrating-v6-to-v7.md#5-update-swiftui-apps)
for the new repository, product names and font registration.

In Xcode, choose **File → Add Package Dependencies**, paste
`https://github.com/santi020k/lumen-swift`, and choose **Exact Version** `7.2.0` for a reproducible
production build. Use **Up to Next Major Version** from `7.2.0` only when the application accepts
compatible updates. Add the `LumenUI` product to the application target. The package is a mirror
that each release updates with only the Swift sources, so no CocoaPod or npm package is involved.

Projects with their own Swift package manifest can declare the dependency directly:

```swift
dependencies: [
    .package(
        url: "https://github.com/santi020k/lumen-swift",
        exact: "7.2.0"
    )
]
```

Use `from: "7.2.0"` instead of `exact: "7.2.0"` for a compatible-version policy. Commit
`Package.resolved` for application and CI builds and verify that its version and revision match the
intended release tag. XcodeGen and other deterministic project generators should keep the package
requirement in their checked-in configuration and regenerate project files from that source.

Then import the linked product and apply a theme near the application root:

```swift
import LumenUI

@main
struct ExampleApp: App {
    var body: some Scene {
        WindowGroup {
            AppRoot().lumenTheme(.light)
        }
    }
}
```

The package supports iOS 16, macOS 13, tvOS 16, visionOS 1, and watchOS 9 or newer. The complete
phone, tablet, Mac, and spatial control tier is available on visionOS where the same native SwiftUI
types exist; control metrics remain regular outside pointer-first macOS. A shared feature view can
therefore compile across those application targets without platform conditionals.

Use `LumenTextContent.localized(_:)` for `LocalizedStringKey` or `LocalizedStringResource` copy and
`LumenTextContent.verbatim(_:)` for application-resolved runtime strings. The focused contract is
available on common text, badge, spinner, text-button, text-field, textarea, and field-group
boundaries so labels, descriptions, validation messages, accessibility text, and actions retain
their intended localization semantics. Translation storage and live locale selection stay in the
application; the Apple playground Settings screen includes an English/Spanish state-driven example.

Platform-native availability still applies outside iOS, macOS, and visionOS. `LumenTextarea` and
`LumenShareButton` are unavailable on tvOS because SwiftUI does not provide their underlying text
editor and share surfaces there. `LumenMenu` requires tvOS 17 or newer. Wearable components are
watchOS-only, and non-wearable controls that are unavailable on watchOS are excluded from that
target. `LumenWidgetUI` does not claim visionOS support in Lumen 6 because its rendering-mode
contract requires visionOS 26; application widgets remain supported on iOS, iPadOS, macOS, and
watchOS.

```swift
struct SharedProfileActions: View {
    var body: some View {
        HStack {
            LumenButton("Save", action: save)
            LumenIconButton(name: .settings, label: "Settings", action: openSettings)
        }
    }
}
```

Override the automatic choice only when the product requires it:

```swift
SharedProfileActions().lumenControlDensity(.regular)
```

Applications can initialize `LumenColorPalette` and `LumenTheme` from product-owned light and dark
palettes. Use `LumenColors.light.overriding(...)` or `LumenColors.dark.overriding(...)` to replace
only the semantic colors a product owns. `.lumenTheme(productTheme)` leaves the stored appearance
to the application; pass `enforceColorScheme: true` to set it from the theme. Pass
`applyTint: false` when the native tint remains application-owned. Apply the modifier to every independent
window, settings, menu-bar, widget, and preview scene that renders Lumen content.

### Jetpack Compose

Add `mavenCentral()` to the application's repositories and check the target version before
installing. The base module covers common controls. Add the
[optional artifacts](migrating-v6-to-v7.md#jetpack-compose) for shared icons, phone fields,
QR codes and bundled fonts as needed.

```kotlin
// app/build.gradle.kts
repositories {
    mavenCentral()
}

dependencies {
    implementation("com.santi020k:lumen-compose:7.2.0")
}
```

Wrap application content in `LumenTheme`; it maps the shared palette to Material 3 while retaining
the complete Lumen token object through `LocalLumenTheme`.

Applications with an existing Material theme can pass `materialColorScheme`, `typography`, and
`shapes` to the same `LumenTheme` call. `LumenMaterialColorOverrides` preserves explicit brand,
accent, success, and warning semantics, and `ColorScheme.toLumenColorPalette(...)` exposes the
mapped Lumen values when the application needs them independently.

### Cross-platform icon catalog

The native adapters include all 2,199 Lucide interface icon names, 11 former names of icons Lucide
renamed, such as `unlink` for `link-broken`, and all 572 namespaced Font Awesome Free brand entries
used by Lumen on the web. Use a semantic Lumen name when the artwork should remain consistent across
the product. React Native imports each icon as a graphic from `/icons/<name>`, so Metro bundles only
the icons the app draws; `/icons` draws names chosen at runtime:

```tsx
import { LumenIcon, LumenIconButton } from '@santi020k/lumen-react-native'
import { LumenBrandGithubIconGraphic } from '@santi020k/lumen-react-native/icons/brand-github'
import { LumenSearchIconGraphic } from '@santi020k/lumen-react-native/icons/search'
import { LumenSettingsIconGraphic } from '@santi020k/lumen-react-native/icons/settings'

<LumenIcon icon={LumenSearchIconGraphic} label="Search" />
<LumenIconButton icon={LumenSettingsIconGraphic} label="Settings" onPress={openSettings} />
<LumenIcon icon={LumenBrandGithubIconGraphic} label="GitHub" />
```

```swift
import LumenIcons // The catalog is a separate product in Lumen 7.

LumenIcon(name: .search, label: "Search")
LumenIconButton(name: .settings, label: "Settings", action: openSettings)
LumenIcon(name: .brandGithub, label: "GitHub")
```

```kotlin
LumenIcon(name = LumenIcons.Search, contentDescription = "Search")
LumenIcon(name = LumenIcons.BrandGithub, contentDescription = "GitHub")
LumenIconButton(
    name = LumenIcons.Settings,
    contentDescription = "Settings",
    onClick = ::openSettings
)
```

Compose icons come from the `com.santi020k:lumen-compose-icons` artifact. Each `LumenIcons`
property is a direct drawable reference, so R8 keeps only the icons an app uses.

React Native exports `lumenIconNames` from `@santi020k/lumen-react-native/icons`; Swift exposes
`LumenIconName.allCases`; Compose exposes `LumenIconCatalog.names` behind an explicit
`@OptIn(LumenIconCatalogApi::class)`, because a name lookup keeps every icon. Brand names use
`brand:github` in React Native (`icons/brand-github` for its graphic), `.brandGithub` in Swift, and
`LumenIcons.BrandGithub` in Compose. Continue using the existing custom graphic,
`systemName`, or `ImageVector` forms for product artwork outside the catalog and for operating-system
concepts whose native symbol is part of the platform convention. Standalone decorative icons omit
their label or content description; icon-only controls always require one.

The generated packages include Lucide, Feather, and Font Awesome license notices. Font Awesome
brand artwork is CC BY 4.0 and may represent protected trademarks; the catalog provides artwork and
attribution, not permission to use a brand owner's mark.

### Wear OS

Follow the [Watch and wearables guide](https://lumen.santi020k.com/docs/wearables) for complete
watchOS and Wear OS screens, target setup, themes, and local playground instructions.

Wear OS uses a separate artifact so phone and tablet applications do not acquire wearable-only
contracts. Its application module requires Android API 30 or newer:

```kotlin
dependencies {
    implementation("com.santi020k:lumen-compose-wear:7.2.0")
}
```

`LumenWearTheme` defaults to `darkTheme = true` and delegates to the shared `LumenThemeScope`.
It provides Lumen semantic values and `androidx.compose.material3.MaterialTheme` colors, typography,
and shapes. Pass `theme = LumenNamedThemes.Classic` for a named appearance or `darkTheme = false`
for light. Explicit `values` take precedence over the named palette. Separate
`androidx.wear.compose.material` and `androidx.wear.compose.material3` providers remain owned by the
application, as do Wear navigation, rotary input, ambient presentation, tiles, complications,
haptics, synchronization, health behavior, and background work.

Watch and Wear actions expose `loading` to prevent repeat activation. Supply localized busy text
through SwiftUI's `loadingAccessibilityValue: LumenTextContent` or Compose's `loadingLabel: String`.
SwiftUI also accepts `LumenTextContent` for the action name, and uses a static loading symbol when
Reduce Motion or reduced luminance is active. Wear actions supply readable content colors to Lumen
text and icons and Compose Material text; explicit tints and text tones remain authoritative.

`LumenWearTheme`, `LumenWearTone`, `LumenWearActionButton`, `LumenWearProgressRing`,
`LumenWearStatus`, `LumenWearMetric`, and `LumenWearListRow` retain their Supported API classification.
The in-app input tier adds `LumenWearActionRow`, `LumenWearToggle`, and `LumenWearValueStepper`.

### ArkUI (pilot)

Install the HarmonyOS pilot with `ohpm install @santi020k/lumen-arkui@6.0.0`. For the Lumen 7
preview, [pin the source module](../packages/arkui/README.md#install). It has source implementations for all 128
phone/tablet components, including the complete shared icon catalog and bundled Inter,
Manrope, Bricolage Grotesque, Montserrat, and Geist fonts. This includes
`LumenAccordion`, `LumenPopover`, `LumenToggleButton`, `LumenToggleGroup`, `LumenCheckboxGroup`,
`LumenCheckboxCard`, `LumenRadioCardGroup`, `LumenTagGroup`, `LumenDescriptions`, `LumenStatusDot`,
and `LumenTimer`. Wearable components remain outside its scope.

The [native ArkUI playground](../apps/playground-arkui/README.md) builds the HAR and every consumer
example with SDK 24 and API 12 compatibility. Native compilation does not establish phone rendering
or accessibility. Huawei's emulator installer is region-blocked on this machine. See the
[ArkUI contracts](../packages/arkui/docs/contracts.md) for platform-specific APIs and interaction
limits.
The tables below describe the React Native, SwiftUI, and Compose adapters;
[HarmonyOS NEXT (preview)](harmonyos.md) tracks the pilot and its graduation requirements.

## Supported surface

| Contract               | React Native            | SwiftUI                  | Compose                 | Shared behavior                                                                            |
| ---------------------- | ----------------------- | ------------------------ | ----------------------- | ------------------------------------------------------------------------------------------ |
| Theme                  | `LumenProvider`         | `.lumenTheme`            | `LumenTheme`            | Light, dark, and semantic tokens                                                           |
| Text                   | `LumenText`             | `LumenText`              | `LumenText`             | Body, caption, label, and title roles                                                      |
| Icon                   | `LumenIcon`             | `LumenIcon`              | `LumenIcon`             | Shared names, native escape hatches, 16/20/24 sizes; decorative by default                 |
| Icon button            | `LumenIconButton`       | `LumenIconButton`        | `LumenIconButton`       | Required label, shared intents, and loading that disables activation on all three adapters |
| Surface                | `LumenSurface`          | `LumenSurface`           | `LumenSurface`          | Semantic surface, padding, and radius roles                                                |
| Button                 | `LumenButton`           | `LumenButton`            | `LumenButton`           | Semantic intents, loading, disabled; SwiftUI keeps platform role independent               |
| Button group           | `LumenButtonGroup`      | `LumenButtonGroup`       | `LumenButtonGroup`      | Horizontal or vertical layout for related actions                                          |
| Text field             | `LumenTextField`        | `LumenTextField`         | `LumenTextField`        | Error and disabled states with native input behavior                                       |
| Textarea               | `LumenTextarea`         | `LumenTextarea`          | `LumenTextarea`         | Multiline native editing with supporting and error states                                  |
| Field group            | `LumenFieldGroup`       | `LumenFieldGroup`        | `LumenFieldGroup`       | Shared label, guidance, required state, and validation message                             |
| Toggle                 | `LumenToggle`           | `LumenToggle`            | `LumenToggle`           | Full-row switch with visible label, supporting guidance, and disabled state                |
| Settings row           | `LumenSettingsRow`      | `LumenSettingsRow`       | `LumenSettingsRow`      | Supporting copy and trailing control in a minimum 56-unit row                              |
| Search field           | `LumenSearchField`      | `LumenSearchField`       | `LumenSearchField`      | Native search entry with a labeled, density-aware clear action                             |
| Date field             | `LumenDateField`        | `LumenDateField`         | `LumenDateField`        | Native date selection with bounds and validation context                                   |
| Date range field       | `LumenDateRangeField`   | `LumenDateRangeField`    | `LumenDateRangeField`   | Inclusive native range selection with coordinated start and end values                     |
| Checkbox               | `LumenCheckbox`         | `LumenCheckbox`          | `LumenCheckbox`         | Controlled Boolean selection with a density-aware full-row target                          |
| Radio group            | `LumenRadioGroup`       | `LumenRadioGroup`        | `LumenRadioGroup`       | Named single selection with density-aware rows and disabled options                        |
| Segmented control      | `LumenSegmentedControl` | `LumenSegmentedControl`  | `LumenSegmentedControl` | Compact single selection from a small peer set                                             |
| Tabs                   | `LumenTabs`             | `LumenTabs`              | `LumenTabs`             | Named tab list with controlled selection and an active content panel                       |
| Navigation bar         | `LumenNavigationBar`    | `LumenNavigationBar`     | `LumenNavigationBar`    | Controlled destinations, re-selection, badges, and disabled states                         |
| Chip                   | `LumenChip`             | `LumenChip`              | `LumenChip`             | Compact selection with a labeled removal action and 24-unit minimum target                 |
| Badge                  | `LumenBadge`            | `LumenBadge`             | `LumenBadge`            | Neutral, accent, success, warning, and danger tones                                        |
| Divider                | `LumenDivider`          | `LumenDivider`           | `LumenDivider`          | Semantic line color and decorative semantics; React Native supports vertical orientation   |
| Spinner                | `LumenSpinner`          | `LumenSpinner`           | `LumenSpinner`          | Brand default, optional semantic tint, and accessible loading label                        |
| Card                   | `LumenCard`             | `LumenCard`              | `LumenCard`             | Neutral and semantic surfaces; optional native action                                      |
| Alert                  | `LumenAlert`            | `LumenAlert`             | `LumenAlert`            | Default, destructive, success, and warning variants                                        |
| Alert dialog           | `LumenAlertDialog`      | `lumenAlertDialog`       | `LumenAlertDialog`      | Controlled confirmation with destructive, disabled, and loading states                     |
| Toast                  | `LumenToast`            | `LumenToast`             | `LumenToast`            | App-controlled transient feedback with optional action and dismissal                       |
| Progress               | `LumenProgress`         | `LumenProgress`          | `LumenProgress`         | Determinate, clamped value and valid maximum                                               |
| Skeleton               | `LumenSkeleton`         | `LumenSkeleton`          | `LumenSkeleton`         | Text, rectangle, or circle loading placeholder; decorative unless labeled                  |
| Graphic                | `LumenGraphic`          | `LumenGraphic`           | `LumenGraphic`          | Token-aware glow, grid, or orbit around app-provided artwork                               |
| Backdrop               | `LumenBackdrop`         | `LumenBackdrop`          | `LumenBackdrop`         | Ambient aurora, dots, grid, or rays behind native content                                  |
| Illustration           | `LumenIllustration`     | `LumenIllustration`      | `LumenIllustration`     | Built-in empty, success, error, and offline semantic scenes                                |
| Image                  | `LumenImage`            | `LumenImage`             | `LumenImage`            | Native source/content, contain or cover fit, aspect ratio, radius, and label               |
| Sparkline              | `LumenSparkline`        | `LumenSparkline`         | `LumenSparkline`        | Compact labeled trend line with optional area fill                                         |
| Line chart             | `LumenLineChart`        | `LumenLineChart`         | `LumenLineChart`        | Multi-series line or area plot with summary and fallback data                              |
| Bar chart              | `LumenBarChart`         | `LumenBarChart`          | `LumenBarChart`         | Grouped or stacked categorical magnitude comparison                                        |
| Pie chart              | `LumenPieChart`         | `LumenPieChart`          | `LumenPieChart`         | Small positive part-to-whole pie or donut                                                  |
| Scatter chart          | `LumenScatterChart`     | `LumenScatterChart`      | `LumenScatterChart`     | Numeric scatter or bubble relationship                                                     |
| Heatmap                | `LumenHeatmap`          | `LumenHeatmap`           | `LumenHeatmap`          | Matrix encoded with the canonical sequential scale                                         |
| Range chart            | `LumenRangeChart`       | `LumenRangeChart`        | `LumenRangeChart`       | Ordered low-to-high interval band                                                          |
| Combo chart            | `LumenComboChart`       | `LumenComboChart`        | `LumenComboChart`       | Bar, line, and area series on one shared domain                                            |
| Disclosure             | `LumenDisclosure`       | `LumenDisclosure`        | `LumenDisclosure`       | Controlled expanded state with native trigger and content semantics                        |
| Avatar                 | `LumenAvatar`           | `LumenAvatar`            | `LumenAvatar`           | Native image source, fallback, label, and shared sizes                                     |
| Empty state            | `LumenEmptyState`       | `LumenEmptyState`        | `LumenEmptyState`       | Title, supporting copy, optional graphic, and recovery actions                             |
| Error state            | `LumenErrorState`       | `LumenErrorState`        | `LumenErrorState`       | Error/offline context, safe reference, layouts, and recovery actions                       |
| List row               | `LumenListRow`          | `LumenListRow`           | `LumenListRow`          | Leading identity, flexible content, and trailing actions                                   |
| Banner                 | `LumenBanner`           | `LumenBanner`            | `LumenBanner`           | Semantic notice with optional actions and dismissal                                        |
| Stat                   | `LumenStat`             | `LumenStat`              | `LumenStat`             | Compact semantic metric with label, value, and detail                                      |
| Section header         | `LumenSectionHeader`    | `LumenSectionHeader`     | `LumenSectionHeader`    | Section identity, optional count, and trailing actions                                     |
| Status bar             | `LumenStatusBar`        | `LumenStatusBar`         | `LumenStatusBar`        | Wrapping status message with ordered trailing content at its intrinsic size                |
| Picker                 | `LumenPicker`           | `LumenPicker`            | `LumenPicker`           | Controlled single-value selection with native or accessible menu presentation              |
| Range slider           | `LumenRangeSlider`      | `LumenRangeSlider`       | `LumenRangeSlider`      | Controlled interval with independently named adjustable endpoints                          |
| Slider                 | `LumenSlider`           | `LumenSlider`            | `LumenSlider`           | Native or dependency-free continuous and stepped range input                               |
| Gauge                  | `LumenGauge`            | `LumenGauge`             | `LumenGauge`            | Clamped metric, optional 2–24 ring segments, and a formatted accessible value              |
| Timer                  | `LumenTimer`            | `LumenTimer`             | `LumenTimer`            | Absolute countdown/elapsed time, localized units, and opt-in polite announcements          |
| Sheet                  | `LumenSheet`            | `lumenSheet`             | `LumenSheet`            | Safe-area-aware supplemental surface with reachable actions                                |
| Menu                   | `LumenMenu`             | `LumenMenu`              | `LumenMenu`             | Anchored actions with disabled and destructive item states                                 |
| Share button           | `LumenShareButton`      | `LumenShareButton`       | `LumenShareButton`      | Token-aware action backed by the operating system share surface                            |
| Wearable action        | —                       | `LumenWatchActionButton` | `LumenWearActionButton` | Round essential action with semantic intent and wearable-safe bounds                       |
| Wearable progress      | —                       | `LumenWatchProgressRing` | `LumenWearProgressRing` | Clamped circular progress around application-owned center content                          |
| Wearable status        | —                       | `LumenWatchStatus`       | `LumenWearStatus`       | Compact text-first semantic status                                                         |
| Wearable action row    | —                       | `LumenWatchActionRow`    | `LumenWearActionRow`    | Compact named action with optional detail and disabled state                               |
| Wearable toggle        | —                       | `LumenWatchToggle`       | `LumenWearToggle`       | Controlled boolean setting with native toggle semantics                                    |
| Wearable value stepper | —                       | `LumenWatchValueStepper` | `LumenWearValueStepper` | Bounded integer adjustment with named controls and safe arithmetic                         |

An off `LumenToggle` draws its thumb in `inkMuted` over a `surfaceStrong` track, with an `inkMuted`
edge where the platform switch has one. Both keep at least 3:1 contrast in every packaged theme, and
the thumb position tells on from off without color. HarmonyOS switches have no edge and fill the off
track with `inkMuted` instead, under a `surface` thumb.

The web-only Card variants `glass` and `unstyled` are deliberately not shared. Blur, material, and
unstyled layout behavior do not have a stable cross-platform meaning. Native Card interaction is
enabled by an action or press callback instead of a visual-only `interactive` variant.

### Newly supported Lumen 2 surface

These contracts graduated into the supported Lumen 2 surface. They use the same compatibility,
documentation, and migration policy as the rest of the supported native catalog.

| Contract          | React Native      | SwiftUI             | Compose            | Current maturity |
| ----------------- | ----------------- | ------------------- | ------------------ | ---------------- |
| Phone input       | `LumenPhoneInput` | `LumenPhoneInput`   | `LumenPhoneInput`  | Supported        |
| Wearable metric   | —                 | `LumenWatchMetric`  | `LumenWearMetric`  | Supported        |
| Wearable list row | —                 | `LumenWatchListRow` | `LumenWearListRow` | Supported        |

## Platform-specific components

Each native adapter also provides a small set of controls grounded in its own interaction model.
They use Lumen tokens and accessibility rules without promising artificial API parity.

| Component                         | Adapter      | Platforms            | Contract                                                               |
| --------------------------------- | ------------ | -------------------- | ---------------------------------------------------------------------- |
| `LumenRefreshControl`             | React Native | iOS, Android         | Pull-to-refresh state with semantic native indicator colors            |
| `LumenCollapsibleNavigationBar`   | React Native | iOS, Android         | Threshold-based animated navigation visibility for scroll containers   |
| `LumenNavigationAccessory`        | React Native | iOS, Android         | Compact status or actions above bottom navigation                      |
| `LumenScreen`                     | React Native | iOS, Android         | Safe-area, keyboard-aware screen with readable width and pinned slots  |
| `LumenAdaptiveModal`              | React Native | iOS, Android         | Bottom sheet on compact windows and centered dialog from 768 points    |
| `LumenEntrance`                   | React Native | iOS, Android         | Fade and rise entrance with staggering that honors reduced motion      |
| `LumenDotVeil`                    | React Native | iOS, Android         | Dotted cover for an answer or spoiler with a persistent toggle         |
| `LumenSwipeCard`                  | React Native | iOS, Android         | Two directional choices with button and screen reader equivalents      |
| `LumenLink`                       | React Native | iOS, Android         | Theme-colored text link that opens only safe http or https URLs        |
| `LumenLink`                       | SwiftUI      | iOS, macOS, visionOS | Token-aware URL action using native SwiftUI link opening               |
| `LumenAboutHeader`                | SwiftUI      | iOS, macOS, visionOS | App mark, story, and version at the top of an About screen             |
| `LumenExternalLinkRow`            | SwiftUI      | iOS, macOS, visionOS | Settings row that opens a website, terms, or privacy page              |
| `LumenDiagnosticsControls`        | SwiftUI      | iOS, macOS, visionOS | Share a diagnostic report and clear it after confirmation              |
| `LumenFeedbackForm`               | SwiftUI      | iOS, macOS, visionOS | Bug or idea form with limits, validation, and send states              |
| `lumenTabBarMinimizeBehavior`     | SwiftUI      | iOS                  | Native iPhone tab minimization with an iOS 16-compatible fallback      |
| `LumenTabAccessory`               | SwiftUI      | iOS                  | Expanded and compact content for native tab-bar accessory placement    |
| `LumenShortcutRecorder`           | SwiftUI      | macOS                | Keyboard capture with cancel, clear, and application validation states |
| `LumenSymbolPicker`               | SwiftUI      | macOS                | Searchable categorized SF Symbols selection                            |
| `LumenWidgetText`                 | WidgetKit    | iOS, macOS, watchOS  | Semantic localized or verbatim widget text with Dynamic Type           |
| `LumenWidgetIcon`                 | WidgetKit    | iOS, macOS, watchOS  | Rendering-mode-aware SF Symbol treatment                               |
| `LumenWidgetBadge`                | WidgetKit    | iOS, macOS, watchOS  | Compact semantic status badge with increased-contrast treatment        |
| `LumenWidgetCompactStat`          | WidgetKit    | iOS, macOS, watchOS  | Compact label and metric composition                                   |
| `LumenWidgetProgress`             | WidgetKit    | iOS, macOS, watchOS  | Bounded determinate progress with a localized accessible value         |
| `LumenFloatingActionButton`       | Compose      | Android              | Material floating action with semantic intent and native sizing        |
| `LumenNavigationBarScrollState`   | Compose      | Android              | Nested-scroll visibility behavior for a Material navigation bar        |
| `LumenNavigationBarAccessory`     | Compose      | Android              | Compact content coordinated with Material bottom navigation            |
| `LumenAdaptiveNavigationScaffold` | Compose      | Android              | Window- and posture-adaptive Material navigation bar or rail           |

The WidgetKit-specific contracts ship in the separate `LumenWidgetUI` product so widget extensions
do not link the complete `LumenUI` catalog. See [WidgetKit foundations](widgetkit-foundations.md).

The versioned native contract registry requires every non-wearable shared component to expose a
public React Native, SwiftUI, and Compose implementation. Wearable entries carry an explicit
`formFactor: "wearable"` exception, and the contract check requires those entries in SwiftUI and
Compose while keeping them out of the React Native phone surface.

The wearable contracts are available only for SwiftUI watchOS targets and the
`lumen-compose-wear` artifact. They intentionally do not recreate the phone catalog. Use one
essential action, short statuses, at-a-glance progress and metrics, and compact rows inside native
watch scrolling or paging containers.

### Wearable input controls

`LumenWatchActionRow` / `LumenWearActionRow` provide a compact text action with optional detail.
`LumenWatchToggle` / `LumenWearToggle` expose a controlled boolean setting.
`LumenWatchValueStepper` / `LumenWearValueStepper` adjust a bounded integer. These controls belong
to watchOS and the Wear artifact; they do not add wearable dependencies to phone applications.

```swift
@State private var reminders = true
@State private var count = 5

// Inside a watchOS view body and the application's Lumen theme:
VStack {
    LumenWatchToggle("Reminders", isOn: $reminders)
    LumenWatchValueStepper("Count", value: $count, minimum: 1, maximum: 20)
    LumenWatchActionRow("Reset count", action: { count = 5 })
}
```

```kotlin
var reminders by remember { mutableStateOf(true) }
var count by remember { mutableIntStateOf(5) }

LumenWearTheme {
    Column {
        LumenWearToggle("Reminders", checked = reminders, onCheckedChange = { reminders = it })
        LumenWearValueStepper("Count", value = count, onValueChange = { count = it },
            valueRange = 1..20)
        LumenWearActionRow("Reset count", onClick = { count = 5 })
    }
}
```

Place the controls in native watch scrolling or paging containers. Labels wrap, disabled controls
reject changes, and numeric bounds are inclusive. Value steppers normalize reversed bounds and
nonpositive steps, clamp presentation, and avoid integer overflow. They never rewrite a bound value
or invoke its callback during rendering. Supply localized adjustment labels and `formatValue` when
showing units; the generic `LumenStepper` remains a workflow-progress component.

Navigation, Crown/rotary routing, haptics, background work, and persistence remain application-owned.

Picker, slider, gauge, date field, and date range field now share one controlled contract across
React Native, SwiftUI, and Compose. SwiftUI and Compose use their native controls. React Native uses
dependency-free accessible menu, adjustable, and progress semantics so applications do not need a
second control package for the common contract.

Empty picker collections are disabled. If a picker, date field, date range field, or phone-country
selector becomes disabled while its adapter-owned selection UI is open, that UI closes and stays
closed after re-enabling until the user explicitly opens it again. This prevents stale selection
callbacks from escaping a disabled control.

### React Native behavior hooks

React Native consumers can share ordinary React application hooks with a web app when those hooks
remain platform-neutral. Lumen exports `useDisclosure` and `useDialog`, `useTabs`, `useSelect`,
`useLanguageToggle`, `useThemeToggle`, and `useToast` from
`@santi020k/lumen-react-native`. These preserve the controlled and uncontrolled state semantics of
the corresponding reusable React behaviors while returning native component props instead of DOM,
ARIA, CSS, or browser-event props. `useLumenTheme` and `useLumenNavigationBarVisibility` remain the
native-only theme and scroll-visibility controllers.

Do not import behavior hooks from `@santi020k/lumen-react` into a React Native bundle. Keep API
access, schemas, domain state, and custom hooks in a shared application package, then connect web
and native state to their matching Lumen rendering adapters. The complete controller examples live
in the [React Native hooks guide](https://lumen.santi020k.com/docs/react-native/hooks).

`LumenNavigationBar` covers a small set of peer app destinations while leaving the selected screen,
navigation history, deep links, and restoration in application code. Continue using native routers,
`NavigationSplitView`, navigation stacks, popovers, and window scenes for hierarchical
navigation, focus restoration, keyboard routing, and window behavior.

Every adapter supports optional destination badges and an `onReselect` callback. Use re-selection
for application-owned behavior such as scrolling the active feed to the top or popping its nested
stack. Dot badges announce an application-provided status; text and count badges retain their full
spoken value even when the visible count is capped at `99+`.

On iPhone, apply `.lumenTabBarMinimizeBehavior(.onScrollDown)` to a native SwiftUI `TabView` to use
the system minimizing tab bar on iOS 26 and later. Earlier iOS versions retain their normal tab bar;
Lumen does not recreate system navigation with a custom overlay. The other policies are
`.automatic`, `.never`, and `.onScrollUp`.

`lumenTabViewBottomAccessory` uses native tab accessory placement on iOS 26 and a token-aware safe-
area inset on earlier supported releases. `LumenTabAccessory` switches between expanded and compact
application content as the native tab bar changes placement.

```swift
TabView {
    FeedView().tabItem { Label("Feed", systemImage: "rectangle.stack") }
    ProfileView().tabItem { Label("Profile", systemImage: "person") }
}
.lumenTabBarMinimizeBehavior(.onScrollDown)
.lumenTabViewBottomAccessory {
    LumenTabAccessory {
        UploadStatus(showProgress: true)
    } compact: {
        UploadStatus(showProgress: false)
    }
}
```

The application continues to own tab selection, independent navigation paths, scroll position,
badges, deep links, and the accessory's domain state.

On Android, use `rememberLumenNavigationBarScrollState` and attach
`Modifier.lumenNavigationBarScrollBehavior(state)` above the scrolling content. Pass the same state
to `LumenNavigationBar`; it observes nested-scroll deltas without consuming them, then slides the
Material bar out after forward travel and restores it on reverse travel.

In React Native, `useLumenNavigationBarVisibility` accepts `ScrollView`, `FlatList`, or `SectionList`
scroll events. Pass its `visible` value to `LumenCollapsibleNavigationBar`. The wrapper animates its
height and opacity, disables hidden pointer interaction, and removes hidden destinations from the
accessibility tree while leaving list virtualization and routing application-owned.

`LumenNavigationAccessory` and `LumenNavigationBarAccessory` provide compact status or action
content for playback, uploads, calls, or recording. Supplying the same visibility state makes the
accessory leave the layout with navigation. Safe-area ownership and domain state stay in the app.

Android applications can use `LumenAdaptiveNavigationScaffold` to let Material switch between a
bottom navigation bar and navigation rail as the window size or foldable posture changes. The
scaffold renders application-owned destination content and never creates a router or back stack.

### Shared destination navigation

Each adapter uses the same controlled-selection contract with native icon types. Keep destination
labels short, supply a meaningful label for the group, and let the application render the selected
screen through its existing router or navigation stack.

```tsx
;<LumenNavigationBar
  accessibilityLabel="Primary navigation"
  items={destinations}
  value={destination}
  onValueChange={setDestination}
  onReselect={scrollDestinationToTop}
/>
```

```swift
LumenNavigationBar(
    "Primary navigation",
    selection: $destination,
    items: [
        LumenNavigationItem("Home", value: .home, systemName: "house", badge: .count(12)),
        LumenNavigationItem("Search", value: .search, systemName: "magnifyingglass")
    ],
    onReselect: scrollDestinationToTop
)
```

```kotlin
LumenNavigationBar(
    items = destinations,
    selectedValue = destination,
    onValueChange = ::setDestination,
    onReselect = ::scrollDestinationToTop
)
```

### Confirmation, sheets, menus, and sharing

Overlay state and application data remain controlled by the host. Lumen supplies consistent action
roles, spacing, and accessibility while each adapter uses its native modal and share presentation.
SwiftUI exposes alert and sheet presentation as view modifiers so focus restoration remains attached
to the presenting view. React Native overlays accept optional application-supplied safe-area insets;
their sheets scroll content by default, while `scrollable={false}` lets an existing `FlatList` or
other virtualized child own scrolling. Lumen does not require a safe-area provider.

```swift
LumenButton("Delete report") { showConfirmation = true }
    .lumenAlertDialog(
        isPresented: $showConfirmation,
        title: "Delete report?",
        confirmLabel: "Delete",
        confirmRole: .destructive,
        onConfirm: deleteReport
    )

LumenShareButton("Share report", item: reportText)
```

```kotlin
LumenSheet(
    visible = showEditor,
    onDismiss = { showEditor = false },
    title = "Edit report"
) {
    ReportEditor()
}
```

```tsx
;<LumenAlertDialog
  visible={showConfirmation}
  title="Delete report?"
  confirmLabel="Delete"
  destructive
  onConfirm={deleteReport}
  onDismiss={() => setShowConfirmation(false)}
/>
```

React Native sheets additionally support opt-in scrolling bodies, keyboard avoidance, safe-area
insets, and adaptive centered presentation. Their title names the modal; `accessibilityLabel` names
a sheet without a title. See [consumer UI recipes](consumer-ui-recipes.md#react-native-sheets) for the
complete composition and dismissal contract.

`LumenAdaptiveModal` composes the same sheet for app flows that need confirmation actions. It
presents a bottom sheet on compact windows and a centered dialog from 768 points, avoids the
keyboard by default, moves focus to its heading, and reuses the alert dialog's `cancelLabel`,
`confirmLabel`, `confirmLoading`, `confirmDisabled`, and `destructive` props. Platform back and
Escape requests call `onDismiss` unless the confirm action is loading or `dismissible` is false:

```tsx
;<LumenAdaptiveModal
  confirmLabel="Rename"
  confirmLoading={saving}
  onConfirm={renameProject}
  onDismiss={() => setRenaming(false)}
  safeAreaInsets={insets}
  title="Rename project"
  visible={renaming}
>
  <LumenTextField accessibilityLabel="Project name" value={name} onChangeText={setName} />
</LumenAdaptiveModal>
```

### React Native screen scaffold and entrance motion

`LumenScreen` paints the theme canvas, applies insets from the application's safe-area provider,
avoids the keyboard, and centers content at a readable 720-point width on tablets. The header and
footer stay outside the scroll region; the footer sits above the home indicator. Pull-to-refresh
uses `LumenRefreshControl` when `onRefresh` is supplied, and `scroll={false}` renders a static body:

```tsx
;<LumenScreen
  footer={<LumenButton onPress={save}>Save</LumenButton>}
  header={<LumenText variant="title">Projects</LumenText>}
  refreshAccessibilityLabel="Refresh projects"
  refreshing={refreshing}
  safeAreaInsets={insets}
  onRefresh={refreshProjects}
>
  {projects.map((project, index) => (
    <LumenEntrance key={project.id} index={index}>
      <ProjectCard project={project} />
    </LumenEntrance>
  ))}
</LumenScreen>
```

`LumenEntrance` fades and rises its content once on mount with React Native `Animated`. `delay`
offsets the start and `index` adds a `stagger` step (40 milliseconds by default) for lists. When
the platform reduce-motion setting is on, the final state renders without animation.

### App support screens

`LumenAboutHeader`, `LumenExternalLinkRow`, `LumenDiagnosticsControls` and `LumenFeedbackForm` cover
the About, diagnostics and feedback screens most apps ship. They take every label as a string, so
the app keeps its own localization, and every action as a closure, so it keeps its own store and
backend.

```swift
LumenAboutHeader(
    story: .verbatim(String(localized: "about.story")),
    version: LumenAppVersion().map { .verbatim($0.formatted(String(localized: "Version %@ (%@)"))) }
) {
    AppWordmark()
}
LumenSettingsGroup {
    LumenExternalLinkRow(String(localized: "Terms"), destination: termsURL, icon: .fileText)
}
LumenDiagnosticsControls(report: diagnostics.reportText, canClear: !diagnostics.events.isEmpty) {
    diagnostics.clear()
}
LumenFeedbackForm(send: { try await feedbackService.submit($0) }) {
    LumenText(.verbatim(diagnostics.summary), variant: .caption, tone: .muted)
}
```

`LumenExternalLinkRow` takes an SF Symbol as `systemName:`. Its `icon:` initializer, used above,
comes from the `LumenIcons` product.

`LumenFeedbackForm` limits the subject to 5–120 characters, the details to 20–2,000 and the email
to 254, accepts an empty or well-formed email, and keeps the send button disabled until
`LumenFeedbackDraft.canSubmit`. The attachment slot shows only for bug reports.

### Platform-native actions and input

React Native scroll containers retain ownership of scrolling while Lumen supplies the refresh
indicator. The application owns refreshing state and completion:

```tsx
;<ScrollView
  refreshControl={
    <LumenRefreshControl accessibilityLabel="Refresh projects" refreshing={refreshing} onRefresh={refreshProjects} />
  }
>
  {content}
</ScrollView>
```

`LumenSwipeCard` lets people swipe a card toward the start or end edge to choose one of two actions,
for example skip or save. It uses React Native's built-in `PanResponder` and `Animated`, engages only
horizontal drags so a parent `ScrollView` keeps vertical scrolling, and commits past 35% of the card
width or on a quick flick; shorter drags spring back. Both actions are always available as visible
buttons below the card and as named accessibility actions, the outcome is announced politely, and
Reduce Motion commits without the fly-out animation. `start` and `end` follow the layout direction.
`onSwipe` fires once per commit; give the next item a new `key` to show a fresh card:

```tsx
;<LumenSwipeCard
  key={item.id}
  startAction={{ label: 'Skip' }}
  endAction={{ label: 'Save', announcement: 'Saved to your list' }}
  onSwipe={direction => handleChoice(item, direction)}
>
  <ItemPreview item={item} />
</LumenSwipeCard>
```

On iOS and Android, the announcement runs before `onSwipe`, so removing the card does not discard
native feedback. React Native Web uses a polite live region inside the mounted card. If `onSwipe`
removes the card or changes its `key`, keep a persistent live region in the parent and update that
region with the outcome so browser assistive technology can still announce it.

Apple applications can constrain native date or date-and-time selection and provide supporting or
validation text without replacing `DatePicker` behavior:

```swift
LumenDateField(
    "Release date",
    selection: $releaseDate,
    components: .dateAndTime,
    bounds: .from(.now),
    description: "Choose when this version becomes available."
)
```

Use `LumenDateRangeField` for an inclusive Apple range. If a new start moves beyond the current end,
the end advances to the same value so the controlled range remains valid:

```swift
LumenDateRangeField(
    "Release window",
    start: $releaseStart,
    end: $releaseEnd,
    bounds: .from(.now),
    description: "Choose when this release is available."
)
```

Compose exposes the same concepts through Material 3 calendar dialogs. Values use UTC milliseconds,
matching Material's date picker state contract:

```kotlin
LumenDateField(
    label = "Release date",
    value = releaseDateMillis,
    onValueChange = { releaseDateMillis = it },
    minDateMillis = todayUtcMillis
)

LumenDateRangeField(
    label = "Release window",
    value = releaseRange,
    onValueChange = { releaseRange = it },
    minDateMillis = todayUtcMillis
)
```

Every phone-capable native adapter exposes the same metadata-backed model: a localized country,
editable national number, validity, and optional E.164 result. Flags supplement the visible country
name and calling code; they are never the only country identifier.

React Native:

```tsx
import {
  createEmptyLumenPhoneNumber,
  getLumenPhoneCountry,
  LumenPhoneInput
} from '@santi020k/lumen-react-native/phone'

const colombia = getLumenPhoneCountry('CO', { locale: 'en-US' })
if (!colombia) throw new Error('Missing Colombia metadata')

const [phone, setPhone] = useState(() => createEmptyLumenPhoneNumber(colombia))

<LumenPhoneInput
  label="Hospital or OB phone number"
  value={phone}
  onValueChange={setPhone}
/>
```

SwiftUI on iOS and macOS:

```swift
@State private var phone = LumenPhoneNumber.empty(
    country: LumenPhoneCountry(regionCode: "CO", callingCode: "+57", displayName: "Colombia")
)

LumenPhoneInput(
    "Hospital or OB phone number",
    value: $phone,
    description: "Include the complete area or mobile number."
)
```

Compose:

```kotlin
@Composable
fun CareTeamPhoneField() {
    val defaultCountry = remember {
        requireNotNull(LumenPhoneCountries.forRegion("CO"))
    }
    var phone by remember { mutableStateOf(LumenPhoneNumber.empty(defaultCountry)) }

    LumenPhoneInput(
        label = "Hospital or OB phone number",
        value = phone,
        onValueChange = { phone = it },
        description = "Include the complete area or mobile number."
    )
}
```

Persist or dial `phone.e164` only when `phone.isValid` is true. Applications remain responsible for
localized labels and for deciding when validation feedback should be shown. Phone input remains
unavailable on watchOS, Wear OS, and tvOS because long-form phone entry is unsuitable there.

Compose applications can use a Material-native floating action while keeping Lumen semantic intent:

```kotlin
LumenFloatingActionButton(
    imageVector = Icons.Default.Add,
    contentDescription = "Create project",
    onClick = ::createProject,
    scrollState = navigationScrollState,
    navigationBehavior = LumenFloatingActionButtonNavigationBehavior.HideWithNavigation
)
```

### Shared settings and native selection

`LumenSettingsRow` keeps explanatory copy aligned while the contained control retains independent
focus and accessibility semantics on every native adapter. SwiftUI and Compose additionally
provide picker and slider wrappers where stable dependency-free APIs exist:

```swift
LumenSettingsRow(
    "Automatic updates",
    description: "Download updates when they become available.",
    systemName: "arrow.triangle.2.circlepath"
) {
    LumenToggle("Automatic updates", isOn: $automaticUpdates)
        .labelsHidden()
}

LumenPicker("Profile", selection: $profile, style: .segmented) {
    Text("Quiet").tag(Profile.quiet)
    Text("Balanced").tag(Profile.balanced)
    Text("Performance").tag(Profile.performance)
}

LumenSlider(
    "Minimum speed",
    value: $minimumSpeed,
    in: 1_000...5_000,
    step: 100,
    valueLabel: "\(Int(minimumSpeed)) RPM",
    showsLabel: false,
    onEditingChanged: { editing in
        editing ? undoManager.beginUndoGrouping() : undoManager.endUndoGrouping()
    }
)
```

SwiftUI slider `valueLabel` is also the adjustable control's accessible value. `showsLabel: false`
removes the separate visual heading while retaining the control's accessible name and formatted
value. Omit `valueLabel` to retain the platform's default value announcement.

SwiftUI pickers also accept rich label and current-value builders, so a product can preserve an
icon-bearing setting label and a color-swatch selection without replacing the native picker. The
concise text initializer remains the default. `LumenTextarea` accepts a compact line range and an
independently focusable trailing accessory for actions such as caption assistance. Undo grouping,
haptic detents, and the assistant workflow remain application-owned.

Native peer tabs scroll horizontally at narrow widths and bring the controlled selection into
view. Keep labels concise, retain the 44-point target, and prefer a picker for long or numerous
choices and a segmented control for a small mutually exclusive set.

### Shared empty, row, and feedback states

Empty states, error states, list rows, banners, stats, section headers, and status bars share one semantic contract
across React Native, SwiftUI, and Compose. Their graphic and action slots remain native so each app
can supply a shared Lumen icon or a platform-specific graphic, SF Symbol, or `ImageVector`.
Status bars pair every tone with a distinct decorative icon so status is not communicated by color
alone. Use `iconName` on React Native and Compose, or `systemName` on SwiftUI, when the product needs
a more specific symbol; keep the visible message responsible for the accessible status text.

`LumenSkeleton` covers loading placeholders without announcing every visual block. Leave it
unlabeled when the surrounding region already communicates loading, or provide one concise label to
expose an indeterminate progress state. For a dotted fill, pass `pattern="dots"` in React Native,
`pattern: .dots` in SwiftUI or `pattern = LumenSkeletonPattern.Dots` in Compose. Both fills pulse
unless the user prefers reduced motion. ArkUI accepts `pattern: LumenSkeletonPattern.Dots` and
keeps both fills still.

`LumenDisclosure` keeps expanded state in application code;
collapsed content is removed from the accessibility tree on every adapter.

```swift
LumenEmptyState(
    "No saved workspaces",
    systemName: "rectangle.stack",
    description: "Create a workspace to organize the windows on this Mac."
) {
    LumenButton("Create Workspace", action: createWorkspace)
}

LumenErrorState(
    "Could not load workspaces",
    description: "Check your connection and try again.",
    kind: .offline,
    reference: "REQ-4F82"
) {
    LumenButton("Try again", action: retry)
}

LumenListRow {
    LumenIcon(systemName: "macwindow")
} content: {
    VStack(alignment: .leading) {
        Text("Documentation")
        Text("Safari · Project workspace").font(.caption)
    }
} trailing: {
    LumenButton("Focus", intent: .secondary, size: .sm, action: focusWindow)
}

LumenBanner(
    "Workspace assigned automatically",
    description: "Moved Safari to Documentation based on recent choices.",
    variant: .accent,
    onDismiss: dismissAssignment
) {
    LumenButton("Undo", intent: .quiet, size: .sm, action: undoAssignment)
}
```

`LumenBanner` is inline presentation, not a live announcement. Applications decide whether a newly
inserted message needs a platform accessibility announcement.

See the [error-handling guide](./error-handling.md) for the complete cross-platform contract,
layout selection, announcement policy, retry lifecycle, safe-reference rules, and React Native,
SwiftUI, and Compose examples. `LumenErrorState` presents an application-classified failure; it
does not catch exceptions, start requests, infer connectivity, or report diagnostics.

SwiftUI disclosures accept either the concise title-and-description initializer or a custom label
view. Use a custom label for application identity, metrics, badges, and independently meaningful
status content; keep domain actions and process behavior in application code. Presentation-only
disclosures can own their expansion state with `initiallyExpanded`, while navigation or persisted
state should continue to pass an explicit binding.

```swift
LumenDisclosure(isExpanded: $isExpanded) {
    HStack {
        LumenIcon(systemName: "app.badge")
        Text("Background service")
        Spacer()
        LumenBadge("Running", tone: .success)
    }
} content: {
    ServiceDetails()
}
```

Use `LumenLink` for an Apple URL action that needs Lumen color and focus treatment without replacing
SwiftUI's URL handling. The application still owns routing and URL policy.

```swift
LumenLink(
    "Read privacy policy",
    destination: privacyPolicyURL,
    showsExternalIndicator: true
)
```

Use `.compact` empty-state layout and stat density in constrained sidebars or three-column phone
summaries; use the defaults for ordinary cards and `.page` for a page-level empty state. Banner
actions adapt from a row to a vertical stack when width or text size makes the row unsafe. A
`success` button communicates a positive semantic outcome; `primary` remains the single default
call to action for hierarchy.

`LumenBulletChart` compares an actual value with a target and optional labeled ranges on all
three native adapters. It retains a zero-inclusive baseline, distinguishes null from zero, and
provides a readable value, target marker, and expandable exact measurements. See the
[comparison contract](data-visualization.md#actual-values-and-targets).

`LumenLollipopChart` presents ordered rankings with a zero-inclusive stem, while
`LumenDumbbellChart` connects a previous and current value on the same scale. Both accept
`LumenComparisonDatum` rows on React Native, SwiftUI, and Compose, preserve the supplied order,
and keep missing measurements distinct from zero. Category labels, formatted values, and an
expandable exact-data list remain available independently of the decorative marks. Set
`referenceLabel` and `valueLabel` to describe the two measurements in a paired comparison.

`LumenWaterfallChart` and `LumenHistogram` are available in React Native, SwiftUI, and Compose.
Waterfalls preserve signed deltas and explicit total resets; invalid steps reject the whole plot.
Histograms preserve numeric bin widths and gaps, require density for unequal widths, and retain
original counts in the data disclosure. Every adapter supplies labeled axes and expandable exact
values. Package READMEs contain platform-specific examples and formatter options.

All native chart adapters accept replaceable chart labels. Finite zero is valid data; an all-zero
series is therefore not empty, although an application may choose a scoreboard instead when the
chart adds no value. Set `showData` to `false` only when the same values are already available in a
nearby accessible table. Native line charts accept an optional labeled reference rule and
per-datum `tone` plus `toneLabel`; always provide the visible or spoken tone label so color is not
the only encoding.

React Native line/bar axes keep category labels and formatted values visible independently of the
readable list. `xLabel` supplies short axis text; explicit `formatCategory` supplies full detail
text. `formatValue` also determines numeric-axis spacing. Pie data markers match the slice colors
while retaining text labels.

Compose uses `LumenChartLabels(formatX = ..., formatValue = ...)` for readable data and formats
reference values with `formatValue`. Use `LumenChartX.Time(epochMillis)` rather than date strings
for chronological line spacing. Provide `formatSummary` or explicit `summary` for localized
summary sentences.

Swift `LumenLineChart` and `LumenBarChart` accept `bare: true` to remove the outer surface and
`height: 130` to set the plot's exact height in points. Supporting content stays outside that
height; invalid heights fall back to 220. Other chart types and adapters do not share these two
parameters. See the [Swift chart example](../packages/swift/README.md#data-visualization) and
[Compose formatting example](../packages/compose/README.md#data-visualization).

### Metrics and dense desktop structure

```swift
LazyVGrid(columns: [GridItem(.adaptive(minimum: 160))]) {
    LumenStat("Open windows", value: "12", systemName: "macwindow", tone: .accent)
    LumenStat("Saved scenes", value: "4", systemName: "rectangle.stack", tone: .brand)
}

LumenGauge(
    "Thermal pressure",
    value: 48,
    valueLabel: "Fair",
    systemName: "thermometer.medium",
    tone: .warning
)
```

Use `LumenProgress` for task completion and `LumenGauge` for a current bounded metric. `LumenStat`
must report a useful product value rather than decorative dashboard filler.

### macOS input utilities

The shortcut recorder requires a modifier key, consumes Escape as cancel, and accepts an optional
application validator for conflicts or reserved shortcuts:

```swift
LumenShortcutRecorder("Quick switch", shortcut: $shortcut) { candidate in
    reservedShortcuts.contains(candidate) ? "That shortcut is already in use." : nil
}
```

`LumenSymbolPicker` accepts an application-provided `[LumenSymbolOption]` or the built-in stable
common set. `LumenSymbolPickerButton` presents the picker in a compact native popover:

```swift
LumenSymbolPickerButton(
    "Workspace symbol",
    selectedName: $symbolName,
    tint: .orange,
    onSelection: { name in saveSymbol(name) }
)
```

The binding updates before `onSelection` runs, including when the same symbol is selected again.
The popover closes after selection by default; set `dismissOnSelection: false` for continued
browsing. Embedded `LumenSymbolPicker` also accepts `tint` and `onSelection` without owning a
popover. Keep workspace colors, catalog policy, and persistence in the application.

## Shared component contracts

### Card

Cards use semantic surface tones, the large radius, and extra-large padding by default. Every native
adapter provides `default`, `muted`, `accent`, `success`, `warning`, and `destructive` with
restrained semantic backgrounds and borders. The `padding` and `radius` options expose the shared
native surface scale when a product needs denser content or a stronger container shape.
Supplying an action gives the card native button semantics and pressed feedback. Do not place an
interactive card inside another button or place unrelated controls inside a card-level action.

### Alert

Alert variants map to the same semantic roles as the web reference:

| Variant       | Foreground and border role | Background treatment |
| ------------- | -------------------------- | -------------------- |
| `default`     | `ink` and `line`           | `surface`            |
| `destructive` | `danger`                   | 8% danger tint       |
| `success`     | `success`                  | 8% success tint      |
| `warning`     | `warning`                  | 10% warning tint     |

An Alert is a styled semantic container, not automatically a live announcement. Applications must
use the platform's announcement or live-region mechanism when an alert appears asynchronously and
requires immediate assistive-technology attention.

### Progress

Progress is determinate. Values are clamped into `0...max`; a non-finite value becomes zero and a
non-positive or non-finite maximum becomes 100. Every adapter exposes native progress semantics.
Provide a label when surrounding text does not already name the operation.

### Avatar

Avatar image inputs remain native: React Native uses `ImageSourcePropType`, SwiftUI uses `Image`,
and Compose uses `Painter`. The shared sizes are 32, 40, and 56 platform units. A missing image uses
the supplied fallback, normally initials. Supply a label when the avatar conveys identity; omit it
when the same name is adjacent and the avatar is decorative.

## Shared-tier examples

React Native exposes explicit Alert text roles because text color does not inherit through a native
View:

```tsx
;<LumenCard variant="muted" padding="lg" radius="2xl">
  <LumenAvatar fallback="SM" label="Santiago Molina" />
  <LumenAlert variant="success">
    <LumenAlertTitle>Profile synced</LumenAlertTitle>
    <LumenAlertDescription>Your changes are available offline.</LumenAlertDescription>
  </LumenAlert>
  <LumenProgress value={72} label="Profile completion" />
</LumenCard>
```

SwiftUI and Compose propagate their foreground or content color through the native environment:

```swift
LumenCard(variant: .muted, padding: .lg, radius: .size2xl) {
    VStack(alignment: .leading, spacing: LumenSpacing.lg) {
        LumenAvatar(fallback: "SM", label: "Santiago Molina")
        LumenAlert(variant: .success) {
            Text("Profile synced")
        }
        LumenProgress(value: 72, label: "Profile completion")
    }
}
```

Native surfaces and cards accept the shared small through extra-large roles, plus `size2xl` and
`size3xl` card radii where supported by the platform language. Status bars pair every semantic tone
with a visible icon by default.

```kotlin
LumenCard(
    variant = LumenCardVariant.Muted,
    padding = LumenSurfacePadding.Lg,
    radius = LumenSurfaceRadius.Size2xl
) {
    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Lg)) {
        LumenAvatar(fallback = "SM", label = "Santiago Molina")
        LumenAlert(variant = LumenAlertVariant.Success) {
            Text("Profile synced")
        }
        LumenProgress(value = 72f, label = "Profile completion")
    }
}
```

Compose default `LumenText` and `LumenIcon` content inside `LumenButton` inherit
its native foreground, including disabled state. Explicit semantic tones and icon
tints remain explicit; defaults outside buttons continue to use `ink`.

## Accessibility requirements

- Icon-only controls require a concise action label; visible tooltips do not replace it.
- Disabled and loading controls expose native state and cannot trigger their action.
- Interactive cards expose button semantics and must have an understandable accessible name from
  their content or an explicit label.
- Alerts do not interrupt screen readers merely because they are visually styled as alerts.
- Toasts use native live feedback semantics while their action and dismissal remain independently
  labeled and fully operable.
- Field-group validation updates use native live feedback without merging their child controls.
- Progress exposes minimum, maximum, and current values after normalization.
- Skeletons are decorative unless explicitly labeled as an indeterminate loading state.
- Disclosure triggers expose their current expanded or collapsed state, and hidden content is not
  focusable.
- Avatar fallback text is hidden from accessibility when the avatar itself is decorative.
- Dynamic Type, TalkBack, VoiceOver, native focus, and reduced-motion settings take precedence over
  attempts to reproduce browser behavior.

## Verification and contribution

After changing tokens, run `pnpm run generate:platform-tokens` and review every generated adapter.
For component changes, run:

```bash
pnpm --filter @santi020k/lumen-react-native run build
pnpm --filter @santi020k/lumen-react-native run typecheck
pnpm --filter @santi020k/lumen-react-native run test
pnpm run lint:affected
swift test
(cd packages/compose && ./gradlew test lint)
(cd packages/compose && ./gradlew assembleDebugAndroidTest)
pnpm run validate
```

A native component is supported only when its public API is documented, semantic tokens replace
ad hoc styling, invalid inputs are normalized, accessibility behavior is explicit, and tests cover
the shared state or measurement contract on every adapter.

Use the [native device validation matrix](native-device-validation.md) for VoiceOver, TalkBack,
keyboard, text scaling, contrast, and reduced-motion verification on representative hardware.

## Shared v4 advanced controls

Each advanced control has a dedicated React Native, Apple and Android component page with its
adapter-specific usage, API types and captured example. Start with the
[React Native catalog](https://lumen.santi020k.com/docs/react-native/components),
[Apple catalog](https://lumen.santi020k.com/docs/apple/components) or
[Android catalog](https://lumen.santi020k.com/docs/android/components).
React Native interactive previews and captures use Expo web; Apple phone captures use the iPhone
simulator and Android captures use emulators. The five WidgetKit examples use a medium
widget captured in the iPhone simulator Home Screen host. Separate macOS ImageRenderer fixtures
cover primitive states; neither source establishes physical-device qualification.

The documentation coverage test compares both shared and platform-specific contracts against the
native registry. The capture check then requires an image for every documented adapter component,
including WidgetKit, and verifies file digests and dimensions.

React Native, SwiftUI and Compose provide `LumenNumberField`, `LumenTimeField`,
`LumenAutocomplete`, `LumenPasswordField`, `LumenInputOTP` and `LumenImageComparison`.
React Native time selection is exported from the optional `/datetime` entrypoint.
Apple editing controls support iOS, macOS and visionOS. Values, queries, requests and submission
policy stay in the application. SwiftUI reads locale from its environment; React Native accepts
a locale identifier and Compose accepts `Locale`. Supply translated visible and spoken copy together.

The descriptions below record the shared behavior, using Compose spelling for its native types.

- `LumenTimeField` uses `LumenTimeSelection(hour, minute)` for a local wall-clock time without a
  date or time zone. Optional `minTime` and `maxTime` are inclusive within one day; overnight
  scheduling stays in the application. Selection is a draft until Confirm, and Cancel preserves
  the controlled value. `is24Hour = null` follows the system preference. Supply translated field,
  placeholder, confirmation, cancellation, input-mode, and range-error labels. Read-only and
  disabled states dismiss open selection without committing.
- `LumenAutocomplete` takes a controlled `query`, optional selected `value`, and a list of
  `LumenAutocompleteOption` results with unique non-null values. The application filters the list,
  cancels outdated requests, and controls loading and results errors. On selection, the component
  sends the option label to `onQueryChange` before `onValueChange`; clear stale selection in the
  application's query handler when appropriate. Loading hides stale results, empty results are
  announced, and `resultsErrorMessage` can provide an application-owned Retry action. Validation
  uses the separate `errorMessage`. Read-only and disabled controls dismiss the menu.
- `LumenNumberField` keeps its controlled `value` as a raw String so empty, sign-only, and trailing
  decimal drafts remain editable. It accepts localized decimal separators and digits, without
  grouping, exponents, or whitespace. Invalid or incomplete drafts expose translated validation
  and disable step actions. `min`, `max`, and positive `step` use `java.math.BigDecimal`; steps use
  exact arithmetic and clamp to inclusive bounds. Drafts and configuration use a 128-character
  limit with bounded precision and scale; values beyond that limit remain visible and invalid.
  The application owns units, currency, required validation, persistence, and submission parsing.
  Read-only fields retain their value and disable steps. Never convert money to Double merely to
  consume this component.
- `LumenPullToRefresh` wraps existing scrollable content with Material refresh behavior and a
  named accessibility action. The application supplies `isRefreshing` and `onRefresh`; it owns
  requests, cancellation, retry policy, and completion. Disabled controls remove the gesture and
  action; a host operation already in progress retains its indicator. Refresh actions are
  unavailable while busy. Supply translated `refreshLabel` and `refreshingLabel`.

The native playgrounds include editable, bounded, read-only, result-loading, empty, retry, and
English/Spanish examples. Run the package's unit, lint, ABI, and instrumentation gates. Emulator
checks and screenshots remain separate from physical TalkBack and consumer qualification.

### Authentication and media controls

`LumenPasswordField`, `LumenInputOTP`, `LumenTooltip`, and `LumenImageComparison` complete the
additional Compose controls planned for this candidate. React Native and SwiftUI expose the
advanced input contracts described below; adapter-specific APIs remain documented separately. See the [Compose package usage](../packages/compose/README.md)
for controlled state, native autofill hints, OTP normalization, tooltip state, and comparison bounds.
The playground uses synthetic credentials and locally drawn comparison images, with English/Spanish
labels. Native autofill hints are integration contracts; emulator semantics tests do not prove
provider suggestions, physical TalkBack behavior, or consumer qualification.

### Compose v4 product controls

The Android-specific catalog also includes `LumenTopAppBar`, `LumenSwipeActions`,
and `LumenAdaptiveListDetailScaffold`.

- App bars provide small, medium, and large sizes and named navigation/action slots. Remember a
  `LumenTopAppBarScrollBehavior` with `rememberLumenTopAppBarScrollBehavior`, then attach its
  `nestedScrollConnection` to the screen container. Pinned, enter-always, and exit-until-collapsed
  modes use native Material behavior. The bar handles top system insets; the application applies
  Scaffold content padding and owns back navigation.
- Swipe actions accept optional logical `startAction` and `endAction` values of `LumenSwipeAction`.
  Gestures respect RTL and return the row to rest before invoking the action. Transient swipe state
  is never restored, preventing operation replay. Visible buttons and custom accessibility actions
  expose the same operations without gestures. Set `enabled = false` while busy. Destructive
  actions use the danger intent; confirmation, undo, persistence and actual removal belong to the
  application. Use stable lazy-list keys for each record.
- Adaptive list/detail scaffolds are full-window layouts backed by Material Adaptive 1.3.0.
  Window size, posture and separating hinges determine the pane arrangement. A null `selectedKey`
  prioritizes the list and shows `emptyDetail` beside it in wide windows; a selection prioritizes
  detail in compact windows. Supply localized pane labels and `backLabel`. Selection and data are
  application-owned; save them with `rememberSaveable` or your existing state owner. The detail
  slot receives `(selectedKey, detailOnly)`; use `BackHandler(enabled = detailOnly)` to route system
  back through the same callback as the built-in compact Back button. The scaffold creates no
  back stack, owns no scroll container, and makes no network requests. Use the full-window
  List/detail playground pattern to verify resizing and selection restoration.

See the [Compose examples](../packages/compose/README.md#v4-product-controls). These components do
not expand the Wear artifact or imply equivalent APIs on other adapters. Emulator interactions and
rendering are separate from physical-device TalkBack and foldable qualification.

- `LumenPasswordField` starts masked, hides on blur or when editing is disabled, and uses native
  password/autofill hints. The application owns authentication, validation and submission. React
  Native retains native input props and refs; SwiftUI uses a String binding. New-password hints
  use the native hint where available, with password fallback on macOS 13.
- `LumenInputOTP` uses one native editor and a controlled value of at most 1–12 ASCII digits.
  Pasted Unicode decimal digits, spaces and hyphens are normalized; unrelated text and excess
  digits are rejected. Completion is emitted only for a changed full code and never verifies or
  submits it. Disabled/read-only fields cannot emit changes. Masking is optional. Native autofill
  hints require separate provider verification in the consuming application.
- `LumenImageComparison` controls the visible after-image fraction from zero to one. It clamps
  finite values and falls back to 0.5 for non-finite values, mirrors the reveal edge in RTL, and
  exposes one named adjustable control with a localized after percentage. React Native accepts
  native image sources, SwiftUI accepts view builders, and Compose accepts painters. Applications
  own image loading, analysis and editing.
- `LumenTooltip` and `LumenPullToRefresh` retain their Compose-specific entries.

React Native and SwiftUI number bounds and steps use complete, ungrouped ASCII decimal strings;
Compose uses `BigDecimal`. Every adapter preserves raw localized drafts and computes exact steps.
SwiftUI uses bounded decimal digit arrays, preserving the 128-character contract without narrowing
values through `Double` or Foundation `Decimal`.

Web `NumberField` retains browser-native number entry. Applications needing exact localized drafts
can compose a text input with Core `parseLumenDecimalDraft`, `isLumenDecimalInBounds` and
`stepLumenDecimalDraft`. This makes the stronger policy available across web and React Native.

SwiftUI autocomplete uses `Binding<Value?>` with Hashable option values; React Native uses strings.
Selection updates the query label before the selection callback/binding. The host clears stale
selection when queries change. Loading hides results; result errors can expose Retry. Disabling
or making the field read-only dismisses results without reopening them after re-enabling.

## Daily activity, conversion stages, and distributions

`LumenCalendarHeatmap`, `LumenFunnelChart`, and `LumenBoxPlot` are supported across React Native,
SwiftUI, and Compose. The calendar uses explicit Gregorian date-only bounds, funnels retain
supplied stages, and box plots render precomputed statistics. Every chart preserves missing values
and supplies a visible expandable exact data list plus an accessible alternative when hidden.
See [data visualization](data-visualization.md#calendars-funnels-and-box-plots) for contracts,
formatters, domain validation, and the boundary between application statistics and presentation.

## Native range filters

`LumenRangeSlider` is available in all three native adapters. React Native and SwiftUI compose two
independent Lumen sliders vertically so both endpoints remain reachable without overlapping thumbs.
Compose retains its Material two-thumb range slider. Both endpoints have independent localized
names and formatted spoken values. Applications own the interval, units, filtering and persistence.

Bounds must be finite, strictly increasing, and have a finite span. Values are clamped before display;
React Native and Compose reorder reversed endpoints. Swift uses `ClosedRange<Double>`, which already
requires ordered endpoints. Nonfinite values fall back to the corresponding bound. Display
normalization never writes to host state. Adjustment preserves the opposite endpoint and prevents
crossing; equal endpoints are valid. Read-only and disabled controls reject adjustment.

React Native uses `readonly [number, number]`, `min`, `max`, and an optional positive numeric `step`
(default: one hundredth of the span). SwiftUI uses a `Binding<ClosedRange<Double>>`, `in:`, and an
optional positive `step` (default: continuous). React Native and Swift snap explicit steps against
the full domain rather than changing the step origin when an endpoint moves. Compose uses
`valueRange` and `steps` (0–10,000 intermediate stops; zero means continuous). For 0–100 in increments
of ten, use `step={10}`, `step: 10`, or `steps = 9`, respectively. A step must be finite, positive,
and representable in its domain. Keep exact monetary arithmetic in the application.

```tsx
;<LumenRangeSlider
  label="Capacidad"
  value={capacity}
  onValueChange={setCapacity}
  min={0}
  max={100}
  step={10}
  startLabel="Mínimo"
  endLabel="Máximo"
  formatValue={value => `${value} %`}
/>
```

```swift
LumenRangeSlider("Capacidad", value: $capacity, in: 0...100, step: 10,
    startLabel: "Mínimo", endLabel: "Máximo", formatValue: { "\(Int($0)) %" })
```

```kotlin
LumenRangeSlider("Capacidad", capacity, { capacity = it }, valueRange = 0f..100f,
    steps = 9, startLabel = "Mínimo", endLabel = "Máximo", formatValue = { "${it.toInt()} %" })
```

## Native multiple selection

`LumenMultiSelect` is shared across React Native, SwiftUI and Compose. Compose takes
`LumenSelectionOption` results, while SwiftUI and React Native reuse their `LumenAutocompleteOption`
models. A controlled string set holds selections. Selection is
immediate; Done or outside dismissal closes the dialog without reverting changes. The application
owns `query`, filtering, asynchronous results, cancellation and retry. Loading and results errors
hide stale selectable results. Options require unique non-empty values and labels. Selections
absent from current results remain visible with their raw value as a fallback label and can be
removed; keep stable human-readable values or retain selected options in results when friendly
chip labels are needed. Disabled options cannot be selected or removed while present. Read-only
and disabled states dismiss selection and prevent edits. `errorMessage` is form validation;
`resultsErrorMessage` is a separate recoverable search failure. Localize search, completion,
empty/loading/retry, selection count and chip-removal labels.

See the [complete web-to-native audit](lumen-4-web-native-audit.md) for the remaining catalog gaps.

## Rating

`LumenRating` provides controlled whole-star selection in React Native, SwiftUI and
Compose. React Native takes `value`, `onValueChange`, `max`, `disabled`, `readOnly`
and `label`. SwiftUI takes a `Binding<Int>`, `maximum`, `readOnly` and a title,
using the environment for disabled state. Compose takes `value`, `onValueChange`,
`maximum`, `enabled`, `readOnly` and `label`. Each adapter accepts `formatOption`
for localized accessible option names. Zero denotes unrated. The resolved maximum
is bounded to 1 through 100 and display values are clamped without host mutation.
React Native's `resolveLumenRating` and native `LumenRatingModel` expose normalization
for application validation. Only an enabled, editable selection invokes an update.

Catalog integration and playground verification are tracked in
[native catalog parity completion](archive/native-catalog-parity-plan.md).

## Stepper, timeline and breadcrumb

`LumenStepper` presents a host-owned ordered workflow. Each `LumenStepItem` has a
stable ID, title and optional description. The zero-based `currentStep` resolves
to complete, current or upcoming (`LumenStepState`). Negative progress resolves
to the first step; progress at or beyond the item count means all steps are complete.
The component does not navigate or advance workflow state. Vertical layout is the
native default; horizontal layout scrolls to retain large text. `formatState`
localizes visible and accessible state labels. Duplicate or blank step IDs display the localized `invalidText` without partial steps. React Native accepts `orientation`;
SwiftUI and Compose use `horizontal`. React Native and Compose expose
`resolveLumenStepState`; SwiftUI exposes `LumenStepState.resolve`.

`LumenTimeline` contains `LumenTimelineItem` children and a localized group label.
Each item accepts application content and an optional decorative dot. Rich content
and its actions remain host-owned and independently accessible. SwiftUI uses view
builder slots and Compose uses a column content slot; React Native uses children.
Pass `isLast: true` (SwiftUI/Compose) or `isLast={true}` (React Native) on the final item to omit its connector. Event ordering, date formatting and requests belong to the application.

`LumenBreadcrumb` accepts a localized group label and stable `LumenBreadcrumbItem`
locations. The final location is the current page and cannot navigate. Earlier
locations emit their ID through `onNavigate`; the host performs routing. Disabled
locations reject navigation. `currentLabel` localizes current-page semantics, and
the trail scrolls horizontally. SwiftUI honors environment disabled state; React
Native accepts `disabled` and Compose accepts `enabled`. Empty trails are valid.

## Table and data table

`LumenTable` displays a localized label, `LumenTableColumn` definitions and stable
`LumenTableRow` records. Each `LumenTableCell` carries preformatted display text
and an optional typed `LumenTableSortValue`. Column keys and row IDs must be
nonempty and unique; invalid input displays `invalidLabel` without partial rows.
Missing cells use `missingLabel`. Native defaults use labelled record cards;
`layout` also supports a horizontally scrolling table with aligned columns.

`LumenDataTable` adds controlled sorting and selection. Manual sorting is the
default: sort requests do not reorder server rows. Explicit client mode sorts a
copy, keeps equal values in input order and places missing/nonfinite values last
in either direction. Mixed values have a consistent type order: numbers, booleans,
then localized text (reversed for descending); missing values always remain last.
`LumenTableSort` cycles ascending, descending and unsorted. Unknown keys and columns without sorting support do not reorder rows. `formatSort` localizes status labels.

React Native and Compose accept `sort`, `onSortChange`, `selectedIds` and
`onSelectionChange`; SwiftUI takes optional `sort` and `selection` bindings.
Selection uses stable IDs, retains filtered-out IDs and never changes disabled
records. The bulk action selects or deselects only visible enabled records, and
its labels are localizable through `selectAllLabel` and `deselectAllLabel`.
Disabled and read-only states block sort and selection changes.

Loading and error states hide stale table controls. `loadingLabel`, `emptyLabel`,
`error`, `retryLabel` and optional `onRetry` keep status and recovery host-owned.
Persistence, pagination, remote sorting, requests and cell formatting remain
application responsibilities. SwiftUI and Compose expose `LumenTableModel`,
`LumenTableSortMode`, `LumenTableSortDirection` and `LumenTableLayout`.
React Native exports `validateLumenTable`, `getLumenTableCell`,
`nextLumenTableSort`, `sortLumenTableRows`, `toggleLumenTableRow` and
`toggleLumenTableVisibleRows` for the same behaviors. JavaScript cell lookup
excludes inherited properties; an invalid locale falls back to the device locale.

```tsx
import { useState } from 'react'
import { LumenDataTable, type LumenTableSort } from '@santi020k/lumen-react-native'

function RecordsExample() {
  const [sort, setSort] = useState<LumenTableSort | null>(null)
  const [selectedIds, setSelectedIds] = useState(new Set<string>())

  return (
    <LumenDataTable
      label="Records"
      columns={[{ key: 'quantity', label: 'Quantity', sortable: true }]}
      rows={[{ id: 'one', label: 'First record', cells: { quantity: { text: '2', sortValue: 2 } } }]}
      sort={sort}
      onSortChange={setSort}
      sortMode="client"
      selectedIds={selectedIds}
      onSelectionChange={setSelectedIds}
    />
  )
}
```

```swift
struct RecordsExample: View {
    @State private var sort: LumenTableSort?
    @State private var selection: Set<String> = []

    var body: some View {
        LumenDataTable("Records",
            columns: [LumenTableColumn(key: "quantity", label: "Quantity", sortable: true)],
            rows: [LumenTableRow(id: "one", label: "First record",
                cells: ["quantity": LumenTableCell("2", sortValue: .number(2))])],
            sort: $sort, sortMode: .client, selection: $selection)
    }
}
```

```kotlin
@Composable
fun RecordsExample() {
    var sort by remember { mutableStateOf<LumenTableSort?>(null) }
    var selection by remember { mutableStateOf(emptySet<String>()) }
    LumenDataTable("Records",
        columns = listOf(LumenTableColumn("quantity", "Quantity", sortable = true)),
        rows = listOf(LumenTableRow("one", "First record",
            mapOf("quantity" to LumenTableCell("2", LumenTableSortValue.Number(2.0))))),
        sort = sort, sortMode = LumenTableSortMode.Client, onSortChange = { sort = it },
        selectedIds = selection, onSelectionChange = { selection = it })
}
```

## Tree

`LumenTree` provides controlled expansion and selection over a flat, validated
graph of `LumenTreeNode` records. `LumenTreeModel` exposes iterative graph
validation, paths, children, disabled inheritance, visible `LumenTreeRow` records
and controlled state updates. React Native additionally exports `LumenTreeProps`.
See the [Tree contract](native-parity/tree.md) for platform usage, status behavior,
localization and adversarial graph limits.

## QRCode and Cascader

`LumenQRCode` renders offline scanner-compatible values with explicit capacity
errors and localized accessible labels. Its React Native `LumenQRCodeProps`,
`LumenQRCodeCorrection`, `LumenQRCodeResult`, `encodeLumenQRCode` and
`lumenQRCodePath` contracts are detailed in the [QRCode guide](native-parity/qrcode.md).
SwiftUI additionally exposes `LumenQRCodeMatrix` and `LumenQRCodeError`.

`LumenCascader` uses `LumenCascaderModel` to browse branches and select controlled
leaf paths while retaining invalid or hidden host state. React Native exports
`LumenCascaderProps`. See the [Cascader guide](native-parity/cascader.md).

## Calendar

`LumenCalendar` controls a Gregorian month grid and selected civil day with
localized labels, inclusive bounds and event indicators. `LumenCalendarDay` and
`LumenCalendarEvent` describe civil dates and inclusive event intervals; hosts own
display-zone conversions. React Native exports `LumenCalendarProps`,
`isLumenCalendarDay`, `parseLumenCalendarDay`, `lumenCalendarDayKey`,
`lumenCalendarOrdinal`, `lumenCalendarDaysInMonth`, `addLumenCalendarDays`,
`addLumenCalendarMonths`, `lumenCalendarGrid`, `isLumenCalendarSelectable` and
`lumenCalendarEventsForDay`. See the [Calendar contract](native-parity/calendar.md).

## Civil calendar and native boards

`LumenCalendar` controls Gregorian month and date selection with inclusive bounds.
`LumenAgenda` groups timed and all-day events under civil-day headings; hosts own timezone conversion.
`LumenKanbanBoard` requests immutable moves between capacity-limited columns, and
`LumenKanbanColumn` provides standalone rich cards and controlled reorder. Both provide
localized accessible move alternatives alongside native dragging; drag auto-scrolling is absent.

See [Calendar](native-parity/calendar.md), [Agenda](native-parity/agenda.md),
[KanbanBoard](native-parity/kanban-board.md), and [KanbanColumn](native-parity/kanban-column.md)
for adapter APIs, state guards and validation boundaries.

`LumenSchedule` uses the same civil event model in a day/week wall-clock grid with
all-day bands, overlap lanes and accessible host move requests. Hosts own timezone
conversion, persistence and rescheduling policy. Pointer drag rescheduling is absent.
See the [Schedule contract](native-parity/schedule.md).

`LumenColorPicker` provides controlled sRGB/HSV edits with optional alpha and
localized palettes. Bounded hex/rgba parsing retains invalid drafts and preserves
latent hue at black or grayscale. See the [ColorPicker contract](native-parity/color-picker.md).

`LumenTreeSelect` reuses the validated Tree graph for hierarchical stable-ID
selection in a lazy native disclosure panel. `LumenTransfer` performs controlled
bidirectional moves while retaining unknown and disabled memberships. See the
[TreeSelect](native-parity/tree-select.md) and [Transfer](native-parity/transfer.md) contracts.

## Pending rich editor parity

The initial SwiftUI and Compose `LumenRichTextEditor` supports controlled UTF-16
selection and bold/italic/underline spans. Links, lists, headings, rich paste and
caret formatting remain absent. React Native rich editing remains explicitly
pending: the user declined a native editor dependency. The pure React Native
span helpers do not supply a rendered editor. See the
[limited editor contract](native-parity/rich-text-editor.md).

`LumenCarousel` pages controlled stable-ID slides using native scrolling, named
previous/next controls and selected indicators. Hosts render content; the component
does not autoplay or wrap. `LumenTooltip` provides localized contextual help through
controlled visibility on React Native/SwiftUI and native tooltip state on Compose.
Compose focusable popup dismissal preserves the screen when Back is pressed. See the
[Carousel](native-parity/carousel.md) and [Tooltip](native-parity/tooltip.md) contracts.

`LumenCommand` supplies controlled grouped search, highlight navigation and activation
requests. Hosts own execution and modal presentation. `LumenTreeGrid` reuses the Tree
graph for controlled disclosure and labeled native records; custom interactive cells
must honor disabled/read-only context. See the [Command](native-parity/command.md)
and [TreeGrid](native-parity/tree-grid.md) contracts.

`LumenTour` presents controlled native guided steps around host-measured targets.
Hosts own anchor layout, open state and current index. Missing targets retain
dismissible guidance; close remains usable during disabled/read-only/status states.

`LumenMentions` controls multiline text and UTF-16 selection atomically with literal
suggestion insertion. iOS/visionOS and Android preserve native composition. React Native
hosts provide `isComposing` when available and insertion validates final native editing
state. ASCII mention values and token boundaries are explicit native constraints.

## Catalog parity completion guides

Exact supported APIs and verification are recorded in the [Rating](native-parity/rating.md),
[Table](native-parity/table.md), [DataTable](native-parity/data-table.md),
[Breadcrumb](native-parity/breadcrumb.md), [Stepper](native-parity/stepper.md),
[Timeline](native-parity/timeline.md), [Tour](native-parity/tour.md), and
[Mentions](native-parity/mentions.md) guides. Native consumer, physical accessibility and release
qualification are separate from focused local checks.

## Progression compositions

For accessible rating, step progression and chronological content, use the
[native progression recipes](native-progression-recipes.md). They reuse the public Rating, Stepper and Timeline APIs with application-owned state, localization
and content ordering.

## Studio media workspace

`LumenMediaViewport`, `LumenMediaThumbnail` and `LumenMediaFilmstrip` provide reusable media
interaction in React Native, SwiftUI and Compose. See [Studio media workspaces](studio-media-workspaces.md)
for composition, host ownership and verification boundaries. The viewport supports iOS, macOS
and visionOS in SwiftUI; watchOS and tvOS hosts compose platform inspection controls.

Viewport values use `zoom` from one through the configured maximum (one through sixteen),
and normalized `x`/`y` from minus one through one. Fit clears pan. Nonfinite input normalizes
to fit. Actions and gestures emit controlled values; the host owns image loading and edits.
Pass translated `LumenMediaViewportLabels` and locale/environment formatting.

Thumbnails take a visible label, controlled selected state, optional positive order and ready,
loading or error state. Loading/error and disabled thumbnails cannot request selection. Supply
localized state labels. Filmstrips take a collection label, a host-formatted selection label and
native child content; compose named sibling LumenButton actions for reorder.

`LumenImageComparisonMode` adds reveal, side-by-side, before and after modes. Mode changes
retain the host-controlled reveal value. Only reveal mode exposes an adjustable slider.

## Dots

Four components share one visual line: loose dots mean work is pending, settled dots mean it's done.
Every adapter draws the same lattice with the same timing as the web components in
[Dots](visual-interactions.md#dots). React Native also provides [`LumenDotVeil`](visual-interactions.md#dot-veil) for spoilers and answers.

| Contract    | React Native      | SwiftUI           | Compose           | ArkUI (pilot)     |
| ----------- | ----------------- | ----------------- | ----------------- | ----------------- |
| Dot field   | `LumenDotField`   | `LumenDotField`   | `LumenDotField`   | `LumenDotField`   |
| Dot surface | `LumenDotSurface` | `LumenDotSurface` | `LumenDotSurface` | `LumenDotSurface` |
| Dot status  | `LumenDotStatus`  | `LumenDotStatus`  | `LumenDotStatus`  | `LumenDotStatus`  |
| Dot shape   | `LumenDotShape`   | `LumenDotShape`   | `LumenDotShape`   | `LumenDotShape`   |

The dots are decoration, so assistive technology skips them. Give a surface or a status a label when no
visible text says what is happening. A surface takes the size of its content from the start, and the
content can't be seen, pressed or read until the status is ready. Set the status from the real request,
never from a timer, and put the reason and a retry button beside a surface that failed. Use one large
field or surface per screen.

Animation stops when nothing moves, off screen and in the background. React Native, SwiftUI and Compose
show one still picture for each state when the system asks for reduced motion. ArkUI can't read that
setting on API 12, so its dots hold still until you pass `reducedMotion: false`.

The platforms differ where their drawing and input do:

- **Settling:** on Compose, the dots of a surface take the colors of its content from Android 9. On
  SwiftUI, React Native, ArkUI and earlier Android versions they settle in the tone and fade into the
  content.
- **Presses:** a field sends a ripple from a tap and leaves taps and scrolling to its content. tvOS and
  watchOS have no ripples.
- **Pointers:** a mouse or trackpad pushes dots apart on SwiftUI, Compose and ArkUI, not on React Native.
- **Shapes:** SwiftUI draws a `Shape`, Compose a `Painter`, and React Native and ArkUI one SVG path. In
  React Native Web, `LumenDotShape` shows the plain text or path.
- **Long text:** a shape keeps its text on one line. The text gets smaller to fit, except in React Native,
  so choose its `size` for the longest value there.
- **Status names:** the type of a dot status is `LumenDotStatusState`, because `LumenDotStatus` is the
  component.

The GPUI crates have the same components as `DotField`, `DotSurface`, `DotStatus` and `DotShape`. See the
dot components in [`lumen-gpui`](../packages/gpui/README.md#dot-components) and
[`lumen-gpui-ce`](../packages/gpui-ce/README.md#dot-components).

## AI and chat

The web AI components have shared native contracts in React Native, SwiftUI and Compose. They follow
the web design and decisions, and the host owns the conversation, transport, tools and authorization.

| Contract           | React Native             | SwiftUI                  | Compose                  | Shared behavior                                                       |
| ------------------ | ------------------------ | ------------------------ | ------------------------ | --------------------------------------------------------------------- |
| Message            | `LumenMessage`           | `LumenMessage`           | `LumenMessage`           | Assistant or user bubble aligned to its sender, with optional avatar  |
| Stream message     | `LumenStreamMessage`     | `LumenStreamMessage`     | `LumenStreamMessage`     | Status dot and one polite status announcement per change              |
| Prompt composer    | `LumenPromptComposer`    | `LumenPromptComposer`    | `LumenPromptComposer`    | Controlled prompt, send and stop actions, length limit, pending state |
| Reasoning          | `LumenReasoning`         | `LumenReasoning`         | `LumenReasoning`         | Opens while streaming and closes on completion unless toggled         |
| Message actions    | `LumenMessageActions`    | `LumenMessageActions`    | `LumenMessageActions`    | Copy, retry, and a rating that clears when pressed again              |
| Prompt suggestions | `LumenPromptSuggestions` | `LumenPromptSuggestions` | `LumenPromptSuggestions` | Wrapping starter prompts that report the chosen value                 |
| Tool activity      | `LumenToolActivity`      | `LumenToolActivity`      | `LumenToolActivity`      | Collapsed disclosure for tool status and results                      |
| Approval card      | `LumenApprovalCard`      | `LumenApprovalCard`      | `LumenApprovalCard`      | Approve or reject, both disabled once the request is decided          |
| Source citation    | `LumenSourceCitation`    | `LumenSourceCitation`    | `LumenSourceCitation`    | Named chip that opens only absolute http and https links              |

The status vocabularies match the web: `LumenStreamStatus` (idle, streaming, complete, error,
canceled), `LumenToolStatus` (queued, running, success, error, canceled) and `LumenApprovalStatus`
(pending, approved, rejected). Streamed and reasoning text is never a live region; only status labels
and copy results are announced.

React Native has no built-in clipboard, so `LumenMessageActions` shows Copy only when the host passes
`onCopy` and writes the clipboard itself, for example with `expo-clipboard`. SwiftUI and Compose write
the system clipboard from `copyValue`. `LumenSourceCitation` treats relative paths as inert natively;
route in-app links yourself.

## Everyday controls and information

These contracts use native selection, focus, and layout conventions. The application owns data,
validation, and the content of expandable or floating panels.

| Contract       | React Native          | SwiftUI               | Compose               | ArkUI (pilot)         |
| -------------- | --------------------- | --------------------- | --------------------- | --------------------- |
| Accordion      | `LumenAccordion`      | `LumenAccordion`      | `LumenAccordion`      | `LumenAccordion`      |
| Popover        | `LumenPopover`        | `.lumenPopover(...)`  | `LumenPopover`        | `LumenPopover`        |
| Toggle button  | `LumenToggleButton`   | `LumenToggleButton`   | `LumenToggleButton`   | `LumenToggleButton`   |
| Toggle group   | `LumenToggleGroup`    | `LumenToggleGroup`    | `LumenToggleGroup`    | `LumenToggleGroup`    |
| Checkbox group | `LumenCheckboxGroup`  | `LumenCheckboxGroup`  | `LumenCheckboxGroup`  | `LumenCheckboxGroup`  |
| Checkbox card  | `LumenCheckboxCard`   | `LumenCheckboxCard`   | `LumenCheckboxCard`   | `LumenCheckboxCard`   |
| Radio card     | `LumenRadioCardGroup` | `LumenRadioCardGroup` | `LumenRadioCardGroup` | `LumenRadioCardGroup` |
| Field set      | `LumenFieldSet`       | `LumenFieldSet`       | `LumenFieldSet`       | `LumenFieldSet`       |
| Form section   | `LumenFormSection`    | `LumenFormSection`    | `LumenFormSection`    | `LumenFormSection`    |
| Form actions   | `LumenFormActions`    | `LumenFormActions`    | `LumenFormActions`    | `LumenFormActions`    |
| Choice list    | `LumenChoiceList`     | `LumenChoiceList`     | `LumenChoiceList`     | `LumenChoiceList`     |
| Tag group      | `LumenTagGroup`       | `LumenTagGroup`       | `LumenTagGroup`       | `LumenTagGroup`       |
| Descriptions   | `LumenDescriptions`   | `LumenDescriptions`   | `LumenDescriptions`   | `LumenDescriptions`   |
| Status dot     | `LumenStatusDot`      | `LumenStatusDot`      | `LumenStatusDot`      | `LumenStatusDot`      |

Accordions support independent expansion or a single open section. Collapsed content is absent from
the accessibility tree. Toggle groups contain independent pressed buttons; a segmented control is the
single-choice alternative. Checkbox and radio cards make the entire card one selection target; keep
trailing content non-interactive. Checkbox groups expose their requirement and error at group level.
Tags request removal from their host and move focus to a surviving next or previous remove control
after the data changes, falling back to the group when no previous eligible control survives.
Descriptions read the term before the detail. In React Native, each item uses `id ?? label` as its
stable identity; provide unique IDs for repeated or changing labels. Duplicate identities are rejected.
Status dots remain decorative without a label
and stop pulsing when reduced motion is enabled.

React Native popovers present their anchored content in a native `Modal`, preserving surrounding
React contexts and local Lumen themes. Background interaction and accessibility follow native modal
semantics. Outside press, Escape, and Android Back request dismissal; focus returns to the trigger.
SwiftUI's `lumenPopover` modifier uses system popover presentation and retains the platform's
compact adaptation on older OS versions. Compose uses a focusable native `Popup`; ArkUI uses
non-modal `bindPopup` without a background mask. The documentation for each adapter records its
exact initializer and availability.

For timers, see [Timers and movement detail](#timers-and-movement-detail).

## Timers and movement detail

`LumenTimer` shares countdown and elapsed-time behavior across React Native, SwiftUI, and Compose.
Keep the absolute `to` or `from` instant in application state: React Native accepts a `Date`, epoch
milliseconds, or an ISO instant with an explicit offset; SwiftUI uses `Date`; Compose uses epoch
milliseconds. A missing or invalid instant shows `--:--`. Countdown seconds round up and elapsed
seconds round down, both clamped at zero. `format` selects a clock or duration units, and `units`
selects days, hours, minutes, and seconds in descending order.

Backgrounding pauses updates, while absolute time continues. On return, the display refreshes and a
countdown that was running reports completion once. Retargeting starts a new completion session;
initially expired targets stay silent. Clock corrections refresh the display without repeating a
completion callback. The timer has no animation. Its changing digits are not a live region:
`announce` defaults to off, with completion-only or minute announcements available. Localize
`completeLabel`. Compose uses platform ICU unit names on Android API 24+; on API 23, provide
`formatUnit` for translated units. SwiftUI follows the environment locale and React Native accepts
`locale`.

`LumenGauge` accepts optional `segments` from 2 through 24, matching web Meter. Invalid counts retain
the continuous ring, partial segments retain the precise value, and segmentation does not add focus
stops or change the formatted accessible value.

Native Kanban boards and columns retain their controlled column/state APIs and add optional
`onMove`. In React Native and SwiftUI, `LumenKanbanMoveDetail` includes `card`, `fromColumnId`,
`toColumnId`, `fromIndex`, and `toIndex`; indices are zero-based and the destination index is
measured after removing the source card. Compose reports the core shape: `itemId`, `fromColumn`,
`toColumn`, `beforeId`, the card the moved card now precedes, and `input`, `Keyboard` or `Pointer`. The callback follows an accepted local state update, including accessible reorder actions.
Invalid, disabled, capacity-rejected, and unchanged moves produce no callback. It is a move request,
not proof that persistence succeeded: applications own saving, authorization, failure recovery, and
user-facing confirmation.

## Form looks and layout

Native forms support `outline`, `filled`, `underline`, `quiet`, `soft` and `inset`. Use `soft` for a
rounded, tinted field and `inset` for a recessed field. Put the label at the `top`, `inside` or
`start`. By default the field has a box with its label on top.

| Setting        | SwiftUI                    | Compose                   | React Native          | ArkUI                          |
| -------------- | -------------------------- | ------------------------- | --------------------- | ------------------------------ |
| Look           | `.lumenFieldVariant(_:)`   | `LumenFormAppearance`     | `LumenFormAppearance` | `fieldVariant` on each field   |
| Label position | `.lumenLabelPlacement(_:)` | `LumenFormAppearance`     | `LumenFormAppearance` | `labelPlacement` on each field |
| Share of a row | `.lumenFieldSpan(_:)`      | `Modifier.lumenFieldSpan` | `LumenFieldSetItem`   | `span` on each set item        |
| Section line   | `showsDivider`             | `showDivider`             | `divider`             | `divider`                      |

- `LumenFieldGroup` still labels one control. `LumenFieldSet` is the frame that joins several, which
  the web calls `FieldGroup`.
- `LumenFormSection` puts its text beside the fields from 640 units of width. Turn its line off for
  the last section, or before a sticky `LumenFormActions`.
- `sticky` only draws the bar. Place it in the safe-area inset, bottom bar or footer of the screen.
- `LumenChoiceList` shows checkbox and radio cards as rows. Outside a list, cards also take the `tile`
  and `chip` variants. A chip shows only its label and icon.
- Labels at the start need 400 units of width, and return to the top at accessibility text sizes.
- Date fields and pickers that macOS draws keep the system look.

GPUI's `Input` takes `field_variant`, and the crate has `LumenFieldSet`, `LumenFormSection` and
`LumenFormActions`. The GPUI Community Edition crate has no form input.

## Forms, files and bulk actions

These contracts cover form feedback, files, grouped metrics and quick actions. The application owns
values, validation, files, selection and the actions themselves.

| Contract        | React Native          | SwiftUI               | Compose               |
| --------------- | --------------------- | --------------------- | --------------------- |
| Input group     | `LumenInputGroup`     | `LumenInputGroup`     | `LumenInputGroup`     |
| Character count | `LumenCharacterCount` | `LumenCharacterCount` | `LumenCharacterCount` |
| Error summary   | `LumenErrorSummary`   | `LumenErrorSummary`   | `LumenErrorSummary`   |
| Filter bar      | `LumenFilterBar`      | `LumenFilterBar`      | `LumenFilterBar`      |
| Selection bar   | `LumenSelectionBar`   | `LumenSelectionBar`   | `LumenSelectionBar`   |
| Attachment      | `LumenAttachment`     | `LumenAttachment`     | `LumenAttachment`     |
| Attachment list | `LumenAttachmentList` | `LumenAttachmentList` | `LumenAttachmentList` |
| Floating badge  | `LumenFloatingBadge`  | `LumenFloatingBadge`  | `LumenFloatingBadge`  |
| Stat group      | `LumenStatGroup`      | `LumenStatGroup`      | `LumenStatGroup`      |
| Steps           | `LumenSteps`          | `LumenSteps`          | `LumenSteps`          |
| Speed dial      | `LumenSpeedDial`      | `LumenSpeedDial`      | `LumenSpeedDial`      |

Character counts count graphemes, never truncate, and announce only when typing crosses a threshold
or the limit. Error summaries render nothing without errors; when errors appear they can take
accessibility focus, and each entry calls `onSelectError` so the host can focus its field. Selection
bars hide at zero and announce count changes at most every 750 ms; place them above the bottom safe
area. Floating badges are decorative by default, so include the count in the anchor's accessible
name. Speed dials close after an action, on an outside press, and on Back or Escape. Steps announce
each title with its displayed number. A speed dial action or active filter that repeats an earlier
value or id is left out on every platform; steps keep repeated ids.

## Utilities, notifications and selection lists

These contracts cover animated metrics, scheme and locale switches, toolbars, secrets, change
reviews, toast hosts and inline option lists. The application owns the values, the scheme, the
locale, secure storage and every action.

| Contract        | React Native          | SwiftUI               | Compose               |
| --------------- | --------------------- | --------------------- | --------------------- |
| Animated number | `LumenAnimatedNumber` | `LumenAnimatedNumber` | `LumenAnimatedNumber` |
| Theme toggle    | `LumenThemeToggle`    | `LumenThemeToggle`    | `LumenThemeToggle`    |
| Language toggle | `LumenLanguageToggle` | `LumenLanguageToggle` | `LumenLanguageToggle` |
| Toolbar         | `LumenToolbar`        | `LumenToolbar`        | `LumenToolbar`        |
| Secret value    | `LumenSecretValue`    | `LumenSecretValue`    | `LumenSecretValue`    |
| Change summary  | `LumenChangeSummary`  | `LumenChangeSummary`  | `LumenChangeSummary`  |
| Toast viewport  | `LumenToastViewport`  | `LumenToastViewport`  | `LumenToastViewport`  |
| List box        | `LumenListBox`        | `LumenListBox`        | `LumenListBox`        |

Animated numbers animate once when they appear and expose only the final formatted value; reduced
motion shows it at once. Theme and language toggles change nothing themselves: they report the next
scheme or locale for the host to apply. Secret values never derive the mask from the value, drop the
value when hidden unless `cacheOnHide` is set, and hide when the app leaves the foreground. React
Native copies through the host's `onCopy`; SwiftUI and Compose mark the copied value as sensitive
where the platform supports it. Render one toast viewport at the app root: it keeps three toasts
visible by default, closes the oldest first, and pauses a toast while it is touched or focused. List
boxes keep the first option for a repeated value; change summaries keep repeated rows.
