# @santi020k/lumen-react-native

## 7.2.0

### Minor Changes

- Add rounded, circular, card and descriptive checkboxes, tile, icon and horizontal radio options, and icon, badge and full-width tabs with soft selected pills.

- Add checkbox, radio, tab, segmented control, switch, toggle group, slider, rating and text field appearances with stronger outlines for unselected controls.

- Add WaffleChart, SlopeChart, DataLegend, RadarChart, Treemap, ColorScale, GaugeChart, ProgressRing and MetricComparisonCard with shared summary chart models.

- Adapt native banners and statistics to larger text, handle pasted international phone numbers and share Spanish phone labels. Improve wearable progress and status readability.

- Add optional spring feedback to buttons and icon buttons and a starting scale for entrances. Both effects respect reduced motion.

- Add segmented progress and rounded avatars across native and web components, animate native step changes with reduced motion support, and add a status dot to GPUI CE badges.

- Add swipeable card stacks, selection feedback on tiles, controlled reward reveals and animated leaderboard rankings.

- Animate expanding panels, interrupted list moves and control feedback across adapters. Web disclosures now resize by default in supporting browsers. Motion preferences apply during active transitions.

- Show signed changes on animated numbers, reveal awards with a pop entrance and add decorative confetti with reduced motion support.

### Patch Changes

- Restore focus to the sheet trigger after the closing animation on React Native Web.

- Improve step marker contrast and motion, mirror navigation and counts in right-to-left layouts, and respect menu density in Cascader, Mentions and TreeSelect. GPUI trees now mirror keyboard navigation. ArkUI steps wrap long labels.

- Deliver a committed swipe once when a refresh replaces the top card during its exit.

- Keep date labels aligned with the Gregorian grid when the locale uses another calendar. Show feedback only for the latest copy request.

- Stop an active swipe card exit or return when Reduce Motion turns on. Dismissed cards stay hidden.

- Updated dependency: @santi020k/lumen-core@7.2.0

## 7.1.0

### Minor Changes

- Add an optional dotted fill to Skeleton. Use `pattern="dots"` in Astro, React, Elements and React Native, `SkeletonPattern::Dots` in Dioxus, `.dots` in SwiftUI or `LumenSkeletonPattern.Dots` in Compose and ArkUI. The default stays solid. Both fills share the same sizing, motion and accessibility behavior.

- Add DotVeil, adaptive navigation and styled QR codes to React Native. Keep sheet drafts during resizing, virtualize search results and keep highlighted commands visible. Share QR drawing data and veil geometry through Lumen Core.

- Add the Dots theme in light and dark. Import `styles/themes/dots.css` and set `data-lumen-preset="dots"` for orange actions, pill controls, halftone cards and dotted progress. Native adapters share the colors and Geist typography. Pair the theme with DotStatus and DotProgress for live feedback.

- Bring the form looks to SwiftUI, Compose, React Native and HarmonyOS. Fields take the `outline`, `filled`, `underline` and `quiet` looks with the label on top, inside or at the start. `LumenFieldSet`, `LumenFormSection`, `LumenFormActions` and `LumenChoiceList` lay out longer forms, and selection cards gain the `tile` and `chip` variants. Exhaustive switches over `LumenSelectionCardVariant` in Swift and Kotlin need the two new cases.

- Add `LumenDotField`, `LumenDotSurface`, `LumenDotStatus` and `LumenDotShape` for React Native, SwiftUI, Compose and the ArkUI pilot, with the same lattice, timing and colors as the web components. They stop off screen and, except on ArkUI, follow the system's reduced-motion setting; ArkUI holds still unless you pass `reducedMotion: false`. The shared math is exported from `@santi020k/lumen-core/dot-model`.

- Give forms two more field styles. Choose `soft` for a rounded tint or `inset` for an inner shadow. Web fields now follow the theme preset by default. Set `fieldVariant="outline"` or `data-ui-field-variant="outline"` to keep boxed fields. Search, select, date and password fields have clearer visual cues. Astro and Elements now offer the same optional number step buttons as React.

- Use dotted loading placeholders by default in the Dots theme and add fading dot edges to standard native cards. Set the Skeleton pattern to solid to keep a continuous fill.

- Validate and submit a React Native form with `useLumenForm`. Connect returned errors to labelled fields and the summary, prevent duplicate saves and discard stale responses when the draft changes.

### Patch Changes

- Animate React Native disclosure and accordion panels as they open and close, including nested panels. Interactive cards now compress gently on press. Both effects respect reduced motion.

- Draw the thumb and edge of an off `LumenToggle` in `ink-muted` on SwiftUI, Compose and React Native. Both now keep at least 3:1 contrast in every packaged theme, in light and dark; the thumb was below 1.6:1 before.

- Read the default labels of the Compose navigation bars, AI components and `LumenTour` from the shared strings, so TalkBack announces them in Spanish on Spanish devices. English text and labels you pass yourself stay the same. The shared string catalog gains 22 labels.

- Show and hide `LumenCollapsibleNavigationBar`, and scroll `LumenTabs` to the selected tab, without animation when the system asks for reduced motion.

- Resume dot animations from their paused position and run the reasoning shimmer on the native animation driver.

- Localize carousel controls, slide positions and disclosure states in Spanish, and restore the selected carousel slide after loading.

- Updated dependency: @santi020k/lumen-core@7.1.0

## 7.0.0

### Major Changes

- Move the React Native icon catalog and phone field out of the root entry, which Metro bundles whole. `lumenIcons`, `lumenIconNames`, `getLumenIconGraphic`, `LumenIconName`, and `LumenIcon` and `LumenIconButton` that draw by name move to `@santi020k/lumen-react-native/icons`. The root `LumenIcon` and `LumenIconButton` take `icon` only, and every root component icon prop takes a graphic: `LumenStatusBar` takes `icon` instead of `iconName`, and `LumenNavigationBar` items drop `iconName` and `selectedIconName`. The phone field, flags and country helpers move to `@santi020k/lumen-react-native/phone`, which loads each flag and the phone engine on demand; until the engine loads, `LumenPhoneInput` keeps the number as typed and shows no validation error. Native code imports `resolveLumenPhoneNumber` from `@santi020k/lumen-core/phone`. `lumen doctor` reports moved imports as `moved-react-native-export`.

- Render the system font in React Native themes unless the app opts in to bundled fonts. `createLumenTheme` takes `fonts: 'system' | 'bundled'` and `LumenProvider` a `fonts` prop, both defaulting to `system`; `LumenThemeScope` follows its provider. With `system`, typography that names a bundled font is ignored with its heading weight and tracking, and typography with the app's own family still applies. Apps that register fonts with `lumenThemeFontSources` pass `fonts="bundled"` to keep them.

- Report the core Kanban move detail from React Native `LumenKanbanBoard` and `LumenKanbanColumn`. `onMove` receives `{ itemId, fromColumn, toColumn, beforeId?, input }`, the shape web Kanban reports, instead of `{ card, fromColumnId, toColumnId, fromIndex, toIndex }`. `input` is `pointer` for a drag and `keyboard` for the move buttons. `LumenKanbanModel.movingWithDetail` takes the input as a fourth argument, and the root entry exports `LumenKanbanMoveInput`.

### Minor Changes

- Add provider-backed search, pending dialog forms and inline editing. Keep statically rendered entrances visible through web hydration.

- Add the Mono preset with JetBrains Mono, square corners, flat cards and compact controls.

- Add responsive workspace panels, navigation rails, contextual section help and an optional heading font family.

- Add sticky announcement banners, Markdown rendering for Astro, native form integration for React Combobox, typed date and amount controls, row actions, sign-in recipe hooks, shadcn color aliases and React Native layout primitives.

- Update Lucide from 1.84 to 1.94. It adds 50 icons, such as `duck`, `volcano` and `person-walking`,
  and redraws others, such as `mountain`, `mountain-snow`, `send`, `navigation`, `mouse-pointer` and
  `star`. Lucide renamed 11 icons. Their former names keep working everywhere Lumen takes an icon name
  or exports an icon, and draw the icon under its new name: `getLumenIcon`, `loadLumenIcon`, `Icon`,
  `lumen-icon`, the `@santi020k/lumen-core/icon-data` and `@santi020k/lumen-react/icons` exports (such
  as `Unlink`, now `LinkBroken`), the React Native `@santi020k/lumen-react-native/icons` catalog
  (`LumenIcon` names, `lumenIcons` and `getLumenIconGraphic`) and its `/icons/*` graphics, and the
  SwiftUI, Compose, ArkUI, Dioxus and GPUI catalogs. The MCP icon snapshot lists the new icons and
  resolves the former names.

  | Former name               | Draws                        |
  | ------------------------- | ---------------------------- |
  | `accessibility`           | `person-wheelchair-mobility` |
  | `bike`                    | `person-cycling`             |
  | `link-2`                  | `link-horizontal`            |
  | `link-2-off`              | `link-horizontal-off`        |
  | `navigation-2`            | `navigation-vertical`        |
  | `navigation-2-off`        | `navigation-vertical-off`    |
  | `person-standing`         | `person-arms-spread`         |
  | `square-split-horizontal` | `square-axis-vertical`       |
  | `square-split-vertical`   | `square-axis-horizontal`     |
  | `unlink`                  | `link-broken`                |
  | `unlink-2`                | `link-horizontal-broken`     |

