# Feature Roadmap

This roadmap turns the competitor research into Lumen work items. Astro remains the reference
surface; React and Web Components expose the same class and data contracts.

## Implemented Foundations

- AI discovery: `llms.txt` and `docs/ai-usage.md` point agents at the package map, catalog, styling
  contract, and setup rules.
- Registry manifest: `registry/lumen.registry.json` describes components, recipes, docs, tokens, and
  the runtime files each item relies on. `lumen add` installs component wrappers and recipe starters;
  the runtime stays a package import.
- Registry API and CLI: `@santi020k/lumen/registry` exports typed recipe metadata, and the `lumen`
  binary can list registry items, show recipe contents, print install commands, add recipe starter
  files, and generate component wrappers with `lumen add <item>`. Add supports `--target astro`,
  `--target react`, and `--target elements` for component wrappers and bundled recipe starters;
  `--dry-run`, `--cwd`,
  conflict-safe skips, `--force`, `--fail-on-conflict`, and `--merge` for deterministic
  conflict-aware installs; and alternate local, remote, and token-authenticated private manifests
  with `--registry` when items provide inline `{ path, source }` file entries.
- Per-component registry: component entries are addressable by canonical and kebab-case names, with
  target-aware local wrapper files, manifest-backed package metadata, and docs guidance for
  `lumen add <component> --target <framework>`.
- Bundled recipe parity: scheduler, data collections, advanced fields, theme builder, and rich text
  starter recipes now generate Astro, React, or Elements files with `lumen add <recipe> --target
<framework>`.
- Product template gallery: analytics, SaaS admin, commerce, project workspace, and
  authentication/onboarding families have live responsive previews plus installable Astro, React,
  and Elements recipes with shared token-based styling.
