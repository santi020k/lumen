# Changelog

All notable changes to `lumen-dioxus` are documented here. The crate follows
[semantic versioning](https://semver.org) and shares the Lumen major version with every other
published Lumen package.

## 7.2.0

- Pause or seek `DotScene` and `DotSequence` with `paused` and `position`.
- Dioxus Native supports tooltip activation by click or F1, bounded carousel controls and
  interactive disclosures for chart data and actions. Charts and selected tab panels stay
  visible in scrolling layouts.

- Managed forms preserve browser validation unless you set `novalidate: true`.

- Uncontrolled inputs and textareas keep their edits when you disable and re-enable the control or its field group.

## 7.1.0

### Added

- Added living states to `Icon`, including five presets and custom transitions. Dioxus Native shows the current state without motion.

- `Button`, `Tabs`, `Progress` and `DotTransition` accept `liquid: true` for a press wave,
  a stretching underline, a rising water level and a flowing reveal.

- `Thread` connects two live elements with an SVG line that pulses on activation, flows continuously
  or stays still. Dioxus Native keeps both controls and omits the decorative line.

- `Skeleton` accepts `pattern: SkeletonPattern::Dots` for a dotted fill on any shape.
- Added `DotField`, `DotSurface`, `DotStatus` and `DotShape`. `DotSurface` shows its content as loose
  dots while work is pending and settles into it when it's ready, `DotStatus` is a small loader that
  settles into a check or a cross, `DotShape` draws a short text or an SVG mark, and `DotField` is a
  lattice for heroes. Dioxus Native shows their CSS, text or finished content.
- Added `DotImage`, `DotProgress`, `DotGlobe`, `DotFlow`, `DotChart` and `DotWave`. `DotImage` settles
  into a photo, `DotProgress` fills a shape up to a goal, `DotGlobe` draws routes between countries or
  coordinates, `DotFlow` shows where an amount comes from and goes, `DotChart` gathers one dot for each
  item by any field, and `DotWave` plays a sound. Loose dots are pending and settled dots are done.
  Dioxus Native shows their picture, text or CSS, and disables the player.
- Added `VoiceRecorder`, which records a short voice note only when someone presses record, previews
  it as a `DotWave`, and submits a trimmed WAV file with the form. It dispatches
  `ui:voice-recorder-change`. Dioxus Native and server rendering show its fallback text.
- Added `DotVeil`, which covers a spoiler, a code or an answer with loose dots until someone presses
  the dots or its button. It hides content from view and doesn't protect it, because the content is
  in the page.
- `SecretValue` takes `dots` to draw its mask as loose dots that clear when the value is revealed.
- Added `MotionToggle` and `use_motion_toggle`, which pause every Lumen animation on the page and
  remember the choice.
- `WorldMap` takes `entrance: WorldMapEntrance::Assemble` to gather the dotted map from loose dots.
  The dots of its planned routes drift toward their end and settle into a line once the trip is done.
- `WorldMap` takes `routes` to draw lines between countries or coordinates: dotted while a trip is
  planned, solid once it's done, and listed for screen readers. `route_labels` translates their copy.
- Added `SeatMap`, a plan of seats to choose from: rows, an arc around a stage, a cabin or round
  tables. Each seat is a checkbox that submits with its form, arrow keys follow the drawn plan, and
  `max` limits the selection. `create_seat_rows`, `parse_seat_plan`, `create_seat_capacity`,
  `count_seats` and `suggest_seats` build and read the plans.
- `ThemeToggle` takes `transition: ThemeToggleTransition::Dots` to spread the new theme from the button
  as a halftone of dots, on the web and desktop.
- `Callout` takes a `label`, shown above its content.
- `FloatingBadge` takes a `placement` that pins it over a corner of its positioned parent. Without
  one, your layout still places the badge.
- `QRCode` draws six module shapes and four position marker styles, with colors, gradients and a
  center logo. It also takes `label`, `caption`, `show_value`, `correction`, `quiet_zone` and
  `error_label`. Colors that scanners can't read fall back to black on white.
- `Form` takes `field_variant` (`Outline`, `Filled`, `Underline`, `Quiet`, `Soft` or `Inset`) and `label_placement`
  (`Top`, `Inside` or `Start`) to give every field one look. Dioxus Native keeps the default box
  with labels on top.
- Added `FieldGroup`, `ChoiceList`, `FormSection` and `FormActions`. `FieldGroup` joins related
  fields in one frame, where `Field` takes `span: FieldSpan::Half` or `FieldSpan::Third` to share a
  row. `ChoiceList` shows `CheckboxCard` or `RadioCard` choices as rows, `FormSection` titles a part
  of a form, and `FormActions` holds the status and the buttons.
- `Form` takes `submit`, `validate` and `errors` to run the whole form, like lumen-react: fields
  validate when they lose focus and then on every edit, an invalid submit fills the `ErrorSummary`
  and focuses it, returned errors stay until their value changes, a failure shows `failure_message`
  and keeps the values, and repeated submits, edits and resets can't land a stale response.
  `required_message`, `on_success` and `render` with `FormState` complete it, and `FormValues`,
  `FormFailure`, `FormResult` and `FormFuture` type the request. The rules run in Rust, so they work
  on Dioxus Native too, where the submit button calls `FormState::submit`.
  Disabled `FieldGroup` controls are excluded from validation and submission, including nested controls.
- `Field` takes `label`, `hint`, `error`, `name`, `required`, `validate` and `value`. With a `label`
  it renders its label, required mark, hint and error and wires them to its control.
- `Input`, `Textarea`, `NativeSelect`, `PasswordField`, `Checkbox` and `Switch` report their values to
  an enclosing `Form`, and `ErrorSummary` lists the form's errors and moves focus to a control from
  its links.
- `CheckboxCard` and `RadioCard` take the `Tile` and `Chip` variants.
- `Rating` takes `name` to submit its score with a form and `star_label` to translate its stars.

### Changed

- `QRCode` uses spare room for stronger error correction, so the pattern for the same value can
  differ from 7.0.0. A value that does not fit shows `error_label` when there are no children.
- `Rating` is now one radio group with a single Tab stop, arrow keys, `Home` and `End`. A read-only
  rating is exposed as an image named after its score, such as `4 out of 5`.
- `Mentions` accepts letters, digits and marks of any script, plus hyphens, and no longer opens inside
  an email address. An empty `trigger` never opens it.
- `PasswordField` turns off automatic capitalization, correction and spell checking, and `disabled`
  also disables its toggle.
- `DialogFormValues` is now another name for `FormValues`, which adds `get_all` and `from_text`.
- A `NativeSelect` inside an invalid `Field` sets `aria-invalid` and `aria-describedby`, like `Input`.

### Fixed

- A `CheckboxGroup` inside a disabled `CheckboxGroup` now stays disabled, as a nested `<fieldset>` does
  in browsers.

### Deprecated

- `Particles` keeps working and is deprecated in favor of `DotField`, which takes the same densities
  through `DotDensity`.
- `Affix`, `AnimatedPortrait`, `Marker` and `Note` keep working for the rest of Lumen 7. Use
  `position: sticky`, `Image` with `Badge`, `Badge` with `dot` or `StatusDot`, and `Callout` instead.

## 7.0.0

### Added

- Add Mono, contextual Native icon colors and custom SVG palette colors. Keep ICU4X display
  formatting in the default `locale-data` feature. Apps that disable defaults can select
  `locale-data` independently of `icon-names`.

- `SectionHeader` supports a localized help action in a popover or inline.

- All built-in SVG charts now embed theme colors on Dioxus Native, including heatmaps, annotations
  and line dash patterns. Native checkboxes and switches draw their own indicators and respond to
  keyboard activation. Repeated arrow presses in tabs advance from the selection on Blitz.

- Added `LanguageToggleLocale::href`, segmented language links, header navigation groups and
  `InstallCommand` manager selection. Add `href: None` to existing locale struct literals.

- `SiteHeader` takes `hide_on_scroll`: a sticky header slides away while the page scrolls down and
  returns on any scroll up, an open menu or focus inside it. `Skeleton` takes `loaded` with
  `children` to wrap the real content and crossfade to it, and `TextRoll` rolls `children` as one
  line when `text` is empty. The stylesheet adds motion intensity
  (`data-ui-motion="calm|standard|expressive"`), press feedback on selection controls and settled
  icon swaps. Markup matches `@santi020k/lumen-react`.
- `WorkspacePanel` frames one area of an app view: a title that names the section, an optional
  description and actions, and the content. `WorkspacePanelLayout::Rail` places the header beside
  the content once the panel is 56rem wide, and `padded` spaces a group of cards. Its markup matches
  `@santi020k/lumen-react`.
- `Typography` takes `variant: Some(TextRole::Title)` to apply one role of the type scale, from
  `TextRole::Display` to `TextRole::Micro`. `LUMEN_CSS` publishes each role as `--ui-text-<role>`
  and `--ui-text-<role>-leading`, component text reads its size from them, and heading slots read
  `--ui-font-heading`, which Paper sets to its serif. `GridGap`, and so `StackGap`, gains `Xl4`,
  `Xl5` and `Page`, a gap that grows with the viewport from 48px to 96px. The theme builder emits
  `ui-space-4xl` and `ui-space-5xl` and scales them with `spacing_scale`. Markup matches
  `@santi020k/lumen-react`.
- `Combobox` takes `mode: ComboboxMode::Select` for a searchable choice: the input shows the chosen
  option's label, a hidden input submits its value under the new `name` prop, typed text reverts
  when the list closes, and emptying the text clears the choice. `value`, `default_value` and
  `on_value_change` then hold the option value. Its markup matches `@santi020k/lumen-react`.
- `Combobox` takes `clear_label` for an in-field clear button, shown while an editable field has a
  value, and `empty_message` for a polite status that replaces the list while a typed query matches
  no option. Their markup matches `@santi020k/lumen-react`.
- `ErrorState` takes `kind: ErrorStateKind::NotFound` for a missing page. It defaults the title to
  "Page not found", the description to "This page does not exist or has moved." and the artwork to
  the `file-question-mark` icon; `title`, `description` and `home_label` localize them. The new
  `home_href` and `home_label` props add a primary link home before `actions` for any kind, and
  unsafe URLs add nothing. `title` now has a default, so a not-found state needs none.
- `SiteFooterGroup` renders a titled list of footer links from `links: Vec<SiteFooterLink>` or `li`
  children, with `heading_level` for the title. `SiteFooter` takes a `colophon` for the copyright
  and credit line, which opens the bottom row before `legal`. Their markup matches
  `@santi020k/lumen-react`.

### Changed

- Include `native_svg_palette: None` in full `LumenThemeProps` struct literals unless supplying
  a custom palette. RSX calls can omit the new field.

- The theme fonts are opt-in. `LUMEN_CSS` no longer embeds their `@font-face` rules, and text
  falls back to the system font. The new `fonts` feature adds them as `LUMEN_FONTS_CSS`, which
  `LumenStyles` renders in a second `<style>` element. Dioxus Native needs it to draw Inter,
  Manrope, Bricolage Grotesque, Montserrat and Geist. The stylesheet every app embeds falls from
  1.70 MB in 6.2 to 0.68 MB. With `fonts` it is 1.36 MB, because each face is now declared once;
  6.2 repeated the base Inter faces for Studio and Voltage.
- The published crate leaves out `tests/` and `examples/`, about 1.9 MB uncompressed. Run the
  gallery examples from a checkout of the repository.
- A `DataTable` rendered from columns now sets `aria-busy` on its table, leaving the loading
  announcement outside the busy region. Update selectors that inspected the wrapper.

### Fixed

- In browsers and webviews, `Table` remeasures its scroll cue when a child updates rows or
  replaces the table. Disabling the cue stops observation.
- Astro pages leave Dioxus comboboxes, amount fields and table scroll cues under Dioxus control.

## 6.2.0

### Added

- `Hero`, `PageHeader` and `SectionHeader` titles take the active preset's typography, and their
  stable `data-slot` hooks match the web adapters. `Hero` wraps long action labels and reads
  `--ui-hero-title-size`, `--ui-hero-title-measure`, `--ui-hero-padding-block` and `--ui-hero-gap`
  (`assets/lumen.css`).

### Fixed

- `Switch` mirrors its thumb in right-to-left layouts, including the checked state of the
  `role="switch"` button that `lumen-dioxus` renders: the off position starts on the right and the
  thumb moves left when checked.
- Phone validation and formatting use the libphonenumber-js 1.13.18 metadata.

## 6.1.0

### Fixed

- `Parallax` drops its `zoom` under `prefers-reduced-motion: reduce` and inside
  `data-ui-motion="reduce"`, so resting media shows whole instead of cropped (`assets/lumen.css`).

## 6.0.0

The first stable release, part of Lumen 6. It is versioned 6.0.0 rather than 1.0.0 so the crate
shares the Lumen major version; no earlier version was published to crates.io.

### Added

- Tables: `TableLayout::Condensed`, `TableProps.sticky_header` and `TableProps.scroll_cue`
  (`TableScrollCue`, from `bool`, `&str` or `String`), which wraps the table in a keyboard scroll
  region with a hint shown while it overflows; renderers that don't report element sizes keep the hint
  hidden. The hint re-measures after every render, so rows or columns that arrive through props
  update it. Records and condensed tables respond to the table's width (48rem), not the viewport.
  `TableRecordSlot`, `resolve_table_record_slots`, `table_cell_class` and `table_header_class` place
  columns in stacked record cards.
- `DataTable` takes `layout`, `sticky_header`, `loading`, `loading_label`, `loading_rows` (default 3,
  at most 100) and `empty`. `DataTableColumn` gains `.record(slot)` and `.secondary()`; a narrow
  table repeats secondary values under the title. Placeholder and empty rows are never selected,
  sorted or counted. A sortable header cycles ascending, descending, then the original order
  (`cycle_data_table_sorting`); with `multi_sort` it toggles between ascending and descending.
  `DataTableView` gives its tables a sticky header by default and sets `data-ui-density="compact"`
  for compact density; tables nested in their cells or details keep their own defaults. A sticky
  header makes the table frame a focusable region named "Table" unless authored attributes say
  otherwise. The loading `role="status"` is always rendered and filled only while loading, so
  screen readers announce loading that starts after the table renders.
- `AvatarSize` and `AvatarProps.size`, `BadgeVariant::Info` and `BadgeProps.dot`, and
  `ProgressProps.show_value` and `value_label`.

- `SiteHeader` takes `collapse: SiteHeaderCollapse::Sheet` to open its navigation and actions below
  40rem in an off-canvas native popover sheet, with a close button named by `close_label`. On web and
  desktop a script mirrors `data-state` and `aria-expanded`, manages focus, and closes the sheet
  after a link click, when focus leaves it, or when the header widens. `Panel` stays the default.
- `DialogForm`, an async form inside `Dialog` or `AlertDialog`. While its request runs, Escape,
  outside clicks and `DialogClose` can't close the dialog (`data-dismiss-locked`). Returned errors
  fill `ErrorSummary` and move focus, failures show `failure_message`, and success closes the dialog
  and calls `on_success`. `render` exposes `{ errors, pending, submit }`.
- `SearchDialog` and `SearchDialogTrigger`, with `use_search_dialog`, `SearchResult`,
  `SearchDialogFuture`, `SearchDialogLabels` and `SearchDialogStatus`: a modal site search fed by an
  async provider, with stale-request cancellation, http(s) and relative result links, a live status
  with retry, arrow-key navigation, Enter to follow the first result, and Ctrl+K or ⌘K on web and
  desktop.
- `InlineEdit` with `InlineEditLabels` and a cancelable `InlineEditChangeDetail`: trimmed saves with
  required, max length and pattern checks, `data-error-*` message overrides, and the focus moves and
  polite announcements of lumen-react. On Dioxus Native, `pattern` is not checked and focus does not
  move.
- `ChartSeriesDash` and `ChartSeries::with_dash` for explicit solid, dashed, or dotted LineChart
  and ComboChart strokes. Constructors retain automatic patterns; direct `ChartSeries` struct
  literals now need `dash: None` (or an explicit pattern).
- Match compact 22px chart-label measurement, culling, and gutter caps across BarChart, LineChart,
  RangeChart, ScatterChart, and ComboChart. Line-only combo charts now share measured margins
  and formatter-aware category geometry without drawing placeholder bars.

- Generated Native SVG paints for `BarChart`, `PieChart`, and `Sparkline`, automatically following
  nested and changing `LumenTheme` schemes/presets. Web/SSR styling remains unchanged; custom CSS
  palettes, other SVG families, and renderer focus/pointer/overlay limitations remain documented.

- Locale-aware number rendering and accessible long readings for `FormattedNumber`,
  `ImageComparison`, and `MediaViewport`, including regional grouping, currency placement,
  Unicode numbering systems, plural units, and compact notation. Pure-Rust ICU4X and generated
  Unicode CLDR 49 data work across web, webviews, SSR, and Native. Experimental formatting APIs
  are pinned internally; Rust 1.88 and the default English formatting contract are unchanged.

- `SectionHeaderSize::Sm` for compact card headings without changing heading levels, and
  `DataTableColumn::numeric(bool)` plus the native Table `data-numeric` cell contract for
  numeric presentation independent of sorting.
- Align BarChart's default SVG frame with LineChart at 640 × 240, and expose validated `width`
  and `height` props on BarChart, RangeChart, and ComboChart. Range and combo retain 640 × 320
  defaults. Pass `width: 480.0` to preserve earlier bar-chart proportions.

- Every component in the Lumen web catalog, rendering the same markup as `@santi020k/lumen-react`,
  with interactions implemented in Rust for web, desktop, mobile, and Dioxus Native.
- The AI surfaces `Reasoning`, `MessageActions`, and `PromptSuggestions`, with
  `resolve_reasoning_open`, `next_message_feedback`, and `normalize_prompt_suggestions` exposing
  the rules they share with Lumen core. `PromptSuggestions` fills its `target` composer on web and
  desktop; on Dioxus Native, set the composer value from `on_suggestion_select`.
- A responsive `Sidebar`: `collapse: SidebarCollapse::Sheet` keeps it in the page flow from 48rem
  and turns it into a native popover sheet below that width, which the new `SidebarTrigger` opens
  and closes through the Popover API with no script. The sheet needs an `id` for the trigger to
  target. Dioxus Native has no Popover API, so keep `collapse` at `None` there.
- `Sheet` takes `side: SheetSide::Start` to dock and slide in from the inline start;
  `SheetSide::End` stays the default. `SheetProps` is now its own struct.
- `LumenTheme` with `LumenScheme` and `LumenPreset` for color schemes and appearance presets on any
  renderer.
- `LumenPreset::Studio`, a dense and quiet preset for pro tools: pure grays with ink actions and one
  blue for selection, links, focus, and the first chart series; 4, 6, and 8px radii with flat
  bordered surfaces; and 32px controls with 13px control text on fine pointers.
- `LumenPreset::Aura`, a bright preset for AI products and developer tools: a violet-to-blue
  gradient on primary buttons, checked switches, progress bars, and other large brand fills;
  brand-tinted glow elevation; Geist type; and 8, 12, and 20px radii. The gradient is a plain
  three-stop `linear-gradient` layered over the solid brand color, so Dioxus Native draws it too, and
  any renderer that can't shows the solid fill.
- The complete Lucide icon catalog as constants in `icons::lucide`, runtime name resolution with
  `icons::icon`, and Font Awesome Free brand icons behind the `brand-icons` feature.
- An `icon-names` default feature for runtime icon names; turn it off to link only the icon
  constants an app uses.
- Public building blocks: `hooks::{use_unique_id, use_id_or, use_controllable}` with
  `Controllable::select` for picks that confirm the current value,
  `overlay::{DismissLayer, is_escape, focus_element, wrap_index}`, and `time::sleep`.
- Desktop, web, and server-rendering examples beside the Dioxus Native gallery.
- Bundled `FONT_NOTICES.md` and `THIRD_PARTY_NOTICES.md` for the embedded fonts and icon artwork.
- A Dioxus tab with a compiled example on every component page of the documentation site, and a
  Dioxus framework guide.

### Changed

- A loading `Button` stays focusable: it renders `aria-disabled` and `aria-busy` instead of the native
  `disabled` attribute and ignores clicks until loading ends, matching lumen-react.
- `BarChart`, `ComboChart`, `RangeChart`, `ScatterChart`, and `CalendarHeatmap` name their plot region
  from the `aria-label` attribute, then `heading`, then `labels.chart_data`, like `LineChart`.
- Public enums that can gain variants, such as `ButtonVariant`, `BadgeVariant`, `CardVariant`,
  `Glass`, and `LumenPreset`, are `#[non_exhaustive]`; add a wildcard arm when matching on them.
  Closed pairs such as `Orientation` and sort directions stay exhaustive.
- Toast actions own their handler (`ToastActionHandler`), so an action still runs after the
  component that created the toast unmounts.
- `ToggleProps` is now `CheckboxProps`, with `SwitchProps` as an alias, so `ToggleProps` belongs to
  the `Toggle` component.
- `CardVariant::Glass` is removed; use the Card `glass` prop.
- Generated ids now look like `lumen-uid-<n>`; pass `id` to control them.
- `Input`, `Textarea`, `Checkbox`, and `Switch` inside an invalid `Field` merge your own
  `aria_describedby` with the error id instead of rendering the attribute twice.
- The minimum supported Rust version is 1.88.
- Number columns in `DataTable` sort cells that are not numbers after every number, in both
  directions, and carousel arrow keys pressed inside a slide are left to the slide.
- The crate license is `MIT AND ISC AND OFL-1.1 AND CC-BY-4.0 AND Unicode-3.0`, covering locale data, the embedded fonts and the
  bundled icon artwork.
- Charts follow the Lumen 6 axes: value domains round to nice ticks, category labels are centred,
  and the plot leaves room for edge labels and point markers. Automatic tick and histogram boundary
  labels use en-US grouping (`1,000`) and switch the whole axis to compact notation (`15K`) when
  labels get long; pass `format_value` or `format_boundary` for another locale or style.
- Comparison, bullet, and box plots use the same readable tick engine. Automatic bounds round
  outward; explicit domains and observations stay exact, with labels positioned on the numeric scale.
- Chart ticks remain within exact explicit bounds even for narrow ranges at large offsets, with
  endpoint fallback when floating-point precision cannot represent a distinct tick sequence.
- `FilterBar` removable chips show an `x` icon instead of a `×` character.
- `Transfer` renders its empty-list message as markup from the new `empty_label` prop (default
  `No items`) instead of stylesheet text, so the message can be translated and assistive
  technology reads it.
- `CalendarHeatmap` names each month once on its axis instead of printing a date every fourth week.
  Names follow the chart's `lang` and default to English; pass `month_labels` to supply your own.
- A `Tree` branch with `aria-expanded="false"` hides its `role="group"` children, so the app's
  click and key handlers own the expanded state.

### Fixed

- Keep the generated `ThemeBuilder` `brand` color readable as text, as Lumen core does. It keeps
  its hue and saturation and moves its lightness until it reaches 4.5:1 on `canvas`, `surface`,
  `surface-muted` and `brand-soft`, so hue 264 in the dark scheme gives `264 88% 70%` instead of
  `264 88% 60%`.

- `Avatar` without `src` names itself from a non-empty `alt` with `role="img"` and `aria-label`,
  matching `lumen-react`.
- `Avatar` renders no empty fallback element when only children are given, matching
  `lumen-react`, so initials passed as children are centered.
- Stacked `layout="records"` table rows wrap their cells instead of using a fixed grid: a long value
  such as an email address takes its own line instead of breaking mid-word, and `100%` stays whole.
  `ui-table__cell--actions` places row actions at the end of the record's first line.
- Give every component root in `assets/lumen.css` the theme font. 89 roots, including `Stat`,
  `DataTable`, the charts and the layout primitives, set no font, so without a `body` font they
  rendered in the browser's default font. Parts still inherit and code keeps its mono font.
- Size `Anchor` index numbers and descriptions at 0.75rem and round the `WorldMap` hover label
  with the theme's `--ui-radius`. Both rules read `--ui-text-xs` and `--ui-radius-md`, which Lumen
  never defined, so the meta text took the link size and the label had square corners.
- Cancel stale `ReorderableList` interactions when item identities change, preserving newly added
  entries instead of emitting an outdated list when an item is dropped.
- Cancel pending and active reorder interactions when the grabbed item becomes disabled, and ignore
  delayed row measurements from an earlier drag session.
- Move `ReorderableList` rows instead of rebuilding them when the order changes, so a focused drag
  handle keeps focus. Each keyed row sat inside a wrapper without a key, so every reorder replaced
  the moved rows and their handles.
- Format numbers in an explicit `-u-nu-` numbering system with that system's own decimal, group,
  and sign symbols, as `Intl` does. ICU4X has no symbols for most such pairs, so `en-u-nu-arab`
  showed `١,٢٣٤.٥` instead of `١٬٢٣٤٫٥`.
- Join Japanese and Chinese long currency readings without a space (`1,235円`). The currency
  pattern was always read from the root locale.

## 0.1.0

The experimental first wave: buttons, cards, badges, alerts, progress, spinners, avatars,
separators, form basics, checkboxes, switches, and tabs.
