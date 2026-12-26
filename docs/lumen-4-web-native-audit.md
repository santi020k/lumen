# Lumen 4 web-to-native audit

This audit covers every entry in `lumenComponentNames` from `packages/core/src/components.ts`.
Native counterparts are checked against `registry/native-components.json`; they share a semantic
role, not identical props or DOM behavior. Native component documentation records exact APIs and
supported Apple form factors. Wear and WidgetKit intentionally use separate, smaller catalogs.

## Dispositions

- **Counterpart:** a shared native contract exists in React Native, SwiftUI and Compose.
- **Composition:** existing native primitives cover the role without a shared catalog contract.
  Product state, slots and interaction still need implementation.
- **Platform / host:** use native layout, accessibility, navigation or OS integration; the application
  owns permissions, requests, persistence and routing. These boundaries are not parity promises.
- **Gap:** a library contract or documented reusable recipe is absent. React Native rich-text
  editing remains deferred by the user; its plain model and limited SwiftUI/Compose subset do not
  close that gap.

The 295 reviewed web entries include 145 counterparts, 70 compositions,
76 platform/host boundaries and 4 gaps. The 23 counterparts added in Lumen 4 and the nine AI
counterparts, ten everyday counterparts, eleven workflow counterparts and eight utility counterparts added in Lumen 6 have dedicated native contracts, controlled examples and focused
behavior checks. Full catalog captures and combined
validation are tracked in [the completion plan](archive/native-catalog-parity-plan.md); this source audit
alone does not qualify a release. MultiSelect and RangeSlider remain additional shared contracts.

For controlled Rating, Stepper and Timeline compositions, start with the
[native progression recipes](native-progression-recipes.md), which link the complete examples in
all three adapters. Table and hierarchical selection now also have public counterparts; remaining
product-specific behavior belongs in consumers.

## Verification boundaries