- More motion, still off under reduced motion:

  - `data-ui-motion="calm|standard|expressive"` sets how much components move. It retunes durations,
    the move and press springs, the press scale and the card hover lift together. Aura and Signal
    default to expressive and Studio to calm. Core exports `lumenMotionIntensityModels`,
    `readLumenMotionIntensity` and `resolveLumenMotionDuration` from `/motion-intensity`. In React
    Native, `createLumenTheme({ motionIntensity })` and `LumenProvider`'s `motionIntensity` prop scale
    the theme durations and pick the toast spring.
  - Toggles, toggle groups, segmented controls, selection cards and tab triggers press in. Dialogs,
    alert dialogs and toasts move on the move spring.
  - `transitionName` on Astro and React `Card`, `CardTitle`, `Image`, `MediaThumbnail` and `Avatar`
    makes them shared elements in view transitions. The opt-in
    `@santi020k/lumen/styles/page-transitions.css` turns on cross-document transitions. Core exports
    `normalizeLumenTransitionName` and `mergeLumenTransitionStyle` from `/shared-transition`.
  - The toast stack in all three web adapters, Astro `TagGroup` removal and Astro and Elements
    `DataTable` sorting glide into place with the `MotionGroup` controller.
  - `hideOnScroll` on a sticky `SiteHeader` (`hide-on-scroll` in Elements) slides it away while the
    page scrolls down. Core exports `resolveLumenSiteHeaderScrollHide`.
  - The copy check in `Code`, `SecretValue`, `MessageActions` and `ShareLinks`, the `PasswordField`
    eye and the `SiteHeader` menu toggle settle in instead of swapping.
  - `Skeleton` takes `loaded` (an attribute in Elements) to wrap the real content and crossfade to it.
    Core exports `resolveLumenSkeletonState` and `resolveLumenSkeletonSemantics`.
  - `TextRoll` rolls its children or default slot as one line when `text` is unset.

- Share named motion defaults across platforms. Aura and Signal start expressive, Studio starts calm, and explicit motion choices take priority.

- Follow the softer santi020k 5 palette. The `santi020k-light` and `santi020k-dark` themes, and the
  santi020k named themes for React Native, SwiftUI and Compose, take their colors from
  `@santi020k/theme` 5.0.1: charcoal and soft-white backgrounds, lighter ink and muted violet. Light
  backgrounds move from `#FFFFFF` to `#FAFAFA` and dark ones from `#0A0A0A` to `#141414`. The site
  green and amber are darker in light mode, so light success and warning text now meets 4.5:1 on
  the canvas and surfaces. Filled success buttons in light mode now use
  a white label, at 6.5:1, instead of black, which falls to 3.2:1 on the new green. Dark mode keeps
  the canvas label. `santi020k-mono-light` and `santi020k-mono-dark` keep their ink actions and take
  the new violet for `--ui-website-brand` and their sequential chart colors.

- Add type roles and page rhythm. The canonical tokens gain eleven roles under
  `typography.text-style`, from `display` to `micro`, exposed on the web as `--ui-text-<role>` and
  `--ui-text-<role>-leading`. Components share these roles, including headings that previously used
  local sizes. `Typography` takes a `variant` to apply one role. Heading slots read `--ui-font-heading`,
  falling back to the face they inherit, and Paper sets its serif through it, so WorkspacePanel,
  ErrorState and Empty titles now share Paper's serif. Spacing gains `4xl`, `5xl` and a fluid `page`
  role: Stack and Grid accept them as `gap`, and Hero's block padding uses `page`, which grows from
  48px on phones to 96px. Theme presets, theme packs and the theme builder carry `ui-space-4xl` and
  `ui-space-5xl` and scale them with density; packs without them still import. Core exports
  `lumenTextRoles`, `lumenTextStyles` and `normalizeLumenTextRole`, and React Native gains the text
  size, line height and spacing constants.

### Patch Changes

- Stop publishing declaration maps. Every `.d.ts.map` pointed at a `src` folder that no package
  publishes, so editors could not follow them. The packages drop 3,529 files and about 1.85 MB, 2,887
  files and 1.3 MB of them from `@santi020k/lumen-react-native`, which also stops shipping
  `dist/static-icon-exports.generated.*`, about 485 KB that its `exports` map never exposed. Inside
  the repository the maps still link workspace packages to their sources.

- Validate copied phone edits when the engine loads in React and React Native, including React Native fields with an empty country list. Honor explicit Elements phone errors while validation is unavailable.

- Updated dependency: @santi020k/lumen-core@7.0.0

## 6.0.0

### Major Changes

- Share the Lumen major version. This package moves from 4.x to 6.0.0 with the rest of Lumen 6, and every published Lumen package now keeps the `@santi020k/lumen` major version.

- Replace the default Lumen visual foundation with cool neutral surfaces, graphite primary actions,
  violet selection accents and bundled Inter typography; the 6/10/12px corner scale is unchanged.
  Theme exports and native foundations share the new defaults; existing named themes retain their own palettes.
  Applications using default tokens adopt this appearance automatically on upgrading to v6. Existing
  custom theme overrides remain authoritative. React Native custom fonts still require host font
  registration; Android keeps its system fallback unless static font weights are registered.

- Remove legacy icon name aliases. The native icon catalog drops its 48 legacy interface names and
  `brand:x`, so React Native no longer exports their `Lumen*IconGraphic` components (for example
  `LumenArchiveRestoreIconGraphic` and `LumenTrash2IconGraphic`) and `lumenIconNames` lists only
  canonical names. `@santi020k/lumen-icons-brand` no longer registers `brand:x`; use `brand:x-twitter`.
  See `docs/migrating-v5-to-v6.md` for the full rename table.

- Complete the prepared Lumen 6 breaking migration from the Field, Clay and KinJar themes and the Lumen 5 Studio preset to generated palettes. Lumen retains Santi020k Mono and the style presets that change
  typography, shape, elevation or density (Paper, Luminous, Voltage, Signal, Classic, santi020k, Default and
  Glass) and generates colors for everything else.

  **Added.** `createLumenPalette(seeds)` in `@santi020k/lumen-core` builds light and dark semantic colors
  from a brand color. You can also pass an accent, a neutral hue and tint, monochrome ink actions, and an
  AA or AAA contrast target. Every text and action pair meets that target in both schemes.
  - `exportLumenPaletteCss(name, palette)` emits CSS that applies with `data-lumen-palette="<name>"`, on its
    own or with any `data-lumen-preset` style.
  - `lumenPaletteToThemePack(name, palette)` feeds the Figma and native theme-pack exporters.
  - `parseLumenPaletteSeeds`, `parseLumenPalette` and `auditLumenPalette` validate and check stored input.
  - `lumenPaletteStarters` offers Field, Clay, KinJar and Studio starting points based on the retired themes.
  - The docs add an interactive palette generator at `/docs/palettes`.

  **Removed (breaking).**
  - The Field, Clay and KinJar reading themes are gone everywhere:
    - their stylesheets and `data-lumen-preset` values;
    - React Native `fieldTheme`, `clayTheme` and `kinjarTheme` and their `./themes/*` subpaths;
    - `LumenNamedTheme.field`, `.clay` and `.kinjar` on SwiftUI;
    - `LumenNamedThemes.Field`, `.Clay` and `.Kinjar` on Compose;
    - the Dioxus `LumenPreset` variants.
  - The Studio appearance preset is gone: `createThemePreset('studio')` and the ThemeBuilder option, plus
    `LumenThemePreset.studio` and `LumenThemePreset.Studio` on native. `data-lumen-preset="studio"` now selects
    the new Studio product theme, which has its own changeset.

  **Migration.**
  - Field or Clay: keep the default style and apply a palette generated from the matching starter.
  - KinJar: switch to `data-lumen-preset="luminous"` (or the Luminous named theme on native) and apply the
    KinJar starter palette.
  - Studio: switch to the Studio product theme (`LumenNamedTheme.studio` on SwiftUI, `LumenNamedThemes.Studio` on
    Compose, `studioTheme` on React Native). For a look closer to Lumen 5, apply the Studio starter palette with
    flat elevation and a 0.6 radius scale from the theme builder instead.
  - On native, export the palette with `lumenPaletteToThemePack` and `exportLumenThemePackNative`.

  Starters keep the retired brand and accent colors but use the generator's neutral scale, so surfaces can
  shift slightly. Copy the old values into your own CSS or theme pack if you need an exact match.

### Minor Changes

- Add three optional product themes with bundled open-licensed fonts. Luminous pairs cool neutrals and cyan-teal actions with Manrope, pill buttons and soft brand-tinted shadows. Luminous remains an optional product theme. Voltage is a dense product theme with graphite neutrals, indigo actions, Inter, tabular numbers, ring outlines and compact controls on fine pointers. Signal is a graphic theme with vermilion actions, Bricolage Grotesque display headings, 1.5px ink borders and solid offset shadows. Import `styles/themes/<name>.css` and set `data-lumen-preset="luminous|voltage|signal"` on the web; each stylesheet self-hosts its OFL font from `fonts/` and loads it only when themed text renders. React Native, SwiftUI and Compose expose the same themes with bundled variable fonts. Font licenses ship in `FONT_NOTICES.md`.

- Adopt Theme 4 neutral surfaces with violet accents for the santi020k themes and refresh
  compatible runtime dependencies. Preserve accessible muted text contrast across web and
  native adapters. The documentation shell now uses self-hosted Inter typography.

  Consumers using the santi020k themes should review their visual baselines and custom color
  overrides. Other Lumen theme typography remains unchanged.

