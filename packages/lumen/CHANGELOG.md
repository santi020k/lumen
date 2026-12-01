# @santi020k/lumen

## 6.0.0

### Major Changes

- Consolidate the unreleased component, theme, workflow, and documentation work into Lumen 6.
  Add connected project creation and portable theme workflows, refine component interaction and
  responsive documentation, and adopt the Santi020k Theme 4 neutral palette and Inter typography.
  Review custom color and font overrides when upgrading. Existing application data is unchanged.
  See `docs/releases/v6.0.0.md` for migration and recovery guidance.

- Remove `lumen migrate v2` and `lumen migrate v3` and the `migrateLumenV2`, `migrateLumenV2Source`,
  `formatLumenV2Migration` and `LumenV2*` exports.
  Projects still on Lumen 1.x or 2.x should run `npx @santi020k/lumen@5 migrate v2` (then `v3`) first.
  New `removed-icon-export`,
  `removed-card-glass-variant` and `removed-phone-countries` findings flag the other v6 removals.

- Remove the Card `variant="glass"` alias. Use `glass`, `glass="subtle"` or `glass="strong"`
  instead; `Stat variant="glass"` is unchanged.

- Remove the legacy PhoneInput `countries` picker. Pass `countryOptions` (`LumenPhoneCountry[]`, for
  example from `getLumenPhoneCountry`) to restrict or reorder countries; per-option `disabled` is no
  longer supported.

- Remove the 48 renamed Lucide icon re-exports (for example `CircleAlert`, `Trash2`, `Bold`) from the
  static web icon exports. Import the current names (`CircleExclamationPoint`, `Trash`, `LetterB`);
  `docs/releases/v6.0.0.md` lists every rename.

- Retire `lumen migrate v4`. Like `v2` and `v3`, it now points to the Lumen 5 CLI
  (`npx @santi020k/lumen@5 migrate v4 --dry-run`). The v4 source rewrites, the `.lumen/migrations-v4.json`
  ledger, and the bundled `v4-migration.json` contract are removed, and `LumenMigrationVersion` is now
  `'v5'` only. `lumen migrate v5` is unchanged. Consumer upgrade audits now link the v3-to-v4, v4-to-v5,
  and v5-to-v6 guides.

- `lumen doctor` drops the Lumen 1.0 `removed-surface-glass` and `removed-datatable-event` rules and the
  Lumen 2.1 `removed-root-export` rule. It adds `removed-core-export` errors for the deprecated core aliases
  (`lumenColors`, `lumenDarkColors`, `lumenChart`, `lumenDarkChart`, `lumenDateLocales`, `LumenDateLocale`,
  `resolveLumenDateLocale`, and `exportThemeFigmaVariables`) and `removed-icon-name` advisories for Lucide
  alias icon names that Lumen 6 no longer resolves, each with its canonical replacement.

- Fix selective style checks for Lumen 6 adapters: doctor now treats every adapter from Lumen 5 onward as
  selective delivery instead of skipping 6.x installs as unknown. Setup guidance no longer names v5 as the
  current version.

### Minor Changes

- Add an opt-in `layout="responsive"` to Dialog. It stays a centered panel on wide screens and becomes
  a full-width bottom drawer at 40rem and below, sliding up from the lower edge with its padding clear
  of the home indicator. It stays the same dialog element, so typed values survive a rotation.
  `centered` remains the default.

- Expose canonical React recipes through a shadcn-compatible registry adapter with explicit file destinations and setup dependencies.

- Add cycle-safe collection movement, optional table width/order/pinning controls, and reviewed record
  editing with retained drafts and uncertain-outcome reconciliation. Ship complete React record,
  conversation and collection recipes with runnable local demonstrations. Conversation recipes include
  separate threads, editable response versions, cancellable uploads and streaming, citations, tool
  activity and explicit approval callbacks without automatic persistence.

- Add Lumen Create with validated framework, theme, and template configuration, local web and
  Expo app generation with a file preview, SwiftUI screen packages, and Compose screen starters. Preserve
  existing files through the registry installer and expose a browser-safe configuration entry.
  Add editable Astro, React, and Elements adaptive overlay recipes that retain content and focus
  when a centered dialog becomes a mobile sheet.

- Add the optional KinJar product theme for family money apps: an oat canvas, sprout-green actions, a honey accent, deep night ink and generous rounded controls, with a matching night-garden dark scheme. Every text and line pair meets WCAG AA in both schemes. Import `styles/themes/kinjar.css` and set `data-lumen-preset="kinjar"` on the web, or use `kinjarTheme`, `LumenNamedTheme.kinjar` and `LumenNamedThemes.Kinjar` on React Native, SwiftUI and Compose. Full CSS includes KinJar.

- Add three optional product themes with bundled open-licensed fonts. Luminous pairs cool neutrals and cyan-teal actions with Manrope, pill buttons and soft brand-tinted shadows. Luminous remains an optional product theme. Voltage is a dense product theme with graphite neutrals, indigo actions, Inter, tabular numbers, ring outlines and compact controls on fine pointers. Signal is a graphic theme with vermilion actions, Bricolage Grotesque display headings, 1.5px ink borders and solid offset shadows. Import `styles/themes/<name>.css` and set `data-lumen-preset="luminous|voltage|signal"` on the web; each stylesheet self-hosts its OFL font from `fonts/` and loads it only when themed text renders. React Native, SwiftUI and Compose expose the same themes with bundled variable fonts. Font licenses ship in `FONT_NOTICES.md`.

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
- Updated dependencies [`0a8b437`, `e91f7ac`, `f384c9e`, `78bab55`, `0a8b437`, `811fcb0`, `ace4d76`]:
  - @santi020k/lumen-core@6.0.0

## 5.4.0

### Patch Changes

- Add the HarmonyOS ArkUI pilot adapter to the native catalog. The MCP server accepts a `harmonyos`
  native platform that covers Theme, Text, Surface, Button, TextField, and Card, reports it in
  `nativeCoverage`, and labels its implementations with `Pilot` maturity and the `arkts` language. The
  packaged native registry lists the `arkUI` adapter. The ArkUI package isn't published yet.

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

- Add installable card-detail, metric-card, and task-progress recipes for Astro, React, and Elements.
  The compositions reuse public modal, metric, and progress primitives, expose complete product
  states, and keep requests and task status under application control.

### Patch Changes

- Preserve single-point trend histories in the Elements metric-card recipe.

- Validate every CLI option value before execution while preserving scalar option precedence.
  Resolve `audit-tokens --cwd` correctly and update all supported Lumen packages only inside
  workspace catalogs during legacy rollout.

- Guard migration source and v4 ledger writes against final-component link swaps and concurrent
  edits. Preserve interrupted-apply fingerprints, safe ledger rollback, and read-only previews.

- Stop SwiftUI shortcut capture when disabled or removed. Dismiss phone-country selection when
  disabled, read-only, or without country choices; re-enabling does not reopen it. Keep the macOS
  country picker tall enough to display selectable countries.

- Fix Elements submit-button behavior and dialog backdrop detection, preserve disabled option groups
  in Astro Select, and keep Android date-picker cleanup scoped to the field that opened it.
  Refresh the MCP server's bundled native source to include the date-picker fix.

  Check that Corepack can run the consumer's pinned pnpm before rollout changes dependency declarations.
- Updated dependencies [`77f02b8`, `77f02b8`, `77f02b8`]:
  - @santi020k/lumen-core@5.3.0

## 5.2.1

### Patch Changes

- Add human-readable titles to the Lumen MCP tools so Claude can display their names in the connector directory. Tool names, inputs, and read-only behavior are unchanged.

## 5.2.0

### Minor Changes

- Add a free MIT-licensed Astro starter with landing page, storefront, dashboard, and portfolio
  templates, seven theme families, light and dark modes, and a downloadable standalone project.
  Include a customization walkthrough and discovery links. Existing consumers require no migration.

## 5.1.0

### Minor Changes

- Add the optional Lu mascot player, shared transparent artwork, stylesheet, and frame manifest.
  Support idle, thinking, and one-shot celebration, visible-only loading, pause, reduced motion,
  and cleanup for reuse across projects. Introduce Lu on the documentation homepage with an
  interactive preview and integration guide.

## 5.0.0

- Refuse linked migration manifests and lock files before changing dependencies. Read full pnpm
  catalog ranges so migration can preserve compatible ranges and update incompatible ones.

- Use the shared Core component delivery metadata when generating selective wrappers and checking their imports.

- Add Paper, Field and santi020k mobile themes, reusable custom definitions and local light/dark scopes across React Native, SwiftUI and Compose. Upgrade all three phone playgrounds with theme selection and a scoped note sheet.
- Correct selective style diagnostics for shared CSS exports, comments, Elements registration helpers, HTML entries and optional appearances. Include refreshed palettes and Swift icon switches in v5 consumer upgrade reports.

- Audit historical release manifests, flag stale transitive packages and incomplete critical styles, and refuse dependency downgrades before writing consumer files.

- Add the optional Astro editable-ticket recipe with synchronized views, keyboard editing, cancel and undo.

