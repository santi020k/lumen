<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · SwiftUI</h1>

<p align="center">Apple-native components · Semantic themes · Shared foundations</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/tree/main/packages/swift"><img src="https://img.shields.io/badge/platform-SwiftUI-0369a0?style=flat-square" alt="SwiftUI package"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/Package.swift"><img src="https://img.shields.io/badge/SwiftPM-Package.swift-e34c26?style=flat-square" alt="Swift Package Manager manifest"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/apple">Documentation</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/swift">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `LumenUI for SwiftUI`

**On this page:** [Install](#install) · [Usage](#usage) · [Appearance presets](#appearance-presets) · [Resources](#resources)

<details>
<summary>Browse all sections</summary>

- [Install](#install)
- [Usage](#usage)
- [Runtime and localized text](#runtime-and-localized-text)
- [Appearance presets](#appearance-presets)
- [Data visualization](#data-visualization)
- [Advanced native inputs](#advanced-native-inputs)
- [Multiple selection](#multiple-selection)
- [Rating](#rating)
- [Progress, history and location](#progress-history-and-location)
- [Tables](#tables)
- [Tree](#tree)
- [QRCode and Cascader](#qrcode-and-cascader)
- [Maintainer checks](#maintainer-checks)
- [Everyday controls and content](#everyday-controls-and-content)
- [Resources](#resources)

</details>

`LumenUI` is Lumen's native SwiftUI package. Its foundations are generated from the same canonical
design tokens as the web, React Native, and Compose adapters.

Try the native components in [Lumen Playground on the App Store](https://apps.apple.com/app/id6805250815)
for iPhone, iPad, and Mac, or browse the
[Apple playground guide](https://lumen.santi020k.com/docs/apple/playground).

`LumenPhoneInput` lives in the `LumenPhone` product, with its flag images and a compact generated
metadata resource. Lumen owns the Swift parsing, validation, E.164, country-detection, formatting,
and picker behavior, so no other phone-number package is needed. Maintainers refresh that resource
with `pnpm run generate:swift-phone-metadata` when the workspace phone metadata is updated.

Widget extensions that only need semantic presentation should link the separate `LumenWidgetUI`
product documented in [`packages/swift-widget`](https://github.com/santi020k/lumen/tree/main/packages/swift-widget). It avoids linking the complete
application component catalog and keeps timelines, App Intents, deep links, and backgrounds owned
by the widget target.

Checkbox, radio-group, and segmented-control labels follow the active theme’s font,
including their supporting descriptions. Their native target sizes and Dynamic Type scaling remain
unchanged when switching themes.

## Action hierarchy and semantic tone

Solid success actions now choose readable black or white ink when the default on-brand color
fails 4.5:1 contrast. Explicit theme on-success overrides remain authoritative.

`LumenButton`, `LumenIconButton`, and their public styles accept optional `tone: .danger` or
`.success`. Keep `intent` as `.primary`, `.secondary`, or `.quiet` to choose prominence. Quiet
semantic actions remain transparent; secondary semantic actions use the tone mixed 8% into the
surface with no border, and their labels mix the tone with ink, as on the web. Disabled buttons use
a neutral muted surface, line border, and muted label at full opacity. Named theme status-text and
on-success overrides remain active.

Pointer hover and press feedback follow the active theme without changing control geometry.
Buttons, icon buttons, tabs, segmented choices, and actionable cards retain native keyboard
activation; disabled controls do not highlight on hover. Quiet actions keep a transparent surface,
so they can sit inside selected navigation rows without adding a second filled rectangle.
Mac loading indicators draw in the control's foreground color and pause under Reduce Motion.

The default theme draws the shared v6 depth from `LumenShadows`: cards, neutral alerts, primary
buttons, and fields rest on the small shadow and toasts on the large one, in the active color
scheme. Card borders mix the line color 55% toward the surface; alert, toast, banner, and badge
tones use opaque fills mixed from the tone, surface, and line colors. Focused fields draw a 2 pt
brand edge with a soft halo, and invalid fields a danger-mixed border at rest. Named themes with
their own elevation keep their treatment.

```swift
// Present confirmation before performing the destructive operation.
LumenButton("Delete workspace", intent: .primary, tone: .danger, role: .destructive) { confirmDelete() }
LumenButton("Remove device", intent: .quiet, tone: .danger, role: .destructive) { removeDevice() }
LumenButton("Connect", intent: .primary, tone: .success) { connect() }
```

Tone never infers `ButtonRole`: continue passing `.destructive` to the actual SwiftUI button.
System alerts, menus, and confirmation dialogs retain their platform presentation. For system-owned
controls, apply `LumenButtonStyle(intent: .secondary, tone: .danger)` where styling is appropriate.

Existing source needs no migration. Omitted tone retains existing intent rendering; an explicit
tone overrides the color of legacy `.danger`/`.success` intents, which remain prominent. Loading
indicators use the resolved foreground, and disabled/loading semantics and target sizes are unchanged.

## Install

Use Swift Package Manager with Swift 6. Lumen 7 installs from
`https://github.com/santi020k/lumen-swift`. An app that stays on Lumen 6 keeps
`https://github.com/santi020k/lumen` at **Exact Version** `6.1.0`; the
[v6 guide](https://github.com/santi020k/lumen/blob/v6.1.0/packages/swift/README.md#install) has the
matching manifest and product names.

### Lumen 7 in Xcode

Each stable release from v7 onward copies only the Swift package into this smaller repository.
Its [tags](https://github.com/santi020k/lumen-swift/tags) list the published versions. When upgrading, [replace the old dependency](https://lumen.santi020k.com/docs/migrations/v6-to-v7#5-update-swiftui-apps)
so the app and its extensions use the same package.

```text
https://github.com/santi020k/lumen-swift
```

In Xcode, choose **File → Add Package Dependencies** and paste
`https://github.com/santi020k/lumen-swift`. Choose **Exact Version**
`7.2.0` for reproducible builds or **Up to Next Major Version** from `7.2.0` to accept compatible
updates. Add `LumenUI` to your application target and use `import LumenUI` in your view. No npm
package, CocoaPod, or copied source is required.

### Lumen 7 in Package.swift

Merge these entries into your existing package and target dependencies.

```swift
dependencies: [
    .package(
        url: "https://github.com/santi020k/lumen-swift",
        exact: "7.2.0"
    )
],
targets: [
    .target(
        name: "YourApp",
        dependencies: [
            .product(name: "LumenUI", package: "lumen-swift")
        ]
    )
]
```

Add only the products the app uses. `LumenUI` and `LumenWidgetUI` carry no resources.
Link `LumenIcons`, `LumenPhone` or `LumenFonts` to include their files.

| Product         | Contents                                                                                                                   | Import                 |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `LumenUI`       | Theme, tokens and components. Icons are SF Symbols and text uses the system font.                                          | `import LumenUI`       |
| `LumenIcons`    | The shared icon catalog: `LumenIconName` and the `name:` and `icon:` initializers.                                         | `import LumenIcons`    |
| `LumenPhone`    | `LumenPhoneInput`, `LumenPhoneNumberView`, flags and phone metadata.                                                       | `import LumenPhone`    |
| `LumenFonts`    | Inter, Geist, JetBrains Mono, Manrope, Montserrat and Bricolage Grotesque, plus `LumenFonts.register()`.                   | `import LumenFonts`    |
| `LumenWidgetUI` | WidgetKit presentation. See [`packages/swift-widget`](https://github.com/santi020k/lumen/tree/main/packages/swift-widget). | `import LumenWidgetUI` |

`LumenIcons`, `LumenPhone` and `LumenFonts` depend on `LumenUI`. `LumenUI` and `LumenWidgetUI` share
one token module, so `LumenColors`, `LumenSpacing` and `LumenRadius` are the same types in both.

To accept compatible updates, use `.package(url: "https://github.com/santi020k/lumen-swift", from: "7.2.0")`.
Commit `Package.resolved` for applications, generated Xcode projects and CI builds. With an exact
pin, verify its `version` is `7.2.0` and its `revision` matches the mirror's `v7.2.0` tag before
shipping. XcodeGen projects use the same policy in
`project.yml` with `version: 7.2.0` for compatible updates or `exactVersion: 7.2.0` for an exact
pin. Deterministic project generators should declare the requirement in their checked-in source
and regenerate the project instead of patching the generated `.xcodeproj`.

## Settings in Lumen 7

Use `LumenScreen` for a scrollable, centered column. Group rows with `LumenSettingsSection`,
which accepts a heading, optional description and footer. Use `LumenSettingsLink` for web links
and `LumenAboutHeader` for the app mark, story and localized version and build text.
Inside a `NavigationStack`, `LumenSettingsNavigationLink` pushes an app-owned view.
`LumenTextContent.text` preserves SwiftUI localization. Use `.lumenButtonHorizontalInset(0)`
for a flush action without shrinking its touch height.

The [SwiftUI recipes](Recipes.md) show how to compose selected dates, grouped cards, native
navigation, pinned actions, localized feedback and undoable edits. Each example keeps a single
owner for every activation and its accessibility label.

## Search and edit on iOS, macOS and visionOS

Use [`LumenSearchDialog`](Recipes.md#search-a-remote-collection) for provider-backed search
inside a native sheet. It accepts a query binding and a cancellable async provider returning
`[LumenCommandItem]`. Blank input waits for a query. Failure offers a retry.

Use [`LumenDialogForm`](Recipes.md#edit-a-field-or-submit-a-dialog) in a sheet when a save must
finish before dismissal. The content builder receives a focus binding and `LumenFormErrors`.
Use the same field names for both. For a single read or edit value, `LumenInlineEdit` keeps
the draft local until validation succeeds and the user saves.

### Submit a form with `LumenFormState`

`LumenFormState` is an opt-in `ObservableObject` for a whole form outside a sheet. The values stay
in your own state. The form keeps the returned errors, submission status and focus requests.

- `submit(validate:action:)` runs your local checks first, including rules that compare fields,
  then the async action. The action returns `LumenFormErrors`, empty for success. A second
  submission while one runs is ignored, `reset()` drops a result that arrives later, a thrown
  error sets `.failed` with `failure`, and a cancelled task leaves no outcome.
- `message(for:)` gives a labelled field its messages, and `errors` feeds `LumenErrorSummary`.
- `binding(for:_:)` clears a field's errors when its value changes. Other fields and form-level
  messages stay. An edit also discards a late response for the previous draft.
- After rejected input, focus moves to the first field that can take it. `lumenFormFocus(_:focusedField:)`
  applies those requests and the summary links to your `@FocusState`.

```swift
struct SignUpForm: View {
    @StateObject private var form = LumenFormState()
    @FocusState private var focusedField: String?
    @State private var email = ""
    @State private var password = ""
    @State private var confirmation = ""
    let api: SignUpAPI

    var body: some View {
        VStack(alignment: .leading, spacing: LumenSpacing.md) {
            LumenErrorSummary(errors: form.errors, focusOnAppear: form.errors.firstFocusableField == nil) {
                form.focus($0.name)
            }
            LumenTextField(.verbatim("Email"), text: form.binding(for: "email", $email),
                           errorMessage: form.message(for: "email"))
                .focused($focusedField, equals: "email")
            LumenPasswordField("Password", text: form.binding(for: "password", $password),
                               errorMessage: form.errors.message(for: "password"), newPassword: true)
                .focused($focusedField, equals: "password")
            LumenPasswordField("Confirm password", text: form.binding(for: "confirmation", $confirmation),
                               errorMessage: form.errors.message(for: "confirmation"), newPassword: true)
                .focused($focusedField, equals: "confirmation")
            LumenButton("Create account", loading: form.isSubmitting) {
                Task {
                    await form.submit {
                        password == confirmation ? LumenFormErrors() : LumenFormErrors(fields: [
                            LumenFieldError(name: "confirmation", message: String(localized: "Passwords do not match"))
                        ])
                    } action: {
                        try await api.signUp(email: email, password: password)
                    }
                }
            }
        }
        .disabled(form.isSubmitting)
        .lumenFormFocus(form, focusedField: $focusedField)
    }
}
```

The form adds no copy of its own. Show your own message for `.failed`, and announce success in
the way your flow needs. `LumenFormErrors` also offers `messages(for:)`, `message(for:)`,
`firstFocusableField` and `removingField(_:)` for hosts that keep errors themselves.

## Workspace panels and support feedback

`LumenWorkspacePanel` keeps actions and body controls independent. Use `rail: true` for a
side heading on wide layouts. The heading stacks above the content in compact widths and
accessibility text sizes. Use `padded: false` when content owns its insets. For a navigation
rail use `LumenNavigationBar(selection:items:orientation:)` with `.vertical`. Its default is
the horizontal bottom bar.

`LumenThemeTypography(family: "Inter", headingFamily: "Manrope")` gives headings an independent
face. Enable both fonts before building the theme. An unavailable heading face uses the body face.

This iOS, macOS and visionOS support feedback recipe leaves the draft, validation, submission,
rate limits and retry timing with the host. Keep the draft on failure and clear it only on success.
Remove `inline: true` for a popover. Section help stays inline on watchOS and tvOS.

```swift
struct SupportFeedback: View {
    @Binding var draft: String
    let pending: Bool
    let error: LumenTextContent?
    let submit: (String) -> Void

    var body: some View {
        let message = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        LumenWorkspacePanel("Support", rail: true, content: {
            LumenSectionHeader("Feedback")
                .sectionHelp(.localizedKey("What should I include?"),
                             message: .localizedKey("Describe what happened. Omit passwords."), inline: true)
            LumenTextarea(.localizedKey("Message"), text: $draft, errorMessage: error, readOnly: pending)
            LumenButton("Send feedback", loading: pending, disabled: message.isEmpty) { submit(message) }
        })
    }
}
```

## Usage

After Xcode resolves the package, import `LumenUI` in the SwiftUI view that owns the application
surface and apply one theme near the root:

```swift
import SwiftUI
import LumenUI

struct AppContent: View {
    var body: some View {
        LumenSurface {
            LumenText("Welcome", variant: .title)
            LumenButton("Continue", action: continueFlow)
            LumenIconButton(
                systemName: "magnifyingglass",
                label: "Search",
                action: openSearch
            )
        }
    }
}

struct AppRoot: View {
    var body: some View {
        AppContent()
            .lumenTheme(.dark)
    }
}
```

## Runtime and localized text

String literals in existing component initializers continue to use SwiftUI's native localization
key behavior. When copy is chosen at runtime, use `LumenTextContent` to state whether SwiftUI should
resolve a localization key or resource, or render an application-resolved string verbatim:

```swift
LumenText(.localized(LocalizedStringResource("welcome.title")), variant: .title)
LumenText(.verbatim(profile.displayName))

LumenTextarea(
    .verbatim(copy.noteLabel),
    text: $note,
    description: .verbatim(copy.noteGuidance),
    errorMessage: note.isEmpty ? .verbatim(copy.noteRequired) : nil
)

LumenButton(
    .verbatim(copy.saveAction),
    loading: isSaving,
    loadingAccessibilityValue: .verbatim(copy.savingAction),
    action: save
)
```

`LumenText`, `LumenBadge`, `LumenSpinner`, text buttons, `LumenTextField`, `LumenTextarea`,
`LumenFieldGroup`, `LumenDateField`, `LumenEmptyState`, `LumenErrorState`, `LumenSectionHeader`,
`LumenToast`, `LumenIconButton`, `LumenProgress`, `LumenStatusBar`, `LumenShareButton` and
`LumenToggle` accept this contract. Date-field descriptions/errors, state
descriptions/reference labels, section subtitles, and icon-button accessibility labels preserve
the same localized-versus-verbatim distinction. Existing localized-key initializers remain available.
Locale selection, translation dictionaries, and persistence remain application-owned; changing the SwiftUI locale
environment or application copy state updates mounted views normally.

`LumenProgress` formats its accessible value as a percentage using the current SwiftUI locale.
The old `String` label remains verbatim. For custom wording, the formatter receives the clamped
fraction from zero through one and the current locale.

```swift
LumenProgress(value: completed, max: total, label: .verbatim(copy.upload)) { fraction, locale in
    fraction.formatted(.percent.precision(.fractionLength(1)).locale(locale))
}
```

`LumenDateField(selection:accessibilityLabel:...) { label }` accepts custom native label content while
preserving its bounds and validation hints. Its required `accessibilityLabel: LumenTextContent` names
the native picker directly, including when the visible label combines an icon and text. Match that name
to the visible label, using `.localized(...)` for catalog copy or `.verbatim(...)` for resolved copy.
This custom-label overload keeps the native picker; localized and runtime title initializers use the
styled field trigger and derive their accessible name from the title.

```swift
LumenDateField(selection: $releaseDate, accessibilityLabel: .verbatim("Publish on")) {
    HStack(spacing: LumenSpacing.sm) {
        LumenIcon(name: .calendar, size: .sm).accessibilityHidden(true)
        LumenText(.verbatim("Publish on"), variant: .label)
    }
}
```

A section header can use
`leading: { LumenIcon(name: .calendar) }` before its `actions` closure; the leading slot is decorative
and hidden from accessibility, so meaningful information belongs in the title or subtitle.
`LumenToast(..., dismissLabel: .verbatim(copy.dismiss))` gives its close button application-resolved
copy without changing the application's dismissal or announcement ownership.

### Character limits

`LumenTextField` and `LumenTextarea` accept `characterLimit` as a validation-only limit. It counts
user-perceived characters, matching web `CharacterCount`: a composed accent, emoji with skin tone,
family emoji, or flag counts once. It does not count UTF-16 code units like `PromptComposer.maxLength`.
The bound text is never truncated or rewritten, including paste, selection replacement and IME
marked text. The native editor keeps its selection and undo behavior. Zero, negative and limits
above one billion disable the limit, matching the shared web contract.

The counter shows remaining or excess characters; excess text receives invalid field styling and
an accessibility hint. An explicit error message takes precedence over that hint. The visible
counter does not post per-keystroke announcements, including during composition. Its default
`"\(remaining) characters left"` and `"\(excess) characters over the limit"` keys can be translated
and pluralized in the host's string catalog. Supply `characterCountLabel` for application-owned copy.

```swift
let count = LumenCharacterCountSnapshot(text: note, max: 280)

LumenTextarea(
    .verbatim(copy.noteLabel),
    text: $note,
    characterLimit: 280,
    characterCountLabel: { .verbatim(copy.remainingCharacters($0.remaining ?? 0)) }
)
LumenButton("Save", disabled: count.isOverLimit, action: save)
```

The application owns submission validation. `LumenCharacterCountSnapshot` exposes `count`, `max`,
optional `remaining` (negative over the limit), and `isOverLimit` for the same decision outside the
field. A limit does not silently disable unrelated actions or discard an already loaded long value.

`LumenDivider()` preserves the horizontal one-point separator. Use
`LumenDivider(orientation: .vertical).frame(height: 24)` in a bounded toolbar or split layout.
Both orientations remain decorative and use the theme's line token. Keep SwiftUI's native `Divider`
inside `Menu` and `contextMenu`, where the platform owns semantic command grouping.

### Form looks and layout

Set a form's look once on its container. Every setting is optional; without them, fields keep the
default box with the label on top.

```swift
ScrollView {
    LumenFormSection("Contact", description: "We only use this for order updates.") {
        LumenFieldGroup("Email", errorMessage: emailError) {
            LumenTextField("name@example.com", text: $email)
        }
        LumenFieldSet(legend: "Address") {
            LumenFieldGroup("Street") { LumenTextField("Street", text: $street) }
            LumenFieldGroup("City") { LumenTextField("City", text: $city) }.lumenFieldSpan(.half)
            LumenFieldGroup("Postal code") { LumenTextField("Postal code", text: $code) }.lumenFieldSpan(.half)
        }
    }
    LumenFormSection("Delivery", showsDivider: false) {
        LumenChoiceList(legend: "Speed") {
            LumenRadioCardGroup("Speed", selection: $speed, options: speeds)
        }
    }
}
.lumenFieldVariant(.filled)
.lumenLabelPlacement(.inside)
.safeAreaInset(edge: .bottom, spacing: 0) {
    LumenFormActions(status: status, sticky: true) { LumenButton("Save", action: save) }
}
```

- `lumenFieldVariant(_:)` takes `.outline`, `.filled`, `.underline`, `.quiet`, `.soft` or `.inset`.
  The nearest container wins. Use `.quiet` to edit content that is already there: it shows its frame on
  focus and errors. `.soft` is a brand-tinted field with rounder corners and no frame until focus or an
  error; Increase Contrast brings the frame back. `.inset` keeps the frame and adds an inner shadow.
- `lumenLabelPlacement(_:)` takes `.top`, `.inside` or `.start`. Controls without a single Lumen frame,
  such as checkboxes, code cells, date ranges and native macOS pickers, keep the label on top. `.start`
  needs 400 points of width and returns to the top at accessibility text sizes. A bare
  `LumenTextField` has no visible label, so wrap it in `LumenFieldGroup`.
- `LumenFieldGroup` labels one field. `LumenFieldSet` joins several in one frame, where
  `lumenFieldSpan(_:)` takes a `.full`, `.half` or `.third` row.
- `LumenFormSection` puts its text beside the fields from 640 points of width. Pass
  `showsDivider: false` to the last one.
- `LumenFormActions` announces status changes politely. `sticky` only draws the bar; place it with
  `safeAreaInset`.
- `LumenChoiceList` holds `LumenCheckboxCard` views or a `LumenRadioCardGroup` as rows, on iOS, macOS
  and visionOS.

### Control appearances

Everyday controls take an optional `appearance`. Leave it out to keep the default look. The case
names match Compose's `Lumen*Appearance` enums and the React Native string unions.

```swift
LumenCheckbox("Email updates", isChecked: $subscribed, appearance: .tinted)
LumenRadioGroup("Plan", selection: $plan, options: plans, appearance: .row)
LumenTabs("Sections", selection: $section, options: sections, appearance: .underline) { section in
    SectionView(section)
}
LumenSegmentedControl("View", selection: $layout, options: [
    LumenSelectionOption("Grid", value: .grid) { Image(systemName: "square.grid.2x2") },
    LumenSelectionOption("List", value: .list) { Image(systemName: "list.bullet") },
], appearance: .icons)
LumenToggle("Wi-Fi", isOn: $wifi, appearance: .icon)
LumenSlider("Quality", value: $quality, in: 0...10, step: 1, appearance: .labeled)
LumenRating("Score", value: $score, appearance: .hearts)
LumenTextField("Name", text: $name, appearance: .minimal)
```

| Control                 | `appearance` cases                           | Notes                                                                                                                                  |
| ----------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `LumenCheckbox`         | `.solid`, `.tinted`, `.outlined`, `.compact` | The mixed state and disabled look are unchanged.                                                                                       |
| `LumenRadioGroup`       | `.ring`, `.solid`, `.trailing`, `.row`       | `.row` frames each option and tints the selected one.                                                                                  |
| `LumenTabs`             | `.track`, `.underline`, `.pill`              | Keyboard focus and arrow keys work the same in every look.                                                                             |
| `LumenSegmentedControl` | `.compact`, `.fill`, `.icons`                | With `.icons`, the option title is the accessible name.                                                                                |
| `LumenToggle`           | `.standard`, `.compact`, `.icon`             | `.icon` adds a check or cross to the knob. The row keeps its 44-point target.                                                          |
| `LumenToggleGroup`      | `.connected`, `.separated`, `.pill`          | Inside a `LumenToolbar`, the toolbar's look applies.                                                                                   |
| `LumenSlider`           | `.continuous`, `.stepped`, `.labeled`        | Ticks come from `step`. `.continuous` hides them, and `.labeled` adds the bounds below the track.                                      |
| `LumenRating`           | `.stars`, `.hearts`, `.numbers`              | `.numbers` highlights only the chosen score.                                                                                           |
| `LumenTextField`        | `.outlined`, `.filled`, `.minimal`           | These set the field's `LumenFieldVariant` (`.outline`, `.filled` or `.underline`) and override `lumenFieldVariant(_:)` for that field. |

Empty checkboxes and radio marks both draw a muted-ink edge, so an unselected option stays visible
next to divider lines. A stepped slider draws its thumb on the nearest step; format `valueLabel`
from `LumenSlider.displayedValue(_:in:step:)` so the label moves with the thumb. A tab list that
overflows scrolls and fades the edge that has more tabs past it.

#### SwiftUI variants

SwiftUI adds variants as modifiers, so they combine with any `appearance` and existing
initializers keep their signatures. Every variant keeps a 44-point target and the theme tokens.

```swift
LumenCheckbox("Email updates", isChecked: $subscribed, description: "Weekly summary")
    .markShape(.circular)
    .layout(.card)
LumenRadioGroup("Plan", selection: $plan, options: plans.map { plan in
    LumenSelectionOption(plan.title, value: plan.id).icon { Image(systemName: plan.symbol) }
})
.layout(.tiles)
LumenTabs("Mail", selection: $box, options: [
    LumenSelectionOption("Inbox", value: .inbox).icon { Image(systemName: "tray") }.badge("3"),
    LumenSelectionOption("Sent", value: .sent).icon { Image(systemName: "arrow.up") },
]) { box in MailList(box) }
.tabLabels(.iconAndTitle)
.fillsWidth()
LumenTextField("Project name", text: $name).persistentLabel(placeholder: "Atlas")
```

| Modifier                                       | Values                                         | Notes                                                                                                            |
| ---------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `LumenCheckbox.markShape(_:)`                  | `.square` (default), `.rounded`, `.circular`   | The mark keeps its size, so rows still line up.                                                                  |
| `LumenCheckbox.layout(_:)`                     | `.inline` (default), `.card`, `.row`           | `.card` is a selectable card that tints when checked; `.row` puts the mark at the trailing edge over a hairline. |
| `LumenRadioGroup.layout(_:)`                   | `.vertical` (default), `.horizontal`, `.tiles` | `.horizontal` stacks when it doesn't fit or at accessibility sizes. Tiles show the option icon above the title.  |
| `LumenSelectionOption.icon(_:)`                | Any view                                       | Drawn by radio groups and by tabs with an icon label style. The title stays the accessible name.                 |
| `LumenSelectionOption.badge(_:)`               | A short string                                 | Tabs draw it after the title and read it after the selection state.                                              |
| `LumenTabs.tabLabels(_:)`                      | `.title` (default), `.icon`, `.iconAndTitle`   | Icon-only tabs are at least 44 points wide. Tabs without an icon keep their title.                               |
| `LumenTabs.fillsWidth(_:)`                     | `Bool`                                         | Tabs share the offered width equally and still scroll when they don't fit.                                       |
| `LumenTextField.persistentLabel(placeholder:)` | An optional placeholder                        | Keeps the title above the field while it holds text. The placeholder uses muted ink for contrast.                |

These variants are SwiftUI-only for now; Compose and React Native keep the shared `appearance` cases.

### Native composition

Selection controls also use native localization keys for their accessibility state values.
Translate `Checked` and `Not checked` for Checkbox, `Selected` and `Not selected` for
RadioGroup, SegmentedControl, and Tabs, `Expanded` and `Collapsed` for Disclosure, and the
interpolated `"\(length) digits"` length InputOTP announces in the consuming application's string
catalog.

`LumenPicker("Theme", selection: ...)` displays the selected option using the native picker label.
Use `currentValueLabel` only when supplying a custom selected-value presentation. On iOS and
visionOS, automatic and menu pickers keep the system menu inside a Lumen field. A title-only
picker uses the title as its accessible name. Pair it with `LumenFieldGroup` for a visible
heading. A custom label stays available to the native picker, including any icon or swatch.
macOS keeps its native pop-up button.

Rich native form composition remains controlled by the application:

```swift
LumenPicker(selection: $accent, style: .menu) {
    Label("Accent", systemImage: "paintpalette")
} currentValueLabel: {
    HStack { Circle().fill(accent.color).frame(width: 12, height: 12); Text(accent.name) }
} content: {
    ForEach(Accent.allCases) { option in Text(option.name).tag(option) }
}

LumenTextarea(.localizedKey("Caption"), text: $caption, lineLimit: 2...6) {
    LumenButton("Assist", intent: .quiet, size: .sm, action: suggestCaption)
}
```

Use `LumenSlider(..., onEditingChanged:)` to begin and end an application-owned undo group.
`valueLabel` supplies the adjustable control's accessible value as well as its visible value.
Use `Float`, `CGFloat` or `Double` for the binding, bounds and step. iOS 16 and watchOS use the
native slider. iOS 17 and later, macOS and visionOS use the Lumen track with keyboard adjustment.
Use `tone` to color the thumb and active track with a `LumenMetricTone` from the current palette.
The default is `.brand`. Pass `activeColor` for a product scale. Disabled sliders use muted ink.
Include the meaning in `valueLabel` so it remains available without color.
Set `showsLabel: false` when a setting has its own heading.
The adjustable control keeps its accessible name and value.

```swift
LumenSlider(
    "Minimum speed",
    value: $minimumSpeed,
    in: 1_000...5_000,
    step: 100,
    valueLabel: "\(Int(minimumSpeed)) RPM, \(speedDescription)",
    showsLabel: false,
    tone: speedTone
)
```

Without `valueLabel`, the slider retains the platform's value announcement. For signed adjustments,
mark the neutral position and opt into detents. On Lumen tracks, `resettable` reserves taps for
double-tap reset. The named reset action also works with assistive technology. Record one undo
entry per completed change in the host app.

```swift
LumenSlider("Exposure", value: $exposure, in: -2...2)
    .neutralValue(0)
    .resettable(to: 0)
    .hapticDetents([0])
    .onEditingCompleted { initial, final in recordExposureChange(initial, final) }
```

### Photo editing controls

For an edge-to-edge comparison, supply the same crop and aspect ratio to both images. The binding
tracks the visible fraction of the edited image, starting at the leading edge. The default framed
comparison still uses a separate slider. The interactive handle replaces that slider.

```swift
LumenImageComparison("Compare", value: $reveal, beforeLabel: "Original", afterLabel: "Edited",
                     aspectRatio: photoRatio) {
    original.resizable().scaledToFit()
} after: {
    edited.resizable().scaledToFit()
}
.stage(.fullBleed)
.labelPlacement(.overlay)
.revealHandle(.interactive)
```

Use `LumenMediaViewport` with `grid: .thirds`, `.quarters` or `.golden` for fixed composition guides.
Double-tap a point to zoom around it and double-tap again to fit. Set `doubleTapZoom` to change
the default 2× zoom. Pinch, pan and toolbar actions share the same viewport binding.

Inside `LumenMediaFilmstrip`, pass a `LumenMediaThumbnailScore` with a short display value and
a spoken label to each scored `LumenMediaThumbnail`. Use `state: .loading` with a localized
`stateLabel` while processing. Supply `LumenMediaThumbnailAction` values for the actions menu.
The app owns the image, its score and all edits.

```swift
LumenToolPalette("Adjustments", selection: $tool, tools: [
    LumenToolPaletteItem(id: "light", label: "Exposure", systemName: "sun.max",
                         isModified: exposure != 0),
    LumenToolPaletteItem(id: "crop", label: "Crop", systemName: "crop")
])
```

Bind `tool` to an optional string ID. Supply localized tool names and a `modifiedLabel` for
the spoken equivalent of the modified indicator.

For an app that follows the host appearance, use `.lumenTheme(.system)`. Store a
`LumenColorScheme` in settings to offer System, Light and Dark. Its raw values are
`system`, `light` and `dark`. The following root keeps the two product palettes together.

```swift
struct ThemedAppRoot: View {
    @AppStorage("appearance") private var appearance: LumenColorScheme = .system

    private let product = LumenNamedTheme.studio.overridingColors { colors, _ in
        colors.overriding(brand: Color("BrandAccent"), brandSoft: Color("BrandAccentSoft"))
    }

    var body: some View {
        AppContent()
            .lumenTheme(LumenTheme(product, scheme: appearance), enforceColorScheme: true)
    }
}
```

With `.system`, the modifier follows SwiftUI's current appearance even when enforcement is on.
Light and dark choices set a window preference only with enforcement. If your app owns the
preference, pass `appearance.preferredColorScheme` to SwiftUI's `.preferredColorScheme(_:)`.
The installed theme always reports `.light` or `.dark`. Outside a view, call
`theme.resolved(for: colorScheme)` before reading colors. Until resolution a paired theme exposes
its light palette. A single `LumenTheme(colors:scheme:)` keeps its supplied colors in both modes.
Use `LumenNamedTheme(light:dark:)` when your app supplies two complete palettes.

Apply the modifier to every independent scene that presents Lumen content, including macOS window,
settings, menu-bar, widget, and preview roots. By default, system appearance changes remain
application-owned while Lumen components read the supplied palette. Pass `enforceColorScheme: true`
to set the scene's appearance from the theme's scheme. With `applyTint: false`, Lumen does not
replace an application-owned native tint.

Without `enforceColorScheme: true`, Lumen leaves the host's appearance preference untouched in either
modifier order. A caller's `.preferredColorScheme(.dark)` or `.preferredColorScheme(.light)` remains
effective whether it appears before or after `.lumenTheme(...)`; without a caller preference, the
host appearance is inherited. The supplied Lumen palette still determines Lumen semantic colors.

`LumenSurface` and `LumenCard` expose semantic padding and radius options. The larger `.xl`,
`.size2xl`, and `.size3xl` radii support app-owned mobile cards and media surfaces without literal
corner values.

The native set includes Text, Icon, IconButton, Surface, Button, ButtonGroup, TextField, Textarea,
FieldGroup, Toggle, SettingsRow, Checkbox, RadioGroup, SegmentedControl, Tabs, Chip, Picker, Slider,
DateField, DateRangeField, PhoneInput, Link,
SearchField, Badge, Divider, Spinner, Card, Alert, Toast, Banner, Progress, Skeleton, Graphic,
Backdrop, Illustration, Image, Disclosure, EmptyState, ErrorState,
ListRow, Stat, Gauge, SectionHeader, StatusBar, and Avatar. macOS additionally includes a keyboard
ShortcutRecorder and searchable SF Symbols picker.

On macOS, a focused `LumenTabs` button displays a focus ring. Left and Right move focus and
selection together, skip disabled tabs, and wrap in the current layout direction. On macOS 14
and later, Space and Return activate the focused tab. macOS 13 uses native button activation and
the system keyboard navigation setting.

Native presentation is available through `.lumenAlertDialog`, `.lumenSheet`, `LumenMenu`, and
`LumenShareButton`; the application continues to own presentation state and shared content.
Application-resolved MultiSelect labels and SectionHeader count strings remain verbatim, including
Markdown characters and strings that also occur in a localization catalog.
Sheets scroll their content by default and keep actions outside the ordinary scrolling body.
They fill with the theme surface (iOS 16.4, macOS 13.3, tvOS 16.4, and watchOS 9.4 or later) and
use the web dialog type: an 18 pt semibold ink title over a 14 pt soft description. The header and
footer hairlines appear only while the body scrolls beneath them; the dimming behind the sheet and
the confirmation alert stay system-owned, as do `LumenMenu` and the Tooltip popover.
At accessibility text sizes or compact iPhone heights, the complete sheet scrolls so headings and
actions remain reachable. Set `scrollable: false` when the content already owns a native `List` or
scroll container. Set `dismissible: false` to prevent interactive dismissal while saving; the
application can still close the sheet through its binding. Dense list rows and section headers
stack their independent content and actions at accessibility text sizes. Section headers use an
18 pt bold title, a muted 14 pt description, a capsule count pill, and quiet styling for plain
trailing buttons. Settings rows use a 15 pt semibold label over a 13 pt muted description, and
avatar initials are bold ink sized to the avatar. Skeletons pulse between full and 55% opacity
every 1.6 seconds and hold still when Reduce Motion is on. Use `LumenSkeleton(pattern: .dots)`
to fill any shape with dots. Without a pattern, skeletons are dotted in the Dots theme and solid
elsewhere. Increase Contrast makes the default fill solid in Dots too. An explicit
`pattern: .dots` or `pattern: .solid` always wins.
`LumenTour` dims its surroundings with
the shared modal scrim: the web's ink tint at 48% in light schemes and black at 60% in dark schemes
or with Reduce Transparency.
`LumenNavigationBar` selects among a small set of peer destinations while the application retains
ownership of its `NavigationStack`, `NavigationSplitView`, deep links, and restoration state. Items
support accessible dot, text, and capped count badges; `onReselect` lets the application scroll its
active content to the top or pop its nested stack. The selected destination sits on a brand-soft
pill with a brand icon and an ink label; every label is 12 pt medium, so selection never reflows the
bar.
Native `TabView` screens can opt into `.lumenTabBarMinimizeBehavior(...)` and attach adaptive
expanded/compact content with `.lumenTabViewBottomAccessory` and `LumenTabAccessory`. iOS 26 uses
the system tab behavior; earlier supported iOS releases retain the normal tab bar and use a
token-aware safe-area accessory fallback.
Components preserve Dynamic Type, SwiftUI environment behavior, and native accessibility instead
of reproducing DOM behavior. `LumenUI` draws its own chrome, such as chevrons, check marks, close
buttons and status icons, with SF Symbols, and every component that shows an icon takes
`systemName:`.

The `LumenIcons` product adds `LumenIconName`, the canonical Lucide interface icons and namespaced
Font Awesome Free brands used by web, React Native, and Compose. Import it to use
`LumenIcon(name: .search)`, `LumenIcon(name: .brandGithub)`, or
`LumenIconButton(name: .settings, ...)` for cross-platform product interfaces. With it,
`LumenEmptyState`, `LumenBanner`, `LumenStat`, `LumenGauge`, `LumenStatusBar`, `LumenSettingsRow`,
`LumenMenuItem`, `LumenAttachment`, `LumenToggleButton`, `LumenCheckboxCard`, `LumenSpeedDialAction`,
`LumenTooltip`, `LumenWatchStatus`, and `LumenNavigationItem` (with `selectedIcon:`) also take
`icon: LumenIconName`, and `Image(lumenIcon: .house)` returns a template image for native `tabItem`,
`Menu`, `Label`, and toolbar content. Examples on this page that pass `name:` or `icon:` import
`LumenIcons`. Standalone icons are decorative unless labeled, and icon-only buttons require a label. See `THIRD_PARTY_NOTICES.md` for artwork licenses, attribution, and the brand-trademark
boundary.

`LumenDisclosure` supports concise text labels and rich application-owned label views, with either
controlled or presentation-local expansion state. It animates the panel and surrounding layout,
as do `LumenAccordion`, `LumenReasoning`, `LumenToolActivity`, `LumenFilterBar`, `LumenCascader` and
`LumenTreeSelect`. Interactive `LumenCard` surfaces compress gently on press and spring back on
release. `LumenProgress` eases its fill to each new value while VoiceOver gets the target immediately.
These effects respect the motion intensity and Reduce Motion settings.

`LumenLink` applies semantic link treatment while
delegating URL opening, focus, disabled state, and accessibility behavior to SwiftUI.

`LumenImage` applies the shared fit, aspect-ratio, semantic-radius, and accessibility contract to
application-provided SwiftUI image content, so the application retains control of asset catalogs,
`AsyncImage`, caching, and retry behavior.

watchOS 9 and later support the shared screen, settings, form and selection controls.
Use `LumenScreen`, `LumenSettingsSection`, `LumenSettingsGroup`, `LumenSettingsRow`,
`LumenSettingsLink` and `LumenSettingsNavigationLink` inside the app's navigation stack.
`LumenToggle`, `LumenPicker`, `LumenSlider`, `LumenSearchField`, `LumenCheckbox`,
`LumenRadioGroup`, `LumenSegmentedControl` and `LumenTabs` use the same bindings as iOS.
`LumenPicker` maps all three styles to the system watch picker, including its Digital Crown
interaction. For a visible group of buttons use `LumenSegmentedControl`. It stacks choices
when their full labels cannot fit horizontally or the user selects accessibility text sizes.

The following controls add watch-specific presentations to the shared controls.
`LumenWatchActionButton`, `LumenWatchProgressRing`, `LumenWatchStatus`, `LumenWatchMetric`,
`LumenWatchListRow`, `LumenWatchActionRow`, `LumenWatchToggle`, and `LumenWatchValueStepper`.
Apply `.lumenTheme(...)` at the watch app root. Keep Digital Crown behavior,
Always On policy, complications, WidgetKit timelines, notifications, haptics, synchronization, and
health or safety decisions in the application.

See the [Watch and wearables guide](https://lumen.santi020k.com/docs/wearables#apple-watch) for
watchOS 9+ target setup, a complete interactive SwiftUI app, theme configuration, and simulator
instructions. `LumenWatchProgressRing` hides its ring strokes when `isLuminanceReduced` is true
while retaining center content and its accessibility value.

Watch actions accept `loading: true` to prevent repeat activation while retaining their semantic
tone. Use `loadingAccessibilityValue` for localized or runtime busy text, and the `LumenTextContent`
initializer for runtime action names. Reduced motion and reduced luminance use a static loading
symbol. An explicitly disabled action does not show loading feedback. Metrics and rows inherit the
selected theme's typography and radii; rows stack their slots at accessibility text sizes.
Their opaque surfaces keep small-screen content legible.

```swift
LumenWatchActionButton(
    .verbatim("Save session"),
    loading: isSaving,
    loadingAccessibilityValue: .verbatim("Saving session"),
    action: saveSession
) {
    LumenIcon(name: .check)
}
```

`LumenWatchActionRow` is one native button with optional detail and decorative leading content.
It accepts a native `ButtonRole`; keep navigation and secondary actions outside its label.
`LumenWatchToggle` binds a Boolean value through the native watch toggle. Its label area flips the
value as well as the switch, so the whole row responds outside a `List`. Both allow multiline labels
and Dynamic Type without a fixed row height. Their `enabled` flag also respects a disabled
ancestor. Titles and details accept localized keys or `LumenTextContent` for runtime copy.

`LumenWatchValueStepper` adjusts an application-owned integer through separate decrease and increase
buttons and VoiceOver adjustment. It is distinct from the workflow-progress `LumenStepper`.
Reversed minimum and maximum values are normalized, a nonpositive step becomes one, and arithmetic
saturates at the bounds without overflowing. An out-of-range binding is clamped for display; Lumen writes only after a user
action. Equal bounds disable both buttons. Supply `formatValue` for units or localized numbers and
`decrementLabel` / `incrementLabel` for localized action labels; each button combines its label with
the control title for context and exposes the formatted current value to VoiceOver. On watchOS 10
and later, a button that changes the value also announces the new formatted value.

```swift
#if os(watchOS)
struct WatchQuickSettings: View {
    @State private var reminders = true
    @State private var minutes = 15

    var body: some View {
        ScrollView {
            VStack(spacing: LumenSpacing.md) {
                LumenWatchToggle("Reminders", isOn: $reminders)
                LumenWatchValueStepper(
                    "Duration", value: $minutes, minimum: 1, maximum: 60, step: 5,
                    formatValue: { "\($0) min" }
                )
                LumenWatchActionRow("Reset duration", action: { minutes = 15 }) {
                    LumenIcon(name: .rotateCcw, size: .md)
                }
            }
        }
        .lumenTheme(.dark)
    }
}
#endif
```

The shared phone component APIs work in iOS, macOS, and visionOS targets. Lumen automatically uses
touch-friendly dimensions on iPhone and iPad, compact pointer-friendly dimensions on Mac, and
regular native SwiftUI dimensions for spatial interfaces. Shared views normally need no platform
checks:

```swift
@State private var phone = LumenPhoneNumber.empty(
    country: LumenPhoneCountry(regionCode: "CO", callingCode: "+57", displayName: "Colombia")
)

LumenPhoneInput("Hospital or OB phone number", value: $phone)
```

The phone component uses localized country metadata, as-you-type formatting, and exposes E.164 only
for valid numbers. It is available on iOS, macOS, and visionOS, not watchOS or tvOS.
The phone editor accepts pasted `tel:` numbers, fullwidth plus signs and Unicode decimal digits.
Extensions stay out of E.164. A pasted number outside the allowed countries stays editable and
invalid. Pass `invalidNumberMessage` to customize the error. Include the host localization catalog
for Spanish defaults. Use `resolveLumenPhoneNumber` for pasted contacts. The low-level
`sanitizeLumenPhoneInput` keeps all digits, including extension digits.

```swift
struct AccountActions: View {
    var body: some View {
        HStack {
            LumenButton("Save", action: save)
            LumenButton(
                "Remove account",
                intent: .secondary,
                role: .destructive,
                action: removeAccount
            )
            LumenIconButton(
                name: .sparkles,
                label: "Generate caption",
                loading: isGeneratingCaption,
                loadingAccessibilityValue: .verbatim(generatingCaptionStatus),
                action: generateCaption
            )
        }
    }
}
```

Button `role` and visual `intent` are independent. Supply `.destructive` or `.cancel` whenever the
action has that platform meaning, even when a quieter visual intent is appropriate. Keep native
SwiftUI buttons as the direct actions of `toolbar`, `alert`, and `confirmationDialog` content so
those system containers continue to own placement and presentation; apply `LumenButtonStyle` or
`LumenIconButtonStyle` when a Lumen visual recipe is appropriate there.

When `loading` is true, `LumenIconButton` keeps its accessible name and touch target, replaces the
icon with a progress indicator using the selected intent's foreground color, and disables repeat
activation. Use a styled native button when its visual content must change beyond that fixed
icon-to-progress transition.

`LumenButton` also disables activation while loading and keeps its label visible beside a leading
progress indicator, as the web Button does. The button keeps its height and widens by the indicator
and its gap; reserve that width when nearby layout must not move. Changing the label text is an
application-owned layout change. Supply localized `loadingAccessibilityValue` when needed.

When a blocking overlay already shows progress, use `.loadingPresentation(showsSpinner: false)`
to keep the original button geometry and loading announcement. Set `disablesInteraction: false`
only when the action can still be performed while busy. Explicit and inherited disabled states
always take precedence. A custom `LumenSpinner` inherits the action foreground unless you set
`tint`. Hide the spinner from accessibility when the button already announces progress.

Use `.lumenControlDensity(.regular)` or `.lumenControlDensity(.compact)` on a view hierarchy only
when a project intentionally needs to override the platform default.

`LumenToggle` respects `.labelsHidden()` where SwiftUI exposes `labelsVisibility` (iOS 18, macOS 15,
visionOS 2 and watchOS 11). Inside a `LumenSettingsRow` the row title is the visible label, so the switch draws only
its track on every supported system; its own label still names it for VoiceOver. Apply
`.labelsVisibility(.visible)` to keep that label beside the track. Pass `action:` to make a settings
row one navigation button with a trailing catalog chevron; its control slot then shows a passive
value, such as the current choice.

`LumenListRow(isSelected:action:)` adds the brand-soft selected fill and the selected trait, and an
`action` makes the leading and content area a button with pressed, hover and focus feedback across
the row. A tap elsewhere on the row runs the same action, while controls in `trailing` keep their
own taps and VoiceOver elements. `LumenSectionHeader` exposes its title and count as one heading for
the VoiceOver headings rotor. The description and actions follow as separate elements.
Section headers and status bars stack actions below the text when the row is too narrow.

```swift
LumenSettingsRow(
    "Automatic updates",
    description: "Download updates when they become available.",
    systemName: "arrow.triangle.2.circlepath"
) {
    LumenToggle("Automatic updates", isOn: $automaticUpdates)
        .labelsHidden()
}

LumenSettingsRow("Language", icon: .languages, action: showLanguages) {
    Text("English")
}

LumenListRow(isSelected: selection == project.id, action: { selection = project.id }) {
    LumenIcon(name: .folder)
} content: {
    Text(project.name)
} trailing: {
    LumenIcon(name: .chevronRight, size: .sm)
}

LumenEmptyState(
    "No saved workspaces",
    systemName: "rectangle.stack",
    description: "Create a workspace to organize the windows on this Mac."
) {
    LumenButton("Create Workspace", action: createWorkspace)
}

LumenDateField(
    "Release date",
    selection: $releaseDate,
    bounds: .from(.now),
    description: "Choose when this version becomes available."
)

LumenDateRangeField(
    "Release window",
    start: $releaseStart,
    end: $releaseEnd,
    bounds: .from(.now)
)
```

On macOS, shortcut validation remains application-owned while Lumen handles capture and presentation.
`LumenShortcutRecorder` stops active key capture if the control is disabled or leaves the view
hierarchy:

```swift
LumenShortcutRecorder("Quick switch", shortcut: $shortcut) { candidate in
    reservedShortcuts.contains(candidate) ? "That shortcut is already in use." : nil
}
```

The macOS symbol picker accepts an application-owned tint and publishes selection after updating
its binding. The popover closes after selection by default, including a repeated selection:

```swift
LumenSymbolPickerButton(
    "Workspace symbol",
    selectedName: $symbolName,
    tint: .orange,
    onSelection: { name in saveSymbol(name) }
)
```

Set `dismissOnSelection: false` to keep the popover open. Embedded `LumenSymbolPicker` accepts
`tint` and `onSelection` without owning presentation. Catalog contents, persistence, and workspace
color selection remain application-owned.

See the [native component reference](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for the complete API matrix,
state contracts, native image mapping, and accessibility requirements.
Use the shared [SwiftUI error-handling guide](https://github.com/santi020k/lumen/blob/main/docs/error-handling.md#swiftui) when integrating
`LumenErrorState`; it covers error/offline classification, layouts, safe references, retry
ownership, and SwiftUI's application-owned announcement policy.
See the [native compatibility matrix](https://github.com/santi020k/lumen/blob/main/docs/native-compatibility.md) for supported Apple OS,
Swift, and Xcode baselines, and use the
[native device validation matrix](https://github.com/santi020k/lumen/blob/main/docs/native-device-validation.md) for VoiceOver evidence.

## Appearance presets

Use `.lumenThemeScope(.paper)`, `.lumenThemeScope(.luminous)`, `.lumenThemeScope(.voltage)`,
`.lumenThemeScope(.signal)`, `.lumenThemeScope(.classic)`, `.lumenThemeScope(.studio)`,
`.lumenThemeScope(.aura)`, `.lumenThemeScope(.dots)`, or `.lumenThemeScope(.santi020k)` on a view.
At the root the view follows the system. A nested scope follows the nearest Lumen theme.
Pass `scheme: .system` to follow SwiftUI's local appearance when the parent uses a different
Lumen palette. Pass
`scheme: .light` or `.dark` to pin that subtree, including its controls. A `.lumenSheet` presented
inside the scope takes its appearance from that scope. Apply the scope outside the presentation
modifier. Apply the same scope explicitly inside a separately constructed window or presentation.

Aura and Signal use expressive motion, Studio and Mono use calm motion, and other themes use standard
motion. Apply `.lumenMotionIntensity(.standard)` to keep the same intensity across nested scopes.
Recoloring a theme preserves its motion.

```swift
import LumenUI
import SwiftUI

struct ReadingNotes: View {
    @State private var editing = false
    @State private var draft = ""

    var body: some View {
        VStack {
            LumenText("Reading notes", variant: .title)
            LumenButton(action: { editing = true }) { Text("Edit note") }
                .lumenSheet(isPresented: $editing, title: "Note") {
                    LumenTextField("Draft", text: $draft)
                }
                .lumenThemeScope(.paper, scheme: .light)
        }
        .lumenThemeScope(.luminous)
    }
}
```

Paper uses a scalable serif title and tighter corners. The santi020k theme gives primary
buttons an ink fill and uses violet for links and charts. Its status labels in light mode use readable ink while icons and borders carry their status colors.

Luminous, Voltage, Signal, Studio, Aura, Dots and Mono also bundle a font family and component treatments. Luminous
uses Manrope, pill buttons, and soft brand-tinted card shadows. Voltage uses Inter, hairline ink
rings, and compact button chrome that keeps the full hit target. Signal uses Bricolage Grotesque,
1.5 pt outlines, and solid offset shadows on cards and outlined actions. Classic keeps the Lumen 5 default look: warm paper neutrals, a deep teal brand, Montserrat,
and a 10 pt base radius with the default control shape and flat surfaces. Studio is a dense, quiet
theme for pro tools such as editors, consoles and admin workspaces. It uses Inter, pure grays, ink
primary actions, and one blue for links, selection, focus and the first chart series. A violet
accent leads the second chart series. Its corners are 4, 6 and 8 pt, its controls use the compact
chrome that keeps the full hit target, and its cards are flat, with full line borders and no
shadow. Mono pairs JetBrains Mono with square corners, compact controls, flat cards and calm
motion. Aura is a bright theme for AI products, developer tools and launch pages. It uses Geist,
corners of 8, 12 and 20 pt, rounded controls, and a violet-to-blue brand gradient on primary
actions. Its glow elevation lights raised layers with the brand color. Dark Aura uses light
gradient stops under a dark label.

Themes use the system font until their family is registered. Link the `LumenFonts` product and
call `LumenFonts.register()` once at launch, before the first theme is built:

```swift
import LumenFonts
import SwiftUI

@main
struct ExampleApp: App {
    init() {
        LumenFonts.register()
    }

    var body: some Scene {
        WindowGroup { ContentView() }
    }
}
```

The default and Glass presets and the santi020k theme then use Inter, as on the web.
`LumenTheme(.dots, scheme: .system)` pairs Geist and pill controls with orange actions. Standard
solid cards fade still brand dots over their top 16 points without changing layout; muted, tonal
and glass cards stay flat, and Increase Contrast removes the dots from cards and default
skeletons. Recolored Dots themes from `overridingColors(_:)` keep these treatments in the new brand.
`LumenTheme(.mono, scheme: .system)` uses JetBrains Mono. An app that
bundles a face itself can call `LumenFontRegistry.enable(family:)` after registering it. Text keeps
Dynamic Type scaling either way. The fonts are licensed under the SIL Open Font License; see
[FONT_NOTICES.md](Sources/LumenFonts/Resources/FONT_NOTICES.md). See the
[font guide](https://lumen.santi020k.com/docs/fonts) for the shared catalog and platform setup
differences.

Each named theme uses solid surfaces by default. Pick the Glass preset through
`LumenTheme(preset: .glass, scheme: .light)`. Surface and Card also support explicitly selected
glass material with accessibility fallbacks.

Create an app theme from two typed palettes with `LumenNamedTheme(light:dark:)`, or derive it from an existing named theme. This Harbor example customizes Paper’s accent in each scheme.
Use this same value with `.lumenThemeScope(harbor)`, or supply the resolved theme to an app-owned
window with `.lumenTheme(LumenTheme(harbor, scheme: .dark))`. Pass `applyTint: false` to retain
application tint. A product that owns its title font can pass `textStyles:` to the initializer.

```swift
let harbor = LumenNamedTheme.paper.overridingColors { palette, scheme in
    palette.overriding(accent: scheme == .dark ? LumenColors.dark.brand : LumenColors.light.brand)
}
```

See [appearance presets](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md)
for shared semantic roles and platform differences.

### Brand gradients and glow

A named theme can paint its large filled brand surfaces with a `LumenBrandGradient`: an angle and
two or three color stops for each scheme. Primary buttons and icon buttons, the solid brand badge, a
checked switch, the progress bar and a selected calendar day take it. Disabled actions, status
tones, and outline, secondary and quiet actions keep their solid colors. Labels keep `onBrand`, and
shadows stay solid. The angle works as in CSS: 0 runs to the top, 90 to the right, and 135 from the
top-left corner to the bottom-right corner. To paint your own view with a gradient you created, use
`stops(for:)` or `linearGradient(for:size:)`, and pass the view's size so the angle matches the web
at any aspect ratio.

`brandSolid` stays the solid fallback, so make it the middle stop and check that `onBrand` stays
readable along the whole gradient. When the system asks for increased contrast, every brand fill
draws `brandSolid` instead, as the web does for `prefers-contrast: more`. A gradient can't combine
with `inkActions`.

`overridingColors` keeps the gradient while both schemes keep their `brandSolid`, so this accent
change keeps Aura's gradient:

```swift
let launch = LumenNamedTheme.aura.overridingColors { palette, scheme in
    palette.overriding(accent: scheme == .dark ? .mint : .teal)
}
```

A new solid brand drops the gradient, so filled actions follow the new brand. Set a matching
gradient, or remove one, with `overridingBrandGradient(_:)`:

```swift
// oceanLight and oceanDark are your app's three stops, checked against `onBrand`.
let ocean = LumenBrandGradient(angle: 135, light: oceanLight, dark: oceanDark)
let theme = LumenNamedTheme.aura
    .overridingColors { palette, scheme in
        let solid = ocean.stops(for: scheme)[1]
        return palette.overriding(brand: solid, brandSolid: solid)
    }
    .overridingBrandGradient(ocean)
```

Pass `elevation: .glow` for brand-tinted light. In light schemes raised layers get a faint brand
hairline and a neutral contact shadow, and menus, popovers and hovered actions add brand ambient
light. Dark schemes add a lit top edge and a centered brand bloom. Cards use the smallest step,
which has no bloom. Focus rings stay a separate solid outline.

### New themes and values in minor releases

A minor release can add named themes, and new cases to `LumenThemePreset`, `LumenControlShape`,
`LumenThemeElevation` and `LumenThemeDensity`. A `switch` that lists every case stops compiling
until you handle the new one. Add a `default` case if the switch should keep compiling across minor
upgrades.

### Retired Field, Clay, KinJar and the Studio preset

Lumen 6 removes `LumenNamedTheme.field`, `.clay` and `.kinjar` and the `LumenThemePreset.studio`
case. The palette generator in `@santi020k/lumen-core` replaces them. `lumenPaletteStarters` holds
`field`, `clay`, `kinjar` and `studio` entries, which are starting points based on the retired
themes. Pass an entry's `seeds` to `createLumenPalette(seeds)` for light and dark color tokens. Pass
the result to
`lumenPaletteToThemePack(name, palette)`, then call `exportLumenThemePackNative(pack, 'swiftui')` to
write a Swift source file with your app's themes.

- Field and Clay: generate a pack from the matching starter.
- KinJar: use `.luminous` for Manrope, pill actions and soft depth, with a palette pack generated
  from the `kinjar` starter.
- Studio: use the Studio named theme, `.studio`. For a look closer to the Lumen 5 preset, keep the
  default preset and apply a pack generated from the `studio` starter instead.

## Data visualization

Heatmaps include labeled axes, a numeric color legend, and × markers for missing measurements.
Use a diverging color scale around a meaningful midpoint for signed data. The plot and expandable
list preserve zero and use the first measurement at each coordinate. See the
[native heatmap options](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#native-heatmaps) for domain and formatting APIs.

`LumenSparkline`, `LumenLineChart`, `LumenBarChart`, `LumenPieChart`, `LumenScatterChart`,
`LumenHeatmap`, `LumenRangeChart`, `LumenComboChart`, `LumenWaterfallChart`, and `LumenHistogram` use Swift Charts or a tokenized Canvas while
preserving the iOS 16 baseline. Data charts provide native mark accessibility, a factual summary,
and a readable disclosure list. See the shared
[data-visualization guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md).

Bar, pie, scatter, range and combo charts accept optional `heading` and `description`, like the
line chart. Two or more series receive a compact legend. Line charts keep category labels at
missing points, break the line at gaps, and show point markers above a fading area; combo overlays
use the same markers and dash patterns. Grouped bars sit side by side and scatter bubbles honor
their supplied sizes. `LumenSparkline` fills the available width, marks the final value, and accepts
`area: true`. The chart data disclosure remains a quiet inline action beneath the plot.

Pass `labels` for localized support copy. A finite zero remains valid data. Line charts also accept
`reference: LumenChartReference(...)`; set a datum's `tone` and `toneLabel` together so an
intensity or status encoding is never communicated by color alone.

Value axes match the web: they round the data outward to 1, 2, 2.5, or 5 × 10ⁿ ticks, and bar,
combo, waterfall, and histogram axes include zero. Ticks use grouped labels and switch the whole
axis to compact notation (`15K`, `1.25M`) when a label would pass five characters, in the
environment locale when `LumenChartLabels.formatValue` is omitted or `nil`. Every explicitly
supplied formatter labels ticks unchanged, even when its output matches `formatted()`. Histogram
`formatBoundary` follows the same rule, so custom standard notation and pinned locales remain
authoritative. The stored `labels.formatValue` closure still formats exact data when the argument
is omitted. Gridlines are hairlines in the theme's `line` color with a full-strength zero baseline; category axes draw none.

`LumenLineChart` and `LumenBarChart` accept `bare: true` inside an existing surface and an exact
plot `height` in points. The default is 220; zero, negative, or nonfinite heights fall back to 220.
Headings, descriptions, and the readable data disclosure remain outside that plot height:

```swift
LumenCard {
    LumenLineChart(
        label: "CPU history",
        series: cpuSeries,
        heading: "Recent activity",
        bare: true,
        height: 130
    )
}
```

For a duration trend, use `yRange: 0...72` and a reference at 60 seconds. Set
`pointColor: colorsByID[id]` on each `LumenChartDatum` to override its line marker color.
A missing color uses the usual tone or series marker.
Keep the intensity description in each datum’s localized `toneLabel`. A line chart ignores an
invalid range or one that would hide a reading or reference and scales automatically.

Use `.time(Date)` for real time coordinates and `.number(Double)` for numeric coordinates. Keep
`showData` enabled unless equivalent accessible values appear nearby. `bare` and `height` are
currently options on these two Swift chart types, not shared options on every native adapter.

From the repository root, check the reviewed public API for every declared Apple platform with:

```bash
pnpm run check:swift-api-baseline
```

After an intentional API change, run `pnpm run generate:swift-api-baseline`, review the normalized
declaration diff, and move every new entry from `unclassified` into `supported`, `experimental`, or
`deprecated`. The checker also builds macOS, iOS, tvOS, visionOS, and watchOS, so platform-conditional source
cannot bypass the inventory.

`LumenWaterfallChart` draws signed changes with explicit total resets and connectors. Invalid
steps reject the complete plot so later balances cannot become misleading. `LumenHistogram`
preserves supplied bin widths and gaps; use density for unequal widths. Data disclosures retain
start, end, plotted value, and original density-bin counts. Empty and invalid inputs have separate
localized messages. Expanded data stays scrollable within the card.

```swift
LumenWaterfallChart(label: "Revenue movement", data: [
    .init(id: "opening", label: "Opening", value: 100, kind: .total),
    .init(id: "growth", label: "Growth", value: 40),
    .init(id: "costs", label: "Costs", value: -25)
])
LumenHistogram(label: "Response time", data: [
    .init(start: 0, end: 10, count: 5), .init(start: 10, end: 30, count: 10)
], frequency: .density)
```

For v4, `LumenChartLabels` adds defaulted interval labels and `formatValue`. Ordinary initializer
calls retain their defaults; stored initializer references must adopt the new signature, and
binary consumers must rebuild.

### Phone presentation in v4

`LumenPhoneInput` uses bundled flag artwork and a continuous control frame, and accepts `readOnly`
in addition to `enabled`. Read-only, disabled, or empty-catalog fields also lock and dismiss
country selection. `LumenCountryFlag` and
`LumenPhoneNumberView` expose the same artwork and normalized read-only phone presentation.
Country names and calling codes remain the accessible selector label. The flag source and license
are documented in [flags/README.md](https://github.com/santi020k/lumen/blob/main/flags/README.md); no external flag request is made.

## Advanced native inputs

On iOS, macOS and visionOS, `LumenNumberField`, `LumenTimeField`, `LumenAutocomplete`,
`LumenPasswordField`, `LumenInputOTP` and `LumenImageComparison` provide controlled native editing
and comparison. Supply application-localized String labels and read locale from the environment.

```swift
LumenNumberField(
    "Cantidad", text: $quantityDraft, min: "0", max: "100", step: "0.1",
    invalidNumberLabel: "Ingresa un número válido",
    outOfRangeLabel: "Ingresa un número entre 0 y 100",
    incrementLabel: "Aumentar valor", decrementLabel: "Disminuir valor"
)
.environment(\.locale, Locale(identifier: "es_CO"))
```

Numbers retain raw drafts and use exact bounded decimal arithmetic. Configuration uses ASCII
strings; display uses locale-specific digits and separators. Do not convert money to Double to
consume a field. Host selection changes dismiss an open time editor and prevent stale draft confirmation.
`LumenTimeField` uses `Binding<LumenTimeSelection?>`, same-day bounds and an explicit
Confirm/Cancel draft. The operating system owns clock presentation and time-format preference.

Autocomplete takes `Binding<String>` for its query, `Binding<Value?>` for selection and
`LumenAutocompleteOption<Value>` values conforming to Hashable. Applications own filtering,
cancellation and clearing stale selection as the query changes. Loading, empty, result error and
retry states are explicit, and disabling/read-only dismisses results. Keep suggestions to a small
useful set. Password visibility resets on blur and when editing is disabled; native autofill hints
use a password fallback for new passwords on macOS 13. OTP uses one native editor, preserves paste
and selection, and never submits or verifies its completion automatically. Decorative segment cells
draw the code over that transparent editor, and six- and eight-digit codes split into two groups. Provider suggestions
require consumer validation.

Image comparison accepts before/after view builders and a `Binding<Double>` for the visible after
fraction from zero to one. The native slider supplies accessible adjustment and localized percentage;
image content, loading and analysis remain application-owned.

See the [shared advanced contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md#shared-v4-advanced-controls)
and the [native form-error recipe](https://github.com/santi020k/lumen/blob/main/docs/native-patterns.md#pattern-form-submission-errors).

### Actual-versus-target charts

`LumenBulletChart` compares a nullable actual `value` with a finite `target` and optional
labeled `ranges`. A strong actual bar, target marker, readable value labels, and expandable exact
data work together. Domains include zero and all measurements; invalid inputs fail closed.
Null values stay distinct from zero. See the [chart guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#actual-values-and-targets)
for the input, localization, and domain contracts.

### Summary charts

Nine compact dashboard views follow the Astro summary-chart contract. Plots are decorative to
VoiceOver; every value also appears as visible text beside the plot.

```swift
let channels = [
    LumenSummaryDatum("Search", value: 48),
    LumenSummaryDatum("Direct", value: 32),
    LumenSummaryDatum("Referral", value: 20)
]

LumenWaffleChart(label: "Visits per 100", data: channels)
LumenTreemap(label: "Traffic sources", data: channels)
LumenDataLegend(label: "Visits", items: channels.map { LumenDataLegendItem($0.label, value: $0.value) }, orientation: .horizontal)
LumenSlopeChart(label: "Weekly visits", data: [
    LumenSlopeDatum("Search", before: 38, after: 48),
    LumenSlopeDatum("Direct", before: 42, after: 32)
])
LumenRadarChart(label: "Review scores", data: [
    LumenSummaryDatum("Speed", value: 4), LumenSummaryDatum("Quality", value: 5), LumenSummaryDatum("Cost", value: 3)
], max: 5)
LumenColorScale(label: "Load", stops: [LumenColorScaleStop("Low", tone: .success), LumenColorScaleStop("High", tone: .danger)])
LumenGaugeChart(label: "Storage used", value: 64)
LumenProgressRing(label: "Completed", value: 18, max: 24)
LumenMetricComparisonCard(label: "Reviews", value: 18, previous: 14, previousLabel: "Last week", better: .higher)
```

- `LumenWaffleChart` assigns 100 cells by share with the largest remainder method. Set `total`
  above the sum for an outlined remainder named by `remainderLabel`. `LumenTreemap` sizes tiles by
  positive value and numbers them by rank in the plot and the list. Both reject negative or
  nonfinite values.
- `LumenSlopeChart` uses one shared domain. Pass `nil` for an unavailable endpoint; a fixed
  `domain` that clips a value is invalid. `LumenRadarChart` needs three or more finite values and
  clamps the plot from zero to `max` (default 100).
- `LumenDataLegend` takes numbers, preformatted text, or missing values, which read as
  `labels.notAvailable`. `LumenColorScale` evenly spaces two or more `Color` or theme-tone stops.
- `LumenGaugeChart` and `LumenProgressRing` default to `0...100`, clamp the value and show the
  share of the range. Pass `formatValue` for a reading in original units; an invalid range shows "—".
- `LumenMetricComparisonCard` renders a `LumenStat` with the signed difference from `previous`.
  `better: .higher` or `.lower` colors it; the default is neutral. Equal values show `unchangedLabel`.
- The waffle, slope, radar, treemap and legend views take `LumenChartLabels` for empty, invalid and
  number formatting, and use the environment
  locale by default. Empty data and invalid data show different messages.

### Rankings and paired comparisons

Use `LollipopChart` for zero-based rankings and `DumbbellChart` for paired measurements (native
`LumenLollipopChart` and `LumenDumbbellChart`). Supply ordered comparison data with `id`, `label`,
nullable `value`, optional nullable `reference`, and optional `tone`. Both charts preserve missing
values and expose exact data. See the [shared visualization contract](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#rankings-and-paired-comparisons).

### Calendar activity, funnels, and distributions

`LumenCalendarHeatmap` takes `LumenCalendarHeatmapDatum(date:value:)` and required ISO date-only
`startDate` / `endDate` strings. It uses proleptic Gregorian UTC dates, seven day rows and week
columns, with horizontal scrolling for long ranges. `weekStartsOn` accepts `0` (Sunday) or `1`
(Monday); optional `weekdayLabels` contain seven Sunday-indexed application-localized labels.
Defaults use the environment locale: the axis shows month names once per month and the date-range
caption uses localized dates. `formatDate` customizes exact date labels; `nil` retains the default.
Ranges include at most 3,660 days; invalid dates, duplicates, out-of-range measurements and
nonfinite values fail closed. Omitted days remain missing rather than becoming zero.
The accessible summary counts measured days, including zero, and excludes missing days.

`LumenFunnelChart` accepts ordered `LumenFunnelDatum` stages with nonnegative finite nullable
values. Centered horizontal bars normalize to the largest measured stage, including funnels that
increase. The application owns conversion calculations and stage order.

`LumenBoxPlot` accepts `LumenBoxPlotDatum` with precomputed `min`, `q1`, `median`, `q3`, `max`
and `outliers`. Statistics must be all missing or all finite and ordered; missing statistics cannot
have outliers. All rows share one domain, including outliers. Supply `statisticLabels` using
`LumenBoxPlotStatisticLabels` to localize quartiles and other statistic labels.

```swift
LumenFunnelChart(data: [
    .init(id: "visit", label: "Visits", value: 1200),
    .init(id: "trial", label: "Trials", value: 420)
], label: "Signup stages", heading: "Signup stages")

LumenBoxPlot(data: [
    .init(id: "weekday", label: "Weekday", min: 12, q1: 28, median: 42, q3: 61, max: 82, outliers: [103])
], label: "Response time", heading: "Response time")

LumenCalendarHeatmap(data: [.init(date: "2026-09-01", value: 0)],
    label: "Daily activity", startDate: "2026-09-01", endDate: "2026-09-30")
```

All three use `LumenChartLabels` for application-localized numeric formatting, missing and invalid
states, and expandable exact data. Funnel and box rows require unique IDs and nonempty labels.
Optional increasing calendar/box domains must include every observed value. An omitted box-plot
domain rounds outward to about five nice value-axis ticks; an omitted calendar domain resolves
from measurements with finite padding for constant values. Calendar cells ramp the first series
color from 15% opacity, and the legend shows that ramp as five swatches. No raw-sample aggregation is
performed. Native fonts, semantic chart colors and adaptive row labels preserve text accessibility.

`LumenRangeSlider` provides a controlled numeric interval with independently named endpoints,
localized value formatting, and disabled/read-only protection. See the
[native range-filter contract](https://github.com/santi020k/lumen/blob/main/docs/native-components.md#native-range-filters) for each
adapter's binding and step conventions.

## Multiple selection

On iOS, macOS and visionOS, `LumenMultiSelect` binds a `Set<String>` and a search query, reusing
`LumenAutocompleteOption<String>` results. The application supplies filtering, requests and
persistence. Selection applies immediately; dismissal does not revert it. Missing selected options
retain their raw value and can be removed. Disabled options cannot be changed while present.
Loading or search failure hides stale results; `errorMessage` is form validation, while
`resultsErrorMessage` and `onRetry` describe search recovery. Read-only and `.disabled(true)` states
close the sheet. Localize all action/result labels and count/removal formatters.
`LumenSearchField` also accepts `clearLabel` to localize its clear action.

Selected values render as removable chips sorted by their selected string values for deterministic
presentation.
The `Set<String>` binding represents membership and does not preserve selection chronology.

```swift
LumenMultiSelect("Teams", values: $teams, query: $query, options: matchingTeams,
                 loading: searching, resultsErrorMessage: searchError, onRetry: retrySearch)
```

## Rating

`LumenRating` renders controlled whole-star selection with solid stars: `warning` for the score
and the line color for the rest of the scale. Zero means unrated; the
maximum is clamped to 1 through 100. Out-of-range display values are clamped without
rewriting host state. Disabled and read-only controls cannot emit edits. Supply
`formatOption` to localize accessible option names (the neutral default is `3 / 5`).
The host owns persistence and may reset the controlled value to zero.

## Progress, history and location

Use `LumenProgress(value: 62.5, segments: 8)` and `LumenAvatar(fallback: "LU", rounded: true)`
for a segmented task bar and a rounded-square identity. The track accepts 1 to 24 cells.
A fractional value fills part of a cell while assistive technology gets the exact target.
Existing calls keep the continuous bar and circular avatar. Both image and initials use the same crop.

`LumenStepper` presents controlled complete/current/upcoming steps, stable IDs,
descriptions and localized state labels, which are announced rather than printed beside
each step. Vertical is the native default; horizontal
layout scrolls. `LumenTimeline` and `LumenTimelineItem` retain host content and
actions with optional decorative markers. `LumenBreadcrumb` reports ancestor IDs
through `onNavigate`; current and disabled locations cannot navigate. The host
owns routing, event ordering and workflow updates. See the
[native component contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for platform parameters.

## Tables

`LumenTable` renders stable, labelled records using host-formatted cells, with a
horizontal table layout available. `LumenDataTable` adds controlled sorting and
row selection. Both draw one framed table. Pass `align: .end` to a `LumenTableColumn` for
numeric values: they use monospaced digits and, in the `.scroll` layout, align to the trailing
edge. Columns default to `.start`.
Manual sorting preserves server order by default; explicit client
sorting is stable and keeps missing values last. Selections retain filtered IDs;
visible bulk actions skip disabled rows. Loading/error states hide stale controls.
Supply localized labels and `formatSort`; the host owns requests and persistence.
See the [native contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for parameter names
and typed cell/column/row examples.

## Tree

`LumenTree` supports controlled expansion and selection with stable IDs,
inherited disabled branches and localized status/disclosure labels. Its iterative
`LumenTreeModel` rejects invalid graphs without changing application state.
See the [native Tree contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tree.md).

## QRCode and Cascader

`LumenQRCode` generates accessible offline QR values with explicit capacity errors,
quiet zones and scanner-safe contrast. Pass a `LumenQRCodeStyle` as `style` for module shapes,
marker corners, opaque hex colors, gradients and an optional local logo. See the [QRCode contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/qrcode.md).
The Android adapter uses the Apache-2.0 ZXing core encoder; SwiftUI uses Core Image
and React Native reuses the web catalog's uqr engine. No runtime request is needed.

`LumenCascader` browses validated tree branches and emits controlled leaf paths,
with localized navigation and safe loading/error states. It starts closed: a field-style
trigger shows the selected path and opens an inline panel, and choosing a leaf closes it.
Read-only cascaders open to browse but cannot select; disabled ones cannot open. Supply
`expandedLabel` and `collapsedLabel` to localize the trigger's announced state. See the
[Cascader contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/cascader.md).

### Calendar, Agenda and Kanban

The public `LumenCalendar` and `LumenAgenda` provide controlled civil-date selection
and chronological event presentation. `LumenKanbanBoard` and `LumenKanbanColumn`
provide stable card identities, native dragging and localized accessible moves.
Hosts retain dataset and persistence ownership. See the native contracts for
[Calendar](https://github.com/santi020k/lumen/blob/main/docs/native-parity/calendar.md), [Agenda](https://github.com/santi020k/lumen/blob/main/docs/native-parity/agenda.md),
[KanbanBoard](https://github.com/santi020k/lumen/blob/main/docs/native-parity/kanban-board.md), and
[KanbanColumn](https://github.com/santi020k/lumen/blob/main/docs/native-parity/kanban-column.md).

Agenda and Schedule sit in one framed panel. Agenda rows lead with the event title and trail
the time in tabular digits, divided by hairlines; with `onEventPress` they become pressable rows.
Kanban columns are muted fills with a title and count pill around bordered cards, and every move
remains a visible, labelled control drawn as a quiet chevron button: up and down within a column,
left and right toward other columns, doubled for columns further away. Previous and next range
controls are quiet chevrons that keep their localized labels.

`LumenSchedule` adds a controlled day/week time grid using Agenda events, overlap
lanes and accessible host move requests. Events are brand-soft blocks with a brand leading bar,
a 13 pt title, and a 12 pt time line that short blocks drop.
See the [Schedule contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/schedule.md)
for bounded ranges, wall-clock conversion ownership and adapter APIs.

`LumenColorPicker` provides validated controlled color text, HSV channels and an
optional named palette/alpha. Invalid drafts stay local. See the
[ColorPicker contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/color-picker.md) for supported strings
and latent hue behavior at black, grayscale and zero alpha.

`LumenTreeSelect` selects a stable ID through a hierarchical disclosure panel.
`LumenTransfer` controls source/target membership and staged checks with atomic moves.
Both retain unknown host values and disabled records. See the
[TreeSelect](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tree-select.md) and [Transfer](https://github.com/santi020k/lumen/blob/main/docs/native-parity/transfer.md)
contracts for localization, state guards and adapter APIs.

The initial `LumenRichTextEditor` formatting subset supports controlled selection
and bold/italic/underline spans; full editor parity remains pending. See the
[limited rich editor contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/rich-text-editor.md).

`LumenCarousel` provides controlled native slide paging and localized navigation. Include the host string catalog for Spanish defaults.

Use `LumenTooltip` for supplemental help. Pass `text:` for a single explanation or `topics:` for
one or more sections with optional headings and icons. The `text:` version shows a text button
unless you supply `icon:`. The `topics:` version defaults to an info button. Give the button a
localized accessible name and use `dismissLabel` to name the close button.

```swift
struct ProjectRolesHelp: View {
    @State private var showingRoles = false

    var body: some View {
        LumenTooltip("About project roles", topics: [
            .init(title: "Viewers", text: "Can read notes and comments.", icon: .eye),
            .init(title: "Editors", text: "Can also edit notes and reply to comments.", icon: .pencil)
        ], isPresented: $showingRoles, dismissLabel: "Close project roles")
    }
}
```

The active icon stays highlighted. The popover follows Dynamic Type and scrolls when the text
needs more space. Closing it returns focus to the icon. Keep essential instructions visible.

See the [Carousel](https://github.com/santi020k/lumen/blob/main/docs/native-parity/carousel.md) and
[Tooltip](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tooltip.md) contracts for adapter-specific state APIs.

`LumenCommand` provides controlled grouped command search and host activation.
`LumenTreeGrid` presents controlled hierarchical records with labeled native cells.
See the [Command](https://github.com/santi020k/lumen/blob/main/docs/native-parity/command.md) and
[TreeGrid](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tree-grid.md) contracts for state, localization and cell guards.

`LumenTour` provides controlled native guidance around host-measured targets.
See the [Tour contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tour.md) for coordinate ownership,
missing-target recovery and accessible dismissal.

`LumenMentions` provides controlled multiline text and UTF-16 selection with literal
suggestions. See the [Mentions contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/mentions.md)
for composition, token boundaries and platform availability.

See the [Rating](https://github.com/santi020k/lumen/blob/main/docs/native-parity/rating.md), [Table](https://github.com/santi020k/lumen/blob/main/docs/native-parity/table.md),
[DataTable](https://github.com/santi020k/lumen/blob/main/docs/native-parity/data-table.md), [Breadcrumb](https://github.com/santi020k/lumen/blob/main/docs/native-parity/breadcrumb.md),
[Stepper](https://github.com/santi020k/lumen/blob/main/docs/native-parity/stepper.md), and [Timeline](https://github.com/santi020k/lumen/blob/main/docs/native-parity/timeline.md)
contracts for controlled state, localization, native composition and verification. Timeline items
accept `isLast` to omit the final connector; application content and ordering remain host-owned.

## AI and chat

Nine components build chat and agent screens. The host owns every request, stream, rating and
decision; the components present state and report what the person pressed. All copy is shown
verbatim, so pass localized strings. Status vocabularies match `@santi020k/lumen-core`:
`LumenStreamStatus`, `LumenToolStatus`, `LumenApprovalStatus`, `LumenApprovalResponse`,
`LumenMessageFeedback` and `LumenMessageSender`.

- `LumenMessage` is one chat row: the assistant on the muted surface at the leading edge, the person
  on brand soft at the trailing edge, at most 85% of the column, with an optional avatar slot.
- `LumenStreamMessage` is an assistant reply without a bubble: content, a status line whose dot
  pulses while streaming, then optional `actions` and `sources`. A changed `statusLabel` is
  announced politely; the growing content is not.
- `LumenPromptComposer` binds the prompt text. Send turns on for visible text within `maxLength`
  (UTF-16 code units, default 4000). At the limit, typing or pasting keeps only the inserted
  characters that fit, never splits a character and never drops existing text; deleting is always
  allowed. `onSubmit` receives the text trimmed like JavaScript's `trim()`; the host clears the
  binding. While `pending` the field is marked busy and a Stop button follows Send and calls
  `onStop`. With `submitOnEnter`, Return sends instead of breaking the line: on iOS and visionOS any
  Return from a hardware or on-screen keyboard sends, so the prompt has no typed line breaks; on
  macOS 14 a Return without modifiers sends and Shift-Return breaks the line (macOS 13 keeps Return
  as a line break).
- `LumenReasoning` opens while `status` is `.streaming`, shimmers its label, and closes once when
  streaming ends unless `collapseOnComplete` is false. Once the person toggles it, it stays where
  they left it. Pass `isExpanded` to own the state.
- `LumenMessageActions` shows Copy (when `copyValue` is set), Retry (with `retry: true`) and a good
  and bad rating. Pressing the current rating clears it. `disabled` or an empty `messageId` turns off
  Retry and the ratings; Copy stays available, writes the system pasteboard and announces the result.
  `onCopy` receives the message id and the copied value after a successful write.
- `LumenPromptSuggestions` trims suggestions like JavaScript's `trim()`, drops empty labels, falls
  back to the label as the value and keeps duplicates. `onSelect` receives the value; the host fills its composer.
- `LumenToolActivity` is a collapsible record of one tool call whose `statusLabel` is announced
  politely when it changes.
- `LumenApprovalCard` asks for a decision. Approve and Reject respond only while the request is
  `.pending` with a non-empty `requestId`; the host updates `status` and must still authorize the
  operation itself.
- `LumenSourceCitation` links only absolute `http` and `https` URLs without credentials, through the
  environment's `openURL` so hosts can route it in-app. Anything else renders the same chip as inert
  text.

`LumenMessage`, `LumenStreamMessage`, `LumenApprovalCard` and `LumenSourceCitation` are available on
every Apple platform; citations are always inert on tvOS, which has no browser. The composer,
reasoning, message actions, suggestions and tool activity are available on iOS, iPadOS, macOS and
visionOS.

```swift
LumenStreamMessage(status: reply.status, statusLabel: reply.statusLabel) {
    Text(verbatim: reply.text)
} actions: {
    LumenMessageActions(messageId: reply.id, copyValue: reply.text, retry: true,
                        onRetry: regenerate, onFeedback: { id, rating in store(rating, for: id) })
} sources: {
    LumenSourceCitation("Release notes", href: reply.sourceURL)
}
LumenPromptComposer(text: $draft, pending: reply.status == .streaming, submitOnEnter: true,
                    onSubmit: { prompt in send(prompt); draft = "" }, onStop: cancel)
```

## Maintainer checks

Maintainers can prove semantic-tag resolution, clean consumer builds for every declared Apple
platform, resource availability, and license-notice presence from a disposable candidate repository
with `pnpm run check:swift-package-candidate` at the repository root. A public release still requires
rerunning the same consumer proof against the final immutable repository tag with
`pnpm run check:swift-package-release -- --version <version>`.

The Swift release version follows the umbrella version in `registry/release-manifest.json`.
`pnpm run sync:swift-version` updates every public Swift installation example, and
`pnpm run check:swift-version` prevents release validation from passing with a stale tag or pin.

## Everyday controls and content

Lumen 6 adds `LumenAccordion`, `.lumenPopover`, `LumenToggleButton`, `LumenToggleGroup`,
`LumenCheckboxGroup`, `LumenCheckboxCard`, `LumenRadioCardGroup`, `LumenTagGroup`,
`LumenDescriptions`, and `LumenStatusDot` on iOS, macOS, and visionOS. Their string properties
accept application-localized runtime text. Collections require unique, nonblank IDs; invalid
collections render no controls instead of routing an action to an ambiguous item.

```swift
LumenAccordion(items: [
    .init(id: "shipping", title: "Where can I use Lumen?")
], expanded: $expanded, mode: .single) { _ in
    LumenText("Use shared foundations across web and native apps.")
}

LumenToggleGroup("Formatting", selection: $formatting, items: [
    .init(id: "italic", label: "Italic", icon: .italic),
    .init(id: "underline", label: "Underline", icon: .underline)
])

LumenCheckboxGroup("Channels", selection: $channels, options: [
    .init("Email", value: "email"), .init("Community", value: "community")
], required: true)

LumenCheckboxCard("Release updates", isOn: $subscribed, description: "A concise email summary.")

LumenRadioCardGroup("Plan", selection: $plan, options: [
    .init(id: "personal", label: "Personal"), .init(id: "team", label: "Team")
])

LumenTagGroup("Topics", tags: tags, removeLabel: { "Remove \($0)" }) { id in
    tags.removeAll { $0.id == id }
}

LumenDescriptions(items: [.init("Project", value: "Lumen UI")], columns: 2, label: "Project details")
LumenStatusDot(tone: .success, pulse: true, label: "Available")
```

Accordion expansion uses a `Binding<Set<String>>`, or `defaultExpanded` for internal state.
Single mode closes the previous section when another opens; disabled headers cannot change
selection. Toggle groups are independent multiple selection; use `LumenSegmentedControl` for
one choice. Groups use the platform's normal keyboard focus order rather than web roving arrows.
Checkbox and radio-card groups can wrap with `orientation: .horizontal`. Checkbox and radio cards
also take `variant: .tile`, with a large icon above the text, and `variant: .chip`, a pill that shows
only the label and icon and always wraps in a group. Required and error copy
is descriptive; the host owns validation and selection. Multiple-selection updates preserve unrelated
host IDs. A tag removal callback changes no data itself; after the host removes the tag, focus
moves to the next available remove button, then the previous one, or the empty group.

```swift
LumenButton("Sharing options") { showingSharing = true }
    .lumenPopover(isPresented: $showingSharing, placement: .bottomStart) {
        LumenCheckbox("Email updates", isChecked: $subscribed)
        LumenButton("Done") { showingSharing = false }
    }
```

The native popover owns collision avoidance, arrow spacing, outside-press and keyboard dismissal,
and presentation focus. Start/end placement follows layout direction. The panel scrolls when its
content exceeds the available presentation space, with a 480-point preferred height cap. Dismissal
restores accessibility focus to the anchor. On iOS 16.0–16.3 compact widths retain the system's
adaptive sheet; iOS 16.4+ requests a popover. Status dots inherit the foreground by default, are
decorative without a nonblank label, and stop pulsing under Reduce Motion.

## Dots

Lumen 7.1 adds four views that share one visual language: loose dots mean work is pending, settled dots
mean it's done. They run on every supported Apple platform and take their colors from the theme.

```swift
LumenDotField(density: .low, tone: .accent) {
    LumenText("Where I have been", variant: .title)
}

LumenDotSurface(status: added ? .ready : .pending, label: added ? "Card added" : "Adding your card") {
    PaymentCard(last4: "4242")
}

HStack {
    LumenDotStatus(status: synced ? .success : .pending, size: .sm)
    LumenText("Library sync")
}

LumenDotShape(text: visitors.formatted())
LumenDotShape(shape: Star(), label: "Star", tone: .accent).frame(width: 120, height: 120)
```

- `LumenDotField` fills the space it's offered and centers its content. `calm`, on by default, keeps
  dots away from the frame of the content, so let the content keep its own size. Without content the
  field works as the background of another view. Presses send ripples and a pointer pushes the dots
  on iOS, macOS and visionOS. The field never takes a touch from its content, a scroll view or a
  button.
- `LumenDotSurface` has the size of its content from the start, so render pending content at its final
  size. Until the status is `.ready`, the content can't be seen, pressed, focused or read. Set
  `status` from the real request, and `radius` to the corners of the content. `label` is announced when
  it changes. The dots settle in the tone and fade into the content. After `.error`, put the reason and
  a retry button beside the surface.
- `LumenDotStatus` settles into a check or a cross. Choose a `.ripple`, `.orbit` or `.scan` pattern, and
  `tone: .inherit` inside a button. It's decoration unless you pass a `label`.
- `LumenDotShape` draws a short text or a SwiftUI `Shape`, and sends the same dots to the next value.
  Text uses the surrounding `.font(...)` and follows Dynamic Type. `count` fixes the number of dots,
  from 40 to 5,000. A shape is decoration unless you pass a `label`. `ImageRenderer` captures the first
  frame, before the dots appear, so use plain text or the shape itself in shared images.

Animation stops when the dots rest, scroll out of view, sit in a hidden window or move to the
background. With Reduce Motion, each state is one still picture. Use one large field or surface per
screen, and keep `LumenSkeleton` for ordinary loading and `LumenProgress` when you know how much is done.

## Workflow components

Eleven components cover form feedback, filtering, bulk actions, files and guidance. They share the
pure rules of `@santi020k/lumen-core`, so counting, error normalization, announcements and numbering
match the web and the other native adapters. String properties are shown verbatim, so pass
application-localized text.

`LumenCharacterCount`, `LumenErrorSummary`, `LumenAttachment`, `LumenAttachmentList`,
`LumenFloatingBadge`, `LumenStatGroup` and `LumenSteps` are available on every Apple platform.
`LumenInputGroup`, `LumenFilterBar`, `LumenSelectionBar` and `LumenSpeedDial` are available on iOS,
iPadOS, macOS and visionOS.

```swift
LumenInputGroup("Website", text: $site, leadingText: "https://", trailingText: ".com")
LumenInputGroup("Search", text: $query, leading: { LumenIcon(name: .search, size: .sm) })

LumenTextField("Bio", text: $bio)
LumenCharacterCount(text: bio, max: 160)

LumenErrorSummary(errors: LumenFormErrors(
    fields: [.init(name: "email", message: "Enter an email address.")],
    form: ["We couldn't save your profile."]
)) { error in focusedField = Field(rawValue: error.name) }

LumenFilterBar(filters: filters, resultLabel: "24 projects",
               onRemoveFilter: { id in filters.removeAll { $0.id == id } },
               onReset: { filters.removeAll() }) {
    LumenTextField("Search projects", text: $query)
}
```

- `LumenInputGroup` joins one field with muted text addons and leading or trailing slots in a single
  frame with the shared field focus ring, invalid border and read-only fill. `label` names the field
  for assistive technologies and is not drawn; addon text joins the field's hint. Pass a slot with
  its `leading:` or `trailing:` label, or both with trailing-closure syntax. Keyboard modifiers such
  as `.keyboardType(_:)` applied to the group reach the field.
- `LumenCharacterCount` counts grapheme clusters (`String.count`) and never truncates. It turns
  warning at or below the highest `announceAt` threshold below `max` (default 20, 10, 0) and danger
  over it. Crossing a threshold while typing, going over the limit and coming back within it are
  announced politely; the first value, deletions and a changed `max` are silent. Pass
  `remainingLabel` and `overLabel` closures for languages other than English.
- `LumenErrorSummary` lists form messages first, then field errors; `LumenFormErrors` trims both and
  drops blank entries, and a field can repeat to list several messages. A field error with
  `focusable` (the default) calls `onSelectError`, where the host moves focus to that field. When
  errors appear, including when they return after being cleared, accessibility focus moves to the
  heading unless `focusOnAppear` is false. With no errors it draws nothing.
- `LumenFilterBar` toggles its controls from a summary that reports its expanded state; pass
  `isExpanded` to own it. Active filters are pills, removable with `onRemoveFilter` and named by
  `removeLabel`; Reset appears with `onReset` while filters are active. A changed `resultLabel` is
  announced politely. `pending` disables removal and reset. A repeated filter id keeps its first
  filter only.
- `LumenSelectionBar` hides at 0 and announces count changes politely at most every `announceDelay`
  seconds (default 0.75, capped at 60; negative or non-finite values use the default), latest count
  last, and `clearedLabel` when the count drops to 0. The host
  places it, for example with `.safeAreaInset(edge: .bottom)`, and empties its selection in
  `onClear`.
- `LumenAttachment` is a file row with an icon tile or a custom leading view, a truncated filename,
  metadata and trailing actions. With `action` the row's summary is one button; trailing actions
  stay separate. `busy` draws a sweeping upload bar, still under Reduce Motion, and reports
  `busyLabel`. Inside `LumenAttachmentList`, rows share one frame with hairline dividers.
- `LumenFloatingBadge` hangs a danger count pill on an anchor's top-trailing corner; counts above
  `max` read `99+` and zero hides unless `showZero`. It is decorative unless you pass `label`, so put
  the count in the anchor's own name.
- `LumenStatGroup` lays stats in as many columns of at least `minimumWidth` points (default 160) as
  fit, with equal row heights. `dividers: true` puts them on one framed surface split by hairlines.
  Larger text increases the minimum column width. Banner actions stack at accessibility sizes.
  See the [adaptive settings recipe](../../docs/native-patterns.md#adaptive-settings-with-a-persistent-notice).
- `LumenSteps` numbers `LumenStep` values from `start` (values beyond one million either way fall
  back to 1), as a list or a `rail` joined by a connector. Titles are headings read with their
  displayed number, such as "3. Invite your team"; the markers are hidden from assistive
  technologies. Every step is shown, even when ids repeat.
- `LumenSpeedDial` is a floating action button whose actions open toward `direction`, nearest first;
  `left` and `right` mirror under right-to-left layout. Choosing an action, an outside press, Escape
  and the accessibility escape gesture close it. Focus moves to the first action on open and back to
  the trigger on close. The actions float over neighboring content, so leave room on that side.
  Across it they center on the trigger, or line up with its edge to stay inside the window. A
  repeated action value keeps its first action only.

```swift
LumenSelectionBar(count: selection.count, onClear: { selection.removeAll() }) {
    LumenButton("Archive", intent: .secondary, size: .sm) { archive(selection) }
}

LumenAttachmentList("Files") {
    LumenAttachment("Report.pdf", meta: "PDF · 2.4 MB", action: { open(report) })
    LumenAttachment("Photo.heic", meta: "Uploading", icon: .image, busy: true)
}

LumenFloatingBadge(count: unread) {
    LumenIconButton(name: .mail, label: "Inbox, \(unread) unread") { showInbox() }
}

LumenStatGroup("Usage", dividers: true) {
    LumenStat("Projects", value: "42")
    LumenStat("Members", value: "18")
}

LumenSteps([.init(title: "Add the package"), .init(title: "Apply a theme")], layout: .rail)

LumenSpeedDial("Create", actions: [.init("New project", value: "project", icon: .folder)]) { value in
    create(value)
}
```

## Utility components

Eight components cover metrics, review lists, compact controls, secrets, inline option lists and
queued notifications. Their rules match the web: number formatting, locale cycling, masks, toast
queue order and list box navigation. String properties are shown verbatim, so pass
application-localized text.

`LumenAnimatedNumber`, `LumenChangeSummary`, `LumenThemeToggle`, `LumenLanguageToggle`,
`LumenSecretValue` and `LumenToastViewport` are available on every Apple platform. `LumenToolbar`
and `LumenListBox` are available on iOS, iPadOS, macOS and visionOS.

```swift
LumenAnimatedNumber(1280, prefix: "$")
    .font(.title.weight(.semibold))
LumenAnimatedNumber(2014, grouping: false, variant: .odometer)

LumenChangeSummary("Review changes", items: [
    .init(id: "owner", label: "Owner", before: "Alice", after: "Bob", changed: true),
    .init(id: "status", label: "Status", before: "Active", after: "Active", changed: false)
], summary: "1 changed field")

LumenToolbar("Text formatting") {
    LumenButtonGroup {
        LumenToggleButton("Italic", isPressed: $italic, icon: .italic, iconOnly: true)
        LumenToggleButton("Inline code", isPressed: $code, icon: .code, iconOnly: true)
    }
    LumenDivider()
    LumenIconButton(name: .link, label: "Insert link") { insertLink() }
}

LumenThemeToggle(scheme: $scheme)
LumenLanguageToggle(value: $language)
```

- `LumenAnimatedNumber` counts from `from` (default 0), or rolls `odometer` reels, the first time it
  appears, and animates later changes from what is on screen. It formats with exactly `decimals`
  fraction digits, optional grouping, the environment or given `locale`, and `prefix` and `suffix`.
  The number takes the surrounding font and color with tabular digits, stays left to right and is
  read as its final value. Reduce Motion shows the final value at once.
- `LumenChangeSummary` is a static before and after list. The host decides which rows `changed`
  and supplies any `summary`; rows keep their order, repeated ids included. Lists 768 points wide
  or more use three columns; narrower ones put the field above its two values.
- `LumenToolbar` frames a wrapping row, or a column with `orientation: .vertical`, of compact
  controls named `label`. Inside it `LumenButton`, `LumenIconButton` and `LumenToggleButton` take
  the 32-point toolbar size, with a touch target that reaches halfway to each neighbor (44 points
  across a column), `LumenButtonGroup` and `LumenToggleGroup` drop their frame, and `LumenDivider`
  draws a 20-point hairline between groups. Lumen popovers, sheets, tooltips and tours opened from
  the toolbar keep their usual sizes. A sheet or popover of your own inherits the toolbar look, so
  attach it outside the toolbar.
- `LumenThemeToggle` shows the sun in light mode and the moon in dark mode, and pressing switches
  `scheme`. With `.system` the first press selects the opposite of the current appearance.
  Use a three-way picker to offer a return to System. Dark reads as on to assistive technologies.
- `LumenLanguageToggle` shows the next locale's label, and pressing selects it. Blank and repeated
  locale values are dropped (the first wins), an empty list falls back to English and Spanish, and
  `labelTemplate` names the action with `{current}` and `{next}`. Each locale label in the text and
  the accessible name carries its language identifier, and Voice Control answers to the visible
  label or the whole name.

```swift
LumenSecretValue("API key", value: apiKey, autoHideAfter: 30)
LumenSecretValue("Recovery code", loadValue: { try await vault.recoveryCode() })

LumenListBox("Assignee", selection: $assignee, options: [
    LumenListBoxOption("Amina", value: "amina", section: "Design"),
    LumenListBoxOption("Theo", value: "theo", section: "Engineering", description: "Lead")
])

@StateObject private var toasts = LumenToastQueue()

ContentView()
    .lumenToastViewport(toasts, placement: .bottomRight)

toasts.show("Changes saved", variant: .success)
toasts.show("Sync paused", variant: .warning, duration: 0,
            action: LumenToastAction("Resume") { resumeSync() })
```

- `LumenSecretValue` masks a value behind Show and Hide. Pass the `value`, or `loadValue` to fetch
  it on reveal. Any error the load throws, including your own cancellation or timeout, shows a retry
  row and calls `onLoadError`; loads the view itself supersedes are dropped silently, and neither
  the value nor the error is logged. `autoHideAfter` hides a revealed value after that many seconds
  and announces it, and a loaded value is dropped on hide unless `cacheOnHide` is on. A nonblank
  `mask` replaces the dots, which never reflect the value's length.
- Unless `hidesWhenInactive` is false, a revealed value hides when the app leaves the foreground. A
  load in progress, such as one behind a Face ID prompt, keeps running and shows its value once the
  app is active again. The text can't be selected, so `copy: false` leaves no way to copy it; Copy
  (iOS, iPadOS, macOS and visionOS) marks the pasteboard item local-only or concealed. `label`
  identifies the source: changing it resets the view and drops a cached value. To switch sources
  under the same label, give the view a new identity with `.id(source.id)`.
- `LumenListBox` is an always-visible option list bound to one optional value (single selection,
  which can't be cleared) or a set (multiple selection, which toggles). Consecutive options with
  the same `section` share a header, disabled options can't be chosen, and repeated values keep the
  first option. `loading` and an empty list show status rows. The list is as tall as its rows,
  descriptions and Dynamic Type included, up to `maxHeight`, and scrolls inside it past that. With
  a hardware keyboard (iPadOS 17 and macOS 14 or later) the list is one focus stop that takes keys
  without Full Keyboard Access: arrow keys, Home and End move the highlight, Space or Return selects
  it, and typing jumps to a matching label. Pass `autoFocus: true` when the list should take focus
  on presentation and begin at the selected enabled option (or the first enabled option). A list
  that appears while loading or disabled doesn't take focus later, so focus stays where the person
  moved it during the wait. iOS 16 has no focus modifier for the list, so there `autoFocus` only
  starts the highlight and focus stays where it was; macOS 13 moves focus to the list.
- `LumenToastQueue` holds the toasts, oldest first. Keep one per window in a `@StateObject` and
  call `show`, `update`, `dismiss` or `dismissAll` on the main actor. Showing a queued id replaces
  that toast and moves it to the newest place; `update` changes it where it is. Both restart its
  timer and announce it again. A `duration` of zero or less keeps a toast until it is dismissed.
- `LumenToastViewport`, or `.lumenToastViewport(_:)`, stacks up to `maxCount` toasts (default 3)
  16 points inside the safe area at `placement`, newest nearest the edge; the oldest close first.
  Touching or hovering a toast, or moving keyboard, focus-engine or VoiceOver focus into it, pauses
  its timer, and toasts with an action stay while VoiceOver runs. Destructive toasts are announced
  assertively and the rest politely unless `announce` says otherwise. On compact widths, left and
  right placements span the width.

## Resources

| Guide                                                                                                | What you will find                                                       |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Native component reference](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) | Component coverage and native API responsibilities.                      |
| [Native compatibility](https://github.com/santi020k/lumen/blob/main/docs/native-compatibility.md)    | Supported operating systems, peers, and toolchains.                      |
| [WidgetKit package](https://github.com/santi020k/lumen/blob/main/packages/swift-widget/README.md)    | WidgetKit package guidance and examples.                                 |
| [Consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md)      | Copyable SwiftUI templates, such as the macOS 14 searchable icon picker. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)                         | Setup, checks, and contribution workflow.                                |
| [Release history](https://github.com/santi020k/lumen/releases)                                       | Published releases and version notes.                                    |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.

### Default v6 typography

The v6 default and Glass presets and `LumenTheme.light` / `.dark` use Inter once `LumenFonts.register()` has run, and the system font before. `LumenNamedTheme.santi020k` uses Inter too, with the default heading style. Dynamic Type and explicitly supplied text styles remain supported. Other named themes keep their own typography, and Paper keeps the system body font with serif titles.

## Lumen Classic

Use `LumenTheme(.classic, scheme: .light)` for the previous warm neutrals, teal actions, Montserrat,
and 6/10/12px radii. Montserrat needs `LumenFonts.register()`; without it, Classic uses the system font.
The redesigned default remains unchanged. Native charts use the existing named-theme teal
scale mapping; sequential middle/high values do not exactly reproduce historical web gradients.
Status colors use the v6 accessible values, so status text meets AA
contrast. Classic preserves appearance, not old runtime behavior.

### Optional native v6 details

`LumenStat` accepts a `trend: LumenStatTrend?` with localized text, an `.up` or `.down`
arrow, and an independent `.neutral`, `.success`, `.warning`, or `.danger` tone. A decrease
can therefore use the success tone. Include the meaning of the change in the label for VoiceOver.

```swift
LumenStat("Revenue", value: "$12,400",
          trend: .init("Up 12% this month", direction: .up, tone: .success))
LumenSettingsGroup {
    LumenSettingsRow("Notifications") { LumenToggle("Enabled", isOn: $notifications) }
    LumenSettingsRow("Sync") { LumenToggle("Enabled", isOn: $sync) }
}
```

Pass `closeLabel: "Close details"` to `lumenSheet` to display an accessible close icon.
The button follows the binding and respects `dismissible: false`; `onDismiss` remains the system
sheet dismissal callback. Omitting the label preserves the previous presentation. Confirmation
alerts use SwiftUI's native alert and its explicit cancel action; the system alert does not allow a
custom close icon.

`LumenSchedule` accepts `now: LumenScheduleNow(day: day, minute: 615, label: "Now, 10:15")`.
The host owns time-zone conversion, localized label, and clock updates. Invalid minutes or times
outside the visible range are omitted. `LumenKanbanCard` accepts optional host-localized `meta`
text beneath its content. Visible movement controls remain available.

Classic and Studio use the named theme's `flatCards` treatment: full line borders and no card shadow.
Color overrides preserve this treatment. Classic keeps its overlay depth; Studio uses ring
elevation, so like Voltage it draws no blurred shadows.

### Visual parity in Lumen 6

The default theme's secondary actions use brand-soft fill with brand text. The optional `.outline`
button intent uses a surface fill and line border; quiet actions remain unfilled. Loading buttons
keep their label beside the spinner. Named themes retain their own treatments.

`LumenBadge` accepts `variant: .soft` (the existing default), `.solid` or `.outline`.
On iOS, macOS, and visionOS, `LumenEmptyState` accepts an explicit optional `illustration`, such as
`.empty`, replacing its decorative icon with the matching Lumen illustration. Passing `nil` keeps
the icon. The original icon-based overloads remain available on all five Apple platforms, including
tvOS and watchOS. Alerts include their tone's catalog icon; toned alerts
use a flat fill. Switch knobs use on-brand over brand-solid while on, and ink-muted over
surface-strong with an ink-muted edge while off, so both states keep at least 3:1 contrast in every
packaged theme. Sliders use the brand track and thumb, with step ticks only when ten or fewer
intervals fit. Field labels share the semibold treatment; date and time triggers retain the system
picker behind a bordered field.

`LumenCheckbox` accepts `isIndeterminate: true` for a mixed selection. Activation requests a checked
value; the host clears its controlled indeterminate flag when updating the selection. `LumenTextField`
and every `LumenTextarea` initializer accept `readOnly: true`: native editing and host-binding writes
are blocked while the existing value keeps readable field styling. Both options default to `false`.

`LumenCalendar` formats its month header in the environment locale. A supplied `formatMonth`
overrides it. `LumenBreadcrumb` collapses intermediate locations into an overflow menu before
truncating the current location; `overflowLabel` localizes the menu's accessible name.
`LumenTreeGrid` renders a framed table with indented disclosure controls. Set `treeColumnLabel`
for its hierarchy header and `badgeTone` to render status cells as badges, or use `cellContent`.
Media thumbnails keep bounded, equal-height tiles, selection and order overlays, and one-line
captions. The schedule draws its current-time line beneath events so their text remains readable.

Small comparison, bullet, and box-plot charts use the shared value-axis rules: automatic domains
round outward to readable bounds and target five ticks. Explicit bounds remain exact; marks and
ticks share the same numeric positions.

### Countdown and elapsed time

`LumenTimer("Time remaining", to: deadline, announce: .minute, completeLabel: "Finished")`
counts toward a stable `Date`. Use `mode: .elapsed, from: started` to count elapsed time.
`format: .units` and `units: [.hours, .minutes, .seconds]` customize the display; the environment
locale formats numbers and durations. Countdown seconds round up and elapsed seconds round down.
Invalid dates display `--:--`; future elapsed starts display zero.

The timer pauses ticks in inactive scenes and refreshes on return without losing elapsed time.
`onComplete` fires once when a running countdown completes, including across backgrounding.
Initially expired and newly retargeted timers stay silent. `announce` defaults to `.off`;
`.complete` speaks only completion and `.minute` speaks minute changes plus completion, using the
host-localized `completeLabel`. No animation is used. watchOS 9 has no polite announcement API;
its accessible value still updates. This component is UI feedback, not a background alarm.

### Segmented gauges and detailed board moves

`LumenGauge("Seats", value: 3, max: 5, valueLabel: "3 of 5 seats", segments: 5)` draws a quota
ring. Counts from 2 through 24 match web Meter; other counts preserve a continuous ring. Partial
values remain proportional, and the host-localized `valueLabel` describes one accessible measurement.

For a decimal score, pass the numeric value for the ring and a localized string for the center.
A non-null loading label replaces the score with a spinner and gives screen readers the current
status. Compact, standard and large rings measure 72, 108 and 144 points respectively. Existing calls
keep the standard size. Value animation is opt-in and respects reduced motion.

```swift
LumenGauge("Score", value: 8.5, max: 10, valueLabel: "8.5")
    .presentation(size: .compact, loadingLabel: pending ? "Analyzing" : nil, animated: true)
```

Both `LumenKanbanBoard` and `LumenKanbanColumn` accept `onMove`, called after updating their binding
for a valid drag or accessible-control request. `LumenKanbanMoveDetail` has the same shape as the
web detail: `itemId`, `fromColumn`, `toColumn`, `beforeId` and `input`. `beforeId` names the card the
moved card now sits before, or is `nil` at the end of the column. `input` is `.pointer` for a drag
and `.keyboard` for the move buttons. No-op, disabled, read-only or capacity-blocked moves emit
nothing.
The host owns persistence and confirmation; this callback reports a request, not a successful save.

## Host string catalog

Add [Localizable.xcstrings](Localization/Localizable.xcstrings) to your application target or
merge entries into the target's existing catalog. This keeps LumenUI resource-free. Localized
keys resolve in the host bundle. Pass an already localized value to verbatim `String` parameters.
For example, a SwiftUI view can read `@Environment(\.locale)` and pass
`String(localized: "Retry", locale: locale)` when the app changes language in place.

The catalog includes English defaults and Spanish translations for the shared control labels.
Maintain additional translations in the host copy. The repository generator replaces its output.
