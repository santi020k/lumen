# @santi020k/lumen-mcp

## 6.0.0

### Major Changes

- `lumen_get_migration` now serves the Lumen 6 contract by default and accepts `targetVersion` `"5.0.0"`
  or `"6.0.0"`. The retired `"4.0.0"` target is rejected as invalid input; run
  `npx @santi020k/lumen@5 migrate v4` for projects older than Lumen 5. The bundled snapshot replaces the
  `migration` field with `migrationV6`, and the release manifest drops the always-empty
  `migration.deprecatedExports` field.

### Minor Changes

- Add two components for Astro, React, and Web Components:

  - `SplitText` splits text into masked word or character spans with a staggered reveal. It keeps
    grapheme clusters whole, exposes one accessible copy, and stays visible without JavaScript.
  - `SecretValue` masks a credential and reveals it on demand. It can load the value on reveal, shows
    loading and retry states, offers copy only after reveal, and keeps hidden values out of the
    accessibility tree.

  React adds an `ErrorBoundary` utility with a safe `ErrorState` fallback, retry, and `resetKeys`.

  Improve existing components:

  - React `Select` accepts declarative `<option>` and `<optgroup>` children, takes its name from an
    associated label, sends label clicks and native focus to the styled trigger, wraps long labels,
    and adds `emptyMessage`. Astro `Select` resolves labels added after setup and leaves option text
    out of a wrapping label's name.

    **Behavior change (React `Select`):** when no option is selected, the native select now submits an
    empty value instead of silently submitting the first option. The visible trigger already showed
    placeholder text in that state, so a `required` Select now correctly blocks submission. To keep
    submitting the first option, set `defaultValue` (or `value`) to that option.
  - `Accordion` and `Collapsible` add `icon` (`chevron`, `plus`, `none`), a `hairline` variant, and
    public `--ui-disclosure-*` properties. A standalone `<lumen-collapsible>` now shows its open state.
  - `AmountField` keeps the caret in place while reformatting, adds exact decimal `min` and `max`
    validation with localizable messages, and copies `required`, `min`, and `max` to the submitted
    input.
  - `Breadcrumb` accepts an `items` prop that marks the current page.
  - `ScrollProgress` and `Stat` add a `tone` prop. Stat tones meet 4.5:1 contrast.
  - Calendar, `DatePicker`, and `DateRangeInput` keep focus and stay open when Safari clicks a day or
    month button, and calendar grids reset inherited table styles.

### Patch Changes

- Refresh the bundled README snapshot so agents can find the experimental `lumen-dioxus` Rust crate for Dioxus web, desktop, and Dioxus Native.

- Tune the default Lumen status and chart colors to the brand palette. Danger, success, and warning
  now meet 4.5:1 as text on light surfaces, destructive buttons use white text on a deeper red, and
  chart series 3–8 are less saturated while keeping 3:1 against surfaces.

  Polish component states: loading buttons keep their label, disabled buttons use flat neutral colors,
  only solid buttons lift on hover, the select chevron is a line chevron, glass fields keep a visible
  border and chevron, and an alert with a leading icon places it in its own column with a tone color.

  Remove doubled table borders: the last body row and its row header no longer draw a line under
  the frame, row headers share the body divider tone, prose table rules no longer restyle Table or
  DataTable markup, and sticky-column tables give the whole header row the pinned cell's fill.

- Add five web components shaped by patterns proven on santi020k.com:

  - `Marquee`: a CSS-only scrolling band of short items with a pause checkbox that works without JavaScript. It rests as one static line under reduced motion and pauses while focus is inside. Pass `items`, or `<li>` children (Astro slot, React children, Elements direct children); the content renders once in a visible list and again in an `aria-hidden`, `inert` clone without `id` attributes. `decorative` defaults to true for `items` and false for children, so pass `label` with children. `direction` (`start`, `end`, `up`, `down`), `gap`, `fade`, and `duration` (seconds, clamped to 2–600, overriding `speed`) shape the loop. Core adds `resolveLumenMarqueeDuration`, `normalizeLumenMarqueeDirection`, `normalizeLumenMarqueeGap`, `lumenMarqueeDurationBounds`, and the `LumenMarqueeDirection` and `LumenMarqueeGap` types; React adds the `MarqueeGap` type.
  - `TextRoll`: a hover and focus label roll for links and buttons. Assistive technology reads the label once. Long labels fall back from per-character to line mode, so untrusted input stays bounded.
  - `Testimonial` and `TestimonialGroup`: an attributed quote figure with a validated `cite`, the author's job title as `authorRole` (Elements: `author-role`, so an ARIA `role` still reaches the figure), a decorative avatar, and spotlight or grid layouts.
  - `ShareLinks`: a copy-link button (reusing `CopyButton`), an optional native share button shown only where `navigator.share` exists, and URL-encoded intent links for email, LinkedIn, X, WhatsApp, Bluesky, and Reddit.

  New core helpers: `createLumenShareLinks`, `createLumenShareHref`, `requestLumenNativeShare`, `resolveLumenTextRoll`, `getLumenPaginationItems`, and `createLumenPaginationModel`.

  Improve existing components. Both changes are additive; without the new props, behavior is unchanged.

  - `BackToTop` accepts `revealAfter`, which keeps the button hidden and `inert` until the page has scrolled past that distance, and `focusTarget`, which moves focus to that element after activation or before a focused button hides.
  - `Pagination` gains a data mode: from `current`, `total`, and an `href` builder (Elements: `href-template`) it renders boundary pages, a sibling window, and ellipses. It never hides a single page behind an ellipsis, renders `aria-disabled` previous and next controls at the ends, and accepts localized labels.

  `defineLumenElements(['ShareLinks'])` also defines `CopyButton`, and `TestimonialGroup` also defines `Testimonial`.

