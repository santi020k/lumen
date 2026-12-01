# @santi020k/lumen-core

## 6.0.0

### Major Changes

- Remove the 48 renamed Lucide icon re-exports (for example `CircleAlert`, `Trash2`, `Bold`) from the
  static web icon exports. Import the current names (`CircleExclamationPoint`, `Trash`, `LetterB`);
  `docs/releases/v6.0.0.md` lists every rename.

- Remove deprecated core aliases. Use `lumenCssColorTokens.light` and `.dark` instead of `lumenColors` and `lumenDarkColors`, `lumenChartCssColorTokens.light` and `.dark` instead of `lumenChart` and `lumenDarkChart` (now exported from the root entry), `lumenLocales`, `LumenLocale`, and `resolveLumenLocale` instead of `lumenDateLocales`, `LumenDateLocale`, and `resolveLumenDateLocale`. `exportThemeFigmaVariables` is no longer public; export a complete Figma variable collection with `exportLumenThemePackFigma`, or use `exportThemeBuilderValue(tokens, scheme, 'figma')` for the single-mode theme builder output.

- Remove legacy icon name aliases. The runtime icon registry no longer resolves former Lucide names such as `alert-triangle`, `triangle-alert`, `trash-2`, `home`, or `bold`; use the canonical Lucide names (`triangle-exclamation-point`, `trash`, `house`, `letter-b`), and `lumenIconNames` lists only canonical names. Run `lumen doctor` to find `removed-icon-name` usages.

### Minor Changes

- Add an opt-in `layout="responsive"` to Dialog. It stays a centered panel on wide screens and becomes
  a full-width bottom drawer at 40rem and below, sliding up from the lower edge with its padding clear
  of the home indicator. It stays the same dialog element, so typed values survive a rotation.
  `centered` remains the default.

- Add cycle-safe collection movement, optional table width/order/pinning controls, and reviewed record
  editing with retained drafts and uncertain-outcome reconciliation. Ship complete React record,
  conversation and collection recipes with runnable local demonstrations. Conversation recipes include
  separate threads, editable response versions, cancellable uploads and streaming, citations, tool
  activity and explicit approval callbacks without automatic persistence.

- Add the optional KinJar product theme for family money apps: an oat canvas, sprout-green actions, a honey accent, deep night ink and generous rounded controls, with a matching night-garden dark scheme. Every text and line pair meets WCAG AA in both schemes. Import `styles/themes/kinjar.css` and set `data-lumen-preset="kinjar"` on the web, or use `kinjarTheme`, `LumenNamedTheme.kinjar` and `LumenNamedThemes.Kinjar` on React Native, SwiftUI and Compose. Full CSS includes KinJar.

- Add three optional product themes with bundled open-licensed fonts. Luminous pairs cool neutrals and cyan-teal actions with Manrope, pill buttons and soft brand-tinted shadows. Luminous remains an optional product theme. Voltage is a dense product theme with graphite neutrals, indigo actions, Inter, tabular numbers, ring outlines and compact controls on fine pointers. Signal is a graphic theme with vermilion actions, Bricolage Grotesque display headings, 1.5px ink borders and solid offset shadows. Import `styles/themes/<name>.css` and set `data-lumen-preset="luminous|voltage|signal"` on the web; each stylesheet self-hosts its OFL font from `fonts/` and loads it only when themed text renders. React Native, SwiftUI and Compose expose the same themes with bundled variable fonts. Font licenses ship in `FONT_NOTICES.md`.

- Add validated portable light/dark theme packs with lossless JSON, paired Figma appearance export/import,
  scoped CSS, and editable React Native, SwiftUI and Compose theme output with explicit unsupported
  mapping reports. Preserve the existing single-mode theme export contracts.

  Add French, Portuguese and Arabic date-control messages alongside English and Spanish, with regional
  locale fallback and explicit product-copy overrides. Provide opt-in shared loading, empty, error,
  validation and announcement messages in all five languages for public component composition.

- Adopt Theme 4 neutral surfaces with violet accents for the santi020k themes and refresh
  compatible runtime dependencies. Preserve accessible muted text contrast across web and
  native adapters. The documentation shell now uses self-hosted Inter typography.

  Consumers using the santi020k themes should review their visual baselines and custom color
  overrides. Other Lumen theme typography remains unchanged.

- Tune the default Lumen status and chart colors to the brand palette. Danger, success, and warning
  now meet 4.5:1 as text on light surfaces, destructive buttons use white text on a deeper red, and
  chart series 3–8 are less saturated while keeping 3:1 against surfaces.

  Polish component states: loading buttons keep their label, disabled buttons use flat neutral colors,
  only solid buttons lift on hover, the select chevron is a line chevron, glass fields keep a visible
  border and chevron, and an alert with a leading icon places it in its own column with a tone color.

  Remove doubled table borders: the last body row and its row header no longer draw a line under
  the frame, row headers share the body divider tone, prose table rules no longer restyle Table or
  DataTable markup, and sticky-column tables give the whole header row the pinned cell's fill.

- Add the optional Clay product theme: a cream canvas with white surfaces, terracotta actions, an amber accent, warm neutral text and rounded controls, with a matching warm charcoal dark scheme. Import `styles/themes/clay.css` and set `data-lumen-preset="clay"` on the web, or use `clayTheme`, `LumenNamedTheme.clay` and `LumenNamedThemes.Clay` on React Native, SwiftUI and Compose. Full CSS includes Clay.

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

- Add the `santi020k-mono-light` and `santi020k-mono-dark` web themes to `styles/themes/santi020k.css`. They pair ink-on-white and white-on-near-black surfaces with ink actions, keep the santi020k violet for charts through `--ui-website-brand`, and share the santi020k editorial component styling. The `santi020k-light` and `santi020k-dark` themes also adopt the Theme 4 neutral surfaces and violet accents in this release.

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

### Patch Changes

- Polish the Luminous, Voltage, Signal and KinJar themes on phones. On touch devices and viewports up to 40rem, form fields use 16px text so iOS Safari no longer zooms the page when a field gains focus, and buttons, fields and menu options keep 44px touch targets without a density attribute. On narrow viewports, cards use a 1rem inset so content gets more width. KinJar also aligns statistic and table numbers with tabular figures. Desktop layouts and the classic themes are unchanged.

## 5.3.0

### Minor Changes

- Add CheckboxCard and RadioCard compositions for descriptive choices with visible native
  selection indicators, labels, descriptions, decorative icons and metadata. Preserve native
  form values, reset, keyboard behavior and validation, with outline/soft surfaces and clear
  selected, focus, invalid and disabled states across the web adapters.

- Add scoped compact, comfortable, and spacious web density through `data-ui-density`, coordinating
  controls, form gaps, cards, menus, and table cells. Nested scopes reset density independently of
  theme; coarse-pointer and narrow layouts preserve control targets and readable input text.

  Differentiate readonly controls, preserve invalid feedback during hover and keyboard focus,
  reflect native validation feedback, and make keyboard focus distinct from selected menu options.
  Existing layouts without a density attribute retain their dimensions.