- Add `LumenScreen`, `LumenAdaptiveModal`, and `LumenEntrance` to React Native for the screen structure
  you used to rebuild in each app. `LumenScreen` paints the theme canvas, applies the safe-area insets
  you pass in, avoids the keyboard, centers content at a readable 720-point width on tablets, pins an
  optional header and footer above the home indicator, and adds pull-to-refresh when you pass
  `onRefresh`; set `scroll={false}` for a static body. `LumenAdaptiveModal` shows a bottom sheet on
  compact windows and a centered dialog from 768 points, focuses its title when it opens, and uses the
  alert dialog's cancel, confirm, loading, and destructive props; it ignores dismissal while the
  confirm action is loading. `LumenEntrance` fades and rises content once with React Native
  `Animated`, staggers list items through `index`, and shows the final state at once when reduce
  motion is on. None of them adds a dependency. The `lumen` CLI native registry lists all three.

- Add optional danger and success button tone independently of primary, secondary, and quiet action
  hierarchy. Preserve existing intent defaults and accessible loading/disabled behavior. Matching
  SwiftUI and Compose adapters support the same contract. Compose adds an optional `tone` parameter
  that defaults to `null`.

  Correct solid success foreground fallback in React Native, SwiftUI, and Compose so default dark
  success fills use readable ink while explicit theme on-success overrides remain authoritative.

- Add `SwipeCard`, a card people swipe toward the start or end to choose one of two actions, such as
  skip or save. A cue fades in while dragging; the card commits past 35% of its width or on a quick
  flick and springs back otherwise. Every action is also a visible button below the card, and the
  focused card accepts ArrowLeft and ArrowRight, following the writing direction in RTL. Each commit
  fires `ui:swipe` (Astro and Elements) or `onSwipe` (React) once and is announced politely. Vertical
  drags keep scrolling the page, and reduced motion commits without the fly-out. React Native adds
  `LumenSwipeCard`, built on `PanResponder` and `Animated` with accessibility actions and the same
  visible buttons; on react-native-web it announces commits through a live region. The pure decision
  helpers are exported from `@santi020k/lumen-core/swipe-card`.

  After a commit the card stays dismissed: it becomes `inert`, so it leaves the tab order and the
  accessibility tree, and the action buttons get `aria-disabled="true"` while staying focusable.
  `reset()` restores both. Move focus to the next card from the `ui:swipe` or `onSwipe` handler; in
  React, render the next item with a new `key` and focus its card from an effect.

- Add vertical React Native dividers while retaining the horizontal default. Align Elements
  TreeSelect selection guards and Tour keyboard, focus, and selector handling with Astro.

- Add Lumen Classic, an opt-in theme that keeps the Lumen 5 default look on top of the v6 foundation:
  warm paper neutrals, a deep teal brand, bundled Montserrat typography, 6/10/12px radii, the Lumen 5
  shadows and teal chart emphasis, with the v6 accessible status colors. The redesigned v6 default is
  unchanged. Import `styles/themes/classic.css` and set `data-lumen-preset="classic"` on the web, or use
  `classicTheme` from `@santi020k/lumen-react-native/themes/classic`, `LumenNamedTheme.classic` and
  `LumenNamedThemes.Classic` on React Native, SwiftUI and Compose. Full CSS includes Classic.
  Montserrat joins the self-hosted OFL theme fonts in the web, React Native, SwiftUI and Compose packages.

  The docs and template toolbars now offer a searchable gallery of all fourteen web theme families,
  with light/dark palette swatches, descriptions, persistent selection, and keyboard focus return.

- Add an editorial motion layer shaped by santi020k.com's entrances.

  - Motion tokens gain `entrance` (700ms) and `scene` (1000ms) durations and `in-out` and
    `accelerate` easings across CSS (`--ui-duration-entrance`, `--ui-duration-scene`,
    `--ui-ease-in-out`, `--ui-ease-accelerate`), theme tokens, Core `lumenMotion`, and the
    Swift, Compose, React Native, and ArkUI token adapters.
  - `ScrollReveal` and `RevealGroup` accept `animation="curtain"`, which uncovers content from
    its bottom edge while direct media settles from a slight zoom, and `animation="rule"`, which
    draws a divider from the start edge. Both clip only while they animate and honor reduced
    motion. A new `distance` prop (`sm`, `md`, `lg`) sets slide-up travel; `md` keeps the
    previous 1.5rem.
  - `ScrollReveal`, `RevealGroup`, `SplitText`, and `AnimatedNumber` accept the `entrance` and
    `scene` durations. `animateLumenPresence` accepts them too. `MotionGroup` and `ChartMotion`
    keep the `fast`, `standard`, and `slow` interaction durations.
  - The optional Tailwind bridge adds `ease-ui`, `ease-ui-emphasized`, `ease-ui-in-out`, and
    `ease-ui-accelerate` utilities.

  Fixes:

  - Per-component CSS (`styles/components/scroll-reveal.css`, `reveal-group.css`,
    `split-text.css`, and `animated-number.css`) now includes the reveal variants and motion
    durations. Before, selective imports, the Astro default, dropped `slide-up` and `scale`
    and fell back to the slow duration for every `duration` value.
  - `lumen-reveal-group` honors `stagger="0"` instead of falling back to 80ms.
  - `lumen-scroll-reveal` and `lumen-reveal-group` observe `distance` changes after connection.

- Align React Native control accessibility and loading parity:

  - `LumenSpinner` adds `decorative`, defaults to `"Loading"`, and inherits `LumenControlContentContext`; `LumenButton` renders its loading spinner with `decorative`.
  - `LumenIconButton` (and `LumenStaticIconButton`) adds `loading` (`busy: true`, `disabled: true`, decorative `LumenSpinner`) and applies `signalTheme` offset borders and shadows.
  - `LumenRadioGroup` and `LumenSegmentedControl` wire `useLumenRadioKeyboard` arrow/Home/End/Space navigation, use one web tab stop per group, preserve modified keys, guard disabled presses, and expose per-option labels and hints on `LumenRadioGroup`.
  - `LumenTextarea` inherits `LumenFieldGroup` validation, description, `aria-describedby`, and `aria-required` context without duplicating inline error messages.

- Bring React Native surfaces, actions and fields to the v6 web look.

  - Themes without a named depth treatment now use the token shadow scale for their scheme: cards,
    neutral alerts, primary buttons and resting fields rest on the small shadow, toasts on the large
    one, and menus, alert dialogs and sheets layer both. Muted cards, tone alerts and zero-elevation
    presets stay flat. Dark soft themes no longer cast a near-white brand glow.
  - Default cards draw a border mixed from the line toward the surface; named depth themes keep the
    full line.
  - Tone alerts, toasts, banners, badges and stats use opaque tone surfaces mixed into the surface and
    line instead of translucent washes, with ink copy. Banners drop the left stripe for an even
    hairline and a leading tone icon. Toast and banner dismissal is an `x` icon button, and chip
    removal draws an `x` icon.
  - Fields render 16pt text and gain focus, invalid, read-only and disabled states: a brand edge and
    halo on focus, a danger-mixed edge when invalid, and muted fills at full opacity for read-only and
    disabled fields. `LumenTextField` treats `readOnly` as read-only rather than disabled. The password
    field toggles visibility with an eye icon button inside the field.
  - Secondary buttons drop their line border; tonal secondary and quiet buttons follow the web tone
    mix. Disabled buttons use a flat neutral palette at full opacity; loading buttons keep their
    colors and dim. Large buttons and icon buttons are 48pt tall.
  - Components render their text in the theme font.
  - New exports: `mixLumenColors`, `lumenShadows`, `lumenControlHeights`, `lumenControlMetrics` and
    `lumenColorMix`.

- Reorder the default categorical chart series so neighboring series stay distinct.

  - The series now run indigo, green, gold, teal, rose, purple, orange, slate (previously indigo, green,
    purple, orange, rose, teal, gold, slate). Charts with two to four series no longer put two cool
    violets next to each other, and the first three colors stay apart under common color vision
    deficiencies.
  - Light, dark and santi020k mono themes use the new order. Lumen Classic keeps its Lumen 5 palette.
  - WaterfallChart decreases default to `series-5` (rose) instead of `series-3`, so they keep a warm
    decrease color against green increases. A `tone` set on a step still wins.

  Migration: charts that pin a tone by index, such as `tone="series-3"`, now draw gold instead of
  purple. Use `series-6` to keep purple, `series-7` for orange, `series-4` for teal and `series-3` for gold.

- Bring React Native navigation, selection and data components to the v6 web look.

  - `LumenTabs` sits on a muted, rounded track; the selected tab lifts onto the surface with the small
    shadow instead of a brand underline, and its label no longer turns bold. `LumenSegmentedControl`
    uses the strong track with a lifted selected option and 14pt medium labels.
  - `LumenCheckbox` draws an 18pt box with a check icon instead of a text glyph.
  - `LumenStepper` draws 28pt markers: a line ring for upcoming steps, a soft brand fill with a faint
    ring for the current step and a brand fill with a check for complete steps, joined by connectors
    that turn brand once a step is complete. State words are announced but no longer drawn.
  - `LumenTimeline` uses hollow brand dots on a continuous 2pt rail. `LumenBreadcrumb` separates
    soft-ink links with muted chevrons and shows the current page in semibold ink.
  - `LumenTree` rows are quiet pressable rows with rotating disclosure chevrons, 20pt indentation with
    guide lines and a soft brand selection fill; the level is announced instead of drawn.
    `LumenTreeSelect` uses a field-style trigger and option rows.
  - `LumenCascader` now opens its drill-down panel from a field-style trigger, closed by default, and
    closes it after a leaf selection.
  - `LumenCommand` is one framed panel with quiet result rows and icon buttons for close, previous and
    next. `LumenTransfer`, `LumenCarousel` and `LumenTour` navigate with chevron and close icon buttons.
  - `LumenTable` and `LumenDataTable` render in one framed container with quiet headers, soft row
    dividers and inline sort headers with chevron indicators; selected rows use the soft brand fill.
    Columns accept `align: 'end'` to right-align numbers with tabular digits.
  - `LumenCalendar` sits in a framed surface with ghost chevron navigation, 36pt day cells, a brand dot
    for today and a solid brand selection.