## 5.4.0

### Minor Changes

- Add the HarmonyOS ArkUI pilot adapter to the native catalog. The MCP server accepts a `harmonyos`
  native platform that covers Theme, Text, Surface, Button, TextField, and Card, reports it in
  `nativeCoverage`, and labels its implementations with `Pilot` maturity and the `arkts` language. The
  packaged native registry lists the `arkUI` adapter. The ArkUI package isn't published yet.

## 5.3.0

### Patch Changes

- Return HTTP `405` with `Allow: POST` for non-POST requests to stateless `/mcp` endpoints. Decode
  resource-template variables safely once, resolve native aliases consistently, and ignore
  inherited properties in catalog comparisons and manifest diagnostics.

- Support cross-platform `kind: "native-component"` searches without changing default web
  rankings. Keep searches with an explicit `platform` limited to native contracts.

- Add CheckboxCard and RadioCard compositions for descriptive choices with visible native
  selection indicators, labels, descriptions, decorative icons and metadata. Preserve native
  form values, reset, keyboard behavior and validation, with outline/soft surfaces and clear
  selected, focus, invalid and disabled states across the web adapters.

- Fix Elements submit-button behavior and dialog backdrop detection, preserve disabled option groups
  in Astro Select, and keep Android date-picker cleanup scoped to the field that opened it.
  Refresh the MCP server's bundled native source to include the date-picker fix.

  Check that Corepack can run the consumer's pinned pnpm before rollout changes dependency declarations.

## 5.2.1

### Patch Changes

- Add human-readable titles to the Lumen MCP tools so Claude can display their names in the connector directory. Tool names, inputs, and read-only behavior are unchanged.

## 5.2.0

### Patch Changes

- Refresh the bundled project overview with the free Astro starter, GitHub source, source download,
  and customization walkthrough.

## 5.1.0

### Patch Changes

- Refresh the bundled release manifest and usage guidance for Lumen 5.1.0.

## 5.0.0

- Refresh the bundled v5 migration contract and documentation with default-palette review and current theme guidance.

- Default migration discovery to the bundled release manifest while retaining explicit v4 targets.

- Refresh default light and dark tokens in the bundled catalog.

Keep Input discovery and versioned portable skill guidance aligned with the v5 package contracts.

- Keep mobile article contents focus and disclosure cleanup when the shared runtime handles fragment navigation. Avoid a second scroll after enhanced navigation.

### Minor Changes

- Add an explicit v5 migration contract and target-version audit evidence. `lumen migrate v5` keeps
  source unchanged and separates compatibility reviews from optional modular delivery and recipe
  adoption. Dependency changes remain opt-in. MCP migration guidance accepts a v5 target while
  preserving the v4 contract. Candidate status is separate from publication approval and availability.

- Add editable Astro code-example and share recipes using selective primitives. Preserve full-source
  copy, highlighted Markdown slots, native disclosure fallbacks, native-share cancellation and focus,
  and stale-result protection. Publish dependency and setup metadata through registry and MCP discovery.

  Enhance the editorial product video recipe with deferred captions, one transcript disclosure,
  navigation pause, loading feedback, and explicit media retry. Keep the close control above a long
  transcript and move focus to the native player after retrying.

### Patch Changes

- Add editable React and Elements article-reading, site-search-dialog, and image-viewer recipes using selective controls and component styles. Preserve native recovery links, discard stale search results, cancel requests on cleanup, and reconnect Elements controllers on remount.

## 4.4.0

### Minor Changes

- Add an Astro editorial recipe family with five independent components adapted from the website
  4.1.0: cover spread, introduction, content card, replacement notice, and contact panel. Install
  with `lumen add editorial --target astro`; copied components use public Lumen primitives,
  explicit content inputs, unique caller-owned heading IDs, and scoped semantic-token styles.

  Add a shared-source gallery preview and usage guidance. Recipe discovery reports available
  frameworks and rejects unsupported targets. Existing recipe install metadata remains compatible.

- Add installable Astro recipes for article reading, site search, and image inspection. Article
  reading composes scoped progress, heading navigation, and a mobile disclosure. Site search
  accepts an app-owned search provider and handles keyboard navigation and retry states. Image
  viewer opens optimized media in an accessible dialog with zoom, captions, and a direct-file link.

  Astro also exports the shared `LumenMediaViewportLabels` type for localized viewer controls.

### Patch Changes

- Add article-scoped progress, code tab overflow cues, manual clipboard recovery, and control over the optimized cover image fallback format. Synchronized Astro tab groups update without moving focus or scrolling the page.

- Add four Astro compositions to the editorial recipe family: a testimonial spotlight, a linked timeline, a site footer, and a video dialog with a transcript and direct file fallback.

- Refresh the release dependency graph to body-parser 2.4.0 and undici 8.12.3, fixing the compressed
  request-body denial of service and three undici advisories. Raise the existing qs override to
  6.16.1 to satisfy body-parser's declared dependency range. Existing local security patches and
  the production audit gate remain enforced. These versions describe Lumen’s workspace lockfile.
  For existing MCP installations, refresh the consumer lockfile and verify Express resolves
  body-parser 2.4.0 or later. Updating Lumen MCP alone does not enforce that resolution.

- Add opt-in, localizable `scrollCue` guidance to Astro Code blocks and scrolling Tables.
  One shared runtime shows the message and describes the native scroll region only when
  content overflows. It follows resize, font loading, hidden panels, and Astro navigation,
  preserving existing descriptions, keyboard scrolling, copy controls, and no-JavaScript content.

  Expose the `scroll-cue` styling slot and document the Table runtime requirement when opted in.