- Add safe system typography choices and flat elevation to ThemeBuilder across web adapters. Extend the theme workbench with density and shareable appearance controls.

### Patch Changes

- Keep component entry animations and portrait/particle keyframes in their selective styles,
  avoiding unrelated animation CSS on static routes.

- Keep floating-panel focus owned across open, closed, and nested shadow roots. Follow panel
  relocation, refresh root observers and containing-dialog listeners, and preserve external
  focus when closing the panel.

- Bound chart tick requests to 2–4096 ticks, using five for nonfinite counts. Keep ticks finite,
  distinct, and strictly increasing across extreme finite domains and millisecond timestamps.

- Scan theme CSS and YAML, Markdown, and Markup code in linear time for adversarial inputs.
  Preserve complete Unicode and escaped CSS identifiers, first-declaration and whitespace-only
  values, contiguous code token offsets, and attributes containing quoted `>` characters.

- Ignore inherited properties when filtering and sorting records, resolving device presets, and
  handling rich-text and media-viewport shortcuts. Preserve explicitly owned record fields,
  literal locale labels in templates, and consistent normalization of record-based form errors.

- Reject malformed or nonfinite HSL exports while preserving hue wrapping and channel clamping.
  Validate recurring events even for zero occurrences and reject fractional day intervals;
  preserve zero and negative integer intervals, validation precedence, and date overflow errors.

- Parse localized negative amounts and decimals containing RTL direction marks. Keep the
  AmountField caret after a leading decimal point and preserve its previous state when `setValue`
  rejects a draft. Fall back safely when phone-country sorting receives a malformed locale.

## 5.0.0

- Share selective component delivery and React server export metadata through the component-delivery entry for CLI and Figma tooling.

- Resolve built-in appearance presets against the nearest named or explicit light/dark boundary while retaining scheme-specific shadows and optional CSS delivery.

- Use warm paper and charcoal surfaces, clearer muted text and coordinated cyan chart accents in the default palette.

### Minor Changes

- Move focus to local Anchor destinations consistently across web adapters without replacing native
  hash scrolling or history. Preserve modified and canceled navigation and authored tab order,
  use the rendering document in React and Elements, and prevent duplicate Astro runtime ownership.

- Add an opt-in editorial Prose appearance across the web adapters, with a configurable reading measure, clearer section hierarchy, attributed quotations, and connected native figure captions. Keep authored HTML and component-owned figures intact, including Code and charts.

  Adopt the shared appearance in documentation migration/theme guides and expand the editorial article guide with semantic quotations and media.

  The editable article-reading recipes print article text without contents controls or reading progress.

- Ship Lumen light and dark in selective CSS. Add Studio, santi020k, Paper, Field, and glass independently with optional style imports. Paper and Field support light and dark reading surfaces and forms. The full stylesheet includes every appearance. The santi020k web theme includes the website’s editorial type, section spacing, paper cards, ink actions, and shared website colors from `@santi020k/theme/site.css` with increased-contrast support.

- Preserve ThemeBuilder code typography and PromptComposer spacing when primitive styles load after compound styles.

- Improve success badge text contrast in both themes and branded code-token contrast while retaining semantic colors.

- Refresh the Lucide catalog while preserving legacy static web exports through canonical aliases. Upgrade compatible stable runtime dependencies and regenerate phone metadata.

- Deliver shared foundation and component CSS through the existing packages. Astro components now
  import their own styles automatically; React and Elements can import `styles/foundation.css` once
  and `styles/components/<kebab-name>.css` where needed. Full and critical styles remain supported.
  Icon defaults use low specificity so component state and sizes survive shared CSS chunk ordering.
  Generated style dependencies include manual-copy recovery and dynamically created toasts.

  Web adapters no longer install the umbrella CLI or expose its binary. Install `@santi020k/lumen`
  as a development dependency to continue using `lumen add`, discovery, and diagnostics. Runtime styles
  resolve through Core, so adapters no longer require the umbrella package or its TypeScript tooling.

- Expose focused locale and native-input helpers and complete the chart helper entrypoint. Keep React Native imports on these entrypoints to avoid loading the unrelated web icon lookup catalog in native bundles.

- Expose selective reading, search, and dialog controls without importing the full adapter catalog. Full and selective Elements registrations share constructors. Add article-scoped reading progress to React and Elements.

  Narrow per-control entries keep implementation helpers private, and the core loading helpers have a lightweight public subpath.

  Keep focus inside an Elements native dialog when a delayed close event arrives after reopening it.

- Expose matching stable Timeline item, ThemeToggle icon, and WorldMap frame/control parts across web
  adapters. ThemeToggle accepts `--ui-theme-toggle-icon-size`. Elements Timeline decorates native list
  items without replacing their content or listeners and provides a selective registration entry.
  Empty Elements ThemeToggle controls receive accessible default icons and reconnect without duplicate
  click handlers. Doctor guidance recognizes the same shared styling contract.
  Elements SkipLink reveals its host when the native child receives focus and preserves link contrast.

- Honor explicit reveal thresholds across web adapters. Keep tall or clipped content visible when its
  threshold cannot be reached, and bypass decorative hiding for keyboard focus and reduced motion.
  Skip layout measurements in offscreen, browser-skipped content until it renders.
  Clean up reveal observers on navigation, disconnection, and unmount.

### Patch Changes

- Add four Lucide icons: Circle Fading Check, Opacity, Package Pen, and Package Question Mark.

- Offer opt-in manual code-copy recovery consistently across the web adapters. React Code and
  CodeTabs accept recoveryLabel; Elements accepts recovery-label and inherits it from code tabs.
  Recovery preserves exact source in a labelled read-only field, selects on focus without taking
  focus, survives transient feedback, and clears after successful retry or a tab change. Source
  updates invalidate pending recovery in React and Elements. Astro recovery now has a visible
  label and shared layout, including narrow screens and print output.

  Give Elements block Code a block formatting context so pointer interaction and framing work in
  WebKit. Astro's copy runtime leaves React- and Elements-owned controls to their own adapters,
  avoiding duplicate clipboard operations on mixed-framework pages.

- Support opt-in manual CopyButton recovery in React and Elements, matching Astro. Failed clipboard
  requests retain the complete value in a labelled read-only field, without moving focus. Successful
  retries clear recovery, and changed inputs or disconnected controls cannot restore stale results.

  Hide manual clipboard recovery fields in print output across the web adapters.

- Keep one owner for media borders and corners across AspectRatio, CoverImage, DeviceFrame,
  ImageComparison, MediaViewport, and MediaThumbnail, including selective Image style imports.
  Preserve component-owned figures, captions, media, and link focus geometry inside Prose. Keep
  avatar, flag, attachment, and QRCode images from inheriting article corner rounding.

  Give custom-element media frames and reading surfaces block layout, and replace the AspectRatio
  docs' clipped Cards with actual media examples. Card retains visible interactive overflow.

  Image wrappers pass radius and fit to native image children, and AspectRatio keeps picture media
  sized to its frame even when Image styles load later. Explicit Image fitting remains available.

