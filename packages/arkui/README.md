<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · ArkUI</h1>

<p align="center">HarmonyOS-native components · Semantic themes · Shared foundations</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/tree/main/packages/arkui"><img src="https://img.shields.io/badge/platform-ArkUI-0369a0?style=flat-square" alt="ArkUI package"></a>
  <a href="https://ohpm.openharmony.cn/ohpm/@santi020k/lumen-arkui"><img src="https://img.shields.io/badge/ohpm-pilot-0369a0?style=flat-square" alt="ArkUI pilot on ohpm"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://github.com/santi020k/lumen/blob/main/docs/harmonyos.md">Documentation</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/arkui">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `@santi020k/lumen-arkui`

**On this page:** [Status](#status) · [Install](#install) · [Usage](#usage) ·
[Components](#components) · [Maintainer checks](#maintainer-checks)

**Experimental · development paused.** The existing pilot remains available. New Lumen
features may omit ArkUI. See the [resumption criteria](../../docs/harmonyos.md).

This HarmonyOS library is the pilot of Lumen's native ArkTS and ArkUI adapter. It carries the
foundations generated from Lumen's canonical design tokens and 132 phone and tablet components with the same
semantic roles as the React Native, SwiftUI, and Jetpack Compose adapters.

## Validate and submit a form

Keep `@State form: LumenFormState = new LumenFormState()` beside the draft. Call
`form.submit({ validate, submit, failureMessage })` with a synchronous check, an async save and a
localized failure message. Both functions return `LumenFormErrors`. Empty `fields` and `form`
arrays mean success. A failed check skips the save. While `form.pending` is true, another tap
does nothing. Pass that flag to `LumenButton.loading`.

Bind `form.errors` to `LumenErrorSummary` and `form.message('email')` to the field's
`errorMessage`. Set `controlId` on `LumenTextField` and use `onSelectError` to request focus for the
matching input. Call `form.edit('email')` when the value changes. Other fields keep their errors.
Call `form.reset()` when discarding a draft or leaving the page. Either action discards a late
result. The host still owns the request and the values.

The [playground example](../../apps/playground-arkui/harmony/entry/src/main/ets/examples/ArkUIErrorSummaryExample.ets)
shows a required field and a returned error for `taken@example.com`.

## Action hierarchy and semantic tone

`LumenButton` accepts optional `tone: LumenButtonTone.Danger` or `LumenButtonTone.Success` alongside
its existing intent. Use `Primary` for a confirmed page-level destructive action or a positive
Connect action; use `Quiet` with danger tone for a row-level Remove action. `Secondary` retains its
muted surface and adds a semantic border and label. Quiet keeps a transparent container.

```typescript
LumenButton({
  label: 'Remove device',
  intent: LumenButtonIntent.Quiet,
  tone: LumenButtonTone.Danger,
  onPress: () => this.removeDevice()
})
```

Omitted tone preserves existing rendering. Explicit tone overrides the color of legacy Danger and
Success intents, which retain primary prominence. Loading, disabled state, and accessible labels
continue through the existing native Button. Tone does not implement confirmation behavior.
The TypeScript palette resolver covers this contract; `.ets` rendering still requires DevEco Studio.

## Status

**Pilot.** Install the published 6.0.0 package with ohpm or use a pinned checkout for Lumen 7.
The API can change in any release.

The full non-wearable native registry now has source implementations, including Tour, Mentions,
complex forms, charts, data views, media, and AI surfaces. Inter, Manrope, Bricolage Grotesque,
Montserrat, and Geist are bundled and registered by `LumenTheme`. Source coverage does not establish
stable support: native compilation and phone rendering/accessibility are separate gates.

The [native ArkUI playground](../../apps/playground-arkui/README.md) builds the HAR and a consuming
application with SDK 24 and API 12 compatibility. Its 132 canonical examples also supply the
HarmonyOS documentation and MCP snippets. Every build records the exact source snapshot and
artifact hashes. Phone emulator installation was attempted on December 3, 2026; Huawei's installer
refused it because that capability is available only in the Chinese mainland. No phone runtime
or accessibility pass is claimed. On December 20, 2026, the
[public ohpm registry](https://ohpm.openharmony.cn/ohpm/@santi020k/lumen-arkui) listed 6.0.0 as
its only release. The downloaded HAR matched its published SHA-512 digest. Use a pinned source
checkout for Lumen 7. The [release workflow](../../apps/playground-arkui/README.md#release-a-pilot-har)
requires a licensed runner, an approved revision and physical phone evidence before publication.

See [component contracts](docs/contracts.md) and the
[graduation requirements](../../docs/harmonyos.md#native-arkui-adapter-pilot).

## Install

The minimum is HarmonyOS NEXT 5.0 (API 12). In DevEco Studio, open a terminal in the consuming
module (usually `entry/`) and install the published pilot with ohpm.

```bash
ohpm install @santi020k/lumen-arkui@6.0.0
```

Use the [6.0.0 examples](https://github.com/santi020k/lumen/tree/v6.0.0/packages/arkui#usage)
with that release. Check the [registry](https://ohpm.openharmony.cn/ohpm/@santi020k/lumen-arkui)
before changing the version to `7.0.0`.

### Lumen 7 from source

Until 7.0.0 is available on ohpm, pin a checkout of this repository to the `v7.0.0` tag. Set the
dependency in the consuming module's `oh-package.json5` to the path of that checkout's
`packages/arkui` directory, relative to the manifest.

```json5
{
  dependencies: {
    "@santi020k/lumen-arkui": "file:../path/to/lumen/packages/arkui",
  },
}
```

Then run `ohpm install`.

## Usage

Render one `LumenTheme` inside the application's built-in root container. An `@Entry` component
requires a built-in container such as `Column` at the root of `build()`. The theme publishes its
palette to every Lumen component through `AppStorage`. Without it, components use the light palette.

```ts
import {
  LumenButton,
  LumenCard,
  LumenText,
  LumenTextField,
  LumenTextTone,
  LumenTextVariant,
  LumenTheme
} from '@santi020k/lumen-arkui'

@Entry
@Component
struct SignIn {
  @State email: string = ''
  @State error: string = ''

  build() {
    Column() {
      LumenTheme() {
        Column({ space: 16 }) {
          LumenText({ text: 'Sign in', variant: LumenTextVariant.Title })
          LumenCard({ fillsWidth: true }) {
            LumenTextField({
              value: this.email,
              label: 'Email',
              errorMessage: this.error,
              inputType: InputType.Email,
              onValueChange: (value: string) => {
                this.email = value
              }
            })
          }
          LumenButton({
            label: 'Continue',
            onPress: () => {
              this.error = this.email.length > 0 ? '' : 'Enter your email address'
            }
          })
          LumenText({ text: 'We never share your address.', tone: LumenTextTone.Muted })
        }
        .padding(24)
      }
    }
  }
}
```

`LumenTheme` follows the system color mode. Pass
`colorScheme: LumenColorSchemePreference.Dark` or `.Light` to force one, and `lightColors` or
`darkColors` to replace a palette; both are read once, when the theme appears. The palette is
application-wide, so a second `LumenTheme` replaces the first instead of scoping a subtree.
Success buttons preserve `onBrand` when it meets 4.5:1 contrast against an opaque `#RRGGBB`
`success` color; otherwise they select black or white for readable labels. Custom success colors
in other notations retain `onBrand`, so their contrast must be checked by the application.

ArkUI ignores universal attributes such as `.width()` on a component that takes a trailing closure.
If your application tracks a Lumen preset, pass its name to the motion helpers. For example,
`lumenMotionIntensityDuration(160, undefined, 'studio')` returns 120 ms. Aura and Signal default
to expressive, Studio to calm. An explicit intensity such as `'standard'` takes precedence.
The host controls reduced motion and supplies the palette separately.

On API 12, disclosures, accordions, inline help and chart data stay still until the app
supplies its motion preference. At startup and when the preference changes, call
`AppStorage.setOrCreate<boolean>('lumenReducedMotion', reducedMotion)`. Set the value to
`false` to enable the transitions.
Reasoning and tool activity use the same disclosure behavior.

`LumenTheme` fills its parent unless `fillsParent` is `false`. `LumenSurface` and `LumenCard` hug
their content unless `fillsWidth` is `true`.

Token groups are exported for custom components: `LumenColors`, `LumenSpacing`, `LumenRadius`,
`LumenTypography`, `LumenMotion`, `LumenElevation`, `LumenChartColors`, `LumenChartMetrics`, and
`LumenGraphics`. Lengths are `vp`, and font sizes are `fp`, so text follows the system font scale.

## Fonts

```ts
import { LumenFontFamily, LumenTheme } from '@santi020k/lumen-arkui'

LumenTheme({ fontFamily: LumenFontFamily.Inter }) {
  // Application content
}
```

Use `LumenTheme({ namedTheme: LumenNamedThemes.Mono })` for the paired colors and JetBrains Mono.
The named theme takes precedence over `lightColors`, `darkColors` and `fontFamily`. The available
families include Paper, Luminous, Voltage, Signal, Classic, Studio, Mono, Aura, Dots and Santi020k.
Dots adds a fading dot pattern inside the top padding of standard cards and uses a dotted
skeleton by default. Pass `LumenSkeletonPattern.Solid` to keep a continuous fill.
ArkUI applies the palette and type family only. Aura uses a solid brand fill.

Inter is the default. Use `LumenFontFamily.Manrope`, `.BricolageGrotesque`, `.Montserrat`,
`.Geist`, `.JetbrainsMono` or `.System` to select another foundation. The theme registers bundled variable TTF resources before
publishing the family; changing `fontFamily` updates descendant Lumen text. A registration failure
uses the system font and calls `onFontRegistrationError` with the family name. A custom family
string must already be registered by the host. Native system dialogs and the platform Hyperlink
retain platform typography.

Set `headingFamily` on `LumenTheme` for an independent title and section heading face.
It defaults to the body family, including when the heading font fails to register.

Fonts and licenses come from `fonts/lumen.fonts.json` through `generate:platform-fonts`; do not
copy font files by hand. See [FONT_NOTICES.md](FONT_NOTICES.md).

## Workspace panels and support feedback

`LumenWorkspacePanel` groups a title, optional description, independent actions and body.
Pass `rail: true` and the host's `fontScale` to use a side heading when there is room.
Use `padded: false` for a body with its own insets. `LumenNavigationBar` also accepts
`rail: true` to arrange the same destinations vertically.

This support feedback recipe uses a host-owned draft and request state. In `submit`, validate
the message, ignore duplicate sends, report retry timing after rate limits and keep the draft
until submission succeeds. Omit `inlineHelp` for anchored help with an inline fallback.

```ts
@Builder feedbackBody() {
  LumenSectionHeader({ title: 'Feedback', helpLabel: 'What should I include?',
    helpMessage: 'Describe what happened. Omit passwords.', inlineHelp: true })
  LumenTextarea({ label: 'Message', value: this.draft, errorMessage: this.error,
    isDisabled: this.pending, onValueChange: (draft: string) => { this.draft = draft } })
  LumenButton({ label: 'Send feedback', loading: this.pending, isDisabled: !this.draft.trim().length,
    onPress: () => { this.submit(this.draft.trim()) } })
}

build() {
  LumenWorkspacePanel({ title: 'Support', content: this.feedbackBody })
}
```

## Components

| Component                | Contract                                                                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `LumenTheme`             | Light and dark semantic foundations                                                                                                |
| `LumenText`              | Body, caption, label, and title roles                                                                                              |
| `LumenIcon`              | Complete shared Lucide and namespaced brand artwork with native escape hatches at small, medium, and large sizes                   |
| `LumenIconButton`        | Shared intent and native touch target; React Native and SwiftUI support loading                                                    |
| `LumenSurface`           | Semantic tone, padding, and radius                                                                                                 |
| `LumenButton`            | Intent, size, loading, and disabled states; SwiftUI supports semantic button roles                                                 |
| `LumenTextField`         | Native text entry with error and disabled states                                                                                   |
| `LumenTextarea`          | Multiline native text entry with supporting and error states                                                                       |
| `LumenErrorSummary`      | Focusable heading, form errors and actions for moving to fields with errors                                                        |
| `LumenFieldGroup`        | Label, description, required state, control content, and validation message                                                        |
| `LumenToggle`            | Labeled native switch with supporting text and disabled state; full-row activation in React Native, SwiftUI, and Compose           |
| `LumenSettingsRow`       | Title, supporting text, optional graphic, trailing control, and 56-unit minimum row height                                         |
| `LumenSearchField`       | Native search input with semantic surface and a density-aware clear action                                                         |
| `LumenDateField`         | Native date selection with controlled values, bounds, supporting text, and validation messaging                                    |
| `LumenDateRangeField`    | Inclusive native start and end date selection with bounds and coordinated range validation                                         |
| `LumenPhoneInput`        | Searchable localized country selection with calling codes, as-you-type formatting, metadata-backed validation, and E.164 output    |
| `LumenCheckbox`          | Controlled Boolean selection with visible label, optional supporting text, and density-aware touch target                          |
| `LumenRadioGroup`        | Single selection from labeled options with optional supporting text and density-aware row targets                                  |
| `LumenSegmentedControl`  | Compact single selection from a small set of peer options                                                                          |
| `LumenTabs`              | Controlled tab selection with a named tab list and active native content panel                                                     |
| `LumenChip`              | Compact display, selection, and removal with semantic states and a 24-unit minimum remove target                                   |
| `LumenButtonGroup`       | Horizontal or vertical layout for a small set of related actions                                                                   |
| `LumenFloatingBadge`     | Capped count over a custom anchor, hidden at zero by default                                                                       |
| `LumenSteps`             | Ordered instructions with optional rail, custom starting number and body builder                                                   |
| `LumenChangeSummary`     | Host-reported changes with localized before and after values                                                                       |
| `LumenBadge`             | Neutral and semantic status tones                                                                                                  |
| `LumenDivider`           | One-unit semantic separator                                                                                                        |
| `LumenSpinner`           | Brand-default indeterminate activity with an optional semantic tint                                                                |
| `LumenCard`              | Neutral or semantic container with optional native action                                                                          |
| `LumenAlert`             | Default, destructive, success, and warning variants                                                                                |
| `LumenToast`             | App-controlled transient feedback with semantic tone, optional action, and dismissal                                               |
| `LumenProgress`          | Determinate normalized value and maximum with a continuous or segmented track                                                      |
| `LumenSkeleton`          | Text, rectangle, and circle loading placeholders with normalized dimensions                                                        |
| `LumenGraphic`           | Token-aware glow, grid, and orbit presets around application-provided artwork                                                      |
| `LumenBackdrop`          | Ambient aurora, dots, grid, and rays behind application content with semantic tones and intensity                                  |
| `LumenDotStatus`         | Small dot loader with three patterns that settles into a check or a cross                                                          |
| `LumenDotSurface`        | Application content shown as loose dots while pending that settle into it when ready                                               |
| `LumenDotField`          | Lattice of dots behind content that breathes, thins out behind text and answers a press                                            |
| `LumenDotShape`          | Short text or a vector mark drawn in dots that flow to the next shape                                                              |
| `LumenIllustration`      | Built-in empty, success, error, and offline scenes with shared semantic colors and sizes                                           |
| `LumenImage`             | Native image source or content with shared contain and cover fitting, aspect ratio, radius, and labeling                           |
| `LumenSparkline`         | Compact tokenized trend line with optional area fill                                                                               |
| `LumenLineChart`         | Multi-series categorical, numeric, or temporal line and area visualization                                                         |
| `LumenBarChart`          | Grouped or stacked categorical magnitude comparison                                                                                |
| `LumenPieChart`          | Small positive part-to-whole breakdown as a pie or donut                                                                           |
| `LumenScatterChart`      | Numeric scatter and bubble relationships with tokenized series tones                                                               |
| `LumenWaterfallChart`    | Signed deltas and explicit total resets with connecting balances; invalid steps fail closed                                        |
| `LumenBulletChart`       | Actual-versus-target comparison with optional ordered ranges and a domain that includes zero                                       |
| `LumenLollipopChart`     | Rank categories using a dot and a zero-based stem. Uses a shared zero-inclusive domain and preserves missing measurements.         |
| `LumenDumbbellChart`     | Compare two measurements per category with connected dots. Uses a shared zero-inclusive domain and preserves missing measurements. |
| `LumenHistogram`         | Explicit numeric bins preserve widths and gaps; unequal widths require count-per-unit density                                      |
| `LumenHeatmap`           | Two-dimensional matrix encoded with a canonical sequential color scale                                                             |
| `LumenRangeChart`        | Ordered low-to-high intervals rendered as a tokenized range band                                                                   |
| `LumenComboChart`        | Mixed bar, line, and area series on one shared value domain                                                                        |
| `LumenDisclosure`        | Controlled progressive disclosure with title, supporting text, and native content                                                  |
| `LumenAvatar`            | Native image, fallback, label, shared sizes and circular or rounded-square crops                                                   |
| `LumenEmptyState`        | Title, supporting copy, optional graphic, and recovery actions                                                                     |
| `LumenErrorState`        | Error or offline context with layouts, safe reference, and recovery actions                                                        |
| `LumenListRow`           | Leading identity, flexible content, and trailing actions                                                                           |
| `LumenBanner`            | Semantic notice with optional actions and dismissal                                                                                |
| `LumenStat`              | Compact semantic metric with label, value, and detail                                                                              |
| `LumenSectionHeader`     | Section identity, optional count, and trailing actions                                                                             |
| `LumenStatusBar`         | Compact semantic status that wraps beside fixed optional trailing content                                                          |
| `LumenPicker`            | Native single-value selection using platform-appropriate menu or picker presentation, disabled when no options are available       |
| `LumenSlider`            | Continuous or stepped range input with visible formatted value context                                                             |
| `LumenGauge`             | Clamped circular metric with a formatted accessible value                                                                          |
| `LumenAlertDialog`       | Controlled confirmation with cancel, confirm, destructive, disabled, and loading states                                            |
| `LumenSheet`             | Controlled supplemental surface with optional heading, description, actions, and native dismissal                                  |
| `LumenMenu`              | Anchored action menu with labeled disabled and destructive item states                                                             |
| `LumenShareButton`       | Token-aware button that presents the operating system share surface for application-owned content                                  |
| `LumenNavigationBar`     | Controlled selection from peer app destinations with re-selection callbacks and optional dot, text, or count badges                |
| `LumenTimeField`         | Controlled local wall-clock selection with optional inclusive same-day bounds and native keyboard or clock input                   |
| `LumenAutocomplete`      | Controlled query and selected value with host-provided results, loading, empty, retry, and disabled option states                  |
| `LumenNumberField`       | Localized ungrouped decimal drafts with exact BigDecimal steps, inclusive bounds, validation, and read-only state                  |
| `LumenPasswordField`     | Masked password entry with transient visibility and native autofill hints                                                          |
| `LumenInputOTP`          | Single native numeric one-time code entry with localized digits and paste normalization                                            |
| `LumenImageComparison`   | Painter-based before and after comparison with a controlled visible fraction                                                       |
| `LumenMediaViewport`     | Bounded controlled zoom, pan and fit with native gestures and visible actions                                                      |
| `LumenMediaThumbnail`    | Host-controlled media selection with order and loading/error presentation                                                          |
| `LumenMediaFilmstrip`    | Ordered horizontally scrolling media collection with host-formatted selected count                                                 |
| `LumenCalendarHeatmap`   | Shows daily activity on a date-only calendar with explicit missing observations.                                                   |
| `LumenFunnelChart`       | Compares ordered conversion stages without inferring conversion rates.                                                             |
| `LumenBoxPlot`           | Shows precomputed quartiles, whiskers, medians, and outliers on one numeric scale.                                                 |
| `LumenRangeSlider`       | Controlled bounded numeric interval with independently adjustable endpoints and native step conventions                            |
| `LumenMultiSelect`       | Controlled multiple selection with caller-owned search results, chips, validation, loading and retry                               |
| `LumenRating`            | Controlled whole-star selection with zero for unrated and host-localized options                                                   |
| `LumenStepper`           | Host-owned ordered workflow with current, completed and upcoming step states                                                       |
| `LumenTimeline`          | Chronological rich content with decorative markers and native child controls                                                       |
| `LumenBreadcrumb`        | Stable ancestor navigation with a noninteractive current destination                                                               |
| `LumenTable`             | Stable host-formatted rows and columns in record or horizontal column layouts                                                      |
| `LumenDataTable`         | Controlled sorting and selection; manual server order or explicit stable client sorting                                            |
| `LumenTree`              | Controlled expansion and selection over a validated flat graph with stable sibling order and inherited disabled state              |
| `LumenQRCode`            | Offline QR with shapes, gradients and marker colors via `qrStyle: LumenQRCodeStyle` and a local `logo`                             |
| `LumenCascader`          | Controlled leaf path selection with native branch drill-down over validated stable tree identities                                 |
| `LumenCalendar`          | Controlled Gregorian visible month and selected civil date, bounded navigation and event indicators                                |
| `LumenAgenda`            | Controlled civil-day agenda groups with chronological timed and all-day events and host event callbacks                            |
| `LumenKanbanBoard`       | Controlled stable-ID columns and cards with bounded immutable moves, capacity guards and native dragging                           |
| `LumenKanbanColumn`      | Standalone controlled column with rich cards, capacity presentation and immutable card reorder requests                            |
| `LumenSchedule`          | Controlled civil-day time grid with all-day bands, collision-safe overlap lanes and host move requests                             |
| `LumenColorPicker`       | Controlled RGB/HSV and optional alpha editing with bounded linear color parsing and retained invalid drafts                        |
| `LumenTreeSelect`        | Controlled stable-ID hierarchical selection through a lazy disclosure panel over the validated Tree graph                          |
| `LumenTransfer`          | Controlled source/target membership and staged checks with atomic bidirectional moves preserving unavailable IDs                   |
| `LumenCarousel`          | Controlled stable-ID slide paging through native scrolling, indicators and bounded previous/next requests                          |
| `LumenTooltip`           | Native contextual help with explicit visibility or platform tooltip state and trigger/dismiss controls                             |
| `LumenCommand`           | Controlled grouped command filtering, active identity and guarded host activation                                                  |
| `LumenTreeGrid`          | Controlled hierarchical rows and cells over validated Tree graphs with stable column identities                                    |
| `LumenTour`              | Controlled native guided steps anchored to host-measured targets                                                                   |
| `LumenMentions`          | Controlled multiline mention text and UTF-16 selection with literal suggestions                                                    |
| `LumenMessage`           | Assistant or user chat message aligned to its sender, with an optional avatar                                                      |
| `LumenStreamMessage`     | Assistant reply with idle, streaming, complete, error, and canceled status plus action and source slots                            |
| `LumenPromptComposer`    | Controlled multiline prompt with send and stop actions, a length limit, and a pending state                                        |
| `LumenReasoning`         | Collapsible model reasoning that opens while streaming and closes on completion unless the user toggled it                         |
| `LumenMessageActions`    | Copy, retry, and positive or negative feedback for one message                                                                     |
| `LumenPromptSuggestions` | Starter prompts as wrapping pill buttons that report the selected value                                                            |
| `LumenToolActivity`      | Collapsed disclosure for application-owned tool status and results                                                                 |
| `LumenApprovalCard`      | Approve or reject decision for an application-owned pending request                                                                |
| `LumenSourceCitation`    | Named source chip that opens a safe http or https link                                                                             |
| `LumenAccordion`         | Stacked disclosure sections with single or multiple expansion in card, flush, or hairline style                                    |
| `LumenPopover`           | Non-modal anchored panel with interactive content, placement, and outside-press dismissal                                          |
| `LumenToggleButton`      | Pressed-state button that turns one option on or off                                                                               |
| `LumenToggleGroup`       | Framed row of independent pressed-state buttons sharing one label                                                                  |
| `LumenCheckboxGroup`     | Labeled group of checkboxes with multiple-value selection, orientation, and a group error                                          |
| `LumenCheckboxCard`      | Checkbox presented as a selectable card with label, description, and optional icon                                                 |
| `LumenRadioCardGroup`    | Single choice from options presented as selectable cards                                                                           |
| `LumenFieldSet`          | Related fields in one frame with dividers, a legend, and full, half, or third row spans                                            |
| `LumenFormSection`       | Title and description beside the fields in wide layouts and above them in narrow ones                                              |
| `LumenFormActions`       | Final buttons with an announced status, optionally styled as a bottom bar                                                          |
| `LumenChoiceList`        | Checkbox and radio cards as rows of one frame                                                                                      |
| `LumenTagGroup`          | Wrapping list of tags that the host can remove by value                                                                            |
| `LumenDescriptions`      | Term and detail pairs in a framed grid of one or more columns                                                                      |
| `LumenStatusDot`         | Small toned status dot with an optional pulse                                                                                      |
| `LumenTimer`             | Countdown or elapsed time from a host-provided instant, with a completion callback                                                 |

Some property names differ from the other adapters because a custom component can't redeclare
ArkUI's universal attributes: `controlSize` instead of `size`, `inset` instead of `padding`,
`isDisabled` instead of `enabled`, and `onPress` instead of `onClick`.

Accessibility: `LumenTextField` exposes its label and `errorMessage` as the input's accessibility
description, so the entered value is still read. A loading `LumenButton` exposes `loadingLabel`
as its description and ignores activation. An interactive `LumenCard` is a native button.

Warning alerts retain their semantic fill and border while using readable text. Standalone warning
text falls back to `ink` when the warning token fails 4.5:1 contrast against an opaque hex canvas
or surface; custom color notations remain application-owned. Checkbox and radio boundaries and
inactive switch tracks use `inkMuted`, keeping enabled controls visible in both default schemes. An
inactive switch thumb uses `surface`, which keeps at least 3:1 contrast on that track in every
packaged theme.
Replacement palettes still need application-level contrast verification.

### Counts, instructions and review

- Wrap an icon button or avatar in `LumenFloatingBadge`. Put the full count in the anchor's
  accessible name. The pill is decorative unless it has its own `label`. Zero hides by default,
  and counts above `max` display a plus sign. Use `lumenFloatingBadgeText` for the same behavior
  outside the component.
- Use `LumenSteps` for instructions and `LumenStepper` for workflow progress. Set `start` to
  continue numbering and `layout: LumenStepsLayout.Rail` to connect markers. Use `formatNumber`
  for visible digits and `formatTitle` for spoken titles. `renderBody` adds custom content below
  the optional body text.
- Pass `LumenChangeSummary` a heading and ordered items with `id`, `label`, `before`, `after` and
  `changed`. The host decides which rows changed. Repeated IDs retain every entry. Localize
  `beforeLabel`, `afterLabel`, `changedLabel` and `unchangedLabel`. Use `formatRow` to customize
  the spoken sentence.

### Icons and icon actions

```ts
LumenIcon({ name: LumenIconName.Search, label: 'Search', iconSize: 20 })
LumenIcon({ name: LumenIconName.BrandGithub, label: 'GitHub' })
LumenIconButton({
  name: LumenIconName.Plus,
  label: 'Add item',
  intent: LumenButtonIntent.Primary,
  onPress: () => this.addItem()
})
```

Import `LumenIcon`, `LumenIconButton`, and `LumenIconName` from the package root. Catalog artwork
is generated from the same canonical Lucide and namespaced brand packs as the other adapters.
Icons use native vector paths with semantic `tone` or an explicit `tint`; a `source` resource
provides an application-owned image with its own colors. `iconSize` defaults to 20 vp and invalid
dimensions fall back to that size. A blank icon `label` makes the artwork decorative.

Icon buttons require a meaningful nonblank action `label`; blank labels disable activation.
They use `controlSize` for 16/20/24-vp artwork and 44/44/52-vp targets. `intent`, `tone`,
`loading`, `loadingLabel`, `isDisabled`, and `onPress` follow the text button contract.
Loading preserves the action name, adds a progress description, and blocks repeat activation.
The icon components are included in the complete native consumer build. Phone rendering and
accessibility verification remain required before stable graduation.

### Status and loading foundations

```ts
LumenBadge({ label: 'Saved', tone: LumenBadgeTone.Success })
LumenDivider()
LumenSkeleton({ blockWidth: 160, blockHeight: 16, pattern: LumenSkeletonPattern.Dots })
LumenSkeleton({ shape: LumenSkeletonShape.Circle, blockHeight: 40 })
LumenSkeleton({ label: 'Account details', loadingLabel: 'Loading' })
LumenSpinner({ label: 'Loading account details', indicatorSize: 24 })
LumenProgress({ label: 'Uploading photos', value: 3, max: 8, segments: 8 })
```

Import these components and enums from the package root. Badge text follows native font scaling
and carries the status independently of its color. Skeleton dimensions use vp: invalid heights
fall back to 16, invalid or omitted widths fill the parent, and circles always have equal width
and height. `blockWidth` and `blockHeight` avoid ArkUI universal attribute name collisions.
All shapes accept a dotted fill. The default follows the theme. Both patterns are static. Nonblank `label` values expose
one screen-reader node with the localized `loadingLabel` description; blank labels stay decorative.

`LumenSpinner` wraps native `LoadingProgress`: `indicatorSize` is a positive finite vp diameter
(default 24), `tint` accepts an ArkUI color string and defaults to the current brand color, and
`label` supplies the loading announcement (blank values fall back to `Loading`). Set `decorative`
only when a parent already announces loading. `LumenButton` uses a decorative spinner with its
existing foreground tint and 16-vp size, retaining the button's single loading description.

`LumenProgress` wraps the native linear `Progress` indicator. Pass a localized `label` to name
the range for screen readers. Blank labels default to `Progress`. The indicator accepts fractional
units and clamps `value` to the range from zero through `max`. Nonfinite values resolve to zero.
Nonpositive or nonfinite maxima default to 100. Its fill and track use the active theme’s
`brandSolid` and `surfaceStrong` colors.

Set `segments` to a whole number from 1 to 24 to divide a bar into equal cells. The default is one
continuous track. For a rounded-square portrait or initials, set `rounded: true` on `LumenAvatar`.
The circular crop remains the default.

### Dots

Loose dots mean work is pending and settled dots mean it is done. The math matches the web components
and is tested against their values. `LumenDotStatus` is a loader that becomes a check or a cross, and
`LumenDotSurface` comes apart while its content is pending.

```ts
LumenDotStatus({ status: this.saveState, label: this.saveLabel, reducedMotion: this.reducedMotion })

LumenDotSurface({ status: this.cardStatus, label: this.cardLabel, reducedMotion: this.reducedMotion }) {
  LumenCard({ fillsWidth: true }) { LumenText({ text: 'Card ending in 4242' }) }
}

LumenDotField({ reducedMotion: this.reducedMotion }) {
  LumenText({ text: 'Ship calmly', variant: LumenTextVariant.Title })
}

LumenDotShape({ text: `${this.people}`, label: `${this.people} people`, reducedMotion: this.reducedMotion })
```

API 12 has no system reduced-motion query, so `reducedMotion` is `true` by default: each change draws
one still frame and no animation runs. Pass `false` once the app knows the preference. Nothing runs
while a component is off screen or the app is in the background.

- `LumenDotStatus` is decorative without a `label`. A new label is announced politely. In a button, set
  `tone: LumenDotStatusTone.Inherit` and pass the text color as `currentColor`.
- `LumenDotSurface` takes the size of its content in every status, so pass a placeholder of the final
  size while there is no data. Touch, focus and screen readers can't reach the content until the status
  is `Ready` and the dots have nearly settled. The dots settle in the tone and cross-fade to the content;
  this package takes no snapshots of app content. Set `cornerRadius` to the radius of the content.
- `LumenDotField` keeps dots away from the frame of its content while `calm`. Give the content its natural
  size; it is centered. A press sends a ripple and a mouse or trackpad pushes the dots. Both only watch, so
  controls and scrolling keep working. Without content it is a plain lattice, and `fillsParent` makes it a
  background.
- `LumenDotShape` draws `text`, or one filled SVG `path` with the `viewWidth` and `viewHeight` of its view
  box. `shapeSize` is the font size or the height, and `count` asks for an exact number of dots from 40 to
  5000. Text stays readable for screen readers. It uses the system font, because an API 12 canvas can't
  draw fonts that an app registers. A path without a `label` is decorative.

The dot math, the decisions and the frame loop have tests. The `.ets` components have not been compiled
or run on a device yet.

### Boolean selection

```ts
LumenCheckbox({
  checked: this.accepted,
  label: 'Accept the terms',
  description: 'Required to continue',
  onCheckedChange: (checked: boolean) => {
    this.accepted = checked
  }
})
LumenToggle({
  value: this.notifications,
  label: 'Notifications',
  onValueChange: (value: boolean) => {
    this.notifications = value
  }
})
```

Declare the example values as Boolean `@State` fields in the consuming component. Update them
in the callbacks to keep the native state synchronized. Both controls default to `false`, accept
`isDisabled`, and use `controlSize: LumenControlSize.Md` by default. `Sm` and `Md` reserve a
44-vp target; `Lg` reserves 52 vp. Only the native control is interactive; adjacent copy wraps
and provides the native control's accessible name and description without duplicate announcements.
Supply a meaningful `label` (default empty) and an optional `description` (default empty).
Native controls preserve their checked state and keyboard behavior; disabled or unchanged native
notifications do not call the consumer callback. When `groupName` is omitted, `LumenRadioGroup`
isolates each instance in its own generated native `Radio` group by default so sibling groups
(including groups with identical or blank labels) never deselect each other; pass an explicit
`groupName` when shared grouping is intentional. These controls passed SDK 24 compilation and still
need native interaction verification, including screen readers and touch-target behavior.

### Form looks

Every field keeps the outlined box with its label on top unless you choose another look. Set
`fieldVariant` and `labelPlacement` on each field; the package has no container that passes them down.

```ts
LumenTextField({
  label: 'Full name',
  value: this.name,
  fieldVariant: LumenFieldVariant.Filled,
  labelPlacement: LumenLabelPlacement.Inside,
  onValueChange: (value: string) => {
    this.name = value
  }
})
```

- `LumenFieldVariant` has `Outline`, `Filled`, `Underline`, `Quiet`, `Soft` and `Inset`.
  `Soft` adds a rounded tint. `Inset` darkens the top edge. `Quiet` suits content people
  edit in place, because it shows no edge until the field has focus or an error.
- `LumenLabelPlacement` has `Top`, `Inside` and `Start`. `Start` returns to `Top` below 400 vp and at
  1.5 times the text size or more. The accessible name is the same in all three.
- `LumenSearchField` and `LumenMentions` take only `fieldVariant`. `LumenFieldGroup` takes
  `labelPlacement` and treats `Inside` as `Top`, because it can't see the frame of its control.

`LumenFieldSet` joins related fields in one frame. List them in `fields` and return each one from
`content`, with `inFieldSet: true`:

```ts
private readonly addressFields: LumenFieldSetItem[] = [
  { id: 'street' },
  { id: 'city', span: LumenFieldSpan.Half },
  { id: 'postcode', span: LumenFieldSpan.Half }
]

@Builder
addressField(field: LumenFieldSetItem) {
  if (field.id === 'street') {
    LumenTextField({ label: 'Street', value: this.street, inFieldSet: true,
      onValueChange: (value: string) => { this.street = value } })
  } else if (field.id === 'city') {
    LumenTextField({ label: 'City', value: this.city, inFieldSet: true,
      onValueChange: (value: string) => { this.city = value } })
  } else {
    LumenTextField({ label: 'Postcode', value: this.postcode, inFieldSet: true,
      onValueChange: (value: string) => { this.postcode = value } })
  }
}

LumenFieldSet({
  legend: 'Address',
  fields: this.addressFields,
  content: (field: LumenFieldSetItem): void => { this.addressField(field) }
})
```

Pass `content` as an arrow function, so `this` stays your component.

`LumenFormSection` and `LumenFormActions` lay out longer forms. `sticky: true` styles the actions as a
bottom bar with safe-area padding; place it after the scrolling content.

Checkbox and radio cards also accept `LumenSelectionCardVariant.Tile` and
`LumenSelectionCardVariant.Chip`. Chips show only a label and an optional icon. Set
`inChoiceList: true` on the cards inside a `LumenChoiceList`.

These `.ets` additions have not been compiled or checked on a device yet.

## Maintainer checks

`src/main/ets/tokens/Tokens.generated.ts` is generated. After changing
`tokens/lumen.tokens.json`, run:

```bash
pnpm run generate:platform-tokens
pnpm --filter @santi020k/lumen-arkui run typecheck
pnpm run lint:affected
pnpm --filter @santi020k/lumen-arkui run test
pnpm run check:native-contracts
```

The HAR compiles everything under `src/main`, so tests live in `tests/`. `.ohpmignore` lists the
tests, maintainer scripts, and workspace-only `package.json` and `tsconfig.json` for exclusion from a built HAR; a
`file:` dependency uses the directory as it is.

Resolver typechecking caps the standard library at ES2021 so formatting cannot silently introduce
newer methods such as `Object.hasOwn`. The native SDK build remains the authoritative ArkTS
compatibility check.