## 4.3.0

### Patch Changes

- Require patched Zod 4.6.7 to reject oversized constrained collections before parsing their elements.

- Reject surrounding whitespace in MCP record keys instead of trimming and silently merging distinct entries. Canonical catalog and package names retain their existing behavior.

- Keep Anchor highlighting aligned with native fragment navigation after text resizing. All web
  adapters now share `getLumenActiveAnchorIndex`, which honors root scroll padding and heading scroll
  margins as well as the configured activation offset, with one CSS pixel of rounding tolerance.
  React and Elements no longer select the last heading merely because the page cannot scroll.
  Handle mixed CSS percentage/length padding, one-pixel document overflow, and malformed fragment
  escapes consistently. `decodeLumenAnchorFragment` preserves literal percent signs in heading IDs.

  Allow Pill labels to wrap inside narrow containers while keeping their count affix together.
  Cap the corner radius so multiple lines remain inside the border.
  Increase inactive Anchor text contrast and let Pill counts inherit the label color so small text
  remains readable in light and dark themes. Linked pills use brand text and on-brand foreground
  colors for contrast through hover and keyboard focus.
  Existing component props and markup remain supported; no consumer wrapper is required for plain
  text labels. Regenerate the shared critical styles and MCP usage data with these contracts.

- Add an optional Tailwind CSS v4 theme bridge through `tailwind.css`, mapping Lumen semantic colors to utilities that follow root and nested themes. Include the bridge in `lumen init --tailwind`, preserve standalone CSS, and document framework setup, cascade order, component customization, and Preflight choices.

## 4.2.0

### Patch Changes