- Give TagGroup tags the control radius and keep the 6/10/12px corner scale under the new foundation.

  - The default radius scale stays 6/10/12px (`--ui-radius-sm`, `--ui-radius`, `--ui-radius-lg`).
    Buttons and fields use 6px, panels such as alerts, menus and accordion items use 10px, and cards
    and dialogs use 12px. The token document, generated SwiftUI, Compose, React Native, ArkUI and core
    values, and the Glass preset that scales from it all follow.
  - TagGroup tags are 6px rounded rectangles instead of full pills, so selectable and removable tags
    share the button corner. Read-only Badge, Pill, switches and segmented controls keep their rounded
    shape, which keeps status labels distinct from actions.
  - Named themes with their own radii (Paper, Luminous, Voltage, Signal, Studio and Classic) are
    unchanged.

- Bring React Native pickers, codes and display states to the v6 web look.

  - `LumenPicker` opens from a field-styled trigger with a chevron into an option list on the surface
    with the card edge, medium radius and shadow. Options are quiet 44pt rows; the selected option
    takes the brand-soft fill, a brand label and a trailing check. Autocomplete results and Mentions
    suggestions use the same list, and disabled options fade with the token disabled opacity.
  - `LumenMultiSelect` opens its sheet from a field-styled trigger that shows the selection count,
    lists selected values as chips with an `x` remove action, and marks every selected option with a
    check instead of a checkbox. The options keep their checkbox semantics.
  - `LumenAutocomplete` and `LumenSearchField` lead with a search icon. `LumenSearchField` clears with
    an `x` icon button instead of a text action; pass `graphic={null}` to drop the icon. Chip remove
    actions reach the 44pt touch target.
  - `LumenInputOTP` draws a cell per digit over its single native code field, split into two groups
    with a dash for six- and eight-digit codes, and outlines the next cell in brand while focused.
    The new optional `lengthLabel(length)` localizes the spoken code length.
  - `LumenRating` draws solid 24pt stars in the warning tone, with the rest of the scale in the line
    color and no gap between the 44pt targets.
  - `LumenStat` reads label, value and description on a neutral card with the card edge, and tints
    only its value and optional icon tile. Its `tone` now defaults to `neutral`, which keeps the
    value in ink; pass `tone="brand"` for a brand value.
  - `LumenEmptyState` is a centered dashed panel, and `LumenErrorState` a neutral framed panel with
    soft-ink descriptions and a tone-tinted graphic; the page layout stays unframed.
  - `LumenDisclosure` is a framed panel with a 56pt header and a chevron that turns in a neutral
    circle with the standard motion, respecting reduced motion, instead of a plus or minus sign.

- Bring React Native overlays, navigation chrome and scheduling surfaces to the v6 web look.

  - Alert dialogs, sheets, adaptive modals and the tour share one scrim: an ink wash at 48% in light
    schemes and black at 60% in dark ones, replacing the separate 50% and 40% black backdrops.
  - Dialogs and sheets use the surface line, an 18pt semibold title over a 14pt ink-soft description,
    and keep actions 24pt below the content. Docked sheets draw only their top edge. A scrolling sheet
    body shows a hairline under the heading and above the actions only while content runs beneath them.
  - `LumenMenu` uses a 4pt inset, the surface line and 44pt rows; destructive items mix danger into ink
    and disabled items mute. Tooltips are compact inverted bubbles with 12pt medium copy, at most 256pt
    wide, on the medium shadow.
  - The selected `LumenNavigationBar` destination sits on a brand-soft pill with a brand icon and an
    ink label; labels are 12pt medium and the bar's top hairline uses the surface line.
  - `LumenSectionHeader` titles in 18pt bold with a muted count pill and a 14pt description.
    `LumenSettingsRow` uses a 15pt semibold label, a 13pt description and 12pt vertical padding.
  - `LumenSkeleton` pulses between full and 55% opacity over 1.6 seconds and holds still at full
    opacity when reduce motion is on; rectangles use the small radius.
  - `LumenAgenda` and `LumenSchedule` render in a framed surface panel with ghost chevron navigation.
    Agenda rows put a muted tabular time after the title and divide with hairlines. Schedule events
    are brand-soft blocks with a 3pt brand bar and show their time; columns divide with surface-line
    rules and the move controls are arrow icon buttons.
  - `LumenAgenda` and `LumenSchedule` label days with localized dates instead of ISO keys such as
    `2026-12-05`, in headings and accessible event labels. Pass `formatDay={lumenCalendarDayKey}`
    to keep the old strings, and update UI tests that matched them.
  - Kanban columns are muted panels with a count pill, and cards carry quiet icon buttons for dragging
    and moving that keep their localized accessible labels. Add and open actions are quiet buttons.

- Add optional localized Stat trends, sheet and dialog close buttons, framed settings groups,
  schedule current-time markers, Kanban card metadata, and menu separators. Preserve visible
  Kanban move actions and keep Classic cards flat with full-strength borders.

- Align native chart axes and the compact charts with the v6 web design.

  - Value axes use the core nice domain and ticks. Default tick labels group thousands and switch the
    whole axis to compact notation (`15K`, `1.2M`) when labels grow long. A supplied `formatValue`
    still formats every tick, and readable data keeps exact values. Histogram bin labels follow the
    same rule unless `formatBoundary` is supplied.
  - Gridlines are hairlines in the `line` color at the token grid opacity at every tick, and zero
    draws a full-opacity baseline. Combo charts now draw this value axis and their category labels.
  - Bullet, lollipop, dumbbell, and box plots use the core tick engine, targeting five readable ticks
    on automatic domains and placing each label at its value with tabular digits.
  - Box plots round an omitted domain outward; a supplied `domain` stays exact.
    The box is tinted at 25% of the series color, with a 1.5px stroke, radius 3, and a 2px median.
    Whiskers stay inset from the plot edges.
  - Calendar heatmap cells shade from 15% to full first-series color across the value domain. Only
    missing days get a `line` stroke, and the legend shows the ramp as five stepped swatches between
    the low and high values.
  - Funnel rows put the label on the left and the tabular value on the right, with 4px rounded bars
    that cycle through the series palette.
  - Bullet charts use a fully rounded track, neutral bands that step from `surfaceStrong` toward
    `line`, and a 2px ink target marker.

- Add spring motion, OKLCH color values and a layered material treatment.

  - **Springs.** The token document has a `motion.spring` group (`fast`, `standard`, `slow`, `bouncy`). Each spring is a unit-mass `dampingRatio` and `stiffness`.
    - The web gets `--ui-spring-<name>` `linear()` easings plus matching `--ui-spring-<name>-duration` values. Browsers without `linear()` fall back to `--ui-ease-emphasized`.
    - Core and React Native export `lumenSprings`, and `lumenMotion` gains `spring*` strings.
    - SwiftUI adds `LumenSpring` and `LumenMotion.<name>Spring` with an `animation`. Compose adds `LumenSpring.spec()` and `LumenMotion.<Name>Spring`. ArkUI gains the same values.
    - Spatial movement now uses springs: button press, interactive cards, menus, popovers, selects, dialogs, sheets, drawers, toasts and the switch thumb. Color and opacity keep the cubic Bézier easings.
    - Reduced motion still removes the movement.
  - **OKLCH.** The generator now derives OKLCH values from the canonical sRGB colors.
    - Core and React Native export `lumenOklchColorTokens` and `lumenChartOklchColorTokens`.
    - CSS adds `--ui-color-<name>` aliases for every semantic color. They are derived with relative color syntax from the HSL channel tokens, so theme and preset overrides still apply. Browsers without relative color get the sRGB value.
    - The HSL channel tokens (`--brand`, `--surface` and the rest) remain the source of truth.
    - Filled actions retain contrast-fitted palette colors during hover; tactile shadows provide state feedback.
  - **Materials.**
    - The default theme's `--ui-shadow-sm`, `-md` and `-lg` are now layered contact and ambient shadows.
    - In dark mode each shadow adds a 1px inset top highlight in place of a heavier drop shadow.
    - Filled buttons get a 1px tactile edge and an inset pressed state.
    - `lumenShadow` and the default preset follow the new values. Classic, the reading themes, the santi020k themes and generated themes keep their own shadows.

- Draw component chrome with the shared icon catalog on every adapter.

  - Web: Calendar and Cascader chevrons, the DatePicker calendar, the FileUpload upload icon,
    HeadingAnchor copy states, PageNav arrows, WorldMap zoom buttons and ReorderableList controls
    render catalog icons instead of text glyphs or hand-drawn paths, and the React Rating star
    matches Astro. Calendar and Cascader chevrons mirror in right-to-left layouts. The missing-data
    `×` in heatmap legends and the comparison legend arrow are hidden from screen readers.
  - Core adds `createLumenIconElement(document, icon, options)`, which builds a catalog SVG with DOM
    APIs, and exports the `LumenIconSvgOptions` type from the root.
  - React Native: navigation items accept `iconName` and `selectedIconName`. Date and date-range
    triggers show a calendar, the time trigger uses the field look with a clock, number fields step
    with minus and plus icon buttons, the selected media thumbnail shows a check icon, menu triggers
    keep a 44-point target, and decorative icons are hidden from assistive technology on every
    platform. `LumenNavigationItem` is now a type alias rather than an interface.
  - SwiftUI and Compose replace their remaining text glyphs and SF Symbols in shared components with
    catalog icons, align banner and status-bar tone icons across adapters, and add catalog-name
    APIs: SwiftUI `icon:` initializers and `Image(lumenIcon:)`; Compose `lumenIconPainter`,
    `lumenNavigationItem`, `LumenMenuItem.leadingIconName` and a `LumenFloatingActionButton` name
    overload.