- Default upgrade audits to the bundled release, attribute requested full CSS through Vite and Astro build reports (with an optional PostCSS import collector), and add editable feedback-board and responsive-navigation recipes.

- Use warm paper and charcoal surfaces, clearer muted text and coordinated cyan chart accents in the default palette.

- Preserve customized wrappers and show the local-to-incoming diff when `lumen add --merge` encounters edits.

Expose a Vite client build report for rendered audits and generate selective subscribe-form wrappers.

- Keep mobile article contents focus and disclosure cleanup when the shared runtime handles fragment navigation. Avoid a second scroll after enhanced navigation.

- Add an opt-in rendered audit text scale with clipped-control findings and documented measurement limits.

### Major Changes

- Ship Lumen light and dark in selective CSS. Add Studio, santi020k, Paper, Field, and glass independently with optional style imports. Paper and Field support light and dark reading surfaces and forms. The full stylesheet includes every appearance. The santi020k web theme includes the website’s editorial type, section spacing, paper cards, ink actions, and shared website colors from `@santi020k/theme/site.css` with increased-contrast support.

- Generate selective public component imports and required CSS in editable wrappers. Register only the
  selected Elements constructor, preserve idempotence, and identify catalog fallbacks explicitly.
  Astro wrappers rely on the Lumen 5 automatic component CSS contract.

  Change setup output to the Lumen 5 selective foundation guidance instead of full catalog CSS and
  Elements registration. Keep full styles.css as an explicit convenience option. Source-only doctor
  recognizes selective setup with installed or direct-range major-5 evidence and keeps legacy behavior
  when that evidence is absent. Existing consumers should run setup for their selected framework and
  review the selective installation guide before replacing their current stylesheet setup.

  Use canonical acronym hyphenation for generated wrapper filenames and Elements tags, such as
  QRCode to qr-code. Review existing local imports when replacing older
  acronym wrappers; their files are preserved.

- Add an explicit v5 migration contract and target-version audit evidence. `lumen migrate v5` keeps
  source unchanged and separates compatibility reviews from optional modular delivery and recipe
  adoption. Dependency changes remain opt-in. MCP migration guidance accepts a v5 target while
  preserving the v4 contract. Candidate status is separate from publication approval and availability.

### Minor Changes

- Deliver shared foundation and component CSS through the existing packages. Astro components now
  import their own styles automatically; React and Elements can import `styles/foundation.css` once
  and `styles/components/<kebab-name>.css` where needed. Full and critical styles remain supported.
  Icon defaults use low specificity so component state and sizes survive shared CSS chunk ordering.
  Generated style dependencies include manual-copy recovery and dynamically created toasts.

  Web adapters no longer install the umbrella CLI or expose its binary. Install `@santi020k/lumen`
  as a development dependency to continue using `lumen add`, discovery, and diagnostics. Runtime styles
  resolve through Core, so adapters no longer require the umbrella package or its TypeScript tooling.

- Add editable React and Elements article-reading, site-search-dialog, and image-viewer recipes using selective controls and component styles. Preserve native recovery links, discard stale search results, cancel requests on cleanup, and reconnect Elements controllers on remount.

- Expose matching stable Timeline item, ThemeToggle icon, and WorldMap frame/control parts across web
  adapters. ThemeToggle accepts `--ui-theme-toggle-icon-size`. Elements Timeline decorates native list
  items without replacing their content or listeners and provides a selective registration entry.
  Empty Elements ThemeToggle controls receive accessible default icons and reconnect without duplicate
  click handlers. Doctor guidance recognizes the same shared styling contract.
  Elements SkipLink reveals its host when the native child receives focus and preserves link contrast.

- Add the explicit audit-rendered CLI command for a caller-provided loopback URL. Report per-viewport
  layout overflow, console/page errors, browser request outcomes, and explicit Lumen asset inventories.
  Keep unknown assets unclassified. Guard external requests and redirects, preserve JSON exit behavior,
  and report missing optional project tooling/browser executables.

  Resolve Playwright from the target project as optional development tooling. Preserve ordinary
  source-only doctor behavior and keep browser tooling out of runtime adapter dependencies.

- Add editable Astro code-example and share recipes using selective primitives. Preserve full-source
  copy, highlighted Markdown slots, native disclosure fallbacks, native-share cancellation and focus,
  and stale-result protection. Publish dependency and setup metadata through registry and MCP discovery.

  Enhance the editorial product video recipe with deferred captions, one transcript disclosure,
  navigation pause, loading feedback, and explicit media retry. Keep the close control above a long
  transcript and move focus to the native player after retrying.

### Patch Changes

- Move focus to local Anchor destinations consistently across web adapters without replacing native
  hash scrolling or history. Preserve modified and canceled navigation and authored tab order,
  use the rendering document in React and Elements, and prevent duplicate Astro runtime ownership.

- Join the mobile Article Reading summary and chapter list into one surface and give chapter links larger touch targets in the Astro, React, and Elements recipes.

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

- Give standalone SwiftUI LumenIconButtonStyle labels the intent-specific foreground used by
  LumenButtonStyle, including the contrasting primary icon color for santi020k themes.

- Use the theme’s foreground color on solid web badges so the label stays readable on light brand fills in dark mode.

- Add an opt-in editorial Code appearance with a code icon and visible localized copy feedback. Make block headers wrap at narrow widths and keep copy targets at least 44px without scaling on press. Improve code printing and adopt compact, expandable examples with exact-source copying and overflow hints in the documentation.

- Add an opt-in editorial Prose appearance across the web adapters, with a configurable reading measure, clearer section hierarchy, attributed quotations, and connected native figure captions. Keep authored HTML and component-owned figures intact, including Code and charts.

  Adopt the shared appearance in documentation migration/theme guides and expand the editorial article guide with semantic quotations and media.

  The editable article-reading recipes print article text without contents controls or reading progress.

- Restore the outlines and diagonal strokes of the empty, success, error, and offline illustrations across the web adapters.

- Preserve public Image radius props inside default and editorial Prose. Generic article image rounding no longer overrides `radius="none"` or other explicit Image radii, so a figure can own its outer border and corner clipping without rounded gaps between the image and its caption.

- Keep destructive web alerts and toasts readable on their tinted surfaces in light and dark themes.

- Refine editorial Code headers with deliberate metadata hierarchy, a restrained surface, and a distinct copy control that adapts to narrow containers.

  Add opt-in sticky first columns to Table across web adapters. Row identifiers remain visible during horizontal scrolling, respect RTL, and return to normal flow in narrow containers, records layouts, and print. Documentation reference tables adopt this mode with named keyboard regions and overflow-only reading hints.

  Documentation code examples expose complete-source manual recovery when clipboard access fails.

- Parse each consumer file once when discovering component imports in `lumen doctor`. Unrelated
  imports can no longer mask a removed Astro root export, and type-only imports and source examples
  no longer count as runtime imports.

- Keep external recipe names separate from filesystem paths. Honor inline recipes, reject conflicting
  file and directory destinations before installation, protect linked files during updates, and enforce
  the local registry byte limit while reading. Reject destination collisions across case and Unicode
  normalization forms. The CLI also recognizes canonical component names such as `qr-code`.

- Preserve list indentation and unrelated pnpm settings when updating release-age exclusions during a rollout.

- Resolve v5 dependency migrations and audits through the release manifest so independently versioned companions retain their actual versions. Native Swift and Maven pins remain application-owned.

- Keep compact PhoneInput sizing when shared Input styles load later in another component chunk.

- Preserve the public layer order when component styles load before Tailwind. Keep enhanced native controls hidden and component colors and borders above Tailwind base styles regardless of stylesheet chunk order.

- Clear the native dialog's opposing horizontal inset when centering dialogs and alert dialogs.
  RTL layouts with enlarged text now keep dialog content and close controls inside the viewport.
- Updated dependencies [`1487f80`, `94d13ff`, `73a4b13`, `8ba0ca5`, `3e1d507`, `23d5ef6`, `94cf634`, `d4cb325`]:
  - @santi020k/lumen-core@5.0.0

## 4.4.0

### Minor Changes

- Add four Astro compositions to the editorial recipe family: a testimonial spotlight, a linked timeline, a site footer, and a video dialog with a transcript and direct file fallback.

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

- Updated dependencies [`549994f`]:
  - @santi020k/lumen-core@4.4.0

## 4.3.0

### Minor Changes

- Add an optional Tailwind CSS v4 theme bridge through `tailwind.css`, mapping Lumen semantic colors to utilities that follow root and nested themes. Include the bridge in `lumen init --tailwind`, preserve standalone CSS, and document framework setup, cascade order, component customization, and Preflight choices.

### Patch Changes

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
- Updated dependencies [`27cf27f`]:
  - @santi020k/lumen-core@4.3.0

## 4.2.0

### Minor Changes

