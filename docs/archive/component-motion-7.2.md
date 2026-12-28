# Component motion source review for 7.2

This review started from `faa9e055d`. The [December inventory](component-motion-2026-12.md) explains
why static screenshots miss abrupt changes. The implementation pass added default web disclosure
motion and changed how existing controls respond to interrupted transitions. The [open
review](../feature-roadmap.md#lumen-72-component-and-motion-review) still needs device playback.

## Playback evidence

In a local Chromium fixture at 390 and 1440 pixels, the row after a nested disclosure went from one
sampled position per toggle to at least eight in both directions. System reduced motion settled in one
sampled position. The same check used the bundled Dioxus CSS with its hidden and inert attributes. It
did not run the Rust renderer.

The React server markup was also exercised in Chromium and WebKit at 320 pixels in Spanish and 1440
pixels in English. Reversing a keyboard toggle reopened the inner panel. Changing the ancestor to
reduced motion during exit settled the outer panel. The open layout fit all ten presets in both
schemes. See the [workflow observations](lumen-72-workflows.md) for later keyboard checks.

### Dot playback in simulated Safari at `5770e5c69`

Safari ran on an isolated iPhone 17e simulator with iOS 27.2, en-US, a 390 × 699 CSS pixel
viewport and motion enabled. Each scene used React server markup, the shared CSS and its
core binder on a local page for 4.8 seconds. DotImage loaded the local lake after binding.
The globe and map both had completed and planned routes.

| Scene                           | Draws | Draw p95 (ms) | Draw max (ms) | Callback gap p95 (ms) |
| ------------------------------- | ----: | ------------: | ------------: | --------------------: |
| DotField, high density          |   143 |             1 |             5 |                    17 |
| DotSurface, full width, pending |   144 |             2 |             6 |                    17 |
| DotVeil, 960 px of text         |   140 |             1 |             2 |                    17 |
| DotImage, full width            |    89 |             4 |             6 |                    29 |
| DotGlobe, turning               |   211 |             3 |           479 |                    17 |
| WorldMap, assembling            |    49 |             1 |             7 |                   300 |

The fixture recorded the cost and interval arguments passed to `DotDetail.sample`.
Draw time includes scene execution and canvas submission. It excludes deferred GPU work.
The interval measures the preceding animation callback gap for sampled frames, excluding
zero intervals at startup. Both percentiles use nearest rank. A zero cost can reflect timer
precision. The map's callback gaps remained long despite low draw costs.

The globe exceeded 8 ms three times (479, 26 and 14 ms). Its first draw took 38 ms on
`e4cc568f7` and 479 ms here. Host load varied, so these samples cannot establish a speedup
or a device budget. Repeat on physical phones before adjusting density.

In separate Chromium and WebKit fixtures, all 3,753 decoded globe points matched the earlier
revision exactly. Twelve unchanged layout refreshes issued zero canvas dimension writes,
down from 24. A painted pixel remained opaque until redraw. A width-only resize still updated
the backing width and called the scene layout.

## Web and Dioxus

All 295 catalog names were mapped to Astro, React, Elements and Dioxus. The groups below show where a
source scan found motion terms. CSS includes animation or transition declarations in imported parts.
The web matches use the bundled component source excerpts. Dioxus uses the whole referenced Rust file.
A shared file can include unrelated motion. A component with no direct match may still move through a
controller, dependency or platform behavior.

- **Astro, React, Dioxus (3)** `DotField`, `DotSpectrum`, `DotTicker`
- **Astro, React, Elements, Dioxus (5)** `AnimationTimeline`, `ChartMotion`, `DotPageTransition`,
  `DotTransition`, `MotionGroup`
- **CSS, Astro, Dioxus (5)** `CoverImage`, `Icon`, `Parallax`, `ThemeToggle`, `ViewProgress`
- **CSS, Astro, React, Dioxus (6)** `BarChart`, `LineChart`, `Marquee`, `Particles`, `SplitText`,
  `StatusDot`
- **CSS, Astro, React, Elements, Dioxus (10)** `AnimatedLogo`, `AnimatedNumber`, `AnimatedPortrait`,
  `MotionToggle`, `RevealGroup`, `ScrollReveal`, `Skeleton`, `Thread`, `VisualEffect`, `WorldMap`
- **CSS, Astro (1)** `ButtonLink`
- **CSS, Dioxus (26)** `Accordion`, `Badge`, `Card`, `CardContent`, `CardDescription`, `CardFooter`,
  `CardHeader`, `CardTitle`, `Collapsible`, `DataTable`, `DotConstellation`, `DotStatus`,
  `DotSurface`, `DotVeil`, `ErrorState`, `Graphic`, `HeadingAnchor`, `LanguageToggle`,
  `MediaThumbnail`, `MediaViewport`, `Progress`, `SecretValue`, `Spinner`, `Table`, `Toast`,
  `ToastViewport`
- **CSS, React, Dioxus (3)** `BackToTop`, `RouteProgress`, `ScrollProgress`
- **CSS, React (2)** `SpeedDial`, `Tabs`
- **CSS (107)** `AlertDialog`, `AmountField`, `ApprovalCard`, `Attachment`, `AttachmentPreview`,
  `Autocomplete`, `BoxPlot`, `Breadcrumb`, `BulletChart`, `Button`, `Calendar`, `CalendarHeatmap`,
  `Cascader`, `Chart`, `Checkbox`, `CheckboxCard`, `Code`, `CodeTabs`, `ComboChart`, `Combobox`,
  `ContextMenu`, `CopyButton`, `DatePicker`, `Dialog`, `DialogClose`, `DialogFooter`, `DialogHeader`,
  `DotFlow`, `DotWave`, `Drawer`, `DropdownMenu`, `DumbbellChart`, `FeatureGrid`, `FileUpload`,
  `FilterBar`, `FunnelChart`, `Heatmap`, `Histogram`, `HoverCard`, `InlineEdit`, `Input`, `InputOTP`,
  `InstallCommand`, `KanbanBoard`, `KanbanColumn`, `LoadMore`, `LollipopChart`, `Mentions`, `Menubar`,
  `MessageActions`, `MessageScroller`, `NativeSelect`, `NavigationMenu`, `NumberField`, `PageNav`,
  `PasswordField`, `PhoneInput`, `PieChart`, `Popconfirm`, `Popover`, `PromptComposer`,
  `PromptSuggestions`, `RadioCard`, `RadioGroup`, `RangeChart`, `Rating`, `Reasoning`,
  `ReorderableList`, `Resizable`, `RichTextEditor`, `ScatterChart`, `Schedule`, `SearchDialog`,
  `SearchDialogTrigger`, `SearchField`, `SeatMap`, `Segmented`, `Select`, `SelectionBar`,
  `ShareLinks`, `Sheet`, `Sidebar`, `SidebarTrigger`, `SiteHeader`, `SkipLink`, `SourceCitation`,
  `Stepper`, `StreamMessage`, `SwipeCard`, `Switch`, `Terminal`, `TextRoll`, `Textarea`, `TimeField`,
  `Timer`, `Toggle`, `ToolActivity`, `Toolbar`, `Tooltip`, `Tour`, `Transfer`, `Tree`, `TreeGrid`,
  `TreeSelect`, `VirtualList`, `VoiceRecorder`, `WaterfallChart`
- **Dioxus (40)** `Alert`, `Anchor`, `Avatar`, `Backdrop`, `Callout`, `CanvasToolbar`, `DotAudio`,
  `DotBorder`, `DotBurst`, `DotCounter`, `DotCursor`, `DotDissolve`, `DotDrawing`, `DotGeometry`,
  `DotGradient`, `DotIllustration`, `DotMagnet`, `DotMorph`, `DotPhysics`, `DotPoster`,
  `DotReadingProgress`, `DotReveal`, `DotScene`, `DotScramble`, `DotScroll`, `DotSequence`,
  `DotShape`, `DotSignature`, `DotText`, `DotTrail`, `DotTypography`, `Empty`, `GradientEditor`,
  `Illustration`, `Image`, `KeyframeEditor`, `MediaFilmstrip`, `PresetGallery`, `Separator`,
  `TagGroup`
- **No direct match (87)** `Affix`, `Agenda`, `AppHeader`, `AspectRatio`, `AttachmentList`, `Banner`,
  `Bubble`, `ButtonGroup`, `Carousel`, `ChangeSummary`, `CharacterCount`, `CheckboxGroup`,
  `ChoiceList`, `ColorPicker`, `Command`, `Container`, `ContextNavigation`, `DateRangePicker`,
  `DescriptionDetail`, `DescriptionItem`, `DescriptionTerm`, `Descriptions`, `DeviceFrame`,
  `DialogBody`, `DialogForm`, `DialogTitle`, `Direction`, `DotChart`, `DotGlobe`, `DotImage`,
  `DotProgress`, `ErrorSummary`, `Eyebrow`, `Field`, `FieldError`, `FieldGroup`, `FloatingBadge`,
  `Form`, `FormActions`, `FormSection`, `FormattedDate`, `FormattedNumber`, `GradientDivider`, `Grid`,
  `Hero`, `ImageComparison`, `InputGroup`, `Item`, `Kbd`, `Label`, `Link`, `ListBox`, `Marker`,
  `Message`, `Meter`, `Note`, `PageHeader`, `Pagination`, `Pill`, `Prose`, `QRCode`, `ScrollArea`,
  `SectionHeader`, `SettingsRow`, `SidebarItem`, `SiteFooter`, `SiteFooterGroup`, `Slider`,
  `Sparkline`, `Stack`, `Stat`, `StatDescription`, `StatGroup`, `StatIcon`, `StatLabel`, `StatTrend`,
  `StatValue`, `Steps`, `Testimonial`, `TestimonialGroup`, `ThemeBuilder`, `Timeline`, `ToggleGroup`,
  `Typography`, `VisuallyHidden`, `Watermark`, `WorkspacePanel`

## Native adapters

The 186 registry entries below account for 617 adapter implementations, including platform-specific
controls. The scan looked for motion terms in each referenced source file, including animation APIs,
reduced motion preferences and shared expansion helpers. These counts include shared files and do not
measure test coverage.

| Adapter      | Mappings | Source file mentions motion | No direct match |
| ------------ | -------: | --------------------------: | --------------: |
| React Native |      156 |                          69 |              87 |
| SwiftUI      |      169 |                          89 |              80 |
| Compose      |      163 |                          73 |              90 |
| ArkUI        |      129 |                           9 |             120 |

- **compose, harmonyos, react-native, swiftui (129)** `accordion`, `agenda`, `alert`, `alert-dialog`,
  `approval-card`, `autocomplete`, `avatar`, `backdrop`, `badge`, `banner`, `bar-chart`, `box-plot`,
  `breadcrumb`, `bullet-chart`, `button`, `button-group`, `calendar`, `calendar-heatmap`, `card`,
  `carousel`, `cascader`, `checkbox`, `checkbox-card`, `checkbox-group`, `chip`, `choice-list`,
  `color-picker`, `combo-chart`, `command`, `data-table`, `date-field`, `date-range-field`,
  `descriptions`, `disclosure`, `divider`, `dot-field`, `dot-shape`, `dot-status`, `dot-surface`,
  `dumbbell-chart`, `empty-state`, `error-state`, `error-summary`, `field-group`, `field-set`,
  `form-actions`, `form-section`, `funnel-chart`, `gauge`, `graphic`, `heatmap`, `histogram`, `icon`,
  `icon-button`, `illustration`, `image`, `image-comparison`, `input-otp`, `kanban-board`,
  `kanban-column`, `line-chart`, `list-row`, `lollipop-chart`, `media-filmstrip`, `media-thumbnail`,
  `media-viewport`, `mentions`, `menu`, `message`, `message-actions`, `multi-select`,
  `navigation-bar`, `number-field`, `password-field`, `phone-input`, `picker`, `pie-chart`, `popover`,
  `progress`, `prompt-composer`, `prompt-suggestions`, `qr-code`, `radio-card`, `radio-group`,
  `range-chart`, `range-slider`, `rating`, `reasoning`, `scatter-chart`, `schedule`, `search-field`,
  `section-header`, `segmented-control`, `settings-row`, `share-button`, `sheet`, `skeleton`,
  `slider`, `source-citation`, `sparkline`, `spinner`, `stat`, `status-bar`, `status-dot`, `stepper`,
  `stream-message`, `surface`, `table`, `tabs`, `tag-group`, `text`, `text-field`, `textarea`,
  `theme`, `time-field`, `timeline`, `timer`, `toast`, `toggle`, `toggle-button`, `toggle-group`,
  `tool-activity`, `tooltip`, `tour`, `transfer`, `tree`, `tree-grid`, `tree-select`,
  `waterfall-chart`
- **react-native (9)** `adaptive-modal`, `collapsible-navigation-bar`, `dot-veil`, `entrance`,
  `navigation-accessory`, `refresh-control`, `screen`, `swipe-card`, `text-link`
- **compose (8)** `adaptive-list-detail-scaffold`, `adaptive-navigation-scaffold`,
  `floating-action-button`, `navigation-bar-accessory`, `navigation-bar-scroll-behavior`,
  `pull-to-refresh`, `swipe-actions`, `top-app-bar`
- **swiftui (14)** `about-header`, `diagnostics-controls`, `external-link-row`, `feedback-form`,
  `link`, `shortcut-recorder`, `symbol-picker`, `tab-accessory`, `tab-bar-minimization`,
  `widget-badge`, `widget-compact-stat`, `widget-icon`, `widget-progress`, `widget-text`
- **compose, swiftui (8)** `wearable-action`, `wearable-action-row`, `wearable-list-row`,
  `wearable-metric`, `wearable-progress`, `wearable-status`, `wearable-toggle`,
  `wearable-value-stepper`
- **compose, react-native, swiftui (18)** `animated-number`, `attachment`, `attachment-list`,
  `change-summary`, `character-count`, `filter-bar`, `floating-badge`, `input-group`,
  `language-toggle`, `list-box`, `secret-value`, `selection-bar`, `speed-dial`, `stat-group`, `steps`,
  `theme-toggle`, `toast-viewport`, `toolbar`

## GPUI

These public render types have explicit render implementations in the two crates. The list excludes
re-exported types and generated controls. The interaction changes target `Reasoning` and
`ToolActivity`. Both remove interactive children on close and collapse the measured space.

- GPUI includes `Alert`, `ApprovalCard`, `Badge`, `Button`, `Card`, `ChangeMinimap`, `CodeDiff`,
  `DotField`, `DotShape`, `DotStatus`, `DotSurface`, `DropdownMenu`, `Empty`, `Eyebrow`, `Filmstrip`,
  `ImageComparison`, `Input`, `Kbd`, `LumenFieldSet`, `LumenFormActions`, `LumenFormSection`,
  `LumenTextField`, `LumenThemePicker`, `MessageActions`, `Progress`, `PromptComposer`,
  `PromptSuggestions`, `Reasoning`, `Segmented`, `SidebarItem`, `SourceCitation`, `Spinner`, `Stat`,
  `StatusDot`, `StepNavigation`, `StreamMessage`, `Switch`, `ToolActivity`, `Tree`.
- GPUI Community Edition includes `ApprovalCard`, `Badge`, `Button`, `DotField`, `DotShape`,
  `DotStatus`, `DotSurface`, `Input`, `LumenIcon`, `LumenTextField`, `LumenThemePicker`,
  `MessageActions`, `PromptComposer`, `PromptSuggestions`, `Reasoning`, `SourceCitation`, `Spinner`,
  `Stat`, `StreamMessage`, `ToolActivity`.

## Named CSS animations

The three source stylesheets below define the named animations. Scripted movement, platform springs,
scroll tracking and CSS transitions without a keyframe name are separate from this count.

- **styles.css (46)** `ui-shimmer`, `ui-skeleton-pulse`, `ui-icon-swap-in`, `ui-status-dot-pulse`,
  `ui-spin`, `ui-animated-logo-reveal`, `ui-animated-logo-pop`, `ui-animated-logo-draw`,
  `ui-animated-logo-slide`, `ui-graphic-orbit`, `ui-animated-portrait-float`,
  `ui-animated-portrait-pulse`, `ui-animated-portrait-reveal`, `ui-animated-portrait-spin`,
  `ui-animated-portrait-spin-reverse`, `ui-liquid-press`, `ui-dot-status-pulse`, `ui-odometer-roll`,
  `ui-thread-travel`, `ui-reveal-curtain`, `ui-reveal-rule`, `ui-reveal-rule-rtl`, `ui-parallax`,
  `ui-view-progress`, `ui-split-text-rise`, `ui-date-picker-enter`, `ui-liquid-level`,
  `ui-copy-button-feedback`, `ui-dialog-edge-start`, `ui-dialog-edge-end`,
  `ui-install-command-fade-start`, `ui-install-command-fade-end`, `ui-table-pinned-edge`,
  `ui-message-scroller-fade-start`, `ui-message-scroller-fade-end`, `ui-theme-toggle-border-spin`,
  `ui-theme-dots`, `ui-particle-drift`, `ui-seat-map-held`, `ui-aurora`, `ui-path-draw`,
  `ui-effect-depth`, `ui-chart-state`, `ui-marquee-scroll`, `ui-marquee-scroll-rtl`,
  `ui-marquee-scroll-y`
- **styles/route-motion.css (10)** `ui-route-leave`, `ui-route-arrive`, `ui-route-leave-start`,
  `ui-route-leave-end`, `ui-route-arrive-end`, `ui-route-arrive-start`, `ui-route-recede`,
  `ui-route-rise`, `ui-route-drop`, `ui-route-surface`
- **styles/world-map.css (2)** `ui-map-enter`, `ui-map-pulse`

## AnimatedNumber playback at `35594f956`

Verified the count variant in Astro, React and Elements with local browser fixtures in
Chromium, Firefox and WebKit. Each fixture counted from zero to 12,345 over five seconds
using Spanish formatting. At 390 CSS pixels in dark mode, setting an ancestor to
`data-ui-motion="reduce"` during playback settled all three outputs at `12.345` by the
next observation 130 ms later. At 1280 pixels in light mode, switching the system
preference to reduced motion had the same result. Before the fix, all three counts
continued at both widths. These were desktop browser viewports. Device timing and
screen reader announcements remain unverified.

## Curved section and heading playback at `8fcf2c785`

A local HTML fixture used the generated core foundation, ViewProgress and SplitText styles
with the Astro markup structure. The section started 800 px below the top of the page in an 800 px tall
viewport. Its top curve used a depth of 120 px and a rest value of 20 px. The three words
used `trigger="none"` and `data-scrub="true"`.

In Chromium and WebKit, scrolling from 240 to 660 CSS pixels flattened the vertical radius
from 82.5 to 20 px. Returning to 240 restored the radius and all three word opacities to
two decimal places. This held for wave, ripple, cascade, blur, roll, scatter and dots at
1280 px in light mode with the English heading and at 390 px in dark mode with the longer
Spanish heading. Setting `data-ui-motion="reduce"` on the parent at 240 px settled
all three words at full opacity and the curve at 70 px for every effect.

For wave, both languages ran at both widths in both color schemes. With system reduced
motion enabled, the curve stayed at 70 px and all words stayed visible at both positions.
Each case exposed one heading with the full name, fit the viewport and let Tab reach the
following text input. In a separate fixture with a button instead, Chromium focused the
button and WebKit left focus on the body with its default keyboard settings.

These observations cover desktop browser engines and CSS playback. They leave screen
reader output, physical device timing and framework runtime behavior open.

## React heading playback at `cf1331efc`

Chromium, Firefox and WebKit rendered React ViewProgress and SplitText from workspace source
with the packed React and core styles. The fixture used a 390 px dark viewport with Spanish
text and a 1280 px light viewport with English text. Both were 800 px tall.

Across all seven heading effects in each configuration, scrolling from 240 to 660 px
flattened the top radius from 83.75 to 20 px. Scrolling back restored the radius and all
three word opacities to two decimal places. Pausing motion settled the radius at 70 px and
all words at full opacity. With system reduced motion on, both positions stayed static and
Tab reached the following input. These were desktop engines with resized viewports.