- Add Studio, a dense and quiet product theme for pro tools such as editors, consoles and admin
  workspaces. It replaces the color-only Lumen 5 Studio preset with a theme that changes shape, density,
  elevation and type, as well as color:

  - **Color:** pure grays with ink primary actions, one blue for links, selection, focus and the first chart
    series, and a violet accent for the second series.
  - **Shape and elevation:** 4, 6 and 8px radii. Surfaces are flat, with full-strength hairline borders and no
    card shadows. Menus, popovers and dialogs keep a ring and shadow so they stand apart from the page.
  - **Density and type:** 32px controls and 13px control text on fine pointers. Touch screens keep 44px
    targets and 16px field text. Inter is the font, with tabular figures in stats and tables.

  Apply it with `data-lumen-preset="studio"`. Full CSS includes it; selective installs import
  `styles/themes/studio.css` from the umbrella, Core, Astro, React or Elements package. Native apps use
  `LumenNamedTheme.studio` on SwiftUI, `LumenNamedThemes.Studio` on Compose and `studioTheme` from
  `@santi020k/lumen-react-native/themes/studio`.

- Add Aura, a bright product theme with violet-tinted neutrals, Geist type, violet-to-blue gradient
  actions and glow elevation. Import `auraTheme` from `@santi020k/lumen-react-native/themes/aura` and
  register its font with `lumenThemeFontSources(auraTheme)` from `/fonts`, which now bundles Geist under
  the SIL Open Font License.

  - **Brand gradients:** `LumenThemeDefinition` adds an optional `brandGradient` (`LumenThemeBrandGradient`)
    with an `angle` in CSS degrees and `light` and `dark` stops. `createLumenTheme` resolves it for the
    scheme to `appearance.brandGradient` (`LumenBrandGradient`). Primary `LumenButton` and
    `LumenIconButton` actions, the composer's send action, solid neutral badges, `LumenProgress`, selected
    calendar days and the web switch track draw it as a CSS `linear-gradient` background over their solid
    `brandSolid` fill: `experimental_backgroundImage` on React Native 0.86 and 0.87, and `backgroundImage`
    from 0.88 and on the web. The `/foundations` entry stays free of SVG. Set `brandGradient: null` to keep
    solid fills. iOS Increase Contrast, Android High contrast text, and `prefers-contrast: more` or forced
    colors on the web renderer also show the solid fill. Loading actions and unavailable selected calendar
    days keep the gradient under their fades; disabled actions stay solid.
  - **Recoloring:** `createLumenTheme` drops a definition's `brandGradient` when `colors` replaces
    `brandSolid` or `onBrand` with a different value. A gradient passed in `appearance.brandGradient` stays.
  - **Glow elevation:** `LumenThemeElevation` adds `'glow'`, a brand-tinted hairline and bloom. The dark
    scheme adds a faint inner top highlight. Menus, dialogs and sheets use its large level.
  - **Types:** `LumenThemeFontId` adds `'geist'`. The root and `/foundations` entry points export
    `LumenThemeBrandGradient` and `LumenBrandGradient`. A `switch` that covers every `LumenThemeElevation`
    or `LumenThemeFontId` member needs a branch for the new values.

- Bring the AI components to React Native, SwiftUI and Jetpack Compose. Native apps get the same chat
  surfaces as the web catalog, as nine shared native contracts in a new AI category:

  - `LumenMessage` draws an assistant or user message aligned to its sender, with an optional avatar.
  - `LumenStreamMessage` shows an assistant reply with a status dot. It announces the status label
    once per change and never announces streamed text.
  - `LumenPromptComposer` is a controlled multiline prompt with send and stop actions, a length limit,
    and a pending state. Send stays disabled until the trimmed prompt fits the limit.
  - `LumenReasoning` opens while streaming and closes once streaming ends, unless the person toggled it.
  - `LumenMessageActions` groups copy, retry, and a good or bad rating. Pressing the current rating
    clears it. React Native has no built-in clipboard, so its copy action calls `onCopy` and the host
    writes the clipboard (for example with `expo-clipboard`); SwiftUI and Compose write the system
    clipboard from `copyValue`.
  - `LumenPromptSuggestions` offers starter prompts as wrapping pill buttons and reports the chosen
    value.
  - `LumenToolActivity` discloses application-owned tool status and results, collapsed by default.
  - `LumenApprovalCard` collects an approve or reject decision and disables both responses once
    decided. The application still owns authorization and the operation itself.
  - `LumenSourceCitation` is a named source chip that opens only absolute `http` and `https` links and
    renders inert text otherwise.

  Core adds the `@santi020k/lumen-core/ai-surfaces` entry point, so React Native and other non-root
  consumers can import the shared prompt, reasoning, feedback, suggestion and citation rules without
  the root bundle. The native CLI registry and the MCP catalog list the new contracts.

- Add eleven everyday native contracts in React Native, SwiftUI and Compose: accordion, popover,
  toggle button, toggle group, checkbox group, checkbox card, radio card, tag group, descriptions,
  status dot and timer. The native playground catalog and documentation show them alongside the web
  catalog.

  React Native adds controlled and local selection APIs, named accessible controls, disabled choices,
  radio keyboard navigation, host-owned tag removal with focus recovery, and reduced-motion-aware
  status and popover animation. Its anchored popover uses the native `Modal` to keep declaration-site
  React contexts, with native modal interaction and accessibility semantics. Trigger content is
  non-interactive, and `initialFocusRef` can target the first panel control. Compose keeps an empty
  tag group measurable and visibly focused after its final tag is removed, so keyboard users can
  continue to the next control.

  `LumenTimer` shows an absolute countdown or elapsed time with localized clock or unit output. It
  pauses polling in the background, refreshes on return and, when enabled, announces completion or
  each minute politely. A running countdown reports completion once per target; targets that are
  already expired or invalid stay silent. On Android API 23, translated duration units come from the
  `formatUnit` callback; API 24 and later use platform ICU. The new `@santi020k/lumen-core/timer`
  subpath shares the countdown, elapsed-time, locale formatting and announcement rules without
  importing the core root.

  The everyday controls follow the web design on every native platform: checkbox and radio cards fill
  the row, align to the top, and use the brand color for their marks and 14px ink-soft descriptions;
  accordion bodies and popover panels give default text the ink-soft color; description dividers use
  the softened surface line; flush accordions use the web inset and hang their open marker in the
  leading gutter; Compose tags keep the web footprint while their remove buttons keep a 48dp touch
  target; and the SwiftUI status dot pulses with a filled halo.

- Add eleven native contracts for forms, files and bulk actions in React Native, SwiftUI and Compose:
  input group, character count, error summary, filter bar, selection bar, attachment, attachment list,
  floating badge, stat group, steps and speed dial. Character counts count graphemes and announce only
  at thresholds and the limit; error summaries can take focus and hand each error to the host to focus
  its field; selection bars hide at zero and throttle their announcements; speed dials close after an
  action, on an outside press, and on Back or Escape.

  Core adds the `@santi020k/lumen-core/character-count`, `/selection-bar`, `/forms` and
  `/content-lists` entry points so native adapters can share these rules without the root bundle.

- Add eight native contracts in React Native, SwiftUI and Compose: animated number, theme toggle,
  language toggle, toolbar, secret value, change summary, toast viewport and list box. Animated
  numbers count up or roll odometer reels once and expose only the final value; theme and language
  toggles report the next scheme or locale for the host to apply; secret values mask without revealing
  the length, load on demand, auto-hide, and hide when the app leaves the foreground; toast viewports
  own a queue that stacks, times, pauses and dismisses toasts inside the safe area; list boxes offer
  sectioned single or multiple selection with empty and loading states.

  Core adds the `@santi020k/lumen-core/odometer` and `/secret-value` entry points so native adapters
  can share these rules without the root bundle.

- Reduce differences between the native adapters and the web component contracts.

  - Compose `LumenIconButton` supports loading with a localized state description, a decorative
    spinner, a preserved action name and tone, and blocked activation.
  - Native `LumenGauge` accepts 2–24 visual segments while keeping precise fractional progress.
  - Native Kanban boards and columns add `onMove` with the card, source and destination IDs, and
    zero-based indices after source removal. Existing controlled state callbacks and bindings remain.
    A local move does not confirm that application persistence succeeded.
  - Core exposes a focused `/status-display` import for native consumers.

  Native component documentation, registry entries and playgrounds cover these contracts. Recompile
  Compose binaries against the 6.0 signatures.