- Keep focused SkipLink labels within narrow viewports, align them with reading direction, and
  respect reduced motion. The docs site uses the shared component for its main content shortcut.

- Use the theme’s foreground color on solid web badges so the label stays readable on light brand fills in dark mode.

- Add an opt-in editorial Code appearance with a code icon and visible localized copy feedback. Make block headers wrap at narrow widths and keep copy targets at least 44px without scaling on press. Improve code printing and adopt compact, expandable examples with exact-source copying and overflow hints in the documentation.

- Restore the outlines and diagonal strokes of the empty, success, error, and offline illustrations across the web adapters.

- Preserve public Image radius props inside default and editorial Prose. Generic article image rounding no longer overrides `radius="none"` or other explicit Image radii, so a figure can own its outer border and corner clipping without rounded gaps between the image and its caption.

- Keep destructive web alerts and toasts readable on their tinted surfaces in light and dark themes.

- Refine editorial Code headers with deliberate metadata hierarchy, a restrained surface, and a distinct copy control that adapts to narrow containers.

  Add opt-in sticky first columns to Table across web adapters. Row identifiers remain visible during horizontal scrolling, respect RTL, and return to normal flow in narrow containers, records layouts, and print. Documentation reference tables adopt this mode with named keyboard regions and overflow-only reading hints.

  Documentation code examples expose complete-source manual recovery when clipboard access fails.

- Keep compact PhoneInput sizing when shared Input styles load later in another component chunk.

- Preserve the public layer order when component styles load before Tailwind. Keep enhanced native controls hidden and component colors and borders above Tailwind base styles regardless of stylesheet chunk order.

- Clear the native dialog's opposing horizontal inset when centering dialogs and alert dialogs.
  RTL layouts with enlarged text now keep dialog content and close controls inside the viewport.

## 4.4.0

### Minor Changes

- Add opt-in, localizable `scrollCue` guidance to Astro Code blocks and scrolling Tables.
  One shared runtime shows the message and describes the native scroll region only when
  content overflows. It follows resize, font loading, hidden panels, and Astro navigation,
  preserving existing descriptions, keyboard scrolling, copy controls, and no-JavaScript content.

  Expose the `scroll-cue` styling slot and document the Table runtime requirement when opted in.

## 4.3.0

### Minor Changes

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

## 4.1.0

### Minor Changes

