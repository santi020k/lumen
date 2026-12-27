# Developed native patterns

Lumen patterns are production-shaped compositions of public components. They cover recurring
settings, collection, status, and action layouts without replacing SwiftUI, Jetpack Compose, or
React Native application architecture.

Use a pattern when several Lumen components repeatedly appear together but the application still
owns the data, navigation, persistence, asynchronous work, and domain decisions. Promote a pattern
to a public component only after at least two maintained consumers share its semantic purpose,
state model, and accessibility behavior.

## The native boundary

Lumen can provide its own presentation for a native concept when it adds semantic value while
delegating behavior to the platform. `LumenLink`, `LumenDateField`, and
`LumenFloatingActionButton` follow this model: Lumen supplies tokens and a focused API, while the
operating system retains URL opening, date selection, focus, and Material interaction behavior.

Keep these structures application-owned:

- SwiftUI `NavigationStack`, `NavigationSplitView`, `List`, scenes, toolbars, and WidgetKit
  timelines;
- Compose navigation, `Scaffold`, lazy collections, windows, and lifecycle handling;
- React Native routers, virtualized lists, safe-area ownership, and native module integration.

A Lumen sidebar row inside a native `List` can be a healthy future component. A replacement split
view would duplicate restoration, deep links, keyboard routing, window behavior, and OS evolution.

## Pattern: complete settings section

For editable settings in a sheet, keep the draft and saving state in the application. All three
adapters accept `dismissible` and `scrollable`: prevent interactive dismissal while saving, and
disable Lumen's scrolling wrapper when the child already owns a native lazy or virtualized list.
Ordinary layouts scroll the body with actions outside it. At large accessibility text sizes or
short mobile heights, headings and actions can join the scrolling region to remain reachable.

React Native sheets also accept `initialFocusRef` and `returnFocusRef` for explicit native control
focus after presentation and closing. Use mounted refs from the application's field and trigger;
test both screen-reader and keyboard focus on each operating system. Keep safe-area insets owned
by the existing application provider and pass `avoidKeyboard` for editable sheet content.

Localize every visible and spoken label together. In React Native and Compose, set `requiredLabel`
to `"obligatorio"` for required Spanish field groups, and supply `panelAccessibilityLabel` when the
selected tab's visible label needs more panel context. SwiftUI uses application localization for
the `Required` key. Do not translate stable selection values, IDs, or domain data.

Group settings with the platform's native form or scrolling container. Use `LumenSettingsRow` for
alignment and keep each trailing control independently focusable and named.

```swift
Form {
    Section("Updates") {
        LumenSettingsRow(
            "Automatic updates",
            description: "Download stable releases automatically.",
            systemName: "arrow.triangle.2.circlepath"
        ) {
            LumenToggle("Automatic updates", isOn: $automaticUpdates)
                .labelsHidden()
        }

        LumenPicker("Release channel", selection: $channel) {
            Text("Stable").tag(Channel.stable)
            Text("Preview").tag(Channel.preview)
        }
    }
}
```

Use `LumenFieldGroup` for validation and help text. Persistence, submission, destructive
confirmation, and Settings scene ownership stay in the application.

### Adaptive settings with a persistent notice

Keep the selected destination and the draft above both panes. On a phone, Back returns to the
list without losing edits. A wider window can show the list and editor together. In Compose,
use a stable route key, let the scaffold handle the layout and cap the editor width.

```kotlin
var page by rememberSaveable { mutableStateOf<String?>(null) }
LumenAdaptiveListDetailScaffold(
    selectedKey = page, onBack = { page = null },
    listLabel = "Settings", detailLabel = "Preferences",
    listPane = {
        LumenScreen {
            LumenSettingsSection("Preferences", rows = listOf(
                { LumenSettingsRow("Notifications", onClick = { page = "alerts" }) },
                { LumenSettingsRow("Language", onClick = { page = "language" }) }
            ))
        }
    },
    emptyDetail = { LumenEmptyState("Choose a preference") }
) { key, detailOnly ->
    BackHandler(enabled = detailOnly) { page = null }
    LumenScreen(maxWidth = 600.dp) {
        if (offline) {
            LumenBanner("Changes saved locally", variant = LumenBannerVariant.Warning,
                actions = { LumenButton(onClick = retry) { LumenText("Retry") } })
        }
        if (key == "alerts") NotificationPreferences() else LanguagePreferences()
    }
}
```