- Fill native component gaps across React Native, SwiftUI and Jetpack Compose so apps no longer
  rebuild them:

  - List rows take a press action and a selected state: React Native `onPress` and `selected`, SwiftUI
    `action` and `isSelected`, Compose `onClick` and `selected`. A pressable row is one button with
    surface-muted pressed, hover and focus fills; a selected row fills with brand-soft, like web list
    options. Trailing controls keep their own actions.
  - Settings rows take a navigation action (`onPress`, `action`, `onClick`) that turns the whole row
    into a button with a trailing chevron, which mirrors in right-to-left layouts. React Native
    settings groups inset their dividers to the row text.
  - Segmented controls size to their segments on React Native and Compose, matching the web control
    and SwiftUI. Stretch them (`alignSelf: 'stretch'` or a width on React Native,
    `Modifier.fillMaxWidth()` on Compose) to fill the available width with equal segments.
  - React Native adds `LumenLink`, a theme-colored text link that opens only absolute http or https
    URLs through `Linking`, or runs `onPress` instead. React Native section headers use the theme
    heading font, weight and tracking, loading buttons report busy state on the web, and QR codes and
    charts no longer pass the native `accessible` prop to web SVG elements.
  - SwiftUI section headers are announced as headings, `LumenWatchStatus` accepts Lumen catalog
    icons, and `LumenToggle` honors `.labelsHidden()`. Inside a settings row a toggle draws only its
    track, since the row title names it.
  - Compose adds a vertical `LumenDivider` orientation, an `AnnotatedString` overload of `LumenText`
    for inline links, and an unframed `LumenDisclosure` variant. `LumenAdaptiveListDetailScaffold` no
    longer draws a hidden pane on single-pane layouts.

- Bring native controls, charts, tables, media and playground examples closer to the Lumen 6 web
  design. Add outline actions, badge variants, localized calendar headings, richer chart legends and
  headings, table-shaped tree grids, and kanban tags while keeping controlled state and accessible
  interactions. Matching SwiftUI and Compose improvements ship with the native adapters.

### Patch Changes

- Ship `AGENTS.md`, a guide of about 2,100 characters for coding agents. It covers setup, the
  provider and fonts, and finding one component's props type in `dist/*.d.ts`, so an agent doesn't
  need to read the 95,000-character README. The README links to it near the top.

- Tune the default Lumen status and chart colors to the brand palette. Danger, success, and warning
  now meet 4.5:1 as text on light surfaces, destructive buttons use white text on a deeper red, and
  chart series 3–8 are less saturated while keeping 3:1 against surfaces.

  Polish component states: loading buttons keep their label, disabled buttons use flat neutral colors,
  only solid buttons lift on hover, the select chevron is a line chevron, glass fields keep a visible
  border and chevron, and an alert with a leading icon places it in its own column with a tone color.

  Remove doubled table borders: the last body row and its row header no longer draw a line under
  the frame, row headers share the body divider tone, prose table rules no longer restyle Table or
  DataTable markup, and sticky-column tables give the whole header row the pinned cell's fill.

- Chart value axes now end on nice ticks. Automatic domains round outward on 1, 2, 2.5, or 5 × 10ⁿ
  steps, so data never rises past the last labelled gridline. Default tick labels are grouped
  (`1,500`) and switch the whole axis to compact notation (`20K`) when a label would exceed five
  characters; a supplied `formatValue` still wins, and the chart's `lang` attribute selects the
  locale.

  Category labels stay centred on their point or band and are culled only on real collisions.
  Line and range charts give their end points a small inset so markers and labels are no longer
  clipped, and line, range, scatter, waterfall, and histogram plots reserve less empty space above
  the top gridline.

  New core helpers: `getLumenChartNiceDomain`, `getLumenChartAxisDomain`,
  `resolveLumenChartAxisDomain`, `formatLumenChartTicks`, and `createLumenChartTickFormatter`.
  `getLumenChartCategoryTicks` accepts `bounds` and `maximumFontSize` and its default gap is now 8.
  The line-chart model adds `paddingTop`, `paddingRight`, `paddingBottom`, `clip`, `inset`, and
  `tickLabels`; its `padding` field now means the bottom padding only.

- Render the theme font with a sans fallback on the web renderer. The v6 default theme sets
  `fontFamily: 'Inter'`; react-native-web passed that single family to CSS, so a browser without
  Inter registered or installed drew its default serif. On `Platform.OS === 'web'`, Lumen now appends
  the token sans stack (`"Lumen Inter", ui-sans-serif, system-ui, sans-serif`). iOS and Android keep
  the single family name.

- Let `lumenThemeFontSources` accept every named theme. It typed its input as only the `typography` key,
  so TypeScript rejected themes such as Paper, which keeps the system font and declares no
  typography. It now takes whole or partial theme definitions; themes without bundled typography still
  contribute no fonts.

- Use bundled Inter for the Glass preset and the santi020k theme on React Native, SwiftUI and Jetpack
  Compose, matching the web, instead of the platform system font. santi020k keeps the default heading
  weight and tracking, and Paper keeps its system body font with serif titles. React Native apps that
  render either appearance on iOS register Inter with their font loader;
  `lumenThemeFontSources(santi020kTheme)` includes it.

- `LumenSegmentedControl` and `LumenRadioGroup` now render their group label, option labels, and option
  descriptions in the theme font. Before, these labels used the platform's default font even when the
  rest of the screen used Inter or a named theme's family.

- Keep chart ticks within explicit domains at large numeric offsets and preserve React Sidebar callback-ref cleanup when it collapses into a sheet.

- Match settings-group and menu separators to their surface borders in light and dark themes,
  while preserving Classic's full-strength line. Extend menu separators through the panel inset
  to its edges, matching the web menu.

- Improve the native playground reference apps with interactive Home previews and searchable
  component directories that open one focused example at a time. Preserve direct component
  captures and restore filters when returning to the directory. Adapt Android theme swatches to
  narrow layouts and larger text, and use ellipses for crowded Compose navigation labels while preserving
  their full accessible names. SwiftUI checkbox, radio, and segmented-control labels now use
  the active theme's typography while retaining native text scaling.

  Expose normalized progress values to assistive technology in React Native browser previews,
  matching the existing native accessibility values.

  React Native `LumenNavigationBar` supports `layout="rail"`, a vertical rail with keyboard
  navigation and visible focus. Compose adaptive navigation accepts an explicit layout policy while
  keeping its default Material adaptation, and keeps navigation reachable in short windows. The
  reference apps use side navigation on large screens, measure the remaining content space before
  adding columns, and keep draft and catalog state while resizing. iPad uses native split navigation
  with compact-window detail access; iPhone keeps its tab navigation.

- Hide the browser's focus ring on react-native-web when Lumen's own ring isn't visible. Chrome kept
  `outline-style: auto` under `:focus-visible` and drew its ring even at zero outline width, so
  overlay close buttons, list rows and links could show a stray browser ring after pointer or
  programmatic focus.

- React Native rich-text formatting and text replacement ignore malformed span ranges. SwiftUI
  rich-text formatting walks style boundaries instead of checking every UTF-16 code unit against
  every span, so overlapping marks are kept and long documents stay responsive.

- Updated dependencies [`0a8b437`, `e91f7ac`, `f384c9e`, `78bab55`, `0a8b437`, `811fcb0`, `ace4d76`]:
  - @santi020k/lumen-core@6.0.0

## 4.1.2

### Patch Changes

- Document HarmonyOS NEXT as a preview target through React Native for OpenHarmony 0.86, including the
  SVG and date picker ports, the Metro setup, and what is verified so far.

## 4.1.1

### Patch Changes

- Keep Android time-picker ownership scoped to the field that opened it, prevent concurrent
  opens during dismissal, handle unmount dismissal errors, and discard stale callbacks.

- Fix Elements submit-button behavior and dialog backdrop detection, preserve disabled option groups
  in Astro Select, and keep Android date-picker cleanup scoped to the field that opened it.
  Refresh the MCP server's bundled native source to include the date-picker fix.

  Check that Corepack can run the consumer's pinned pnpm before rollout changes dependency declarations.
- Updated dependencies [`77f02b8`, `77f02b8`, `77f02b8`]:
  - @santi020k/lumen-core@5.3.0

## 4.1.0

### Minor Changes

- Import Paper, Field or santi020k from the individual theme entries. Apply a named or custom definition at the root or use a local scope that follows its parent scheme. The santi020k filled action uses ink while emphasis and charts retain their brand colors.

- Use warm paper and charcoal surfaces, clearer muted text and coordinated cyan chart accents in the default palette.

### Patch Changes

- Add four Lucide icons: Circle Fading Check, Opacity, Package Pen, and Package Question Mark.

- Stop tree traversal if a caller changes node IDs or parent links after validation and creates a cycle.

- Support the Expo 58 / React Native 0.88 / React 19.3 toolchain with correctly typed component refs. Add 188 icon graphics while preserving all previous icon names and exports.

- Expose focused locale and native-input helpers and complete the chart helper entrypoint. Keep React Native imports on these entrypoints to avoid loading the unrelated web icon lookup catalog in native bundles.
- Updated dependencies [`1487f80`, `94d13ff`, `73a4b13`, `8ba0ca5`, `3e1d507`, `23d5ef6`, `94cf634`, `d4cb325`]:
  - @santi020k/lumen-core@5.0.0

## 4.0.2

### Patch Changes

- Use the supported Android date selection callback. Dismissing a DateField or DateRangeField
  picker no longer commits its original value; selected dates still respect the configured bounds.
  The existing datetimepicker peer range already supports this callback.

## 4.0.1

### Patch Changes

- `LumenCheckbox` exposes its visible description as an accessibility hint, matching `LumenToggle`.
  An explicit `accessibilityHint`, including an empty string, keeps precedence.