- Scheduling surfaces: `Schedule` and `Agenda`.
- Advanced data surfaces: `DataTable`, `Tree`, `TreeGrid`, and `VirtualList`.
- Data visualization: shared categorical, numeric, and time scales; line/area, grouped/stacked bar,
  pie/donut, scatter/bubble, heatmap, range, and combo geometry; deterministic reduction and live
  windows; generated visualization tokens; accessible summaries and fallback data; and web,
  React Native, SwiftUI, and Compose surfaces without a required charting
  runtime dependency. See
  [Observatory's consumer implementation learnings](archive/consumer-chart-implementation-learnings.md)
  for product-level feedback and possible follow-up improvements.
- Theme tooling surface: `ThemeBuilder`.
- Rich text composition surface: `RichTextEditor`.
- Advanced fields: `Autocomplete`, `NumberField`, `SearchField`, `TimeField`, `DateRangePicker`,
  `ColorPicker`, `InputOTP`, `Select`, and `TagGroup`.
- Runtime hooks: `Schedule` emits `ui:schedule-change`, `VirtualList` emits
  `ui:virtual-list-range`, `ThemeBuilder` emits `ui:theme-export`, `RichTextEditor` emits
  `ui:editor-command`, `TagGroup` emits `ui:tag-remove`, forms emit `ui:validate`,
  `ui:invalid`, and `ui:valid`, DataTable emits `ui:data-table-selection-change`, and Toast
  expose `ui:toast`, `ui:toast-update`, `ui:toast-dismiss`, and `ui:toast-action`.
- Shared behavior helpers: `@santi020k/lumen-core` exports schedule slot/recurrence/persistence
  and resize helpers, saved data-view serialization/filter/sort/pagination/persistence helpers,
  virtual range math, pinned-column and selection helpers, server request adapters, schedule conflict
  helpers, and theme CSS import/export plus contrast scoring and palette tuning helpers.
- Astro behavior hardening: `Select`, `Resizable`, `InputOTP`, `Calendar`, `DataTable`,
  `DateRangePicker`, `ContextMenu`, form validation, and Toast now has runtime-backed
  behavior, with idempotent binding for global listeners.
- Astro component consistency: the catalog uses `resolveLumenAstroProps`, the v1 glass API is
  consistent across framework adapters, and the C1-C7 audit fixes are resolved except for the
  documented follow-up polish items.
- Documentation surface: component pages include docs search, keyboard interaction notes, runtime
  event tables, and an exhaustive typed per-component API reference. Adding a component without an
  API entry now fails type-checking.
- React behavior hooks: `useDialog`, `usePopover`, `useDropdownMenu`, `useTabs`, `useSelect`,
  `useContextMenu`, `useFormValidation`, `useCalendar`, `useInputOTP`, `useDateRangePicker`,
  `useRichTextEditor`, `useSchedule`, `useResizable`, `useToast`, and `useTooltip` expose the main
  behavior contracts for React apps.
- Rich-text adapter guidance: `docs/ai-usage.md` documents the event-bridge pattern for Tiptap,
  ProseMirror, Lexical, or Markdown engines without adding a heavy editor runtime to Lumen.
- Catalog-wide visual regression: every documented component page is derived from the shared
  catalog and captured in light and dark themes, with additional interactive-state scenarios.
- Cross-framework conformance: CI checks the shared root class and behavior data-attribute
  contracts across Astro, React, and Elements.
- Runtime budgets: CI tracks raw and gzip budgets for the Astro controller chunks, shared CSS,
  React components and hooks, and Elements controller.
- Version 1 compatibility cleanup: `ui:data-table-selection-change` is the only DataTable selection
  event, and glass-aware surfaces use the `glass` prop or attribute across all adapters.
- Sibling application navigation and clipboard contracts: `Progress` supports hydrated updates,
  `Anchor` supports rich items plus accessible deterministic scroll state, `Item` supports semantic
  hosts, and `CopyButton` copies arbitrary values or referenced content with event and Toast
  feedback across Astro, React, and Elements.

## Competitive workflow expansion

Lumen 5.3 connected configuration, native starter paths, paired theme interchange, reviewed record
editing, AI conversations, collection movement and adaptive overlay recipes. See
[entry points, contracts and recovery](archive/competitive-improvements.md) and
[complete React workbenches](workbench-recipes.md). These additions retain the existing primitives
and application-owned persistence; production adoption is still unmeasured.

## Consumer-driven improvements

See [consumer UI recipes](consumer-ui-recipes.md) for the static React icon entrypoint, opt-in
responsive record tables across web adapters, and React Native sheet composition controls.
Editor layouts, whole-unit amount fields, and asynchronous workflows remain consumer recipes.

## Lumen 4

Lumen 4 shipped versioned migration previews, verified RTL keyboard navigation across web adapters,
and [VirtualList data mode](virtual-list-data.md). The
[v4 readiness record](archive/lumen-4-readiness.md) is archived with its release evidence.

## Lumen 5

Lumen 5 shipped modular delivery within the existing packages, editable recipes, consumer
regression fixes, and measured route-level CSS and JavaScript costs. The
[Lumen 5 plan](archive/lumen-5-plan.md) is archived with its measurements and acceptance record.

## Open backlog

This section is the single list of open work. Add new items here instead of creating a new
top-level backlog file. Each item links to the archived record that holds its original evidence
and acceptance criteria. Remove an item once its acceptance work has landed.

### V6 rendered design follow-up

The composition passes and default-foundation redesign implement curated visual directions, role-based materials, independent
button tone, adaptive chart labels, compact preview controls, and illustrated editorial recipes
with realistic empty/loading/offline states. See the [v6 audit record](releases/v6.0.0.md#rendered-design-audit)
for captured browser/native evidence and its limits.

- **P1: Complete native host coverage.** SwiftUI and Compose have current-source simulator
  captures for tone/hierarchy, light/dark, disabled/loading, and enlarged text from before the
  new default palette/font. Refresh that matrix against the new foundation. React Native's
  current source compiles, but the available Expo Go host remains blocked at its opening prompt;
  ArkUI has an SDK 24 compile probe and a repository consumer harness, but no phone runtime
  evidence. Complete those captures on accessible hosts, and verify icon-only
  labels with platform assistive technology. Screenshot inspection is not screen-reader acceptance.
- **P2: Broaden native visual themes.** The initial native tone matrix uses Lumen's light/dark
  palette. Extend it to Paper, Voltage, Signal, Studio, Aura and consumer overrides before claiming visual
  acceptance across every native theme.

The product templates now use domain table labels, balanced supporting panels and aligned mobile
summaries. The editorial template reserves its largest type for the cover. Collection and methods
headings share a smaller scale, and the article grid adapts to its container. The enlarged-text
and heading regression cases await the release validation gate.

The December 3 completion pass adds readable, horizontally scrollable chart plots on narrow
surfaces, data-driven Elements records tables, explicit Line/Combo dash rendering, and bare Pie
presentation. Chart and records examples are captured at mobile and desktop sizes. Their authored
regression suites remain deferred to the release validation gate.

The Astro starter follow-ups now cover submit-press validation timing, one-copy SplitText content,
block-code backgrounds, delayed ScrollProgress visibility, stable initially visible RevealGroup
children, nested santi020k palettes, grid legends, tablet Hero stacking, font-stable number reels,
and blog tag list semantics. Compact Card remains a density option; choose an explicit horizontal
composition when needed. Toast can disable its own announcement for a host-owned live region.

### ArkUI graduation

The ArkUI pilot has source coverage for all 120 incoming phone/tablet components, the shared icon
catalog, five bundled font families, and generated examples shared by documentation and the
[native consumer harness](../apps/playground-arkui/README.md). Its initial 6.0.0 release was
published to ohpm by hand. Keep pilot maturity until the
[HarmonyOS graduation requirements](harmonyos.md#native-arkui-adapter-pilot) are met:

- **P1: Verify the final integrated revision natively and on a phone.** Retain HAR/HAP build evidence,
  then record rendering, interaction, screen-reader, font-scale and light/dark results. The official
  phone-image installer is region-blocked on the current machine; no runtime pass is claimed.
- **P1: Automate ohpm releases.** Verify public resolution of the manually submitted 6.0.0 HAR. The public registry returned HTTP 404 on December 10. Later
  releases need a GitHub release workflow on a licensed HarmonyOS SDK runner, which isn't set up and
  whose licensing is unverified, with exact-revision evidence and immutable artifact verification
  before each publication.

### Docs site content

- **P2: Publish the scheduled blog drafts.** Four posts in `apps/docs/src/data/blog.ts` are drafts
  planned for 2026-12-10, 2027-01-14, 2027-02-11, and 2027-03-11. Before removing each `draft`
  flag, confirm the Lumen 6 packages, Figma library, and plugin claims match what has shipped, and
  that every linked route is live. Known gaps: "Six themes, one set of roles" leaves out Aura,
  the seventh named theme, and its cover and `coverAlt` still show the retired Field and Clay
  themes. "From Figma to code without a second palette" lists Field, Clay and Kinjar as Figma modes.

### Rust and Dioxus

`lumen-dioxus` 6 covers the complete component catalog and publishes to crates.io through the
[release runbook](dioxus-release.md). The remaining Dioxus Native gaps are listed in the
[crate README](../packages/dioxus/README.md#dioxus-native-support).

Renderer-independent number localization is included in the
[v6 platform changes](releases/v6.0.0.md#platform-gap-reductions).

- **P1: Verify Dioxus Native's default renderer.** Run the gallery example on macOS with Vello GPU
  and decide whether glass surfaces need the Skia renderer by default.
- **P1: Move to Dioxus 0.8 when it is stable.** Its Blitz draws tab lists, checkbox marks, and
  switch thumbs that Dioxus Native 0.7 misses. This is a breaking crate change, so it ships with the
  next Lumen major.
- **P2: Native checkbox and switch.** Return `Checkbox` and `Switch` to `<input>` elements and drop
  the generated `[aria-checked]` aliases once Blitz supports `appearance: none`.
- **P1: Complete SVG color support on Dioxus Native.** BarChart, PieChart, and Sparkline now
  embed generated theme paints in isolated SVG images. Extend this to the remaining SVG charts
  and resolve contextual icon colors without losing button contrast or custom palettes, or adopt
  a Blitz release that styles inline SVG. SVG marks still lack pointer targets.
- **P2: Native focus and pointer events.** Move DOM focus, hover, scroll, and drag sizing to the
  real events once Blitz reports mounted, pointer, and scroll events.
- **P2: Blitz visual regression check.** Turn the Chrome and Blitz screenshot comparison of the
  gallery into a CI check with a per-component threshold.
- **P2: More GPUI widgets.** Port `MessageActions`, `PromptSuggestions`, and `SourceCitation` from
  the Dioxus AI set to both `lumen-gpui` and `lumen-gpui-ce`, keeping their shared
  `src/ai/state.rs` identical.

### Consumer adoption tooling

Carried from the [Lumen 4.2 consumer upgrade findings](archive/lumen-4.2-consumer-upgrade-findings.md).
Re-check each one against the current CLI before starting work.

- **P1: Release-map-aware rollout.** `lumen rollout` and `lumen migrate --dry-run` should read the
  release manifest so companions on a different minor or patch version do not report false
  mismatches or downgrade newer compatible packages.
- **P2: Verify the transitive umbrella.** `lumen audit-consumer` should compare the resolved graph
  with the release manifest and suggest the smallest package-manager-specific update.
- **P2: Recognize critical CSS imports.** Consumer audits should follow CSS import chains and
  accept `styles/critical.css`, reporting only components that fall outside its coverage.

### Native components

Carried from the [native consumer backlog](archive/native-consumer-backlog-v4.md). Items marked
Recipe need examples and interaction tests, not a new primitive.

#### Open: API work

- [SwiftUI semantic icon tones in status labels](archive/native-consumer-backlog-v4.md#swiftui-semantic-icon-tones-in-status-labels): Icon accepts explicit Color and inherits button content color, but has no public semantic-tone initializer. Tone resolution and combined noninteractive status examples remain.
- [SwiftUI share-button width and resolved-label contract](archive/native-consumer-backlog-v4.md#swiftui-share-button-width-and-resolved-label-contract): ShareButton has custom-label initializers and localized-key convenience labels, but no explicit full-width/alignment or LumenTextContent convenience contract. System sharing stays host-owned.
- [SwiftUI divider orientation and contrast contract](archive/native-consumer-backlog-v4.md#swiftui-divider-orientation-and-contrast-contract): Horizontal and vertical orientation are implemented. Semantic media-contrast examples remain; retain native system-menu dividers.
- [SwiftUI transient status actions and resolved localization](archive/native-consumer-backlog-v4.md#swiftui-transient-status-actions-and-resolved-localization): Toast accepts resolved content and a resolved dismiss label. Multi-action ownership recipes and mounted announcement acceptance remain.
- [SwiftUI compact selected date tiles](archive/native-consumer-backlog-v4.md#swiftui-compact-selected-date-tiles): No dedicated compact selection-tile contract was identified. First validate a composition with current primitives, selected traits, directional padding, and a 44-point target before adding a new primitive.
- [SwiftUI section-header leading content and verbatim titles](archive/native-consumer-backlog-v4.md#swiftui-section-header-leading-content-and-verbatim-titles): Resolved title/subtitle and decorative leading slots are implemented. Intrinsic-fit action layout and grouped heading accessibility acceptance remain.
- [SwiftUI grouped list-card composition and selectable row semantics](archive/native-consumer-backlog-v4.md#swiftui-grouped-list-card-composition-and-selectable-row-semantics): ListRow and Card exist separately; no dedicated grouped list-card/header/footer/selected-row contract was identified. Evaluate a public composition first, preserving native activation and context menus.

DateField, EmptyState, ErrorState, IconButton, Toast and SectionHeader accept runtime-resolved
`LumenTextContent` while retaining localized-key conveniences. TextField and Textarea expose optional
validation-only grapheme limits and host-formatted counters; they never truncate binding or marked
text. Divider supports both orientations. Source regression coverage is written; native baseline
generation and mounted acceptance belong to the combined release revision.

#### Partial: remaining acceptance work

- [SwiftUI compact button hit targets](archive/native-consumer-backlog-v4.md#swiftui-compact-button-hit-targets): Expanded semantic-frame, adjacent-target, selected-action, and adaptive composition acceptance remain.
- [SwiftUI slider gesture and composition contract](archive/native-consumer-backlog-v4.md#swiftui-slider-gesture-and-composition-contract): The binding and bounds are still Double; generic floating-point support and the complete gesture/undo example remain.
- [SwiftUI button loading accessibility content](archive/native-consumer-backlog-v4.md#swiftui-button-loading-accessibility-content): Loading still couples disabling and the built-in spinner; independently configurable busy presentation and rendered locale assertions remain.
- [SwiftUI accent-derived theme bridge](archive/native-consumer-backlog-v4.md#swiftui-accent-derived-theme-bridge): A coherent derived-accent recipe with contrast verification remains.
- [SwiftUI selection-control rich option content](archive/native-consumer-backlog-v4.md#swiftui-selection-control-rich-option-content): Rich option labels/values and adaptive layouts need an intentional contract; the many nested-card recipes need separate acceptance.
- [SwiftUI badge accessory and verbatim content](archive/native-consumer-backlog-v4.md#swiftui-badge-accessory-and-verbatim-content): Accessory/chip APIs and parent-owned count semantics examples remain.
- [Native spinner color in nested actions](archive/native-consumer-backlog-v4.md#native-spinner-color-in-nested-actions): Standalone defaults remain brand. Size, parent-owned announcement, nested-theme, and rendered cross-adapter acceptance remain.
- [SwiftUI icon-only menu labels on macOS](archive/native-consumer-backlog-v4.md#swiftui-icon-only-menu-labels-on-macos): A direct accessible-name parameter and rendered macOS locale/disabled tests remain.
- [SwiftUI system-container boundary guidance](archive/native-consumer-backlog-v4.md#swiftui-system-container-boundary-guidance): Complete per-container rendered and semantic regression coverage remains.
- [SwiftUI phone-input in-app localization](archive/native-consumer-backlog-v4.md#swiftui-phone-input-in-app-localization): Document the in-app locale bridge and verify mounted updates and opposite-locale behavior.
- [Native status-bar message reflow](archive/native-consumer-backlog-v4.md#native-status-bar-message-reflow): Keep task lifecycle host-owned.
- [SwiftUI skeleton theme inheritance and media composition](archive/native-consumer-backlog-v4.md#swiftui-skeleton-theme-inheritance-and-media-composition): Add branded placeholder grids, one parent announcement, circle geometry regression coverage, and media-boundary examples.
- [Compose sheet locale and form presentation](archive/native-consumer-backlog-v4.md#compose-sheet-locale-and-form-presentation): Caller locale propagation and opposite-locale rendered fixtures remain to verify.

#### Core present: verification remains

- [SwiftUI semantic button roles](archive/native-consumer-backlog-v4.md#swiftui-semantic-button-roles): Remaining acceptance work is role-specific interaction coverage and the complete native-treatment recipe.
- [SwiftUI picker rich label and current-value content](archive/native-consumer-backlog-v4.md#swiftui-picker-rich-label-and-current-value-content): PickerLabelTests covers selected-label layout; the full opposite-locale and interaction matrix is not established by that test.
- [SwiftUI icon-button loading state](archive/native-consumer-backlog-v4.md#swiftui-icon-button-loading-state): The README documents the transition; the requested compact native interaction and semantic-frame fixtures remain.
- [Compose disabled quiet-button background](archive/native-consumer-backlog-v4.md#compose-disabled-quiet-button-background): Representative long-label rendered and consumer acceptance remain unverified here.
- [SwiftUI compact stat density](archive/native-consumer-backlog-v4.md#swiftui-compact-stat-density): Complete the requested two-stat 360-point and localized-value rendering matrix.

#### Recipe: examples and interaction tests

- [SwiftUI pinned browser surfaces with independent controls](archive/native-consumer-backlog-v4.md#swiftui-pinned-browser-surfaces-with-independent-controls): Add the pinned opaque-bar recipe with directional insets, independent control semantics, scrolling geometry, and material-boundary guidance.
- [SwiftUI disclosure and nested-action ownership](archive/native-consumer-backlog-v4.md#swiftui-disclosure-and-nested-action-ownership): Add deterministic nested-action examples, collapsed/expanded focus assertions, and single-owner activation guidance.
- [SwiftUI informational card migration boundaries](archive/native-consumer-backlog-v4.md#swiftui-informational-card-migration-boundaries): Add before/after informational-card examples and ensure descriptions, summaries, and nearby actions stay consumer-owned.
- [SwiftUI sheet cards and scroll-to-action reachability](archive/native-consumer-backlog-v4.md#swiftui-sheet-cards-and-scroll-to-action-reachability): Add nested-card reachability fixtures above safe-area actions, asserting visible/hittable controls rather than presence alone.
- [SwiftUI membership information cards and selection boundaries](archive/native-consumer-backlog-v4.md#swiftui-membership-information-cards-and-selection-boundaries): Add the requested membership example and selection/large-text interaction acceptance.
- [SwiftUI control-rich scheduling cards and nested action targets](archive/native-consumer-backlog-v4.md#swiftui-control-rich-scheduling-cards-and-nested-action-targets): Add the non-action scheduling card with independent target, focus-order, and narrow-width assertions.
- [SwiftUI result cards with independent score and picker controls](archive/native-consumer-backlog-v4.md#swiftui-result-cards-with-independent-score-and-picker-controls): Add the result/sorting example with separate score and picker actions, static headings, resolved text, and viewport coverage.
- [SwiftUI action cards with independent overlaid accessories](archive/native-consumer-backlog-v4.md#swiftui-action-cards-with-independent-overlaid-accessories): Add sibling-overlay examples and assertions that accessory activation never triggers the primary action.
- [SwiftUI zero-padding cards as grouped selection rows](archive/native-consumer-backlog-v4.md#swiftui-zero-padding-cards-as-grouped-selection-rows): Add grouped native-button rows with selected traits, separators, target sizes, and no parent action.
- [SwiftUI list-row inset ownership inside native lists](archive/native-consumer-backlog-v4.md#swiftui-list-row-inset-ownership-inside-native-lists): Add native List recipes that deliberately remove native row insets and preserve outer-button and secondary-control semantics.
- [SwiftUI responsive informational cards with a concise accessibility summary](archive/native-consumer-backlog-v4.md#swiftui-responsive-informational-cards-with-a-concise-accessibility-summary): Add horizontal/vertical non-action card examples with a caller-owned concise summary, one static focus stop, and independently reachable external actions.
- [SwiftUI non-action cards with nested controls in a partial sheet](archive/native-consumer-backlog-v4.md#swiftui-non-action-cards-with-nested-controls-in-a-partial-sheet): Verify that card-level modifiers do not mask child actions.
- [SwiftUI grouped cards above a persistent action bar](archive/native-consumer-backlog-v4.md#swiftui-grouped-cards-above-a-persistent-action-bar): Add grouped-card examples with score and copy/add actions above a safe-area bar, using exact token inspection and scroll-to-action assertions.
- [SwiftUI cards inside native navigation links](archive/native-consumer-backlog-v4.md#swiftui-cards-inside-native-navigation-links): Add navigation/context-menu fixtures, one semantic action, and accessible-size media-summary reflow.
- [SwiftUI grouped cards containing independent controls](archive/native-consumer-backlog-v4.md#swiftui-grouped-cards-containing-independent-controls): Add shared static-card helpers with independent choice and crop controls, preserving stable leaf identities, safe-area reachability, and token-density comparisons.
- [SwiftUI single-action selection cards inside a static group](archive/native-consumer-backlog-v4.md#swiftui-single-action-selection-cards-inside-a-static-group): Add a static parent with independently actionable child cards, explicit selected traits, cached/ready/disabled states, and deterministic generating fixtures.
- [SwiftUI action cards with sibling overlay controls](archive/native-consumer-backlog-v4.md#swiftui-action-cards-with-sibling-overlay-controls): Add enabled/capacity/over-capacity fixtures proving primary-action disabling does not disable useful sibling controls; assert separate identities and targets.
- [SwiftUI selection cards with directional consumer padding](archive/native-consumer-backlog-v4.md#swiftui-selection-cards-with-directional-consumer-padding): Document directional host insets and stable domain identities; evaluate a directional-inset API only if composition cannot satisfy the example.
- [SwiftUI non-action surfaces inside existing menu buttons](archive/native-consumer-backlog-v4.md#swiftui-non-action-surfaces-inside-existing-menu-buttons): Add resolved-name/value fixtures, one activation owner, and before/after density checks.

### Components that consumer projects build themselves

A survey of 22 santi020k consumer projects on 2026-11-30 found these components rebuilt locally
in several of them. The count in each item is how many projects build their own version. Check
each item against the current catalog before starting. When existing components can compose it,
apply the [recipe-or-component rule](../CONTRIBUTING.md#recipe-or-component) before adding a
component.

- **P2: React Native swipe card registration.** `LumenSwipeCard` is exported but not yet listed
  in `registry/native-components.json`, because its registration needs a device capture.
- **P2: Native bottom tab bar and navigation rail.** 4 projects. `LumenScreen`,
  `LumenAdaptiveModal`, and `LumenEntrance` now cover the scaffold, the adaptive modal, and entrance
  motion. Check what remains against the React Native collapsible navigation bar and the Compose
  adaptive navigation scaffold before adding anything.
- **P3: Follow-ups from the smaller web gaps.** `CharacterCount`, `PageNav`, `HeadingAnchor`,
  `RouteProgress`, `LoadMore`, `FormattedNumber`, `StatGroup`, segmented `Meter`, DataTable
  expandable records, and the form, captcha, changelog, and notification recipes now cover the
  original list. Native Timer, segmented Gauge, and detailed Kanban movement now have shared
  implementations; see [platform gap reductions](releases/v6.0.0.md#platform-gap-reductions).
- **P2: Check adoption of the components promoted from recipes.** On 2026-12-04 a survey of the
  local santi020k consumer projects found five that hand-build a site header with a modal mobile
  menu, which `SiteHeader collapse="sheet"` now covers. `SearchDialog` (no consumer outside Lumen's
  docs), `DialogForm` (one) and `InlineEdit` (none) were promoted on a maintainer
  decision before reaching the three-consumer bar in the
  [recipe-or-component rule](../CONTRIBUTING.md#recipe-or-component). Move those consumers to the
  components and recount before the next minor release.
- **P3: Native mappings for the promoted components.** `SearchDialog`, `DialogForm` and `InlineEdit`
  ship on the web adapters and Dioxus only. DialogForm maps to SwiftUI
  `.interactiveDismissDisabled(pending)` with `@FocusState`, Compose
  `DialogProperties(dismissOnBackPress = !pending, dismissOnClickOutside = !pending)`, and a React
  Native modal that ignores `onRequestClose` while pending. SearchDialog would add provider-backed
  results with cancellation and retry beside `LumenCommand`, through `.searchable` and the Material 3
  `SearchBar`. InlineEdit is a text field with a read and edit state. `SiteHeader` stays web-only.
- **P3: Move the docs site search to SearchDialog.** `GlobalDocsSearch` and `DocsSearch` still
  build their own ⌘K search. SearchDialog first needs a listbox mode with `aria-activedescendant`,
  an inline mode, grouped `/` quick commands, a minimum query length hint, a per-result meta line, a
  clear button, an icon-only trigger, `{query}` in the empty and failure copy, and ⌘K to close.

Web multi-sort parity, localized Kanban feedback, and installable changelog and notification
recipes are covered by the [v6 web interaction additions](releases/v6.0.0.md#web-sorting-feedback-and-recipe-starters).

### Release follow-ups

Carried from the 6.0 release review; check each against the current branch before starting.

- Confirm that docs.rs builds `lumen-gpui` and `lumen-gpui-ce` after the first publish, and add
  `[package.metadata.docs.rs]` settings if it doesn't.
- Add an MSRV check for `lumen-gpui-ce` in CI, as `dioxus.yml` does for `lumen-dioxus`.
  `lumen-gpui` stays without `rust-version` until `gpui-kit` settles its toolchain floor.
- Strip ANSI escapes and newlines from user-controlled values that the CLI prints in its
  instructions.
- Bound the output size of the MCP project and integration-diagnostics scanners.
- Narrow the `lumen audit-consumer` text signals: skip copies of Lumen's own CSS and bundles (such as
  in `public/`), scan `.scss`, `.less`, `.mdx`, `.vue`, `.svelte`, `.cjs`, `.mts` and `.cts`, rename
  the markup-and-script `scriptsOnly` option, and give the v6 help line its own entry instead of
  the `--dependencies` text.
- Let `<lumen-table scroll-cue>` keep framework-rendered children in place instead of moving them
  into the generated viewport. `<lumen-data-table>` also prepends its status `<span>` to authored
  children, which a hydrating framework may remove.
- Announce a DataTable that is already loading on its first render, and a `DataTableView` empty
  result: mount the `role="status"` region empty and fill its text afterwards (React, Elements and
  Dioxus).
- Re-measure the Dioxus table scroll cue when rows owned by a child component change without `Table`
  re-rendering, as the React cue does with its `MutationObserver`.
- Check in macOS Safari, where clicking a button doesn't focus it, that Escape closes the SiteHeader
  "Browse pages" panel and that cancelling a native share keeps focus on the share button. The
  WebKit product-workflow tests assume Chromium's click focus and fail locally on macOS. `ci.yml`
  runs that suite on Chromium only; the release canary also runs it on Linux WebKit.
- Confirm that the `phone-input` runtime chunk of `@santi020k/lumen-astro` (517 kB in 6.x) falls
  below Vite's 500 kB warning now that Lumen 7 loads flags on demand, and that the Astro starter
  build no longer warns.
- Check the [Claude directory review](claude-code-plugin.md#directory-publication) after the next
  stable release updates the Lumen UI mirror. Confirm that the hosted workflows clear the automated
  checks before announcing the plugin listing.

### Lumen 7 cleanup candidates

Breaking removals considered for 7.0.0 on `release/v7.0.0`. Each one needs a contract entry in
`registry/lumen-7-contract.json`, a migration section and, where it applies, a `lumen doctor` rule.

- Narrow the `@santi020k/lumen-react-hook-form` peer range from `^4.0.0 || ^5.0.0 || ^6.0.0` to
  `^7.0.0` when versions are prepared.

### Names agents guess

The [guess-the-API run](ai-efficiency.md#guess-the-api) found that models write shadcn/ui and Radix
names for Lumen React. `lumen_validate` now names the Lumen form of each. Decide which also
deserve a public alias or part, measured by whether the next benchmark round fetches fewer contracts:

- `TabsContent` as an alias of `TabsPanel`, guessed in 4 of 6 runs.
- `DialogDescription` as a part that sets the dialog's `aria-describedby`, guessed in 5 of 6.
- `TableHeader`, `TableBody` and `TableRow` as thin parts over the native elements, guessed in every
  run, if the native `<table>` contract keeps costing lookups.
- `IconButton` as a named `Button size="icon"` that requires `aria-label`, guessed in every run.

### Found by the Orbit benchmark round

The [18 December 2026 round](../examples/ai-benchmark/v7-round/README.md#results-18-december-2026)
left Lumen 7 short of the [acceptance bar](ai-efficiency.md#lumen-7-acceptance-bar) and found:

- `Alert` keeps the default bottom margin of a `<p>` child, the form `packages/react/AGENTS.md`
  recommends, so a banner has more space below its text than above. Reset the margins of the
  alert's direct children and keep the 0.25rem gap between them.
- `Icon` from the root of `@santi020k/lumen-react` can load icons by name, so a Vite build that
  imports it emits all 2,198 icons as lazy chunks (about 600 KB gzipped on disk). Point agents at
  `@santi020k/lumen-react/icons`, or keep the name loader out of the root `Icon`.
- Lumen agents made 16 model requests at about 80k of context against vanilla's 7 at 48k. Every
  Lumen agent searched icons, usually for a menu and an ellipsis, and read setup separately. Bundle the icons
  a contract's example uses into `lumen_get_components`, and measure whether one call can replace
  setup, contracts and icon searches.

### Lumen 7 consumer survey

On 2026-12-18 a survey of 32 sibling projects counted the UI they build themselves. The
[survey record](archive/lumen-7-consumer-survey.md) holds the evidence, paths and counts. Apply the
[recipe-or-component rule](../CONTRIBUTING.md#recipe-or-component) before adding a component.

The items planned for 7.0.0 shipped. After 7.0.0:

- **P1: SiteHeader and SiteFooter features, then adoption.** 24 projects hand-build the header and
  25 the footer.
  - SiteHeader needs:
    - submenu items;
    - a collapsed-menu slot that differs from the desktop nav;
    - `aria-current` matching;
    - a published header height;
    - closing on view-transition swaps;
    - a scrolled state.
  - SiteFooter's titled `SiteFooterGroup` and `colophon` slot shipped in Astro, React, Elements and
    Dioxus in 7.0.0, and the marketing-shell recipe uses them. What remains is moving the 25
    hand-built footers to them, and adding a `SiteFooterGroup` Lumen UI Library asset so the Figma
    plugin recognizes it.
- **P1: LanguageToggle link mode.** Add an `href` per locale with `hreflang`, `lang` and
  `aria-current`, plus a segmented variant. 10 projects build route links because
  `LumenLocaleOption` has no `href`.
- **P2: `WorkspacePanel` beyond the web.** 7.0.0 ships it for Astro, React, Elements and Dioxus.
  Map it to SwiftUI, Compose, React Native and ArkUI panel conventions or record why a platform
  keeps its own grouping, and add a Lumen UI Library asset so the Figma plugin recognizes it.
  Then move fenix's 59 hand-written panels to the component.
- **P2: Page recipes.**
  - `ErrorState kind="not-found"` shipped in Astro, React, Elements and Dioxus in 7.0.0, with
    default copy, an icon and a `homeHref` link. Move the 14 hand-built 404 pages to it. Add the
    kind to SwiftUI, Compose, React Native and ArkUI when an app needs it, and decide whether
    `lumen-error-state` should generate the default copy as well as the styling.
  - Promote the docs site's internal `LegalPage` to a `legal-page` recipe (11 projects).
- **P2: InstallCommand `managers` mode.** pnpm, npm, yarn and bun; add, dev and exec forms; one
  persisted choice per page. 8 projects build these tabs, and so does Lumen's docs.
- **P2: Web `Banner`.** A top banner that publishes its height for sticky headers, matching the
  native `banner`. 8 projects build one, four of them the same archive notice.
- **P2: Feedback and captcha.**
  - Port `captcha-field` to Astro and Elements (5 projects wire Turnstile by hand).
  - Add a `support-feedback` recipe for web and native that keeps submission in the application.
- **P2: Native settings kit** (6 apps).
  - SwiftUI and Compose `LumenScreen`.
  - A settings section with help and footer.
  - External-link and SwiftUI `NavigationLink` settings rows.
  - An about section with version and build.
  - A system value for `LumenColorScheme`.
- **P2: Section help.** A help action on `SectionHeader` with popover and inline modes, on web and
  native, and topics for Compose `LumenTooltip`. 4 projects build it.
- **P2: SearchDialog static JSON provider.** 4 projects write the same fetch-and-rank provider.
  This joins the docs search item above.
- **P2: React Native foundations.** `LumenStack`, safe-area insets from `LumenProvider`, heading
  text variants, and a native page header with a back action (kinjar, roadscore, komori).
- **P2: Recipe and bridge updates.**
  - The `auth-onboarding` recipe gets InputOTP, resend, OAuth and captcha slots (3 projects,
    6 sign-in flows).
  - The Tailwind bridge gets shadcn token names, so memudo and aaronmgz can drop their shadcn
    copies.
- **P2: Markdown adapter for `lumen-astro`.** Rehype output for Code, CodeTabs, Table and Callout,
  so Markdown sites stop writing private classes (website).
- **P3: Smaller survey items.**
  - Terminal segments and an agent replay recipe (pawl and quality fork 1,350 lines).
  - `TextRoll` slot content.
  - Editorial display headers.
  - Blog parts for `article-reading`.
  - Skeleton presets.
  - The fenix input gaps.
  - A diagnostics panel, haptics, and a macOS sidebar.
  - Widget templates.
  - A store download recipe.

### Lumen 7 native and Rust survey

On 2026-12-18 audits of the native apps, the Rust projects and Lumen's own native and Rust packages
looked for size, speed and API friction. The [survey record](archive/lumen-7-native-rust-survey.md)
holds the evidence. The declaration maps, the duplicate Dioxus font faces, the Rust CI caches,
Dependabot for Cargo and the GPUI palette starters are already fixed on `release/v7.0.0`.

Done on `release/v7.0.0`, each with a contract entry and a migration section. The Swift package
builds, `swift test` passes, and the Swift and widget API baselines and `swiftApiBreakages` are
regenerated. Before release, still run Compose `apiDump` with a diff and its unit tests, the
`lumen-dioxus` cargo tests with the `fonts` feature, and the Vitest suites.

- **Swift package mirror.** From 7.0.0 each release is copied to the slim `santi020k/lumen-swift`
  mirror, and consumers change the package URL once; see the
  [Swift package mirror](native-release-runbook.md#swift-package-mirror).
- **React Native root entry.** The icon catalog moved to `/icons` and the phone field to `/phone`,
  root icon props take graphics, and `lumen doctor` reports the moved imports.
- **SwiftPM resource products.** `LumenUI` carries no resources; `LumenIcons`, `LumenPhone` and
  `LumenFonts` hold them, and a shared `LumenTokens` module replaces the `LumenWidget*` copies.
- **Compose modules.** `lumen-compose-icons`, `-phone`, `-qr` and `-fonts` split off, icons are
  direct drawable references, and Wear depends on the foundation only. Charts stay in the foundation.
- **Fonts opt-in** on SwiftUI, Compose, React Native and `lumen-dioxus`, whose `LUMEN_CSS` drops
  from 1.36 MB to 0.68 MB.
- **Naming pass.** Compose `enabled`, one orientation type per platform, matching box plot label
  and table alignment names, and one `LumenKanbanMoveDetail` shape.
- **SwiftUI theme default.** `enforceColorScheme` defaults to `false`.

Still open for 7.0.0:

- **P1: Swift mirror setup.** The empty public `santi020k/lumen-swift` repository exists and has
  a write-enabled deploy key. Before the 7.0.0 release, store the key's private half in Infisical
  and set the two repository variables, as the
  [runbook](native-release-runbook.md#swift-package-mirror) lists. After the first sync, list the
  mirror on the Swift Package Index.
- **P1: Visual baselines repository.** The Playwright screenshots moved to
  `santi020k/lumen-visual-baselines`, and `tests/visual/baselines.json` pins its seed commit
  `cf528bf7d`, which so far exists only in the local `.visual-baselines/` checkout. Create the empty
  public repository and run `git -C .visual-baselines push -u origin main` before pushing
  `release/v7.0.0`: the Apple native `visual` and `framework-visual` checks fetch the pinned commit
  from GitHub. See [Contributing](../CONTRIBUTING.md) for the refresh steps.
- **P1: Swift API baselines for the split modules.** `check:swift-api-baseline` reads only the
  `LumenUI` and `LumenWidgetUI` symbol graphs, so the public API in `LumenTokens`, `LumenIcons`,
  `LumenPhone` and `LumenFonts` has no baseline. Extend the script, its products manifest and the
  Apple workflow to cover them.
- **P2: React Native icon codemod** from `name=` to `icon=`, beyond the doctor report.
- **P2: `@lucide/icons` in core.** It is a runtime dependency for the `/icons` and `/icon-loader`
  subpaths only, and installs 44 MB for React Native apps that never import it. Make it an optional
  peer or generate the data those subpaths need.
- **P2: Native settings kit.** Give `LumenColorScheme` a system value to match the new
  `enforceColorScheme` default.
- **P3: `lumen-gpui-theme` types.** Merge `LumenColor` with `LumenOwnedColor` and `LumenPalette`
  with `LumenOwnedPalette`, and align `lumen-gpui-ce`'s asset fallback and `icons` feature with
  `lumen-gpui`.

After 7.0.0:

- **P2: Native string catalogs.** A SwiftUI string catalog for the about 275 English defaults, then
  shared default labels generated for every adapter. `LumenProgress` takes `LumenTextContent` and
  a percent formatter instead of building `"\(n) percent"`.
- **P2: SwiftUI fixes from post-lens.** A 44-pt tap area for `.sm` buttons on touch platforms, a
  public `LumenTextContent.text` and a zero-inset button option.
- **P2: Slider tone** on SwiftUI and Compose, still a P0 request in betweencontractions.
- **P2: watchOS form controls.** 13 types, including `LumenToggle`, `LumenPicker`, `LumenSlider` and
  `LumenSettingsRow`, compile only for iOS, macOS and visionOS.
- **P2: Compose text and fields.** `maxLines`, `overflow`, `textAlign` and `autoSize` on
  `LumenText`; `TextFieldState`, input transformations and line limits on fields; keyboard options
  and a placeholder on `LumenTextarea`; and a shared large-text signal with an adaptive segmented
  control.
- **P2: `lumen-dioxus` features.** Measure, then gate the 1.78 MB unit-locale data and the ICU4X
  stack behind a feature, and decide whether `icon-names` stays on by default.
- **P3: `lumen-gpui-theme` package.** Move the 2.36 MB of fonts into an optional crate, lower the
  MSRV to 1.85 once its tests pass there, and add cargo-audit or cargo-deny to the Rust workflows.
- **P3: React Native `LumenEntrance` on the web.** Render the final state in statically exported
  pages, which roadscore needs visible before hydration.

### Web delivery

- Continue moving independent Astro behaviors behind selector-gated controller chunks while
  preserving the single `UIPrimitives` mounting API.
- Ratchet the coverage thresholds in `vitest.config.ts` upward as focused React hook and
  interaction tests land.
- Keep full-browser interaction checks focused on behavior contracts; keep pixel regression on one
  deterministic browser and operating system.

### Motion

Lumen 7 adds motion intensity, press feedback on selection controls, shared-element transitions,
list motion for toasts, tags and sorted tables, hide-on-scroll `SiteHeader`, settled icon swaps, a
`Skeleton` crossfade and `TextRoll` slot content; [visual interactions](visual-interactions.md#motion-intensity)
documents them.

- **P2: Native preset intensity.** SwiftUI, Compose, React Native and ArkUI take an explicit
  intensity but don't yet default Aura and Signal to expressive and Studio to calm, as the web does.
- **P2: Dioxus parity.** Port `transitionName`, the toast-stack and `DataTable` sort motion, and
  the `TagGroup` removal glide to `lumen-dioxus`.
- **P3: React list motion.** React `DataTable` sorting and `TagGroup` removal don't glide yet;
  wrap them in the `MotionGroup` controller as Astro does.
- **P3: Playground intensity control.** Add calm, standard and expressive to the motion
  playground's motion selector, and update `tests/motion/playground.spec.ts`.

### Themes

Brand gradient fills, the `glow` elevation and the Aura theme shipped in 6.0.0; the
[design record](gradient-fills-and-aura.md) keeps the decisions.

- **P3: Gradient follow-ups.** Carry `brandGradient` in theme packs, so
  `lumenPaletteToThemePack` and its Figma and native exports keep the gradient; add Figma gradient
  paint and glow effect styles and an Aura library mode; and give ArkUI named themes.
- **P3: Mono theme.** A monospace, square, flat and compact theme for developer and AI tools. It
  needs a mono font in the catalog and its own plan.

### Type roles and rhythm

Lumen 7 adds `typography.text-style` roles, `--ui-font-heading` and the `4xl`, `5xl` and `page`
spacing steps; the [styling contract](styling-contract.md#type-and-rhythm) documents them. The first
pass moved literal sizes to roles only where the rendered size stayed the same.

- **P2: Tune the remaining sizes.** About 20 component sizes still sit between roles or use local
  `clamp()` values: ErrorState and editorial prose titles, WorkspacePanel, OTP, Rating, calendar
  navigation, heading anchors and em-relative glyphs. Move each to the nearest role or justify it,
  and decide whether themes may set their own type ratio.
- **P2: Heading and body pairing on native.** Signal pairs Bricolage Grotesque headings with an
  interface face on the web only if it sets `--ui-font-heading`. SwiftUI, Compose and React Native
  need a heading family in their theme typography before themes can split the two.
- **P3: Scale the new spacing steps.** ThemeBuilder's `spacingScale`, theme packs, Figma variables
  and the Dioxus theme builder scale `zero` to `3xl` only. Add `4xl` and `5xl` to the core
  structure tokens when a theme needs to change them.
- **P3: Figma text styles.** Export the type roles as Figma text styles beside the color and
  spacing variables, so design files and code share role names.

## Component appearance improvements

The shared web adapters now include scoped density and consistent control state styling,
native-input CheckboxCard and RadioCard choices, and typography/elevation controls in the
[appearance workbench](appearance-workbench.md). Existing applications opt into density at a
container boundary; default sizing stays compatible.

The [visual product recipes](visual-product-recipes.md) provide card-to-detail overlays,
metric cards, and application-owned task progress for Astro, React, and Elements. Live examples
are in the visual product recipes guide. These additions target web; native adapters retain
platform-specific interaction and layout conventions.