Native contracts share semantic roles and controlled ownership, with exact platform APIs documented
in [the native parity guides](native-components.md#catalog-parity-completion-guides). Host navigation,
networking, persistence, coordinate measurement and business rules remain application concerns.
Physical VoiceOver/TalkBack, React Native device runs and consumer/release qualification remain
separate from local model, emulator, simulator and rendered browser checks. No package publication
or store update is implied by this audit.

## Complete catalog

| Web entry             | Disposition     | Native contract or pending boundary                                                                                                                                   |
| --------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Accordion`           | Counterpart     | `accordion`; host owns section content and, when controlled, the expanded set.                                                                                        |
| `Alert`               | Counterpart     | `alert`                                                                                                                                                               |
| `AlertDialog`         | Counterpart     | `alert-dialog`                                                                                                                                                        |
| `Agenda`              | Counterpart     | `agenda`; Grouped native event browsing; host owns formatted dates and availability.                                                                                  |
| `AppHeader`           | Platform / host | Native navigation bar or toolbar; host owns the title, status, actions and sidebar trigger.                                                                           |
| `AspectRatio`         | Platform / host | Native layout constraints, stacks, grids and safe-area containers.                                                                                                    |
| `Attachment`          | Counterpart     | `attachment`; host owns files, uploads and opening them.                                                                                                              |
| `AttachmentList`      | Counterpart     | `attachment-list`; host owns the rows.                                                                                                                                |
| `AttachmentPreview`   | Platform / host | Platform document/media viewer and picker; host owns permissions, upload, retry and file URLs.                                                                        |
| `Autocomplete`        | Counterpart     | `autocomplete`                                                                                                                                                        |
| `Avatar`              | Counterpart     | `avatar`                                                                                                                                                              |
| `Backdrop`            | Counterpart     | `backdrop`                                                                                                                                                            |
| `BackToTop`           | Platform / host | OS navigation, URL opening and named native scroll targets. SwiftUI also exports LumenLink.                                                                           |
| `Badge`               | Counterpart     | `badge`                                                                                                                                                               |
| `Banner`              | Counterpart     | `banner` supports optional actions and dismissal.                                                                                                                     |
| `BarChart`            | Counterpart     | `bar-chart`                                                                                                                                                           |
| `Breadcrumb`          | Counterpart     | `breadcrumb`; Stable ancestor IDs and current-page semantics; host owns routing.                                                                                      |
| `Bubble`              | Composition     | `message` draws the chat frame; no standalone Bubble export.                                                                                                          |
| `Button`              | Counterpart     | `button`                                                                                                                                                              |
| `ButtonGroup`         | Counterpart     | `button-group`                                                                                                                                                        |
| `Calendar`            | Counterpart     | `calendar`; Controlled month/day selection, bounds and event indicators.                                                                                              |
| `Callout`             | Counterpart     | `banner`                                                                                                                                                              |
| `Card`                | Counterpart     | `card`                                                                                                                                                                |
| `CardContent`         | Composition     | `card` plus host slots/state; no matching standalone export.                                                                                                          |
| `CardDescription`     | Composition     | `card` plus host slots/state; no matching standalone export.                                                                                                          |
| `CardFooter`          | Composition     | `card` plus host slots/state; no matching standalone export.                                                                                                          |
| `CardHeader`          | Composition     | `card` plus host slots/state; no matching standalone export.                                                                                                          |
| `CardTitle`           | Composition     | `card` plus host slots/state; no matching standalone export.                                                                                                          |
| `Carousel`            | Counterpart     | `carousel`; Controlled native paging with localized positions and status guards.                                                                                      |
| `CharacterCount`      | Counterpart     | `character-count`; host owns the text and the limit validation.                                                                                                       |
| `Chart`               | Composition     | `line-chart` plus host slots/state; no matching standalone export.                                                                                                    |
| `Checkbox`            | Counterpart     | `checkbox`                                                                                                                                                            |
| `CheckboxCard`        | Counterpart     | `checkbox-card`; host owns checked state and validation.                                                                                                              |
| `CheckboxGroup`       | Counterpart     | `checkbox-group`; host owns the selected values and validation.                                                                                                       |
| `Collapsible`         | Composition     | `disclosure` plus host slots/state; no matching standalone export.                                                                                                    |
| `Code`                | Platform / host | Native text and LumenTabs; host owns syntax highlighting.                                                                                                             |
| `CodeTabs`            | Platform / host | Native text and LumenTabs; host owns syntax highlighting.                                                                                                             |
| `Combobox`            | Counterpart     | `autocomplete`                                                                                                                                                        |
| `Container`           | Platform / host | Native layout constraints, stacks, grids and safe-area containers.                                                                                                    |
| `CopyButton`          | Platform / host | Application clipboard operation with a named LumenButton.                                                                                                             |
| `Command`             | Counterpart     | `command`; Controlled command filtering, active selection and host actions.                                                                                           |
| `ContextNavigation`   | Composition     | `navigation-bar` plus host slots/state; no matching standalone export.                                                                                                |
| `ContextMenu`         | Counterpart     | `menu`                                                                                                                                                                |
| `ColorPicker`         | Counterpart     | `color-picker`; Validated color drafts, channels and canonical named palette selection.                                                                               |
| `DataTable`           | Counterpart     | `data-table`; Controlled stable sorting and retained record selection.                                                                                                |
| `DatePicker`          | Counterpart     | `date-field`                                                                                                                                                          |
| `DateRangePicker`     | Counterpart     | `date-range-field`                                                                                                                                                    |
| `Dialog`              | Counterpart     | `sheet`                                                                                                                                                               |
| `DialogHeader`        | Composition     | `sheet` plus host slots/state; no matching standalone export.                                                                                                         |
| `DialogTitle`         | Composition     | `sheet` plus host slots/state; no matching standalone export.                                                                                                         |
| `DialogBody`          | Composition     | `sheet` plus host slots/state; no matching standalone export.                                                                                                         |
| `DialogFooter`        | Composition     | `sheet` plus host slots/state; no matching standalone export.                                                                                                         |
| `DialogClose`         | Composition     | `sheet` plus host slots/state; no matching standalone export.                                                                                                         |
| `DialogForm`          | Composition     | `sheet` plus a host form; the host keeps it open while it submits.                                                                                                    |
| `Direction`           | Platform / host | Native layout direction and accessibility traversal.                                                                                                                  |
| `Drawer`              | Counterpart     | `sheet`                                                                                                                                                               |
| `DropdownMenu`        | Counterpart     | `menu`                                                                                                                                                                |
| `Empty`               | Counterpart     | `empty-state`                                                                                                                                                         |
| `ErrorState`          | Counterpart     | `error-state`                                                                                                                                                         |
| `ErrorSummary`        | Counterpart     | `error-summary`; host owns validation and moves focus to the field.                                                                                                   |
| `Eyebrow`             | Composition     | `text` plus host slots/state; no matching standalone export.                                                                                                          |
| `FeatureGrid`         | Composition     | `card` or `surface` rows in a native grid with consumer-owned icons, titles and links; no matching standalone export.                                                 |
| `Field`               | Composition     | `field-group` labels one control; looks and label placement come from its container.                                                                                  |
| `FieldError`          | Composition     | `field-group` plus host slots/state; no matching standalone export.                                                                                                   |
| `FloatingBadge`       | Counterpart     | `floating-badge`; host includes the count in the anchor name.                                                                                                         |
| `Form`                | Composition     | `field-group` labels each control; a container sets the look; host owns submission.                                                                                   |
| `FormattedDate`       | Platform / host | Locale-aware platform date formatting.                                                                                                                                |
| `FormattedNumber`     | Platform / host | Locale-aware platform number, currency and unit formatting with the full currency name in the accessibility label.                                                    |
| `Graphic`             | Counterpart     | `graphic`                                                                                                                                                             |
| `HeadingAnchor`       | Platform / host | Web document permalinks; native screens use platform share and deep-link APIs.                                                                                        |
| `Hero`                | Composition     | `surface` plus `text` title and description and host actions; no matching standalone export.                                                                          |
| `HoverCard`           | Composition     | `sheet` plus host slots/state; no matching standalone export.                                                                                                         |
| `Icon`                | Counterpart     | `icon`                                                                                                                                                                |
| `Image`               | Counterpart     | `image`                                                                                                                                                               |
| `DeviceFrame`         | Platform / host | Web device demonstration shell; native hosts own preview containers and embedded content.                                                                             |
| `ImageComparison`     | Counterpart     | `image-comparison`                                                                                                                                                    |
| `MediaViewport`       | Counterpart     | `media-viewport`; Bounded controlled zoom, pan and fit with native gestures and visible actions.                                                                      |
| `MediaThumbnail`      | Counterpart     | `media-thumbnail`; Host-controlled media selection with order and loading/error presentation.                                                                         |
| `MediaFilmstrip`      | Counterpart     | `media-filmstrip`; Ordered horizontally scrolling media collection with host-formatted selected count.                                                                |
| `Illustration`        | Counterpart     | `illustration`                                                                                                                                                        |
| `InlineEdit`          | Composition     | `text-field` plus host edit, commit and cancel state.                                                                                                                 |
| `Input`               | Counterpart     | `text-field`                                                                                                                                                          |
| `InputGroup`          | Counterpart     | `input-group`; host owns the value and validation.                                                                                                                    |
| `InputOTP`            | Counterpart     | `input-otp`                                                                                                                                                           |
| `SeatMap`             | Composition     | `checkbox` plus host layout, seat status and selection limit; no matching standalone export.                                                                          |
| `InstallCommand`      | Platform / host | Native monospaced text with a named LumenButton; host owns the command and the clipboard operation.                                                                   |
| `Item`                | Counterpart     | `list-row`                                                                                                                                                            |
| `KanbanBoard`         | Counterpart     | `kanban-board`; Controlled move requests, drag and accessible alternatives; host owns persistence.                                                                    |
| `KanbanColumn`        | Counterpart     | `kanban-column`; Controlled column content, card actions and status semantics.                                                                                        |
| `Kbd`                 | Platform / host | Platform shortcut and menu APIs; LumenMenu covers contextual actions.                                                                                                 |
| `Label`               | Composition     | `text` plus host slots/state; no matching standalone export.                                                                                                          |
| `Link`                | Platform / host | OS navigation, URL opening and named native scroll targets. SwiftUI also exports LumenLink.                                                                           |
| `LineChart`           | Counterpart     | `line-chart`                                                                                                                                                          |
| `ListBox`             | Counterpart     | `list-box`; host owns the options and the selected values.                                                                                                            |
| `LoadMore`            | Composition     | `button` plus native lazy-list paging (SwiftUI `onAppear`, Compose `LazyListState`, React Native `onEndReached`) with consumer-owned fetching and announcements.      |
| `Marker`              | Composition     | `badge` plus host slots/state; no matching standalone export.                                                                                                         |
| `Menubar`             | Platform / host | Platform shortcut and menu APIs; LumenMenu covers contextual actions.                                                                                                 |
| `Message`             | Counterpart     | `message`; host owns message content, avatars and conversation state.                                                                                                 |
| `MessageScroller`     | Platform / host | Native scrolling/lazy-list containers with stable record identities.                                                                                                  |
| `NativeSelect`        | Counterpart     | `picker`                                                                                                                                                              |
| `NavigationMenu`      | Composition     | `navigation-bar` plus host slots/state; no matching standalone export.                                                                                                |
| `AmountField`         | Platform / host | Native text fields retain application-owned exact decimal or minor-unit draft contracts. The web formatter does not establish native parity.                          |
| `NumberField`         | Counterpart     | `number-field`                                                                                                                                                        |
| `PageHeader`          | Composition     | `section-header` plus host eyebrow, description and leading tile; native screens usually title through platform navigation.                                           |
| `PageNav`             | Platform / host | Previous and next series links; native navigation stacks own adjacent-screen movement.                                                                                |
| `Pagination`          | Platform / host | Application paging/request state with named LumenButton actions.                                                                                                      |
| `PasswordField`       | Counterpart     | `password-field`                                                                                                                                                      |
| `PhoneInput`          | Counterpart     | `phone-input`                                                                                                                                                         |
| `PieChart`            | Counterpart     | `pie-chart`                                                                                                                                                           |
| `Pill`                | Counterpart     | `chip`                                                                                                                                                                |
| `Popover`             | Counterpart     | `popover`; host owns open state and panel content.                                                                                                                    |
| `Progress`            | Counterpart     | `progress`                                                                                                                                                            |
| `Prose`               | Composition     | `text` plus host slots/state; no matching standalone export.                                                                                                          |
| `RadioCard`           | Counterpart     | `radio-card`; host owns the selected value.                                                                                                                           |
| `RadioGroup`          | Counterpart     | `radio-group`                                                                                                                                                         |
| `ReorderableList`     | Composition     | `list-row` plus native list move and drag APIs (SwiftUI `onMove`, Compose drag modifiers, React Native gesture handlers) with consumer-owned order and announcements. |
| `Resizable`           | Platform / host | Native split-view/pane layout; Compose includes adaptive list/detail scaffolds.                                                                                       |
| `RichTextEditor`      | Gap             | React Native rich editing explicitly deferred; no new native editor dependency. SwiftUI/Compose inline formatting is a limited subset.                                |
| `RouteProgress`       | Platform / host | Native navigation stacks show their own transition progress; no standalone native export.                                                                             |
| `ScrollArea`          | Platform / host | Native scrolling/lazy-list containers with stable record identities.                                                                                                  |
| `ScrollProgress`      | Platform / host | Native pinned headers, overlays and scroll observation.                                                                                                               |
| `Schedule`            | Counterpart     | `schedule`; Timed native day columns and controlled move requests.                                                                                                    |
| `SearchDialog`        | Composition     | `command` in a `sheet`; the host owns search results and routing.                                                                                                     |
| `SearchDialogTrigger` | Composition     | `search-field` or `button` that opens the host search sheet.                                                                                                          |
| `SearchField`         | Counterpart     | `search-field`                                                                                                                                                        |
| `SectionHeader`       | Counterpart     | `section-header`                                                                                                                                                      |
| `Select`              | Counterpart     | `picker`                                                                                                                                                              |
| `SelectionBar`        | Counterpart     | `selection-bar`; host owns selection and placement above the safe area.                                                                                               |
| `Separator`           | Counterpart     | `divider`                                                                                                                                                             |
| `SettingsRow`         | Counterpart     | `settings-row`; web associates the label and description with the control through `controlId`.                                                                        |
| `Sheet`               | Counterpart     | `sheet`                                                                                                                                                               |
| `Sidebar`             | Composition     | `navigation-bar` plus host slots/state; no matching standalone export. The web sheet collapse mode stays web-only; native hosts use adaptive navigation.              |
| `SidebarItem`         | Composition     | `list-row` inside host navigation with selected and disabled state; no matching standalone export.                                                                    |
| `SidebarTrigger`      | Platform / host | Web-only popover trigger for a sheet Sidebar. Native apps use NavigationSplitView, the Compose adaptive navigation scaffold or a React Native drawer.                 |
| `SiteFooter`          | Platform / host | Web website footer landmark; native apps own settings, legal and about screens.                                                                                       |
| `SiteFooterGroup`     | Platform / host | Web footer link group inside `SiteFooter`; native apps own settings, legal and about screens.                                                                         |
| `SiteHeader`          | Platform / host | Web website header with collapsible navigation; native apps use platform navigation chrome.                                                                           |
| `Skeleton`            | Counterpart     | `skeleton`                                                                                                                                                            |
| `SkipLink`            | Platform / host | Native layout direction and accessibility traversal.                                                                                                                  |
| `Slider`              | Counterpart     | `slider`                                                                                                                                                              |
| `Sparkline`           | Counterpart     | `sparkline`                                                                                                                                                           |
| `Spinner`             | Counterpart     | `spinner`                                                                                                                                                             |
| `StatusDot`           | Counterpart     | `status-dot`; meaning stays in nearby text or the label.                                                                                                              |
| `SwipeCard`           | Platform / host | React Native exports `LumenSwipeCard` with PanResponder gestures, accessibility actions, and visible buttons; SwiftUI and Compose use platform gestures.              |
| `Switch`              | Counterpart     | `toggle`                                                                                                                                                              |
| `Table`               | Counterpart     | `table`; Named native records or contained horizontal columns; host formats cells.                                                                                    |
| `Tabs`                | Counterpart     | `tabs`                                                                                                                                                                |
| `TagGroup`            | Counterpart     | `tag-group`; host owns the tags and removes them.                                                                                                                     |
| `Terminal`            | Platform / host | Web terminal window for shell sessions; native hosts render monospaced text and own copy operations.                                                                  |
| `Textarea`            | Counterpart     | `textarea`                                                                                                                                                            |
| `ThemeBuilder`        | Platform / host | Development token authoring; canonical native token generation.                                                                                                       |
| `ThemeToggle`         | Counterpart     | `theme-toggle`; host applies the light or dark scheme.                                                                                                                |
| `TimeField`           | Counterpart     | `time-field`                                                                                                                                                          |
| `Toast`               | Counterpart     | `toast`                                                                                                                                                               |
| `ToastViewport`       | Counterpart     | `toast-viewport`; host shows toasts through its queue.                                                                                                                |
| `Toggle`              | Counterpart     | `toggle-button`; native `toggle` is the switch that matches web `Switch`.                                                                                             |
| `ToggleGroup`         | Counterpart     | `toggle-group`; host owns the pressed values.                                                                                                                         |
| `Tooltip`             | Counterpart     | `tooltip`; Controlled accessible help with native dismissal.                                                                                                          |
| `Tree`                | Counterpart     | `tree`; Controlled expansion/selection and stable node IDs.                                                                                                           |
| `TreeGrid`            | Counterpart     | `tree-grid`; Controlled hierarchical records and retained host state.                                                                                                 |
| `Typography`          | Counterpart     | `text`                                                                                                                                                                |
| `VirtualList`         | Platform / host | Native scrolling/lazy-list containers with stable record identities.                                                                                                  |
| `LanguageToggle`      | Counterpart     | `language-toggle`; host applies the chosen locale.                                                                                                                    |
| `Particles`           | Composition     | `graphic` plus host slots/state; no matching standalone export.                                                                                                       |
| `DotChart`            | Composition     | `bar-chart` with one count per group. Native charts do not draw individual dots.                                                                                      |
| `DotBorder`           | Platform / host | Web hover and focus perimeter effect. Native focus indicators stay platform-owned.                                                                                    |
| `DotBurst`            | Platform / host | Web canvas spray on activation. Native press feedback stays platform-owned.                                                                                           |
| `DotConstellation`    | Composition     | `button` rows plus host links and routing. The connected-dot map stays web-only.                                                                                      |
| `DotDrawing`          | Gap             | Web pointer and keyboard sketch input with SVG path export. No native drawing contract.                                                                               |
| `DotScroll`           | Platform / host | Web scroll-driven outline morph. Native scroll effects remain adapter-owned.                                                                                          |
| `DotCounter`          | Composition     | `dot-shape` with host-formatted number text flows to each new value. No matching standalone export.                                                                   |
| `DotDissolve`         | Platform / host | Web hover and focus scatter effect. Native rendering uses platform drawing APIs.                                                                                      |
| `DotMagnet`           | Platform / host | Web pointer-driven lettering effect. Native rendering uses platform drawing APIs.                                                                                     |
| `DotPageTransition`   | Platform / host | Web page-title transition. Native navigation stacks own screen transitions.                                                                                           |
| `DotPoster`           | Platform / host | Web seeded canvas artwork. Native apps show the picture with `graphic`.                                                                                               |
| `DotReadingProgress`  | Composition     | `progress` with host-observed reading position. No matching standalone export.                                                                                        |
| `DotReveal`           | Platform / host | Web content reveal motion. Native transitions remain adapter-owned.                                                                                                   |
| `DotScramble`         | Composition     | `dot-shape` draws the resolved word. The letter shuffle stays web-only.                                                                                               |
| `DotTicker`           | Platform / host | Web looping dotted text like `Marquee`. Native hosts own continuous-motion containers.                                                                                |
| `DotTypography`       | Composition     | `dot-shape` draws short text in dots. Responsive multiline headings stay web-only.                                                                                    |
| `DotScene`            | Platform / host | Web layered particle canvas. Native rendering uses platform drawing APIs.                                                                                             |
| `DotSequence`         | Composition     | `dot-shape` flows between host-chosen words and marks. Image steps stay web-only.                                                                                     |
| `DotGeometry`         | Platform / host | Web projected 3D canvas. Native rendering uses platform drawing APIs.                                                                                                 |
| `DotAudio`            | Platform / host | Web audio-level canvas. Native apps own audio capture and metering.                                                                                                   |
| `DotPhysics`          | Platform / host | Web pointer-force simulation. Native rendering uses platform drawing APIs.                                                                                            |
| `DotIllustration`     | Platform / host | Web dotted artwork. Native apps show the picture with `graphic` or `illustration`.                                                                                    |
| `DotGradient`         | Platform / host | Web moving gradient canvas. Native rendering uses platform drawing APIs.                                                                                              |
| `DotSignature`        | Gap             | Web handwriting capture in dots. No native signature or drawing contract.                                                                                             |
| `AnimationTimeline`   | Platform / host | Web motion-authoring control for the dot studio. Native editors remain app-owned.                                                                                     |
| `KeyframeEditor`      | Platform / host | Web motion-authoring control for the dot studio. Native editors remain app-owned.                                                                                     |
| `GradientEditor`      | Composition     | `color-picker` for each stop plus a host stop list and preview. No matching standalone export.                                                                        |
| `CanvasToolbar`       | Composition     | `toolbar` with host canvas actions and state. No matching standalone export.                                                                                          |
| `PresetGallery`       | Composition     | `radio-card` choices plus host filtering and previews. No matching standalone export.                                                                                 |
| `DotSpectrum`         | Platform / host | Web theme-colored ribbon canvas. Native rendering uses platform drawing APIs.                                                                                         |
| `DotTrail`            | Platform / host | Web SVG path trace. Native rendering uses platform drawing APIs.                                                                                                      |
| `DotTransition`       | Platform / host | Web content-update reveal. Native transitions remain adapter-owned.                                                                                                   |
| `DotCursor`           | Platform / host | Web mouse and pen trail. Native apps own pointer effects.                                                                                                             |
| `DotField`            | Counterpart     | `dot-field`; same lattice, calm area and press ripple in the native view.                                                                                             |
| `DotFlow`             | Composition     | `list-row` for each incoming and outgoing amount. The app groups the rows by direction.                                                                               |
| `DotGlobe`            | Platform / host | Web and Dioxus canvas; native maps remain app-owned.                                                                                                                  |
| `DotImage`            | Platform / host | Web and Dioxus canvas artwork; native apps show the picture with `graphic`.                                                                                           |
| `DotMorph`            | Composition     | `dot-shape` flows between host-supplied vector marks. No matching standalone export.                                                                                  |
| `DotProgress`         | Composition     | `progress` with the same amounts; no matching standalone export.                                                                                                      |
| `DotShape`            | Counterpart     | `dot-shape`; short text or a vector mark drawn in dots.                                                                                                               |
| `DotStatus`           | Counterpart     | `dot-status`; same patterns, check and cross.                                                                                                                         |
| `DotSurface`          | Counterpart     | `dot-surface`; host supplies the content, status and label.                                                                                                           |
| `DotText`             | Composition     | `dot-shape` draws the word as one labeled image. Native output is not selectable text.                                                                                |
| `DotVeil`             | Composition     | `surface` and `button` plus host open state and hidden content; no matching standalone export.                                                                        |
| `VoiceRecorder`       | Platform / host | Platform audio recording. Host owns microphone permission, encoding, trimming and upload.                                                                             |
| `DotWave`             | Platform / host | Web and Dioxus player; native apps use their platform media player.                                                                                                   |
| `MotionToggle`        | Platform / host | Page-wide web preference; native apps follow the system reduced-motion setting.                                                                                       |
| `ChoiceList`          | Counterpart     | `choice-list`; rows of checkbox or radio cards; host owns selection.                                                                                                  |
| `FieldGroup`          | Counterpart     | `field-set` (`LumenFieldSet`); the native `field-group` is the label around one field.                                                                                |
| `FormActions`         | Counterpart     | `form-actions`; host places the bar at the bottom edge.                                                                                                               |
| `FormSection`         | Counterpart     | `form-section`; two columns from 640 units wide.                                                                                                                      |
| `AnimatedNumber`      | Counterpart     | `animated-number`; host supplies the final value and format.                                                                                                          |
| `RevealGroup`         | Composition     | `surface` plus host slots/state; no matching standalone export.                                                                                                       |
| `ScrollReveal`        | Composition     | `surface` plus host slots/state; no matching standalone export.                                                                                                       |
| `SplitText`           | Platform / host | Web DOM span splitting for reveal motion; native text animation remains adapter-owned.                                                                                |
| `Stat`                | Counterpart     | `stat`                                                                                                                                                                |
| `StatDescription`     | Composition     | `stat` plus host slots/state; no matching standalone export.                                                                                                          |
| `StatGroup`           | Counterpart     | `stat-group`; host owns the stats.                                                                                                                                    |
| `StatIcon`            | Composition     | `stat` plus host slots/state; no matching standalone export.                                                                                                          |
| `StatLabel`           | Composition     | `stat` plus host slots/state; no matching standalone export.                                                                                                          |
| `StatTrend`           | Composition     | `stat` plus host slots/state; no matching standalone export.                                                                                                          |
| `StatValue`           | Composition     | `stat` plus host slots/state; no matching standalone export.                                                                                                          |
| `Stack`               | Platform / host | Native layout constraints, stacks, grids and safe-area containers.                                                                                                    |
| `Meter`               | Counterpart     | `gauge`                                                                                                                                                               |
| `Note`                | Counterpart     | `banner`                                                                                                                                                              |
| `Rating`              | Counterpart     | `rating`; Whole-number controlled selection with localized option labels.                                                                                             |
| `Timeline`            | Counterpart     | `timeline`; Host-owned chronological content with explicit terminal connectors.                                                                                       |
| `Timer`               | Counterpart     | `timer`; host owns the target or start instant; native background scheduling stays platform-owned.                                                                    |
| `AnimatedLogo`        | Composition     | `graphic` plus host slots/state; no matching standalone export.                                                                                                       |
| `AnimatedPortrait`    | Composition     | `image` plus host slots/state; no matching standalone export.                                                                                                         |
| `ButtonLink`          | Composition     | `button` plus host slots/state; no matching standalone export.                                                                                                        |
| `CoverImage`          | Composition     | `image` plus host slots/state; no matching standalone export.                                                                                                         |
| `GradientDivider`     | Composition     | `divider` plus host slots/state; no matching standalone export.                                                                                                       |
| `Stepper`             | Counterpart     | `stepper`; Host-owned progress with localized state and invalid-ID guards.                                                                                            |
| `Steps`               | Counterpart     | `steps`; host owns titles and bodies.                                                                                                                                 |
| `FileUpload`          | Platform / host | Platform document/media viewer and picker; host owns permissions, upload, retry and file URLs.                                                                        |
| `Tour`                | Counterpart     | `tour`; Controlled guidance using measured host targets and recovery for missing targets.                                                                             |
| `Anchor`              | Platform / host | OS navigation, URL opening and named native scroll targets. SwiftUI also exports LumenLink.                                                                           |
| `Segmented`           | Counterpart     | `segmented-control`                                                                                                                                                   |
| `Toolbar`             | Counterpart     | `toolbar`; host supplies the controls and their state.                                                                                                                |
| `Descriptions`        | Counterpart     | `descriptions`; host formats the values.                                                                                                                              |
| `DescriptionItem`     | Composition     | `text` plus host slots/state; no matching standalone export.                                                                                                          |
| `DescriptionTerm`     | Composition     | `text` plus host slots/state; no matching standalone export.                                                                                                          |
| `DescriptionDetail`   | Composition     | `text` plus host slots/state; no matching standalone export.                                                                                                          |
| `Popconfirm`          | Counterpart     | `alert-dialog`                                                                                                                                                        |
| `Transfer`            | Counterpart     | `transfer`; Controlled source/target selections retaining hidden host values.                                                                                         |
| `Cascader`            | Counterpart     | `cascader`; Controlled destination paths with native branch browsing.                                                                                                 |
| `TreeSelect`          | Counterpart     | `tree-select`; Controlled tree expansion and destination selection.                                                                                                   |
| `Mentions`            | Counterpart     | `mentions`; Controlled suggestion insertion and composition guards; Apple text editor on iOS/visionOS.                                                                |
| `QRCode`              | Counterpart     | `qr-code`; Offline Unicode encoding with independently decoded rendered output.                                                                                       |
| `Watermark`           | Platform / host | Native overlay drawing; host owns content and privacy.                                                                                                                |
| `Affix`               | Platform / host | Native pinned headers, overlays and scroll observation.                                                                                                               |
| `SpeedDial`           | Counterpart     | `speed-dial`; host runs the chosen action.                                                                                                                            |
| `Grid`                | Platform / host | Native layout constraints, stacks, grids and safe-area containers.                                                                                                    |
| `ScatterChart`        | Counterpart     | `scatter-chart`                                                                                                                                                       |
| `Heatmap`             | Counterpart     | `heatmap`                                                                                                                                                             |
| `RangeChart`          | Counterpart     | `range-chart`                                                                                                                                                         |
| `ComboChart`          | Counterpart     | `combo-chart`                                                                                                                                                         |
| `VisuallyHidden`      | Platform / host | Native layout direction and accessibility traversal.                                                                                                                  |
| `CalendarHeatmap`     | Counterpart     | `calendar-heatmap`                                                                                                                                                    |
| `FunnelChart`         | Counterpart     | `funnel-chart`                                                                                                                                                        |
| `BoxPlot`             | Counterpart     | `box-plot`                                                                                                                                                            |
| `BulletChart`         | Counterpart     | `bullet-chart`                                                                                                                                                        |
| `LollipopChart`       | Counterpart     | `lollipop-chart`                                                                                                                                                      |
| `DumbbellChart`       | Counterpart     | `dumbbell-chart`                                                                                                                                                      |
| `Histogram`           | Counterpart     | `histogram`                                                                                                                                                           |
| `WaterfallChart`      | Counterpart     | `waterfall-chart`                                                                                                                                                     |
| `ChangeSummary`       | Counterpart     | `change-summary`; host decides what changed and the summary text.                                                                                                     |
| `FilterBar`           | Counterpart     | `filter-bar`; host owns the filter controls, values and result text.                                                                                                  |
| `ChartMotion`         | Platform / host | Web SVG interpolation; native chart animation remains adapter-owned.                                                                                                  |
| `Thread`              | Platform / host | Web line between measured elements. Native hosts own coordinate measurement and overlay drawing.                                                                      |
| `MotionGroup`         | Platform / host | Web keyed DOM geometry; native layout transitions remain adapter-owned.                                                                                               |
| `VisualEffect`        | Platform / host | Web CSS and pointer effects; native rendering uses platform drawing APIs.                                                                                             |
| `ApprovalCard`        | Counterpart     | `approval-card`; host owns the request, authorization and decision state.                                                                                             |
| `PromptComposer`      | Counterpart     | `prompt-composer`; host owns the prompt text, submission, stop and transport state.                                                                                   |
| `SourceCitation`      | Counterpart     | `source-citation`; opens safe http and https links through the OS; host owns citation metadata.                                                                       |
| `Marquee`             | Platform / host | Web CSS loop whose duplicate set is `aria-hidden` and `inert`, with a native pause control; native hosts own continuous-motion containers.                            |
| `ShareLinks`          | Composition     | `share-button` plus host-built share targets and copy feedback; native share sheets stay platform-owned.                                                              |
| `Testimonial`         | Composition     | `surface` plus `avatar` and consumer-owned quote and attribution.                                                                                                     |
| `TestimonialGroup`    | Composition     | `surface` grid of testimonials; consumer-owned layout and ordering.                                                                                                   |
| `TextRoll`            | Platform / host | Web CSS glyph roll for hover and focus motion; native text animation remains adapter-owned.                                                                           |
| `Parallax`            | Platform / host | Web CSS scroll-driven drift on a view timeline; native scroll effects remain adapter-owned.                                                                           |
| `ViewProgress`        | Platform / host | Web CSS scroll-driven progress property; native scroll observation remains adapter-owned.                                                                             |
| `StreamMessage`       | Counterpart     | `stream-message`; host owns streamed text, status labels, actions and sources.                                                                                        |
| `ToolActivity`        | Counterpart     | `tool-activity`; host owns tool execution, status labels and results.                                                                                                 |
| `WorldMap`            | Gap             | Web-only SVG visualization; native map renderers are not implemented. Consumers own travel data and routing.                                                          |
| `SecretValue`         | Counterpart     | `secret-value`; host loads the value and owns secure storage.                                                                                                         |
| `Reasoning`           | Counterpart     | `reasoning`; host owns reasoning text and stream status.                                                                                                              |
| `MessageActions`      | Counterpart     | `message-actions`; host owns retry, rating persistence and, on React Native, the clipboard.                                                                           |
| `PromptSuggestions`   | Counterpart     | `prompt-suggestions`; host fills and submits its own composer.                                                                                                        |
| `WorkspacePanel`      | Composition     | `card` groups a title, actions and body in `LumenWorkspacePanel`. A separate catalog contract awaits device captures.                                                 |
