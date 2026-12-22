# SwiftUI recipes

Import `SwiftUI` and `LumenUI`. The examples use SF Symbols so they work without the icon bundle.
The host owns navigation, persistence, localization and network requests. Use `.localizedKey` for
keys in the host's string catalog and `.verbatim` for already-resolved labels.

## Search a remote collection

Present `LumenSearchDialog` in a sheet on iOS, macOS or visionOS. The system search field owns
text entry. Each trimmed, nonempty query starts a cancellable task. Dismissal or a query change
cancels it. The provider can cooperate by checking cancellation before expensive work.
A late response cannot replace newer results. An empty array shows the empty state. A thrown
error or duplicate or blank result ID shows Retry. The provider decides how to rank matches,
including results found through metadata outside the visible label.

```swift
struct SearchProjects: View {
    @State private var open = false
    @State private var query = ""
    let find: @Sendable (String) async throws -> [LumenCommandItem]
    let visit: (String) -> Void

    var body: some View {
        LumenButton("Find a project") { open = true }
            .sheet(isPresented: $open) {
                LumenSearchDialog(.localizedKey("Projects"), query: $query,
                                  prompt: .localizedKey("Project or owner"),
                                  search: find) { item in
                    visit(item.id)
                }
            }
    }
}
```

The dialog dismisses on selection. A disabled result remains visible. The query survives closing
because the parent owns it. Use `LumenCommand` for a local command palette with grouped commands
and keyboard navigation.

## Edit a field or submit a dialog

Use `LumenInlineEdit` when the edit fits on one line. It trims the draft before validation.
Return an error to keep the field open. Save updates the binding only if the value changed.
Return submits just the field and Escape discards its draft. The host can use a binding setter
for synchronous persistence. Keep a single default and cancel keyboard shortcut per presentation.

```swift
LumenInlineEdit(.localizedKey("Display name"), value: $displayName) { value in
    value.isEmpty ? .localizedKey("Enter a display name") : nil
}
```

For asynchronous work, mount `LumenDialogForm` in a sheet on iOS, macOS or visionOS.
Each field's focus name should match its identifier in `LumenFormErrors`. The form locks
dismissal, editing and repeat submission while awaiting the result. A thrown error shows the
localized failure label. Field errors move keyboard focus to the first focusable field and
appear in the summary. An empty error result closes the sheet.

```swift
struct RenameProject: View {
    @State private var open = false
    @State private var draft = ""
    let current: String
    let save: (String) async throws -> LumenFormErrors

    var body: some View {
        LumenButton("Rename") {
            draft = current
            open = true
        }
        .sheet(isPresented: $open) {
            LumenDialogForm(.localizedKey("Rename project"), initialFocus: "name",
                            submit: { try await save(draft) }) { focus, errors in
                let message = errors.fields.first { $0.name == "name" }?.message
                LumenTextField(.localizedKey("Project name"), text: $draft,
                               errorMessage: message.map(LumenTextContent.verbatim))
                    .focused(focus, equals: "name")
                    .submitLabel(.done)
            }
        }
    }
}
```

The app supplies already-localized server errors. After failure the field still contains the
draft. Reopening starts from the last committed name in this example. The host should avoid
setting `open` to false during a request unless it intends to cancel the presentation.
Return in a single-line field submits through the same pending guard as the default action.
Escape cancels. If an earlier field should advance instead, give that field
`.submitLabel(.next).onSubmit { focus.wrappedValue = "name" }.submitScope()` to handle
the event locally. Keep Return available for new lines in multiline editors.

## Keep watch settings small

On watchOS 9 and later, use a navigation stack and let native pickers and sliders handle
adjustments. Each settings row has either a passive value and one navigation action, or a
control that owns the interaction. The watch layout puts controls below the text.

```swift
struct WatchDeliverySettings: View {
    @State private var alerts = true
    @State private var minutes = 15
    @State private var volume: Float = 0.5

    var body: some View {
        NavigationStack {
            LumenScreen {
                LumenSettingsSection("Reminders") {
                    LumenSettingsRow("Notifications") {
                        LumenToggle("Notifications", isOn: $alerts)
                    }
                    LumenSettingsRow("Interval") {
                        LumenPicker("Interval", selection: $minutes, showsLabel: false) {
                            Text("15 minutes").tag(15)
                            Text("30 minutes").tag(30)
                        }
                    }
                }
                LumenSlider("Volume", value: $volume, in: 0...1, step: 0.05)
            }
        }
    }
}
```

A slider also accepts `CGFloat` and `Double`. To keep one undo step per gesture, capture the
original value on the first editing event. Commit only at the end, including when a vertical
scroll interrupts a drag. The host owns the undo stack and any permanent save.