- [#105](https://github.com/santi020k/lumen/pull/105) [`06cbe59`](https://github.com/santi020k/lumen/commit/06cbe5936fc28c4fd6ea955ee770deac9e06d461) Thanks [@santi020k](https://github.com/santi020k)! - Default AI guidance to enhanced Select and searchable Combobox controls for web products, while preserving NativeSelect for explicit platform-picker requirements.

## 4.1.0

### Patch Changes

- [#103](https://github.com/santi020k/lumen/pull/103) [`1b6ca9a`](https://github.com/santi020k/lumen/commit/1b6ca9acaa04a411a93259c1adc35245436f1c99) Thanks [@santi020k](https://github.com/santi020k)! - React DatePicker, Calendar (including `useCalendar` roots), and InputOTP now render
  `data-ui-owner="react"`, and the document-wide Elements enhancers skip owned roots. On pages that
  register Elements before or after a React island mounts, the React DatePicker keeps its trigger id
  and label association, Calendar selections reach React state, and InputOTP segments stay rendered by
  React. Standards-based `data-ui-*` markup and `lumen-*` elements are enhanced as before.

- [#103](https://github.com/santi020k/lumen/pull/103) [`131c5a9`](https://github.com/santi020k/lumen/commit/131c5a9f75a0b6196574f18c3ebc1451fd78ecd4) Thanks [@santi020k](https://github.com/santi020k)! - Align Select and `useSelect` keyboard and dismissal behavior with the Astro reference. Space opens
  the listbox and selects the focused option unless it continues an active typeahead query, moving
  focus outside the field closes the listbox, and Select passes its `aria-label` or
  `aria-labelledby` to the listbox. Opening with Space, Enter, the arrow keys, Home, End, or
  typeahead now focuses the option after the listbox renders, so the selected option receives focus
  in browsers that cannot focus hidden content.

  Refresh the MCP Select example to include the listbox's accessible name.

## 4.0.0

- Animate bar geometry and filled line-chart areas inside ChartMotion using stable decorative identities, while keeping accessible chart data immediate.

- Add mouse and pen drag panning and extend WorldMap zoom to 800%. Render the selection outline above all country fills with rounded joins so neighboring regions cannot clip it or produce spikes at high zoom.

- Rebuild DeviceFrame hardware with tapered laptop decks, curved desktop stands, rounded phone glass, separate side rails and controls, and tablet home recesses. Support white, black, and custom hex finishes through the color prop or attribute while preserving screen content and iframe viewports.

- Add separate MacBook Air and iPad Pro device presets with a tapered deck and even tablet bezels, and refine MacBook Pro hardware with a display notch and full front edge. Improve DeviceFrame documentation with individual device slides, Lumen content, finish controls, and copyable image, HTML, and iframe examples.

- Correct the bundled component runtime-event references for Tabs, Transfer, Cascader, TreeSelect, ThemeToggle, and ThemeBuilder so agents receive the same event ownership as the documentation.

- Add accessible WorldMap zoom in, zoom out, and reset controls across web adapters, with center-preserving scaling, native viewport scrolling, bounded zoom, and localized control labels. Split the dotted and solid documentation examples into independent framework code panels using Lumen semantic colors.

- Add cursor-centered modified-wheel zoom and fitting to highlighted countries, with an optional regional initial view and localized fit controls. Organize npm packages by purpose and add dedicated WorldMap navigation and destination guides with separate framework examples.

- Make the React command-center recipe filter results with local state, show an empty search result, and support arrow keys, Home, End, and Escape without an Astro runtime.

### Minor Changes

- Add controlled media viewport, thumbnail and filmstrip primitives, persistent comparison modes, and installable Studio workspace, adjustment and processing recipes. Keep media services and export host-owned. Include interactive qualification examples and native adapter contracts.

- Add WorldMap for Astro, React, and Web Components with dotted and solid styles, highlighted countries, labeled markers, country selection, theme customization, and reduced motion. Ship public-domain country geometry behind an explicit core subpath, with no runtime requests or new dependencies.

- Add DeviceFrame for laptop, desktop, iPhone-style, Android-style, and tablet demonstrations with
  slotted HTML, images, fixed iframe viewports, orientation, shell tones, and configurable screen sizes.

### Patch Changes

- Refine DeviceFrame with MacBook Pro, iMac, and Pixel presets, minimalist matte frames, camera details, side buttons, and simple bases. Reserve hardware space for live HTML and iframe content, and let phone images fill the glass. Refresh the interactive gallery and retain all generic device presets.


- Add exact localized AmountField drafts across web adapters and a React Hook Form controller.
  Add opt-in MessageScroller following and reader-anchor preservation. Introduce consumer upgrade
  review signals, semantic theme diagnostics, and installable React form and operational-record recipes.

- Add an optional search kind filter so agents can retrieve only components, native components, recipes, tokens or rules before applying the result limit. Existing searches retain their default behavior.

### Minor Changes

- Add CalendarHeatmap, FunnelChart, and BoxPlot across web and native adapters with shared validation,
  semantic chart colors, localized formatting, responsive layouts, and accessible exact data.
  Calendar heatmaps use explicit Gregorian date-only ranges; funnels preserve supplied stage order;
  box plots accept precomputed quartiles, whiskers, and outliers without performing application statistics.

- Add canonical Default, Studio and Glass appearance presets, scoped web styling and ThemeBuilder radius, spacing and border customization. Native adapters expose preset palettes and explicit surface material with opaque fallbacks. Swift and Compose consumers must rebuild for the updated theme and surface signatures; see the appearance presets guide.

- Add Compose TopAppBar, SwipeActions, MultiSelect, RangeSlider, and AdaptiveListDetailScaffold.
  Keep selection, navigation, persistence, and destructive operations application-owned; provide native
  Material behavior, localized accessibility labels, disabled states, and Android reference examples.

- Refine v4 reading rhythm and responsive page gutters, allow interactive Card content to overflow,
  and wrap long actions in wrapping Stacks. Move media clipping into AspectRatio when upgrading.
  Container gutters now grow from 16px to 32px; override --ui-container-gutter to preserve fixed
  product gutters. Prose and Typography trim their outer child margins and separate headings from
  preceding paragraphs. Add four installable content-flow recipes for all web adapters and return
  complete framework examples through MCP recipe discovery.

  Elements Stack now honors align, justify, and wrap attributes, including boolean-presence wrap,
  so installed compositions wrap long actions consistently across the web adapters.
  Include CLI starter templates in the published umbrella package and verify all twelve new
  compositions install from a packed consumer, rather than only from the repository checkout.

- Prepare the v4 content-flow contract: canonical gap sizes, semantic related/group/section gaps,
  Card density and parent-owned part spacing, wrapping footer actions, and generated spacing tokens
  available through CSS and MCP. Explicit md/lg/xl layout gaps now mean 12/16/24px; migrate old
  16/24/32px layouts to group/xl/2xl. Default Stack/Grid spacing remains 16px. Comfortable Card
  insets become 24px, and direct child margins no longer stack with layout gaps.

- Add complete page-header and section-header recipes for Astro, React and Elements with localized
  navigation and action labels, optional metadata, heading hierarchy, and wrapping actions.

  Honor a caller-provided accessible navigation label in Astro Breadcrumb.

- Add Android Compose TimeField, Autocomplete, NumberField, and PullToRefresh contracts and discovery.
  Time selection confirms drafts; autocomplete exposes host-owned results and recovery states;
  numeric entry preserves localized drafts with exact decimal steps; refresh remains host-controlled
  and includes an accessibility action. These are additions to the unpublished Lumen 4 candidate.

- Add Compose PasswordField, InputOTP, Tooltip, and ImageComparison with native autofill hints,
  controlled code normalization, Material tooltip behavior, and accessible image adjustment.
  Include Android playground examples, localized documentation, and reviewed public API baselines.

- Add Histogram and WaterfallChart to the web catalog with explicit data contracts, shared geometry,
  validation, accessible summaries, and source tables. Add continuous numeric and time axes,
  reference annotations, optional keyboard and pointer inspection, interactive legends, and cursor
  synchronization to LineChart. React supports controlled cursor selection.

  Heatmaps now label axes, display a sequential or diverging color legend, and mark missing cells
  distinctly from measured zero. Duplicate coordinates use the first observation consistently.
  Existing category line spacing remains the default. Native component coverage is unchanged.

### Patch Changes

- Reject malformed Astro action errors and inherited icon names, preserve plain markup prose without syntax highlighting, and normalize form-error records whose field is named `fields`, exclude blank numeric chart coordinates, preserve literal slash-star text during markup migrations, and detect existing recipe conflicts before writing files.

  Validate externally associated native form controls on submission in Astro and Web Components.

  Keep timed toasts paused while hovered or focused, without subtracting elapsed time twice.

  Preserve localized password-toggle labels, accessible avatar fallback names and tree levels,
  correct listbox ownership, tolerate non-finite animation precision, and apply the final batched
  scroll-reveal visibility state.

  Restrict schedule drops to their actively dragged event, clear interrupted resizing state, and
  generate unique Astro runtime IDs without depending on `crypto.randomUUID`.

  Reject inherited search-alias dictionary properties instead of crashing MCP search.

- Add opt-in Astro chart drilldown with matching pointer and native keyboard actions, localized
  action labels, and validated data identity events. Keep actions available when tables are hidden.

- Add BulletChart across Astro, React, Web Components, React Native, SwiftUI, and Compose.
  Compare actual values with targets and labeled qualitative ranges using an honest zero-inclusive
  domain. Preserve missing measurements, localized exact data, responsive typography, and native
  accessibility. Existing chart APIs remain compatible.

- Correct the bundled React editor and theme builder examples to use accessible controls and public
  Lumen form primitives, keeping the MCP reference aligned with the documentation.

- Add opt-in datum actions to all seven Elements data charts. Share validated pointer and native
  button payloads, localize action labels, retain focus across data updates, and clean up controllers
  on disconnect. Astro's runtime leaves Elements-owned chart hosts to their adapter.

- Repair chart data disclosures with full-width controls, bounded keyboard scrolling, and sticky
  headers across the web adapters. Add WaterfallChart and Histogram to React Native, SwiftUI, and
  Compose, with matching invalid-input behavior, exact values, and native expandable data lists.

- Bring labeled sequential and diverging heatmaps to React Native, SwiftUI, and Compose with
  numeric legends, explicit missing-value markers, responsive axes, and consistent exact-value
  disclosures. Keep duplicate coordinates deterministic and numeric scaling finite at extreme values.

  Swift and Compose consumers should rebuild for the defaulted heatmap options added in v4.

- Add callback-driven datum actions to all seven React data charts, with localized native buttons
  and matching pointer payloads. Preserve focused action identity across value updates and keep
  Astro's runtime from enhancing React-owned chart roots on mixed-framework pages.

- Clarify border ownership for composed surfaces, including disabling default image rounding inside
  rounded frames and preserving focus indicators when clipping artwork.

- Polish shared Select keyboard activation, accessible popup names, and focus-leave dismissal.
  Use enhanced Lumen selectors for documentation theme and scope controls, retaining progressive
  enhancement and resilient preference handling.

  Refresh compatible dependencies and remove unused MDX support, the duplicate root Next
  declaration, the monolithic MCP SDK, and obsolete dependency overrides. Migrate MCP to the
  split v2 SDK with unchanged stdio, HTTP, and Worker wire contracts. Programmatic consumers
  must use v2 SDK transports and types with the returned server object; see the v4 migration guide.

  Regenerate the shared Lucide catalog with four additional icon names and updated nut artwork.
  Swift exhaustive icon switches must handle the new cases or provide an unknown default.

  Batch React ImageComparison form resets into one scheduled update and cancel pending work
  during cleanup, preserving controlled values and canceled resets.

- Add LollipopChart and DumbbellChart across Astro, React, Elements, React Native, SwiftUI, and Compose.
  The charts preserve missing values, share a zero-inclusive domain, and provide readable exact data.
  Refine BulletChart with a slimmer track, quieter range bands, and a capped target marker.

- Fit line, bar, scatter, range, and combo chart geometry to the available container width. Keep every plotted value visible on phones with readable axis text and a compact plot height, and resize when the container changes.

  Fit web bar charts to narrow cards across Astro, React, and Web Components, reserving more room for horizontal category labels and spacing value-axis labels to avoid overlap.

### Migration, Direction and Data Collections

- Add v3 and v4 source migration previews with optional coordinated pnpm dependency upgrades. Preserve
  explicit v3 layout gaps, report product and native review boundaries, and prevent repeated v4 applies
  from rewriting spacing twice.

  Correct inherited RTL horizontal navigation in tabs, calendars and pane resizing. Add an opt-in
  VirtualList data renderer that mounts only the visible window and focused neighbors, with stable
  keys and a shared DOM controller for Astro and Elements.

### Appearance Presets

- Add Default, Studio and Glass appearance presets with semantic palette and surface customization.
  Glass remains explicit per surface with opaque native fallbacks. See the appearance presets guide;
  Swift and Compose consumers must rebuild for the updated initializer signatures.

### AI Workflow Improvements

- Add version-aware AI workflows with exact installed-package compatibility checks, v4 migration discovery, concrete MCP usage schemas, and English/Spanish search. Preview known static embedded SDK import migrations with `lumen migrate v4`; preserve examples and report dependency and application review decisions before applying changes.

  Package portable plugin 1.1.0 with shared Codex/Claude manifests, a pinned v4 catalog, build/review/migration skills, and an optional read-only Claude reviewer. Add actual authenticated agent benchmarks with independently checked types, browser interactions, accessibility, migration output, and version-mismatch review.

### Major Changes

- Finalize web form visual sizing with visualSize/visual-size on Select, PhoneInput and Segmented, preserving native numeric size. Add conservative literal migration previews and a complete machine-readable v4 breaking inventory. Fix controlled Segmented ownership, Select accessibility/callback/reset behavior, Elements scalar reconnection and reset defaults, and multiple-select submission. Add selective React component and Elements VirtualList imports with measured bundle and packed-consumer checks. Existing root imports remain supported.

- Prepare the coordinated Lumen 4 family from twenty real consumer audits.

  - Make chart axes readable, preserve complete detail labels, center single observations, use
    deterministic duplicate handling, and expose formatted native axes and compact plot layouts.
  - Add controlled date-range drafting with strict calendar bounds, localized labels, and safe
    disabled/read-only behavior. Keep form labels and keyboard focus attached to the active control.
  - Keep server-paginated tables in supplied order with controlled manual sorting, and make dialog
    dismissal and opener restoration explicit for pending and nested workflows.
  - Preserve native hidden semantics, loading-button dimensions, and disabled slotted activation.
  - Give code-copy actions localized success and failure feedback, preserve normal navigation Tab
    order, and improve readable prose and code-theme defaults.
  - Add ImageComparison with a fixed image frame, native range control, RTL support, and matching
    Astro, React, and Web Component contracts.
  - Improve native slider announcements, long text layout, and contextual symbol selection.
  - Refresh usage examples, migration guidance, machine-readable contracts, and the public consumer
    showcase. Token, icon, and form-integration packages join the coordinated major family.

  Migration: use unique stable chart X values, rebuild native consumers for updated initializer
  contracts, and review custom button selectors against the content wrapper. Loading actions now
  prevent repeated activation. See `docs/migrating-to-lumen.md` for the full v4 migration. No
  application data migration is performed, and this candidate is not publication authorization.

## 3.0.1

### Patch Changes

- [#88](https://github.com/santi020k/lumen/pull/88) [`b4af91a`](https://github.com/santi020k/lumen/commit/b4af91a087644fcb430a0e0895eafd4a60a1c251) Thanks [@santi020k](https://github.com/santi020k)! - Prevent line-chart value labels from being clipped by sizing the SVG plot padding from the formatted axis values across Astro, React, and Web Components. Chart data disclosures now use a clear, touch-friendly open and close control instead of the browser's cramped default marker.

## 3.0.0

### Major Changes

- Coordinate Lumen 3 across web and native packages. Swift consumers with exhaustive
  `LumenIconName` switches must handle the synchronized icon cases or add an `@unknown default`
  branch; existing component calls and existing icon cases remain available.

### Patch Changes

- [#73](https://github.com/santi020k/lumen/pull/73) [`95300bd`](https://github.com/santi020k/lumen/commit/95300bd00a5b4e6d1507015f3052c033b975beb2) Thanks [@santi020k](https://github.com/santi020k)! - Keep adaptive Compose content and React Native overlay actions clear of Android system navigation,
  and make React Native alert and sheet content reachable in constrained viewports.

## 2.1.0

### Patch Changes

- Complete the v2 consumer-improvement contracts: localizable chart support copy, semantic native
  chart references and datum tones, richer SwiftUI form composition, adaptive native layouts,
  success actions, contextual React Native fields, complete CopyButton and reveal semantics,
  component-aware diagnostics, explicit shared-library integration boundaries, packed Astro runtime
  coverage, rendered migration checks, and adoption-ready registry output.

- Improve native control semantics and accessibility: preserve semantic SwiftUI button roles,
  expose loading icon buttons and spinner tints, keep disabled quiet Compose buttons transparent,
  allow status messages to reflow, make the full React Native toggle row interactive, preserve its
  supporting guidance, and give native selection rows and search actions density-aware targets.
  Keep compact chip removal independently operable with an explicit WCAG-sized target, and ensure
  React Native toast and banner dismissal controls meet native touch-target guidance. Align native
  live feedback for toast and field-group validation updates, and keep Compose required labels to one
  unambiguous accessibility description.

## 2.0.0

### Patch Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Finalize the Lumen 2 breaking contracts: import the Astro runtime from its dedicated subpath,
  replace the deprecated Sonner viewport name with ToastViewport, reserve native `size` for numeric
  form-control sizing, and move React Native date fields to the optional `datetime` subpath. The v2
  migrator automates the supported source changes, while the Swift surface enums gain the reviewed
  larger semantic roles.

## 1.8.0

### Patch Changes

- [#51](https://github.com/santi020k/lumen/pull/51) [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082) Thanks [@santi020k](https://github.com/santi020k)! - Bring Combobox keyboard behavior into parity across web adapters. Registered Elements comboboxes now filter, traverse, commit, dismiss, and restore input focus, while React combobox options support the same roving Arrow, Home, End, Escape, Enter, and Space interactions.

## 1.7.0

### Minor Changes

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

### Patch Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Bring Combobox keyboard behavior into parity across web adapters. Registered Elements comboboxes now filter, traverse, commit, dismiss, and restore input focus, while React combobox options support the same roving Arrow, Home, End, Escape, Enter, and Space interactions.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Align React Native and Compose cards with the shared native surface scale, and give status bars
  tone-specific icons with product-level overrides so status is not communicated by color alone.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Harden external registry loading and installation with bounded manifest reads, strict manifest
  metadata, relative inline-file paths, duplicate-path rejection, and symbolic-link escape protection.
  Keep self-hosted and Worker MCP transports behind safe JSON error boundaries, expose catalog
  readiness, and fail closed when abuse protection is unavailable. Freeze the MCP, React Hook Form,
  and brand-icon public exports in the reviewed web API baseline alongside the rendering packages.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add the canonical `ToastViewport` contract across web adapters, retain `Sonner` as a deprecated
  1.x compatibility alias, and teach the Lumen 2 migrator to rename imports and custom elements
  without losing viewport configuration or children.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Harden the Streamable HTTP transport for public plugin hosting with complete tool annotations,
  bounded request rates, safe error responses, security headers, and OpenAI domain verification.

## 1.7.0-rc.0

### Minor Changes

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

### Patch Changes

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Harden the Streamable HTTP transport for public plugin hosting with complete tool annotations,
  bounded request rates, safe error responses, security headers, and OpenAI domain verification.

## 1.6.0

### Patch Changes

- [#36](https://github.com/santi020k/lumen/pull/36) [`1c4de1b`](https://github.com/santi020k/lumen/commit/1c4de1bbf7d2414896b04c69f2b6810f10b4a0dd) Thanks [@santi020k](https://github.com/santi020k)! - Add the complete generated cross-platform Lumen icon catalog with 1,777 Lucide-backed interface
  icons and 573 namespaced Font Awesome Free brand icons. Expose semantic names through React Native,
  SwiftUI, and Compose icon and icon-button APIs while preserving custom graphic components, SF
  Symbols, and `ImageVector` values as native escape hatches. Generated packages retain the Lucide,
  Feather, and Font Awesome attribution and license notices. Public platform guides and native
  component references link to the searchable interface and brand catalogs and document each
  platform's generated name syntax and discovery collection.

## 1.5.0

### Minor Changes

- [#33](https://github.com/santi020k/lumen/pull/33) [`dbd8430`](https://github.com/santi020k/lumen/commit/dbd8430aca1f935f4ac1dcb201bda2f4e7f52663) Thanks [@santi020k](https://github.com/santi020k)! - Publish a cross-platform release manifest, expose it through the MCP server, and add
  `lumen doctor-native` for read-only Swift and Compose version, resolver-pin, and theme-placement
  diagnostics. Extend the web doctor with advisory suggestions for likely hand-built dropdown, theme,
  dialog-focus, and keyboard-menu behavior while preserving application-specific compositions.

### Patch Changes

- [#33](https://github.com/santi020k/lumen/pull/33) [`dbd8430`](https://github.com/santi020k/lumen/commit/dbd8430aca1f935f4ac1dcb201bda2f4e7f52663) Thanks [@santi020k](https://github.com/santi020k)! - Add focused watchOS and Wear OS component contracts for round essential actions, circular progress,
  compact statuses, at-a-glance metrics, and wearable list rows. Publish Wear OS through the separate
  `lumen-compose-wear` artifact, make the Swift package genuinely compile for its declared watchOS
  platform, and keep watch lifecycle and domain behavior application-owned.

## 1.4.0

### Patch Changes

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add token-aware `Graphic`, `Backdrop`, and `Illustration` primitives across Astro, React, Elements,
  React Native, SwiftUI, and Compose. Shared decorative presets frame application artwork, add ambient
  patterns behind content, and provide semantic empty, success, error, and offline scenes without
  bundling platform-specific bitmap assets.

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled alert-dialog, sheet, and anchored-menu contracts across React Native, SwiftUI, and
  Compose. Add token-aware share buttons that delegate destination selection to each operating
  system while keeping application content and presentation state host-owned.

## 1.3.0

### Patch Changes

- [#28](https://github.com/santi020k/lumen/pull/28) [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75) Thanks [@santi020k](https://github.com/santi020k)! - Add intentionally platform-specific native controls without requiring artificial adapter parity.
  React Native gains a semantic pull-to-refresh control, SwiftUI gains a bounded date field with
  validation context, and Compose gains a Material floating action button with Lumen intents and sizes.

- [#28](https://github.com/santi020k/lumen/pull/28) [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75) Thanks [@santi020k](https://github.com/santi020k)! - Let SwiftUI and Compose applications integrate product-owned themes through public native APIs.
  Swift palettes now have a public initializer and can be injected without forcing the preferred
  system appearance. Compose can map an existing Material 3 color scheme into Lumen semantic roles,
  preserve explicit product colors, and reuse product typography and shapes through one provider.
  Move consumable Compose plugin versions to the standalone settings boundary, enforce Android lint
  warnings as errors, refresh the native toolchain baseline, and document release-pinned installation.

## 1.2.0

### Minor Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add native component discovery, platform-specific usage and source lookup, native search filters,
  resources, diagnostics, and catalog fingerprints for React Native, SwiftUI, and Compose, including
  the expanded shared feedback, form, chip, and action-group contracts.

### Patch Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add a cross-framework ContextNavigation primitive for pairing a stable product, platform, or
  workspace context with an independently named, horizontally scrollable navigation group.

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Improve package discovery with framework-specific documentation homepages and npm search keywords.

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add canonical cross-platform design tokens, synchronized light and dark semantic palettes, and
  native foundation packages for React Native, SwiftUI, and Jetpack Compose. Ship the first shared
  native primitive slice with theme, text, icon, icon button, surface, button, text field, badge,
  divider, spinner, card, alert, progress, and avatar contracts while preserving each platform's
  native accessibility and interaction model. Adapt SwiftUI control density automatically for
  touch-first iOS and pointer-first macOS applications while keeping one shared component API. Add
  Apple-native settings, selection, empty state, row, banner, metric, section, and status primitives,
  plus macOS shortcut recording and SF Symbols selection based on recurring Lumen application needs.

## 1.1.0

### Minor Changes

- [`e5a6b36`](https://github.com/santi020k/lumen/commit/e5a6b366ed28a5513c375afb3f36ac26117b749f) Thanks [@santi020k](https://github.com/santi020k)! - Make `lumen doctor` workspace-aware, ignore generated build trees, parse real adapter imports,
  recognize controlled Astro toggles, and deduplicate diagnostics. Preserve native form-control
  `size` across adapters while adding explicit Astro `visualSize` and Elements `visual-size` styling
  contracts with pre-1.0 alias compatibility.

## 1.0.0

### Major Changes

- [#13](https://github.com/santi020k/lumen/pull/13) [`da44247`](https://github.com/santi020k/lumen/commit/da44247c127a77744bdd84ace78b85a9ba586839) Thanks [@santi020k](https://github.com/santi020k)! - Release Lumen 1.0 with stable public component, token, styling, framework, registry, and MCP
  contracts. Remove the deprecated `surface="glass"` overlay alias and
  `ui:datatable-selection-change` event; use the `glass` prop or attribute and
  `ui:data-table-selection-change` instead.

### Minor Changes

- [#13](https://github.com/santi020k/lumen/pull/13) [`6e84499`](https://github.com/santi020k/lumen/commit/6e84499b05e1e3cda0087e686db88663de351c48) Thanks [@santi020k](https://github.com/santi020k)! - Add compound Card and Stat parts, stable styling contracts, wrapper-safe React composition,
  framework behavior metadata, chart formatting and presentation controls, sibling-derived registry
  recipes, and integration diagnostics with canonical setup generation.

- [#13](https://github.com/santi020k/lumen/pull/13) [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914) Thanks [@santi020k](https://github.com/santi020k)! - Add arbitrary-text CopyButton behavior, hydrated Progress updates, richer accessible Anchor
  scroll-spy navigation, and semantic Item hosts across framework adapters.

- [#13](https://github.com/santi020k/lumen/pull/13) [`32448b0`](https://github.com/santi020k/lumen/commit/32448b02030177788ebcdbb4ee91eb55f3bbfbff) Thanks [@santi020k](https://github.com/santi020k)! - Add native-first form contracts and the Form, FieldError, ErrorSummary, PasswordField,
  CheckboxGroup, ListBox, Container, Stack, Grid, and VisuallyHidden components across Astro, React,
  and Elements.

  Ship an optional React Hook Form adapter package, Astro Actions error normalization, form-associated
  custom element behavior, accessible validation and error-summary focus, documented serialization,
  and generated registry and MCP metadata.

## 0.4.0

### Minor Changes

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Add a document-aware `ScrollProgress` primitive across Astro, React, and Web Components. Extend
  `Anchor` with heading depth metadata and add `neutral`, `brand`, and `outline` variants to `Pill`.

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Add shared chart contracts, geometry helpers, visualization tokens, and accessible `Sparkline`,
  `BarChart`, `LineChart`, and `PieChart` components across Astro, React, and Web Components. The new
  pie renderer defaults to a donut, supports part-to-whole legends and center content, and includes
  a revealable semantic data table. Expand `Chart` with standard heading, description, value, and
  caption composition while preserving custom plot children.

### Patch Changes

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Use the canonical Santi020k Montserrat family stack across Lumen interface text, including generated
  Watermark tiles, while keeping font loading and the `--ui-font` override under application control.

## 0.3.0

### Minor Changes

- [#7](https://github.com/santi020k/lumen/pull/7) [`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f) Thanks [@santi020k](https://github.com/santi020k)! - Add `CodeTabs` to the shared catalog with accessible, synchronized, copyable code examples across
  Astro, React, custom elements, and MCP discovery.

## 0.2.0

### Minor Changes

- [`6129409`](https://github.com/santi020k/lumen/commit/61294095ee60bbafa0f8815b57ac815d52224c8e) Thanks [@santi020k](https://github.com/santi020k)! - Make MCP discovery framework-aware and release-verifiable. Component usage now includes authored
  React hook/controller examples, Astro runtime setup, custom-element registration, richer Elements
  examples, and corrected runtime event contracts. Natural-language search supports partial
  multi-component product queries, aliases, framework filtering, and normalized recipe names.

  Add `lumen_get_meta` and `lumen://meta` with deterministic catalog and package provenance, support
  Node.js 20.20+, keep the MCP versioned with framework releases, reject stale generated snapshots in
  CI, and smoke-test the packed package through a real external stdio connection.

  Add a catalog manifest and diff workflow, deterministic connection diagnostics, a self-hostable
  Streamable HTTP entrypoint, and release evaluations that benchmark natural-language search, exercise
  every framework contract over MCP, parse Astro and Elements examples, and type-check every generated
  React example against the package.

### Patch Changes

- [`81bf725`](https://github.com/santi020k/lumen/commit/81bf7256a1091b0e05cdbf919b5b42691ab861d8) Thanks [@santi020k](https://github.com/santi020k)! - Add wrapped block-code output across framework adapters, refine native accordion disclosure styling,
  and teach the registry and MCP catalog that Astro motion primitives require styles and
  `UIPrimitives`.

- [`485ef4b`](https://github.com/santi020k/lumen/commit/485ef4bc2d56969ba7292ff009c31877cbc3c627) Thanks [@santi020k](https://github.com/santi020k)! - Add a flush Accordion variant for compact FAQ and content-led disclosure lists.

- [`d7a8a84`](https://github.com/santi020k/lumen/commit/d7a8a8408c03c0c3005e7f0f515e815b59c51c17) Thanks [@santi020k](https://github.com/santi020k)! - Stabilize the existing catalog without adding components: complete the typed API reference, add
  cross-framework class and behavior contract checks, enforce coverage and bundle-size budgets, load
  motion controllers only when matching Astro primitives are present, and adopt
  `ui:data-table-selection-change` while keeping the previous DataTable event as a compatibility
  alias until Lumen 1.0.

## 0.1.0

### Minor Changes

- [`a32b14d`](https://github.com/santi020k/lumen/commit/a32b14ddaac5cd8fcc939ae26008c84479e1ad0f) - Add `@santi020k/lumen-mcp`, a Model Context Protocol server that lets AI agents list components,
  read framework-aware usage and source, inspect recipes, search the catalog with ranked
  natural-language matches, and fetch Lumen tokens and agent rules over stdio. Ship validated
  structured tool outputs, browsable `lumen://` resources, a self-building local launcher, and a
  reproducible metadata snapshot generated from the registry, framework source, and documentation.

- [`4760e13`](https://github.com/santi020k/lumen/commit/4760e13631d7c5f84540eaf5013c22325481a2b7) - Preserve framework-native image optimization, lazy-load native images by default, and add opt-in
  dark-theme inversion for monochrome artwork.

### Patch Changes

- [`0b0c038`](https://github.com/santi020k/lumen/commit/0b0c03827675cbe9763a15e1e885a4648ea273e8) - Improve SpeedDial with rendered action icons, polished directional motion, an initial-open option,
  and complete click, dismissal, and keyboard menu behavior.
