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

### Lumen 7.3 priorities

Focus 7.3 on using Lumen in real projects, catching mistakes early and shortening the time
from a fix to a verified deployment. Prioritize failures in these workflows over new components.

- **Release time.** Two retained local pre-push reports (`run-1798662514353` and
  `run-1798675990958`) failed after 62 and 60 minutes. The platform group took 45 and
  42 minutes respectively. Neither report records a revision. On the next slow push, use the
  schedule summary to identify the longest chain of checks and record why each ran again.
  Compare a clean run, a one-file fix and a retry with unchanged inputs. Confirm changed
  inputs invalidate the affected results and failed checks always run again.
- **Deployments.** [Measure release time](continuous-validation.md#measure-release-time) against
  the existing targets of under 10 minutes for an incremental push, 15 minutes for a retry
  through CI and two hours from validation through publication. Record the first attempt and
  all retries so a fast final run cannot hide a day of failures. Track docs, Dots and MCP
  delivery separately. Use fixtures to prove that a transient verification failure recovers
  without rebuilding or uploading again and a persistently wrong revision fails.
- **Code quality.** Run the [ESLint](../packages/eslint-plugin-lumen/README.md) and
  [Biome](../packages/lumen-biome/README.md) examples against installed starter projects.
  Check that a private import produces an actionable public replacement and the corrected
  import passes. Cover legitimate native controls alongside hand-built equivalents to catch
  false positives. Add regression fixtures for failures found during release preparation.
- **Consumer usage.** Start with the packaged workflows below. Capture the install command,
  first failing step and recovery path for each issue so the next release can reproduce it
  before publication.

### Lumen 7.3 workflow acceptance

Lumen 7.3 starts by closing the evidence gaps in the [7.2 workflow review](archive/lumen-72-workflows.md).
Work through these items in order. Record each result with its revision, platform and fixture.

1. **Installed packages.** `scripts/consumer-cli-workflows.mjs` already covers the CLI
   commands. Load the React starters and the records, adaptive overlay and dashboard recipes from
   the compiled package tarballs. Repeat the paste, undo, invalid
   URL recovery, split resize and viewport changes from 1280 to 390 CSS pixels.
2. **Recovery.** Repeat the [notebook tests](../packages/lumen/src/starter-recovery.test.ts) in
   Tauri. A failed write must leave the draft available for retry. A stale window must preserve
   the draft without recreating notes deleted elsewhere. Check simultaneous writes separately.
   In native settings, retry with the same draft after **Simulate offline**.
3. **Keyboard focus.** Repeat the dashboard sheet, Combobox, SearchDialog, SeatMap and
   DotSurface paths with packaged styles in Chromium, Firefox and WebKit, including a long
   translation, dark mode and reduced motion. Widen the dashboard with focus on
   each of the menu button, Close button and a link. Confirm focus stays on a visible control.
4. **Real device evidence.** Run the Expo, SwiftUI and Compose settings starters on physical
   devices. Record native input events, scene restoration, activity recreation, screen reader
   speech and timings. Add results to the quality dashboard only for what was reviewed.
5. **Opt-in agent comparisons.** With the owner's approval, run matching 7.3 benchmark rounds
   with the same model, effort and tasks as the [saved comparison](archive/lumen-72-workflows.md#saved-agent-comparison-reviewed-for-72).
   Compare time, tokens, errors and blind visual scores. Deterministic CI stays separate.

### Lumen 7.2 application workflows

The [workflow review](archive/lumen-72-workflows.md) records the implementation and local
browser observations. The [consumer comparison](archive/lumen-7-consumer-survey.md#browser-comparison-for-72)
covers synthetic form, currency and search fixtures. Keep the following acceptance work on 7.2.

- **Consumer installs.** At the release check, install the packaged CLI and adapters in clean
  projects. Exercise setup, inspection, dashboard installation, theme import, repair, bundle
  reporting and visual upgrade previews. Confirm the MCP recipes match the installed exports.
  Repeat the records edits, invalid URL recovery and keyboard resize paths with packaged styles.
- **Application starters.** Run the six React starters from their generated manifests. Exercise
  the Tauri notebook in a desktop window and the settings forms on React Native, SwiftUI and
  Compose devices. Confirm edits survive layout changes and each demo can recover from errors.
- **Interaction and accessibility.** Finish the [playback review](#lumen-72-component-and-motion-review)
  for interruptions, focus and pending feedback. Check responsive type, spacing and numeric
  alignment with large text. Add screen reader observations and device timings to the quality
  dashboard only for the component, platform and revision actually reviewed.
- **Agent results.** The [saved comparison](archive/lumen-72-workflows.md#saved-agent-comparison-reviewed-for-72)
  covers earlier versions. Compare a matching 7.2 run for time, tokens, errors and blind visual
  scores using the [benchmark protocol](ai-efficiency.md). New authenticated runs are opt-in.

### Lumen 7.1 dots

Lumen 7.1 adds `DotTypography`, `DotScramble`, `DotTicker`, `DotCounter`, `DotMagnet`, `DotReveal`,
`DotDissolve`, `DotPoster`, `DotReadingProgress`, `DotPageTransition`,
`DotBorder`, `DotBurst`, `DotConstellation`, `DotDrawing`, `DotScroll`, `DotSpectrum`,
`DotTrail`, `DotTransition`, `DotCursor`, `DotText`, `DotMorph`, `DotField`, `DotSurface`, `DotVeil`, `DotStatus`, `DotShape`, `DotImage`,
`DotProgress`, `DotGlobe`, `DotFlow`, `DotChart`, `DotWave`, `MotionToggle`, `SeatMap`,
`SecretValue dots`, `ThemeToggle transition="dots"`, and `WorldMap` with `animated="assemble"` and
`routes` on the web and in Dioxus, and deprecates `Particles`. `DotField`, `DotSurface`, `DotStatus`
and `DotShape` also ship for React Native, SwiftUI, Compose, ArkUI and GPUI. `SeatMap capacity` also
covers the idea of one dot per person.
See [dots](visual-interactions.md#dots), [seat maps](form-controls.md#seat-maps) and
[map routes](world-map.md#routes).

- **P1: Finish the 7.1 docs assets.** Build the docs to add the social images of `SeatMap`, `DotVeil`
  and the new dot drawings, add the catalog thumbnails of `SeatMap` and `DotVeil`, and record
  visual baselines for the new component pages. Capture `DotField`, `DotSurface`, `DotStatus`
  and `DotShape` in React Native, SwiftUI and Compose: the docs already list them, so
  `native-component-captures.test.ts` and `native-live-preview.test.ts` fail until the images exist.
- **P1: Measure the dots on phones.** Record frame times for `DotField density="high"`, a
  full-width `DotSurface`, a `DotVeil` over a long text, a full-width `DotImage`, a turning `DotGlobe`
  and an assembling map with planned routes on a mid-range Android phone and an older iPhone. Lower the
  dot limits if a frame takes longer than 8 ms.
- **P1: Check the status announcements.** With VoiceOver, NVDA and TalkBack, confirm that a
  `DotSurface` says each `label` once and that its pending content can't be reached, and that a
  `DotVeil` reads nothing under the dots until its button opens it. Check that `DotProgress` reads its
  `valueLabel` and that the `DotWave` position reads as time.
- **P1: Check `SeatMap` on devices.** Choose, refuse and reset seats with VoiceOver, NVDA and
  TalkBack, on a phone and in the Dioxus desktop and Native galleries. The local
  [keyboard review](archive/lumen-72-workflows.md) covers Chromium, Firefox and WebKit.
  The Dioxus port has only had headless tests.
- **P2: Migrate the first consumers.** Two sibling sites stretch `Particles` behind a hero with
  classes, and one draws its own dot canvas. Move them to `DotField backdrop`.
- **P2: Figma designs.** Add the dot components, `MotionToggle`, `SeatMap` and the 13 new Studio components
  to the Lumen UI Library. Record their keys in the [plugin catalog](../apps/figma-plugin/src/library-catalog.ts)
  and mark the Particles asset as deprecated.
- **P2: Native `DotVeil`.** Port it to SwiftUI, Compose and GPUI, with covered
  content out of reach of the platform's screen reader.
- **P3: Native dot drawings.** Port `DotImage`, `DotProgress`, `DotGlobe`, `DotFlow`, `DotChart` and
  `DotWave` to the native packages once an app needs one. Share the models in `packages/core/src`.
- **P3: Remove `Particles` in the next major.** Delete the component, `lumen-particles`, its
  stylesheets and the Dioxus port, and turn the `deprecated-particles` doctor notice into an error.

### Lumen 7.1 threads

[Thread](visual-interactions.md#threads) connects live controls in Astro, React, Elements and Dioxus.

- **P2: Figma design.** Add Thread and its four stroke styles to the Lumen UI Library and record its key.

### Voice notes

- **P1: Check recording on devices.** Try recording, pausing, trimming and submitting a voice note in
  Safari on an iPhone and Chrome on Android. Deny permission and confirm that the text field
  remains usable with a screen reader.
- **P2: Figma and previews.** Add the VoiceRecorder asset to the Lumen UI Library and capture its
  catalog thumbnail and social image.

### Lumen 7.1 forms

Lumen 7.1 lets `Form` and `Field` run a whole form in Astro, React and Elements. See
[powerful forms](powerful-forms.md#start-with-form).

Dioxus supports labelled fields and managed submission. React Native, SwiftUI, Compose, ArkUI
and both GPUI editions can show returned errors and track a pending save. See
[native and Rust forms](form-controls.md#native-and-rust-forms).

Lumen 7.1 adds six web field looks, three label positions, `FieldGroup`, `FormSection`, `FormActions`,
`ChoiceList`, tile and chip selection cards, and the `question-form` and `sentence-form` recipes. A
form inherits its preset unless it sets a field look. See [form looks](form-controls.md#form-looks).

- **P1: Finish the 7.1 docs assets.** Capture the four component thumbnails, refresh the social
  images, and record visual baselines for the form, choice list, field group and form section pages.
- **P1: Check the looks with people's settings.** Test the six web looks and inside labels with forced
  colors, 200% text and browser autofill in Chrome, Safari and Firefox, and listen to `FormActions`
  status changes in VoiceOver, NVDA and TalkBack.
- **P2: Figma designs.** Add the four components, the field looks and the tile and chip cards to the
  Lumen UI Library and record their keys.

### Lumen 7.2 motion and typography

The [section and heading examples](visual-interactions.md#curved-sections-and-headings) and
Motion Studio are implemented. The [browser review](archive/component-motion-7.2.md#curved-section-and-heading-playback-at-8fcf2c785)
covers CSS reversal and reduced motion. Verify the full sequence on the consumer site and measure
phone frame times before closing this section.

Use [santi020k.com](https://santi020k.com/) as the first consumer. Build on Lumen’s existing
[motion controls](visual-interactions.md#motion-intensity) and [dots](visual-interactions.md#dots).
Follow the [recipe or component rule](../CONTRIBUTING.md#recipe-or-component) for new APIs.

- **Curved section divider.** As the reader scrolls down, the page background rises over the hero.
  Its curved top edge flattens as it approaches the top of the viewport and deepens on the way
  back. Make the curve depth and scroll range adjustable. Keep this usable between any two
  sections, with a static curve when scroll timelines are unavailable or motion is reduced.
- **Optional desktop hero transition.** Recreate the homepage sequence as a recipe. Pin the hero
  and shrink it into a rounded card, revealing a mosaic whose columns drift in opposite directions.
  Let the curved section rise over it. Skip pinning and loading the mosaic on phones or when motion
  is off. The site references are `home-stage.ts` and the `mono-sheet` rules in `mono.css`.
- **Heading effects.** Explore wave, ripple, cascade, blur, roll, scatter and dotted lettering with
  `SplitText`, `TextRoll` and `ViewProgress`. Support both one-time entrances and effects that
  follow scrolling in either direction. On the contact panel, let the violet period in “Let’s talk.”
  send one ripple through the nearby `DotField`.
- **Motion Studio.** Extend the [motion playground](../apps/docs/src/pages/docs/motion-playground.astro)
  with a scrollable preview for desktop and phone and copyable examples. Let authors try their
  own text, split it by character, word or line, and adjust trigger, direction, intensity, duration,
  stagger and easing. Include the divider and the optional hero backdrop in the preview.
- **Scrolling and accessibility.** Bring the site’s fast-scroll behavior into Lumen so flings and
  anchor jumps show content immediately. Keep keyboard focus visible and preserve reading order.
  Respect [paused motion](visual-interactions.md#pause-motion) and system reduced motion. Compare
  English and Spanish in both themes on desktop and phone, and measure frame times on a phone.

### Lumen 7.2 component and motion review

Review every component and animation in each adapter that ships it. Start with the
[December source inventory](archive/component-motion-2026-12.md) and refresh it for 7.2.
Cover Astro, React, Elements, Dioxus, React Native, SwiftUI, Compose and both GPUI
editions. Include standalone effects and the new 7.2 work above.

The [first implementation pass](archive/component-motion-7.2.md) records component coverage and
browser playback for nested disclosures. Native device playback and the remaining interaction
checks are still open.

- **P1. Check both directions.** Start with the nested “How to play” and “Trip rules” example.
  Watch the body, indicator and surrounding rows together. Reverse the action mid-transition,
  resize the content and repeat it quickly. Check presses and releases, selection, validation,
  loading, overlays, list changes and navigation. Keep deliberate instant feedback.
- **P1. Review the animations themselves.** Include icons, text, charts, dots, scroll effects,
  route changes and continuous loops. Compare timing and easing against the motion tokens.
  Capture intermediate frames on desktop and phone with motion enabled. Check light and dark
  themes, long translations and large text. Measure frame times on devices.
- **P1. Check accessibility.** Try each supported intensity, then change reduced motion or pause
  during playback. Confirm that controls remain usable, hidden content leaves the focus order,
  and assistive technology announces the result once. Check touch, pointer and keyboard input.

Record the component or effect, adapter, interaction, expected behavior and evidence at the
reviewed revision. Mark each result as verified, intentionally static, blocked or needing a fix.
Track unresolved cases here and add a regression test for each fix. Reconcile the results with
the live catalogs before closing the review.

### V6 rendered design follow-up

The composition passes and default-foundation redesign implement curated visual directions, role-based materials, independent
button tone, adaptive chart labels, compact preview controls, and illustrated editorial recipes
with realistic empty/loading/offline states. See the [v6 audit record](releases/v6.0.0.md#rendered-design-audit)
for captured browser/native evidence and its limits.

- **P1: Complete native host coverage.** SwiftUI and Compose have current-source simulator
  captures for tone/hierarchy, light/dark, disabled/loading, and enlarged text from before the
  new default palette/font. Refresh that matrix against the new foundation. React Native's
  current source compiles, but the available Expo Go host remains blocked at its opening prompt. Complete those captures on accessible hosts, and verify icon-only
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

**Paused.** The [experimental HarmonyOS policy](harmonyos.md) covers the ArkUI adapter and both
playgrounds. Keep the [ohpm pilot](../packages/arkui/README.md#install) and
[native playground](../apps/playground-arkui/README.md) available. Revisit testing and distribution
outside mainland China every three months. Device verification, new component ports and delivery
infrastructure are deferred until development resumes. They do not gate Lumen releases.

### Docs site content

- **P2: Publish the scheduled blog drafts.** Four posts in `apps/docs/src/data/blog.ts` are drafts
  planned for 2026-12-10, 2027-01-14, 2027-02-11, and 2027-03-11. Before removing each `draft`
  flag, confirm the Lumen 6 packages, Figma library, and plugin claims match what has shipped, and
  that every linked route is live. Known gap: the light cover of
  `six-themes-one-set-of-roles` still says "Six themes" and shows the retired Field and Clay themes,
  while the post now covers eight. Redraw the cover, check the dark one, then update `coverAlt`.

### Rust and Dioxus

`lumen-dioxus` covers the complete component catalog and publishes to crates.io through the
[release runbook](dioxus-release.md). The remaining Dioxus Native gaps are listed in the
[crate README](../packages/dioxus/README.md#dioxus-native-support).

Renderer-independent number localization is included in the
[v6 platform changes](releases/v6.0.0.md#platform-gap-reductions).

- **P1: Verify Dioxus Native's default renderer.** Run the gallery example on macOS with Vello GPU
  and decide whether glass surfaces need the Skia renderer by default.
- **P1: Move to Dioxus 0.8 when it is stable.** Reassess the Native 0.7 tab list, checkbox mark
  and switch thumb fallbacks on the new Blitz renderer. The Dioxus upgrade is a breaking crate
  change, so it ships with the next Lumen major.
- **P2: Native checkbox and switch.** Return `Checkbox` and `Switch` to `<input>` elements and drop
  the generated `[aria-checked]` aliases once Blitz supports `appearance: none`.
- **P1: Verify contextual colors on Dioxus Native.** The v7 sources resolve button foregrounds
  and custom SVG palettes. Compare the gallery's chart colors, disabled icons and contrasting
  buttons in both schemes. Isolated SVG marks still lack pointer targets.
- **P2: Native focus and pointer events.** Move DOM focus, hover, scroll, and drag sizing to the
  real events once Blitz reports mounted, pointer, and scroll events.
- **P2: Calibrate Blitz visual comparisons.** Run the [Chromium and Blitz gallery comparison](../packages/dioxus/README.md#compare-the-gallery-in-chromium-and-blitz)
  repeatedly on the same CI image. Review the per-component sizes, diffs and changed-pixel ratios
  before choosing limits. The reporting workflow is opt-in until the limits have evidence.

### Native components

- **P2: Qualify styled QR codes on devices.** [Native QR designs](native-parity/qrcode.md)
  now share web path fixtures. Scan the six shapes with custom markers, gradients and local
  logos on physical Apple and Android devices at the smallest supported display sizes.

Carried from the [native consumer backlog](archive/native-consumer-backlog-v4.md). Items marked
Recipe need examples and interaction tests, not a new primitive.

- **P2: Localize Compose help topics.** `LumenHelpTopic` still defaults to English expansion
  labels. Preserve explicit overrides when adding resource defaults to the plain data class.
  [Carousel defaults](native-parity/carousel.md#localized-defaults) now use platform resources.

#### Final native acceptance for 7.0.0

The [SwiftUI recipes](../packages/swift/Recipes.md) and source tests cover semantic icon tones,
sharing, resolved labels, selected dates, adaptive choices, section headers, grouped actions,
status announcements and accented themes. Form controls now include watchOS. The native
[acceptance record](archive/native-consumer-backlog-v4.md) defines the remaining mounted checks.

- Exercise voice control, VoiceOver, adjacent hit targets and focus after loading, dismissal and
  retry. Include the compact slider, badge accessories, menu names and large accessibility sizes.
- Compare dividers and skeletons over media, in nested surfaces and in system containers. Verify
  the theme and locale inherited by phone fields and Compose sheet content.
- Verify native provider cancellation and retry, pending form dismissal, and draft preservation
  across orientation changes and keyboard presentation. Compare the Compose segmented control
  at ordinary and doubled font sizes.

#### Native recipe acceptance

The [SwiftUI examples](../packages/swift/Recipes.md) show selected-date tiles, directional
padding, grouped rows, nested disclosure, independent accessories, pinned actions, status
messages and native menu ownership. Run the Apple playground UI tests on the release revision.
Keep the scenario-specific requirements in the [native consumer record](archive/native-consumer-backlog-v4.md)
open until the following evidence is available.

- Verify button roles, loading and cancellation announcements, picker content in a second locale,
  and the two-stat layout at 360 points. Compare disabled quiet buttons with long labels on Compose.
- Exercise the browser, partial-sheet and grouped-card flows with the software keyboard visible.
  Scroll the final independent control above the pinned bar and restore focus after dismissal.
- Exercise membership, scheduling, crop and result controls with empty, selected, cached, busy
  and over-capacity values. Check that an independently disabled card leaves sibling actions usable.
- Inspect informational cards, native lists and navigation or menu buttons at large type sizes.
  Check directional insets, one summary per static group, stable row identity, and one action
  per interactive target.

### Components that consumer projects build themselves

A survey of 22 santi020k consumer projects on 2026-11-30 found these components rebuilt locally
in several of them. The count in each item is how many projects build their own version. Check
each item against the current catalog before starting. When existing components can compose it,
apply the [recipe-or-component rule](../CONTRIBUTING.md#recipe-or-component) before adding a
component.

- **P2: React Native device checks.** Check Swipe card gestures in both reading directions, Dot veil
  focus and spoken labels, and scan styled QR codes with a logo on iOS and Android. The gallery uses
  the Expo web renderer.
- **P2: Verify native navigation.** Exercise horizontal and rail layouts with the same selection
  at narrow widths, large text sizes and on devices with bottom insets. Include keyboard and
  screen-reader navigation on each platform.
- **P3: Follow-ups from the smaller web gaps.** `CharacterCount`, `PageNav`, `HeadingAnchor`,
  `RouteProgress`, `LoadMore`, `FormattedNumber`, `StatGroup`, segmented `Meter`, DataTable
  expandable records, and the form, captcha, changelog, and notification recipes now cover the
  original list. Native Timer, segmented Gauge, and detailed Kanban movement now have shared
  implementations; see [platform gap reductions](releases/v6.0.0.md#platform-gap-reductions).
- **P2: Check adoption of the components promoted from recipes.** On 2026-12-04 a survey of the
  local santi020k consumer projects found five that hand-build a site header with a modal mobile
  menu, which `SiteHeader collapse="sheet"` now covers. The
  [7.2 survey](archive/lumen-7-consumer-survey.md#72-follow-up) found three direct consumers
  of `SearchDialog`. Recheck indirect use of `DialogForm` and `InlineEdit` against the
  [recipe-or-component rule](../CONTRIBUTING.md#recipe-or-component).
  The docs site's inline and global search now share the Astro SearchDialog controller. Include
  the listbox, slash commands, clearing, query hints and keyboard toggle in web acceptance.

Web multi-sort parity, localized Kanban feedback, and installable changelog and notification
recipes are covered by the [v6 web interaction additions](releases/v6.0.0.md#web-sorting-feedback-and-recipe-starters).

### Release follow-ups

Carried from the 6.0 release review; check each against the current branch before starting.

- Confirm that docs.rs builds `lumen-gpui` and `lumen-gpui-ce` after the first publish, and add
  `[package.metadata.docs.rs]` settings if it doesn't.
- Verify the GPUI CE CI run on the minimum compiler declared in `Cargo.toml`.
  Keep the stable toolchain job for lint, tests and documentation.
- Evaluate `StepNavigation` for other adapters when they need compact previous and next controls.
  The first implementation targets `gpui-kit`. GPUI CE also lacks `ImageComparison`, `Filmstrip`,
  `ChangeMinimap` and `CodeDiff`.
- At release validation, review the CLI registry output cases for `list`, `show`, installation
  instructions and conflict previews. Check that JSON preserves the original values.
- Verify large MCP project and integration diagnostic reports against the output limits.
  Confirm that partial reports identify omissions and validation compares every scanned component.
- Recheck the data-driven Elements `DataTable` with VoiceOver in Safari, NVDA and TalkBack.
  It now waits for a rendering frame before scheduling its first loading message. Listen for
  “Loading orders” once when the table connects with `loading` set, then “Refreshing orders”
  when the label changes. A load cancelled during connection should stay silent.
- Recheck the Astro `Combobox` with the same screen readers. It now announces empty results in a
  separate status after typing pauses. In the Country example, filter to `ja`, then `zz`, then `ja`,
  then `zzz`. Listen for “No countries match” once per empty search and check that returning to
  `ja` immediately cancels a pending message.
- Confirm the Dioxus `Table` scroll cue in a browser and desktop webview. The new observer
  tracks child row changes and table replacements. Verify that the hint appears and clears
  without a parent render, and that disabling the cue stops observation.
- Recheck the first Escape after opening the SiteHeader sheet with VoiceOver in macOS Safari.
  The sheet stayed open once and closed on a repeat run. The panel, Close button, link
  destination and focus after cancelling the native share sheet worked in the device check.
- Confirm the final Astro starter build has no 500 kB warning for `phone-input`. The
  [Figma exporter's Astro consumer](releases/v7.0.0.md#smaller-phone-inputs) went from
  517,307 raw bytes in 6.0.0 to 233,246 in the 7.0.0 draft.
- Check the [Claude directory review](claude-code-plugin.md#directory-publication) after the next
  stable release updates the Lumen UI mirror. Confirm that the hosted workflows clear the automated
  checks before announcing the plugin listing.

### React part discovery

Lumen 7 includes `TabsContent`, `DialogDescription`, `TableHeader`, `TableBody`, `TableRow` and
`IconButton`. Repeat the [guess-the-API run](ai-efficiency.md#guess-the-api) after release approval
to compare contract lookups and accessible-name errors against the previous run.

### Found by the Orbit benchmark round

The [18 December 2026 round](../examples/ai-benchmark/v7-round/README.md#results-18-december-2026)
left Lumen 7 short of the [acceptance bar](ai-efficiency.md#lumen-7-acceptance-bar).
The release branch now resets direct child margins in `Alert` and retains the 0.25rem text gap.
The [React guide](../packages/react/AGENTS.md) points agents at `@santi020k/lumen-react/icons`
for static icons. A root `Icon name` import can still make Vite emit the whole catalog as lazy chunks.

- Lumen agents made 16 model requests at about 80k of context against vanilla's 7 at 48k.
  `lumen_get_components` now includes icons from web examples and suggests menu and ellipsis
  triggers where relevant. Measure the effect on icon searches and context use in the next
  authenticated round, including the new combined setup and component call.

### Lumen 7 consumer survey

On 2026-12-18 a survey of 32 sibling projects counted the UI they build themselves. The
[survey record](archive/lumen-7-consumer-survey.md) holds the evidence, paths and counts. Apply the
[recipe-or-component rule](../CONTRIBUTING.md#recipe-or-component) before adding a component.

The 7.0 draft includes [translated routes, header submenus, package-manager choices and
native settings screens](releases/v7.0.0.md#translated-routes-and-navigation). The Astro starter
uses structured header links and footer groups. The docs use the shared footer and manager picker.

The draft also includes [forms, publishing and native layouts](releases/v7.0.0.md#forms-publishing-and-native-layouts).
The next step for Fenix is to adopt the native-backed Combobox and compare its behavior with
SearchableSelect in the [published consumer checks](migrating-v6-to-v7.md#published-consumer-checks).

Remaining adoption work:

- **P1: Consumer compatibility.** The local auth and site packages now accept v7 and Fenix
  pins 7.0.0. Verify published installs independently. Review the Fenix rail layout at narrow
  widths because Lumen sizes it against its container.
- **P1: SiteHeader and SiteFooter adoption.** Migrate the sibling sites as they adopt Lumen 7.
  The survey counted 24 custom headers and 25 custom footers. Add `Banner` and
  `SiteFooterGroup` assets to the Lumen UI Library for the Figma plugin.
- **P2: Workspace panels.** Capture the SwiftUI, Compose and React Native versions on devices
  before native catalog registration. Verify the [three new library assets](../apps/figma-plugin/library-v7/README.md)
  in Figma and record their observed keys. Trial the component in Fenix before migrating its 59 panels.
- **P2: Page recipes.**
  - The 7.0.0 draft adds `ErrorState kind="not-found"` in Astro, React and Dioxus, with
    default copy, an icon and a `homeHref` link. Elements adds styling for the same kind.
    Move the 14 hand-built 404 pages to it. Add the
    kind to SwiftUI, Compose and React Native when an app needs it, and decide whether
    `lumen-error-state` should generate the default copy as well as the styling.
- **P2: Verify help and feedback.** Try the [feedback recipe](form-recipes.md#support-feedback)
  against an application endpoint. Reject the first POST, edit the preserved draft and retry.
  Check localized SectionHeader help in popover and inline modes
  with keyboard and screen readers on web and native.
- **P3: Smaller survey items.**
  - Terminal segments and an agent replay recipe (pawl and quality fork 1,350 lines).
  - Editorial display headers.
  - Blog parts for `article-reading`.
  - Skeleton presets.
  - A diagnostics panel, haptics, and a macOS sidebar.
  - Widget templates.
  - A store download recipe.

### Lumen 7 native and Rust survey

On 2026-12-18 audits of the native apps, the Rust projects and Lumen's own native and Rust packages
looked for size, speed and API friction. The [survey record](archive/lumen-7-native-rust-survey.md)
holds the evidence. The declaration maps, the duplicate Dioxus font faces, the Rust CI caches,
Dependabot for Cargo and the GPUI palette starters are already fixed on `release/v7.0.0`.

The changes below are on `release/v7.0.0`. The release review covers the Swift and widget API baselines,
`swiftApiBreakages` and the Compose API dump. Before release, verify the final API diffs, run the
Swift and Compose tests, the `lumen-dioxus` tests with the `fonts` feature, the `lumen-gpui`
headless tests and the Vitest suites.

- **Swift package mirror.** The dedicated v7 deploy key, Infisical project, Viewer access and
  GitHub variables are configured. The first stable 7.0.0 release starts the
  [Swift package mirror](native-release-runbook.md#swift-package-mirror).
- **React Native root entry.** The icon catalog moved to `/icons` and the phone field to `/phone`.
  `lumen doctor` reports the moved imports and `lumen codemod react-native-icons` previews
  converting literal names to graphics.
- **Icon delivery.** Core generates its catalog, static exports and lazy modules from a development
  dependency on `@lucide/icons`. Consumers no longer install that package through core.
- **Visual baselines.** The [public screenshot repository](https://github.com/santi020k/lumen-visual-baselines)
  hosts the seed commit pinned by `tests/visual/baselines.json`.
- **Swift API baselines.** The clean consumer and standalone checks cover all six modules,
  including the shared token types and the three new resource products.
- **SwiftPM resource products.** `LumenUI` carries no resources; `LumenIcons`, `LumenPhone` and
  `LumenFonts` hold them, and a shared `LumenTokens` module replaces the `LumenWidget*` copies.
- **Compose modules.** `lumen-compose-icons`, `-phone`, `-qr` and `-fonts` split off, icons are
  direct drawable references, and Wear depends on the foundation only. Charts stay in the foundation.
- **Fonts opt-in** on SwiftUI, Compose, React Native and `lumen-dioxus`, whose `LUMEN_CSS` drops
  from 1.36 MB to 0.68 MB.
- **Naming pass.** Compose `enabled`, one orientation type per platform, matching box plot label
  and table alignment names, and one `LumenKanbanMoveDetail` shape.
- **Native appearance and sliders.** SwiftUI and Compose have a System preference and semantic
  slider tones. Both playgrounds use the shared preference. See the
  [native changes](releases/v7.0.0.md#native-appearance-settings-and-sliders). SwiftUI
  `enforceColorScheme` defaults to `false`.
- **GPUI desktop controls.** [21 controls for gpui-kit](releases/v7.0.0.md#gpui-desktop-controls)
  cover common desktop forms, status indicators and navigation. A compact `Segmented` reuses the
  same selection and change handler in a dropdown menu.
  `Tree` handles controlled file navigation. `ImageComparison`, `StepNavigation` and `Filmstrip`
  support capture review. `ChangeMinimap` jumps to marked regions and `CodeDiff` displays patches.
  Embedded browsers stay in the host application.
  Presets and runtime palettes share the same types. Both adapters support application
  asset fallbacks and an optional full icon catalog.
- **SwiftUI controls.** Small buttons have a 44-point minimum touch height on touch platforms,
  horizontal padding accepts zero and `LumenTextContent.text` preserves localization.

#### Integrated for 7.0.0

The [release notes](releases/v7.0.0.md#search-and-editing) cover the native workflow components,
watchOS controls, locale-aware progress, string catalogs, Compose text and fields, adaptive
segmented controls, and static web entrances. The Swift catalog includes literal English defaults
and the shared control translations. Host applications own translations for additional languages.
The Rust changes include optional ICU4X formatting, default icon names, a separate GPUI font
crate and dependency auditing.

#### Verification and publication dependencies

- Confirm the Rust feature-size reports and the GPUI theme's Rust 1.85 job. Retain its declared
  minimum compiler until the lower version passes. Bootstrap the new font crate and configure its
  trusted publisher before releasing the theme.
- After the first approved mirror sync publishes `v7.0.0` to `santi020k/lumen-swift`,
  [submit the mirror](native-release-runbook.md#swift-package-index) and add badges once listed.

### Components deprecated in Lumen 7.1

A survey of the sibling projects on 2026-12-25 found one live use of `Note` and none of
`AnimatedPortrait`, `Affix`, `Direction` or `Marker`. `Callout` gained a `label` to replace `Note`.

- **P2: Remove the deprecated components in the next major.** Drop their adapters, stylesheets and
  Dioxus ports, and turn the `deprecated-component` doctor notice into an error. Keep the Dioxus
  `Direction`: Carousel, Resizable and KanbanBoard read it through `use_direction`. The Figma
  library still holds all five, and its plugin exports `Note` layers as `Note`, so update those first.
- **P3: Pin `FloatingBadge` by default in the next major.** `placement` is opt-in in Lumen 7 because
  existing pages position the badge themselves. The native adapters already pin it to the top end.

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
documents them. Dioxus browsers and webviews support `transition_name` and list motion.
Dioxus Native applies list updates immediately.

### Themes

Brand gradient fills, the `glow` elevation and the Aura theme shipped in 6.0.0; the
[design record](gradient-fills-and-aura.md) keeps the decisions.

The 7.0.0 draft includes the [Mono preset](appearance-presets.md), JetBrains Mono, ArkUI named
palettes and [Figma text, paint and effect exports](figma.md). Review the Aura library bindings
and generated Mono swatches in the target design file before publishing any library changes.

### Type roles and rhythm

Lumen 7 adds `typography.text-style` roles, `--ui-font-heading` and the `4xl`, `5xl` and `page`
spacing steps. The [styling contract](styling-contract.md#type-and-rhythm) documents theme overrides
and the sizing constraints for controls, glyphs and headings.

- **P2: Verify heading and body pairing on native.** Capture headings with a custom family, missing
  font fallback and large text in SwiftUI, Compose and React Native.

## Component appearance improvements

The shared web adapters now include scoped density and consistent control state styling,
native-input CheckboxCard and RadioCard choices, and typography/elevation controls in the
[appearance workbench](appearance-workbench.md). Existing applications opt into density at a
container boundary; default sizing stays compatible.

The [visual product recipes](visual-product-recipes.md) provide card-to-detail overlays,
metric cards, and application-owned task progress for Astro, React, and Elements. Live examples
are in the visual product recipes guide. These additions target web; native adapters retain
platform-specific interaction and layout conventions.