In SwiftUI, use the same selection model with a native split view. The sidebar collapses into
the navigation stack at compact widths. Keep confirmation for destructive changes in the host.
The example uses a nullable string selection and application-owned preference views.

```swift
NavigationSplitView {
    List(selection: $page) {
        NavigationLink("Notifications", value: "alerts")
        NavigationLink("Language", value: "language")
    }
    .navigationTitle("Settings")
} detail: {
    ScrollView {
        VStack(alignment: .leading, spacing: LumenSpacing.lg) {
            if offline {
                LumenBanner("Changes saved locally", variant: .warning) {
                    LumenButton("Retry", action: retry)
                }
            }
            switch page {
            case "alerts": NotificationPreferences()
            case "language": LanguagePreferences()
            default: Text("Choose a preference")
            }
        }
        .padding()
        .frame(maxWidth: 600)
    }
}
```

Leave out `onDismiss` while the condition needs attention. Include severity in the words and
give each action a clear name. For a short-lived result, update one toast ID per operation
with `LumenToastQueue` or `LumenToastViewportState`. Use polite announcements for routine
updates. Avoid announcing the same result through both the banner and the toast. Keep timer
ticks out of live regions. On a watch, give the ring a localized activity name using
`accessibilityLabel` or `Modifier.semantics`, and let the ring expose progress.

### Reproduce the accessibility layout

In either native playground, open Settings, choose English or Español in the localization
section and enable the accessibility gallery. Turn on the narrow preview, retry the simulated
sync, change language while synced and simulate offline again. The action should stay reachable,
the new state should survive the language change, and each stat should keep its label and value
together. Repeat in light and dark appearance with reduced motion and a keyboard or screen reader.
The preview uses local state and makes no network requests.

## Pattern: dense identity row

Compose leading identity, two-line metadata, status, and a native action without merging their
accessibility semantics.

```swift
LumenListRow {
    LumenAvatar(fallback: "LM", label: "Lumen workspace")
} content: {
    VStack(alignment: .leading, spacing: LumenSpacing.xs) {
        Text("Lumen workspace")
        Text("Edited five minutes ago").font(.caption)
    }
} trailing: {
    LumenMenu(items: workspaceActions) {
        LumenIcon(systemName: "ellipsis", label: "Workspace actions")
    }
}
```

Use the platform's native `List`, lazy collection, selection, swipe actions, context menu, and
keyboard commands around the row. Those containers own virtualization and navigation behavior.

In React Native, let long labels wrap inside `LumenListRow` rather than truncating the entire row.
Keep a separate, named control in the trailing slot:

```tsx
import {
  LumenAvatar,
  LumenIconButton,
  LumenListRow,
  LumenSectionHeader,
  LumenText
} from '@santi020k/lumen-react-native'
import { LumenChevronRightIconGraphic } from '@santi020k/lumen-react-native/icons/chevron-right'

export function WorkspaceRows({ onOpen }: { onOpen: () => void }) {
  return (
    <>
      <LumenSectionHeader title="Workspaces shared with your household" count="3" />
      <LumenListRow
        leading={<LumenAvatar fallback="LM" />}
        trailing={<LumenIconButton icon={LumenChevronRightIconGraphic} label="Open Lumen workspace" onPress={onOpen} />}
      >
        <LumenText variant="label">Lumen workspace</LumenText>
        <LumenText tone="muted">Edited five minutes ago</LumenText>
      </LumenListRow>
    </>
  )
}
```

The row reserves flexible space for its content and bounds trailing content. Section headings
also allow the title to shrink beside a count. At narrow widths or large text sizes, keep trailing
actions compact and move lengthy secondary descriptions into the row's main content. Verify the
application's actual longest translations and text scale.

## Pattern: asynchronous collection state

Render one clear collection state at a time:

1. Use a small set of unlabeled `LumenSkeleton` elements while the surrounding region announces
   loading once.