- [#105](https://github.com/santi020k/lumen/pull/105) [`089f823`](https://github.com/santi020k/lumen/commit/089f82307f288818e7110cfda6741e4d612472ef) Thanks [@santi020k](https://github.com/santi020k)! - Preserve the host application's appearance when SwiftUI `lumenTheme` uses
  `enforceColorScheme: false`. Caller light/dark preferences now work in either modifier order,
  including with tint disabled, while Lumen keeps the supplied semantic palette. Explicit appearance
  enforcement retains its existing behavior. Includes hosted-view regression coverage for caller
  preferences and inherited light/dark host appearance.

## 4.1.0

### Patch Changes

- [#103](https://github.com/santi020k/lumen/pull/103) [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da) Thanks [@santi020k](https://github.com/santi020k)! - React `DatePicker` places its calendar with the shared floating panel, so short or scrolling dialogs no
  longer clip it. The calendar follows its trigger through scroll and resize, respects RTL, closes on outside
  focus, and restores its styles when it closes. The popover inherits its text color instead of the browser's
  popover default.

- [#103](https://github.com/santi020k/lumen/pull/103) [`80d908f`](https://github.com/santi020k/lumen/commit/80d908f1cc9fbca3c506b3ee4c1eee78695a7a86) Thanks [@santi020k](https://github.com/santi020k)! - The enhanced `InputOTP` native input now spans the field width while staying visually hidden. Its 1px width made
  Chromium apply `maxlength` to the old value when select-all typing or Playwright `fill()` replaced
  the code, which emptied or truncated it.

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

- Loading indicators treat non-string runtime `aria-label` and `aria-labelledby` values as unnamed instead of
  throwing. Floating panels skip focus for a malformed `initialFocus` selector and still return their cleanup.
  React `ListBox` keeps its list name current when an external label mounts, leaves, changes its `id` or `for`, or
  is replaced after the first render, and releases the label ids it generated. Skeleton shimmer and pulse stop
  looping under reduced motion in `critical.css`, which omits the full stylesheet's universal reduction.

- [#103](https://github.com/santi020k/lumen/pull/103) [`131c5a9`](https://github.com/santi020k/lumen/commit/131c5a9f75a0b6196574f18c3ebc1451fd78ecd4) Thanks [@santi020k](https://github.com/santi020k)! - Mirror the Select and NativeSelect chevron in right-to-left layouts so it stays inside the
  inline-end padding instead of overlapping the selected value. The position follows the nearest
  `dir="rtl"` or `dir="ltr"` ancestor, including nested LTR regions, and does not depend on `:dir()`,
  which some consumer CSS pipelines compile into language selectors.
  The generated critical stylesheets retain these inherited direction rules.
- Updated dependencies [[`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da), [`960b62b`](https://github.com/santi020k/lumen/commit/960b62bdd6f663029e8f43041fb375df3f84bf05), `e65d7e5`, [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da)]:
  - @santi020k/lumen-core@4.1.0

## 4.0.0

- Retain adopted form/map interactions and honor late native reset cancellation in React workflows.

- Harden restored date and attachment validation, cross-document copy and map interactions, external form controls, native reset timing, toast placement limits, and RTL map navigation across web and React Native adapters.

- Add mouse and pen drag panning and extend WorldMap zoom to 800%. Render the selection outline above all country fills with rounded joins so neighboring regions cannot clip it or produce spikes at high zoom.

- Rebuild DeviceFrame hardware with tapered laptop decks, curved desktop stands, rounded phone glass, separate side rails and controls, and tablet home recesses. Support white, black, and custom hex finishes through the color prop or attribute while preserving screen content and iframe viewports.

- Add separate MacBook Air and iPad Pro device presets with a tapered deck and even tablet bezels, and refine MacBook Pro hardware with a display notch and full front edge. Improve DeviceFrame documentation with individual device slides, Lumen content, finish controls, and copyable image, HTML, and iframe examples.

- Add accessible WorldMap zoom in, zoom out, and reset controls across web adapters, with center-preserving scaling, native viewport scrolling, bounded zoom, and localized control labels. Split the dotted and solid documentation examples into independent framework code panels using Lumen semantic colors.

- Restore the native selected-value label for SwiftUI pickers that do not provide a custom label, including theme menus on macOS.

- Make the React command-center recipe filter results with local state, show an empty search result, and support arrow keys, Home, End, and Escape without an Astro runtime.

### Minor Changes

- Add saved table views, inclusive amount/date ranges, controlled page selection and guarded review workflows. Ship installable React review, import reconciliation and record workspace recipes with synthetic interactive examples. Applications retain persistence, authorization, financial rules and command reconciliation.

  Use the readable secondary text token for description labels on light surfaces.

- Add controlled media viewport, thumbnail and filmstrip primitives, persistent comparison modes, and installable Studio workspace, adjustment and processing recipes. Keep media services and export host-owned. Include interactive qualification examples and native adapter contracts.

- Add coordinated keyed motion, optional semantic visual effects, chart continuity, and application-owned AI surfaces across web adapters. Include installable product blocks, an interactive visual playground, and optional Motion and Rive integration entry points.

- Add WorldMap for Astro, React, and Web Components with dotted and solid styles, highlighted countries, labeled markers, country selection, theme customization, and reduced motion. Ship public-domain country geometry behind an explicit core subpath, with no runtime requests or new dependencies.

### Patch Changes

- Keep warning alert and toast text readable against tinted surfaces, including import findings and uncertain-save guidance. Preserve warning borders and backgrounds.

- Give DeviceFrame matte white and charcoal finishes with layered rims, recessed cameras, a sculpted iPhone notch, and softly shaded bases. Add a responsive grouped showcase while preserving HTML and fixed iframe viewports.

- Keep consistent header padding and space between the hover background and body in bordered Accordion, Collapsible, and ToolActivity components. Preserve compact flush accordion spacing.

- Refine DeviceFrame proportions with slimmer consistent phone bezels, smaller hardware details, a thinner MacBook base, and a shaped iMac stand. Give the demonstration gallery more space while preserving camera clearance and fixed iframe viewports.

- Refine DeviceFrame with MacBook Pro, iMac, and Pixel presets, minimalist matte frames, camera details, side buttons, and simple bases. Reserve hardware space for live HTML and iframe content, and let phone images fill the glass. Refresh the interactive gallery and retain all generic device presets.


- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0

### Patch Changes

- [#95](https://github.com/santi020k/lumen/pull/95) [`b5cff90`](https://github.com/santi020k/lumen/commit/b5cff90c682a36b7cc5d51b7f9bc06c34dab2a37) Thanks [@santi020k](https://github.com/santi020k)! - Recognize Astro runtime import aliases when checking missing or duplicate mounts. Ignore type-only
  runtime imports, front matter example strings and HTML comments, and scan tag boundaries linearly.

- Keep Compose sheets mounted through their native exit animation, allow interrupted dismissal to
  reopen safely, and preserve programmatic closure of non-dismissible sheets. Add native playground
  Motion examples for expansion, simulated save feedback, reduced effects, and sheet presentation.

- Respect system reduced motion on overlay backdrops as well as panels. Preserve drawer centering inside Stack and Grid instead of resetting overlay margins. Add drawer and sheet previews alongside the dialog in the motion playground, with keyboard, interrupted-close, layout, and system/local preference coverage.

- Render all four accessible setup steps in the Elements onboarding recipe, including the current Workspace step.
  Keep login examples within their container by including padding in their declared width.

- [#95](https://github.com/santi020k/lumen/pull/95) [`6fdb48b`](https://github.com/santi020k/lumen/commit/6fdb48bc21aec3c3c34500d8cb9f5ad1b3b4b566) Thanks [@santi020k](https://github.com/santi020k)! - Preserve application-resolved MultiSelect sheet headings and SectionHeader counts as verbatim text.
- Updated dependencies [`aca1577`, [`c8d7a4b`](https://github.com/santi020k/lumen/commit/c8d7a4b7a529d6f7a06209103c0ee9790a040ca2)]:
  - @santi020k/lumen-core@4.0.0

- Add DeviceFrame for laptop, desktop, iPhone-style, Android-style, and tablet demonstrations with
  slotted HTML, images, fixed iframe viewports, orientation, shell tones, and configurable screen sizes.

- Add dependency-free presence motion with shared timing, fade/slide/scale presets, abortable enter/exit effects, and reduced-motion support. Smooth native disclosure transitions progressively enhance supporting browsers while retaining immediate native toggles elsewhere. Add a local reduced-motion scope and an interactive motion playground for component entrances, dialogs, feedback, and list changes.

- Distinguish contextual for-of operators from identifiers and skip regex literals after new in Astro runtime diagnostics.

- Recognize regex literals after expression keywords when diagnosing Astro runtime mounts without confusing property access with keywords.

- Reopen SwiftUI and Compose Mentions suggestions when focus returns after Escape.

### Minor Changes

- Add exact localized AmountField drafts across web adapters and a React Hook Form controller.
  Add opt-in MessageScroller following and reader-anchor preservation. Introduce consumer upgrade
  review signals, semantic theme diagnostics, and installable React form and operational-record recipes.

### Patch Changes

- Add visual email-code sign-in, verification, and passkey recovery examples to the
  Astro, React, and Elements auth-onboarding recipes. Auth integration remains an
  optional application concern; preview controls do not authenticate or send email.
- Updated dependencies [`6cfcdf7`]:
  - @santi020k/lumen-core@4.0.0

- Recognize Astro runtime import aliases when diagnosing missing or duplicate mounts, excluding type-only imports and example markup.

- Preserve application-resolved Swift MultiSelect sheet headings and SectionHeader counts as verbatim text.

- Preserve source edits made during migration ledger writes, clear unapplied fingerprints, and allow a safe retry.

- Map Compose Material surface containers and navigation selection colors to Lumen semantic tokens, removing fallback purple from adaptive bottom bars and rails.

- Keep sparkline endpoints circular and line strokes uniform when a chart stretches to fit a wide or shallow container.

- Add controlled MultiSelect to React Native and SwiftUI alongside Compose, retaining selections
  outside filtered results, blocking disabled/read-only edits, and exposing loading/retry and localized
  action labels. Forward application safe-area insets into the React Native sheet. Add a complete,
  checked web-to-native catalog audit for the remaining v4 gaps.

### Major Changes

- Finalize web form visual sizing with visualSize/visual-size on Select, PhoneInput and Segmented, preserving native numeric size. Add conservative literal migration previews and a complete machine-readable v4 breaking inventory. Fix controlled Segmented ownership, Select accessibility/callback/reset behavior, Elements scalar reconnection and reset defaults, and multiple-select submission. Add selective React component and Elements VirtualList imports with measured bundle and packed-consumer checks. Existing root imports remain supported.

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

- Keep editable Combobox focus in the input with active-descendant navigation, composition-safe
  shortcuts and live option updates. Report React selection through onChange for controlled forms.
  Dismiss only the innermost active popup on Escape and preserve canceled events and text editing.

  Migration: use aria-activedescendant and aria-selected instead of focusing option buttons. Enter
  commits only an active option in an open list; otherwise native form behavior remains available.

- Preserve VirtualList scroll height with fixed-height row windows and inert spacers across web
  adapters. Refresh changing rows and resized containers, retain keyboard focus, and restore row
  state on cleanup. Range endpoints are inclusive; empty lists report endIndex -1.

  Add cancelable rich-text command requests and a React commandHandler option so external engines
  can execute commands once without a browser fallback. Existing command events report completion.

### Minor Changes

- Add controlled native Tree components and graph models for React Native, SwiftUI
  and Compose, with explicit invalid/status states and inherited disabled branches.

- Extend native range filters to React Native and SwiftUI with independently named endpoints,
  localized formatting, controlled domain stepping, and disabled/read-only protection.

- Add CalendarHeatmap, FunnelChart, and BoxPlot across web and native adapters with shared validation,
  semantic chart colors, localized formatting, responsive layouts, and accessible exact data.
  Calendar heatmaps use explicit Gregorian date-only ranges; funnels preserve supplied stage order;
  box plots accept precomputed quartiles, whiskers, and outliers without performing application statistics.

- Add canonical Default, Studio and Glass appearance presets, scoped web styling and ThemeBuilder radius, spacing and border customization. Native adapters expose preset palettes and explicit surface material with opaque fallbacks. Swift and Compose consumers must rebuild for the updated theme and surface signatures; see the appearance presets guide.

- Add attachment list and browser-owned image preview composition with localized fallback states,
  retry identity, safe state events, and independent application-owned file actions.

- Add BulletChart across Astro, React, Web Components, React Native, SwiftUI, and Compose.
  Compare actual values with targets and labeled qualitative ranges using an honest zero-inclusive
  domain. Preserve missing measurements, localized exact data, responsive typography, and native
  accessibility. Existing chart APIs remain compatible.

- Add Compose TopAppBar, SwipeActions, MultiSelect, RangeSlider, and AdaptiveListDetailScaffold.
  Keep selection, navigation, persistence, and destructive operations application-owned; provide native
  Material behavior, localized accessibility labels, disabled states, and Android reference examples.

- Add dashboard filter and change-summary composition, richer responsive React DataTable records and
  shared sorting controls, top-layer React overlays with collision placement and focus handoff, and
  ScatterChart logarithmic X scales, independent formatting, explicit domains, and labeled references.
  Document host-owned freshness, import review, activity inbox, and persistent Kanban recipes.
  Keep controlled filter disclosure under host ownership and advance manual table sorting from the
  authored header state without changing server row order.

- Add DialogHeader, DialogTitle, DialogBody, DialogFooter, and DialogClose across the web adapters. Compound dialogs keep their header and actions visible while long task content scrolls. Close actions honor cancelled clicks and disabled controls.

  FileUpload accepts localized selected-file count labels and clears selected-file feedback after an accepted native form reset.

- Add complete page-header and section-header recipes for Astro, React and Elements with localized
  navigation and action labels, optional metadata, heading hierarchy, and wrapping actions.

  Honor a caller-provided accessible navigation label in Astro Breadcrumb.

- Close advanced-input and media gaps across React Native, SwiftUI and Compose with number, time,
  autocomplete, password, numeric OTP and image comparison controls. Preserve controlled state,
  localized drafts, native secure entry and autofill hints, explicit cancellation and accessible
  adjustment. Add exact bounded decimal, numeric OTP and same-day time helpers for web and native
  consumers, plus bilingual native playground examples and a form-submission error recipe.

- Repair chart data disclosures with full-width controls, bounded keyboard scrolling, and sticky
  headers across the web adapters. Add WaterfallChart and Histogram to React Native, SwiftUI, and
  Compose, with matching invalid-input behavior, exact values, and native expandable data lists.

- Add Android Compose TimeField, Autocomplete, NumberField, and PullToRefresh contracts and discovery.
  Time selection confirms drafts; autocomplete exposes host-owned results and recovery states;
  numeric entry preserves localized drafts with exact decimal steps; refresh remains host-controlled
  and includes an accessibility action. These are additions to the unpublished Lumen 4 candidate.

- Add Compose PasswordField, InputOTP, Tooltip, and ImageComparison with native autofill hints,
  controlled code normalization, Material tooltip behavior, and accessible image adjustment.
  Include Android playground examples, localized documentation, and reviewed public API baselines.

- Add DescriptionItem, DescriptionTerm, and DescriptionDetail for rich description values across the web adapters. Astro and React preserve native definition-list markup; Web Components provide explicit group, term, and definition roles. Long values wrap within their grid column.

- Add Histogram and WaterfallChart to the web catalog with explicit data contracts, shared geometry,
  validation, accessible summaries, and source tables. Add continuous numeric and time axes,
  reference annotations, optional keyboard and pointer inspection, interactive legends, and cursor
  synchronization to LineChart. React supports controlled cursor selection.

  Heatmaps now label axes, display a sequential or diverging color legend, and mark missing cells
  distinctly from measured zero. Duplicate coordinates use the first observation consistently.
  Existing category line spacing remains the default. Native component coverage is unchanged.

- Add a controlled React DateRangeCalendar with visible endpoint calendars, inclusive
  range highlighting, bounded presets, keyboard navigation and responsive shared styles.
  Consumers own draft state and confirmation actions.

  Add DateRangeInput for polished input-attached selection, draft Apply/Cancel,
  localized validation and summaries, optional form entries, viewport-aware positioning,
  keyboard dismissal and a separately scrolling body with visible actions.

- Add LollipopChart and DumbbellChart across Astro, React, Elements, React Native, SwiftUI, and Compose.
  The charts preserve missing values, share a zero-inclusive domain, and provide readable exact data.
  Refine BulletChart with a slimmer track, quieter range bands, and a capped target marker.

### Patch Changes

- Fit scatter, combo, and range charts to narrow screens with readable responsive axis labels.

- Keep success Alert and Toast text readable on their tinted surfaces by using the semantic
  ink color. Success borders and backgrounds retain their status color across web adapters.

- Refine Accordion and Collapsible with aligned container-owned content insets, calmer borders and
  heading weight, and a fixed circular toggle background. Preserve keyboard focus, reduced motion,
  flush styling, and native disclosure behavior without JavaScript across the web adapters.

- Improve inactive CodeTabs label contrast in the shared stylesheet so framework selectors remain readable in the light theme.

- Reject unsafe external component names before wrapper generation. Keep schedule availability
checks conservative for malformed intervals and report invalid resize or recurrence inputs
explicitly without changing persisted event records.

- Reduce published web artifact sizes within the existing v4 budgets. React compacts its component build
  without renaming identifiers, Web Components use native private methods for internal behavior, and
  the shared stylesheet retains the same rules with concise section comments. Public APIs stay unchanged.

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

- Refine web chart presentation with responsive plots, fading area fills, quieter grids, compact
  legends, clearer typography, and a floating inspection panel that stays inside the chart. Improve
  heatmap legend alignment and preserve all row labels at narrow sizes. The default line aspect ratio
  is wider and pie charts are more compact; existing data contracts and imports remain unchanged.

- Keep Compose adaptive list/detail content in one pane at accessibility font scales of 2 or larger.
  The Android Workspace example now uses the shared scaffold while retaining selection, drafts and Back navigation.

- Improve native sheet scrolling, dismissal protection, keyboard integration, and accessibility text
  layouts. React Native sheets accept explicit initial and return focus targets. Required-field and
  tab-panel descriptions are caller-localizable in React Native and Compose. SwiftUI rows and section
  headers stack at accessibility text sizes. SwiftUI and Compose consumers must rebuild for the
  updated sheet signatures; application-owned lazy or virtualized sheet content should disable the
  additional scrolling wrapper.

  Add the optional React Native foundations entrypoint, which shares root implementations and avoids eager full-catalog imports.

  Native horizontal button groups wrap or stack when space is limited and switch to vertical layouts at accessibility text sizes.

  Add an optional React Native graphics entrypoint for statically imported, app-owned SVG components. It shares root icon behavior while avoiding the full named catalog; root name and custom icon APIs remain available.

- Use the secondary text token for small Card descriptions so the Default and Glass light presets
  meet text contrast requirements on opaque surfaces.

- Updated dependencies [`dcbb1c0`, `c71c50a`, `7163f95`, `ef5187d`, `788125f`, `55a1032`, `551f903`, `85f332c`, `0ea4a4e`, `bd11bc0`, `7a17060`, `79d9b0a`, `edf9cbe`, `059aae9`, `bd11bc0`, `aba0839`]:
  - @santi020k/lumen-core@4.0.0

- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0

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

- Fit line, bar, scatter, range, and combo chart geometry to the available container width. Keep every plotted value visible on phones with readable axis text and a compact plot height, and resize when the container changes.

  Fit web bar charts to narrow cards across Astro, React, and Web Components, reserving more room for horizontal category labels and spacing value-axis labels to avoid overlap.

- Validate malformed decoded waterfall and histogram rows before accumulation or sorting, and fail closed with empty geometry. Reset Elements calendars to their latest configured value and focus form-owned external controls from error summaries. Align image-comparison crops and dividers with native range direction in LTR and RTL. Preserve decorative and custom accessibility descriptions for Compose flag text fallbacks.
- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0

- Preserve regex literals during source migration with the existing TypeScript compiler parser as a runtime dependency; leave parser-exhausting input unchanged for manual review and recognize manifests on platform-native paths. Reject malformed serialized heatmap datasets atomically and guard native time display against malformed locales while preserving hour-format preferences.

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

### AI Workflow Improvements

- Add version-aware AI workflows with exact installed-package compatibility checks, v4 migration discovery, concrete MCP usage schemas, and English/Spanish search. Preview known static embedded SDK import migrations with `lumen migrate v4`; preserve examples and report dependency and application review decisions before applying changes.

  Package portable plugin 1.1.0 with shared Codex/Claude manifests, a pinned v4 catalog, build/review/migration skills, and an optional read-only Claude reviewer. Add actual authenticated agent benchmarks with independently checked types, browser interactions, accessibility, migration output, and version-mismatch review.

### Phone Input Improvements

- Polish international phone inputs with shared offline flag artwork, compact country selectors,
  continuous borders, consistent spacing, visible validation, and complete disabled/read-only states.
  Expose input attributes and refs directly, and add reusable country flags and read-only phone views.

  In v4, Astro and React PhoneInput `id` labels the actual number input. Web Components expose
  `input-id` and render the visual phone frame inside the host. Remove consumer flag overlays and
  DOM attribute patches; use the public props and stable phone parts instead.

## 3.0.1

### Patch Changes

- [#88](https://github.com/santi020k/lumen/pull/88) [`b4af91a`](https://github.com/santi020k/lumen/commit/b4af91a087644fcb430a0e0895eafd4a60a1c251) Thanks [@santi020k](https://github.com/santi020k)! - Prevent line-chart value labels from being clipped by sizing the SVG plot padding from the formatted axis values across Astro, React, and Web Components. Chart data disclosures now use a clear, touch-friendly open and close control instead of the browser's cramped default marker.
- Updated dependencies [[`b4af91a`](https://github.com/santi020k/lumen/commit/b4af91a087644fcb430a0e0895eafd4a60a1c251)]:
  - @santi020k/lumen-core@3.0.1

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

### Patch Changes

- Updated dependencies [`484880b`]:
  - @santi020k/lumen-core@3.0.0

## 2.1.0

### Minor Changes

- Complete the v2 consumer-improvement contracts: localizable chart support copy, semantic native
  chart references and datum tones, richer SwiftUI form composition, adaptive native layouts,
  success actions, contextual React Native fields, complete CopyButton and reveal semantics,
  component-aware diagnostics, explicit shared-library integration boundaries, packed Astro runtime
  coverage, rendered migration checks, and adoption-ready registry output.

### Patch Changes

- Replace the Swift phone-number dependency with Lumen-owned parsing, validation, formatting,
  country detection, and generated metadata.

- Make `lumen doctor` internal-selector findings identify likely components, recommend the detected
  adapter's public class API, and suggest `data-slot` only when the component publishes that stable
  styling hook.

- Improve native control semantics and accessibility: preserve semantic SwiftUI button roles,
  expose loading icon buttons and spinner tints, keep disabled quiet Compose buttons transparent,
  allow status messages to reflow, make the full React Native toggle row interactive, preserve its
  supporting guidance, and give native selection rows and search actions density-aware targets.
  Keep compact chip removal independently operable with an explicit WCAG-sized target, and ensure
  React Native toast and banner dismissal controls meet native touch-target guidance. Align native
  live feedback for toast and field-group validation updates, and keep Compose required labels to one
  unambiguous accessibility description.
- Updated dependencies [`da315f0`]:
  - @santi020k/lumen-core@2.1.0

## 2.0.0

### Major Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Finalize the Lumen 2 breaking contracts: import the Astro runtime from its dedicated subpath,
  replace the deprecated Sonner viewport name with ToastViewport, reserve native `size` for numeric
  form-control sizing, and move React Native date fields to the optional `datetime` subpath. The v2
  migrator automates the supported source changes, while the Swift surface enums gain the reviewed
  larger semantic roles.

### Patch Changes

- Updated dependencies [[`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105)]:
  - @santi020k/lumen-core@2.0.0

## 1.8.0

### Minor Changes

- [#51](https://github.com/santi020k/lumen/pull/51) [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082) Thanks [@santi020k](https://github.com/santi020k)! - Expand pay-only-for-use web delivery with selector-loaded Astro phone and overlay controllers, a grouped
  granular Elements foundations entrypoint, and server-safe React Card, layout, typography, and
  accessibility primitives that are shared with the full client catalog. Add accessible in-memory
  string and numeric sorting to structured React DataTable columns. Publish a generated critical-web
  stylesheet for the essential forms, feedback, navigation, overlay, and data-table surface.
  Keep non-native custom-element dialogs above surrounding content so their controls remain operable on
  mobile layouts.

### Patch Changes

- [#51](https://github.com/santi020k/lumen/pull/51) [`09fa666`](https://github.com/santi020k/lumen/commit/09fa666828dbae116b254445de1a33eaee7b54e8) Thanks [@santi020k](https://github.com/santi020k)! - Keep the Lumen v2 source migrator out of generated, cached, and vendored dependency trees, including
  SwiftPM and Xcode build checkouts, CocoaPods, framework build output, and common web-tool caches.
- Updated dependencies [[`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`3fb570d`](https://github.com/santi020k/lumen/commit/3fb570d7226780ce6d0d5ff09d2d22121bf1e7f0), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082)]:
  - @santi020k/lumen-core@1.8.0

## 1.7.0

### Minor Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add a shared ErrorState contract and accessible recovery surface for unavailable regions and pages,
  with error and offline contexts, compact and page layouts, explicit live-region policy, safe support
  references, application-owned actions, and an error-handling decision guide.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Expand shared surface radii for app-owned mobile cards and media, and improve SwiftUI product
  adaptation with palette overrides, optional tint ownership, configurable card geometry, and
  status icons that do not communicate state through color alone.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Extend `lumen doctor-native` with a registry-derived, non-authoritative adoption inventory and an
  Android JDK, SDK, platform-package, and conditional NDK preflight. Emit both readable and JSON
  reports, and fail only when a required local toolchain dependency is unavailable.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add `LumenTextContent` to preserve SwiftUI localization keys, localization resources, and verbatim
  runtime strings across common text, field, validation, accessibility, and action boundaries. Add a
  live English and Spanish playground example driven by application-owned locale state.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Export typed Tabs change-event contracts, keep selected tabs visible in horizontally overflowing
  lists, expose the Lumen CLI through every web adapter, and detect duplicate stylesheet entrypoints
  across an application boundary.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Expand pay-only-for-use web delivery with selector-loaded Astro phone and overlay controllers, a grouped
  granular Elements foundations entrypoint, and server-safe React Card, layout, typography, and
  accessibility primitives that are shared with the full client catalog. Add accessible in-memory
  string and numeric sorting to structured React DataTable columns. Publish a generated critical-web
  stylesheet for the essential forms, feedback, navigation, overlay, and data-table surface.
  Keep non-native custom-element dialogs above surrounding content so their controls remain operable on
  mobile layouts.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add the focused `LumenWidgetUI` Swift Package product with generated semantic tokens and
  WidgetKit-safe text, icon, badge, and compact-stat treatments for full-color, accented, vibrant,
  increased-contrast, and large-text rendering.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add a dry-run-first `lumen migrate v2` workflow that safely previews and applies the accepted Astro
  runtime-import and visual-size migrations, reports ambiguous cases for manual review, and remains
  idempotent across repeated runs.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled native date and date-range fields across React Native, SwiftUI, and Jetpack Compose,
  with system picker behavior, bounds, coordinated range values, and validation context.

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Add a controlled, accessible `LumenTabs` primitive to the React Native, SwiftUI, and Jetpack
  Compose adapters, with native gallery examples and shared documentation.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

### Patch Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Attach Compose date and phone validation errors directly to their actionable controls so TalkBack
  announces invalid context when users focus the date button or editable phone field. Dismiss open
  date, picker, and phone-country overlays when their controls become disabled, and keep empty pickers
  unavailable so disabled state cannot leak later selection callbacks.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Make the authored Lumen light palette the canonical default across web, React Native, SwiftUI, and
  Compose, keep semantic theme overrides intact, and allow built-in web themes on nested boundaries.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Keep the Lumen v2 source migrator out of generated, cached, and vendored dependency trees, including
  SwiftPM and Xcode build checkouts, CocoaPods, framework build output, and common web-tool caches.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Align native text-field validation semantics so an error message implies an invalid Compose field,
  while SwiftUI preserves the entered accessibility value and announces validation separately.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Expose meaningful required-field labels and exact validation context across native grouped,
  multiline, and date-range controls without replacing consumer-supplied accessibility guidance.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Expose disabled accessibility state consistently from React Native text fields, textareas, search
  fields, chip removal actions, and phone inputs, including country selectors with an empty allow-list.
  Preserve caller-supplied accessibility state and prevent buttons from being assigned a non-button
  accessibility role. Run rendered TSX component behavior tests in the standard React Native package
  suite so these semantics remain covered in CI. Announce validation context from React Native date,
  phone, and multiline controls without dropping consumer accessibility props, and keep SwiftUI
  textarea values distinct from their validation hints.
  Dismiss React Native date, generic, and phone-country pickers when their controls become disabled,
  keep them closed after re-enabling until the next user action, and disable generic pickers with no
  available options.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Graduate the React Native phone contract and the Compose phone and Wear compositions into the
  supported Lumen 2 surface. Remove obsolete Kotlin opt-in annotations, publish accurate React Native
  peer-install guidance, document the separate Wear OS artifact, and replace the incompatible public
  Expo Go launch link with supported browser and local-native playground paths. Restart the two-release
  stability soak from the newly frozen stable baselines.

  Declare visionOS 1 support for the SwiftUI application product, include visionOS in API-baseline
  and clean-consumer verification, and keep the WidgetKit product on its accurate iOS, iPadOS,
  macOS, and watchOS contract until its visionOS 26 rendering dependency can be adopted deliberately.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Harden external registry loading and installation with bounded manifest reads, strict manifest
  metadata, relative inline-file paths, duplicate-path rejection, and symbolic-link escape protection.
  Keep self-hosted and Worker MCP transports behind safe JSON error boundaries, expose catalog
  readiness, and fail closed when abuse protection is unavailable. Freeze the MCP, React Hook Form,
  and brand-icon public exports in the reviewed web API baseline alongside the rendering packages.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add the canonical `ToastViewport` contract across web adapters, retain `Sonner` as a deprecated
  1.x compatibility alias, and teach the Lumen 2 migrator to rename imports and custom elements
  without losing viewport configuration or children.

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Correct the SwiftUI tvOS availability contract so the package builds from its declared tvOS 16
  baseline, with platform-native exclusions documented for textarea, share, and menu controls.

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Freeze the consumer-validated Wear OS theme, tone, action, progress, and status contracts as
  Supported. Mark the metric and list-row evaluation APIs with an explicit opt-in, and remove
  implementation-only sizing and progress helpers from the public Wear ABI before native stability.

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

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add cross-platform phone input contracts for web, React Native, SwiftUI, and Jetpack Compose with
  localized country metadata, supplementary flags, calling codes, as-you-type formatting,
  metadata-backed validation, and E.164 output.
- Updated dependencies [[`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92)]:
  - @santi020k/lumen-core@1.7.0

## 1.7.0-rc.0

### Minor Changes

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled native date and date-range fields across React Native, SwiftUI, and Jetpack Compose,
  with system picker behavior, bounds, coordinated range values, and validation context.

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Add a controlled, accessible `LumenTabs` primitive to the React Native, SwiftUI, and Jetpack
  Compose adapters, with native gallery examples and shared documentation.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

### Patch Changes

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Correct the SwiftUI tvOS availability contract so the package builds from its declared tvOS 16
  baseline, with platform-native exclusions documented for textarea, share, and menu controls.

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Freeze the consumer-validated Wear OS theme, tone, action, progress, and status contracts as
  Supported. Mark the metric and list-row evaluation APIs with an explicit opt-in, and remove
  implementation-only sizing and progress helpers from the public Wear ABI before native stability.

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

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add cross-platform phone input contracts for web, React Native, SwiftUI, and Jetpack Compose with
  localized country metadata, supplementary flags, calling codes, as-you-type formatting,
  metadata-backed validation, and E.164 output.
- Updated dependencies [[`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92)]:
  - @santi020k/lumen-core@1.7.0-rc.0

## 1.6.0

### Minor Changes

- [#36](https://github.com/santi020k/lumen/pull/36) [`1c4de1b`](https://github.com/santi020k/lumen/commit/1c4de1bbf7d2414896b04c69f2b6810f10b4a0dd) Thanks [@santi020k](https://github.com/santi020k)! - Add the complete generated cross-platform Lumen icon catalog with 1,777 Lucide-backed interface
  icons and 573 namespaced Font Awesome Free brand icons. Expose semantic names through React Native,
  SwiftUI, and Compose icon and icon-button APIs while preserving custom graphic components, SF
  Symbols, and `ImageVector` values as native escape hatches. Generated packages retain the Lucide,
  Feather, and Font Awesome attribution and license notices. Public platform guides and native
  component references link to the searchable interface and brand catalogs and document each
  platform's generated name syntax and discovery collection.

## 1.5.0

### Minor Changes

- [#33](https://github.com/santi020k/lumen/pull/33) [`dbd8430`](https://github.com/santi020k/lumen/commit/dbd8430aca1f935f4ac1dcb201bda2f4e7f52663) Thanks [@santi020k](https://github.com/santi020k)! - Add a token-aware SwiftUI `LumenLink`, rich and locally controlled SwiftUI disclosure labels,
  availability-safe native tab-bar minimization, adaptive tab accessories, and developed native
  composition guidance for settings, dense rows, asynchronous states, metrics, navigation, and
  adaptive actions. Add threshold-based nested-scroll navigation behavior for Compose and a dependency-
  free visibility controller with an animated collapsible navigation bar for React Native while
  retaining platform-owned navigation, scrolling, and lifecycle behavior.

  Add cross-adapter destination re-selection and accessible dot, text, and capped count badges;
  compact Compose and React Native navigation accessories; Material adaptive bar/rail navigation for
  Android; and Compose floating actions that can hide or follow scroll-responsive navigation.

- [#33](https://github.com/santi020k/lumen/pull/33) [`dbd8430`](https://github.com/santi020k/lumen/commit/dbd8430aca1f935f4ac1dcb201bda2f4e7f52663) Thanks [@santi020k](https://github.com/santi020k)! - Publish a cross-platform release manifest, expose it through the MCP server, and add
  `lumen doctor-native` for read-only Swift and Compose version, resolver-pin, and theme-placement
  diagnostics. Extend the web doctor with advisory suggestions for likely hand-built dropdown, theme,
  dialog-focus, and keyboard-menu behavior while preserving application-specific compositions.

- [#33](https://github.com/santi020k/lumen/pull/33) [`dbd8430`](https://github.com/santi020k/lumen/commit/dbd8430aca1f935f4ac1dcb201bda2f4e7f52663) Thanks [@santi020k](https://github.com/santi020k)! - Add focused watchOS and Wear OS component contracts for round essential actions, circular progress,
  compact statuses, at-a-glance metrics, and wearable list rows. Publish Wear OS through the separate
  `lumen-compose-wear` artifact, make the Swift package genuinely compile for its declared watchOS
  platform, and keep watch lifecycle and domain behavior application-owned.

## 1.4.0

### Minor Changes

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add token-aware `Graphic`, `Backdrop`, and `Illustration` primitives across Astro, React, Elements,
  React Native, SwiftUI, and Compose. Shared decorative presets frame application artwork, add ambient
  patterns behind content, and provide semantic empty, success, error, and offline scenes without
  bundling platform-specific bitmap assets.

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled alert-dialog, sheet, and anchored-menu contracts across React Native, SwiftUI, and
  Compose. Add token-aware share buttons that delegate destination selection to each operating
  system while keeping application content and presentation state host-owned.

### Patch Changes

- Updated dependencies [[`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce)]:
  - @santi020k/lumen-core@1.4.0

## 1.3.0

### Minor Changes

- [#28](https://github.com/santi020k/lumen/pull/28) [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled and uncontrolled language-toggle behavior across the shared core, Astro, React, and
  Elements adapters, including persistence, document-language synchronization, accessible labels,
  events, and a React hook. Add discoverable dropdown-menu trigger, content, item, separator,
  disabled, and status contracts across Astro and React.

- [#28](https://github.com/santi020k/lumen/pull/28) [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75) Thanks [@santi020k](https://github.com/santi020k)! - Add intentionally platform-specific native controls without requiring artificial adapter parity.
  React Native gains a semantic pull-to-refresh control, SwiftUI gains a bounded date field with
  validation context, and Compose gains a Material floating action button with Lumen intents and sizes.

- [#28](https://github.com/santi020k/lumen/pull/28) [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75) Thanks [@santi020k](https://github.com/santi020k)! - Let SwiftUI and Compose applications integrate product-owned themes through public native APIs.
  Swift palettes now have a public initializer and can be injected without forcing the preferred
  system appearance. Compose can map an existing Material 3 color scheme into Lumen semantic roles,
  preserve explicit product colors, and reuse product typography and shapes through one provider.
  Move consumable Compose plugin versions to the standalone settings boundary, enforce Android lint
  warnings as errors, refresh the native toolchain baseline, and document release-pinned installation.

### Patch Changes

- Updated dependencies [[`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75)]:
  - @santi020k/lumen-core@1.3.0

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

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Expose native element refs through the React Avatar and Separator component contracts so shared UI
  packages can replace compatibility wrappers without giving up focus or measurement access. Include
  React Native and the complete Lumen package family in rollout inventories and verification routing,
  and preserve the first repository when an inventory is run without an optional target version.

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Improve package discovery with framework-specific documentation homepages and npm search keywords.

- Updated dependencies [[`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684), [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684), [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684), [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684)]:
  - @santi020k/lumen-core@1.2.0

## 1.1.0

### Minor Changes

- [`e5a6b36`](https://github.com/santi020k/lumen/commit/e5a6b366ed28a5513c375afb3f36ac26117b749f) Thanks [@santi020k](https://github.com/santi020k)! - Make `lumen doctor` workspace-aware, ignore generated build trees, parse real adapter imports,
  recognize controlled Astro toggles, and deduplicate diagnostics. Preserve native form-control
  `size` across adapters while adding explicit Astro `visualSize` and Elements `visual-size` styling
  contracts with pre-1.0 alias compatibility.

### Patch Changes

- Updated dependencies [[`e5a6b36`](https://github.com/santi020k/lumen/commit/e5a6b366ed28a5513c375afb3f36ac26117b749f)]:
  - @santi020k/lumen-core@1.1.0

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

- [#13](https://github.com/santi020k/lumen/pull/13) [`988c097`](https://github.com/santi020k/lumen/commit/988c097967ddfc904e4bf308dadbf9eed153d793) Thanks [@santi020k](https://github.com/santi020k)! - Add five installable, multi-framework product template recipes for analytics, SaaS administration,
  commerce, project workspaces, and authentication/onboarding.

### Patch Changes

- [#13](https://github.com/santi020k/lumen/pull/13) [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914) Thanks [@santi020k](https://github.com/santi020k)! - Parse token declarations in linear time to prevent crafted CSS from slowing down token audits.

- Updated dependencies [[`6e84499`](https://github.com/santi020k/lumen/commit/6e84499b05e1e3cda0087e686db88663de351c48), [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914), [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914), [`32448b0`](https://github.com/santi020k/lumen/commit/32448b02030177788ebcdbb4ee91eb55f3bbfbff), [`da44247`](https://github.com/santi020k/lumen/commit/da44247c127a77744bdd84ace78b85a9ba586839)]:
  - @santi020k/lumen-core@1.0.0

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

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Add a polymorphic `as` prop to `Stat` so standalone metrics can use an `article` or `section`
  root while preserving `div` as the default. Add `default`, `accent`, and `glass` visual variants
  across Astro, React, and Web Components.

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Restore the `Particles` primitive as a density-controlled field of softly glowing,
  slowly drifting particles across Astro, React, and Web Components. Keep the
  decorative field static-free when reduced motion is requested.

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Use the canonical Santi020k Montserrat family stack across Lumen interface text, including generated
  Watermark tiles, while keeping font loading and the `--ui-font` override under application control.
- Updated dependencies [[`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79), [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79), [`0b68131`](https://github.com/santi020k/lumen/commit/0b681319874b1ad2f6fe68f68df15dc14c6c0922), [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79)]:
  - @santi020k/lumen-core@0.4.0

## 0.3.0

### Minor Changes

- [#7](https://github.com/santi020k/lumen/pull/7) [`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f) Thanks [@santi020k](https://github.com/santi020k)! - Add `CodeTabs` to the shared catalog with accessible, synchronized, copyable code examples across
  Astro, React, custom elements, and MCP discovery.

- [#7](https://github.com/santi020k/lumen/pull/7) [`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f) Thanks [@santi020k](https://github.com/santi020k)! - Add a coordinated pnpm consumer rollout command, full-screen dialog layouts across every framework,
  and circular focus treatment for the theme toggle.

### Patch Changes

- [#7](https://github.com/santi020k/lumen/pull/7) [`069b6aa`](https://github.com/santi020k/lumen/commit/069b6aaf1e391aec9830ecaa98a6b9bf8c7420b7) Thanks [@santi020k](https://github.com/santi020k)! - Refine Accordion and Collapsible surfaces with clearer open states, roomier disclosure targets, and more polished hover and focus feedback.

- Updated dependencies [[`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f)]:
  - @santi020k/lumen-core@0.3.0

## 0.2.0

### Minor Changes

- [`81bf725`](https://github.com/santi020k/lumen/commit/81bf7256a1091b0e05cdbf919b5b42691ab861d8) Thanks [@santi020k](https://github.com/santi020k)! - Add wrapped block-code output across framework adapters, refine native accordion disclosure styling,
  and teach the registry and MCP catalog that Astro motion primitives require styles and
  `UIPrimitives`.

- [`241e1b6`](https://github.com/santi020k/lumen/commit/241e1b6e1d0de6e12e4e0b54a3714d69aba49063) Thanks [@santi020k](https://github.com/santi020k)! - Add migration-friendly link, pill, toggle, navigation menu, and sidebar contracts. Links now support
  safe new-tab handling and inherited presentation, pills can render as links, Astro toggles expose a
  cancelable controlled-state intent, navigation surfaces can opt out of Lumen presentation, and
  Astro tabs can generate relationships, persist selection, synchronize groups, and emit changes.
  The Astro theme toggle now switches and persists configured themes with the same circular reveal
  used by the other framework adapters while respecting reduced-motion and touch preferences.
  Astro component class props now preserve the nullable native attribute type for strict passthrough.
  Cards and button links can also opt out of presentation while preserving their public semantic
  contract and stable class hook.
  The umbrella CLI can audit existing stylesheets for semantic-token name collisions with incompatible
  complete CSS color values before migration.
  Astro also warns about unsupported named Lucide icons during development and documents the custom
  SVG slot for brand marks.
  Framework packages also expose a Tailwind layer-order prelude so utilities reliably override Lumen
  component display, spacing, radius, width, and responsive visibility defaults.

- [`485ef4b`](https://github.com/santi020k/lumen/commit/485ef4bc2d56969ba7292ff009c31877cbc3c627) Thanks [@santi020k](https://github.com/santi020k)! - Add a flush Accordion variant for compact FAQ and content-led disclosure lists.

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
- Updated dependencies [[`e6c1737`](https://github.com/santi020k/lumen/commit/e6c17377f79fc2dc27b88166531175917184fd3b), [`d7a8a84`](https://github.com/santi020k/lumen/commit/d7a8a8408c03c0c3005e7f0f515e815b59c51c17)]:
  - @santi020k/lumen-core@0.2.0

## 0.1.0

### Minor Changes

- [`b30a72a`](https://github.com/santi020k/lumen/commit/b30a72aec1742b0ce39214fbf299099011d1a510) - Add `AnimatedNumber` and `RevealGroup`, and extend `ScrollReveal` with shared duration, delay,
  threshold, and repeat controls across Astro, React, Elements, metadata, runtime behavior, and
  standalone styles. Overlay entrances now use the canonical Lumen motion tokens.
  Astro `ButtonLink` controls now share the same subtle CSS hover lift as `Button`, while directional
  arrow motion remains as a navigation cue.

- [`aed151a`](https://github.com/santi020k/lumen/commit/aed151a6ef9f2bf9558dadac328f8f439e73b8c3) - Generalize AnimatedLogo into an accessible wrapper for arbitrary inline SVG logos, with shared reveal and opt-in sequenced animation styles plus reduced-motion support.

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

- [`64b69c1`](https://github.com/santi020k/lumen/commit/64b69c1ffee89fa43bee7b446ba045a0ffd5f01e) Thanks [@santi020k](https://github.com/santi020k)! - Add framework targets to `lumen add` so component wrappers and bundled recipe starters can be generated for Astro, React, and custom elements.

- [`b6f7d70`](https://github.com/santi020k/lumen/commit/b6f7d7091f099e964371fd75844eb645e858e866) Thanks [@santi020k](https://github.com/santi020k)! - Add a Lucide-backed Icon primitive with shared full-catalog icon names across Astro, React, and Web Components. Credit the upstream Lucide and Feather creators and ship their license notices with the core package.

- [`4760e13`](https://github.com/santi020k/lumen/commit/4760e13631d7c5f84540eaf5013c22325481a2b7) - Preserve framework-native image optimization, lazy-load native images by default, and add opt-in
  dark-theme inversion for monochrome artwork.

- [`0b0c038`](https://github.com/santi020k/lumen/commit/0b0c03827675cbe9763a15e1e885a4648ea273e8) - Improve SpeedDial with rendered action icons, polished directional motion, an initial-open option,
  and complete click, dismissal, and keyboard menu behavior.

- [`971c892`](https://github.com/santi020k/lumen/commit/971c8927b143e84241a83c5e9068314b01a88fde) - Expose the shared stylesheet through every framework package so consumers only install and import
  from their selected adapter. Keep `@santi020k/lumen/styles.css` available for umbrella-package
  consumers.

- [`5aab08e`](https://github.com/santi020k/lumen/commit/5aab08e1e765444d16f5e41956dca486128e812f) Thanks [@santi020k](https://github.com/santi020k)! - Add shared ThemeBuilder controller helpers, React `useThemeBuilder`, and Web Components ThemeBuilder behavior for token previews and exports.

### Patch Changes

- [`a32b14d`](https://github.com/santi020k/lumen/commit/a32b14ddaac5cd8fcc939ae26008c84479e1ad0f) - Align image and fallback avatars consistently when they appear together in an inline group.

- [`0b0c038`](https://github.com/santi020k/lumen/commit/0b0c03827675cbe9763a15e1e885a4648ea273e8) - Complete glass surface support for DatePicker and Select across framework adapters, intensity
  variants, fallback styles, documentation, and examples.

- [`a32b14d`](https://github.com/santi020k/lumen/commit/a32b14ddaac5cd8fcc939ae26008c84479e1ad0f) - Restore the AnimatedPortrait badge surfaces and replace square border-image artifacts with responsive elliptical portrait orbits.

- [`0fd7938`](https://github.com/santi020k/lumen/commit/0fd793833f470373da6e74a5cd22496953ebe402) - Use a mode-aware foreground for destructive buttons and floating badges so solid danger surfaces
  retain accessible text and icon contrast in light and dark themes.

- [`7c6ad35`](https://github.com/santi020k/lumen/commit/7c6ad35e4d55c8a080bee93e58e5260a4258653a) - Restore visible native Meter tracks and values across browser engines by using the shared color tokens.

- [`0fd7938`](https://github.com/santi020k/lumen/commit/0fd793833f470373da6e74a5cd22496953ebe402) - Repeat Watermark labels across protected content at the configured gap and rotation instead of rendering a single centered label.

- [`0b6f99e`](https://github.com/santi020k/lumen/commit/0b6f99edf2c3858683ac2370eead964cc618a965) - Restore the full-size Agenda, Schedule, and RichTextEditor layouts after their roots accidentally inherited ThemeToggle button dimensions.

- [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654) - Replace the FileUpload placeholder with a clear upload icon and improve its focus, drag, disabled,
  selected-file, and responsive visual states.

- [`1df25dc`](https://github.com/santi020k/lumen/commit/1df25dce01ef07b91a0e54c76abead493e7a5570) Thanks [@santi020k](https://github.com/santi020k)! - Add glass surface tokens, boolean glass props and attributes, and documentation for supported glass surfaces. Expand glass support across layout, data display, feedback, navigation, and editor-style container primitives with matching Astro, React, and Elements examples.

- [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654) - Replace the browser-native DatePicker surface with Lumen's accessible Calendar popover, including localized display values, keyboard navigation, form-backed values, and matching Astro, React, and Elements behavior.

- [`a32b14d`](https://github.com/santi020k/lumen/commit/a32b14ddaac5cd8fcc939ae26008c84479e1ad0f) - Keep icon adornments at their intended size inside input groups.

- [`5ae75c5`](https://github.com/santi020k/lumen/commit/5ae75c5f60b4fb4382bba9c0634bef8c0721fa96) Thanks [@santi020k](https://github.com/santi020k)! - Polish Code block layout so headers avoid control overlap, inline code uses the component palette, framed examples preserve multiline formatting without inheriting global pre borders, and the Astro/React Code components can render a normalized `code` string with lightweight theme-aware token colors.

- [`ae13d36`](https://github.com/santi020k/lumen/commit/ae13d363b21dc677dc9a8c16120ae7a07f269390) - Improve dark-theme segmented-control contrast and make radio-group arrow navigation update the selected value while emitting native input and change events.

- [`ffe0107`](https://github.com/santi020k/lumen/commit/ffe0107d26ae36c4e5434f538fdc056e467f2eb9) - Present DateRangePicker as a cohesive responsive pair of custom Calendar-backed fields, expose range state for styling, and synchronize composed React DatePicker children automatically.

- [`bf6ea87`](https://github.com/santi020k/lumen/commit/bf6ea8786fdb307bf7b3fc2313e5a2850bfdf579) Thanks [@santi020k](https://github.com/santi020k)! - Add per-component registry entries and support installing local Astro wrappers with `lumen add <component>`.

- [`0fd7938`](https://github.com/santi020k/lumen/commit/0fd793833f470373da6e74a5cd22496953ebe402) - Improve breadcrumb hierarchy with automatic chevron separators and distinct link, focus, hover, and current-page states.

- [`160fd16`](https://github.com/santi020k/lumen/commit/160fd16ca51104c3d2b217f333b548f6dbc5f37c) - Improve Stepper hierarchy, completed progress, and responsive layout.

- [`ffe0107`](https://github.com/santi020k/lumen/commit/ffe0107d26ae36c4e5434f538fdc056e467f2eb9) - Refine Transfer with a balanced compact layout, clearer selection and focus states, a centered empty state, and responsive stacked controls.

- [`4760e13`](https://github.com/santi020k/lumen/commit/4760e13631d7c5f84540eaf5013c22325481a2b7) - Refine Tree presentation with compact navigator rows, visible nesting guides, aligned hierarchy, and clearer hover, focus, and selection states.

- [`e5dcf54`](https://github.com/santi020k/lumen/commit/e5dcf54cb2635406a66ca65cfa53d99423d6235a) - Restore the cyan and teal Lumen Light palette across standalone CSS, exported core tokens, and the
  Figma theme contract.

- [`4760e13`](https://github.com/santi020k/lumen/commit/4760e13631d7c5f84540eaf5013c22325481a2b7) - Restore the Pill shell and count affix styling in the shared standalone stylesheet.

- [`24990c5`](https://github.com/santi020k/lumen/commit/24990c52f458b4a157d22e197e520fc6eec72ce8) Thanks [@santi020k](https://github.com/santi020k)! - Include glass surface variables in generated ThemeBuilder tokens, CSS exports, scoped previews, Figma color variables, and design-token JSON.

- Updated dependencies [[`b30a72a`](https://github.com/santi020k/lumen/commit/b30a72aec1742b0ce39214fbf299099011d1a510), [`26053f4`](https://github.com/santi020k/lumen/commit/26053f437784f4f771a7af8ddee8426c5bfc8cc5), [`bf6ea87`](https://github.com/santi020k/lumen/commit/bf6ea8786fdb307bf7b3fc2313e5a2850bfdf579), [`f5c36ab`](https://github.com/santi020k/lumen/commit/f5c36ab1b22daf6f532869c576be97fa22474a43), [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654), [`d802296`](https://github.com/santi020k/lumen/commit/d80229694b15c0c23e8846ed68780fce5222f2dd), [`1df25dc`](https://github.com/santi020k/lumen/commit/1df25dce01ef07b91a0e54c76abead493e7a5570), [`b6f7d70`](https://github.com/santi020k/lumen/commit/b6f7d7091f099e964371fd75844eb645e858e866), [`255e9fd`](https://github.com/santi020k/lumen/commit/255e9fd43b1d367418d3b3112bc973f510143356), [`5ae75c5`](https://github.com/santi020k/lumen/commit/5ae75c5f60b4fb4382bba9c0634bef8c0721fa96), [`e5dcf54`](https://github.com/santi020k/lumen/commit/e5dcf54cb2635406a66ca65cfa53d99423d6235a), [`5aab08e`](https://github.com/santi020k/lumen/commit/5aab08e1e765444d16f5e41956dca486128e812f), [`24990c5`](https://github.com/santi020k/lumen/commit/24990c52f458b4a157d22e197e520fc6eec72ce8)]:
  - @santi020k/lumen-core@0.1.0