- [#103](https://github.com/santi020k/lumen/pull/103) [`eb922fb`](https://github.com/santi020k/lumen/commit/eb922fb7a211be2297a2acd7f1c7d60f5bb7b626) Thanks [@santi020k](https://github.com/santi020k)! - Preserve explicit native accessibilityLabelledBy references on grouped text fields instead of overriding them with the inherited field label.

- [#103](https://github.com/santi020k/lumen/pull/103) [`ba3a987`](https://github.com/santi020k/lumen/commit/ba3a987d87c63e2ecbcf7cebf4005698a653a8d5) Thanks [@santi020k](https://github.com/santi020k)! - `LumenPicker` inside a `LumenFieldGroup` now announces the group's error or description as its accessibility
  hint, reports `aria-invalid` while the group shows an error, and uses the danger border like other invalid
  fields. Pickers outside a field group are unchanged.
- Updated dependencies [[`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da), [`960b62b`](https://github.com/santi020k/lumen/commit/960b62bdd6f663029e8f43041fb375df3f84bf05), `e65d7e5`, [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da)]:
  - @santi020k/lumen-core@4.1.0

## 4.0.0

- Validate controlled table selections as native sets of string IDs before constructing interactive controls; malformed restored state renders the existing invalid feedback.

- Read controlled Tree selection and expansion through native Set operations so overridden instance methods cannot crash rendering or proposals.

- Validate controlled Tree selection Sets and require own string titles for decoded Stepper rows, preserving existing invalid-state accessibility.

- Treat malformed tour anchor collections as unavailable targets and validate tree expansion Sets before traversal or proposals.

- Reject malformed breadcrumb entries, cascader paths, command queries and weekday labels; ignore malformed palette swatches while preserving the color field.

- Validate decoded tree, table, command, transfer, kanban, tour, stepper, mentions and QR inputs before model or hook access; invalid carousel slides also stop before identity derivation.

- Reject malformed decoded Agenda event collections, fields and timing, and Carousel slide collections, IDs and labels before rendering or navigation.

- Reject malformed decoded event collections, rows, and date bounds before displaying calendar indicators.

- Reject malformed decoded calendar days before reading fields or rendering calendar grids.

- Honor comparison chart value labels and escaped accessible summaries in Web Components. Reset iOS and web time-picker drafts when controlled values or bounds change, preserving current Android bounds and callback handling.

- Add controlled MultiSelect to React Native and SwiftUI alongside Compose, retaining selections
  outside filtered results, blocking disabled/read-only edits, and exposing loading/retry and localized
  action labels. Forward application safe-area insets into the React Native sheet. Add a complete,
  checked web-to-native catalog audit for the remaining v4 gaps.

### Minor Changes

- Add controlled media viewport, thumbnail and filmstrip primitives, persistent comparison modes, and installable Studio workspace, adjustment and processing recipes. Keep media services and export host-owned. Include interactive qualification examples and native adapter contracts.

- Add controlled civil-date Calendar and Agenda plus native KanbanBoard and standalone
  KanbanColumn, with stable identity, localized accessible actions and state guards.

- Add controlled native ColorPicker with bounded hex/rgba parsing, channel editing,
  optional alpha and palettes, retained invalid drafts and localized accessibility.

- Add controlled grouped Command search and hierarchical TreeGrid records with
  localized native controls, retained host state and guarded custom cell actions.

- Add Stepper, Timeline and Breadcrumb contracts across native adapters, with localized
  progress, accessible host content and controlled navigation callbacks.

- Add offline native QRCode encoding and controlled Cascader branch/leaf selection
  across React Native, SwiftUI and Compose, with localized recovery and accessibility.

- Add controlled whole-star Rating with localized option labels, bounded input,
  and disabled/read-only protection. SwiftUI and Compose expose the corresponding native control.

- Add controlled native Schedule day/week grids with all-day bands, collision-safe
  overlap lanes, localized state guards and accessible host rescheduling requests.

- Add native Table and DataTable with controlled manual/client sorting, stable row
  selection, accessible record/table layouts and explicit status/retry states.
  Corresponding SwiftUI and Compose contracts share the same ownership boundaries.

- Add controlled native Carousel paging and Tooltip help with localized accessible
  controls and safe status/disabled guards. Compose tooltip popups now consume Back
  for dismissal instead of closing the host activity.

- Add controlled Tour guidance anchored to measured native targets and Mentions text
  input with atomic text/selection updates, guarded literal suggestion insertion and
  documented native composition boundaries.

- Add controlled native Tree components and graph models for React Native, SwiftUI
  and Compose, with explicit invalid/status states and inherited disabled branches.

- Add controlled native TreeSelect and Transfer with stable identities, retained unknown
  values, disabled ancestry/membership guards and localized accessible selection.

- Add controlled native range filters with independently named and formatted endpoints, domain
  stepping, crossing protection, and disabled/read-only behavior. SwiftUI now exposes the same
  semantic range contract; Compose retains native two-thumb rendering.

- Add CalendarHeatmap, FunnelChart, and BoxPlot across web and native adapters with shared validation,
  semantic chart colors, localized formatting, responsive layouts, and accessible exact data.
  Calendar heatmaps use explicit Gregorian date-only ranges; funnels preserve supplied stage order;
  box plots accept precomputed quartiles, whiskers, and outliers without performing application statistics.

- Add canonical Default, Studio and Glass appearance presets, scoped web styling and ThemeBuilder radius, spacing and border customization. Native adapters expose preset palettes and explicit surface material with opaque fallbacks. Swift and Compose consumers must rebuild for the updated theme and surface signatures; see the appearance presets guide.

- Add BulletChart across Astro, React, Web Components, React Native, SwiftUI, and Compose.
  Compare actual values with targets and labeled qualitative ranges using an honest zero-inclusive
  domain. Preserve missing measurements, localized exact data, responsive typography, and native
  accessibility. Existing chart APIs remain compatible.

- Close advanced-input and media gaps across React Native, SwiftUI and Compose with number, time,
  autocomplete, password, numeric OTP and image comparison controls. Preserve controlled state,
  localized drafts, native secure entry and autofill hints, explicit cancellation and accessible
  adjustment. Add exact bounded decimal, numeric OTP and same-day time helpers for web and native
  consumers, plus bilingual native playground examples and a form-submission error recipe.

- Add canonical per-icon graphic imports through `icons/<name>` for use with the lightweight
  `graphics` entrypoint. Preserve dynamic named root lookups and generate both layouts from the
  shared artwork. Brand paths use `icons/brand-<name>`.

- Repair chart data disclosures with full-width controls, bounded keyboard scrolling, and sticky
  headers across the web adapters. Add WaterfallChart and Histogram to React Native, SwiftUI, and
  Compose, with matching invalid-input behavior, exact values, and native expandable data lists.

- Bring labeled sequential and diverging heatmaps to React Native, SwiftUI, and Compose with
  numeric legends, explicit missing-value markers, responsive axes, and consistent exact-value
  disclosures. Keep duplicate coordinates deterministic and numeric scaling finite at extreme values.

  Swift and Compose consumers should rebuild for the defaulted heatmap options added in v4.

- Improve native sheet scrolling, dismissal protection, keyboard integration, and accessibility text
  layouts. React Native sheets accept explicit initial and return focus targets. Required-field and
  tab-panel descriptions are caller-localizable in React Native and Compose. SwiftUI rows and section
  headers stack at accessibility text sizes. SwiftUI and Compose consumers must rebuild for the
  updated sheet signatures; application-owned lazy or virtualized sheet content should disable the
  additional scrolling wrapper.

  Add the optional React Native foundations entrypoint, which shares root implementations and avoids eager full-catalog imports.

  Native horizontal button groups wrap or stack when space is limited and switch to vertical layouts at accessibility text sizes.

  Add an optional React Native graphics entrypoint for statically imported, app-owned SVG components. It shares root icon behavior while avoiding the full named catalog; root name and custom icon APIs remain available.

- Add LollipopChart and DumbbellChart across Astro, React, Elements, React Native, SwiftUI, and Compose.
  The charts preserve missing values, share a zero-inclusive domain, and provide readable exact data.
  Refine BulletChart with a slimmer track, quieter range bands, and a capped target marker.

### Patch Changes

- Keep inactive carousel pages out of web focus and accessibility paths, hide decorative breadcrumb separators, and provide explicit final Timeline item connectors. Swift color parsing rejects non-ASCII hexadecimal graphemes; Swift and Compose rich-text replacement reject malformed span offsets before arithmetic. The React Native RichTextEditor remains deferred with no additional native dependency.

- Give native Checkbox an explicit accessible name while preserving host overrides.
  Native parity integration also fixes React Native Calendar container sizing and
  Compose Button default text/icon content color inheritance.

  Expose checked and disabled state for native web checkbox and palette/carousel radio
  controls. Default nested React Native and SwiftUI text and icons inherit their button foreground while
  explicit tones and colors remain supported. Announce localized DataTable sort direction
  and hide stale controls for an empty error message.

  Swift quiet buttons now accept taps across their full padded shape, including sparse compound command labels.

- Prevent a shared Combobox observer loop when an open field becomes disabled or read-only. Keep Android TimeField bounds, error labels, and callbacks current while its native dialog is open. Preserve localized negative Swift NumberField drafts and repeated stepping in Arabic and Persian locales.

- Vertically center Picker option labels within their touch targets to match the selected-value trigger.

- Respect Android accessibility time-to-action settings when automatically dismissing native toasts.
  Never shorten the requested duration; retain it if the native timeout recommendation fails or is
  invalid. Ignore stale recommendations after updates, dismissal, eviction, clearing or unmount,
  while preserving persistent toasts and iOS/web durations.

- Announce Toast and ErrorState title/description updates on iOS using native accessibility APIs.
  Polite announcements queue behind speech; assertive errors interrupt it, and off disables error
  announcements. Avoid repeated speech for unchanged copy while retaining Android/web live regions
  and independently operable actions.

- Allow navigation destination labels to wrap at accessibility text sizes instead of truncating their visible names.

- Expose Slider tracks as accessible adjustable controls on native platforms so screen readers can
  reach their value and increment/decrement actions.

- Align Slider touch and drag values with native right-to-left layouts. Position the thumb from the
  logical leading edge while preserving numeric screen-reader increment and decrement actions.

- Updated dependencies [`dcbb1c0`, `c71c50a`, `7163f95`, `ef5187d`, `788125f`, `55a1032`, `551f903`, `85f332c`, `0ea4a4e`, `bd11bc0`, `7a17060`, `79d9b0a`, `edf9cbe`, `059aae9`, `bd11bc0`, `aba0839`]:
  - @santi020k/lumen-core@4.0.0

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

- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0

- Fit line, bar, scatter, range, and combo chart geometry to the available container width. Keep every plotted value visible on phones with readable axis text and a compact plot height, and resize when the container changes.

  Fit web bar charts to narrow cards across Astro, React, and Web Components, reserving more room for horizontal category labels and spacing value-axis labels to avoid overlap.

- Validate decoded heatmap cells through the shared normalizeLumenHeatmapData helper before geometry or native category formatting. Fail closed for malformed rows while preserving unavailable measurements. Execute React rich-text toolbar and keyboard commands in the editor root's owning document, including same-origin iframe portals.
- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0

- Avoid calling application BulletChart formatters when measurements or configuration are invalid; render the invalid-data fallback consistently across web and native adapters.

- Reject malformed Astro Bullet range containers, exclude missing heatmap observations from drilldown formatters and targets, keep generated code-region names current after label updates and reconnects, and safely format native image comparison percentages with malformed locales.

- Preserve regex literals during source migration with the existing TypeScript compiler parser as a runtime dependency; leave parser-exhausting input unchanged for manual review and recognize manifests on platform-native paths. Reject malformed serialized heatmap datasets atomically and guard native time display against malformed locales while preserving hour-format preferences.

### Native Advanced Inputs

- Add React Native and SwiftUI number, time, autocomplete, password, numeric OTP and image comparison
  controls alongside Compose. Add exact decimal, numeric OTP and same-day time helpers in Core,
  bilingual playground examples and an application-owned form-error summary recipe.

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

- [#73](https://github.com/santi020k/lumen/pull/73) [`95300bd`](https://github.com/santi020k/lumen/commit/95300bd00a5b4e6d1507015f3052c033b975beb2) Thanks [@santi020k](https://github.com/santi020k)! - Keep adaptive Compose content and React Native overlay actions clear of Android system navigation,
  and make React Native alert and sheet content reachable in constrained viewports.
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

- Improve native control semantics and accessibility: preserve semantic SwiftUI button roles,
  expose loading icon buttons and spinner tints, keep disabled quiet Compose buttons transparent,
  allow status messages to reflow, make the full React Native toggle row interactive, preserve its
  supporting guidance, and give native selection rows and search actions density-aware targets.
  Keep compact chip removal independently operable with an explicit WCAG-sized target, and ensure
  React Native toast and banner dismissal controls meet native touch-target guidance. Align native
  live feedback for toast and field-group validation updates, and keep Compose required labels to one
  unambiguous accessibility description.

- Keep long native tab lists horizontally reachable, expose complete web tab semantics, and support
  Arrow-key navigation while skipping disabled tabs.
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

## 1.1.0

### Minor Changes

- [#51](https://github.com/santi020k/lumen/pull/51) [`a57df97`](https://github.com/santi020k/lumen/commit/a57df97fc15c317ba90851cb7fc5f989d1a19c09) Thanks [@santi020k](https://github.com/santi020k)! - Publish the second ordinary React Native stability iteration from the frozen supported API
  baseline. This release carries the reviewed v2 contract corrections through a real consumer
  upgrade without changing the supported surface.

### Patch Changes

- Updated dependencies [[`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`3fb570d`](https://github.com/santi020k/lumen/commit/3fb570d7226780ce6d0d5ff09d2d22121bf1e7f0), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082)]:
  - @santi020k/lumen-core@1.8.0

## 1.0.0

### Minor Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add dependency-free controlled Picker, adjustable Slider, and accessible Gauge components so the
  shared phone control contract is available across React Native, SwiftUI, and Compose.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add a shared ErrorState contract and accessible recovery surface for unavailable regions and pages,
  with error and offline contexts, compact and page layouts, explicit live-region policy, safe support
  references, application-owned actions, and an error-handling decision guide.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Expand shared surface radii for app-owned mobile cards and media, and improve SwiftUI product
  adaptation with palette overrides, optional tint ownership, configurable card geometry, and
  status icons that do not communicate state through color alone.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Align React Native and Compose cards with the shared native surface scale, and give status bars
  tone-specific icons with product-level overrides so status is not communicated by color alone.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add native hook controllers for disclosure and dialog visibility, tabs, selection, language,
  themes, and toast queues. The hooks preserve reusable React state semantics while returning props
  adapted to React Native Lumen components without DOM or browser-runtime dependencies.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add a canonical generated illustration catalog, shared graphics tokens, and cross-platform image
  presentation contracts with native React Native, SwiftUI, and Jetpack Compose implementations.
  Web images also gain shared contain or cover fitting and semantic corner-radius options.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Freeze the supported React Native component surface for the first ordinary pre-2 stability
  iteration alongside the SwiftUI and Jetpack Compose adapters. Newly added experimental APIs remain
  explicitly outside the frozen contract.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled native date and date-range fields across React Native, SwiftUI, and Jetpack Compose,
  with system picker behavior, bounds, coordinated range values, and validation context.

- [#40](https://github.com/santi020k/lumen/pull/40) [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb) Thanks [@santi020k](https://github.com/santi020k)! - Add a controlled, accessible `LumenTabs` primitive to the React Native, SwiftUI, and Jetpack
  Compose adapters, with native gallery examples and shared documentation.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Expand Lumen data visualization with generated cross-platform chart tokens, numeric and time
  scales, validation, summaries, downsampling and live-window helpers, conformance fixtures, and
  accessible scatter, bubble, heatmap, range, and combo renderers. Add native chart families for
  React Native, SwiftUI, and Compose, plus semantic summaries and fallback data across adapters.

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Add cross-platform phone input contracts for web, React Native, SwiftUI, and Jetpack Compose with
  localized country metadata, supplementary flags, calling codes, as-you-type formatting,
  metadata-backed validation, and E.164 output.

### Patch Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Make the authored Lumen light palette the canonical default across web, React Native, SwiftUI, and
  Compose, keep semantic theme overrides intact, and allow built-in web themes on nested boundaries.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Allow application-defined semantic color values in the public React Native theme contract so
  consumer themes can be passed to `LumenProvider` without unsafe casts.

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
- Updated dependencies [[`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92)]:
  - @santi020k/lumen-core@1.7.0

## 1.0.0-rc.0

### Major Changes

- [#41](https://github.com/santi020k/lumen/pull/41) [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92) Thanks [@santi020k](https://github.com/santi020k)! - Promote the React Native adapter to its first release-candidate contract alongside the SwiftUI
  and Jetpack Compose candidates. This release freezes the supported native component surface for
  consumer soak testing while newly added experimental APIs remain explicitly non-stable.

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
- Updated dependencies [[`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92)]:
  - @santi020k/lumen-core@1.7.0-rc.0

## 0.5.0

### Minor Changes

- [#36](https://github.com/santi020k/lumen/pull/36) [`1c4de1b`](https://github.com/santi020k/lumen/commit/1c4de1bbf7d2414896b04c69f2b6810f10b4a0dd) Thanks [@santi020k](https://github.com/santi020k)! - Add the complete generated cross-platform Lumen icon catalog with 1,777 Lucide-backed interface
  icons and 573 namespaced Font Awesome Free brand icons. Expose semantic names through React Native,
  SwiftUI, and Compose icon and icon-button APIs while preserving custom graphic components, SF
  Symbols, and `ImageVector` values as native escape hatches. Generated packages retain the Lucide,
  Feather, and Font Awesome attribution and license notices. Public platform guides and native
  component references link to the searchable interface and brand catalogs and document each
  platform's generated name syntax and discovery collection.

## 0.4.0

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

## 0.3.0

### Minor Changes

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add token-aware `Graphic`, `Backdrop`, and `Illustration` primitives across Astro, React, Elements,
  React Native, SwiftUI, and Compose. Shared decorative presets frame application artwork, add ambient
  patterns behind content, and provide semantic empty, success, error, and offline scenes without
  bundling platform-specific bitmap assets.

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add a controlled native navigation bar with selected and disabled destination semantics. SwiftUI
  and Compose gain matching native APIs while applications retain ownership of routing and history.

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled alert-dialog, sheet, and anchored-menu contracts across React Native, SwiftUI, and
  Compose. Add token-aware share buttons that delegate destination selection to each operating
  system while keeping application content and presentation state host-owned.

## 0.2.0

### Minor Changes

- [#28](https://github.com/santi020k/lumen/pull/28) [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75) Thanks [@santi020k](https://github.com/santi020k)! - Add intentionally platform-specific native controls without requiring artificial adapter parity.
  React Native gains a semantic pull-to-refresh control, SwiftUI gains a bounded date field with
  validation context, and Compose gains a Material floating action button with Lumen intents and sizes.

## 0.1.0

### Minor Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add shared Toggle, SettingsRow, SearchField, Checkbox, RadioGroup, SegmentedControl, Textarea,
  FieldGroup, Chip, ButtonGroup, Toast, Skeleton, Disclosure, EmptyState, ListRow, Banner, Stat,
  SectionHeader, and StatusBar components with semantic tones, flexible native content slots, and
  explicit accessibility behavior.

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

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Support React Native 0.86 so applications can use the package with the current stable Expo SDK.
  Correct destructive banner colors to use the shared danger tone.