- [#103](https://github.com/santi020k/lumen/pull/103) [`960b62b`](https://github.com/santi020k/lumen/commit/960b62bdd6f663029e8f43041fb375df3f84bf05) Thanks [@santi020k](https://github.com/santi020k)! - Strengthen loading feedback across Astro, React, and Elements.

  - Skeleton accepts `shape` (`rectangle`, `text`, `circle`), `width`, `height`, and `animation`
    (`shimmer`, `pulse`, `none`). The default shimmer rectangle and its 1rem height are unchanged,
    but explicit heights and classes can now size placeholders below 1rem. Sizes accept pixels,
    lengths, percentages, and `calc()` or `var()` expressions, and unsafe values are ignored.
  - React and Elements Skeleton, and Elements Spinner, match Astro: decorative (`aria-hidden`) unless
    named, `role="status"` when named, and explicit ARIA overrides win. Elements updates these as
    labels change and after reconnecting.
  - `lumen-skeleton` and `lumen-progress` now render as blocks instead of collapsing inline.
  - Progress clamps NaN and infinite `max` or `value` to finite ARIA values in every adapter. The
    Astro `ui:progress-change` runtime ignores missing, `null`, or non-numeric event detail.
  - Core exports the shared `normalizeLumenProgress`, `resolveLumenLoadingSemantics`, and Skeleton
    option resolvers.

- [#103](https://github.com/santi020k/lumen/pull/103) [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da) Thanks [@santi020k](https://github.com/santi020k)! - Add `connectLumenFloatingPanel` to `@santi020k/lumen-core`: one shared placement helper for anchored panels.
  React menus and date pickers now use it, and Astro and Elements date pickers do too, so their calendars
  leave short or scrolling dialogs through the top layer instead of being clipped. Panels close when their
  containing dialog closes, including in browsers that move focus to the page body without a focus event,
  and settle back against their trigger after enclosing transform transitions or animations.

### Patch Changes

- [#103](https://github.com/santi020k/lumen/pull/103) [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da) Thanks [@santi020k](https://github.com/santi020k)! - `connectLumenFloatingPanel` now dismisses a panel whose trigger or panel leaves its original
  document, including adoption into another document, so an Astro or Elements date picker removed while open closes, releases its listeners, and reopens normally when
  reinserted. The docs now state that callers own hiding the panel.

- Loading indicators treat non-string runtime `aria-label` and `aria-labelledby` values as unnamed instead of
  throwing. Floating panels skip focus for a malformed `initialFocus` selector and still return their cleanup.
  React `ListBox` keeps its list name current when an external label mounts, leaves, changes its `id` or `for`, or
  is replaced after the first render, and releases the label ids it generated. Skeleton shimmer and pulse stop
  looping under reduced motion in `critical.css`, which omits the full stylesheet's universal reduction.

## 4.0.0

- Reject malformed restored date ranges and attachment metadata without throwing. Preserve WorldMap center, pointer zoom anchors, and highlighted-country fitting in RTL scroll containers.

- Normalize malformed decoded MediaViewport values safely and preserve media action buttons across document adoption.

- Add mouse and pen drag panning and extend WorldMap zoom to 800%. Render the selection outline above all country fills with rounded joins so neighboring regions cannot clip it or produce spikes at high zoom.

- Rebuild DeviceFrame hardware with tapered laptop decks, curved desktop stands, rounded phone glass, separate side rails and controls, and tablet home recesses. Support white, black, and custom hex finishes through the color prop or attribute while preserving screen content and iframe viewports.

- Add separate MacBook Air and iPad Pro device presets with a tapered deck and even tablet bezels, and refine MacBook Pro hardware with a display notch and full front edge. Improve DeviceFrame documentation with individual device slides, Lumen content, finish controls, and copyable image, HTML, and iframe examples.

- Add accessible WorldMap zoom in, zoom out, and reset controls across web adapters, with center-preserving scaling, native viewport scrolling, bounded zoom, and localized control labels. Split the dotted and solid documentation examples into independent framework code panels using Lumen semantic colors.

- Add cursor-centered modified-wheel zoom and fitting to highlighted countries, with an optional regional initial view and localized fit controls. Organize npm packages by purpose and add dedicated WorldMap navigation and destination guides with separate framework examples.

- Recognize the selected locale's numbering-system digits when parsing exact decimal drafts. Chinese decimal numerals now support bounds validation and repeated stepping without rejecting formatted values.

### Minor Changes

- Add controlled media viewport, thumbnail and filmstrip primitives, persistent comparison modes, and installable Studio workspace, adjustment and processing recipes. Keep media services and export host-owned. Include interactive qualification examples and native adapter contracts.

- Add coordinated keyed motion, optional semantic visual effects, chart continuity, and application-owned AI surfaces across web adapters. Include installable product blocks, an interactive visual playground, and optional Motion and Rive integration entry points.

- Add WorldMap for Astro, React, and Web Components with dotted and solid styles, highlighted countries, labeled markers, country selection, theme customization, and reduced motion. Ship public-domain country geometry behind an explicit core subpath, with no runtime requests or new dependencies.

### Patch Changes

- Refine DeviceFrame with MacBook Pro, iMac, and Pixel presets, minimalist matte frames, camera details, side buttons, and simple bases. Reserve hardware space for live HTML and iframe content, and let phone images fill the glass. Refresh the interactive gallery and retain all generic device presets.


- Preserve reserved filter names when parsing data view state and append server request parameters before endpoint fragments.

- [#95](https://github.com/santi020k/lumen/pull/95) [`c8d7a4b`](https://github.com/santi020k/lumen/commit/c8d7a4b7a529d6f7a06209103c0ee9790a040ca2) Thanks [@santi020k](https://github.com/santi020k)! - Preserve focused controls and reusable keyed content in data-mode virtual collections inside
  same-origin iframes, including adopted elements. Use the root document for range events and
  resize observation.

- Add DeviceFrame for laptop, desktop, iPhone-style, Android-style, and tablet demonstrations with
  slotted HTML, images, fixed iframe viewports, orientation, shell tones, and configurable screen sizes.

- Add dependency-free presence motion with shared timing, fade/slide/scale presets, abortable enter/exit effects, and reduced-motion support. Smooth native disclosure transitions progressively enhance supporting browsers while retaining immediate native toggles elsewhere. Add a local reduced-motion scope and an interactive motion playground for component entrances, dialogs, feedback, and list changes.

- Keep recurring schedule instants stable across host time zones and daylight-saving transitions. Refresh amount reset roots after document adoption and fall back to deterministic English number formatting for invalid locale identifiers.

- Reset amount drafts to the current default without replacing active edits when that default changes.

- Follow the current amount form owner on reset, respect inherited disabled state, and preserve adopted attachment previews.

- Exclude effectively disabled combobox options from keyboard selection.

- Preserve combobox pointer selection, focus and visibility for nodes adopted into a different document.

- Validate decoded scatter annotations and use the owning document for combobox events and lifecycle resources.

- Reject malformed decoded heatmap containers before geometry calculation.

- Reject non-array comparison and interval chart datasets before iteration. Reject fractional group separators in strict localized amount pastes.

### Minor Changes

- Add exact localized AmountField drafts across web adapters and a React Hook Form controller.
  Add opt-in MessageScroller following and reader-anchor preservation. Introduce consumer upgrade
  review signals, semantic theme diagnostics, and installable React form and operational-record recipes.

- Reject non-array decoded calendar heatmap, funnel, and box-plot collections before iteration.

- Fail closed on malformed decoded line-chart series and datum collections before deriving categories or geometry.

### Patch Changes

- Preserve focused controls and reusable keyed content in data-mode virtual collections inside same-origin iframes, including adopted elements. Use the root document for range events and resize observation.

- Safely validate unknown decoded time selections before checking time bounds.

- Keep chart annotation IDs unique, preserve RTL range calendar navigation, and associate phone country values with explicit external forms.

- Reject overflowing theme dimension scales, preserve iframe virtual-list focus and control reuse, and count only measured days in Swift calendar heatmap summaries.

- Validate decoded chart annotations, restore chart legend inspection state on teardown, refresh external image-comparison reset values, restore iframe dialog focus, and preserve uncontrolled filter disclosure state.

### Minor Changes

- Add CalendarHeatmap, FunnelChart, and BoxPlot across web and native adapters with shared validation,
  semantic chart colors, localized formatting, responsive layouts, and accessible exact data.
  Calendar heatmaps use explicit Gregorian date-only ranges; funnels preserve supplied stage order;
  box plots accept precomputed quartiles, whiskers, and outliers without performing application statistics.

- Add canonical Default, Studio and Glass appearance presets, scoped web styling and ThemeBuilder radius, spacing and border customization. Native adapters expose preset palettes and explicit surface material with opaque fallbacks. Swift and Compose consumers must rebuild for the updated theme and surface signatures; see the appearance presets guide.

- Add opt-in Astro chart drilldown with matching pointer and native keyboard actions, localized
  action labels, and validated data identity events. Keep actions available when tables are hidden.

- Add attachment list and browser-owned image preview composition with localized fallback states,
  retry identity, safe state events, and independent application-owned file actions.

- Add BulletChart across Astro, React, Web Components, React Native, SwiftUI, and Compose.
  Compare actual values with targets and labeled qualitative ranges using an honest zero-inclusive
  domain. Preserve missing measurements, localized exact data, responsive typography, and native
  accessibility. Existing chart APIs remain compatible.

- Add validated chart datum activation payloads and a DOM event controller for series points,
  heatmap cells, and ranges. Preserve raw data identities and reject unavailable values.

- Add dashboard filter and change-summary composition, richer responsive React DataTable records and
  shared sorting controls, top-layer React overlays with collision placement and focus handoff, and
  ScatterChart logarithmic X scales, independent formatting, explicit domains, and labeled references.
  Document host-owned freshness, import review, activity inbox, and persistent Kanban recipes.
  Keep controlled filter disclosure under host ownership and advance manual table sorting from the
  authored header state without changing server row order.

- Add DialogHeader, DialogTitle, DialogBody, DialogFooter, and DialogClose across the web adapters. Compound dialogs keep their header and actions visible while long task content scrolls. Close actions honor cancelled clicks and disabled controls.

  FileUpload accepts localized selected-file count labels and clears selected-file feedback after an accepted native form reset.

- Close advanced-input and media gaps across React Native, SwiftUI and Compose with number, time,
  autocomplete, password, numeric OTP and image comparison controls. Preserve controlled state,
  localized drafts, native secure entry and autofill hints, explicit cancellation and accessible
  adjustment. Add exact bounded decimal, numeric OTP and same-day time helpers for web and native
  consumers, plus bilingual native playground examples and a form-submission error recipe.

- Repair chart data disclosures with full-width controls, bounded keyboard scrolling, and sticky
  headers across the web adapters. Add WaterfallChart and Histogram to React Native, SwiftUI, and
  Compose, with matching invalid-input behavior, exact values, and native expandable data lists.

- Bring labeled sequential and diverging heatmaps to React Native, SwiftUI, and Compose with
  numeric legends, explicit missing-value markers, responsive axes, and consistent exact-value
  disclosures. Keep duplicate coordinates deterministic and numeric scaling finite at extreme values.

  Swift and Compose consumers should rebuild for the defaulted heatmap options added in v4.

- Add DescriptionItem, DescriptionTerm, and DescriptionDetail for rich description values across the web adapters. Astro and React preserve native definition-list markup; Web Components provide explicit group, term, and definition roles. Long values wrap within their grid column.

- Add Histogram and WaterfallChart to the web catalog with explicit data contracts, shared geometry,
  validation, accessible summaries, and source tables. Add continuous numeric and time axes,
  reference annotations, optional keyboard and pointer inspection, interactive legends, and cursor
  synchronization to LineChart. React supports controlled cursor selection.

  Heatmaps now label axes, display a sequential or diverging color legend, and mark missing cells
  distinctly from measured zero. Duplicate coordinates use the first observation consistently.
  Existing category line spacing remains the default. Native component coverage is unchanged.

- Add ImageComparison for Astro, React, and Web Components with aligned media clipping, a labelled native range control, localized accessible values, and controlled React state. Preserve media framing across reveal changes and support writing direction without pointer-only interaction.

- Add LollipopChart and DumbbellChart across Astro, React, Elements, React Native, SwiftUI, and Compose.
  The charts preserve missing values, share a zero-inclusive domain, and provide readable exact data.
  Refine BulletChart with a slimmer track, quieter range bands, and a capped target marker.

### Patch Changes

- Keep complete scatter bubbles inside automatically derived plot bounds for linear, logarithmic, and time scales. Explicit domain limits remain exact.

- Reject sparse calendar heatmap, funnel, box-plot, and comparison datasets instead of silently
  skipping empty array slots. Reject sparse box-plot outliers while preserving explicit missing
  measurements and caller-owned data.

- Prevent combobox option clicks from submitting forms, preserve application-hidden options during
  filtering, and restore filter-owned visibility on cleanup. Support mounted virtual lists in
  same-origin iframe documents. Respect disabled fieldset ancestors and current form ownership for
  combobox resets. Bind Web Component comboboxes when children arrive or are replaced after connection.

  Compose consecutive functional updates through uncontrolled React hook setters without losing earlier updates or duplicating change notifications.

- Reject unsafe external component names before wrapper generation. Keep schedule availability
checks conservative for malformed intervals and report invalid resize or recurrence inputs
explicitly without changing persisted event records.

- Prevent a shared Combobox observer loop when an open field becomes disabled or read-only. Keep Android TimeField bounds, error labels, and callbacks current while its native dialog is open. Preserve localized negative Swift NumberField drafts and repeated stepping in Arabic and Persian locales.

- Reject malformed Astro action errors and inherited icon names, preserve plain markup prose without syntax highlighting, and normalize form-error records whose field is named `fields`, exclude blank numeric chart coordinates, preserve literal slash-star text during markup migrations, and detect existing recipe conflicts before writing files.

  Validate externally associated native form controls on submission in Astro and Web Components.

  Keep timed toasts paused while hovered or focused, without subtracting elapsed time twice.

  Preserve localized password-toggle labels, accessible avatar fallback names and tree levels,
  correct listbox ownership, tolerate non-finite animation precision, and apply the final batched
  scroll-reveal visibility state.

  Restrict schedule drops to their actively dragged event, clear interrupted resizing state, and
  generate unique Astro runtime IDs without depending on `crypto.randomUUID`.

  Reject inherited search-alias dictionary properties instead of crashing MCP search.

- Refine web chart presentation with responsive plots, fading area fills, quieter grids, compact
  legends, clearer typography, and a floating inspection panel that stays inside the chart. Improve
  heatmap legend alignment and preserve all row labels at narrow sizes. The default line aspect ratio
  is wider and pie charts are more compact; existing data contracts and imports remain unchanged.

- Preserve reserved filter names when parsing data view state and append server request parameters before endpoint fragments.

- Close shared Combobox options and clear stale active-option state after an accepted native form reset. Refilter against the restored input value, preserve canceled resets, and cancel deferred work when the controller is destroyed.

- Correct Astro runtime metadata for overlay, selection, navigation, and form primitives so tooling and generated integration guidance include UIPrimitives when their interactions require it.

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

- Preserve a positive line-chart plotting width with verbose value formatters in narrow frames, keeping category ticks and rendered coordinates aligned.

- Validate malformed decoded waterfall and histogram rows before accumulation or sorting, and fail closed with empty geometry. Reset Elements calendars to their latest configured value and focus form-owned external controls from error summaries. Align image-comparison crops and dividers with native range direction in LTR and RTL. Preserve decorative and custom accessibility descriptions for Compose flag text fallbacks.

- Validate decoded heatmap cells through the shared normalizeLumenHeatmapData helper before geometry or native category formatting. Fail closed for malformed rows while preserving unavailable measurements. Execute React rich-text toolbar and keyboard commands in the editor root's owning document, including same-origin iframe portals.

- Validate decoded BulletChart range containers and avoid formatting invalid measurements. Fall back safely for malformed decimal locale tags. Resume React toast timeouts after keyboard focus leaves while preserving overlapping hover pauses. Remove only enhancer-owned Code copy controls and focus attributes when configuration changes, and cancel stale clipboard feedback.

### Native Advanced Inputs

- Add React Native and SwiftUI number, time, autocomplete, password, numeric OTP and image comparison
  controls alongside Compose. Add exact decimal, numeric OTP and same-day time helpers in Core,
  bilingual playground examples and an application-owned form-error summary recipe.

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

### Phone Input Improvements

- Polish international phone inputs with shared offline flag artwork, compact country selectors,
  continuous borders, consistent spacing, visible validation, and complete disabled/read-only states.
  Expose input attributes and refs directly, and add reusable country flags and read-only phone views.

  In v4, Astro and React PhoneInput `id` labels the actual number input. Web Components expose
  `input-id` and render the visual phone frame inside the host. Remove consumer flag overlays and
  DOM attribute patches; use the public props and stable phone parts instead.

### Major Changes

- Finalize web form visual sizing with visualSize/visual-size on Select, PhoneInput and Segmented, preserving native numeric size. Add conservative literal migration previews and a complete machine-readable v4 breaking inventory. Fix controlled Segmented ownership, Select accessibility/callback/reset behavior, Elements scalar reconnection and reset defaults, and multiple-select submission. Add selective React component and Elements VirtualList imports with measured bundle and packed-consumer checks. Existing root imports remain supported.

- Preserve VirtualList scroll height with fixed-height row windows and inert spacers across web
  adapters. Refresh changing rows and resized containers, retain keyboard focus, and restore row
  state on cleanup. Range endpoints are inclusive; empty lists report endIndex -1.

  Add cancelable rich-text command requests and a React commandHandler option so external engines
  can execute commands once without a browser fallback. Existing command events report completion.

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

- Keep editable Combobox focus in the input with active-descendant navigation, composition-safe
  shortcuts and live option updates. Report React selection through onChange for controlled forms.
  Dismiss only the innermost active popup on Escape and preserve canceled events and text editing.

  Migration: use aria-activedescendant and aria-selected instead of focusing option buttons. Enter
  commits only an active option in an open list; otherwise native form behavior remains available.

## 3.0.1

### Patch Changes

- [#88](https://github.com/santi020k/lumen/pull/88) [`b4af91a`](https://github.com/santi020k/lumen/commit/b4af91a087644fcb430a0e0895eafd4a60a1c251) Thanks [@santi020k](https://github.com/santi020k)! - Prevent line-chart value labels from being clipped by sizing the SVG plot padding from the formatted axis values across Astro, React, and Web Components. Chart data disclosures now use a clear, touch-friendly open and close control instead of the browser's cramped default marker.

## 3.0.0

### Major Changes

- Coordinate Lumen 3 across web and native packages. Swift consumers with exhaustive
  `LumenIconName` switches must handle the synchronized icon cases or add an `@unknown default`
  branch; existing component calls and existing icon cases remain available.

### Minor Changes

- Add tree-shakeable interface icon definitions and a registry-free React icon entrypoint while preserving named icons. Add opt-in responsive record layouts to Table across web adapters. Extend native sheets with keyboard avoidance, safe-area inputs, scrolling bodies, adaptive presentation, and controlled dismissal. Document consumer recipes for editor layouts, whole-unit amount entry, and asynchronous recovery.

  Name sheet dialogs and remove decorative backdrop and web switch targets from keyboard traversal. Preserve the toggle's single labeled action and improve its supporting-text contrast.

  Improve supporting-text and warning-badge contrast in the shared web styles and mobile record labels.

  Keep icon rendering resilient to optional Lucide metadata and preserve native ref and keyboard
  contracts with the React Native version required by Expo SDK 57.

## 2.1.0

### Minor Changes

- Complete the v2 consumer-improvement contracts: localizable chart support copy, semantic native
  chart references and datum tones, richer SwiftUI form composition, adaptive native layouts,
  success actions, contextual React Native fields, complete CopyButton and reveal semantics,
  component-aware diagnostics, explicit shared-library integration boundaries, packed Astro runtime
  coverage, rendered migration checks, and adoption-ready registry output.

## 2.0.0

### Major Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Finalize the Lumen 2 breaking contracts: import the Astro runtime from its dedicated subpath,
  replace the deprecated Sonner viewport name with ToastViewport, reserve native `size` for numeric
  form-control sizing, and move React Native date fields to the optional `datetime` subpath. The v2
  migrator automates the supported source changes, while the Swift surface enums gain the reviewed
  larger semantic roles.

## 1.8.0

### Patch Changes

- [#51](https://github.com/santi020k/lumen/pull/51) [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082) Thanks [@santi020k](https://github.com/santi020k)! - Fix `normalizeLumenCode` (used by `tokenizeLumenCode`, `renderLumenCodeHtml`, and the `Code`
  component's highlighting fallback) so it no longer throws `RangeError: Maximum call stack size
  exceeded` on very large code blocks. It computed the shared indentation with
  `Math.min(...indentation)`, which spreads one argument per line and overflows the call stack past
  roughly 100,000 lines; it now finds the minimum with a linear scan and also trims leading/trailing
  blank lines by index instead of repeated `Array#shift`/`pop`, avoiding quadratic behavior on inputs
  with many blank lines.

- [#51](https://github.com/santi020k/lumen/pull/51) [`3fb570d`](https://github.com/santi020k/lumen/commit/3fb570d7226780ce6d0d5ff09d2d22121bf1e7f0) Thanks [@santi020k](https://github.com/santi020k)! - Harden data-view state parsing and pagination against non-finite, non-positive, fractional, and
  unsafe numeric values by normalizing them to the documented defaults. Preserve structured sort
  keys containing colons across URL parsing and serialization instead of truncating the key at its
  first separator.

- [#51](https://github.com/santi020k/lumen/pull/51) [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082) Thanks [@santi020k](https://github.com/santi020k)! - Fix `getLumenRichTextShortcut` so the `Ctrl/Cmd+Shift+7` (ordered list) and `Ctrl/Cmd+Shift+8`
  (unordered list) shortcuts work in real browsers. The lookup matched the layout-dependent shifted
  character reported in `KeyboardEvent.key` (for example `&`/`*` on a US layout), which never equals
  the digit the code checked for, so the shortcuts silently did nothing. Matching now uses the
  layout-independent physical key (`KeyboardEvent.code`) for these two shortcuts.

- [#51](https://github.com/santi020k/lumen/pull/51) [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082) Thanks [@santi020k](https://github.com/santi020k)! - Fix `resizeScheduleEvent` so the explicit `min`/`max` resize bound is never exceeded, even when the
  event's fixed edge already sits outside that bound. The unconditional `>=1 minute` duration floor
  previously took priority over the caller's bound (for example resizing an event's `end` could
  return a value past `max` when the event's own `start` was already at or after `max`), silently
  letting the result escape a caller-configured drag range. The explicit bound now always wins; the
  duration floor is applied only when compatible with it.

- [#51](https://github.com/santi020k/lumen/pull/51) [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082) Thanks [@santi020k](https://github.com/santi020k)! - Fix `resizeScheduleEvent` so a `min` resize bound is enforced when no `max` bound is also given.
  Previously, resizing an event's start earlier than a configured `min` (a common case, since start
  edges are usually resized without a `max`) silently produced a time before `min` instead of
  clamping to it.

## 1.7.0

### Minor Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add a shared ErrorState contract and accessible recovery surface for unavailable regions and pages,
  with error and offline contexts, compact and page layouts, explicit live-region policy, safe support
  references, application-owned actions, and an error-handling decision guide.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Expand shared surface radii for app-owned mobile cards and media, and improve SwiftUI product
  adaptation with palette overrides, optional tint ownership, configurable card geometry, and
  status icons that do not communicate state through color alone.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Export typed Tabs change-event contracts, keep selected tabs visible in horizontally overflowing
  lists, expose the Lumen CLI through every web adapter, and detect duplicate stylesheet entrypoints
  across an application boundary.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add cross-platform phone input contracts for web, React Native, SwiftUI, and Jetpack Compose with
  localized country metadata, supplementary flags, calling codes, as-you-type formatting,
  metadata-backed validation, and E.164 output.

### Patch Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Fix `normalizeLumenCode` (used by `tokenizeLumenCode`, `renderLumenCodeHtml`, and the `Code`
  component's highlighting fallback) so it no longer throws `RangeError: Maximum call stack size
  exceeded` on very large code blocks. It computed the shared indentation with
  `Math.min(...indentation)`, which spreads one argument per line and overflows the call stack past
  roughly 100,000 lines; it now finds the minimum with a linear scan and also trims leading/trailing
  blank lines by index instead of repeated `Array#shift`/`pop`, avoiding quadratic behavior on inputs
  with many blank lines.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Make the authored Lumen light palette the canonical default across web, React Native, SwiftUI, and
  Compose, keep semantic theme overrides intact, and allow built-in web themes on nested boundaries.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Harden data-view state parsing and pagination against non-finite, non-positive, fractional, and
  unsafe numeric values by normalizing them to the documented defaults. Preserve structured sort
  keys containing colons across URL parsing and serialization instead of truncating the key at its
  first separator.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Fix `getLumenRichTextShortcut` so the `Ctrl/Cmd+Shift+7` (ordered list) and `Ctrl/Cmd+Shift+8`
  (unordered list) shortcuts work in real browsers. The lookup matched the layout-dependent shifted
  character reported in `KeyboardEvent.key` (for example `&`/`*` on a US layout), which never equals
  the digit the code checked for, so the shortcuts silently did nothing. Matching now uses the
  layout-independent physical key (`KeyboardEvent.code`) for these two shortcuts.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Fix `resizeScheduleEvent` so the explicit `min`/`max` resize bound is never exceeded, even when the
  event's fixed edge already sits outside that bound. The unconditional `>=1 minute` duration floor
  previously took priority over the caller's bound (for example resizing an event's `end` could
  return a value past `max` when the event's own `start` was already at or after `max`), silently
  letting the result escape a caller-configured drag range. The explicit bound now always wins; the
  duration floor is applied only when compatible with it.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Fix `resizeScheduleEvent` so a `min` resize bound is enforced when no `max` bound is also given.
  Previously, resizing an event's start earlier than a configured `min` (a common case, since start
  edges are usually resized without a `max`) silently produced a time before `min` instead of
  clamping to it.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add the canonical `ToastViewport` contract across web adapters, retain `Sonner` as a deprecated
  1.x compatibility alias, and teach the Lumen 2 migrator to rename imports and custom elements
  without losing viewport configuration or children.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Deliver native date selections through the platform picker's supported event contract, keep
  invalid controlled dates from reaching formatters, and ignore invalid optional date bounds. Keep
  restricted phone inputs within their
  configured country allow-list across native adapters, including externally supplied values, and
  exclude invalid scatter coordinates, non-finite numeric categories, and negative bubble sizes from
  rendered charts and disclosures. Keep pie disclosures aligned with positive rendered slices and
  exclude incomplete ranges from Compose chart domains.
  Preserve typed range categories in React fallback keys, and generate Swift-safe illustration case
  identifiers from kebab-case catalog names.
  Allow SwiftUI consumers to derive a product palette by overriding only selected semantic colors.

## 1.7.0-rc.0

### Minor Changes

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add cross-platform phone input contracts for web, React Native, SwiftUI, and Jetpack Compose with
  localized country metadata, supplementary flags, calling codes, as-you-type formatting,
  metadata-backed validation, and E.164 output.

### Patch Changes

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Deliver native date selections through the platform picker's supported event contract, keep
  invalid controlled dates from reaching formatters, and ignore invalid optional date bounds. Keep
  restricted phone inputs within their
  configured country allow-list across native adapters, including externally supplied values, and
  exclude invalid scatter coordinates, non-finite numeric categories, and negative bubble sizes from
  rendered charts and disclosures. Keep pie disclosures aligned with positive rendered slices and
  exclude incomplete ranges from Compose chart domains.
  Preserve typed range categories in React fallback keys, and generate Swift-safe illustration case
  identifiers from kebab-case catalog names.
  Allow SwiftUI consumers to derive a product palette by overriding only selected semantic colors.

## 1.4.0

### Minor Changes

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add token-aware `Graphic`, `Backdrop`, and `Illustration` primitives across Astro, React, Elements,
  React Native, SwiftUI, and Compose. Shared decorative presets frame application artwork, add ambient
  patterns behind content, and provide semantic empty, success, error, and offline scenes without
  bundling platform-specific bitmap assets.

## 1.3.0

### Minor Changes

- [#28](https://github.com/santi020k/lumen/pull/28) [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled and uncontrolled language-toggle behavior across the shared core, Astro, React, and
  Elements adapters, including persistence, document-language synchronization, accessible labels,
  events, and a React hook. Add discoverable dropdown-menu trigger, content, item, separator,
  disabled, and status contracts across Astro and React.

## 1.2.0

### Minor Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled Kanban board and column primitives with keyboard, pointer, and touch move requests,
  plus a compact Empty state for dense collection layouts.

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add a cross-framework ContextNavigation primitive for pairing a stable product, platform, or
  workspace context with an independently named, horizontally scrollable navigation group.

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add canonical cross-platform design tokens, synchronized light and dark semantic palettes, and
  native foundation packages for React Native, SwiftUI, and Jetpack Compose. Ship the first shared
  native primitive slice with theme, text, icon, icon button, surface, button, text field, badge,
  divider, spinner, card, alert, progress, and avatar contracts while preserving each platform's
  native accessibility and interaction model. Adapt SwiftUI control density automatically for
  touch-first iOS and pointer-first macOS applications while keeping one shared component API. Add
  Apple-native settings, selection, empty state, row, banner, metric, section, and status primitives,
  plus macOS shortcut recording and SF Symbols selection based on recurring Lumen application needs.

### Patch Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Improve package discovery with framework-specific documentation homepages and npm search keywords.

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

### Patch Changes

- [#13](https://github.com/santi020k/lumen/pull/13) [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914) Thanks [@santi020k](https://github.com/santi020k)! - Harden theme CSS exports and palette generation against incomplete string replacement and slow trailing-percentage matching.

## 0.4.0

### Minor Changes

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Add a document-aware `ScrollProgress` primitive across Astro, React, and Web Components. Extend
  `Anchor` with heading depth metadata and add `neutral`, `brand`, and `outline` variants to `Pill`.

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Add shared chart contracts, geometry helpers, visualization tokens, and accessible `Sparkline`,
  `BarChart`, `LineChart`, and `PieChart` components across Astro, React, and Web Components. The new
  pie renderer defaults to a donut, supports part-to-whole legends and center content, and includes
  a revealable semantic data table. Expand `Chart` with standard heading, description, value, and
  caption composition while preserving custom plot children.

- [#9](https://github.com/santi020k/lumen/pull/9) [`0b68131`](https://github.com/santi020k/lumen/commit/0b681319874b1ad2f6fe68f68df15dc14c6c0922) Thanks [@santi020k](https://github.com/santi020k)! - Add opt-in, namespaced icon-pack registration and the optional Lumen brand icon package with the
  complete Font Awesome Free brand catalog plus a convenient `brand:x` alias.

### Patch Changes

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Use the canonical Santi020k Montserrat family stack across Lumen interface text, including generated
  Watermark tiles, while keeping font loading and the `--ui-font` override under application control.

## 0.3.0

### Minor Changes

- [#7](https://github.com/santi020k/lumen/pull/7) [`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f) Thanks [@santi020k](https://github.com/santi020k)! - Add `CodeTabs` to the shared catalog with accessible, synchronized, copyable code examples across
  Astro, React, custom elements, and MCP discovery.

## 0.2.0

### Patch Changes

- [`e6c1737`](https://github.com/santi020k/lumen/commit/e6c17377f79fc2dc27b88166531175917184fd3b) Thanks [@santi020k](https://github.com/santi020k)! - Make Code blocks easier to use without a separate syntax-highlighting integration.

  Code strings now receive lightweight semantic-token highlighting for JavaScript, TypeScript, JSON,
  YAML, Bash, Astro and HTML, Markdown, Lua, and SQL language families. The palette continues to
  derive from the active Lumen theme tokens, and block layouts now stay within flex and grid
  containers while preserving the existing opt-in wrapping behavior.

- [`d7a8a84`](https://github.com/santi020k/lumen/commit/d7a8a8408c03c0c3005e7f0f515e815b59c51c17) Thanks [@santi020k](https://github.com/santi020k)! - Stabilize the existing catalog without adding components: complete the typed API reference, add
  cross-framework class and behavior contract checks, enforce coverage and bundle-size budgets, load
  motion controllers only when matching Astro primitives are present, and adopt
  `ui:data-table-selection-change` while keeping the previous DataTable event as a compatibility
  alias until Lumen 1.0.

## 0.1.0

### Minor Changes

- [`b30a72a`](https://github.com/santi020k/lumen/commit/b30a72aec1742b0ce39214fbf299099011d1a510) - Add `AnimatedNumber` and `RevealGroup`, and extend `ScrollReveal` with shared duration, delay,
  threshold, and repeat controls across Astro, React, Elements, metadata, runtime behavior, and
  standalone styles. Overlay entrances now use the canonical Lumen motion tokens.
  Astro `ButtonLink` controls now share the same subtle CSS hover lift as `Button`, while directional
  arrow motion remains as a navigation cue.

- [`26053f4`](https://github.com/santi020k/lumen/commit/26053f437784f4f771a7af8ddee8426c5bfc8cc5) Thanks [@santi020k](https://github.com/santi020k)! - Add competitor-informed product primitives, AI discovery docs, shared behavior helpers, and registry
  installation tooling.

  The shared catalog now includes scheduling, advanced data collection, theme builder, rich text
  editor, and advanced form field surfaces. Astro, React, and Web Components expose matching class and
  data contracts, and the docs app includes examples for each new primitive.

  The core package now includes reusable schedule, data-view, and theme helpers for state
  serialization, persistence, virtual ranges, scheduling conflicts and resize math, server request
  adapters, and contrast-safe theme tuning. The umbrella package exposes a `lumen` CLI that can add
  recipes, merge conflicts deterministically, and load token-authenticated private registries.

- [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654) - Expand rich text editors with value-bearing commands, keyboard shortcuts, active toolbar states,
  HTML and text change events, accessible editable props, and richer toolbar/content styling.

- [`d802296`](https://github.com/santi020k/lumen/commit/d80229694b15c0c23e8846ed68780fce5222f2dd) Thanks [@santi020k](https://github.com/santi020k)! - Add Figma-oriented theme token exports for variable automation and design-token import workflows.

- [`b6f7d70`](https://github.com/santi020k/lumen/commit/b6f7d7091f099e964371fd75844eb645e858e866) Thanks [@santi020k](https://github.com/santi020k)! - Add a Lucide-backed Icon primitive with shared full-catalog icon names across Astro, React, and Web Components. Credit the upstream Lucide and Feather creators and ship their license notices with the core package.

- [`255e9fd`](https://github.com/santi020k/lumen/commit/255e9fd43b1d367418d3b3112bc973f510143356) - Add sixteen components to close the gap with enterprise UI libraries (Ant Design, MUI, Mantine, Chakra, React Aria): Stepper, FileUpload, Tour, Anchor, Segmented, Toolbar, Descriptions, Popconfirm, Transfer, Cascader, TreeSelect, Mentions, QRCode, Watermark, Affix, and SpeedDial. Each ships as a thin, token-driven wrapper across Astro (reference), React, and Web Components, with shared CSS and progressive-enhancement runtime for the interactive primitives (FileUpload drag-and-drop, Anchor scroll-spy, Tour step navigation, Transfer list movement, Mentions autocomplete, Cascader and TreeSelect value selection). Toolbar reuses the existing roving-focus runtime and Popconfirm/Cascader/TreeSelect reuse the popover disclosure runtime.

- [`5aab08e`](https://github.com/santi020k/lumen/commit/5aab08e1e765444d16f5e41956dca486128e812f) Thanks [@santi020k](https://github.com/santi020k)! - Add shared ThemeBuilder controller helpers, React `useThemeBuilder`, and Web Components ThemeBuilder behavior for token previews and exports.

### Patch Changes

- [`bf6ea87`](https://github.com/santi020k/lumen/commit/bf6ea8786fdb307bf7b3fc2313e5a2850bfdf579) Thanks [@santi020k](https://github.com/santi020k)! - Add shared Astro prop helpers for class/className merging and glass alias resolution, and standardize Astro overlays on the glass prop while keeping surface="glass" as a deprecated compatibility alias.

- [`f5c36ab`](https://github.com/santi020k/lumen/commit/f5c36ab1b22daf6f532869c576be97fa22474a43) Thanks [@santi020k](https://github.com/santi020k)! - Improve dark theme readability for docs and primitives.

  Dark glass surfaces now use dark aliases instead of inheriting light glass fills, selected and status controls use higher-contrast foreground pairs, generated dark themes produce more readable muted text, and the ThemeBuilder runtime initializes independently from generic component bindings.

- [`1df25dc`](https://github.com/santi020k/lumen/commit/1df25dce01ef07b91a0e54c76abead493e7a5570) Thanks [@santi020k](https://github.com/santi020k)! - Add glass surface tokens, boolean glass props and attributes, and documentation for supported glass surfaces. Expand glass support across layout, data display, feedback, navigation, and editor-style container primitives with matching Astro, React, and Elements examples.

- [`5ae75c5`](https://github.com/santi020k/lumen/commit/5ae75c5f60b4fb4382bba9c0634bef8c0721fa96) Thanks [@santi020k](https://github.com/santi020k)! - Polish Code block layout so headers avoid control overlap, inline code uses the component palette, framed examples preserve multiline formatting without inheriting global pre borders, and the Astro/React Code components can render a normalized `code` string with lightweight theme-aware token colors.

- [`e5dcf54`](https://github.com/santi020k/lumen/commit/e5dcf54cb2635406a66ca65cfa53d99423d6235a) - Restore the cyan and teal Lumen Light palette across standalone CSS, exported core tokens, and the
  Figma theme contract.

- [`24990c5`](https://github.com/santi020k/lumen/commit/24990c52f458b4a157d22e197e520fc6eec72ce8) Thanks [@santi020k](https://github.com/santi020k)! - Include glass surface variables in generated ThemeBuilder tokens, CSS exports, scoped previews, Figma color variables, and design-token JSON.
