# ArkUI component contracts

ArkUI has source implementations for 132 phone and tablet components in the Lumen 7 native
catalog. [Install the published pilot with ohpm](../README.md#install) or use a pinned source
checkout for Lumen 7. It remains a pilot until the final release revision passes native
builds plus phone rendering and accessibility verification, and later releases ship through an
automated ohpm workflow. Wearable components are outside this adapter's declared scope.

## Controlled state and native naming

Values belong to the host. Components emit requested changes through callbacks; they do not persist
business data, perform approval actions, send messages, or navigate an application implicitly.
Stable IDs are required for keyed collections. Tables, trees, transfer lists and boards preserve
unavailable host selections and reject ambiguous identities. Replace arrays and records when
updating controlled data so ArkUI observes the new value.

ArkUI universal names cannot be redeclared. Use `isDisabled`, `controlSize`, `chartHeight`,
`imageAspectRatio`, `qrSize`, `codeLength`, `artworkSize`, and `onPress` as shown in the public
examples. Types and components are exported from `@santi020k/lumen-arkui`; private deep imports
are unnecessary.

The canonical examples live in `registry/arkui-examples/`. Run `pnpm run generate:arkui-examples`
after changing an example or public `.ets` property. The generator emits native consumer components
and the same documentation/MCP snippets, including source-derived property types. The native
consumer compiles those examples against the packaged HAR.

## Fonts and artwork

`LumenTheme` defaults to bundled Inter and registers its resource before applying the family.
Manrope, Bricolage Grotesque, Montserrat, and Geist are also bundled; `LumenFontFamily.System`
restores the native font. Custom family names must be registered by the host. Registration
failures fall back to the system font and call `onFontRegistrationError`. Platform dialogs and API
12 Hyperlink text retain system typography. All Lumen text continues to follow system font scaling.

The complete 2,782-icon catalog shares the canonical vector source. Graphic, Backdrop and
Illustration use native vector artwork; decorative content stays outside the accessibility tree.
Images retain native loading/error callbacks and explicit accessible labels.

The dot components keep their math in `DotModel.ts` and their decisions, scenes and frame loop in
`Dots.ts`, both without UI. `DotCanvas.ets` connects them to one Canvas and a DisplaySync, which runs only
while the component is visible, the app is in the foreground and a scene asks for more frames. Hidden
DotSurface content keeps its size but leaves hit testing, focus and the accessibility tree.

## Forms, dates, phone numbers and colors

Option collections require unique nonblank values and labels; numeric controls require valid
finite bounds and steps. As in the other native adapters, these programmer configuration
preconditions throw on invalid input. Validate remote datasets before supplying component options.

- NumberField keeps decimal text and exact stepping without binary floating-point rounding. Hosts
  configure string bounds/step and locale. Invalid drafts remain editable.
- InputOTP uses one native text control with bounded numeric input and completion callbacks.
  API 12 does not provide the API 20 one-time-code autofill input type; no autofill guarantee is made.
- Autocomplete separates query, selection and host-filtered results. MultiSelect retains IDs omitted
  from the current result page. Disabled and read-only actions cannot emit value changes.
- Date fields, Calendar, Agenda and Schedule use Gregorian civil dates. The host owns timezone
  conversion. Native picker boundaries convert civil fields without guessing UTC dates.
- Schedule arranges overlapping events into lanes and exposes accessible move requests. The host
  applies and persists moves; pointer-drag rescheduling is unavailable.
- PhoneInput uses generated metadata from the pinned `libphonenumber-js` max catalog. It preserves
  incomplete drafts and rejects international numbers outside the permitted countries instead of
  rewriting their explicit calling code.
- ColorPicker accepts supported hex/RGBA text, keeps invalid drafts visible, and provides HSV/alpha
  controls and named swatches. Alpha is opt-in. Immediate host echoes preserve latent hue, while
  later external changes replace the channels.
- Every framed field resolves its look through `lumenFieldFrame`. The default outlined box is
  unchanged. A field in a `LumenFieldSet` draws no frame; its cell shows the focus and error ring.
- API 12 exposes no heading role and no increased-contrast setting. `LumenFormSection` titles read as
  text, and the Filled and Quiet looks can't add a full border for that setting.
- Checkbox cards and radio cards expose one native selection control across the measured card. Chips
  keep that control without paint, so its role and checked state still reach a screen reader.
  ToggleGroup is independent multi-selection; use SegmentedControl for exclusive selection.

## Charts, tables and hierarchy

Charts validate finite values, identities, domains and specialized data before creating paths.
Explicit missing observations remain gaps; continuous series use their own numeric/time positions.
Temporal inputs should be epoch milliseconds or ISO dates with explicit timezone information.
Legends and native text provide names and exact values independently of vector marks. Data details
are available by default and can be collapsed through a named control. Labels/formatters are
localizable, and chart geometry does not shrink native text into the drawing coordinate space.

Table defaults to phone-friendly labeled records; its scroll layout keeps wide cells horizontally
scrollable. DataTable offers controlled sort and selection with stable missing-value ordering and
manual-sort mode. Tree and TreeGrid reject cycles, dangling parents and duplicate IDs; disabled
ancestry is inherited. TreeSelect selects enabled levels, while Cascader selects enabled leaves.

Transfer changes membership and checked IDs atomically. Kanban exposes reorder/move buttons,
capacity checks, metadata and an optional `onMove` detail after a valid state-change request. Move
indices refer to the destination after removal. Pointer dragging is not implemented in ArkUI.
Mentions emits UTF-16 text/selection together and preserves text following the caret, including
Unicode. Suggestions do not replace an active input-method composition.

## Overlays, navigation and time

Picker and Sheet use native sheets; Menu and Popover use native anchored presentation. Popover is
non-modal, follows native collision placement and provides a focusable close path. AlertDialog and
Tour use native dialogs with live linked state. Applications retain controlled open state and
business actions. Tour targets use window-relative coordinates measured by the host; it does not
inspect or guess another component's geometry.

ShareButton requires the host's typed `UIAbilityContext`, checks the platform sharing capability,
and presents the native share service. Sharing errors are reported through its callback. The
playground publishes its context from EntryAbility for the example; downstream hosts must supply
one themselves.

Timer accepts absolute epoch-millisecond `to`/`from` values. Countdown rounds up; elapsed rounds
down. It aligns ticks to second boundaries, pauses when the current app process backgrounds,
resynchronizes on return, and stops at completion. An initially expired target is silent. Completion
fires once per target after a running state. Announcements default off and can be limited to
completion or minute changes.

StatusDot uses `currentColor` for an explicit inherited foreground, falling back to theme ink.
Its `reducedMotion` default is true because API 12 lacks the newer system motion-preference query;
a host that has obtained the preference may pass false to enable the requested pulse. Other new
surfaces use static presentation. ToggleGroup uses native Tab traversal rather than arrow roving.
TagGroup restores keyboard/accessibility focus only after the host actually removes a tag. It uses
the prior order of enabled remove actions: the next surviving neighbor, then the previous, then
the named group. Batched removals and inserted/reordered tags do not redirect focus to a new tag.

## Media, QR and AI surfaces

Media controls keep selection, comparison position, zoom and carousel index host-owned. Carousel
has bounded native paging with explicit navigation and no autoplay. Invalid/stale indices show
recovery rather than silently changing application state.

QRCode encodes Unicode locally with L/M/Q/H correction, preserves a four-module minimum quiet
zone, and uses scanner-safe black and white. Oversized or invalid inputs retain their value and
show an error. Its typed encoder is adapted from pinned MIT-licensed uqr; exact canonical matrix
fixtures cover correction levels and capacity. See `QRCODE_NOTICES.md`; the HAR also includes the
license resource. Hosts own scanning and navigation.

AI surfaces display host state. PromptComposer guards empty/oversized submissions and exposes
stop requests. Reasoning supports controlled or local disclosure. MessageActions requires a real
host copy result before reporting success and guards disabled or stale requests. ApprovalCard emits
a request ID and response; authorization and execution remain in the host. SourceCitation accepts
validated absolute HTTP(S) links and invokes the host open callback; unsafe links remain inert.
Status announcements send only meaningful state changes, never every streamed token.

## Verification limits

The native harness records source hashes and builds both the HAR and an unsigned consuming HAP.
A successful compile does not prove touch behavior, screen-reader output, rendering, font fidelity,
or API 12 device behavior. Verify the final revision on a supported phone at normal and large text
sizes, light/dark appearance, keyboard input and reduced motion. Huawei's phone-image installer
currently blocks this machine by region. The [public 6.0.0 HAR](https://ohpm.openharmony.cn/ohpm/@santi020k/lumen-arkui)
resolved on December 20, 2026. The [delivery workflow](../../../apps/playground-arkui/README.md#release-a-pilot-har)
still needs licensed runners and evidence for the Lumen 7 release revision.
