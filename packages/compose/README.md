<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · Jetpack Compose</h1>

<p align="center">Android-native components · Semantic themes · Shared foundations</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/tree/main/packages/compose"><img src="https://img.shields.io/badge/platform-Jetpack%20Compose-0369a0?style=flat-square" alt="Jetpack Compose package"></a>
  <a href="https://central.sonatype.com/artifact/com.santi020k/lumen-compose"><img src="https://img.shields.io/maven-central/v/com.santi020k/lumen-compose?style=flat-square&amp;color=0369a0" alt="lumen-compose version on Maven Central"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/android">Documentation</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/compose">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `Lumen UI for Jetpack Compose`

**On this page:** [Install](#install) · [Usage](#usage) · [Appearance presets](#appearance-presets) · [Resources](#resources)

<details>
<summary>Browse all sections</summary>

- [Install](#install)
- [Usage](#usage)
- [Custom themes](#custom-themes)
- [Component catalog](#component-catalog)
- [Complete gallery and screenshots](#complete-gallery-and-screenshots)
- [Appearance presets](#appearance-presets)
- [Data visualization](#data-visualization)
- [Advanced form and refresh examples](#advanced-form-and-refresh-examples)
- [V4 product controls](#v4-product-controls)
- [Rating](#rating)
- [Progress, history and location](#progress-history-and-location)
- [Tables](#tables)
- [Tree](#tree)
- [QRCode and Cascader](#qrcode-and-cascader)
- [Dots](#dots)
- [Maintainer checks](#maintainer-checks)
- [Resources](#resources)

</details>

<!-- cspell:words screencap -->

> Upgrading from Lumen 6? Review the [Compose changes](#lumen-7-changes) before updating Gradle.

This Android library provides native Compose foundations and primitives generated from Lumen's
canonical design tokens. It follows the same semantic color roles, spacing, radii, typography, and
motion vocabulary as the web, React Native, and SwiftUI adapters.

`LumenSheet` keeps its content mounted until the native hide animation finishes when `visible`
becomes false. Reopening during dismissal cancels the exit. Programmatic closure also works with
`dismissible = false`; `onDismiss` reports user dismissal requests, not controlled state changes.

## Action hierarchy and semantic tone

Solid success actions now choose readable black or white ink when the default on-brand color
fails 4.5:1 contrast. Explicit theme on-success overrides remain authoritative.

`LumenButton` and both `LumenIconButton` overloads accept optional `tone` independently of `intent`.
Use `Primary`, `Secondary`, or `Quiet` intent for prominence and `LumenButtonTone.Danger` or
`LumenButtonTone.Success` for meaning. Quiet semantic actions remain transparent; secondary
semantic actions use the tone mixed 8% into the surface with no border, and their labels mix the
tone with ink, as on the web. Named theme status-text and on-success overrides remain active.

```kotlin
// Present confirmation before performing the destructive operation.
LumenButton(onClick = ::confirmDelete, tone = LumenButtonTone.Danger) { LumenText("Delete workspace") }
LumenButton(onClick = ::removeDevice, intent = LumenButtonIntent.Quiet, tone = LumenButtonTone.Danger) {
    LumenText("Remove device")
}
LumenButton(onClick = ::connect, tone = LumenButtonTone.Success) { LumenText("Connect") }
```

`tone` defaults to `null`, which preserves existing hierarchy. An explicit tone overrides the color
of legacy `Danger`/`Success` intents, which retain primary prominence. Disabled buttons switch to a
neutral muted surface, line border, and muted label at full opacity instead of fading their fill;
semantics and loading are unchanged. Tone is visual and does not implement confirmation behavior.

`LumenButtonIntent.Outline` is a surface button with a hairline line border and an ink label; a
press tints the border and label brand. Use it for neutral actions beside a primary action, such as
the carousel arrows, the number field steppers and `LumenShareButton`, which now shows a leading
share icon. `Quiet` stays the ghost action. On the default Lumen theme a `Secondary` button fills
with brand-soft and a brand label, and a press mixes 12% brand into the surface; named themes keep
their own secondary fill. A loading button keeps its label beside the spinner and dims to 80%, as
React Native does. A `LumenText` inside a button takes the button label style (semibold, without
body tracking), so `LumenButton { LumenText("Save") }` matches `LumenButton { Text("Save") }`.

```kotlin
LumenButton(onClick = ::cancel, intent = LumenButtonIntent.Outline) { LumenText("Cancel") }
LumenIconButton(LumenIcons.Settings, "Settings", onClick = ::openSettings, intent = LumenButtonIntent.Outline)
LumenButton(onClick = {}, loading = true, loadingLabel = "Saving") { LumenText("Saving") }
```

## Fields and option lists

Text fields follow the web field: the label sits above the field, and the description or error
sits below it. The field has a line border, the small radius and the small token shadow. Focus
draws a 2 dp brand edge with a soft brand halo. An invalid field mixes danger into its border, and
read-only and disabled fields use the muted surface. Fields are at least 48 dp tall. A field
without a width keeps the 280 dp minimum of the Material outlined fields it replaces.
`LumenTextField`, `LumenTextarea`, `LumenNumberField`, `LumenPasswordField` and `LumenAutocomplete`
share this structure. The label, value, message and error semantics stay on the one editable node,
together with IME actions, autofill hints and password masking. `LumenSearchField` keeps its prompt
as the placeholder and as the field's accessible name. It also shows a leading search icon.

Use a `TextFieldState` with `LumenTextField`, `LumenTextarea` or `LumenSearchField` to preserve
selection and IME composition. `inputTransformation` filters user edits. The first two components
also accept `outputTransformation` for display-only formatting and `lineLimits` for vertical sizing.
The string-based textarea accepts `placeholder`, `minLines`, `maxLines`, `keyboardOptions` and
`keyboardActions`.

```kotlin
val note = rememberTextFieldState()
LumenTextarea(
    state = note,
    label = "Note",
    placeholder = "Add context",
    inputTransformation = InputTransformation.maxLength(280),
    lineLimits = TextFieldLineLimits.MultiLine(minHeightInLines = 3, maxHeightInLines = 6)
)
```

`LumenDialogForm` keeps submission and dismissal under app control. While `pending` is true,
Back, outside taps and both actions are disabled. Pass the content slot's `enabled` value to your
fields. Set `invalidField` to the first invalid field's attached `FocusRequester` after validation.

```kotlin
LumenDialogForm(
    visible = open, title = "Rename", submitLabel = "Save",
    onSubmit = { save(name.text.toString()) }, onDismiss = { open = false }, pending = saving
) { enabled ->
    LumenTextField(state = name, label = "Name", enabled = enabled)
}
```

### Submit a form with `LumenFormState`

`rememberLumenFormState()` gives a whole form opt-in submission state. The values stay in your own
state. `LumenFormState` keeps the returned errors, the submission status and focus requests.

- `submit(validate, action)` runs your local checks first, including rules that compare fields,
  then the suspending action. The action returns `LumenFormErrors`, empty for success. A second
  submission while one runs is ignored, `reset()` drops a result that arrives later, an exception
  sets `LumenFormStatus.Failed` with `failure`, and cancellation leaves no outcome and propagates.
- `message(name)` gives a labelled field its messages, and `errors.fields` and `errors.form` feed
  `LumenErrorSummary`.
- `onFieldChange(name)` clears a field's errors after an edit. Other fields and form-level
  messages stay. An edit also discards a late response for the previous draft.
- `Modifier.lumenFormField(form, name)` registers a field. After rejected input, focus moves to
  the first field that can take it, one frame after the fields are enabled again. Summary links
  call `form.focus(name)`.

```kotlin
@Composable
fun SignUpForm(api: SignUpApi) {
    val form = rememberLumenFormState()
    val scope = rememberCoroutineScope()
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var confirmation by rememberSaveable { mutableStateOf("") }
    val mismatch = stringResource(R.string.passwords_do_not_match)

    Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Md)) {
        LumenErrorSummary(form.errors.fields, formErrors = form.errors.form,
                          focusOnAppear = form.errors.firstFocusableField == null, onSelectError = { form.focus(it.name) })
        LumenTextField(
            email, { email = it; form.onFieldChange("email") }, "Email",
            Modifier.lumenFormField(form, "email"),
            errorMessage = form.message("email"), enabled = !form.isSubmitting
        )
        LumenTextField(
            password, { password = it; form.onFieldChange("password") }, "Password",
            Modifier.lumenFormField(form, "password"), errorMessage = form.message("password"),
            enabled = !form.isSubmitting, visualTransformation = PasswordVisualTransformation()
        )
        LumenTextField(
            confirmation, { confirmation = it; form.onFieldChange("confirmation") }, "Confirm password",
            Modifier.lumenFormField(form, "confirmation"), errorMessage = form.message("confirmation"),
            enabled = !form.isSubmitting, visualTransformation = PasswordVisualTransformation()
        )
        LumenButton(
            onClick = {
                scope.launch {
                    form.submit(
                        validate = {
                            if (password == confirmation) LumenFormErrors()
                            else LumenFormErrors(listOf(LumenFieldError("confirmation", mismatch)))
                        }
                    ) { api.signUp(email, password) }
                }
            },
            loading = form.isSubmitting
        ) { LumenText("Create account") }
    }
}
```

The state adds no copy of its own. Show your own message for `LumenFormStatus.Failed`, and announce
success in the way your flow needs. In a `LumenDialogForm`, pass `form.isSubmitting` as `pending`
and attach `lumenFormField` to the fields. The state moves focus itself, so `invalidField` can stay
unset.

For a single value, `LumenInlineEdit("Name", name, onSave = { name = it })` manages its draft.
Return a localized error from `validate` or `null` to accept. Escape or Cancel discards edits.

`LumenSearchDialog` takes `visible`, `title`, `query`, `onQueryChange`, a suspending `search`
provider, `onSelect` and `onDismiss`. Return ranked `LumenCommandItem` values with unique,
nonblank IDs. New queries and dismissal cancel the previous search. A provider failure or invalid
IDs show a retry action. Arrow keys skip disabled results and Enter opens the active result.

`LumenPicker` and `LumenMultiSelect` open from a select-style field trigger with a chevron instead
of a filled button, so a picker now fills its width like other fields. Picker and autocomplete
results open in an anchored option list on the surface color with a hairline border. Options are
start-aligned rows. The selected option is tinted brand-soft and marked with a check; disabled
options fade. The multi-select trigger shows the selection count, its options mark every selected
value with a check, and the chips use an `x` remove control. Mention suggestions use the same rows.
`LumenDateField`, `LumenDateRangeField` and `LumenTimeField` open their Material pickers from the
same field trigger, with a trailing calendar or clock icon as the web date picker and time input.

`LumenTextField` also takes an optional `placeholder`, a `description` shown below the field while
there is no error, and `readOnly`. `LumenCheckbox` takes `indeterminate` for a partly selected
group: it shows a dash, is announced as mixed, and reports `true` when activated. Field-like
components (cascader, tree select, transfer, mentions, color picker, rating, date, time and number
fields, sliders) share the semibold field label. `LumenNumberField` places its − and + steppers in
the field row as outline icon buttons. The cascader trigger shows a chevron-down. `LumenSlider` and
`LumenRangeSlider` draw a thin track with a brand active segment and brand thumbs, and they show
step ticks on the track only when there are ten or fewer intervals. Multi-select value chips use the
neutral muted chip, and a chip label stays on one line.

Use `tone` on `LumenSlider` to change both the active track and the thumb. It defaults to
`LumenMetricTone.Brand`. Pass `activeColor` to override the enabled color for a product scale.
The disabled state uses muted ink. An app that renders its own heading
can hide the built-in row with `showsLabel = false`. The adjustable control keeps its name and
formatted value. Include the meaning of the tone in the value.

```kotlin
LumenSlider(
    label = "Intensity",
    value = intensity,
    onValueChange = { intensity = it },
    valueRange = 1f..10f,
    steps = 8,
    valueLabel = "${intensity.toInt()} of 10, $description",
    tone = intensityTone,
    showsLabel = false
)
```

`LumenInputOTP` draws one cell per digit over a single transparent native input. Six- and
eight-digit codes split into two groups with a dash between them. `LumenRating` draws solid stars,
`LumenStat` puts the label above the value, and empty states, error states and disclosures use the
web panels.

### Form looks

Forms keep the outline box with the label on top unless you opt in. `LumenFormAppearance` sets the
look of every field inside it. The nearest container wins, and a value you leave out keeps the
enclosing one.

```kotlin
LumenFormAppearance(LumenFieldVariant.Filled, LumenLabelPlacement.Inside) {
    LumenFormSection("Payment", description = "Charged once a month.") {
        LumenFieldSet(legend = "Card details") {
            LumenTextField(number, { number = it }, "Card number")
            LumenTextField(expiry, { expiry = it }, "Expiry", Modifier.lumenFieldSpan(LumenFieldSpan.Half))
            LumenTextField(code, { code = it }, "CVC", Modifier.lumenFieldSpan(LumenFieldSpan.Half))
        }
    }
}
```

- `LumenFieldVariant` is `Outline`, `Filled`, `Underline`, `Quiet`, `Soft` or `Inset`. Focus and
  errors always show. `Soft` is a brand tint with rounder corners and no border at rest; `Inset`
  keeps the border and adds an inner shadow. `Filled`, `Quiet` and `Soft` fields draw a full border
  when Android asks for more contrast.
- `LumenLabelPlacement` is `Top`, `Inside` or `Start`. `Start` needs a container at least 400 dp
  wide and goes back on top below that and at accessibility text sizes. Accessible names don't
  change. Checkboxes, sliders, uploads and one-time codes keep their label on top.
- `LumenFieldGroup` places its label the same way for a `LumenPicker`, `LumenInputGroup` or phone
  input. An inside label stays on top of any other content.
- `LumenFieldSet` joins fields in one frame. Spans are `Full`, `Half` and `Third`, and cells stack
  below 280 dp and at accessibility text sizes. Wrap a picker, an input group or a control that isn't
  a field in `LumenFieldGroup`, which labels its cell and keeps it off the shared edges.
- `LumenChoiceList` turns `LumenCheckboxCard` and `LumenRadioCardGroup` options into rows of one
  frame. The radio group's `label` then names it for TalkBack only.
- `LumenFormSection` puts its title beside the fields from 640 dp. Pass `showDivider = false` for the
  last section.
- `LumenFormActions` holds the buttons and an optional `status`, whose changes are announced politely.
  `sticky = true` styles it as a bottom bar. It doesn't pin itself: use it as a scaffold's bottom bar
  with `Modifier.imePadding()`.

Use `lumenUsesFormLook()` in your own field to know when a default box would look out of place.

### Control appearances

Nine controls take an `appearance` parameter. The first value is the default and keeps the original
look, so existing screens don't change. Labels, roles and 48 dp hit slots stay the same in every
appearance.

```kotlin
LumenCheckbox("Email me updates", checked, { checked = it }, appearance = LumenCheckboxAppearance.Tinted)
LumenRating("Score", score, { score = it }, appearance = LumenRatingAppearance.Hearts)
LumenTextField(name, { name = it }, "Name", appearance = LumenTextFieldAppearance.Filled)
```

| Control                 | Enum                              | Values                                                                                 |
| ----------------------- | --------------------------------- | -------------------------------------------------------------------------------------- |
| `LumenCheckbox`         | `LumenCheckboxAppearance`         | `Solid`, `Tinted`, `Outlined`, `Compact`, `Rounded`, `Circular`, `Card`, `Descriptive` |
| `LumenRadioGroup`       | `LumenRadioAppearance`            | `Ring`, `Solid`, `Trailing`, `Row`, `Tile`, `Icon`, `Horizontal`                       |
| `LumenTabs`             | `LumenTabsAppearance`             | `Track`, `Underline`, `Pill`                                                           |
| `LumenSegmentedControl` | `LumenSegmentedControlAppearance` | `Standard`, `Compact`, `Fill`, `Icons`                                                 |
| `LumenToggle`           | `LumenToggleAppearance`           | `Standard`, `Compact`, `Icon`                                                          |
| `LumenToggleGroup`      | `LumenToggleGroupAppearance`      | `Connected`, `Separated`, `Pill`                                                       |
| `LumenSlider`           | `LumenSliderAppearance`           | `Continuous`, `Stepped`, `Labeled`                                                     |
| `LumenRating`           | `LumenRatingAppearance`           | `Stars`, `Hearts`, `Numbers`                                                           |
| `LumenTextField`        | `LumenTextFieldAppearance`        | `Outlined`, `Filled`, `Minimal`                                                        |

- Empty checkbox boxes use muted ink and empty radio rings use soft ink in every appearance, so
  they keep 3:1 contrast and an empty ring never reads as a divider.
- `Rounded` and `Circular` checkboxes keep the solid paint in a softer or round box. `Card` frames
  the row and tints it brand soft while checked. `Descriptive` leads with the label and description
  and puts the box at the row's end. Every checkbox row stays one toggle target.
- `Tile` and `Icon` radios wrap framed tiles side by side; pass icons keyed by option value with
  `LumenRadioGroup(label, options, value, onValueChange, icons = …, appearance = LumenRadioAppearance.Icon)`.
  The label stays each option's accessible name. `Horizontal` lays ring options out in one wrapping line.
- `Stepped` sliders mark each step for up to twenty intervals. Any slider with `steps` reports the
  stop the thumb shows, so a `valueLabel` built from the value always matches the thumb. `Labeled`
  shows the value in a bubble above the thumb.
- `Icons` segments show each option's icon, and the label stays the accessible name.
- `Hearts` ratings use the danger hue. `Numbers` fills only the chosen number with brand solid,
  because a numbered scale names one value.
- `Pill` tabs mark the selected tab with a soft brand pill and a brand edge.
- A tab list wider than its space scrolls, and its edges fade while more tabs sit past them.
- `LumenTextFieldAppearance.Filled` and `Minimal` use the `Filled` and `Underline` field variants
  and override an enclosing `LumenFormAppearance`. `Outlined` keeps the inherited look. Focused and
  invalid fields still show their full frame. Labels stay visible while the field has a value, and
  a label inside the frame uses soft ink for contrast on tinted fills.

#### Tab content

Pass a `LumenTabsStyle` to show icons, badges or a full-width list. The existing `appearance`
overload keeps working and uses the default style.

```kotlin
LumenTabs(
    label = "Mail",
    options = options,
    value = tab,
    onValueChange = { tab = it },
    style = LumenTabsStyle(
        appearance = LumenTabsAppearance.Underline,
        icons = mapOf("inbox" to LumenIcons.Inbox, "archive" to LumenIcons.Archive),
        badges = mapOf("inbox" to "3"),
        fullWidth = true
    )
) { selected -> MailPanel(selected) }
```

- `icons` puts an icon before the label. With `iconOnly`, a tab that has an icon hides its label,
  which stays the tab's accessible name.
- A `badges` entry adds a short count or status after the label and is read with it, as "Inbox, 3".
- `fullWidth` shares the width equally instead of scrolling. Every tab keeps its 48 dp target.

### Overlays, navigation and status

In 7.2, `LumenSheet` and `LumenAlertDialog` use the caller’s
`LocalContext`, `LocalConfiguration` and `LocalResources`. Resolve strings inside the form so they
follow in-app language changes. Keep the draft above the sheet and pass translated button labels,
including cancel and loading labels, explicitly.

```kotlin
val draft = rememberTextFieldState()
LumenSheet(visible, onDismiss, actions = {
    LumenButton(onClick = onSave) { Text(stringResource(R.string.save)) }
}) {
    LumenTextarea(draft, stringResource(R.string.notes), lineLimits = TextFieldLineLimits.MultiLine(2, 6))
}
```

Overlays share one scrim: ink-tinted at 48% in light schemes and black at 60% in dark ones.
`LumenAlertDialog` and `LumenSheet` draw a surface panel with an 18 sp semibold title and a soft
14 sp description, and a sheet shows hairlines above and below its body only while it scrolls.
`LumenMenu` draws a hairline surface panel with 14 sp rows that fill muted while pressed, and a
separator before the first destructive action. `LumenTooltip` is an inverted ink bubble with 12 sp
text. The selected `LumenNavigationBar` destination sits on a brand-soft pill with an ink label, and
`LumenTopAppBar` is a 56 dp surface whose bottom hairline appears when content scrolls beneath it.
Navigation labels in `LumenNavigationBar` and `LumenAdaptiveNavigationScaffold` show an ellipsis
when narrow layouts or enlarged text cannot fit the full label. Their full accessible names remain
available for TalkBack and selection.
`LumenBadge` takes an optional `variant`: `LumenBadgeVariant.Soft` (the default tinted badge),
`Solid` (brand-solid for a neutral badge, as the web default badge, or the tone color) and `Outline`
(transparent with a line border). `LumenAlert` leads with a status icon in the tone color (`icon`,
`null` hides it), and inline tone alerts drop their border for a slightly stronger tint, as on the
web. `LumenListRow` is a compact transparent row whose leading and trailing slots center
vertically; see [Rows, dividers and inline text](#rows-dividers-and-inline-text) for selection and
row actions. Illustration strokes no longer scale with the artwork (3 dp at every size, as the web's
non-scaling stroke), and the aurora backdrop draws soft radial glows that fade to transparent.
`LumenCarousel` shows the next slide peeking in at the end edge (`peek`, 40 dp by default; pass
`0.dp` for a single full-width slide) with outline chevron buttons.
Use `LumenSkeleton(pattern = LumenSkeletonPattern.Dots)` for a dotted fill on any shape.
The default fill is dotted in `LumenNamedThemes.Dots` and solid elsewhere. Raising Android's
contrast level or enabling High contrast text makes the default fill solid in Dots too.
An explicit `LumenSkeletonPattern.Dots` or `LumenSkeletonPattern.Solid` always wins.
`LumenSkeleton` pulses slowly and stays still when Android's Remove animations setting is on.
`LumenSpinner` is a 20 dp brand ring on a line track, and `LumenGauge` draws a 108 dp ring with its
label below. `LumenAgenda` and `LumenSchedule` sit in one framed panel; agenda rows divide with
hairlines, and schedule events are brand-soft blocks with a brand tone bar. Kanban columns are
quiet muted lanes with framed cards, and each reachable move is a quiet icon button named by
`formatMove`.

### Rows, dividers and inline text

A `selected` `LumenListRow` fills brand soft and announces itself as selected, as the web's selected
list and tree rows; unselected rows don't announce a selection state. Pass `onClick` to make the
whole row one button, labeled by its content, with a muted pressed fill and a brand focus ring.
Without `onClick` the row stays passive, so keep independent controls, such as a trailing button,
in passive rows. Use both in a list beside its detail so the open record stays highlighted:

```kotlin
LumenListRow(
    selected = record.id == openId,
    onClick = { openId = record.id },
    trailing = { LumenIcon(LumenIcons.ChevronRight, contentDescription = null) }
) { LumenText(record.name) }
```

`LumenDivider` takes `orientation = Orientation.Vertical` for a rule between inline
items. A vertical divider fills the available height, at least 24 dp, so put it in a bounded row
such as `Row(Modifier.height(IntrinsicSize.Min))`. Both orientations use the named theme's border
width and stay hidden from TalkBack.

`LumenText` also accepts an `AnnotatedString` in the same `variant` and `tone`, so an inline
`LinkAnnotation` link reads in the surrounding caption or body style:

```kotlin
LumenText(
    buildAnnotatedString {
        append("Built with Lumen by ")
        withLink(LinkAnnotation.Url("https://santi020k.com", linkStyles)) { append("santi020k") }
    },
    variant = LumenTextVariant.Caption,
    tone = LumenTextTone.Muted
)
```

`LumenDisclosure` takes `variant = LumenDisclosureVariant.Unframed` inside a card or another panel:
it drops the surface, border and radius and uses the web flush accordion's 4 dp inset, so the card
keeps the only frame.

Disclosure and accordion bodies expand and collapse from the top. Chart data, filter controls,
inline help, reasoning and tool activity use the same transition. Interactive cards compress
slightly on press while their touch targets stay fixed. Android’s Remove animations setting
turns off these effects.

`LumenSegmentedControl` hugs its segments, as the web's inline segmented control. Give it
`Modifier.fillMaxWidth()`, or any other fixed width, and the segments share that width equally.
Segments that would overflow a narrow container shrink to a common width and truncate their labels.
At twice the default font size, `lumenUsesLargeText()` returns true and the segmented control uses
wrapping radio rows with the same selection. Set `adaptive = false` to keep the track. Both text
overloads accept `maxLines`, `overflow`, `textAlign` and `autoSize`. Use `TextOverflow.Ellipsis`
for bounded summaries and let essential labels wrap. Recompile v6 consumers against the v7
signatures even when existing source calls use only default arguments.

## Custom control content

Custom adapter controls can wrap their content in `LumenControlContent(color = foreground) { ... }`
to let default `LumenText` and `LumenIcon` inherit the resolved control foreground. Explicit text
tones and icon tints still win. The surrounding control must provide its own readable fill/foreground
pair, accessible name, interaction, and disabled state; this provider changes content color only.

```kotlin
LumenControlContent(color = foreground) {
    LumenIcon(LumenIcons.Check, contentDescription = null)
    LumenText("Save")
}
```

## Install

Use Android API 23 or newer. Lumen 7 requires
[compile SDK 37.1 or newer](https://github.com/santi020k/lumen/blob/main/docs/migrating-v6-to-v7.md#jetpack-compose).

Add Maven Central with `mavenCentral()` alongside `google()` in the
`dependencyResolutionManagement` repositories in `settings.gradle.kts`. Put the dependency
in your application module's `build.gradle.kts` and sync Gradle.

The example uses Lumen 7 from [Maven Central](https://central.sonatype.com/artifact/com.santi020k/lumen-compose).
An app that stays on v6 uses version `6.1.0` for the foundation, which includes what v7 splits into add-ons.

```kotlin
dependencies {
    implementation("com.santi020k:lumen-compose:7.2.0")
}
```

Now [wrap your screen](#usage) in `LumenTheme`.

### Optional Lumen 7 dependencies

Each add-on includes the foundation. Copy only the lines you need into `dependencies`
and keep all Lumen artifacts on the same version. For a watch app, follow the
[Wear OS guide](https://github.com/santi020k/lumen/tree/main/packages/compose/wear#install).

```kotlin
implementation("com.santi020k:lumen-compose-icons:7.2.0")
implementation("com.santi020k:lumen-compose-phone:7.2.0")
implementation("com.santi020k:lumen-compose-qr:7.2.0")
implementation("com.santi020k:lumen-compose-fonts:7.2.0")
```

| Artifact                            | Adds                                                               |
| ----------------------------------- | ------------------------------------------------------------------ |
| `com.santi020k:lumen-compose-icons` | The icon catalog: `LumenIcons.Search` and 2,722 more references    |
| `com.santi020k:lumen-compose-phone` | `LumenPhoneInput`, `LumenCountryFlag`, libphonenumber and flags    |
| `com.santi020k:lumen-compose-qr`    | `LumenQRCode` and `encodeLumenQRCode`, with the ZXing core encoder |
| `com.santi020k:lumen-compose-fonts` | The bundled theme fonts and `withBundledFont()`                    |

### Lumen 7 changes

Lumen 7 splits Compose into a foundation and add-on artifacts, so an app ships only what it uses.
See the [6 to 7 guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-v6-to-v7.md#jetpack-compose).

- `lumen-compose-icons`, `lumen-compose-phone`, `lumen-compose-qr` and `lumen-compose-fonts` hold the
  icon catalog, `LumenPhoneInput`, `LumenQRCode` and the bundled fonts. Each exposes the foundation.
- Components take `LumenIconResource` instead of `LumenIconName`. Use `LumenIcons.Search` and other
  direct references; the name lookup moves to the opt-in `LumenIconCatalog`.
- Themes draw the system font unless the app adds `lumen-compose-fonts` and calls
  `withBundledFont()`.
- `disabled` becomes `enabled` on 15 composables, the four orientation enums become Compose
  `Orientation`, and `LumenKanbanMoveDetail` matches the other platforms.

### 6.0.0 release notes

Compose 6.0.0 ships with Lumen 6. Every Lumen package now shares the Lumen major, so Compose moves
from 4.1 straight to 6.0.0 with no 5.x release. It contains breaking changes, so review these before
you update:

- The 48 legacy `LumenIconName` values kept for renamed Lucide icons and the brand `X` alias are
  removed. Use the current names, for example `TriangleExclamationPoint` instead of `TriangleAlert`
  and `BrandXTwitter` instead of `BrandX`. The
  [v5 to v6 guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-v5-to-v6.md#icon-names)
  lists every rename.
- The hidden Compose 4.1 `LumenNamedTheme` constructor and `copy` overloads are removed. Recompile
  binaries built against 4.1; source code needs no change.
- The other Compose 4.1 signatures kept only for binary compatibility are removed. `LumenButton`,
  `LumenIconButton`, `LumenSpinner`, `LumenAlertDialog`, `LumenSheet`, `LumenSchedule` and
  `LumenStat` each have one signature in which `tone`, `tint`, `closeLabel`, `now` or `trend`
  defaults to `null`, and the hidden `LumenCascader`, `LumenMenuItem` and
  `LumenTableColumn` overloads are gone. Recompile binaries built against 4.1. Calls with named
  arguments need no change. Name the argument where a call passed `LumenButton` `content`,
  `LumenSheet` `actions`, `LumenStat` `graphic` or `LumenMenuItem` `onClick` positionally, or passed
  `LumenSchedule` `formatTime`, `LumenCascader` `formatDisclosure` or the `onSelectionChange` of
  `LumenBarChart`, `LumenPieChart`, `LumenScatterChart` or `LumenComboChart` as a trailing lambda:
  new defaulted parameters now follow them. New parameters also come before the last slot of
  `LumenAlert`, `LumenListRow`, `LumenDisclosure`, `LumenCarousel`, `LumenGauge`,
  `LumenSettingsRow`, `LumenKanbanBoard`, `LumenKanbanColumn`, `LumenTreeGrid` and
  `LumenAdaptiveNavigationScaffold`; name that slot when you pass it inside the parentheses.
- `LumenNamedThemes.Field`, `LumenThemePreset.Studio` and `LumenPresetColors.StudioLight` /
  `StudioDark` are removed. See [Retired Field, Clay, KinJar and the Studio preset](#retired-field-clay-kinjar-and-the-studio-preset)
  for generated replacements and the new `LumenNamedThemes.Studio`.
- `LumenSegmentedControl` now hugs its segments, as on the web and in SwiftUI, instead of filling
  the available width. Pass `Modifier.fillMaxWidth()` to keep a full-width track with equal segments.

It also adds the Luminous, Voltage, Signal, Classic, Studio and Aura named themes,
`LumenBrandGradient`, `LumenThemeElevation.Glow`, and an optional
`tone` on `LumenButton` and `LumenIconButton`. Brand gradients follow the web: loading primary
actions and disabled selected days keep them, and Android's contrast settings turn them back into
the solid brand fill (see [appearance presets](#appearance-presets)). The native visual parity work adds
`LumenButtonIntent.Outline`, `LumenBadgeVariant`, `LumenAlert` `icon`, `LumenCheckbox`
`indeterminate`, `LumenTextField` `placeholder`, `description` and `readOnly`, `LumenCarousel`
`peek`, chart `heading` and `description` on bar, pie, scatter, range and combo charts,
`LumenTreeGrid` `nameColumnLabel`, `LumenBreadcrumb` `overflowLabel`, `LumenKanbanBoard`
`formatCount` and `LumenKanbanCard` `tag`. It also adds `LumenListRow` `selected` and `onClick`,
`LumenSettingsRow` `onClick` with an optional `control`, `LumenDivider` `orientation`,
`LumenDisclosure` `variant` and a `LumenText` overload for an `AnnotatedString`. Every addition is
optional, so existing calls with named arguments keep compiling; a `when` over `LumenButtonIntent`
needs an `Outline` branch or an `else`.
Compose and Wear share the 6.0.0 release coordinate. To return to the previous release, restore the
4.1.1 dependency pin and the previous icon names.

## Settings in Lumen 7

Use `LumenScreen` for a scrollable, centered column. Group rows with `LumenSettingsSection`,
which accepts a heading, optional description and footer. Use `LumenSettingsLink` for web links
and `LumenAboutHeader` for the app mark, story and localized version and build text.
Pass your localized version and build string to `version`. Web links use the host's
`LocalUriHandler`. Invalid URLs render a row without an action.

## Workspace panels and support feedback

`LumenWorkspacePanel` groups a heading, optional description, actions and content. Pass
`rail = true` to move the heading beside the content when the panel is at least 896 dp wide
including its scaled card padding and the font scale is below 1.5. Use `padded = false`
for a body with its own insets. For app destinations, use
`LumenAdaptiveNavigationScaffold` with automatic, bar or rail layout.

`LumenThemeTypography("Inter", 700, 0f, headingFamily = FontFamily.Serif)` gives large titles,
headlines and display text a separate Compose font. Omit `headingFamily` to follow the body
face. A custom Material typography passed to the scope keeps its own families.

This support feedback recipe takes state from the screen. The application validates the message,
submits once, keeps the draft on failure and reports a retry time when the server limits requests.
Clear the draft only after success. A help topic also works as `LumenTooltip(topic)` on a control.
Omit `inlineHelp` to open it in a popover. Both modes announce the help action's state.
Pass localized `expandedLabel` and `collapsedLabel` strings to `LumenHelpTopic` alongside
the label and message. The state labels default to “Expanded” and “Collapsed”.

```kotlin
@Composable
fun SupportFeedback(
    draft: String, onDraftChange: (String) -> Unit, pending: Boolean,
    error: String?, onSubmit: (String) -> Unit
) {
    val topic = LumenHelpTopic("What should I include?", "Describe what happened. Omit passwords.",
        expandedLabel = "Guidance shown", collapsedLabel = "Guidance hidden")
    LumenWorkspacePanel("Support", rail = true) {
        LumenSectionHeader("Feedback", help = topic, inlineHelp = true)
        LumenTextarea(draft, onDraftChange, "Message", errorMessage = error, enabled = !pending)
        LumenButton(onClick = { onSubmit(draft.trim()) }, loading = pending,
            enabled = draft.isNotBlank() && !pending) { LumenText("Send feedback") }
    }
}
```

## Usage

Sync Gradle and wrap the application content in `LumenTheme`:

```kotlin
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.santi020k.lumen.LumenButton
import com.santi020k.lumen.LumenSurface
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenTheme

@Composable
fun WelcomeScreen(onContinue: () -> Unit) {
    LumenTheme {
        LumenSurface {
            Column {
                LumenText("Welcome", variant = LumenTextVariant.Title)
                LumenButton(onClick = onContinue) {
                    Text("Continue")
                }
            }
        }
    }
}
```

## Custom themes

If the application already owns a Material 3 theme, pass its values through the single Lumen
provider instead of nesting another `MaterialTheme` or overriding `LocalLumenTheme` manually:

```kotlin
LumenTheme(
    darkTheme = useDarkTheme,
    materialColorScheme = productColorScheme,
    materialColorOverrides = LumenMaterialColorOverrides(
        brand = productBrand,
        accent = productAccent,
        success = productSuccess,
        warning = productWarning
    ),
    typography = ProductTypography,
    shapes = ProductShapes
) {
    AppContent()
}
```

The Material mapping supplies canvas, surface, text, line, brand, accent, and danger roles.
Lumen palettes also supply Material surface containers and navigation selection colors, so adaptive
bottom bars and rails follow the selected preset in both light and dark appearances. The
explicit overrides preserve product semantics that Material does not model directly or that must
remain distinct from its primary and secondary colors. Applications with complete Lumen palettes
can pass `LumenThemeValues` instead.

## Component catalog

The native set includes Text, Icon, IconButton, Surface, Button, ButtonGroup, TextField, Textarea,
FieldGroup, Toggle, SettingsRow, SearchField, DateField, DateRangeField, TimeField, Autocomplete,
NumberField, PullToRefresh, PhoneInput, Checkbox, RadioGroup,
SegmentedControl, Tabs, Chip, Picker, Slider, Badge, Divider, Spinner, Card, Alert, Toast, Progress,
Skeleton, Graphic, Backdrop, DotField, DotSurface, DotStatus, DotShape,
Illustration, Image, Disclosure, Gauge, and Avatar.
`LumenAlertDialog`, `LumenSheet`, `LumenMenu`, and `LumenShareButton` add Material-native controlled
presentation and Android share-sheet integration while application state remains host-owned.
Sheets scroll their content by default, respond to keyboard insets, and keep ordinary actions
outside the scrolling body. Large text or short windows use a full-content scrolling fallback.
Set `scrollable = false` for application-owned lazy collections and `dismissible = false` while
work must prevent back, scrim, or swipe dismissal. The application retains explicit visibility
ownership. `LumenFieldGroup.requiredLabel` and `LumenTabs.panelAccessibilityLabel` accept localized
spoken descriptions; tab panels otherwise use the selected tab's visible label.
`LumenNavigationBar` provides Material-native destination selection while the application retains
ownership of its navigation controller, back stack, deep links, and selected screen.
Pass a remembered `LumenNavigationBarScrollState` to the bar and attach
`lumenNavigationBarScrollBehavior` above a lazy or scrollable child to hide the bar after deliberate
forward scrolling and reveal it on reverse scrolling. Navigation items support accessible badges
and `onReselect` for application-owned scroll-to-top or nested-stack behavior.
`LumenNavigationBarAccessory` adds compact status or actions above bottom navigation, while
`LumenAdaptiveNavigationScaffold` defaults to `LumenNavigationLayout.Automatic`, using Material's
window and posture information to switch between a bottom bar and navigation rail. Pass
`layout = LumenNavigationLayout.Bar` or `.Rail` when the application owns its responsive policy;
for example, the playground keeps a rail in windows at least 600 dp wide even at compact heights.
Rails scroll when their destinations exceed the available height. Changing layout keeps the content
composition mounted; the application still owns saved destination and draft state. The Android-specific tier also includes
`LumenFloatingActionButton`, with Material-native geometry, semantic intents, and optional hide or
follow-navigation behavior.

`LumenPhoneInput`, in `lumen-compose-phone`, uses Google libphonenumber metadata to provide a searchable,
localized country picker, calling codes, as-you-type formatting, validation, and normalized E.164
output. Country flags supplement the visible country name and calling code; they are never the only
country identifier.

The phone editor accepts pasted `tel:` numbers, fullwidth plus signs and Unicode decimal digits.
Extensions stay out of E.164. A pasted number outside the allowed countries stays editable and
invalid. Pass `invalidNumberMessage` to customize the error. The default labels use Android string
resources, including Spanish.

The module intentionally uses
Material 3/Compose APIs and TalkBack semantics rather than translating DOM behavior. Components take
icons as `LumenIconResource`, a drawable reference. `LumenIcons` in `lumen-compose-icons` provides all
canonical Lucide interface icons and namespaced Font Awesome Free brands used by web, React Native,
and SwiftUI; for example, `LumenIcons.Search` and `LumenIcons.BrandGithub`. Each is a direct
reference, so R8 drops the icons an app doesn't use. `LumenIconResource(R.drawable.logo)` wraps an
app drawable. Icons also continue to accept app-provided `ImageVector` values for
Material or product-specific escape hatches. They remain decorative when their content description
is omitted and require a description inside `LumenIconButton`. See `THIRD_PARTY_NOTICES.md` for
artwork licenses, attribution, and the brand-trademark boundary.

Both `LumenIconButton` overloads accept `loading` and a localized `loadingLabel` (default
`"Loading"`). Loading replaces the icon with a decorative spinner, preserves the action’s
`contentDescription` and semantic tone, and disables activation. The button exposes the busy copy
as its state description; completing the operation restores the icon and its requested enabled state.

Icon resources work wherever these components take an icon: `lumenNavigationItem` builds a
navigation item from `iconName` and an optional `selectedIconName`, `LumenMenuItem` takes
`leadingIconName`, and `LumenFloatingActionButton` has a `name` overload. `lumenIconPainter` returns
an icon as a `Painter` for `LumenImage` or Material slots. Build navigation items during
composition, because icons load from resources.

To pick an icon by name at run time, such as from server data, opt in to `LumenIconCatalog`. It
keeps every catalog icon in the app, so prefer direct references:

```kotlin
@OptIn(LumenIconCatalogApi::class)
val icon = LumenIconCatalog.resource(name) ?: LumenIcons.CircleQuestionMark
```

```kotlin
LumenFloatingActionButton(
    name = LumenIcons.Plus,
    contentDescription = "Create project",
    onClick = ::createProject
)

val destinations = listOf(
    lumenNavigationItem(Destination.Home, "Home", LumenIcons.House),
    lumenNavigationItem(Destination.Updates, "Updates", LumenIcons.Bell, badge = LumenNavigationBadge.count(3))
)

LumenMenuItem("Duplicate", leadingIconName = LumenIcons.Copy, onClick = ::duplicate)
```

```kotlin
val navigationScrollState = rememberLumenNavigationBarScrollState()

Scaffold(
    modifier = Modifier.lumenNavigationBarScrollBehavior(navigationScrollState),
    floatingActionButton = {
        LumenFloatingActionButton(
            name = LumenIcons.Plus,
            contentDescription = "Create project",
            onClick = ::createProject,
            scrollState = navigationScrollState,
            navigationBehavior = LumenFloatingActionButtonNavigationBehavior.HideWithNavigation
        )
    },
    bottomBar = {
        Column {
            LumenNavigationBarAccessory(scrollState = navigationScrollState) {
                LumenText("Uploading 3 files", variant = LumenTextVariant.Label)
            }
            LumenNavigationBar(
                items = destinations,
                selectedValue = destination,
                onValueChange = ::setDestination,
                onReselect = ::scrollDestinationToTop,
                scrollState = navigationScrollState
            )
        }
    }
) { contentPadding ->
    LazyColumn(contentPadding = contentPadding) { /* application content */ }
}
```

For full-window phone, tablet, foldable, split-screen, and desktop-window layouts:

```kotlin
LumenAdaptiveNavigationScaffold(
    items = destinations,
    selectedValue = destination,
    onValueChange = ::setDestination,
    onReselect = ::scrollDestinationToTop
) {
    DestinationContent(destination)
}
```

EmptyState, ErrorState, ListRow, Banner, Stat, SectionHeader, and StatusBar provide reusable product structure
with native Compose slots for graphics, actions, and trailing content.
`LumenCard` accepts shared `padding` and `radius` roles while preserving its extra-large/large
defaults. `LumenStatusBar` uses a distinct decorative icon for every tone and accepts `iconName`
when a product needs a more specific symbol, so visual status is not conveyed by color alone.

## Complete gallery and screenshots

`apps/playground-android` is the executable reference for every public Compose component. It covers
controlled success, error, disabled, loading, destructive, overlay, sharing, navigation, and empty
states rather than rendering a static style sheet. The same project contains the separate Wear OS
consumer so phone applications can verify that they do not acquire wearable dependencies.

After installing the debug application on an API 37 phone emulator, filter directly to a component
state and capture it with:

```bash
adb shell am start -W \
  -n com.santi020k.lumen.playground.compose/.MainActivity \
  --es component '"Alert dialog"'
adb exec-out screencap -p > alert-dialog.png
```

Use `apps/playground-android/scripts/capture-component-screenshots.sh` to capture every public phone
or Wear component on the currently connected target. The generated PNGs live beneath the
playground's ignored `build/screenshots` directory and are verification evidence, not package
assets.

See the [native component reference](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for installation, the complete
API matrix, native image mapping, and accessibility requirements.
Use the shared [Compose error-handling guide](https://github.com/santi020k/lumen/blob/main/docs/error-handling.md#jetpack-compose) when
integrating `LumenErrorState`; it covers error/offline classification, layouts, announcements, safe
references, and loading-safe retries.
Use the [native device validation matrix](https://github.com/santi020k/lumen/blob/main/docs/native-device-validation.md) when verifying
TalkBack, font scaling, contrast, focus order, and reduced motion on hardware.

## Appearance presets

Use `LumenTheme(preset = LumenThemePreset.Glass)` or customize `LumenThemeValues.preset(...)`. See [appearance presets](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md) for dimensions, precedence and the solid material fallback.

Choose a named theme at the root or a local screen boundary. The root follows Android's
appearance setting. A nested scope inherits its parent's resolved scheme. Pass
`darkTheme = true` or `false` to pin a subtree, including dialogs and sheets opened inside it.

```kotlin
import com.santi020k.lumen.LumenNamedThemes
import com.santi020k.lumen.LumenThemeScope

LumenThemeScope(LumenNamedThemes.Luminous) {
    AccountSettings()
    LumenThemeScope(LumenNamedThemes.Paper, darkTheme = false) {
        ArticlePreview()
    }
}
```

For an appearance picker, keep a `LumenColorScheme.System`, `.Light` or `.Dark` in app state.
Pass `darkTheme = preference.isDark()` to `LumenTheme` or `LumenThemeScope`. System reads the
current Android configuration even inside a pinned parent. Omit `darkTheme` on nested scopes
that should inherit the parent. Outside composition, `preference.isDark(systemDark)` accepts
the device setting from the host.

Paper uses compact corners and serif titles.
`LumenNamedThemes.Luminous` uses Manrope, pill buttons and a soft brand-tinted card shadow.
`LumenNamedThemes.Voltage` uses Inter, a ring card outline and compact control padding; touch
targets stay at least 48 dp. `LumenNamedThemes.Signal` uses Bricolage Grotesque, 1.5 dp line
outlines on actions and cards, and a solid offset card shadow. `LumenNamedThemes.Classic` keeps
the Lumen 5 default look: warm paper neutrals, a deep teal brand, Montserrat and a 10 dp base
radius. `LumenNamedThemes.Studio` is a dense, quiet theme for pro tools: pure grays, ink primary
actions, one blue for links, selection, focus and the first chart series, a violet accent for the
second series, Inter, 4/6/8 dp radii and compact control padding. Its cards are flat with full-strength borders, while menus and other
overlays keep the ring outline. `LumenNamedThemes.Aura` is an expressive product theme: Geist,
8/12/20 dp radii, an indigo brand between violet and blue gradient stops, and glow elevation.
`LumenNamedThemes.Mono` uses JetBrains Mono, compact controls, flat cards and calm motion.
`LumenNamedThemes.Dots` pairs Geist and pill controls with orange actions on porcelain or near-black surfaces.
Its default cards fade still brand dots over their top 16 dp without changing layout; muted and
tonal cards stay flat, and a raised Android contrast level or High contrast text removes the dots
from cards and default skeletons. A `copy` with new palettes keeps these treatments in the new brand.
These seven themes apply their
heading weight and tracking to display, headline and large title styles. Themes draw the system
font by default. To draw a theme's own family, add `lumen-compose-fonts` and call
`withBundledFont()`:

```kotlin
LumenThemeScope(LumenNamedThemes.Luminous.withBundledFont()) { AccountSettings() }
```

When the scope inherits its typography, the bundled variable font applies; a `typography` passed
to `LumenThemeScope` keeps its own font families. Variable fonts need Android 8.0 or later; earlier
releases keep the inherited font family. `lumenBundledTypography()` builds a Material 3 `Typography`
in bundled Inter, as the web default and Glass scopes and `LumenNamedThemes.Santi020k` draw it, and
`LumenFonts.fontFamily("Manrope")` returns one family. The fonts are redistributed under the SIL
Open Font License 1.1; see `fonts/FONT_NOTICES.md`. See the
[font guide](https://lumen.santi020k.com/docs/fonts) for the shared catalog and platform differences.
The santi020k theme uses ink for a Lumen primary button, violet for emphasis, and its own
chart accents. Material controls receive the named theme's solid action and paired foreground.
A supplied Material color scheme has precedence for Material controls. Scoped typography keeps
its enclosing Material values; Material shapes default to Lumen radii unless the app passes its
own. Android surfaces use opaque fills.

The default theme draws the shared v6 depth: cards, neutral alerts, and primary buttons rest on
the small token shadow and toasts on the large one, in the active scheme. Card borders mix the line
color 55% toward the surface, and alert, toast, banner, and badge tones use opaque fills mixed from
the tone, surface, and line colors. Named themes with their own elevation keep their treatment.

`LumenThemeElevation.Glow` pairs a brand-tinted hairline with depth. In the light scheme, the small
level adds an ink contact shadow and the medium and large levels add brand-tinted ambient light
below the surface. In the dark scheme, cards take the hairline and a 1 dp lit top edge, while
overlays add a centered brand bloom over a deep black shadow. `elevationScale` scales every
blurred layer, and zero removes the depth.

A named theme's optional `brandGradient`, a `LumenBrandGradient(angle, light, dark)`, paints the
large filled brand surfaces: an enabled or loading primary `LumenButton` or `LumenIconButton`
without a `tone`, the solid neutral `LumenBadge`, the `LumenProgress` fill and selected
`LumenCalendar` days. As on the web, a loading `LumenButton` dims its gradient as it dims a solid
fill, and a disabled selected day fades with the rest of its cell. The angle follows CSS: 0 points
up, 90 points right, and the line reaches both corners. It stays physical in right-to-left
layouts, as on the web. Each scheme needs at least two stops. Disabled, toned and non-primary
actions, themes with ink actions, and every other surface keep the solid `brandSolid` fill.
Material controls, such as the `LumenToggle` track and the `LumenDateRangeField` picker, stay solid
too. Only Aura sets a gradient; every other named theme leaves it `null`.

While off, `LumenToggle` draws its thumb and edge in `inkMuted` over a `surfaceStrong` track, which
keeps at least 3:1 contrast in every packaged theme. The off thumb is also smaller than the on
thumb, so the two states differ by more than color.

When Android asks for more contrast, every gradient surface draws the solid `brandSolid` fill
instead, as the web does under `prefers-contrast: more` and forced colors. A `LumenThemeScope`
whose theme has a gradient follows High contrast text on every release and the system contrast
level on Android 14 and later, where any level above standard counts. It updates when either
setting changes, and labels keep `onBrand`. Call `brush(isDark)` to paint a custom surface with the
active scheme's stops; that surface doesn't follow the contrast settings, so draw `brandSolid`
there when your app detects increased contrast.

To share a custom palette between screens, publish or pass a typed value owned by the app.
This Harbor theme customizes the accent in both schemes.

```kotlin
val harbor = LumenNamedThemes.Paper.copy(
    light = LumenNamedThemes.Paper.light.copy(accent = LumenColors.Light.brand),
    dark = LumenNamedThemes.Paper.dark.copy(accent = LumenColors.Dark.brand)
)
LumenThemeScope(harbor) { Reader() }
```

`LumenNamedTheme` is a data class, so `copy` keeps every field you don't pass, `brandGradient`
included. `LumenNamedThemes.Aura.copy(light = …, dark = …)` keeps Aura's violet-to-blue stops
under your new `onBrand`, which they weren't checked against. When you recolor a gradient theme,
pass `brandGradient = null` for solid fills, or a `LumenBrandGradient` whose stops keep the new
`onBrand` at 4.5:1 or more along the whole gradient, as Lumen checks for its own themes.

```kotlin
// Aura's type, shape and glow with the default Lumen colors and solid brand fills.
val auraDefaultColors = LumenNamedThemes.Aura.copy(
    light = LumenColors.Light,
    dark = LumenColors.Dark,
    brandGradient = null
)
```

Read the selected scheme and semantic colors from `LocalLumenTheme.current`.
Use `LumenThemeScope(theme = null, preset = LumenThemePreset.Glass)` when a single
picker switches between named themes and the existing presets.

Aura and Signal use expressive motion. Studio uses calm motion. Recoloring a preset or installing
its bundled font preserves that choice. To override it across nested scopes, wrap the content in
`CompositionLocalProvider(LocalLumenMotionIntensity provides LumenMotionIntensity.Standard)`.

### New themes and values in minor releases

A minor release can add named themes to `LumenNamedThemes`, and new entries to `LumenThemePreset`,
`LumenControlShape`, `LumenThemeElevation` and `LumenThemeDensity`. A `when` that lists every entry
stops compiling until you handle the new one. Add an `else` branch if it should keep compiling
across minor upgrades.

### Retired Field, Clay, KinJar and the Studio preset

Lumen 6 removes `LumenNamedThemes.Field`, the unreleased Clay and KinJar themes, and
`LumenThemePreset.Studio`. The palette generator in `@santi020k/lumen-core` replaces them.
`lumenPaletteStarters` holds `field`, `clay`, `kinjar` and `studio` entries, which are starting
points based on the retired themes. Pass an entry's `seeds` to `createLumenPalette(seeds)` for light
and dark color tokens. Pass the result to `lumenPaletteToThemePack(name, palette)`, then call
`exportLumenThemePackNative(pack, 'compose')` to write a Kotlin source file with your app's themes.

- Field and Clay: generate a pack from the matching starter.
- KinJar: use `LumenNamedThemes.Luminous` for Manrope, pill actions and soft depth, with a palette
  pack generated from the `kinjar` starter.
- Studio: switch to the `LumenNamedThemes.Studio` product theme. For a look closer to Lumen 5, keep
  the default preset and apply a pack generated from the `studio` starter instead.

## Data visualization

Bar, pie, scatter, range and combo charts accept the same optional `heading` and `description` as
`LumenLineChart`. Charts with two or more series or pie slices show a compact swatch legend below
the plot. Line charts draw ringed point markers and an area that fades to transparent; a missing
value breaks the line and keeps its axis label. The combo overlay line takes the web overlay styling,
the pie draws a round donut with surface separators, and the sparkline fills its width with an end
dot. Default value labels use the current locale with at most two decimals ("1,200", "88",
"35.5"). "View chart data" is a quiet inline toggle under a hairline.

`LumenCalendarHeatmap`, `LumenFunnelChart`, and `LumenBoxPlot` extend the chart catalog.
Calendar heatmaps use inclusive UTC `YYYY-MM-DD` ranges (up to 3,660 days), preserve missing dates,
and scroll week columns horizontally. Funnels preserve declared stage order and show supplied values;
they do not infer conversion percentages. Box plots accept ordered five-number summaries with
optional supplied outliers, which remain included in the numeric domain and readable disclosure.
Missing measurements use × marks; exact values remain available through the expandable data list.
Invalid input produces the invalid-data state before application formatters run. Pass translated
chart labels, date/value formatters, and box-plot statistic labels for localized output.

Heatmaps include labeled axes, a numeric color legend, and × markers for missing measurements.
Use a diverging color scale around a meaningful midpoint for signed data. The plot and expandable
list preserve zero and use the first measurement at each coordinate. See the
[native heatmap options](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#native-heatmaps) for domain and formatting APIs.

`LumenSparkline`, `LumenLineChart`, `LumenBarChart`, `LumenPieChart`, `LumenScatterChart`,
`LumenHeatmap`, `LumenRangeChart`, `LumenComboChart`, `LumenWaterfallChart`, and `LumenHistogram` use Compose Canvas with generated chart
tokens and TalkBack semantics. Data charts include a factual summary and an expandable readable data list.
Use `LumenChartX.Time(epochMillis)` for time coordinates: line charts sort time samples and position
them by elapsed time, so a long gap remains visibly longer than a short interval. Numeric line
coordinates also use their numeric distance; categories retain their declared order.

Formatting belongs to `LumenChartLabels`, not to stringified coordinates:

```kotlin
val chartLabels = LumenChartLabels(
    chartData = "CPU samples",
    formatX = { x ->
        when (x) {
            is LumenChartX.Time -> java.text.DateFormat
                .getTimeInstance(java.text.DateFormat.SHORT)
                .format(java.util.Date(x.epochMillis))
            else -> x.label
        }
    },
    formatValue = { value -> "${value.toInt()}%" }
)

LumenLineChart(
    series = cpuSeries,
    label = "CPU history",
    labels = chartLabels,
    reference = LumenChartReference(label = "Target", value = 70.0)
)
```

For a duration trend, use `yRange = 0.0..72.0` and a reference at 60 seconds. Pass
`pointColor = { colorsById[it.id] }` to override individual marker colors. Return `null` for the
usual tone or series marker. Set `yRange = null` to use automatic bounds with custom colors.
Keep the intensity description in each datum’s localized `toneLabel`. A line chart ignores an
invalid range or one that would hide a reading or reference and scales automatically.

`formatX` and `formatValue` format readable data; `formatValue` also formats the reference value.
For localized summary sentences, provide `formatSummary` or an explicit chart `summary` as well.

Value axes match the web charts. Automatic extents round outward to 1, 2, 2.5, or 5 × 10ⁿ ticks;
bar, combo, waterfall, and histogram axes include zero. Each tick has a hairline gridline, and zero
gets a stronger baseline. Tick labels use 12sp muted tabular digits with grouped numbers, and the
whole axis switches to compact notation such as `15K` or `1.25M` when a label would exceed five
characters. A custom `formatValue` formats value ticks instead, and a custom `formatX` formats
numeric scatter x ticks. Category labels stay centered on their points or bands, are shortened with
an ellipsis when long, and are thinned to an even stride only when they would overlap. Box plots,
bullet, lollipop, and dumbbell charts use the same five-tick target and numeric tick positions.
Explicit domain bounds stay exact. Calendar heatmaps shade days from 15 % to full series color with a
five-step legend, and funnel rows cycle through the series palette unless a row sets `tone`.
Keep `showData` enabled unless equivalent accessible values appear nearby. Swift's `bare` and
`height` options are not Compose parameters.

See the shared [data-visualization guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md).
See the [native compatibility matrix](https://github.com/santi020k/lumen/blob/main/docs/native-compatibility.md) for supported Android,
JDK, Gradle, Kotlin, and Compose baselines.

Wear OS applications should use the sibling
[`lumen-compose-wear`](https://github.com/santi020k/lumen/tree/main/packages/compose/wear) artifact (`com.santi020k:lumen-compose-wear:7.2.0`). It provides a
deliberately small round-screen tier without
forcing phone applications to acquire wearable contracts or requiring consumers to migrate their
selected Wear Material version.

`LumenWaterfallChart` draws signed changes with explicit total resets and connectors. Invalid
steps reject the complete plot so later balances cannot become misleading. `LumenHistogram`
preserves supplied bin widths and gaps; use density for unequal widths. Data disclosures retain
start, end, plotted value, and original density-bin counts. Empty and invalid inputs have separate
localized messages. Expanded data stays scrollable within the card.

```kotlin
LumenWaterfallChart(label = "Revenue movement", data = listOf(
    LumenWaterfallDatum("opening", "Opening", 100.0, LumenWaterfallKind.Total),
    LumenWaterfallDatum("growth", "Growth", 40.0),
    LumenWaterfallDatum("costs", "Costs", -25.0)
))
LumenHistogram(label = "Response time", frequency = LumenHistogramFrequency.Density, data = listOf(
    LumenHistogramBin(0.0, 10.0, 5.0), LumenHistogramBin(10.0, 30.0, 10.0)
))
```

### Phone presentation in v4

`LumenPhoneInput` uses flag artwork bundled in `lumen-compose-phone` and a continuous control frame, and accepts `readOnly`
in addition to `enabled`. Read-only fields also lock country selection. `LumenCountryFlag` and
`LumenPhoneNumberView` expose the same artwork and normalized read-only phone presentation.
Unsupported flag codes retain the same `contentDescription` semantics in their text fallback:
`null` is decorative, and a custom description replaces the visible region code for accessibility.
Country names and calling codes remain the accessible selector label. The flag source and license
are documented in [flags/README.md](https://github.com/santi020k/lumen/blob/main/flags/README.md); no external flag request is made.

## Advanced form and refresh examples

```kotlin
LumenTimeField(
    label = "Meeting time",
    value = meetingTime,
    onValueChange = { meetingTime = it },
    minTime = LumenTimeSelection(8, 30),
    maxTime = LumenTimeSelection(17, 0)
)

LumenAutocomplete(
    label = "Project",
    query = query,
    onQueryChange = { query = it; selectedProject = null },
    options = matchingProjects,
    value = selectedProject,
    onValueChange = { selectedProject = it },
    loading = searching,
    resultsErrorMessage = searchError,
    onRetry = ::retrySearch
)

LumenNumberField(
    label = "Quantity",
    value = quantityDraft,
    onValueChange = { quantityDraft = it },
    min = java.math.BigDecimal.ZERO,
    max = java.math.BigDecimal.TEN,
    step = java.math.BigDecimal("0.5")
)

LumenPullToRefresh(isRefreshing = refreshing, onRefresh = ::refreshProjects) {
    LazyColumn { /* application-owned rows */ }
}
```

Time values are local wall-clock values, and number drafts remain ungrouped localized text.
Applications own search results, selected values, refresh work, units, and submission rules.
Translate every visible label and validation message through the public string parameters.
See [advanced control contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md#shared-v4-advanced-controls).

### Passwords, codes, contextual help, and image comparison

```kotlin
LumenPasswordField("Password", password, onValueChange = { password = it })
LumenInputOTP("Verification code", code, onValueChange = { code = it }, length = 6)
LumenTooltip("Save this project") {
    LumenIconButton(LumenIcons.Bookmark, "Save", onClick = ::saveProject, size = LumenControlSize.Lg)
}
LumenImageComparison(
    "Compare edits", beforePainter, afterPainter, position,
    onValueChange = { position = it }
)
```

By default the framed preview is decorative and the slider carries the accessible description.
For direct manipulation, switch to the interactive handle. It replaces the separate slider.
Pass the same crop and aspect ratio to both images. The fraction measures the edited image from
the leading edge, including in right-to-left layouts.

```kotlin
LumenImageComparison(
    "Compare edits", beforePainter, afterPainter, position,
    onValueChange = { position = it },
    stage = LumenImageComparisonStage.FullBleed,
    aspectRatio = photoRatio,
    labelPlacement = LumenImageComparisonLabelPlacement.Overlay,
    handle = LumenImageComparisonHandle.Interactive
)
```

### Photo editing controls

Use `LumenMediaViewport` with `grid = LumenMediaViewportGrid.Thirds`, `Quarters` or `Golden`
to keep guides fixed while panning and pinching. Double-tap to zoom around a point or return to
fit. Set `doubleTapZoom` to override the default 2× zoom.

In a `LumenMediaFilmstrip`, pass a `LumenMediaThumbnailScore` with a short value and spoken label
to each scored `LumenMediaThumbnail`. Use `LumenMediaThumbnailState.Loading` and a localized
`stateLabel` during processing. Supply a list of `LumenMediaThumbnailAction` for the actions menu.

```kotlin
LumenToolPalette(
    label = "Adjustments",
    tools = listOf(
        LumenToolPaletteItem("light", "Exposure", LumenIcons.Sun, modified = exposure != 0f),
        LumenToolPaletteItem("crop", "Crop", LumenIcons.Crop)
    ),
    selectedId = tool,
    onSelectedChange = { tool = it }
)

LumenSlider(
    "Exposure", exposure, { exposure = it },
    precision = LumenSliderPrecision(
        neutralValue = 0f, resettable = true, hapticDetents = listOf(0f)
    ),
    valueRange = -2f..2f,
    onEditingCompleted = { initial, final -> recordExposureChange(initial, final) }
)
```

Apply preview updates in `onValueChange`. Record undo history in `onEditingCompleted` to group
a continuous adjustment into a single change. Double-tap a resettable slider to restore its
neutral value, or supply an explicit `resetValue`. TalkBack offers the same reset action.

Password visibility is temporary, resets on focus loss or disabled/read-only state, and is never
saved. `newPassword` selects the native new-password autofill hint. `onSubmit` handles the IME Done
action; the application owns authentication and credential lifecycle.

OTP uses one native input with the SMS code autofill hint, preserving paste, selection, and deletion.
The input is drawn transparent under decorative digit cells, and the field announces its label,
value, and maximum length.
`length` is 1–12, and the controlled value contains ASCII digits. Input converts localized digits
and removes spaces/hyphens; invalid or excess input is rejected without truncation. `onComplete`
reports a newly completed edit; it does not verify or submit. `masked` is optional. Supply translated
labels, descriptions, and errors. Autofill suggestions require a configured Android provider.

Tooltip wraps an independently labeled anchor. Material handles pointer and long-press interactions;
pass state from `rememberLumenTooltipState(isPersistent = true)` when the application needs explicit
show/dismiss controls. Its `show()` is a suspend function, `dismiss()` hides it, and `isVisible` reports
the native state. Consumers do not need a Material experimental API opt-in. Disabled
state dismisses the tooltip and leaves the anchor in place.

Image comparison accepts native `Painter` inputs, preserving application ownership of loading,
caching, image errors, and content rights. Its controlled value is the visible after fraction (0–1);
nonfinite values fall back to one half. Aspect ratios outside 0.1–10 fall back to 16:9. The native
slider exposes localized percentages and supports keyboard/accessibility adjustment. `enabled =
false` retains the images and blocks changes.

## V4 product controls

```kotlin
val appBarBehavior = rememberLumenTopAppBarScrollBehavior(LumenTopAppBarScrollMode.EnterAlways)
Scaffold(
    modifier = Modifier.nestedScroll(appBarBehavior.nestedScrollConnection),
    topBar = {
        LumenTopAppBar("Projects", scrollBehavior = appBarBehavior,
            navigationIcon = { LumenIconButton(LumenIcons.ArrowLeft, "Back", onClick = ::goBack) })
    }
) { padding ->
    LazyColumn(Modifier.padding(padding)) { /* application-owned rows */ }
}

LumenSwipeActions(
    startAction = LumenSwipeAction("Favorite", ::favorite),
    endAction = LumenSwipeAction("Delete", ::requestDeleteConfirmation, destructive = true),
    enabled = !saving
) { LumenText("Quarterly report") }

LumenMultiSelect(
    label = "Teams", options = matchingTeams, values = selectedTeams,
    onValuesChange = { selectedTeams = it }, query = query, onQueryChange = { query = it },
    loading = searching, resultsErrorMessage = searchError, onRetry = ::retrySearch
)

LumenRangeSlider(
    label = "Capacity", value = capacity, onValueChange = { capacity = it },
    valueRange = 0f..100f, steps = 9, startLabel = "Minimum", endLabel = "Maximum",
    formatValue = { "${it.toInt()}%" }
)

var selectedKey by rememberSaveable { mutableStateOf<String?>(null) }
LumenAdaptiveListDetailScaffold(
    selectedKey = selectedKey, onBack = { selectedKey = null },
    listLabel = "Projects", detailLabel = "Project details",
    listPane = { ProjectList(onSelect = { selectedKey = it }) },
    emptyDetail = { LumenEmptyState("Choose a project") }
) { key, detailOnly ->
    BackHandler(enabled = detailOnly) { selectedKey = null }
    ProjectDetails(key)
}
```

Import `Modifier.nestedScroll` from Compose UI, `Scaffold` from Material 3, and `BackHandler`
from the application's Activity Compose dependency. No Material experimental opt-in is required
by these Lumen APIs. App bar sizes are Small, Medium, and Large. Scroll modes are Pinned,
EnterAlways, and ExitUntilCollapsed; attach the connection above the screen's scrollable content.

Swipe gestures follow logical start/end in RTL. Visible buttons and named accessibility actions
provide alternatives. Gestures reset before callbacks and are not saved across recreation.
Applications own confirmation, undo and mutations. Use stable record keys in lazy lists.

The adaptive list/detail scaffold follows window size and separating hinges. At font scales of
2 or larger it shows one pane, preserving usable text width. Keep selection and drafts in
application-owned saved state, and use the detail slot’s `detailOnly` value for system Back handling.
A hidden detail pane isn't composed, so `emptyDetail` can hold an empty state on single-pane
phones. A hidden list pane stays composed, keeping its scroll position, and draws nothing.

Multi-select edits apply immediately, including when the dialog is dismissed. Search results,
selection, loading and retry are controlled by the host. Missing selected options use their raw
value as a chip label; retain selected options when friendly labels are required. Read-only and
disabled states close the dialog and block changes. Localize every string and both count/removal
formatters. Range sliders normalize invalid endpoints for display, require finite increasing bounds,
and allow 0–10,000 steps. Each thumb has its own localized label and formatted value.

Adaptive list/detail is a full-window layout using the stable Material Adaptive layout dependency
1.3.0 for window and hinge handling. It adds no routing or data owner. Preserve selection and pane
state in the host; wire system back through the supplied `detailOnly` flag. The full-window Android
List/detail example demonstrates the integration, while component gallery examples are bounded
previews. See [complete contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md#compose-v4-product-controls).

### Actual-versus-target charts

`LumenBulletChart` compares a nullable actual `value` with a finite `target` and optional
labeled `ranges`. A strong actual bar, target marker, readable value labels, and expandable exact
data work together. Domains include zero and all measurements; invalid inputs fail closed.
Null values stay distinct from zero. See the [chart guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#actual-values-and-targets)
for the input, localization, and domain contracts.

### Rankings and paired comparisons

Use `LollipopChart` for zero-based rankings and `DumbbellChart` for paired measurements (native
`LumenLollipopChart` and `LumenDumbbellChart`). Supply ordered comparison data with `id`, `label`,
nullable `value`, optional nullable `reference`, and optional `tone`. Both charts preserve missing
values and expose exact data. See the [shared visualization contract](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#rankings-and-paired-comparisons).

### Summary charts

Nine static dashboard summaries match the Astro `summary-charts` entry point. Each shows a visible
title, readable values and themed chart tones, and reports empty or invalid data instead of drawing.

```kotlin
val channels = listOf(
    LumenSummaryDatum("Search", 48.0),
    LumenSummaryDatum("Direct", 32.0),
    LumenSummaryDatum("Referral", 20.0)
)

LumenWaffleChart("Visits per 100", channels)
LumenTreemap("Traffic sources", channels)
LumenDataLegend("Visits", channels.map { LumenDataLegendItem(it.label, it.value) },
    orientation = LumenDataLegendOrientation.Horizontal)
LumenSlopeChart("Weekly visits", listOf(
    LumenSlopeDatum("Search", before = 38.0, after = 48.0),
    LumenSlopeDatum("Direct", before = 42.0, after = 32.0)
))
LumenRadarChart("Review scores", listOf(
    LumenSummaryDatum("Speed", 4.0), LumenSummaryDatum("Quality", 5.0), LumenSummaryDatum("Cost", 3.0)
), max = 5.0)
LumenColorScale("Load", listOf(
    LumenColorScaleStop("Low", LumenChartTone.Success),
    LumenColorScaleStop("High", LumenChartTone.Danger)
))
LumenGaugeChart("Storage used", value = 64.0)
LumenProgressRing("Completed", value = 18.0, max = 24.0)
LumenMetricComparisonCard("Reviews", value = 18.0, previous = 14.0, previousLabel = "Last week",
    improvement = LumenMetricImprovement.Higher)
```

- `LumenWaffleChart` assigns 100 cells by share. Set `total` above the sum for an unfilled
  remainder. `LumenTreemap` sizes tiles by positive value and numbers them to match its legend.
  Both reject negative, non-finite or unlabeled values.
- `LumenSlopeChart` uses one shared domain; a `domain` that would clip a value is invalid. Pass
  `null` for an unavailable endpoint. `LumenRadarChart` needs three or more spokes and clamps
  values to `0..max` (default 100).
- `LumenDataLegend` shows `text`, a formatted finite `value`, or `labels.notAvailable`.
  `LumenColorScale` spaces two or more stops evenly; a stop takes a theme tone or a `Color`.
- `LumenGaugeChart` and `LumenProgressRing` default to 0–100, clamp values, and show the
  percentage of the range. Pass `formatValue` for a short reading in the original units. TalkBack
  reads the label, the reading and the progress range.
- `LumenMetricComparisonCard` shows the signed difference from `previous` in a `LumenStat`.
  `improvement` colors it as success or danger; the default is neutral. Missing values read
  `labels.notAvailable`.
- Values use `labels.formatValue`; pass `LumenChartLabels` to localize the empty, invalid and
  unavailable messages.

`LumenRangeSlider` provides a controlled numeric interval with independently named endpoints,
localized value formatting, and disabled/read-only protection. See the
[native range-filter contract](https://github.com/santi020k/lumen/blob/main/docs/native-components.md#native-range-filters) for each
adapter's binding and step conventions.

## Rating

`LumenRating` renders controlled whole-star selection. Zero means unrated; the
maximum is clamped to 1 through 100. Out-of-range display values are clamped without
rewriting host state. Disabled and read-only controls cannot emit edits. Supply
`formatOption` to localize accessible option names (the neutral default is `3 / 5`).
The host owns persistence and may reset the controlled value to zero.

## Progress, history and location

Use `LumenProgress(value = 62.5f, segments = 8)` and `LumenAvatar(fallback = "LU", rounded = true)`
for a segmented task bar and a rounded-square identity. The track accepts 1 to 24 cells.
A fractional value fills part of a cell while assistive technology gets the exact target.
Existing calls keep the continuous bar and circular avatar. Both image and initials use the same crop.

`LumenStepper` presents controlled complete/current/upcoming steps, stable IDs,
descriptions and localized state labels. Markers show the state; the labels are
announced, not printed. Vertical is the native default; horizontal layout scrolls. `LumenTimeline` and `LumenTimelineItem` retain host content and
actions with optional decorative markers. `LumenBreadcrumb` reports ancestor IDs
through `onNavigate`; current and disabled locations cannot navigate. When space is short the
breadcrumb collapses middle crumbs into a "…" menu named by `overflowLabel`, so the current crumb is
never cut mid-word; it is ellipsized only as a last resort. The host
owns routing, event ordering and workflow updates. See the
[native component contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for platform parameters.

## Tables

`LumenTable` renders stable, labelled records using host-formatted cells, with a
horizontal table layout available. `LumenDataTable` adds controlled sorting and
row selection. Manual sorting preserves server order by default; explicit client
sorting is stable and keeps missing values last. Set
`LumenTableColumn(align = LumenTableColumnAlign.End)` on numeric columns to end-align them
with tabular figures in the scroll layout; sort state is announced with each header. Selections retain filtered IDs;
visible bulk actions skip disabled rows. Loading/error states hide stale controls.
Supply localized labels and `formatSort`; the host owns requests and persistence.
See the [native contracts](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) for parameter names
and typed cell/column/row examples.

## Tree

`LumenTree` supports controlled expansion and selection with stable IDs,
inherited disabled branches and localized status/disclosure labels. Branch rows toggle
from the whole row (or their chevron when selection checkboxes are on); levels are announced,
not printed. Its iterative
`LumenTreeModel` rejects invalid graphs without changing application state.
`LumenTreeGrid` renders as a framed table with a header row (`nameColumnLabel` names the first
column), a chevron expander with per-level indent, hairline row dividers and badge status cells.
See the [native Tree contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/tree.md).

## QRCode and Cascader

`LumenQRCode`, in `lumen-compose-qr`, generates accessible offline QR values with explicit capacity errors,
quiet zones and scanner-safe contrast. Pass a `LumenQRCodeStyle` as `style` for module shapes,
marker corners, opaque hex colors, gradients and an optional local logo. See the [QRCode contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/qrcode.md).
The Android adapter uses the Apache-2.0 ZXing core encoder; SwiftUI uses Core Image
and React Native reuses the web catalog's uqr engine. No runtime request is needed.

`LumenCascader` browses validated tree branches and emits controlled leaf paths,
with localized navigation and safe loading/error states. A field-styled trigger shows the
selected path and opens the inline option panel; choosing a leaf closes it. Disabled cascaders
cannot open, read-only ones browse without choosing, and `expandedLabel`/`collapsedLabel`
localize the trigger state. See the
[Cascader contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/cascader.md).

### Calendar, Agenda and Kanban

The public `LumenCalendar` and `LumenAgenda` provide controlled civil-date selection
and chronological event presentation. `LumenKanbanBoard` and `LumenKanbanColumn`
provide stable card identities, native dragging and localized accessible moves.
Hosts retain dataset and persistence ownership. The calendar heading is localized ("July 2026"),
agenda and schedule page with chevron icon buttons, and the board header shows each column's count
(`formatCount`). `LumenKanbanCard` takes an optional `tag`, a short category the default card shows
as a soft badge under its title. Transfer panels show the title and count in one row with outline move buttons.
See the native contracts for
[Calendar](https://github.com/santi020k/lumen/blob/main/docs/native-parity/calendar.md), [Agenda](https://github.com/santi020k/lumen/blob/main/docs/native-parity/agenda.md),
[KanbanBoard](https://github.com/santi020k/lumen/blob/main/docs/native-parity/kanban-board.md), and
[KanbanColumn](https://github.com/santi020k/lumen/blob/main/docs/native-parity/kanban-column.md).

`LumenSchedule` adds a controlled day/week time grid using Agenda events, overlap
lanes and accessible host move requests. See the [Schedule contract](https://github.com/santi020k/lumen/blob/main/docs/native-parity/schedule.md)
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

`LumenCarousel` provides controlled native slide paging and localized navigation. Omit `labels` to use English or Spanish Android resources.
`LumenTooltip` provides contextual help with native dismissal and named anchors.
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

## AI components

Nine composables cover a chat surface. They share the web catalog's behavior rules, and the host
owns every message, request, rating, and network call.

- `LumenMessage` is one chat bubble: a muted fill for the assistant on the leading edge, a brand
  tint for the person on the trailing edge (`from = LumenMessageSender.User`), and an optional
  `avatar` slot on the outer side. Use Material `Text` inside it to inherit the message type.
- `LumenStreamMessage` is an assistant reply without a bubble: prose content, a status line with
  an optional `actions` slot, then optional `sources`. The `LumenStreamStatus` dot pulses while
  streaming, and `statusLabel` is announced politely when it changes, never on first render; the
  content is never a live region.
- `LumenPromptComposer` is a controlled multiline field with send, then stop, inside its frame.
  `onSubmit` receives the trimmed text, and the host clears `value`. Send stays off while
  `disabled` or `pending`, or when the trimmed text is empty or over `maxLength` (default 4,000).
  The field never grows past `maxLength`: typing or a paste keeps only what fits at the caret and
  leaves the rest of the text as it was. Stop appears only while `pending`. With
  `submitOnEnter`, a hardware Enter without modifiers sends and Shift+Enter adds a line; the
  on-screen keyboard's Enter always adds a line.
- `LumenReasoning` opens while `status` is streaming and closes once when streaming ends
  (`collapseOnComplete`). After the person opens or closes it, it never changes on its own again.
  Pass `expanded` and `onExpandedChange` to control it, or omit `expanded` to let it keep its own
  state. Its label shimmers while streaming.
- `LumenMessageActions` shows copy (when `copyValue` is set), retry (`retry = true`), and a rating
  pair. Copy writes to the system clipboard through `LocalClipboard` and shows and announces
  `copiedLabel` or `copyErrorLabel` for two seconds. `disabled` or an empty `messageId` turns off
  retry and rating. The rating is controlled: pass `feedback` and store what `onFeedback` reports.
  Pressing the current rating reports `null`.
- `LumenPromptSuggestions` renders starter prompts as wrapping pills. Labels are trimmed, empty ones
  are dropped, and each value falls back to its label; `onSuggestionSelect` receives the value so
  the host can fill or send its composer.
- `LumenToolActivity` records one tool call in a framed disclosure with its `statusLabel` and
  details. It starts collapsed and takes the same `expanded` and `onExpandedChange` pair. Collapsed,
  its summary also speaks the status, and a changed status is announced politely either way.
- `LumenApprovalCard` asks for a decision. Approve and reject are off while `disabled`, once
  `status` is no longer `Pending`, or when `requestId` is empty. The card never changes `status`
  itself: authorize the operation in the host, then update `status` and `statusLabel`.
- `LumenSourceCitation` is a compact source chip. Only an absolute `http` or `https` `href` with a
  host and without credentials, spaces, control characters, or backslashes opens, through
  `LocalUriHandler`; anything else renders the same chip as inert text.

Every action keeps a 48 dp touch target. The stream dot, reasoning shimmer, and chevron turns stop
when Android's Remove animations setting is on, and disclosures take localized `expandedLabel` and
`collapsedLabel` state names.

```kotlin
var prompt by remember { mutableStateOf("") }
var pending by remember { mutableStateOf(false) }
var feedback by remember { mutableStateOf<LumenMessageFeedback?>(null) }

LumenStreamMessage(
    statusLabel = if (pending) "Writing…" else "Answered in 4 seconds",
    status = if (pending) LumenStreamStatus.Streaming else LumenStreamStatus.Complete,
    actions = {
        LumenMessageActions(
            messageId = answer.id,
            copyValue = answer.text,
            feedback = feedback,
            onFeedback = { _, next -> feedback = next },
            enabled = !pending
        )
    },
    sources = { LumenSourceCitation("Lumen docs", "https://lumen.santi020k.com/docs") }
) {
    Text(answer.text)
}

LumenPromptComposer(
    value = prompt,
    onValueChange = { prompt = it },
    onSubmit = { text -> send(text); prompt = ""; pending = true },
    pending = pending,
    onStop = { cancelReply(); pending = false }
)
```

## Everyday controls and content

`LumenAccordion` accepts keyed `LumenAccordionItem` values and a controlled expanded set. Choose
`Single` or `Multiple` expansion, `Default`, `Flush`, or `Hairline` framing, and chevron, plus, or no
indicator. Disabled headers cannot expand, and collapsed content leaves the accessibility tree.

```kotlin
var expanded by remember { mutableStateOf(setOf("details")) }
LumenAccordion(
    items = listOf(LumenAccordionItem("details", "Workspace details")),
    expanded = expanded,
    onExpandedChange = { expanded = it }
) { LumenText("Your workspace settings stay on this device.") }

var formatting by remember { mutableStateOf(setOf("bold")) }
LumenToggleGroup(
    "Formatting", listOf(LumenToggleOption("bold", "Bold"), LumenToggleOption("italic", "Italic")),
    pressed = formatting, onPressedChange = { formatting = it }
)
```

`LumenToggleButton` and `LumenToggleGroup` expose independent pressed buttons, rather than switches
or exclusive segmented choices. Native keyboard traversal skips disabled items; the group does not
add web-style arrow-key roving. Every interactive option has at least a 48 dp target.

`LumenCheckboxGroup` reuses checkbox rows with a visible legend, descriptions, required text,
horizontal wrapping, and an optional error. `LumenCheckboxCard` is one checkbox over an entire card;
`LumenRadioCardGroup` is one controlled selection from `LumenSelectionCardOption` values. Both card
controls offer `Outline`, `Soft`, `Tile` and `Chip` variants, disabled states, and descriptions.
`Tile` stacks a large icon over the text, and a horizontal group gives its tiles equal columns.
`Chip` is a pill that shows only the icon and label, without the description. Groups require
unique values. Supply localized labels, descriptions, errors, and required text.

`LumenPopover` wraps an interactive, focusable `anchor` and arbitrary panel content. Apply the supplied
anchor modifier to its button so positioning, expanded semantics, and focus return use the actual control,
including inside a padded or full-width outer container. Its controlled
`expanded` state and `onDismissRequest` handle outside presses, Back, and Escape. The four logical
placements resolve start/end in RTL, flip vertically, clamp to the window, and scroll tall content.
Keyboard focus enters the panel and returns to the anchor's first focusable control; Android owns
TalkBack focus announcements, which need a device observation. The panel stays anchored without a
modal scrim. Native popup windows handle outside interaction; the first outside press dismisses.

```kotlin
LumenPopover(expanded = open, onDismissRequest = { open = false },
    anchor = { anchorModifier -> LumenButton(onClick = { open = true }, modifier = anchorModifier) { LumenText("Details") } },
    label = "Workspace details"
) { LumenText("Three members can view this workspace.") }

LumenDescriptions(listOf(LumenDescriptionItem("Plan", "Team")), label = "Account")
LumenStatusDot(tone = LumenStatusDotTone.Success, label = "Available", pulse = true)
```

`LumenTagGroup` renders controlled `LumenTag` values. With `onRemove`, the host removes a value;
keyboard focus then moves to the next surviving enabled removal control in the previous tag order,
the previous surviving control, or the group when no previous control survives. Focus waits for the
host to remove the tag, including when it first disables the tag during an asynchronous request.
This also handles batched removals and complete replacement with new values; the group keeps fallback
focus until focus moves to another control. Customize `removeLabel` for localization.
Without `onRemove`, tags are static content.
`LumenDescriptions` pairs each term with its value in a framed grid and clamps columns to at least
one. `LumenStatusDot` inherits `LocalContentColor` with `Current`, accepts semantic tones, and is
decorative unless its trimmed label is nonempty. Its optional pulse stops under reduced motion.

## Forms, files and bulk actions

Eleven composables cover form feedback, files, grouped metrics, and quick actions. The host owns
values, validation, files, the selection, and every action.

- `LumenInputGroup` joins a single-line field with addons in one frame: `leadingText` and
  `trailingText` draw muted segments such as `https://` or `.com`, a `leading` slot sits 12 dp from
  the edge for an icon, and a `trailing` slot sits 4 dp from the edge for a button. `label` names
  the field without drawing it, so pair the group with `LumenFieldGroup`. Addon text joins the
  field's spoken hint and addon buttons keep their own names. `invalid` takes `invalidLabel` as the
  spoken error. The frame is 48 dp tall, like the other Compose fields.
- `LumenCharacterCount` sits under a field and takes the same `text`. It counts grapheme clusters
  with `BreakIterator`, so an emoji sequence counts once, and never truncates. It turns warning at the
  highest `announceAt` threshold below `max` and danger once over. It speaks politely only when
  typing crosses a threshold or the limit, never on first render, deletions, or a changed `max`.
  Localize `remainingLabel` and `overLabel`, which receive the count. Compose text fields expose no
  IME composition through a `String`, so a composing keystroke can be announced.
- `LumenErrorSummary` lists `formErrors` first, then `LumenFieldError` values, trimmed and without
  blank entries, and renders nothing when none remain. A `focusable` error is a link that calls
  `onSelectError`; move focus to the field there, for example with a `FocusRequester`. With
  `focusOnAppear`, focus moves to the heading when errors go from none to some.
- `LumenFilterBar` puts a disclosure summary, an optional `resultLabel` (announced politely when it
  changes), the host's filter controls, and removable `LumenActiveFilter` pills with an optional
  reset in one region named by `label`. Sections sit 8 dp apart. Controls wrap at a 192 dp basis
  and the first grows twice as much. `pending` turns removal and reset off and reports
  `pendingLabel` as the region's state. A repeated filter `id` keeps its first filter. Pass
  `expanded` with `onExpandedChange`, or leave `expanded` null to let the bar keep its own state,
  open at first.
- `LumenSelectionBar` shows the formatted `count`, the host's `actions`, and a clear button, and
  hides at zero. Count changes are announced at most every `announceDelayMillis` (750 ms), always
  ending on the latest count, and dropping to zero announces `clearedLabel`. The host places it,
  for example at the bottom of the screen with `Modifier.windowInsetsPadding(WindowInsets.navigationBars)`.
- `LumenAttachment` is one file row: a 40 dp tile with `icon` or a custom `leading` slot, the name on
  one line, optional `meta`, and `trailing` actions. Name and meta read as one element; with
  `onClick` the row is a button. `busy` runs a brand sweep along the bottom edge, a static bar under
  reduced motion, and reports `busyLabel` as the row's state. `LumenAttachmentList` frames rows with
  hairlines between them, and rows inside drop their own frame.
- `LumenFloatingBadge` overlays a danger count on its content's top-trailing corner, `max+` above
  `max` (a `max` below 1 falls back to 99), hidden at zero unless `showZero`. It never changes the
  anchor's size. It is decorative, so put the count in the anchor's name, unless you pass `label`.
- `LumenStatGroup` lays `LumenStat` items in as many columns of at least `minimumWidth` (160 dp) as
  fit, stretched to fill each row. With `dividers`, the stats share one frame split by hairlines.
  Larger text increases the minimum column width. Banner actions stack at accessibility sizes.
  See the [adaptive settings recipe](../../docs/native-patterns.md#adaptive-settings-with-a-persistent-notice).
- `LumenSteps` numbers `LumenStepsItem` values from `start` (values beyond one million in either
  direction fall back to 1) with title headings, body text, and an optional per-step `content`
  slot. `LumenStepsLayout.Rail` joins the markers with a line. Markers are hidden from assistive
  technology; each title heading announces its number instead, such as "3. Install".
- `LumenSpeedDial` expands a 56 dp trigger into labeled `LumenSpeedDialAction` pills toward
  `direction`, nearest first. `Left` and `Right` mirror in right-to-left layouts. The actions center
  on the trigger, or line up with its edge when centering would leave the window, and stay 8 dp
  inside it. A repeated action `value` keeps its first action. Choosing an action calls `onAction`
  with its value and closes the dial; an outside press, Back, and Escape also close it. Keyboard
  focus moves to the first action on open and back to the trigger on close.

Every action keeps a 48 dp touch target, letting Compose extend smaller visuals such as the 28 dp
filter pills. The busy sweep, speed dial stagger, and chevron and plus turns stop when Android's
Remove animations setting is on.

```kotlin
var bio by remember { mutableStateOf("") }
var selected by remember { mutableStateOf(setOf("report")) }

LumenTextarea(bio, { bio = it }, label = "Bio")
LumenCharacterCount(text = bio, max = 160)

LumenErrorSummary(
    errors = listOf(LumenFieldError("email", "Enter an email address")),
    onSelectError = { emailFocus.requestFocus() }
)

LumenSelectionBar(count = selected.size, onClear = { selected = emptySet() }) {
    LumenButton(onClick = { archive(selected) }, size = LumenControlSize.Sm) { LumenText("Archive") }
}

LumenSpeedDial(
    actions = listOf(LumenSpeedDialAction("New note", LumenIcons.Pencil, "note")),
    onAction = { value -> create(value) },
    label = "Create"
)
```

## Utility controls and feedback

Eight composables port Lumen's utility compositions. The host owns values, the theme, the locale,
secrets, and every action.

- `LumenAnimatedNumber` eases from `from` to `value` with `decimals` (0 to 20), half-up rounding,
  locale `grouping`, a `prefix`, and a `suffix`. `Count` counts up over 300 ms; `Odometer` rolls each
  ASCII digit on a reel over 1,000 ms, staggered 70 ms, and leaves digits past 24 as text. A later
  value moves from the shown one. Figures are tabular and left to right, and assistive technology
  reads only the final text. Under Remove animations it shows the final value at once.
- `LumenThemeToggle` is a 44 dp round button that swaps a sun and a moon. It reports the next
  `darkTheme` through `onDarkThemeChange` and exposes its on state; apply the theme in the host.
- `LumenLanguageToggle` shows the next locale in `locales` (English and Español by default) and
  selects it when pressed, wrapping. Blank and repeated locales are dropped, and an unknown `value`
  reads as the first. `labelTemplate` fills `{current}` and `{next}` once as the spoken name. Each
  filled-in label, and the visible one, is tagged with its locale, so TalkBack can read it in that
  language.
- `LumenToolbar` frames related controls in one group named by `label`. `LumenButton`,
  `LumenIconButton`, and `LumenToggleButton` inside it take the compact 32 dp toolbar size and keep a
  48 dp touch target; `LumenToggleGroup` and `LumenButtonGroup` drop their own frames, and
  `LumenDivider` becomes a separator across the toolbar's axis. Horizontal toolbars wrap. Menus,
  popovers, sheets, dialogs, and tooltips opened from a toolbar control keep their own look. A
  vertical toolbar sizes itself from its children's intrinsic widths, so don't put lazy lists or
  other `SubcomposeLayout`-based layouts directly in one.
- `LumenSecretValue` masks a `value` named `label` with "•" × `maskLength` (at most 64) or a
  non-blank `mask`, so the mask never reflects the secret's length. Show and Hide toggle the value;
  with `copy`, a Copy button writes it to the clipboard marked sensitive. The revealed text isn't
  selectable, so the Copy button is the only way to copy it. `autoHideAfterMillis` hides it again
  after each reveal, and `hidesWhenInactive` hides it when the activity pauses. The `loadValue`
  overload fetches the secret on reveal, shows a spinner and a Try again row when it throws
  (including a host `withTimeout`), drops late results, and forgets the value on hide unless
  `cacheOnHide`. A load keeps running while the activity is paused, since it may be a credential
  prompt, and reveals only on resume. A new `label` resets everything; wrap the call in
  `key(sourceId)` when a different secret keeps the same label. Lumen never logs the value or the
  error, and the value is never saved to instance state.
- `LumenChangeSummary` lists `LumenChangeSummaryItem` rows as a review before saving: a Changed or
  Unchanged pill, then the before and after values, with the changed before value struck through.
  Rows stack on phones and in unbounded width, such as a horizontal scroller, and use three columns
  from 768 dp. Each row reads as one sentence, and repeated rows are kept.
- `LumenToastViewport` renders a `LumenToastViewportState` queue. Call `show`, `update`, `dismiss`,
  and `dismissAll` on the state from `rememberLumenToastViewportState()`, and place the viewport last
  in a `Box` over the screen, like a snackbar host. Toasts close after `durationMillis` (5,000 ms, or
  never when it's zero or less), stretched by Android's accessibility timeout preference. They pause
  while touched, hovered, or focused, and resume with the time left. At most `maxCount` stay open,
  newest nearest the edge. Showing an existing `id` again moves that toast to the newest place, while
  `update` keeps an open toast where it is. Every show and update announces the title and description
  again, even with the same text: destructive toasts assertively and others politely, unless
  `announce` says otherwise. An update that turns a toast destructive turns its announcement
  assertive too.
- `LumenListBox` is an always-visible option list with single or `multiple` selection reported as a
  `List<String>`. Single selection can't be cleared. Repeated values keep the first option,
  consecutive `section`s share a header, and the list scrolls inside `maxHeight` (288 dp). TalkBack
  reads each option's position within its section. With a hardware keyboard the list is one focus stop with arrow, Home, End, Space, Enter, and type-ahead
  keys.

```kotlin
val toasts = rememberLumenToastViewportState()
var plan by remember { mutableStateOf(listOf("team")) }
var italic by remember { mutableStateOf(false) }

LumenAnimatedNumber(value = 12840.0, prefix = "$", variant = LumenAnimatedNumberVariant.Odometer)

LumenToolbar(label = "Formatting") {
    LumenToggleButton("Italic", italic, { italic = it }, icon = LumenIcons.Italic, iconOnly = true)
    LumenDivider()
    LumenIconButton(LumenIcons.Undo2, "Undo", onClick = { undo() })
}

LumenSecretValue(label = "API key", loadValue = { repository.revealApiKey() }, autoHideAfterMillis = 30_000)

LumenListBox(
    label = "Plan",
    options = listOf(LumenListBoxOption("Starter", "starter"), LumenListBoxOption("Team", "team")),
    value = plan,
    onValueChange = { plan = it }
)

Box(Modifier.fillMaxSize()) {
    Screen(onSaved = { toasts.show("Changes saved", variant = LumenBannerVariant.Success) })
    LumenToastViewport(toasts)
}
```

## Dots

Four composables share one visual line: loose dots mean work is pending, settled dots mean it's
done. Their colors come from the theme. They draw without recomposing, stop when they are off screen
or the app is in the background, and show one still frame while Android's Remove animations setting
is on. Use one large field or surface per screen.

- `LumenDotField` is a lattice behind content. `density` sets the space between dots, `calm` thins
  them out around the content, and `interactive` sends a ripple from each tap and moves dots away
  from a mouse or stylus. It never takes a tap or a scroll from the content or its parents. Without
  content it is a background for a `Box`.
- `LumenDotSurface` wraps content that arrives after a wait. Until `status` is `Ready` the content
  keeps its space but can't be seen, touched, focused or read. From Android 9 the dots settle in the
  colors of the content; earlier releases settle in the `tone`. Set `cornerRadius` when the content
  doesn't use the large radius of the theme. On `Error` the dots hold their shape in the danger
  color, so put the reason and a retry button beside the surface.
- `LumenDotStatus` is a loader that settles into a check or a cross. Without a `label` it is
  decoration. Use `LumenDotStatusTone.Inherit` inside a button.
- `LumenDotShape` draws a short text or one `Painter`, such as a vector drawable, and sends the same
  dots to the next one. `count` fixes the number of dots, from 40 to 5,000. The text follows the font
  size setting. A painter needs a `label` unless it is decoration.

```kotlin
LumenDotField(Modifier.fillMaxWidth(), density = LumenDotDensity.Low, tone = LumenDotTone.Accent) {
    LumenText("Where I have been", variant = LumenTextVariant.Title)
}

LumenDotSurface(
    status = if (added) LumenDotSurfaceStatus.Ready else LumenDotSurfaceStatus.Pending,
    label = if (added) "Card added" else "Adding your card"
) {
    PaymentCard(card)
}

LumenButton(onClick = { save() }) {
    LumenDotStatus(status = saveStatus, size = LumenDotStatusSize.Sm, tone = LumenDotStatusTone.Inherit)
    LumenText("Save")
}

LumenDotShape("320")
LumenDotShape(painterResource(LumenIcons.Star.id), label = "Star", height = 120.dp)
```

`LumenDotSurface` announces its `label` politely when it changes; update it together with `status`,
and set both from the real request instead of a timer.

## Maintainer checks

The version in `packages/compose/gradle.properties` is canonical. `pnpm sync:compose-version`
updates every public installation example, and `pnpm check:compose-version` prevents release or
documentation checks from passing with stale coordinates.

The reviewed binary API baselines live in `api/lumen-compose.api` and `wear/api/wear.api`. Run the
local release gate for both artifacts before opening a change:

```bash
./gradlew test lint apiCheck assembleDebugAndroidTest verifyMavenPublication
```

`assembleDebugAndroidTest` compiles the phone and Wear accessibility suites without claiming device
evidence. Run `./gradlew connectedDebugAndroidTest` only with suitable Android and Wear OS targets
connected; record physical-device results through the repository's native validation process.

Run `./gradlew apiDump` only after reviewing an intentional public API change and updating its
documentation, tests, classification, and migration notes. The root tasks include the separate Wear
artifact automatically.

CI also publishes both candidate artifacts to the build-local Maven staging repository and builds
the phone and Wear playground APKs from those coordinates. The phone consumer verifies that its
runtime graph does not include `lumen-compose-wear`.

Publication follows the [reviewed release workflow](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md#publishing) and
[native release runbook](https://github.com/santi020k/lumen/blob/main/docs/native-release-runbook.md). The
[Compose publication workflow](https://github.com/santi020k/lumen/blob/main/.github/workflows/publish-compose.yml) validates the declared
Maven version and artifact metadata before distribution. Signing and publication belong to the
approved GitHub workflow; local verification does not publish an artifact.

## Resources

| Guide                                                                                                | What you will find                                  |
| ---------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| [Native component reference](https://github.com/santi020k/lumen/blob/main/docs/native-components.md) | Component coverage and native API responsibilities. |
| [Native compatibility](https://github.com/santi020k/lumen/blob/main/docs/native-compatibility.md)    | Supported operating systems, peers, and toolchains. |
| [Wear OS package](https://github.com/santi020k/lumen/blob/main/packages/compose/wear/README.md)      | Wear OS package guidance and examples.              |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)                         | Setup, checks, and contribution workflow.           |
| [Release history](https://github.com/santi020k/lumen/releases)                                       | Published releases and version notes.               |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.

### Default v6 typography

The default scope names Inter with the default heading style, as do the Glass preset and the santi020k theme. Since Lumen 7 it draws the system font unless the app passes `typography = lumenBundledTypography()` from `lumen-compose-fonts`. Explicitly supplied typography keeps its font families. Other named themes keep their own typography, and Paper keeps the system body font with serif titles.

## Lumen Classic

Use `LumenThemeScope(LumenNamedThemes.Classic) { ... }` for the previous warm neutrals, teal actions, Montserrat,
and 6/10/12px radii. Call `withBundledFont()` with `lumen-compose-fonts` to draw Montserrat.
The redesigned default remains unchanged. Native charts use the existing named-theme teal
scale mapping; sequential middle/high values do not exactly reproduce historical web gradients.
Status colors use the v6 accessible values, so status text meets AA
contrast. Classic preserves appearance, not old runtime behavior.

## Optional native details

`LumenStat` accepts a localized `LumenStatTrend`; direction and tone are independent so a
reduction can be a success. The label includes the direction for assistive technology.

```kotlin
LumenStat("Revenue", "$12,400", trend = LumenStatTrend(
    "Increased 12%", LumenStatTrendDirection.Up, LumenMetricTone.Success
))
LumenSettingsGroup(rows = listOf(
    { LumenSettingsRow("Notifications") { LumenText("Enabled") } },
    { LumenSettingsRow("Language", onClick = ::openLanguage) { LumenText("English") } },
    { LumenSettingsRow("Storage", description = "Local data", onClick = ::openStorage) }
))
```

Pass `onClick` to make a `LumenSettingsRow` one navigation button, as the React Native `onPress`
and SwiftUI `action` rows do. It adds a trailing chevron that mirrors in right-to-left layouts, a
muted pressed fill and a brand focus ring; the fill reaches 12 dp past the content on each side
without moving it. The `control` slot is optional: leave it out for a navigation-only row, or show
the current value rather than another control.

`LumenAlertDialog` and `LumenSheet` show an optional x button when `closeLabel` is supplied;
provide the localized accessible name. Non-dismissible sheets omit the button. Existing dismissal
callbacks and controlled visibility still own closure.

`LumenSchedule(now = LumenScheduleNow(day, 615, "Now, 10:15"), …)` draws a current-time line
only on that day and within the visible hours. The caller supplies and updates civil time and its
localized label; the component never assumes a timezone or runs its own clock. `LumenKanbanCard`
accepts optional `meta` text below its label, while existing visible move controls remain available.

The generated `flatCards` treatment of Classic and Studio preserves full-strength surface borders and
removes card shadows. Other themes retain their current depth, and overlay depth remains
independent, so Studio's menus and lists keep their ring outline.

### Countdown and elapsed time

`LumenTimer(label = "Time remaining", to = deadlineMillis, announce = LumenTimerAnnounce.Minute)`
counts toward a stable epoch-millisecond `Long`. Use `mode = LumenTimerMode.Elapsed` and `from`
for elapsed time. Countdown seconds round up and elapsed seconds round down; missing/out-of-range
instants show `--:--`, and future elapsed starts display zero. `format = LumenTimerFormat.Units`
and the `units` list customize duration display. `locale` formats digits and, on Android API 24+, short and spoken units through platform ICU.
Localize `completeLabel`; override `formatUnit(value, unit, spoken)` when needed. Android API 23
uses English unit labels unless the host supplies that formatter.

Ticks pause below the host lifecycle's started state and refresh immediately on return. `onComplete`
fires once for a running countdown, including background expiry; initially expired timers stay
silent, and changing the target starts a new timer. `announce` defaults to `Off`; `Complete` speaks
completion only and `Minute` adds minute changes. Ticking digits are never a live region and use
no animation. This is UI feedback, not a guaranteed background alarm or task scheduler.

### Segmented gauges and detailed board moves

`LumenGauge(label = "Seats", value = 3f, max = 5f, valueLabel = "3 of 5 seats", segments = 5)`
draws a quota ring. Counts from 2 through 24 match web Meter; other counts preserve the continuous
ring. Partial values remain proportional. Keep the host-localized `valueLabel` meaningful for the
single accessible measurement.

For a decimal score, pass the numeric value for the ring and a localized string for the center.
A non-null loading label replaces the score with a spinner and gives screen readers the current
status. Compact, standard and large rings measure 72, 108 and 144 dp respectively. Existing calls
keep the standard size. Value animation is opt-in and respects reduced motion.

```kotlin
LumenGauge(
    label = "Score", value = 8.5f, max = 10f, valueLabel = "8.5",
    size = LumenGaugeSize.Compact, loadingLabel = if (pending) "Analyzing" else null,
    animated = true
)
```

Both Kanban board and column accept `onMove`, called after the controlled-state callback for valid
drag and accessible-control requests. `LumenKanbanMoveDetail` has the shape every Lumen platform
reports: `itemId`, `fromColumn`, `toColumn`, `beforeId`, the card the moved card now precedes or
`null` at the end of the column, and `input`, `Keyboard` for move buttons or `Pointer` for drags. No-op, disabled, read-only or capacity-blocked moves emit nothing. Hosts still own saving
and confirmation: a request does not prove persistence succeeded.