```swift
@State private var gain: Float = 0.5
@State private var beforeEdit: Float?
@State private var history: [Float] = []

var gainControl: some View {
    VStack {
        LumenSlider("Gain", value: $gain, in: 0...1, step: 0.05) { editing in
            if editing {
                if beforeEdit == nil { beforeEdit = gain }
            } else {
                if let start = beforeEdit, start != gain { history.append(start) }
                beforeEdit = nil
            }
        }
        LumenButton("Undo", intent: .secondary, disabled: history.isEmpty) {
            if let previous = history.popLast() { gain = previous }
        }
    }
}
```

## Select a date or plan

For a reminder with native picker behavior, put the clock in the label and the resolved time
in the selected value. Use stable values as tags. On iOS 18, macOS 15, visionOS 2 and watchOS 11
or later, SwiftUI provides a dedicated current-value slot. Earlier versions put that content
beside the label.

```swift
LumenPicker(selection: $minutes, style: .menu) {
    Label("Notify me", systemImage: "clock")
} currentValueLabel: {
    LumenText(.verbatim(copy.notice(minutes)))
} content: {
    ForEach([15, 30, 60], id: \.self) { value in
        Text(verbatim: copy.notice(value)).tag(value)
    }
}
```

A compact date needs one activation target. Use a stable day ID, the full localized date as the
accessible name and a selected trait. Apply directional insets inside the label. Keep the
minimum hit area even when the visible text is short.

```swift
LumenButton(intent: selected ? .primary : .quiet, size: .sm, action: selectDay) {
    VStack {
        Text(verbatim: weekday)
        Text(verbatim: dayNumber)
    }
    .padding(.horizontal, LumenSpacing.xs)
    .frame(minWidth: 44, minHeight: 44)
}
.accessibilityLabel(Text(verbatim: fullDate))
.accessibilityAddTraits(selected ? .isSelected : [])
```

Use `LumenSelectionOption` to keep a stable value when the language, price or live count changes.
Radio groups, segmented controls and tabs read the supplied title and accessibility value.
The label builder accepts passive content. Keep a separate control for plan details or purchases.
A checkbox group keeps its own checked value and uses additional option information as a hint.

```swift
LumenRadioGroup(copy.plan, selection: $plan, options: [
    LumenSelectionOption(copy.basic, value: "basic"),
    LumenSelectionOption(copy.plus, value: "plus",
                         accessibilityValue: .verbatim(copy.plusPrice)) {
        VStack(alignment: .leading) {
            LumenText(.verbatim(copy.plus), variant: .label)
            LumenText(.verbatim(copy.plusPrice), variant: .caption)
            LumenBadge(.verbatim(copy.recommended), tone: .success)
                .accessory { LumenIcon(systemName: "checkmark", size: .sm) }
        }
    }
])
```

When a button already names the unread count, hide its decorative badge from accessibility.
Use the count in the button's localized label. It then has one name and one activation.

## Group independent actions above a pinned bar

For an informational panel, replace the old fill and border with `LumenCard` and retain the
existing content. Only set `action` when the entire card represents a single activation.
The following example uses a static card, individually selectable rows and independent actions
in a disclosure. An opaque safe-area inset keeps the last row reachable in a partial sheet.
Use the same pattern with `.top` for a pinned browser bar containing back, search and menu
controls. Each pin belongs to the scrolling container.

```swift
struct DeliveryChoices: View {
    @Binding var selected: String
    @State private var advanced = false
    @State private var reminders = false
    let options: [LumenSelectionOption<String>]
    let showDetails: (String) -> Void
    let copySummary: () -> Void
    let add: () -> Void
    let atCapacity: Bool

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: LumenSpacing.lg) {
                LumenSectionHeader("Delivery", count: String(options.count))
                LumenCard(padding: .none) {
                    VStack(spacing: 0) {
                        ForEach(options) { option in
                            if option.id != options.first?.id { LumenDivider() }
                            LumenListRow(isSelected: selected == option.id,
                                         action: { selected = option.id }) {
                                LumenIcon(systemName: "shippingbox")
                            } content: {
                                LumenText(.verbatim(option.title)).frame(minHeight: 44)
                            } trailing: {
                                LumenIconButton(systemName: "info.circle",
                                                label: .verbatim(option.title)) {
                                    showDetails(option.id)
                                }
                            }
                            .disabled(option.isDisabled)
                        }
                    }
                }
                LumenDisclosure("Schedule", isExpanded: $advanced) {
                    LumenToggle("Remind me", isOn: $reminders)
                }
            }
            .padding(.horizontal, LumenSpacing.lg)
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            LumenSurface(padding: .md) {
                LumenButtonGroup {
                    LumenButton("Copy", intent: .secondary, action: copySummary)
                    LumenButton("Add", disabled: atCapacity, action: add)
                }
                .frame(maxWidth: .infinity)
            }
        }
    }
}
```