2. Use `LumenEmptyState` when a successful request contains no items.
3. Use `LumenBanner` for recoverable partial-data or disconnected states that coexist with content.
4. Use `LumenErrorState` when content cannot be shown, with one application-owned retry action.
5. Render rows in the platform's native lazy or virtualized collection after loading succeeds.

Do not let a presentation component start requests or decide retry policy. The application owns
cancellation, refresh, caching, and stale-data rules.
Follow the [error-handling guide](./error-handling.md) for error/offline classification, layout and
announcement choices, safe support references, and loading-safe retry examples for every native
adapter.

## Pattern: metric and status summary

Use `LumenSectionHeader` to name the region, then combine `LumenStat`, `LumenGauge`, `LumenBadge`,
and `LumenStatusBar`. Prefer adaptive platform layout rather than a fixed dashboard container.

```kotlin
Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
    LumenSectionHeader(title = "System health", count = "3")
    Row(horizontalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenStat(label = "Jobs", value = "12", tone = LumenMetricTone.Accent)
        LumenGauge(label = "Completion", value = 72f, valueLabel = "72 percent")
    }
    LumenStatusBar(message = "All services available", tone = LumenMetricTone.Success)
}
```

Live values, units, safety thresholds, chart interaction, and alert policy remain product-owned.
Always express status with text or an accessible symbol as well as color.

## Pattern: adaptive actions

Use `LumenButtonGroup` for a small, related action set. Let the surrounding view choose horizontal
or vertical orientation from its actual available width, Dynamic Type size, or window class. Keep
toolbar placement, keyboard commands, and navigation actions in their native containers.

Swift `LumenButton(loading: true, ...)` retains the label's layout space and overlays progress;
the button is disabled while loading. Keep the label content stable if constant dimensions matter,
and provide localized `loadingAccessibilityValue`. The application owns pending state and error
recovery, including keeping a dialog open when an operation fails.

## Pattern: immersive iPhone tabs

Keep top-level navigation in SwiftUI's native `TabView`, then opt into Lumen's availability-safe
enhancements. On iOS 26 and later the system tab bar minimizes while scrolling; earlier supported
iOS releases keep their standard tab presentation.

```swift
TabView(selection: $selection) {
    FeedView()
        .tabItem { Label("Feed", systemImage: "rectangle.stack") }
        .tag(Destination.feed)

    ProfileView()
        .tabItem { Label("Profile", systemImage: "person") }
        .tag(Destination.profile)
}
.lumenTabBarMinimizeBehavior(.onScrollDown)
.lumenTabViewBottomAccessory(isEnabled: upload != nil) {
    LumenTabAccessory {
        ExpandedUploadStatus(upload: upload)
    } compact: {
        CompactUploadStatus(upload: upload)
    }
}
```

The accessory can represent a mini player, active call, upload, recording, or persistent status.
Keep each tab's navigation path, scroll restoration, re-selection behavior, badges, and domain state
in the application. Avoid adding selection haptics that duplicate system feedback.

## Pattern: scroll-responsive Android and React Native navigation

Android and React Native can use the same interaction idea without imitating SwiftUI's tab API.
Compose observes the existing nested-scroll chain, while React Native receives the scroll offset
from the application's native list. Both use a movement threshold so small direction changes do not
make destinations flicker.

```kotlin
val navigationScrollState = rememberLumenNavigationBarScrollState()

Scaffold(
    modifier = Modifier.lumenNavigationBarScrollBehavior(navigationScrollState),
    bottomBar = {
        LumenNavigationBar(
            items = destinations,
            selectedValue = destination,
            onValueChange = ::selectDestination,
            scrollState = navigationScrollState
        )
    }
) { padding ->
    LazyColumn(contentPadding = padding) { /* application content */ }
}
```

```tsx
const navigation = useLumenNavigationBarVisibility({ threshold: 16 })

<FlatList
  data={items}
  onScroll={navigation.onScroll}
  scrollEventThrottle={16}
  renderItem={renderItem}
/>
<LumenCollapsibleNavigationBar
  items={destinations}
  value={destination}
  visible={navigation.visible}
  onValueChange={setDestination}
/>
```

Keep the list, scroll position, safe-area layout, router, and destination state application-owned.
Call `show()` after a destination switch when the new screen should begin with visible navigation.
Avoid scroll-responsive navigation when destinations are the only persistent way to recover from
the current screen or when the content does not provide enough scroll travel to reveal it naturally.

Use `onReselect` for a second activation of the current destination. The application can scroll its
own list to the top, refresh, or pop that destination's nested stack. Add a dot, short text, or count
badge to the destination model; retain meaningful text for assistive technology and avoid using a
badge as the only indication of urgent or destructive state.

For compact persistent activity, add `LumenNavigationAccessory` in React Native or
`LumenNavigationBarAccessory` in Compose. Mini players, uploads, calls, and recordings fit this
surface; full forms and multi-step workflows do not. Coordinate the accessory with the same scroll
state when it should collapse with bottom navigation.

On Android, prefer `LumenAdaptiveNavigationScaffold` for a full-window primary surface. Material
chooses a bottom bar or navigation rail from the current window and posture. A coordinated
`LumenFloatingActionButton` can remain visible, hide with navigation, or follow the freed space.

## Promotion checklist

A developed pattern is ready to become a component only when it:

- appears in at least two maintained products;
- has one stable semantic purpose and state model;
- removes meaningful repeated presentation or accessibility code;
- retains native focus, navigation, collection, and lifecycle behavior;
- supports loading, disabled, error, high-contrast, large-text, and reduced-motion conditions where
  applicable;
- can be verified in a real integration example and on supported device classes.

## Search, edit, and chart workspace

The React Native playground's Workspace example uses an app-owned bounded `FlatList` for 200
searchable records, a separate scrolling detail pane on wide windows, and a protected editing sheet.
Selection and draft state survive window resizing; Android Back returns from detail to the list.
The form passes safe-area insets and explicit focus targets, validates its required name, and
supports cancel and local save. English, Spanish, direction previews, and loading, empty, error,
retry, and success states exercise the same workflow. Direction previews are layout probes, not
proof of an Arabic translation or a physical screen-reader pass.

Open the Expo web preview with `?destination=examples&pattern=workspace`. The example owns its
scroll containers and must remain outside the other examples' surrounding `ScrollView`.

SwiftUI's Workspace example uses `NavigationSplitView` and native `List` selection outside the
page's scrolling wrapper. Its detail chart and protected edit sheet support English and Spanish;
the sheet's actions stack at accessibility text sizes. The Android Workspace example uses bounded
`LazyColumn` and detail panes, Back navigation, and `rememberSaveable` state for record names, notes,
selection, search, and drafts. These application examples do not add a library navigation router.

## Related actions at large text sizes

Native button groups treat horizontal orientation as a preference. React Native and Compose wrap
when needed, while SwiftUI falls back to a vertical layout when the row does not fit. All three
stack at accessibility text sizes. Keep action labels descriptive and allow the group to grow
vertically instead of fixing its height.

## Pattern: form submission errors

Keep the form and its drafts visible after an invalid submission. Use field error messages for
specific context, and compose an alert containing a concise summary and actions that move focus to
the corresponding native controls. The application owns the error collection and focus targets;
Lumen does not infer field identity or replace the form with ErrorState.

React Native can retain `TextInput` refs and call `focus()` from summary actions. Associate each
message through `LumenFieldGroup` and give each action a readable name such as “Review quantity.”
SwiftUI can pass its application-owned `@FocusState<Bool>` binding to NumberField and set it
from an alert action; Compose
can request focus using its application-owned `FocusRequester`.

```swift
@FocusState var quantityFocused: Bool

LumenAlert(variant: .destructive) {
    VStack(alignment: .leading, spacing: LumenSpacing.sm) {
        LumenText("Review the form", variant: .label)
        LumenButton("Review quantity", intent: .quiet) { quantityFocused = true }
    }
}
LumenNumberField("Quantity", text: $quantityDraft, min: "0", focused: $quantityFocused)
```

For advanced controls that compose several focusable children, use the platform's native focus
section or wrap the actual application-owned input when precise editor focus is required. Verify
summary-to-field focus in the consuming form on each target. Announce a new summary once, preserve
submitted values, and avoid announcing the same failure through both a summary and a toast. This
recipe intentionally retains native focus ownership and requires no extra public summary primitive.