The disclosure owns expansion. Keep controls in its body so closing it removes those controls
from the focus order. Apply the same boundary to crop controls, score explanations and sorting
pickers. Keep their domain IDs stable when data reloads or preparation finishes.

In the Apple playground choose **Radio card → Review plan**. The
[plan review sheet](https://github.com/santi020k/lumen/blob/main/apps/playground-apple/Sources/LumenApplePlayground/EverydayParityExamples.swift)
starts with a local draft. Change its billing interval, add two seats and use the minus button
after the card reaches capacity. Open **Schedule** and enable the reminder. Closing the
disclosure removes it from the focus order and reopening restores its checked value.
The [interaction test](https://github.com/santi020k/lumen/blob/main/apps/playground-apple/UITests/EverydayParityInteractionTests.swift)
scrolls to the reminder above the pinned action bar and checks both preview actions.

Reserve space inside the primary label for the overlay. Give each control its own name and
disable only the exhausted action. Use `>=` at capacity so lowering a quota below the current
count still allows removal.

```swift
ZStack(alignment: .trailing) {
    LumenCard(padding: .md, action: addSeat) {
        LumenText(.verbatim(copy.seats))
            .padding(.trailing, 44 + LumenSpacing.md)
            .frame(minHeight: 44)
    }
    .disabled(seats >= limit)
    LumenIconButton(systemName: "minus", label: .verbatim(copy.removeSeat),
                    disabled: seats == 0, action: removeSeat)
        .padding(.trailing, LumenSpacing.md)
}
```

Use the stable option ID in `ForEach`. Replacing the ID when a price, locale or count changes
resets child state and can also lose keyboard focus. In a scrolling sheet, attach the
`safeAreaInset` to the scroll view and let the keyboard adjust its visible area. Apply
`ignoresSafeArea` only to a decorative background. Reserve Return for the current primary
action and Escape for the current cancel action. Tab should reach each enabled sibling once.

| Container                             | Place the activation here                                                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Native `List`                         | Use `.listRowInsets(EdgeInsets())` when the Lumen row supplies all padding. Give sibling native buttons a plain style.     |
| `NavigationLink`                      | Use a static card as the label and attach the context menu to the link.                                                    |
| Menu or picker                        | Let the trigger own the action. Use a static surface for the label and supply the selected value separately.               |
| Media with an overlay                 | Put the primary card and a named accessory in a `ZStack` as siblings. Disable only the primary card at capacity.           |
| Static information                    | Combine the heading, image and body into one concise, localized summary. Keep any action outside that accessibility group. |
| Alert, confirmation dialog or toolbar | Use native actions with explicit roles. Keep the system divider inside system menus.                                       |

For a static media summary use `ViewThatFits(in: .horizontal)` with an `HStack` and a wrapping
`VStack` fallback. Use a solid surface under controls and separators over arbitrary photos.
`LumenDivider(orientation: .vertical)` needs a bounded height. Use solid surfaces for pinned
bars and reserve glass for decorative layers with a contrast-tested fallback.

When a rule distinguishes action groups over media, scope a stronger `line` token to the
controls. The solid surface keeps that rule independent of the photo's brightness.
The contrast fixture checks at least 3:1 against `surface` in both schemes for every preset.

```swift
let toolbarTheme = LumenNamedTheme.paper.overridingColors { colors, _ in
    colors.overriding(line: colors.inkSoft)
}
LumenSurface(padding: .sm) {
    HStack(spacing: LumenSpacing.md) {
        LumenIconButton(systemName: "crop", label: "Crop", action: crop)
        LumenDivider(orientation: .vertical).frame(height: 44)
        LumenIconButton(systemName: "rotate.left", label: "Rotate", action: rotate)
    }
}
.lumenThemeScope(toolbarTheme)
```

## Keep system actions and separate their targets

Use `role` for the platform meaning and `intent` for the appearance. A quiet icon can still
perform a destructive action. In a native alert or confirmation dialog, let SwiftUI manage its
own buttons. If a standalone control requires native styling, read the destructive tint from
the surrounding Lumen theme.

```swift
@Environment(\.lumenTheme) private var theme
@State private var confirming = false

var body: some View {
    LumenIconButton(systemName: "trash", label: "Remove photo",
                    intent: .quiet, tone: .danger, role: .destructive) {
        confirming = true
    }
    .confirmationDialog("Remove photo?", isPresented: $confirming) {
        Button("Remove", role: .destructive, action: remove)
        Button("Cancel", role: .cancel) {}
    }
}

var nativeDeleteAction: some View {
    Button("Remove", role: .destructive, action: remove)
        .buttonStyle(.bordered)
        .tint(theme.colors.danger)
}
```

A system picker owns its activation. Apply `LumenButtonStyle(intent: .secondary)` directly to
a `PhotosPicker` instead of wrapping it in a second button. For a custom icon label with
`LumenIconButtonStyle`, put the minimum target frame **inside** the label. For a Lumen-owned
action use `LumenIconButton` and keep the command name stable during loading. The playground's
**Icon button** example pairs **Search library** with a separate **Cancel search** button.

For a compact macOS status window, two 160-point minimum columns fit inside 360 points.
Format the values using the app locale. Let the group reflow on narrower windows.

```swift
LumenStatGroup(copy.activity, minimumWidth: 160) {
    LumenStat("Duration", value: elapsed, density: .compact, systemName: "clock")
    LumenStat("Sessions", value: sessions.formatted(.number.locale(locale)), density: .compact)
}
.frame(maxWidth: 360)
```

## Status, sharing and retry

Give a static status one focus stop. Pair semantic icon tones with explicit wording so color
never carries the only indication of a failure. A native share link keeps the export local
until the user chooses a destination. `fullWidth` expands the styled hit region.

```swift
HStack {
    LumenIcon(systemName: "checkmark.circle", tone: .success)
    LumenText(.verbatim(copy.exportReady))
}
.accessibilityElement(children: .combine)

LumenShareButton(.verbatim(copy.share), item: reportURL)
    .fullWidth(alignment: .leading)

LumenMenu(items: commands, accessibilityLabel: .verbatim(copy.moreActions)) {
    LumenIcon(systemName: "ellipsis")
}
```

Use a status bar for an ongoing task and a toast for a transient result. The host starts,
cancels and retries work. Announce each transition once when the task changes state. Only the
host should remove the toast when a choice succeeds or the user dismisses it. Avoid a timeout
while the choice is required. The toast and button group stack their actions when space is
short. Keep a stable task ID when the same operation changes from running to failed.

```swift
LumenStatusBar(.verbatim(copy.sending)) {
    LumenButton("Cancel", intent: .quiet, role: .cancel, action: cancel)
}

LumenToast(.verbatim(copy.sendFailed), onDismiss: dismiss,
           dismissLabel: .verbatim(copy.dismiss)) {
    LumenButtonGroup {
        LumenButton("Retry", action: retry)
        LumenButton("Keep draft", intent: .quiet, action: keepDraft)
    }
}
```

For loading media, keep the theme on the grid's parent. Unlabelled skeletons stay decorative.
A circular skeleton uses its height as its diameter. One parent announces the loading state.

```swift
LazyVGrid(columns: [GridItem(.adaptive(minimum: 96))]) {
    ForEach(0..<6, id: \.self) { _ in LumenSkeleton(height: 64, shape: .circle) }
}
.accessibilityElement(children: .ignore)
.accessibilityLabel(Text(verbatim: copy.loadingPhotos))
.lumenThemeScope(.mono)
```

## Bridge a host palette and language

Choose separate, opaque RGB colors for light and dark appearances. The brand accent overload
sets `brand`, `brandSolid`, `brandSoft`, `onBrand` and `accent` together. It retains a readable
foreground or selects black or white for a concrete RGB fill. Supply `brandSolid` and
`onBrand` explicitly for a pre-approved pair or a dynamic color. The santi020k theme keeps
its ink actions.

```swift
let product = LumenNamedTheme.paper.overridingColors { palette, scheme in
    let accent = scheme == .dark
        ? Color(red: 0.349, green: 0.773, blue: 0.573)
        : Color(red: 0.102, green: 0.439, blue: 0.294)
    return palette.overriding(brandAccent: accent)
}
```

In a phone field, set the locale for country names as well as the SwiftUI environment.
Refresh caller-supplied labels when the in-app language changes. Keep the existing number
and country binding. Import `LumenPhone` for this example.

```swift
LumenPhoneInput(copy.phone, value: $phone, locale: appLocale,
                invalidNumberMessage: copy.invalidPhone, numberLabel: copy.number,
                countrySelectorLabel: copy.countryCode, countryPickerTitle: copy.chooseCountry,
                countrySearchLabel: copy.searchCountries)
    .environment(\.locale, appLocale)
```

For device acceptance, switch between languages with different text lengths while the page
is open. Try right-to-left layout, the largest text size and a short sheet. Scroll until
the last action is visible, activate each sibling and confirm only its own callback runs.
Check VoiceOver names, selected traits, busy values and focus after cancellation or retry.
