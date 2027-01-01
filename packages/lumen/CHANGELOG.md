# @santi020k/lumen

## 7.3.0

### Minor Changes

- The React desktop notebook starter coordinates saves across windows with an IndexedDB revision counter and falls back to Web Locks when IndexedDB is absent. A conflicting save keeps your draft available to copy, and a failed write can be retried without retyping.

### Patch Changes

- Long translated labels wrap inside adaptive overlay triggers on narrow screens, including when readers enlarge the text.

## 7.2.0

### Minor Changes

- Customize Button motion timing, direction and colors with CSS variables and preview combinations in the docs mixer.

- Combine rotating borders, shine and moving icons on any Button variant, with TextRoll for an animated label.

- Coordinate fields and actions with five form presets and shared density settings. Compose responsive rows and labelled fields with the Astro and React form-controls entry points.

- Add Orbit, Shine and Launch button variants with a traveling border, a diagonal highlight and a moving icon on hover or keyboard focus.

- Add wave and iris Button fills for pointer hover and keyboard focus, with a static color change for reduced motion.

- Add soft, dashed and raised Button variants and an optional pill shape across Astro, React, Web Components and Dioxus.

- Adapt native banners and statistics to larger text, handle pasted international phone numbers and share Spanish phone labels. Improve wearable progress and status readability.

- Add a multi-step React form recipe with optional local drafts, navigation protection and retry after a failed request.

- Add a React workspace recipe with keyboard resizing, saved layouts and collapsible details that preserve edits.

- Add a tablet navigation rail to the dashboard recipe and generate missing Tauri window icons in the desktop starter.

- Add scroll-driven section curves to ViewProgress and seven heading effects to SplitText. Show one-time reveals immediately after fast scrolling and anchor jumps.

- Add segmented progress and rounded avatars across native and web components, animate native step changes with reduced motion support, and add a status dot to GPUI CE badges.

- Add ten opt-in motion scenes for scrolling, previews, media, introductions and decorative effects.

- Add visual upgrade comparisons, Button API guidance, responsive overlay placement and editable React records.

- Animate expanding panels, interrupted list moves and control feedback across adapters. Web disclosures now resize by default in supporting browsers. Motion preferences apply during active transitions.

- Compare photos by dragging, fine-tune adjustments and browse scored thumbnails in SwiftUI and Compose. Add zoom shortcuts, composition guides, editing palettes and resizable gauges.

- Create six working React applications with local data and settings starters for React Native, SwiftUI and Compose.

- Inspect components, preview upgrades, import themes, find unused code and apply safe integration fixes from the CLI.

- Keep the app language in Compose sheets and dialogs. Set line chart bounds, point colors and slider colors in Compose and SwiftUI.

- Round existing section edges without changing spacing, combine link transitions with reveals, let presses pass through SplitText masks and trigger a DotField ripple from a button.

- Show capped badge counts, numbered steps and before-and-after changes in ArkUI. Find all three components in the HarmonyOS playground and MCP catalog.

### Patch Changes

- Apply the commerce starter’s free standard shipping threshold at checkout and release unused image previews in the AI starter.

- Keep the unfiltered records view when sharing a link. Use resolvable Astro imports in component inspection results.

- Clear stale values when a filter field changes, flag filters that cannot be shared by link, and reject oversized checkout emails before validation.

- On Android, round slider halfway values up and restore scrolling tab labels. Distinguish disabled toggles and clarify SwiftUI radio indicators and tile layouts.

- Share ButtonLink presets and common action groups across Astro and React. React ButtonLink now supports showArrow and newTab.

- Reuse shared button sizes and variants in Astro and React starters and refresh their MCP examples.

- Improve visual hierarchy across trees, lists, schedules and review panels. Clarify ratings, meters and filters, and give maps more space on small screens.

- Make table headers, totals, sorted columns, and selected rows easier to scan. Align expanded details and loading placeholders, and give narrow tables more room for values.

- Use shared form presets and labelled controls in Astro and React recipes and starter apps.

- Refresh web chart headings, legends, value panels and data disclosures, and give stat cards and sparkline endpoints clearer emphasis.

- Keep row labels visible when scrolling wide chart and heatmap tables. Tap to inspect line charts without selecting points during a swipe, and use Left Arrow to start at the last point.

- Respect reduced motion on portraits and cover images, improve feedback on form controls and keep dashboard figures aligned on narrow screens.

- Use TypeScript 7.1.2 to check new Vite, desktop and Expo projects. Keep TypeScript 6 available for Expo SDK 58.

- Keep newer profile edits during saves in the native settings starters, restore small SwiftUI drafts with the scene and protect notebook saves from stale windows.

- Keep customer records visible in resizable workspace panels and prevent the finance starter from overflowing after a narrow resize in WebKit.

- Preserve opted-in draft answers when the page hides during a pending form submission so a failed send can be retried.

- Improve step marker contrast and motion, mirror navigation and counts in right-to-left layouts, and respect menu density in Cascader, Mentions and TreeSelect. GPUI trees now mirror keyboard navigation. ArkUI steps wrap long labels.

- Keep anchored dialogs within short windows when neither side of the trigger has room.

- Keep conditional Astro runtime mounts intact when running `lumen doctor --fix`.

- Keep dashboard search drafts and keyboard focus when resizing between the phone sheet, rail and full sidebar.

- Polish modal transitions, glass lighting and title icons. Fade scroll edges in dialogs with persistent actions.

- Protect saved notes during recovery, keep keyboard focus after removing items, and fix team invitations, local dates and typing shortcuts in the React starters.

- Refine dialog surfaces and backdrops, make actions easier to reach on phones and support optional title icons for prompts.

- Resolve sibling TypeScript modules when installing React recipes such as recoverable-form in Next.js projects.

- Restore unsaved Compose profile edits after activity recreation and explain setup and local storage in generated native settings projects.

- Skip unrelated suggestions when a `lumen add` query is shorter than three characters.

- Updated dependency: @santi020k/lumen-core@7.2.0

## 7.1.0

### Minor Changes

- Add `DotField`, a lattice of dots that breathes, thins out behind text and answers the pointer. Use `backdrop` to place it behind a section you already have. `Particles` keeps working and is now deprecated in favor of `DotField`; `lumen doctor` lists its imports, elements and stylesheets as a `deprecated-particles` notice.

- Add DotBorder, DotBurst, DotConstellation, DotDrawing, DotScroll, DotSpectrum, DotTrail and DotTransition for interactive dot scenes and action feedback.

- Add an optional dotted fill to Skeleton. Use `pattern="dots"` in Astro, React, Elements and React Native, `SkeletonPattern::Dots` in Dioxus, `.dots` in SwiftUI or `LumenSkeletonPattern.Dots` in Compose and ArkUI. The default stays solid. Both fills share the same sizing, motion and accessibility behavior.

- Add DotText for ordered letter reveals, DotMorph for changing SVG marks and DotCursor for local mouse and pen trails. DotField now accepts a speed multiplier from 0.25 to 2.

- Add Living Icons with five action presets, a download progress ring and transitions between selected catalog icons.

- Add particle scenes, 3D geometry, audio visualization, signatures and reusable timeline, gradient and preset editors.

- Add two form recipes for Astro, React and Elements. `lumen add question-form` installs a form that asks one question at a time, and `lumen add sentence-form` one that reads as sentences with the fields inline.

- Add Soft and Inset field styles to SwiftUI, Compose, ArkUI and both GPUI editions. Include the new cases in exhaustive field style switches and use the updated native examples in the component catalog.

- Add ten dot components for typography, title transitions, posters, preview effects and reading progress.

- Add the Dots theme in light and dark. Import `styles/themes/dots.css` and set `data-lumen-preset="dots"` for orange actions, pill controls, halftone cards and dotted progress. Native adapters share the colors and Geist typography. Pair the theme with DotStatus and DotProgress for live feedback.

- Add the opt-in `liquid` property to Button, Tabs, Progress and DotTransition for waves at the press location, a stretching tab indicator, a rising water level and a flowing reveal. All four respect reduced motion.

- Add touch feedback to dots, reusable SVG icon previews and larger touch targets for segmented controls and sliders.

- Add VoiceRecorder for short voice notes. Record, pause, preview with DotWave, trim the audio and include the WAV file in a form or chat attachment.

- Accept `animated="assemble"` on `WorldMap` to gather a dotted map from loose dots when it scrolls into view and send a ripple from a selected country. The type of `animated` is now `boolean | 'assemble'`. A TypeScript wrapper that reads the prop as `boolean` needs the wider type.

- Bring the form looks to SwiftUI, Compose, React Native and HarmonyOS. Fields take the `outline`, `filled`, `underline` and `quiet` looks with the label on top, inside or at the start. `LumenFieldSet`, `LumenFormSection`, `LumenFormActions` and `LumenChoiceList` lay out longer forms, and selection cards gain the `tile` and `chip` variants. Exhaustive switches over `LumenSelectionCardVariant` in Swift and Kotlin need the two new cases.

- Add `LumenDotField`, `LumenDotSurface`, `LumenDotStatus` and `LumenDotShape` for React Native, SwiftUI, Compose and the ArkUI pilot, with the same lattice, timing and colors as the web components. They stop off screen and, except on ArkUI, follow the system's reduced-motion setting; ArkUI holds still unless you pass `reducedMotion: false`. The shared math is exported from `@santi020k/lumen-core/dot-model`.

- Check rules that involve more than one field, and write validation messages in the page's language. React `Form` and `DialogForm` accept `validate`; Astro and Elements use `setLumenFormValidator(form, validator)`. Its errors show with the native ones and leave once any edit fixes them. `createLumenSchemaValidator(schema)` makes a validator from a Zod, Valibot or ArkType schema.

  `resolveLumenValidationMessages(locale)` has texts for native constraints in five languages. Pass them to `Form messages` in Astro and React, or write `data-error-*` attributes on any enhanced form. `{min}`, `{max}`, `{minlength}`, `{maxlength}` and `{step}` in a message are replaced by the control's own limits.

  Errors returned as `{ fields: [...] }` without `form` now show. They were read as no errors, so a rejected submission looked saved. `form` can also be a single message.

  In Astro and Elements, a `DialogForm` error returned by field name now links to its field and focuses it, as React does. Focus goes to the ErrorSummary when there is a form-level message, which only the summary shows.

  A `DialogForm` lists each `lumen-*` control once in its ErrorSummary, also when the form has no `data-ui-form`.

  In Elements, an error a form returns for a `lumen-*` control also marks the element, so `lumen-input-group` shows it on its frame.

- Add `SeatMap`, which lets people choose seats in rows, around a stage, in a cabin or at round tables, or shows how full a place is with `capacity`. Each seat is a native checkbox that submits its id, in Astro also without JavaScript. The script adds arrow keys, the maximum, the live summary and `ui:seat-map-change`; React reports `onValueChange`. `createLumenSeatRows` and `parseLumenSeatPlan` build the seats from a pattern or from text.

- Connect two live elements with `Thread`. A solid, dotted, dashed or glowing line can pulse when the source is activated, flow continuously or stay still. The controls keep their normal actions and keyboard behavior.

- Add `DotVeil`, which covers a spoiler, an answer or a guest Wi-Fi password with loose dots until someone presses its button or the dots. Covered content can't be seen, focused or read by a screen reader, and without JavaScript it simply shows. It hides content from view and does not protect it, because the page contains it. For a value that must not be in the page, use `SecretValue`, which now accepts `dots` to draw its mask the same way.

- Deprecate `AnimatedPortrait`, `Affix`, `Direction`, `Marker` and `Note`. They keep working for the rest of Lumen 7. Use `Image` with `Badge`, `position: sticky`, the `dir` attribute, `Badge` with `dot` or `StatusDot`, and `Callout` instead. `lumen doctor` lists their imports, elements and stylesheets as `deprecated-component` notices.

- Draw a knot, orbit or wave with the new `pattern` option on `DotField`. The default lattice stays the same. Each pattern follows the pointer and respects reduced motion.

- Add `DotImage`, which gathers loose dots into a picture or keeps it as a halftone in its own colors or a theme color, and `DotProgress`, which fills a circle or your own SVG with dots and keeps an amount on its way loose above the level. Without JavaScript, the picture and the level still show.

- Give `QRCode` six module shapes, four position marker styles, colors, gradients and a center logo. Add `label`, `caption`, `showValue`, `correction`, `quietZone` and `errorLabel`. Colors that scanners can't read fall back to black on white, and a value that is too long shows a message instead of throwing.

  `<lumen-qr-code>` now draws its `value`. Before, it only showed the image or text you put inside it.

  Add `@santi020k/lumen-core/qr-code` with `createLumenQRCode` for standalone SVG files and `createLumenQRCodeValue` for Wi-Fi, contact, email, phone, message and location codes.

  Codes use spare room for stronger error correction, so the pattern for the same value can differ from earlier releases. It still opens the same content.

- Add `routes` to `WorldMap` to draw lines between countries or coordinates, such as trips. A planned route is dotted and a done one is solid. With `animated="assemble"` on a dotted map, the dots of a planned route move along it until it is done. The land gives way under each line, and screen readers get a list you can translate with `routeLabels`. In Elements, new `markers` or `countries` no longer reset the zoom or the keyboard focus.

- Give a form its own look. `Form` takes `fieldVariant` (`outline`, `filled`, `underline` or `quiet`) and `labelPlacement` (`top`, `inside` or `start`), and any container takes `data-ui-field-variant` and `data-ui-label-placement`. For a look of your own, set the new `--ui-field-*` variables. Forms that set neither look the same as before.

- Give forms two more field styles. Choose `soft` for a rounded tint or `inset` for an inner shadow. Web fields now follow the theme preset by default. Set `fieldVariant="outline"` or `data-ui-field-variant="outline"` to keep boxed fields. Search, select, date and password fields have clearer visual cues. Astro and Elements now offer the same optional number step buttons as React.

- Add `label` to `Callout` in Astro and React, so it can name an aside the way `Note` does. Add `placement` to `FloatingBadge`, which pins the badge over a corner of its positioned parent instead of leaving that to your own CSS. Without a placement, the badge stays where you put it.

- Add `FieldGroup` to join short fields in one frame, `FormSection` to title a part of a long form, `FormActions` for its buttons and status, and `ChoiceList` to show selection cards as rows. `Field` takes `span="half"` or `span="third"` to share a row in a `FieldGroup`.

- Add `MotionToggle`, a button that pauses motion on the whole page and remembers the choice, and `useMotionToggle` in React. `ThemeScript` and `createLumenThemeScript` take `motionStorageKey` to apply a saved pause before first paint.

- Add `DotWave`, an audio player whose wave settles as you listen. Pass `peaks` for long recordings, or let the browser measure a short one. Without JavaScript it is the audio element of the browser.

- Make `Rating` a working form control. Astro and React ratings now react to clicks, and every rating is one radio group with arrow keys, `Home` and `End`. Set `name` to submit the score, and `starLabel` to translate the stars. An empty `lumen-rating` draws its own stars.

  In React, `value` now controls the score. Pass `defaultValue` for an initial score, or `onValueChange` to update `value`. In Astro, a rating people can change needs `UIPrimitives`. A read-only rating is exposed as an image named after its score, such as "4 out of 5".

- Let `Form` and `Field` run a whole form. `Field label` renders the label, required mark, hint and error and connects them to the control. React `Form submit` validates, stays pending, shows returned errors and moves focus; Astro and Elements do the same with a `ui:form-submit` event and `waitUntil`. `ErrorSummary` fills itself.

  An invalid submit now fills and focuses an `ErrorSummary` that starts hidden, instead of focusing the first invalid control. A field with an error is checked again on every edit. A form no longer stays locked in `submitting` after an application cancels the submit, a `method="dialog"` or new-tab submit, or a return through the back button.

- Add `DotSurface`, which shows its own content as loose dots while work is pending and settles into the content when it's ready, `DotStatus`, a small loader that settles into a check or a cross, and `DotShape`, which gathers dots into a short text or an SVG mark. Each one falls back to CSS, text or its content without JavaScript, in forced colors and under reduced motion.

- `RadioCard` and `CheckboxCard` take `variant="tile"`, with a large icon over the text, and `variant="chip"`, a compact pill for short labels. Both keep the native input.

- Add `DotGlobe`, which turns to done and planned routes between `WorldMap` countries or coordinates, `DotFlow`, which splits one total into where it goes, and `DotChart`, which shows one dot for each item and moves the same dots into new groups. The routes, amounts and counts are text, so they work without color and without JavaScript.

- Add `transition` to `ThemeToggle`, `useThemeToggle` and `lumen-theme-toggle`. `dots` spreads the new theme from the button as a halftone, `none` switches at once, and the default `circle` keeps the shrinking circle.

- Use dotted loading placeholders by default in the Dots theme and add fading dot edges to standard native cards. Set the Skeleton pattern to solid to keep a continuous fill.

- Validate and submit forms with labelled fields and returned errors on SwiftUI, Compose, HarmonyOS, Dioxus and both GPUI editions. GPUI Community Edition now supports all four field looks.

### Patch Changes

- Keep the published 7.0.0 package versions available for consumer audits and rollouts with the 7.1 CLI.

- Remove the bottom margin under the last block of a `Callout` inside `Prose` and `Typography`, so its padding is even in every stylesheet order.

- Stop `lumen doctor` from reporting `astro-runtime-missing` on sites whose layout uses `SiteDocument` from `@santi020k/site`, which mounts `UIPrimitives` itself. A second `<UIPrimitives />` beside it or in a route below it is reported as a duplicate.

- Replace placeholder catalog descriptions, such as "A rating component.", with what each component does, and correct `QRCode`, which renders the code itself.

- Explore labeled DotChart items with a tap, keyboard or screen reader. Identify the selected DotGlobe route and keep DotWave playback from repeatedly announcing the time over the recording.

- Let the `lumen` CLI use the TypeScript of the project it checks when it runs through `npx` or a global install. Without one, the message now gives the command for a single run: `npx -p @santi020k/lumen -p typescript@6 lumen doctor`.

- Place `BackToTop` in the bottom end corner when it has a reveal distance, so the hidden button no longer leaves an empty strip below the footer. Any `position`, `inset` or `z-index` your page sets still wins, a button without a reveal distance stays where you write it, and print leaves the floating button out.

- Keep `Combobox` results and empty messages aligned with the field on narrow screens. Astro now gives screen readers a separate status for empty results and cancels pending messages when matches return or the popup closes.

- Keep DotWave still when paused and seek one second with each arrow press. Draw DotGlobe and DotSurface with less work, slow DotField when the pointer rests, keep DotFlow visible in centered grids and update DotProgress in forced colors.

- Disable the fields of the SwiftUI feedback form while a message is being sent. Text typed during a slow send was missing from the message and then cleared on success.

- Keep `Form` and `DialogForm` pending until every `waitUntil` request finishes in Astro and Web Components. If a request fails, show one failure message and keep the field errors returned by the other requests.

- Keep the link and copy buttons of `HeadingAnchor` beside the title on phones. A long title now wraps its own lines instead of pushing the buttons below it.

- Keep the `SkipLink` text readable when a site sets a global link color outside a CSS layer, such as `a { color: inherit }`. Set `--ui-skip-link-color` to change the text color. A skip link with a class of its own still takes the colors your site gives it.

- Draw the thumb of an off `LumenToggle` in `surface` on HarmonyOS, so it keeps at least 3:1 contrast on its track in every packaged theme. It was about 2.2:1 in the dark schemes of Classic and santi020k.

- Draw the thumb and edge of an off `LumenToggle` in `ink-muted` on SwiftUI, Compose and React Native. Both now keep at least 3:1 contrast in every packaged theme, in light and dark; the thumb was below 1.6:1 before.

- Keep the phone country picker borderless and aligned when a page loads Select styles after PhoneInput.

- Keep unavailable seats out of submitted `SeatMap` choices when they become free again. Apply the limit before form input listeners read the seats in Astro and Web Components. In React, clear an old limit announcement when the limit or the selected seats change.

- Stop `Prose` from drawing its code block border, corners and text color inside `Terminal`.

- Read the default labels of the Compose navigation bars, AI components and `LumenTour` from the shared strings, so TalkBack announces them in Spanish on Spanish devices. English text and labels you pass yourself stay the same. The shared string catalog gains 22 labels.

- Make selected chips and radio cards easier to recognize, give switches a clearer thumb, and improve hover, focus, disabled and error states on selection controls. Fields adapt to larger text, browser autofill and forced colors.

- Name every existing file when `lumen add --fail-on-conflict` stops, instead of only the first. `lumen show <name> --json` now reports an unknown name on stderr, so stdout never holds text that is not JSON.

- Read each DotChart group count and name together in one screen reader navigation step, including after regrouping.

- Reset the copy result of `LumenMessageActions` when `messageId` changes on SwiftUI and Compose, so a toolbar that stays in place no longer shows "Copied" for the next message. SwiftUI also clears a rating it stores itself.

- Return focus to the `DotVeil` button when the focused content closes. Dot animations now follow changes to a parent’s motion setting and stay stopped after cleanup. `DotWave` follows right-to-left controls, cancels obsolete downloads and reuses the waveform when labels, duration or tone change.

- Stop marking untouched Elements fields as invalid. `lumen-input`, `lumen-textarea`, `lumen-search-field` and `lumen-native-select` now set `aria-invalid` only once someone leaves an edited field or a check fails, not when an empty required field loads.

  An `aria-invalid` the page sets on one of these elements, such as after a server error, now stays and reaches the native control, so screen readers announce it.

- Updated dependency: @santi020k/lumen-core@7.1.0

## 7.0.0

### Major Changes

- Mark the generated DataTable busy while the adjacent status announces loading. CSS that targets
  the busy wrapper should target the generated table instead. Keep wrapper behavior for authored
  tables.

- `lumen doctor` reports Lumen 7 moved phone imports. `moved-phone-export` flags phone helpers and types
  imported from the `@santi020k/lumen-core` root entry, and `moved-phone-flag-source` flags
  `getLumenPhoneFlagSource` imported from the root or `/phone`. Each finding names the replacement
  import.

- Load Elements chart and phone elements on demand. `defineLumenElements` registers every other element at once and loads the chart or phone module the first time it registers one, so registering any other component loads 143.0 KB gzip instead of 179.2 KB. Chart constructors and `defineLumenChartElements` move to `@santi020k/lumen-elements/charts`, and the phone constructors and `defineLumenPhoneElements` to `@santi020k/lumen-elements/phone`. Elements now pass properties set before they were defined to their setters, and `lumen doctor` reports moved constructor imports as `moved-elements-export`.

- Load named icons on demand. The `@santi020k/lumen-core` root entry no longer re-exports
  `getLumenIcon`, `lumenIcons`, `lumenIconNames`, `renderLumenIconSvg` and `resolveLumenIconName`;
  import them from `@santi020k/lumen-core/icons` on a server or in a build script. Browser code loads
  one icon at a time with `loadLumenIcon`, `getLoadedLumenIcon` and `renderLoadedLumenIconSvg` from
  the new `@santi020k/lumen-core/icon-loader`, and the root entry adds `renderLumenIconDataSvg`.

  React `Icon` and `SpeedDial` and the Elements `lumen-icon` load named icons this way, so a React
  bundle with `Icon` falls from 165.6 KB to 2.6 KB gzip. The first icon also loads the map of icon
  modules. React `Icon` shows its children until a named icon
  loads, and takes `icon` for imported artwork. Server rendering includes named icons loaded before
  rendering, and streaming renders wait for them. The Elements `lumen-icon` keeps its first content
  until the icon loads and never shows a previous icon. Tests that read an icon `svg` right after
  render must wait for it. `lumen doctor` reports `moved-icon-catalog-export` for each root import.

- Move the React Native icon catalog and phone field out of the root entry, which Metro bundles whole. `lumenIcons`, `lumenIconNames`, `getLumenIconGraphic`, `LumenIconName`, and `LumenIcon` and `LumenIconButton` that draw by name move to `@santi020k/lumen-react-native/icons`. The root `LumenIcon` and `LumenIconButton` take `icon` only, and every root component icon prop takes a graphic: `LumenStatusBar` takes `icon` instead of `iconName`, and `LumenNavigationBar` items drop `iconName` and `selectedIconName`. The phone field, flags and country helpers move to `@santi020k/lumen-react-native/phone`, which loads each flag and the phone engine on demand; until the engine loads, `LumenPhoneInput` keeps the number as typed and shows no validation error. Native code imports `resolveLumenPhoneNumber` from `@santi020k/lumen-core/phone`. `lumen doctor` reports moved imports as `moved-react-native-export`.

- Retire the Lumen 5 migration. `lumen migrate` runs no migration in Lumen 7 and names the CLI that
  still ships the one requested: `npx @santi020k/lumen@6 migrate v5`, or `npx @santi020k/lumen@5` for
  v2 to v4. `migrateLumenVersion`, `formatLumenVersionMigration` and their types, the `--dependencies`
  option and the bundled v5 contract are removed, and 5.x `rollout` and `audit-consumer` targets point
  to the Lumen 6 CLI. `lumen audit-consumer --version 7.0.0` reports the moved phone imports, plus the
  Lumen 6 behavior reviews for consumers still below Lumen 6. The MCP `lumen_get_migration` tool serves
  the `6.0.0` and `7.0.0` contracts and defaults to `7.0.0`.

- Make `typescript` an optional peer dependency instead of a dependency, and load it only when Lumen
  parses a project source. Installing `@santi020k/lumen` no longer installs a second TypeScript
  compiler, and importing the package, or running a command that reads no sources, no longer loads
  it. `lumen doctor`, `add`, `audit-consumer` and `rollout` use the project's TypeScript
  (`^5.9.0 || ^6.0.0`) and explain how to install it when it is missing.

### Minor Changes

- Recognize the Mono stylesheet in integration diagnostics and expose its platform setup through theme discovery.

- Add the Mono preset with JetBrains Mono, square corners, flat cards and compact controls.

- Install the `support-feedback` recipe for Astro, React or Elements. Source commands explain which TypeScript compiler API to install alongside TypeScript 7.

- Add `CodeDiff`, `Filmstrip` and `ChangeMinimap` to `lumen-gpui` for keyboard navigation through
  patches, motion frames and visual changes.

- Add `ImageComparison` and `StepNavigation` to `lumen-gpui` for reviewing captures and motion frames.
  Set brand colors for both appearances with `apply_brand`. On macOS, code views use an installed
  monospace fallback when the requested font is missing.

- Add a static JSON search provider and a legal page recipe for Astro, React and Elements. Bring the captcha field recipe to Astro and Elements. Improve critical CSS coverage reports and consumer audits for pnpm and npm.

- Add sticky announcement banners, Markdown rendering for Astro, native form integration for React Combobox, typed date and amount controls, row actions, sign-in recipe hooks, shadcn color aliases and React Native layout primitives.

- Add translated route links to LanguageToggle, submenu items and alternate mobile links to SiteHeader, and shared package manager choices to InstallCommand.

- `lumen doctor` reports an advisory (`appearance-runtime-only`) when code sets `data-ui-density`,
  `data-lumen-preset` or `data-lumen-palette` at run time and the root document's `<html>` has no
  default. `lumen init` prints the page base rule and the `<html>` defaults to write.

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

- Preview static React Native icon conversions with `lumen codemod react-native-icons` and write them with `--apply`. The command reports dynamic, ambiguous and conflicting props for manual review. CLI and MCP migration guidance cover the new workflow. Rollout and the codemod reject conflicting write and preview flags.

- `lumen audit-rendered` checks each route in light and dark themes (`--theme light|dark`) for words
  broken mid-word and text below WCAG contrast, and summarizes the text colors, backgrounds, font
  sizes, radii and button and input heights in use, with the values that match no Lumen token. Its
  findings exit 1; `--skip words,contrast,consistency` leaves checks out. Coding agents can read the
  text report in place of a screenshot.

- Follow the softer santi020k 5 palette. The `santi020k-light` and `santi020k-dark` themes, and the
  santi020k named themes for React Native, SwiftUI and Compose, take their colors from
  `@santi020k/theme` 5.0.1: charcoal and soft-white backgrounds, lighter ink and muted violet. Light
  backgrounds move from `#FFFFFF` to `#FAFAFA` and dark ones from `#0A0A0A` to `#141414`. The site
  green and amber are darker in light mode, so light success and warning text now meets 4.5:1 on
  the canvas and surfaces. Filled success buttons in light mode now use
  a white label, at 6.5:1, instead of black, which falls to 3.2:1 on the new green. Dark mode keeps
  the canvas label. `santi020k-mono-light` and `santi020k-mono-dark` keep their ink actions and take
  the new violet for `--ui-website-brand` and their sequential chart colors.

- Add SwiftUI components for the support screens apps keep rebuilding: `LumenAboutHeader` and `LumenExternalLinkRow` for About pages, `LumenDiagnosticsControls` to share a diagnostic report and clear it after a confirmation, and `LumenFeedbackForm` for bug reports and ideas with field limits, validation and send states. `LumenAppVersion` reads the bundle's version and build, and `LumenFeedbackDraft` exposes the form's rules for tests. Every label, link and action comes from the app.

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

- In the Elements feedback recipe, showFeedbackError focuses the rejected message, clears the error
  on edit and ignores responses for an older draft.

- Generate web starters with Astro 7.5.2, Vite 8.4.4 and React 19.3.1. Keep Expo on React 19.3.0 and
  check for Android compile SDK 37.1 or newer in Compose projects.

- Keep registry instructions on one terminal line, cap printed diagnostics, identify old workspace
  panel patches and count repeated component lookups once per batch.

- Report retired v5 migration imports and re-exports in doctor and v7 consumer audits. Preserve
  registry values in JSON and keep list and show output on the intended terminal lines.

- Remove browser margins from direct Alert children while preserving the gap between the title and message and the alignment of leading icons.

- Use the shared text roles for web headings, editorial copy, controls and labels. Preserve minimum input sizes and scale calendar arrows and rating stars with body text.

- `lumen create` starts React Native projects on Expo 58.1.4 and React Native 0.88.2, the versions
  `expo install --check` expects for Expo SDK 58, instead of 58.1.0 and 0.88.1. TypeScript stays at
  `~6.0.3`, the version Expo SDK 58 expects. The React Native and React starters pin `@types/react`
  19.3.4 instead of 19.3.3.

- Stop publishing declaration maps. Every `.d.ts.map` pointed at a `src` folder that no package
  publishes, so editors could not follow them. The packages drop 3,529 files and about 1.85 MB, 2,887
  files and 1.3 MB of them from `@santi020k/lumen-react-native`, which also stops shipping
  `dist/static-icon-exports.generated.*`, about 485 KB that its `exports` map never exposed. Inside
  the repository the maps still link workspace packages to their sources.

- Keep script-driven transitions in sync with CSS motion intensity and respect reduced motion across nested presets and shadow hosts.

- Updated dependency: @santi020k/lumen-core@7.0.0

## 6.2.0

### Minor Changes

- Expose stable styling slots for Hero, PageHeader and SectionHeader and apply preset typography to their titles. Hero now wraps long action labels and accepts CSS custom properties for title size, line length, vertical padding and the gap beside media. The Astro editorial template reserves its largest heading for the cover and fits its article grid to the available space.

- Ship a reusable macOS SwiftUI picker with leading icons, type-to-filter search, and keyboard selection in the template collection.

- SwiftUI Tooltip now anchors a scrollable popover to the center of its trigger. The icon button opens on activation and stays highlighted while help is visible. Use `topics:` to group explanations with optional headings and icons under one close button. ListBox supports initial keyboard focus for choice popovers.

- Add visible keyboard focus and directional selection to SwiftUI tabs on macOS. Left and Right skip disabled tabs and wrap in left-to-right and right-to-left layouts.

### Patch Changes

- Use a labeled Lumen Input in the data-collections recipe and a Lumen Textarea for Theme Builder CSS output across Astro, React, and Elements. Include both controls in recipe installation metadata.

- Mirror the Switch thumb in right-to-left layouts. The off position starts on the right and the thumb moves left when checked.
- Updated dependencies [`d89b7fb`, `d89b7fb`]:
  - @santi020k/lumen-core@6.2.0

## 6.1.0

### Minor Changes

- [`df71645`](https://github.com/santi020k/lumen/commit/df71645bec58a35a983b466f645268bc0090e641) Thanks [@santi020k](https://github.com/santi020k)! - Add a subtle token-driven entrance animation to visible CopyButton copied and error feedback across web adapters, while keeping feedback immediate when reduced motion is preferred. Regenerate shared component styles and the bundled Dioxus stylesheet.

### Patch Changes

- Hide closed Elements dialogs immediately and respect local reduced-motion settings for CopyButton feedback.

- Finish an in-progress ScrollReveal transition immediately when keyboard focus enters the control.

- Preserve the published npm package versions for explicit 6.0.0 consumer audits after the CLI advances to 6.1.0.

- [`b9e69fd`](https://github.com/santi020k/lumen/commit/b9e69fdea50bd53be098f0049fa0f35edbd56365) Thanks [@santi020k](https://github.com/santi020k)! - Use the app locale for Compose date and number formatting, phone country labels, table sorting, and list-box typeahead instead of the JVM default. Calendar heatmap labels now update when the app locale changes; explicit locale and formatter overrides remain supported.

- [`895e54b`](https://github.com/santi020k/lumen/commit/895e54bf4ae38b2ba7772bbddeace032b8c65025) Thanks [@santi020k](https://github.com/santi020k)! - Keep pressed controls under the pointer while a reveal enters. `ScrollReveal`, `RevealGroup`, and `SplitText` finished their entrance whenever focus entered them, so a mouse press that focused a link or button moved it between the press and the release and the click was lost. Keyboard focus still finishes the entrance at once; a pointer press now keeps the entrance running and leaves the reveal shown. `MotionGroup` likewise no longer finishes an entering item on a press. `Parallax` now drops its `zoom` under `prefers-reduced-motion: reduce` and inside `data-ui-motion="reduce"`, so resting media shows whole instead of cropped.
- Updated dependencies [[`895e54b`](https://github.com/santi020k/lumen/commit/895e54bf4ae38b2ba7772bbddeace032b8c65025), [`df71645`](https://github.com/santi020k/lumen/commit/df71645bec58a35a983b466f645268bc0090e641)]:
  - @santi020k/lumen-core@6.1.0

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
  `'v5'` only, and `migrateLumenVersion` rejects other versions at runtime. `lumen migrate v5` is
  unchanged, and `lumen migrate v6` explains that Lumen 6 has no source migration and points to
  `lumen doctor` and `lumen audit-consumer . --version 6.0.0`. Consumer upgrade audits now link the
  v3-to-v4, v4-to-v5, and v5-to-v6 guides.

- `lumen audit-consumer --version 6.0.0` adds advisory reviews for React and Elements theme toggles and
  `theme-change` listeners, React and Elements trees, React `DataTableView`, React DataTable
  `onSortChange` and `onSortingChange` handlers and Tour `hidden` props. It flags
  `ui-button--disabled`, which native buttons no longer get, and the removed `ui-toggle--pressed` and
  `data-ui-theme-hue` names in stylesheets, markup and scripts.

- `lumen doctor` drops the Lumen 1.x `deprecated-surface-glass` and `deprecated-datatable-event` rules and
  the Lumen 2.1 `removed-root-export` rule. It adds `removed-core-export` errors for the deprecated core aliases
  (`lumenColors`, `lumenDarkColors`, `lumenChart`, `lumenDarkChart`, `lumenDateLocales`, `LumenDateLocale`,
  `resolveLumenDateLocale`, and `exportThemeFigmaVariables`) and `removed-icon-name` advisories for Lucide
  alias icon names that Lumen 6 no longer resolves, each with its canonical replacement.

- Fix selective style checks for Lumen 6 adapters: doctor now treats every adapter from Lumen 5 onward as
  selective delivery instead of skipping 6.x installs as unknown. Setup guidance no longer names v5 as the
  current version.

- Replace the default Lumen visual foundation with cool neutral surfaces, graphite primary actions,
  violet selection accents and bundled Inter typography; the 6/10/12px corner scale is unchanged.
  Theme exports and native foundations share the new defaults; existing named themes retain their own palettes.
  Applications using default tokens adopt this appearance automatically on upgrading to v6. Existing
  custom theme overrides remain authoritative. React Native custom fonts still require host font
  registration; Android keeps its system fallback unless static font weights are registered.

- Remove the remaining legacy web hooks:

  - `resolveLumenGlass` is no longer exported from `@santi020k/lumen-core`. It returned its argument
    unchanged; pass the `glass` value directly.
  - `migrateLumenVersionSource` is no longer exported from `@santi020k/lumen`. It never changed source;
    use `lumen migrate v5` or `migrateLumenVersion`.
  - Theme builders no longer read `data-ui-theme-hue`. Use `data-ui-theme-brand-hue` on the root or
    the hue input.
  - The `.ui-toggle--pressed` class no longer styles a pressed toggle. Set `aria-pressed="true"`, or
    `data-state="on"` on toolbar and rich text editor commands.
  - React `Tour` no longer opens from `hidden={false}`, and `TourProps` omits `hidden`. Use
    `defaultOpen`, or control it with `open` and `onOpenChange`.

  See `docs/migrating-v5-to-v6.md#legacy-web-hooks`.

- The Astro `ThemeToggle`, React `useThemeToggle` and Elements `lumen-theme-toggle` now share one theme
  contract, so a page can mix them and a visitor's choice carries over between them.

  - The choice is saved under `lumen-theme`, or under the `storageKey` (Elements: `storage-key`) you set.
  - Picking a theme dispatches `ui:theme-change`, which bubbles from the toggle to `window` with
    `{ previousTheme, storageKey, theme }`.
  - Toggles switch between `lightTheme` and `darkTheme` (Elements: `light-theme`, `dark-theme`). `dark`
    and any theme ending in `-dark` count as dark, as in Lumen's CSS, so `paper-dark` switches to the
    light theme.
  - On load a toggle only puts a saved choice back on the page; it never writes a default. Every toggle
    follows changes to the root's `data-theme` or `dark` class, whoever makes them.

  Core exports the shared pieces: `lumenThemeStorageKey`, `lumenThemeChangeEventName`,
  `resolveLumenThemeToggleOptions`, `isLumenDarkTheme`, `readLumenRootTheme`, `resolveLumenNextTheme`,
  `readLumenStoredTheme`, `applyLumenRootTheme`, `restoreLumenStoredTheme`, `commitLumenTheme` and
  `observeLumenRootTheme`.

  **Breaking for React and Elements.**

  - `useThemeToggle` takes an options object, `{ lightTheme, darkTheme, storageKey, defaultTheme }`,
    instead of a `defaultTheme` string. It also returns `isDark` for `aria-pressed`.
  - React and Elements no longer save under `theme` or dispatch `theme-change` on `window`. Listen for
    `ui:theme-change` instead. To keep choices visitors saved with an earlier version, set the storage
    key to `theme`.
  - `lumen-theme-toggle` now paints its transition from the page background instead of fixed santi020k
    colors.

- `release-manifest.json` drops `migration.deprecatedExports`, which was always empty. Its
  `schemaVersion` stays 1; read removed APIs from `registry/lumen-6-contract.json` instead.

### Minor Changes

- Add `lumen context [path]`, which prints a project's Lumen setup: packages, root appearance
  attributes and runtime-only settings, stylesheets, and the components and variant values it uses.
  It loads the scanner from `@santi020k/lumen-mcp` and explains how to install it when missing.
- The records table CSS shows a body cell's `data-label` as its label, the way Table now labels
  cells from their column headers.

- `lumen add` installs several items in one run, for example
  `lumen add dashboard-shell records-workbench form-dialog --target react`. Every name, the target and
  every file path are checked before anything is written. It then prints a Next block with the install
  command, ordered stylesheet imports, module import lines and setup notes, deduplicated across the
  items; `--json` prints the same `LumenAddReport`. `lumen list recipes [--target <target>] [--json]`
  lists recipes with a one-line description and their components. `addLumenRegistryItems` and
  `listLumenRecipes` expose both programmatically.

- Promote four recipes to components and rebuild the recipes on them. The umbrella ships their
  styles and registry entries.
  - `responsive-navigation` now renders `SiteHeader collapse="sheet"`. Copies of the recipe change:
    `presentation` becomes `collapse` (`dialog` is `sheet`, `disclosure` is `panel`), the default is
    `sheet`, and the recipe's custom element is gone.
  - `site-search-dialog` builds on `SearchDialog` and `SearchDialogTrigger` in Astro, React and
    Elements. `setSiteSearchProvider` and `SiteSearchDialog` keep their signatures.
  - `form-dialog` builds on `DialogForm`.
  - `editable-ticket` builds on two `InlineEdit` fields and keeps its undo and mirrored listing. It
    now depends on `@santi020k/lumen-core`.

- Add the `hosted-payment-fields` recipe. `lumen add hosted-payment-fields` installs a dependency-free
  helper for every target that resolves the active Lumen theme into opaque colors, the `--ui-font`
  stack and the input radius, maps them to Stripe's Appearance API, and reports theme changes so
  hosted card fields follow `ThemeToggle`. Lumen keeps card data in the provider's iframes and ships no
  card-number input; see `docs/consumer-ui-recipes.md`.

- Rebuild the `interactive-pricing` recipe for Astro, React, and Elements: three editable plans with a
  recommended badge, a `Segmented` billing switch, `FormattedNumber` prices that read their billing
  period, and feature lists. The `ui:plan-select` event and React `onSelect` callback keep their
  `{ billing, plan }` shape; plan ids are now `starter`, `pro` and `team`, and canceling the event
  leaves the status message to the application. The shared `product-blocks.ts` no longer drives the
  old `data-billing` buttons, so reinstall the pricing markup and `product-blocks.ts` together. A
  scoped `interactive-pricing.css` sets display-size prices, check-marked feature lists, a ring on the
  recommended plan, and aligned full-width buttons; React applications import it once.

- `Grid` and `Stack` rendered as `ul` or `ol` drop the browser bullets, indent and margins. Add
  `role="list"` so Safari keeps announcing the list.

- Add installable `notification-bell` and `changelog` recipes for Astro, React, and Elements.
  The editable starters include loading, empty, error, and ready states, explicit retry requests,
  and application-owned notification read state. They compose public Lumen primitives and retain
  safe text rendering, stable release links, and accessible unread-count announcements.

- Add an opt-in `layout="responsive"` to Dialog. It stays a centered panel on wide screens and becomes
  a full-width bottom drawer at 40rem and below, sliding up from the lower edge. Its last region, a
  footer or a closing body, stays clear of the home indicator. It stays the same dialog element, so
  typed values survive a rotation. `centered` remains the default.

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
  - `ShareLinks`: a copy-link button (reusing `CopyButton`), an optional native share button shown only where `navigator.share` exists, and URL-encoded intent links for email, LinkedIn, X, WhatsApp, Bluesky, and Reddit. A native share announces its start with a bubbling `ui:share-start` event (React: `onShareStart`) and its outcome with `ui:share-result` (React: `onShareResult`); a press while a share is pending does nothing. When the share sheet leaves nothing focused, focus returns to the share button before the outcome is reported.

  New core helpers: `createLumenShareLinks`, `createLumenShareHref`, `requestLumenNativeShare`, `readLumenShareResult`, `restoreLumenShareFocus`, `resolveLumenTextRoll`, `getLumenPaginationItems`, and `createLumenPaginationModel`. `lumenShareStartEventName`, `lumenShareResultEventName`, `lumenNativeShareResults` and the `LumenShareResultDetail` type describe the share events.

  Improve existing components. Both changes are additive; without the new props, behavior is unchanged.

  - `BackToTop` accepts `revealAfter`, which keeps the button hidden and `inert` until the page has scrolled past that distance, and `focusTarget`, which moves focus to that element after activation or before a focused button hides.
  - `Pagination` gains a data mode: from `current`, `total`, and an `href` builder (Elements: `href-template`) it renders boundary pages, a sibling window, and ellipses. It never hides a single page behind an ellipsis, renders `aria-disabled` previous and next controls at the ends, and accepts localized labels.

  `defineLumenElements(['ShareLinks'])` also defines `CopyButton`, and `TestimonialGroup` also defines `Testimonial`.

- Add three AI components that complete the assistant workbench.

  - `Reasoning` discloses model reasoning. It opens while `status` is `streaming` and closes once when
    streaming ends, unless the person already opened or closed it. Set `collapseOnComplete={false}`
    to keep it open. The content is busy while streaming and never announces each token.
  - `MessageActions` groups copy, retry, and a good or bad rating under a message. Pressing the
    current rating clears it. It emits `ui:message-retry` and a cancelable `ui:message-feedback`
    (React: `onRetry`, `onFeedback`, controlled `feedback` or `defaultFeedback`); the application
    owns regeneration, storage, and any follow-up question.
  - `PromptSuggestions` offers starter prompts as pill buttons. With `target` set to a PromptComposer,
    choosing one fills it, and `submitOnSelect` also submits it. It emits a cancelable
    `ui:prompt-suggestion` (React: `onSuggestionSelect`).

  Core exports the shared decisions and binders: `resolveLumenReasoningOpen`,
  `normalizeLumenStreamStatus`, `nextLumenMessageFeedback`, `normalizeLumenPromptSuggestions`,
  `fillLumenPromptComposer`, and `bindLumenReasoning`, `bindLumenMessageActions`, and
  `bindLumenPromptSuggestions`.

- Add an odometer variant to `AnimatedNumber`, shaped by santi020k.com's year marks.

  - `variant="odometer"` puts each digit on a reel that rolls a full turn into place the first
    time the number is seen, staggered by digit, over the `scene` duration unless `duration` is
    set. Separators, affixes, and non-ASCII digits stay plain text, and one visually hidden copy is
    read aloud.
  - Each digit keeps a hidden copy of itself, so the number keeps its width and text baseline while
    a generated reel rolls behind a `clip-path`; copying or searching the page finds the number
    once. The number stays one left-to-right run that never wraps between digits. Without
    JavaScript, with reduced motion (system or `data-ui-motion="reduce"`), and in print the reels
    rest on the final value.
  - `grouping` (default `true`; Elements `grouping="false"`) turns the thousands separator off for
    years and identifiers, in both variants.
  - The reels use the shared reveal controller in the Astro runtime, React, and Elements. Core
    exports `splitLumenOdometer`, `lumenOdometerMaxReels`, and `normalizeLumenAnimatedNumberVariant`.
  - React's count animation now cancels its frame on cleanup.

- Drop two more borders that added weight without adding structure.

  - Inline success, warning and destructive alerts drop their border and use a slightly stronger tint.
    Toasts keep their toned hairline because they float over content, and forced colors still draws
    the alert border.
  - The chart data table no longer draws a second frame inside the chart; its row dividers carry the
    structure.

- Add `CharacterCount` to show the characters left for an input or textarea. Pair it with
  `controlId` (Elements: `for`) or let it find the control of the enclosing `Field`; it adds itself
  to the control's `aria-describedby`. It counts grapheme clusters with `Intl.Segmenter` (code points
  otherwise), localizes `{count}` templates with `Intl.PluralRules`, and sets `data-state` to
  `within`, `near`, or `over`. A polite live region announces only when typing crosses `announceAt`
  thresholds (default 20, 10, and 0 left), goes over the limit, or returns within it, and stays silent
  during IME composition. It never truncates input: validate the limit in the form with the exported
  `countLumenCharacters`.

- Reorder the default categorical chart series so neighboring series stay distinct.

  - The series now run indigo, green, gold, teal, rose, purple, orange, slate (Lumen 5.4 ran deep teal,
    green, purple, orange, rose, teal, gold, slate). `series-1` changes from deep teal `#0E6077` to
    indigo `#4A2CDD` in light mode, so single-series charts change color too. Charts with two to four
    series no longer put two cool violets next to each other, and the first three colors stay apart
    under common color vision deficiencies.
  - Light, dark and santi020k mono themes use the new order. Lumen Classic keeps its Lumen 5 palette.
  - WaterfallChart decreases default to `series-5` (rose) instead of `series-3`, so they keep a warm
    decrease color against green increases. A `tone` set on a step still wins.

  Migration: charts that pin a tone by index, such as `tone="series-3"`, now draw gold instead of
  purple. Use `series-6` to keep purple, `series-7` for orange, `series-4` for teal and `series-3` for gold.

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

- Add compact SectionHeader sizing and numeric table presentation independent of sorting across
  web adapters, mirrored by Dioxus. `size="sm"` preserves the chosen heading level. DataTable
  columns accept `numeric`; native Table cells accept `data-numeric="true"`. Numeric-sort columns
  retain their previous presentation unless explicitly opted out with `numeric: false`.

  Fix Elements Stat `label` and `value` shorthand: attributes fill missing parts as plain text,
  update or remove only generated parts, and preserve authored content and supporting children.

- Extend DataTable for operational records. Astro renders expandable detail rows from `detailsKey`,
  and Astro and Elements enhance authored `data-ui-datatable-expand` disclosures. Their detail rows
  stay visible without JavaScript and move with their record during sorting. React adds a selection
  column, ordered multi-column sorting and `getRowLabel` for record-named controls. Astro
  `layout="records"` and `<lumen-data-table layout="records">` now apply the responsive record layout.
  The docs show a row actions pattern built on DropdownMenu.

  **Breaking (React):** `DataTable` with `selectable` now renders and owns its checkbox column instead
  of relying on the Astro runtime. It no longer dispatches the `ui:data-table-selection-change` DOM
  event, and it ignores selection seeded through row `aria-selected` or `data-state` attributes.
  Migrate by passing `selectedRowIds` with `onSelectedRowIdsChange` for controlled selection, or
  `defaultSelectedRowIds` for an initial selection:

  ```tsx
  // Before: DOM event listener and seeded row attributes
  <DataTable selectable rows={rows} ref={node => node?.addEventListener('ui:data-table-selection-change', onChange)} />
  // After: React state
  <DataTable selectable rows={rows} selectedRowIds={ids} onSelectedRowIdsChange={setIds} />
  ```

  Selected record rows in every adapter now expose `data-state="selected"` only. `aria-selected` is no
  longer written on rows, because it is invalid inside a static `role="table"`; the Astro and Elements
  runtimes still read an authored `aria-selected="true"` as an initial selection and then remove it.
  The Astro and Elements row checkboxes are named after the record ("Select row: Invoice 1043") when
  the row has `data-ui-datatable-row-label`, which Astro `DataTable` now renders from the first column.

  React `multiSort` needs `sorting` or `defaultSorting`; a controlled `sort` holds one criterion, so
  Shift additions collapse back to the primary column.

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

- Add `normalizeLumenSchemaIssues`, which maps Standard Schema issues (Zod, Valibot, ArkType) to
  `LumenFormErrors` without a schema dependency: issue paths become field names such as
  `contacts.0.email`, and path-less issues become form-level messages. Add three React recipes:
  `schema-form` validates with any Standard Schema and links errors to controls, `form-dialog` puts a
  form in a Dialog or destructive AlertDialog that can't be dismissed while pending, and
  `captcha-field` gives a captcha widget such as Cloudflare Turnstile a labelled Field with reserved
  height, status text, retry, and FieldError. Lumen loads no captcha script. Install them with
  `lumen add <name> --target react`; see `docs/form-recipes.md`.

  `normalizeLumenSchemaIssues` reports an issue whose path is longer than 32 segments as a form-level
  message instead of truncating it onto an ancestor field. The schema-form recipe shows a validator that
  throws or rejects during revalidation as the form-level failure message and passes the error to
  `onFailure`, instead of leaving an unhandled rejection. The captcha recipe holds `mount` in a ref, so an
  inline function no longer remounts the widget on every render.

- Add Lumen Classic, an opt-in theme that keeps the Lumen 5 default look on top of the v6 foundation:
  warm paper neutrals, a deep teal brand, bundled Montserrat typography, 6/10/12px radii, the Lumen 5
  shadows and teal chart emphasis, with the v6 accessible status colors. The redesigned v6 default is
  unchanged. Import `styles/themes/classic.css` and set `data-lumen-preset="classic"` on the web, or use
  `classicTheme` from `@santi020k/lumen-react-native/themes/classic`, `LumenNamedTheme.classic` and
  `LumenNamedThemes.Classic` on React Native, SwiftUI and Compose. Full CSS includes Classic.
  Montserrat joins the self-hosted OFL theme fonts in the web, React Native, SwiftUI and Compose packages.

  The docs and template toolbars now offer a searchable gallery of all fourteen web theme families,
  with light/dark palette swatches, descriptions, persistent selection, and keyboard focus return.

- Add scroll-linked speed to `Marquee`, shaped by santi020k.com's GSAP velocity band.

  - `velocity="boost"` speeds the loop up with window scroll speed, one extra loop speed per 220 px/s
    up to seven times, and eases it back over about a second. `velocity="follow"` also reverses the
    loop while the page scrolls up.
  - It changes the CSS animation's playback rate, so the pause control, hover and focus pausing, and
    reduced motion keep working. It reacts only while the band is on screen, catches up when the band
    scrolls back into view, and covers vertical bands too.
  - Astro requires `<UIPrimitives />`, which loads a small controller only for bands that set
    `velocity`; React adds a
    hidden client binder only then, so other bands still render on the server; Elements bind in the
    element. Core exports `bindLumenMarqueeVelocity`, `resolveLumenMarqueeBoost`,
    `easeLumenMarqueeRate`, and `normalizeLumenMarqueeVelocity`.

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

- Make media components predictable with any image source.

  - **MediaThumbnail** is 9rem wide by default, set by the new `--ui-media-thumbnail-size` variable.
    A standalone thumbnail used to grow to its image's intrinsic width, so a 1440 px photo filled the
    row. `MediaFilmstrip` items use the same variable. To fill a grid cell as before, set
    `--ui-media-thumbnail-size: 100%` on the thumbnail or a parent.
  - **CoverImage** (Astro) accepts a URL string for `image`, with `imageWidth` and `imageHeight` for
    its intrinsic size. Imported images still go through `astro:assets`.
  - **CoverImage and AnimatedPortrait** (Astro) render a string source that Astro can't transform,
    such as a file in `public/` or a remote host outside `image.domains`, as a plain `img`. The file
    is served unchanged and keeps embedded metadata such as C2PA provenance. AnimatedPortrait used to
    wrap such files in `picture` sources labelled AVIF and WebP whatever their real format.

- Let `MotionGroup` stagger entering items, shaped by santi020k.com's search list.

  - `stagger` (milliseconds, clamped to 1000) lets entering items rise one after another in document
    order; items already showing never replay an entrance. The default of 0 keeps today's behavior.
  - `maxDelay` (Elements `max-delay`, clamped to 2000) caps how long any entering item waits and
    defaults to eight staggers, so a long list enters together after that point instead of trailing.
    Waiting items hold their hidden first frame, and focusing or pressing one shows it at once.
  - Running entrances no longer count as an interruption: the next update commits them and animates
    its own changes, where before it skipped animation while any entrance was still running.
  - Core exports `resolveLumenMotionGroupStagger`, and `LumenMotionGroupOptions` gains `stagger` and
    `maxDelay`.

- Add `PageNav`, `HeadingAnchor`, `RouteProgress`, and `LoadMore`. `PageNav` links to the previous and
  next pages of a series with localizable direction labels, the destination title, and optional
  position text such as "Part 2 of 5"; either side is optional, unsafe destinations are dropped, and
  the arrows flip in right-to-left layouts. `HeadingAnchor` wraps an h2–h6 section heading with a
  permalink that works as a plain fragment link without JavaScript; with script, a CopyButton copies
  the section's absolute URL. Its controls appear on hover or focus and stay visible on touch screens.
  `RouteProgress` is a thin top loading bar for page transitions that waits 150ms before showing,
  trickles toward the end, and completes when the navigation finishes. Astro follows View Transitions
  events and listens for `ui:route-progress-start` and `ui:route-progress-done`, React takes a
  controlled `active` prop, and Elements exposes `active`, `start()`, and `done()`. It is a named
  progressbar only while visible and stays static with reduced motion. `LoadMore` requests the next
  page of a feed from a button or, with `auto`, an IntersectionObserver sentinel. It never fetches:
  it emits `onLoadMore` or a cancelable `ui:load-more` event, and your code updates `loading`,
  `hasMore`, and `error`. It shows idle, loading, error-with-retry, and done states, keeps focus on
  the button or moves it to the first new item with `focusNewItems`, and politely announces how many
  items were added. With `href` it works without JavaScript as a link to the next page.

  `LoadMore` `locale` only formats counts: the root carries `data-locale` instead of `lang`, so it no
  longer changes the language screen readers use for the surrounding content. React `LoadMore` forwards
  a consumer `ref` to the root while keeping its own, and `HeadingAnchor` in Astro renders a plain
  heading without a permalink when `id` is missing or blank instead of throwing.

- Add `PageHeader`, `SectionHeader`, and `Hero` for the eyebrow, title, description, and actions block
  you used to build by hand. In Astro and React, `PageHeader` renders a `<header>` with an `h1` by
  default, an optional leading icon or avatar, and actions that sit at the end on wide containers and
  wrap under the text on narrow ones. `SectionHeader` uses the same parts with an `h2`, a smaller
  title, and an optional count that screen readers hear as part of the heading. `Hero` is a landing
  section labelled by its heading, with a description, actions, a footnote block that can hold an
  `InstallCommand`, and an aside that sits beside the copy in the default `split` layout or under it
  in `centered`. Pick the heading element with `headingLevel`; values outside 1 to 6 are clamped. In
  Web Components, `lumen-page-header` and `lumen-section-header` have no landmark role and
  `lumen-hero` is a region labelled by its title. Set `heading`, `eyebrow`, `description`,
  `heading-level`, and `count` (section header) to generate the parts, or author them as `data-slot`
  children. Core exports `resolveLumenHeadingLevel`, `resolveLumenHeroLayout`, and
  `resolveLumenOptionalText`.

- Refine the v6 web design language with flat content surfaces, opaque tonal card groups, theme-aware
  balanced headings, and quieter secondary actions. Interactive cards expose focus feedback; buttons
  use motion-aware press feedback without shifting their pointer targets on hover. Segmented tabs
  keep visible selection in forced colors. Paper, Voltage, and Signal retain distinct editorial,
  product, and expressive treatments. Existing component APIs and palette tokens are preserved.

- Add `ReorderableList` and `SelectionBar`. `ReorderableList` reorders a vertical list by dragging a
  handle, by keyboard (Space or Enter to grab, arrow keys to move, Space or Enter to drop, Escape to
  cancel), or with optional Move up and Move down buttons, and announces each move politely with
  localizable copy. React takes controlled `items` with `onReorder` or uncontrolled `defaultItems`;
  Astro and Elements reorder the DOM and dispatch a cancelable `ui:reorder` event with
  `{ id, from, to, order }`. `SelectionBar` is a floating bulk-action bar that shows a pluralized
  selected count, your actions, and a clear button. It hides at a count of 0, announces count changes
  without flooding screen readers, respects the bottom safe-area inset, and can stick to its scroll
  container or pin to the viewport while reserving its own space so the last items stay reachable.

  `SelectionBar` `locale` only formats the count: the root carries `data-locale` instead of `lang`. React
  `SelectionBar` runs a consumer `onBlur` together with its own focus tracking instead of replacing it.

- Add a responsive mode to `Sidebar` and a new `SidebarTrigger`.

  - `Sidebar collapse="sheet"` stays in the page flow from 48rem and becomes an off-canvas drawer below
    that width. It needs an `id`. The drawer is a native popover, so it opens from its trigger, closes on
    Escape or a press outside, and returns focus to the trigger without script. The Lumen runtime, the
    React component, and the `lumen-sidebar` element also close it after a link inside is followed, when
    focus moves outside it, and when the viewport grows past 48rem. Browsers without the Popover API keep
    the sidebar in the page flow and hide the trigger. Without `collapse`, the markup is unchanged.
  - `SidebarTrigger` is a ghost icon `Button` that opens the sidebar named by `target`. It shows only while
    the sidebar is collapsed. Put it in the `AppHeader` `leading` slot. `action="close"` hides the drawer
    from inside it. `label` names the default icon (`Menu` or `Close menu`); children replace the icon.
  - Core exports `createLumenSidebarController`, `lumenSidebarCollapseQuery`,
    `resolveLumenSidebarCollapse`, `resolveLumenSidebarTriggerAction`, and
    `resolveLumenSidebarTriggerLabel`.
  - React `SidebarProps` is now a type alias, so the sheet mode can require `id`. Code that declares
    `interface X extends SidebarProps` must use an intersection type instead.
  - Astro `Button` now takes a `data-slot` from the component that composes it instead of rendering a
    second attribute that the browser ignored, so `DialogClose`, `SelectionBar`'s clear button, and
    `SidebarTrigger` expose their own slot.

- Add directional page transitions, shaped by santi020k.com's route motion.

  - The opt-in `@santi020k/lumen/styles/route-motion.css` (also in Core) styles view transitions
    only while the root carries `data-ui-route-motion`: `next` and `prev` pan along sections or,
    when enabled, numbered archive pages (mirrored on right-to-left pages), `deeper` rises into an opened page,
    `up` settles back, and `fade` swaps the same page under another prefix. Reduced motion keeps
    pages still; `--ui-route-pan` and `--ui-route-rise` tune the travel.
  - Core's `resolveLumenRouteMove` decides the move from the previous and next URLs, the section
    roots in navigation order, an optional path normalizer, the opt-in `archivePages`, and the
    history direction, and
    `runLumenViewTransition` accepts `{ routeMove }` to mark one transition for any router.
  - `@santi020k/lumen-astro/route-motion` exports `bindLumenRouteMotion` for `ClientRouter`. It reads
    section roots from `[data-ui-route-section]` links and clears its marks when each transition
    settles.

- Add two CSS-only scroll-linked components shaped by santi020k.com's GSAP effects.

  - `Parallax` moves its direct children while the root crosses the viewport, with `from` and
    `to` offsets as percentages of each child's height, a constant `zoom`, and `clip` for framed
    images. The root names a view timeline and never moves; children use the individual
    `translate` and `scale` properties, and a `figcaption` or nested `Parallax` stays put.
  - `ViewProgress` scrubs a registered, non-inherited `--ui-view-progress` number from 0 to 1 on
    its own root across a `cover`, `contain`, `entry`, or `exit` range, for consumer styles such
    as flattening a sheet's arc.
  - Both run on CSS scroll-driven animations with no JavaScript, and stay static where those are
    unsupported or motion is reduced (`Parallax` children rest in place; `ViewProgress` rests at 1).
  - Core exports `resolveLumenParallax`, `lumenParallaxStyleProperties`, and
    `normalizeLumenViewProgressRange` so adapters clamp input the same way.

- Add `SettingsRow` and `SidebarItem`. `SettingsRow` puts a label and description on the start side and a
  control on the end side, and moves the control under the text when its container is narrower than
  28rem. Pass `controlId` and the label points at the control with `for`; the description id is the
  `controlId` followed by `-description`, for the control's `aria-describedby`. In React, pass the control
  as a function child to get `id`, `aria-labelledby`, and `aria-describedby` without wiring them yourself.
  Consecutive rows draw a separator, so a Card with a SectionHeader is a titled settings group.
  `SidebarItem` is a link for `Sidebar` with an optional icon, a second line, and a trailing count that
  screen readers hear in parentheses. `current` sets `aria-current="page"`, and `disabled` removes the
  `href` and sets `aria-disabled`. Each item is at least 44px tall. Sidebar's own link styles no longer
  apply to `SidebarItem`. Core exports `resolveLumenSettingsRowIds`, `normalizeLumenElementId`,
  `resolveLumenSidebarItemLink`, and `resolveLumenSidebarItemBadge`.

  `SidebarItem` drops unsafe destinations with the same policy as `PageNav` and `Pagination`: executable
  schemes such as `javascript:`, protocol-relative URLs, and URLs with credentials render without `href`.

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
    overload. SwiftUI glyphs without an explicit color draw in the surrounding foreground style, so
    ghost icon buttons, sheet close buttons, chip remove buttons, chart data disclosures and watch
    status icons follow the color their control or row sets.

- Close three component gaps found while building the application shell starters.

  - `Sheet` takes `side="start"` to dock to and slide in from the inline start, for panels such as
    filters. The default stays `end`, and right-to-left pages mirror both edges, including the entry
    transition. Astro, React, Elements (`side` attribute), and `lumen-dioxus` (`SheetSide`) add the
    `ui-sheet--start` class. App navigation keeps using `Sidebar collapse="sheet"`.
  - Elements `lumen-button-link` now has the `variant` and `shape` contract of the Astro and React
    `ButtonLink`. Wrap one native `<a href>` in it: the host renders no box of its own and gives the
    link the same classes, so calls to action look like buttons and keep native navigation. The host
    keeps `ui-button-link`; `data-slot="button-link"` moves to the link.
  - Elements `lumen-back-to-top` is a `role="button"` host in the tab order that activates on Enter and
    Space like a native button. Remove any native `<button>` nested inside it.
  - The Elements `marketing-shell`, `commerce-dashboard`, and `project-workspace` starters use
    `lumen-button-link` calls to action, and the marketing shell's `lumen-back-to-top` no longer nests a
    native button.

- Add `lumen add` starters for the `dashboard-shell`, `docs-shell`, and `marketing-shell` recipes
  in Astro, React, and Web Components. Each shell is an editable application frame that wraps the
  consumer's own pages: the dashboard shell pairs a sticky `AppHeader` with a `Sidebar` that collapses
  into a sheet below 48rem, the docs shell adds grouped navigation, an "On this page" outline, and
  previous/next links around `Prose`, and the marketing shell wraps pages in `SiteHeader`, `SiteFooter`,
  and `BackToTop`. Installing these recipes previously failed with "does not have starter files yet".
  The React shells are also published to the shadcn-compatible registry.

- Add `lumen add` starters for the `error-handling`, `context-navigation`, and `data-visualization`
  recipes in Astro, React, and Web Components. Installing these recipes previously failed with "does
  not have starter files yet".

  - `error-handling` places a persistent `Alert`, a compact `ErrorState` with a guarded retry, an
    invite form with `ErrorSummary` and `FieldError`, and a `Toast` in one editable section.
  - `context-navigation` renders a workspace switcher above the links for the chosen workspace, with
    a no-JavaScript fallback in Astro and React.
  - `data-visualization` renders key metrics with sparklines and a quota meter, then an aligned line
    chart and bar chart that keep their data tables.

  The `context-navigation` recipe now lists `Button` instead of `Link`, which it never used.

- Add `SiteHeader`, `SiteFooter`, and `AppHeader` for website and app chrome. `SiteHeader` takes a
  brand, primary links, and actions; on narrow widths the links and actions collapse behind a menu
  toggle that closes on Escape, on link activation, or when the header widens. Without JavaScript the
  links stay visible and wrap below the brand. Every `SiteHeader` gets `data-scrolled` once the page
  scrolls, which adds a border; a sticky header also shrinks. `SiteFooter` lays out a brand column,
  link groups, and a legal row. `AppHeader` frames an app shell's top bar with leading, title, status,
  and actions parts; long titles truncate and status wraps below on narrow widths. In Web Components,
  mark parts with `data-slot` (for example `data-slot="site-header-brand"` or
  `data-slot="app-header-status"`); other children become the navigation or title. Like a native
  `<header>` or `<footer>`, `lumen-site-header` and `lumen-app-header` are a banner landmark and
  `lumen-site-footer` is a contentinfo landmark only outside `article`, `aside`, `main`, `nav`, and
  `section`.

- Give `SplitText` a stagger budget and a line mode, shaped by santi020k.com's GSAP headings.

  - `maxDelay` (Elements: `max-delay`) caps the delay of the last item in milliseconds. CSS
    derives the step as `min(stagger, maxDelay / last index)`, so long headings shorten the
    stagger instead of dragging on. Adapters write `--ui-split-last` and `--ui-split-max-delay`
    beside `--ui-split-stagger`.
  - `by="line"` renders words and staggers each rendered line as one step. The Astro runtime,
    React, and Elements group the words after layout with Core's `bindLumenSplitTextLines` and
    regroup after resizes and font loads; without JavaScript the words rise one by one.
  - Core exports `lumenSplitTextStyleProperties` and `normalizeLumenSplitTextMaxDelay`.

- Add segmented quotas to `Meter`, plus `FormattedNumber` and `StatGroup`.

  `Meter` accepts `segments` to draw one mark per slot, such as `segments={5}` for "3 of 5 seats". It
  stays a native `<meter>`: a CSS mask cuts the bar into slots, and the value reads as "3 of 5" through
  `aria-valuetext`. The default counts from `min`, so a 10 to 20 meter at 15 reads "5 of 10", matching
  the filled share. Use whole counts from 2 to 24; other counts render the continuous bar. `valueLabel`
  localizes the text with `{value}`, `{min}`, and `{max}`, and an authored `aria-valuetext` still wins.
  React now exports `Meter` from the server entry. `lumen-meter` now exposes `role="meter"`, mirrors
  `value`, `min`, and `max` to `aria-value*`, and paints a `meter-fill` part.

  `FormattedNumber` formats a number, amount, percentage, compact count, or unit with
  `Intl.NumberFormat` and renders `<data value>` with the raw number, without client JavaScript. Set
  `format` (`decimal`, `currency`, `percent`, or `unit`; named `format` because `style` is the CSS
  attribute), `locale` (default `en`), `currency`, `currencyDisplay`, `unit`, `notation`, `signDisplay`,
  and fraction digits. Compact numbers, units, and ambiguous currency symbols such as `$` also render a
  screen-reader-only long reading, such as "1.3 million US dollars"; `currencyName` controls the
  currency part. Invalid values render `fallback` (default "—") in a span with `data-invalid`.

  `StatGroup` lays out related `Stat`s in a row that wraps into as many columns as fit. It is a
  `role="group"` you name with `aria-label`; `dividers` joins the Stats into one framed strip whose
  dividers follow wrapped rows. Core exports `formatLumenNumber`, `resolveLumenMeterSegments`,
  `resolveLumenMeterValueText`, and related helpers.

- Add `StatusDot`, a small colored dot for live, healthy, pending, or failing status. It follows the
  surrounding text or Badge variant by default, accepts `success`, `warning`, `danger`, `brand`, and
  `neutral` tones, and can pulse for live state without animating under reduced motion. It is hidden
  from assistive technology unless you pass `label`. Place it inside `Badge` for a status badge.

- Add `Steps` and `FeatureGrid` for the numbered quick-start lists and feature grids you used to build
  by hand. `Steps` renders an ordered list of `StepsItem` children, each with a title heading, a body
  for text, code, or an install command, and a marker that shows the step number or your own "01",
  letter, or icon. Set `start` to begin at another number and `layout="rail"` to draw a line between
  markers. Markers stay hidden from screen readers, which already announce each position; use
  `announceMarker` when a custom marker means something more. Use `Stepper` instead to show progress
  through a task. `FeatureGrid` renders a list of `FeatureGridItem` children with an optional
  decorative icon or index, a title, a description, and an optional title link. `columns` caps the
  grid at 2, 3, or 4 columns and it drops to fewer as it narrows; `variant="card"` frames each feature
  and makes the whole card clickable when it has a link. Both work without JavaScript. Core exports
  the resolvers they share.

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

- Add brand gradient fills, a `glow` elevation mode and Aura, a product theme for AI products,
  developer tools and launch pages. All three are opt-in; existing themes and palettes render as before.

  - **Brand gradient fills:** a theme or palette sets `--ui-brand-fill`, unset by default, to a full
    `<image>`, normally a three-stop `linear-gradient(…)`. Filled brand surfaces keep
    `hsl(var(--brand-solid))` as their background color and layer the gradient on top: primary and
    default Button, the default Badge, a checked Switch, the Progress bar, the Meter value,
    ScrollProgress, RouteProgress, the SpeedDial trigger and selected Calendar and RangeCalendar days.
    Fills don't change on hover. `prefers-contrast: more` and forced colors show the solid
    fill, and the ScrollProgress and RouteProgress color hooks
    replace the gradient when set.
  - **Palettes:** `createLumenPalette` accepts `brandGradient: { to, via?, angle? }` and returns
    `palette.gradient` with an angle and three stops per scheme; the 17 colors don't change.
    `exportLumenPaletteCss` writes `--ui-brand-fill`, `auditLumenPalette` checks the label along the
    gradient, and `brandGradient` with `actions: 'ink'` throws a `TypeError`. Theme packs use the solid
    brand.
  - **Glow elevation:** a brand-tinted 1px hairline and a neutral contact shadow, plus brand-tinted
    ambient light on larger layers in light mode, or a lit top edge and a centered brand bloom in dark
    mode. It follows `--brand-solid`, so a palette applied over the theme changes the glow color too.
  - **Aura:** Geist headings at weight 600, 8/12/20px radii, rounded controls, 1px borders, comfortable
    density, raised cards, glow elevation and a violet-to-blue gradient at 135°. Light mode uses a white
    label and a coral accent; dark mode uses a light gradient with a dark label. Apply it with
    `data-lumen-preset="aura"`. Full CSS includes it; selective installs import `styles/themes/aura.css`
    from the umbrella, Core, Astro, React or Elements package. Native apps use `LumenNamedTheme.aura` on
    SwiftUI, `LumenNamedThemes.Aura` on Compose and `auraTheme` from
    `@santi020k/lumen-react-native/themes/aura`.
  - **Geist:** the fifth bundled OFL theme font, after Inter, Manrope, Bricolage Grotesque and
    Montserrat. Core and the umbrella package export `fonts/geist.css`.

  SpeedDial's trigger icon now uses `on-brand` instead of white, so light fills in dark themes stay
  legible. Primary buttons draw a transparent border over their fill, which looks the same on solid
  fills.

- Add `SwipeCard`, a card people swipe toward the start or end to choose one of two actions, such as
  skip or save. A cue fades in while dragging; the card commits past 35% of its width or on a quick
  flick and springs back otherwise. Every action is also a visible button below the card, and the
  focused card accepts ArrowLeft and ArrowRight, following the writing direction in RTL. Each commit
  fires `ui:swipe` (Astro and Elements) or `onSwipe` (React) once and is announced politely. Vertical
  drags keep scrolling the page, and reduced motion commits without the fly-out. React Native adds
  `LumenSwipeCard`, built on `PanResponder` and `Animated` with accessibility actions and the same
  visible buttons. The pure decision helpers are exported from `@santi020k/lumen-core/swipe-card`.

  After a commit the card stays dismissed: it becomes `inert`, so it leaves the tab order and the
  accessibility tree, and the action buttons get `aria-disabled="true"` while staying focusable.
  `reset()` restores both. Move focus to the next card from the `ui:swipe` or `onSwipe` handler; in
  React, render the next item with a new `key` and focus its card from an effect.

- Add `Terminal` and `InstallCommand` for developer sites. `Terminal` shows commands, output, and
  comments in a dark terminal window from a `lines` array or your own children, with optional
  `copy` that copies only the commands. `InstallCommand` shows one command with a copy button and
  scrolls long commands in a named region without hiding the button; an empty command shows no copy
  button. Empty or whitespace `label` and `title` values fall back to the
  default names. In both, the prompt is decorative: screen readers
  skip it, selection leaves it out, and it is never copied. Use `CodeTabs` when the command differs
  per package manager.

- Add `Timer` for live countdowns and elapsed time. Set `to` for a countdown or `mode="elapsed"` with
  `from`, using an ISO 8601 date-time with an offset or epoch milliseconds. Choose the `units` shown and
  a `clock` (`01:02:03`) or localized `units` (`1h 2m 3s`) format. It renders a `<time>` with an ISO
  duration and `role="timer"`, never announces each tick, and can announce once per minute or only at
  completion. A countdown stops at zero, sets `data-state="complete"`, and fires `ui:timer-complete` or
  `onComplete` once. Ticks follow the clock without drift and pause while the tab is hidden. Invalid
  dates show `--:--` instead of throwing. Pure helpers such as `parseLumenTimerInstant` and
  `formatLumenTimerIsoDuration` are exported from core.

- Rebuild the analytics, SaaS admin, commerce, project workspace and onboarding recipes for Astro,
  React and Web Components on the Lumen 6 foundation.

  - Dashboards use FilterBar with DatePicker and Select, StatGroup summaries with trends, Meter,
    Progress, Timeline, Item rows and SectionHeader. Charts use compact axis formatting.
  - Tables use domain column labels (for example Annual value, Role, Order total and Progress) with
    end-aligned numbers and a row-actions column. React recipes use `DataTable` with the records
    layout; Astro keeps `Table layout="records"`. Web Components tables use the scrolling layout
    until Elements can emit the records roles itself.
  - Onboarding uses RadioGroup with RadioCard and an inline FieldError. The returning-member login
    examples stay inert through an `aria-disabled` group instead of disabled buttons.
  - The shared `lumen-template.css` uses tokens only and no longer restyles tables, cards or choice
    controls. Its `lumen-template--product`, `__metric(s)`, `__eyebrow`, `__table` and
    `__focus-progress` classes are removed; re-add them in your copy if you depend on them.
  - The Web Components recipes now render stats, timeline items, labels and links that work. The
    theme-builder recipe uses Slider, and the rich text editor uses Toggle.

- Rebuild five recipes on the components that already provide their behavior, so new installs stop
  carrying a second copy of it. Recipe props are unchanged; copies you already installed keep working.

  - `page-header` and `section-header` wrap `PageHeader` and `SectionHeader` in Astro, React and Web
    Components instead of rebuilding them from Stack and Typography. The title, description and
    responsive action placement now come from the components. The page recipe keeps its breadcrumbs
    above the header and moves its status badge into the header body, below the actions on narrow
    screens. The section count renders inside the heading, read as "Title (count)", and an empty
    count renders nothing. `headingId` now names the title text, so a labelled section's name
    excludes the count.
  - `share` uses `ShareLinks` for the copy action and the native share button instead of its own
    `navigator.share` code, and follows its `ui:share-start` and `ui:share-result` events. The recipe
    still closes the dialog after a completed share and announces cancellation and failure. A pending
    share marks the button `aria-busy` instead of disabling it, and a new `labels.actions` names the
    share actions group. The Astro recipe now also needs `@santi020k/lumen-core`.
  - `adaptive-overlay` and `card-detail` use `Dialog layout="responsive"` instead of their own phone
    placement CSS: centered on wide screens and a bottom drawer at 40rem and narrower. The adaptive
    overlay's drawer used to start below 48rem; card-detail used to stay a narrow centered dialog on
    phones, and its sheet now fills a phone's width. Their Web Components versions keep a native
    `dialog` child for full modality and set `layout` on its host. card-detail's Web Components dialog
    stays hidden until it opens. The Web Components `image-viewer` and `site-search-dialog` recipes
    lift Dialog's 34rem cap on their wider native dialogs.

- Refine the text, feedback and motion components:

  - `SplitText` keeps one real copy of its text and draws its decorative fragments from attributes.
  - `VisuallyHidden` keeps adjacent punctuation.
  - `RevealGroup` leaves controls that are already visible in place when enhancement loads, and
    `ScrollProgress` waits for its first measured value before showing the track.
  - Toast and the programmatic toast APIs accept `announce: 'off' | 'polite' | 'assertive'`. Use `off`
    when another status region announces the same outcome. Individual toasts keep their default
    announcements, and `ToastViewport` now defaults to `aria-live="off"` so it doesn't repeat its
    toasts. An explicit static `aria-live` or `role` still wins.

  `lumen-dioxus` mirrors the text contract and exposes `ToastAnnounce` with the same announcement
  ownership. Dioxus renderers without the needed CSS support keep a visible static `SplitText` label
  that doesn't rely on CSS-generated attribute text.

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

- Add optional `onLabel` and `offLabel` to the Compose `LumenToggle` and the Wear OS
  `LumenWearToggle`. When both are set, the toggle exposes the localized label for its current state,
  and TalkBack announces each change while the row keeps focus. Without them, TalkBack reads its own
  on/off wording on focus but says nothing when the switch changes. Both parameters default to `null`
  and come after the existing ones, so existing `LumenToggle` calls keep compiling.

- Extend the SwiftUI content contracts without replacing existing localized-key calls. DateField,
  EmptyState, ErrorState, SectionHeader, Toast and IconButton accept `LumenTextContent` for runtime,
  verbatim and localized copy. DateField accepts a custom native label with a required
  `accessibilityLabel: LumenTextContent` applied directly to its native picker; title-based calls are
  unchanged. SectionHeader accepts decorative leading content, and Toast accepts a caller-supplied
  dismiss label.

  Divider supports explicit horizontal and vertical orientation. TextField and Textarea accept a
  validation-only grapheme `characterLimit` and a localized or caller-formatted counter. Text,
  selection, paste and IME composition remain host-owned; limits do not truncate input. The public
  `LumenCharacterCountSnapshot` reports count, remaining characters and over-limit state for host
  submission rules.

- Refresh WidgetKit, watchOS and Wear OS presentation for Lumen 6. WidgetKit adds determinate
  progress, adaptive metric detail, and status text that respects accessibility sizes. Watch and
  Wear actions expose loading states, while progress, metrics and rows adopt clearer semantics and
  theme-aware presentation. Wear status pills and metric cards merge their semantics before padding,
  so the TalkBack focus outline and explore-by-touch target cover the whole surface.

  The native playgrounds add browsable catalogs, local interactive session examples, state controls
  and theme exploration. WidgetKit examples cover Home Screen and accessory families; the preview
  tool includes dark, accented, large-text and progress states. Host applications keep ownership of
  timers, synchronization, notifications, haptics, privacy and background work.

- Add compact action rows, controlled toggles and bounded integer value steppers to the watchOS and
  Wear OS adapters. The new controls provide accessible names, disabled states, wearable touch
  targets and safe adjustment at numeric boundaries. Playgrounds include interactive examples, and
  the native registry and AI catalog expose the new watch-only contracts.

  The whole watchOS toggle row responds to taps and VoiceOver activation, outside a `List` too, and a
  disabled toggle ignores them. Both value-stepper buttons expose the current formatted value:
  VoiceOver reads it while either button has focus and, on watchOS 10 and later, announces the new
  value after a press; TalkBack announces the new value after each activation.

  The Wear artifact keeps its existing Compose foundation dependencies. Navigation, rotary input,
  haptics, Tiles, complications, synchronization and background work remain application-owned.

### Patch Changes

- Code headers and copy buttons read `--ui-code-header-bg` and `--ui-code-copy-bg`, so overriding
  either variable restyles them. Both default to `transparent`, the Lumen 6 Code design.

- Harden `lumen add` against untrusted registries. Registry file paths can no longer enter a `.git`
  or `node_modules` directory or Husky's `.husky/_` hooks folder, including case, trailing-dot, 8.3
  short-name and HFS+ variants, so `--force` can't rewrite Git config or hooks. Declared `setup`
  dependencies must be npm package names with an optional exact version, caret or tilde range,
  x-range or dist-tag: comparators, `||`, `*`, protocols, shell syntax and whitespace fail the add
  before anything is written, and import specifiers that name no package stay out of the printed
  install command.

- Keep the `Sidebar` current-page badge readable in every theme. It put `on-brand` text on a `brand`
  fill, but `on-brand` is made for `brand-solid`, so the count fell below 4.5:1 in Classic dark
  (1.59:1) and in generated dark themes (3.38:1 at the default hue). The badge text now uses
  `canvas`, which every theme keeps readable against `brand`.

- Let long `PageHeader` and `SectionHeader` action labels wrap. Header action buttons kept
  `white-space: nowrap`, so at 320px with enlarged text a long label pushed the page 136px wider than
  the viewport. They now wrap like buttons in a wrapping `Stack` or a card footer.

- Keep server errors in the React `validated-form` template after a submit. The loading submit button
  keeps focus, so moving focus from it to the first invalid field revalidated the form and replaced the
  server's errors with the client's. Leaving a button no longer revalidates.

- The dashboard-shell templates name the account button with the initials it shows, so its
  accessible name contains its visible text.

- Give every component root the theme font. 89 component roots, including `Stat`, `StatGroup`,
  `DataTable`, `Breadcrumb`, `Toolbar`, the charts, the AI components and the layout primitives
  `Container`, `Stack` and `Grid`, set no font, so in an app that styled no `body` they rendered in
  the browser's default font next to components that did. The foundation stylesheet now sets
  `var(--ui-font)` on them at zero specificity. Parts still inherit from their root and `Code` keeps
  its mono font. Your own text inside a layout primitive now follows the theme font as well: if your
  app sets a different font on `body`, set `--ui-font` to that font.

- Size `Anchor` index numbers and descriptions at 0.75rem, one step below their links, and round the
  `WorldMap` hover label with the theme's `--ui-radius`. Both rules read tokens that Lumen never
  defined (`--ui-text-xs` and `--ui-radius-md`), so in apps that didn't define them either, the
  Anchor meta text took the link size and the label had square corners.

- Round the Editorial template's loading panel and card media with `--ui-radius`. Both read the
  undefined `--ui-radius-md`, so projects created from the template drew them with square corners.

- Fix the `ThemeToggle` hover border outside the Lumen docs site. The conic border read a glow color
  and an angle registration that only the docs site defined, and its spin pointed at keyframes that
  didn't exist, so other apps rendered no border and the border never turned anywhere. The stylesheet
  now ships both, and the highlight defaults to `--accent`. Set `--ui-theme-toggle-glow-color` to any
  CSS color to change it.

- Polish the Luminous, Voltage and Signal themes on phones. On touch devices and viewports up to 40rem, form fields use 16px text so iOS Safari no longer zooms the page when a field gains focus, and buttons, fields and menu options keep 44px touch targets without a density attribute. On narrow viewports, cards use a 1rem inset so content gets more width. Desktop layouts and the classic themes are unchanged.

- Select compact bar-chart category labels using their enlarged rendered font size. Responsive
  labels retain endpoint context and readable spacing while every bar, full tooltip, and accessible
  data-table row remains available. Label density adapts without client JavaScript.

  The shared `getLumenChartCategoryTicks` helper accepts optional `fontSize` in SVG user units.
  Omitting it retains the existing 11px estimate.

- Expand the HarmonyOS ArkUI pilot and native contract registry with `LumenTextarea`,
  `LumenRadioGroup`, and `LumenAlert`, including line-clamped multiline height calculation,
  centered radio touch-target and selection resolvers, and semantic alert color resolution.

  The packaged HarmonyOS catalog exposes all 120 non-wearable ArkUI component contracts with their
  public APIs and native consumer examples, including the shared `Icon` and `IconButton` contracts
  with accessible action names and loading and disabled states. The pilot bundles and registers the
  canonical theme fonts. ArkUI remains an unpublished pilot.

- Space an icon from the label inside `Badge`, as a status dot already was. A badge such as
  `<Badge><Icon name="layout-template" />Templates</Badge>` no longer renders the icon touching its text.

- `ButtonLink` gains an `outline` variant that matches Button's outline style, and it now takes its
  height from the shared Button token. It used to fix every styled ButtonLink at 44px, 4px taller than
  the Buttons beside it on desktop; it now measures 40px there and still rises to 44px on touch
  screens and narrow viewports. Icon-shaped links follow the same size as icon Buttons. In the
  santi020k theme, outline Buttons and ButtonLinks use the theme's 0.75rem button radius like the
  other filled variants.

  `ShareLinks` actions now use the same control height as Buttons, so they reach 44px on touch
  screens and narrow viewports instead of staying at 40px.

  To keep the previous fixed 44px ButtonLink, set `min-height: 2.75rem` on `.ui-button-link` in your
  application CSS.

- `Button` now restyles when a script toggles its `disabled` attribute.

  Before this fix, a native button rendered disabled kept the `ui-button--disabled` class after a script set
  `button.disabled = false`. It looked disabled and ignored pointer input.

  - Native buttons no longer render `ui-button--disabled`. The Button styles already match `:disabled`,
    which follows the attribute.
  - React `Button asChild` and `<lumen-button>` keep the class, since their elements have no native
    disabled state.
  - The core runtimes and the visual-block and editable-ticket templates no longer sync the class by hand.

  If your CSS or tests target `.ui-button--disabled` on a native button, match `:disabled` instead.

- Name months on the CalendarHeatmap axis instead of printing raw dates.

  - **CalendarHeatmap**
    - The axis shows short month names such as `Jan` and `Feb`, once per month, under the week column of the month's first day. It no longer prints an `MM-DD` date every fourth week.
    - A partial first or last month without two columns of room is left unnamed, so names never overlap or run past the plot.
    - Month names follow the chart's `lang` attribute (for example `lang="es"` shows `ene`, `feb`) and default to English. They always use the Gregorian calendar and read months from the `YYYY-MM-DD` dates, so time zones never shift them.
    - Month names use the new `ui-calendar-heatmap__month` class instead of `ui-calendar-heatmap__weekday`.
    - Every adapter orders the legend as low value, scale, high value, then the missing-day mark. Astro now prefixes the values with the `low` and `high` labels, and React reads `× Not available` with a space like the others.
  - **Core**
    - `resolveLumenCalendarHeatmapMonthLabels(model, { locale })` returns the month names and columns for a `createLumenCalendarHeatmapGeometry` result.

- Polish Callout, InputOTP, ListBox, and RangeChart.

  - **Callout**
    - A leading info mark and an even brand-tinted hairline replace the inline-start stripe that bent around rounded corners.
    - The title is semibold.
  - **InputOTP**
    - Six- and eight-digit codes split into two groups with a short dash.
    - Digits use the interface font with tabular figures instead of monospace.
  - **ListBox**
    - Selected options show a trailing check mark, so the selection doesn't rely on color alone.
    - Section labels are semibold.
  - **RangeChart**
    - Daily intervals are quiet dashed guides inside the band and become solid on hover.

- Reset the chart figure margin. Charts render as `<figure>`, and without a CSS reset the browser's
  default 40px inline margin inset every chart in its grid column. The bare presentation is unchanged.

- Keep chart axis, grid, and annotation labels at a steady rendered size. Line, bar, combo, range,
  scatter, heatmap, histogram, and waterfall plots now expose their viewBox width as
  `--ui-chart-viewbox-width`, and the chart stylesheet uses it to cancel the plot's scale. Labels
  read at 11px (12px in charts narrower than 480px) instead of growing to 22px in wide layouts.
  Very narrow plots still shrink their labels so they stay inside the room the plot reserves for
  them, and heatmap row labels such as "Wednesday" no longer clip on phones. Browsers without CSS
  trigonometric functions keep the previous sizing.

- Simplify code block chrome and compact actions.

  - Default Code block headers share the code surface. The filename comes first, the language
    follows as a quiet uppercase label, and copy is a compact ghost icon button. Window dots are
    opt-in through `--ui-code-dots-display`. The editorial appearance keeps its own header.
  - Buttons inside a ButtonGroup nest their corner radius inside the tray's.
  - SwipeCard toned actions are soft tonal buttons, and the neutral action stays an outline button.
    The first heading and paragraph in its content get title and body styles.

- Polish components that rendered broken or dated:

  - Toast now stacks its title and description whether or not they are wrapped in the toast body.
    Before this, unwrapped content overlapped.
  - Floating toasts and toned alerts use opaque tone fills with quieter borders, so page content no
    longer shows through a toast.
  - PasswordField shows an eye or eye-off icon inside the field instead of overflowing text. Its
    accessible name still comes from `showLabel` and `hideLabel`.
  - RadioGroup drops its framed fieldset and uses a custom radio control, matching CheckboxGroup.
  - Checked and indeterminate checkboxes now share the empty checkbox's baseline.
  - Menubar items get padding and a pressed state.
  - The DropdownMenu trigger keeps its Button styling.
  - A NavigationMenu inside ContextNavigation drops its own frame.
  - Bare lists inside Prose and Typography show markers again under CSS resets such as Tailwind
    preflight.

- Compound dialogs reset the spacing of their body and later parts without `:has()`, so inserting
  elements anywhere on the page no longer restyles the whole document.

- List the stable `lumen-dioxus` Rust crate in the bundled release manifest under `release.dioxus`.
  `lumen-dioxus` 1.0.0 covers every Lumen web component for Dioxus web, desktop, mobile, and Dioxus
  Native, and publishes to crates.io; see the crate README for installation.

- `lumen-sidebar` now takes `role="complementary"` unless you set its own `role`, matching the
  `<aside>` landmark Astro and React render. The Elements dashboard and docs shell starters no longer
  add the role by hand.

- Refine empty states, steppers, disclosures, resizable handles, and input group addons.

  - Empty gives its first heading a semibold title and the following paragraph a muted hint, with a
    slightly stronger dashed border.
  - Completed Stepper steps fill with the brand and show a check. The numeral stays available to
    assistive technology, and progress uses one accent.
  - Accordion and Collapsible indicators stay neutral on hover and when open. The
    `--ui-disclosure-*` properties still override them.
  - Resizable handles are a hairline with a 0.75rem hit area, plus a grip on hover, focus, and drag.
  - InputGroup text addons are muted segments separated from the field by a hairline. PhoneInput's
    country picker isn't an addon: it keeps the field background, its own divider and hover fill, and
    meets the number field without overlapping it.

- Keep the `ErrorSummary` title bold when a CSS reset, such as Tailwind's preflight, makes headings
  inherit normal weight. The title now sets an explicit weight, so it no longer reads lighter than the
  linked errors below it.

- Flatten composite components so each nesting level draws at most one border. Inner rows now use
  hairline dividers or spacing instead of their own boxes.

  - **Agenda and Schedule**
    - Rows and events are flat.
    - Headings are semibold and times are muted, tabular figures.
    - Schedule shows day columns, with events as tinted blocks with a leading tone bar.
  - **Calendar**
    - Ghost navigation buttons and a quieter weekday row.
    - Today shows as a brand dot.
    - Selected days use the on-brand text color, so the number stays readable in dark mode.
  - **Timeline**
    - The title leads and the time sits on its own muted line.
    - Placement uses logical properties for RTL.
  - **TreeGrid**
    - Rows share a column grid, with a muted header row and hairline dividers.
    - Children indent by `aria-level`, and expandable rows get a rotating chevron.
    - Two new variables control the layout: `--ui-tree-grid-columns` and `--ui-tree-grid-indent`.
  - **VirtualList and Tree**
    - Rows are flat with hairline dividers.
    - The VirtualList root shows a focus indicator.
    - Tree rows are 2rem.
  - **Transfer**
    - Panels drop the grey header band and show item counts.
  - **Message, Bubble and MessageScroller**
    - One bubble per message, with no border, sized to its content.
    - User messages align to the inline end.
    - MessageScroller drops its frame, with an edge fade set by `--ui-message-scroller-fade-size`.
  - **StreamMessage**
    - Renders as plain prose with a small status dot.
  - **Attachment, AttachmentList and AttachmentPreview**
    - Each attachment has a file-type tile, name and meta.
    - AttachmentList is one bordered list.
    - AttachmentPreview frames its media and puts the caption and actions on one row.
  - **KanbanBoard**
    - Columns are quiet fills with a semibold heading.
  - **Carousel**
    - Drops its outer frame; slides are surface cards.
  - **Command**
    - The search input becomes the palette's header row.
    - Items gain icon and shortcut slots and a neutral highlight.
  - **Badge**
    - Stays tag-sized inside flex and grid parents.

- Expose self-hosted variable fonts through public font-only CSS and WOFF2 asset imports. Add
  `--ui-font-mono` for consistent code typography, document automatic font loading and customization,
  and introduce a shared font guide with live specimens and native setup guidance.

- Refine pickers and selection cards.

  - DateRangePicker draws no outer frame around its two fields. Its separator is an arrow icon that
    flips in RTL, points down when stacked, and turns brand while the end date is being chosen.
  - CheckboxCard and RadioCard controls use the brand color, so a selected card shows one selection
    color. Disabled cards dim as a whole, which keeps them distinct from the soft variant.
  - Combobox inputs show the Select chevron, so they read as pickers.

- Unify form states.

  - Invalid inputs, textareas, selects, OTP inputs, input groups, and phone inputs share one
    treatment: a danger border at rest and the danger focus outline (or ring, for phone input) only
    on focus. Phone input error text uses the shared field error color.
  - Read-only fields keep a solid border on the muted fill instead of a dashed outline, and disabled
    or read-only textareas no longer show a resize grip.
  - ErrorSummary is a flat danger-tinted panel with a leading alert icon. Its links are medium-weight
    underlined text without an indent.
  - Labels that lead with a checkbox lay out as a row with a 0.5rem gap, aligned to the first line.
  - ColorPicker's swatch fills the control without the browser's inner padding.

- The `glass` appearance preset now uses the bundled Inter foundation font, like the default preset.
  It previously kept the Lumen 5 `"Montserrat", "Avenir Next", "Segoe UI", sans-serif` stack.
  Lumen doesn't register the plain `Montserrat` family, so most browsers rendered a system fallback. The
  canonical tokens, the generated `theme-presets` definitions, `styles/effects/glass.css`, the full
  and critical stylesheets, and the Dioxus stylesheet all change. To keep the previous glass
  typography, set `--ui-font` inside `[data-lumen-preset="glass"]` in your application CSS. React
  Native, SwiftUI and Compose use bundled Inter for Glass and the santi020k theme too.

- The styles for Note, Timeline, Pill, ScrollProgress, CoverImage, the icon ButtonLink, Stepper,
  FileUpload, Tour, Anchor, Segmented, Descriptions, Popconfirm and the shared Popover panel, Transfer,
  TreeSelect, Cascader, Mentions, QRCode, Watermark, Affix, SpeedDial, DeviceFrame, MediaViewport,
  MediaThumbnail, MediaFilmstrip and AmountField, plus the reduced-motion hover reset for Button and
  Card, now sit in the `lumen.components` cascade layer like the rest of the catalog, so theme presets,
  glass variants and your own CSS can override them without extra selector weight. Anchored Popover,
  Popconfirm, Cascader and TreeSelect panels now follow the shared top-layer placement as written, so
  Cascader and TreeSelect panels open 8px from their trigger instead of 6px.

- Polish media pickers, the calendar heatmap, the world map, and chart values.

  - **MediaThumbnail and MediaFilmstrip**
    - Thumbnails are photo tiles without a card frame: the image carries a hairline edge and the tile shows a neutral hover.
    - Selection is an inset brand ring with a check badge instead of a tinted card and a text check mark.
    - The order number is a small floating pill, captions are one truncated line, and unavailable media is grayed out.
    - The filmstrip heading is semibold, with a muted selection count.
  - **CalendarHeatmap**
    - The legend shows five discrete steps that match the cell ramp instead of a gradient.
    - Weekday labels alternate (for example Mon, Wed, Fri, Sun) and missing-day marks are smaller.
  - **WorldMap**
    - Zoom controls form one compact toolbar: ghost zoom steps around the level readout, then fit and reset after a divider.
    - Highlighted countries render as chips with a highlight-colored dot.
    - The heading, description, and caption have a clear type hierarchy.
  - **Chart**
    - The header value is a calmer semibold figure with tabular digits.
    - An SVG placed directly in a Chart draws with the first series color instead of the text color.

- Polish overlays, dated controls, and navigation weight.

  - **Dialog, AlertDialog, Drawer and Sheet**
    - Titles get a semibold heading scale, with the following text as a muted description.
    - Compound headers, bodies, and footers share one even frame, and a close button in the header sits in the top inline-end corner.
    - Section dividers appear only while the body scrolls under them.
    - The backdrop is a neutral 48% scrim with a light blur.
    - Sheet uses logical placement, so it opens from the start edge in RTL.
  - **Popover, Popconfirm and Tour**
    - Shadows come from the shadow tokens, so dark mode no longer gets a light glow.
    - Tour actions align to the end edge.
  - **DropdownMenu and ContextMenu**
    - Compact 2rem rows with 4px panel padding and a neutral highlight.
    - Separators run edge to edge, with a minimum width.
  - **Tooltip**
    - Medium weight and tighter padding.
  - **FilterBar**
    - A compact icon disclosure with a rotating chevron, a single control row, and pill chips with an icon remove button.
  - **ShareLinks, SecretValue and InstallCommand**
    - Actions are icon buttons inside or beside the field.
    - InstallCommand fades long commands at the clipped edge.
  - **MediaViewport**
    - Controls become a floating icon toolbar over the stage, with a zoom readout pill.
    - Enabled buttons stay clickable after hydration.
  - **PromptComposer**
    - Sends from an icon button inside the composer frame.
  - **AppHeader and Kbd**
    - AppHeader leading icon buttons are compact.
    - Kbd uses the interface font with a hairline key edge.
  - **Breadcrumb and Pagination**
    - Medium weight, with only the current item at semibold.
    - Pagination uses ghost page links: a neutral hover, and the brand tint only on the current page.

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

- Tighten accessibility and error handling found by the stricter lint standard:

  - Toast viewports are now a named `region` landmark ("Notifications" by default) in Astro, React and Elements. An
    explicit `role` or `aria-label` still wins.
  - React `Autocomplete` relies on the input's native combobox semantics instead of setting `role="combobox"`.
  - React: the heatmap legend is now a labelled group, the copy-recovery fields are labelled, and decorative SVGs are
    hidden from assistive technology.
  - Copy, reveal and confirm handlers now catch promise rejections and report them through the window's `reportError`,
    instead of leaving them as unhandled rejections.
    - The Elements code copy dispatches `ui:copy-error`.
    - The core and Astro Secret Value runtime shows its error state when a reveal fails. Only the latest reveal request
      updates it.
  - Page and section header recipes no longer put `aria-labelledby` on `<header>`; ARIA doesn't allow naming a header
    there. Their heading ids remain.
  - Recipe templates:
    - The onboarding checkbox is labelled, and the React recipe generates its id with `useId()`.
    - The collection tree and grid get the tab stops the runtime sets.
    - Async failures are reported instead of discarded.
  - `@santi020k/lumen-core/styles/critical.css` now includes the responsive dialog rules, matching the other adapters'
    critical CSS.

- Give fields 16px text on touch screens and viewports up to 40rem even outside a density scope, so
  iOS no longer zooms the page when a field takes focus. Inputs, textareas, selects, small fields,
  toolbar selects, the secret value display, and the command palette search input are covered.

- Make React Transfer interactive with controlled and uncontrolled target membership,
  disabled items, named form values, and form reset handling. Add hover and keyboard
  focus behavior to Elements HoverCard and React HoverCard compound children.

  React HoverCard accepts PopoverTrigger and PopoverPanel children plus controlled
  or uncontrolled visibility. Existing static children remain supported.

  Keep hover previews open briefly while the pointer crosses the gap to the panel.
  Cancel pending hover dismissal when focus or the pointer returns.

  Refresh the packaged native catalog with the ArkUI pilot foundations and selection controls.

- Polish AnimatedPortrait badges, ImageComparison, LanguageToggle, and BackToTop.

  - **AnimatedPortrait**
    - Floating badges drop the side stripes that bent around their rounded corners.
    - Labels use tighter tracking, and the experience figure is semibold.
  - **ImageComparison**
    - The divider handle is a white grip with a chevron icon instead of a text arrow.
  - **LanguageToggle**
    - The default label gets a leading translate icon.
  - **LanguageToggle and BackToTop**
    - Both use medium weight with a neutral hover in place of the brand-colored lift.

- Refine the editorial Prose pull quote and Hero art placement.

  - Editorial Prose blockquotes keep only the brand rail, without top and bottom rules.
  - Images, video, and Graphic art in a Hero aside are centered when the aside is wider than the art, so a stacked Hero no longer leaves an empty half.

- Keep whole words in `Prose` and Markdown table cells. Prose wraps long tokens anywhere, which let
  auto-sized table columns shrink until ordinary words split across lines, such as "Sever / ity".
  Cells now break only words that overflow, and wide tables keep scrolling horizontally.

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

- Align React Native control accessibility and loading parity:

  - `LumenSpinner` adds `decorative`, defaults to `"Loading"`, and inherits `LumenControlContentContext`; `LumenButton` renders its loading spinner with `decorative`.
  - `LumenIconButton` (and `LumenStaticIconButton`) adds `loading` (`busy: true`, `disabled: true`, decorative `LumenSpinner`) and applies `signalTheme` offset borders and shadows.
  - `LumenRadioGroup` and `LumenSegmentedControl` wire `useLumenRadioKeyboard` arrow/Home/End/Space navigation, use one web tab stop per group, preserve modified keys, guard disabled presses, and expose per-option labels and hints on `LumenRadioGroup`.
  - `LumenTextarea` inherits `LumenFieldGroup` validation, description, `aria-describedby`, and `aria-required` context without duplicating inline error messages.

- `useThemeToggle` no longer writes a theme when it mounts. It reads the theme from the document
  root, so a page that sets `data-theme="dark"` or a custom theme keeps it, and it follows changes
  other toggles make. On mount it only restores a choice saved by an earlier toggle. Server rendering
  reports `defaultTheme`, so hydration matches, and the reveal overlay now starts from the page's own
  background instead of fixed santi020k colors. The React docs shell starter marks its theme toggle
  with `aria-pressed`.

- Refine editorial mobile spacing and add reusable illustrated project content, optional card media,
  and collapsed empty/loading/offline reference states. Give product headers a visible workspace
  context and present documentation previews with compact navigation and theme controls.

- Curtain and rule reveals hide with a mask instead of `clip-path`. Chromium applied the clip to the
  observed element's intersection ratio, so a `ScrollReveal` curtain or rule never reached its
  threshold and stayed hidden. A local `data-ui-motion="reduce"` scope now also shows split text at
  rest.

- Reveals taller than the viewport now animate in once they fill the threshold's share of the
  viewport instead of showing at rest, and the reveal controller reads layout once per resize
  rather than on every observer step. Reduced motion also clears the curtain and rule masks.

- `ScrollReveal`, `RevealGroup` and `SplitText` reveal an element taller than the viewport once
  its visible part fills the threshold's share of the viewport, so rows already on screen in a long
  list no longer wait until that share of the whole list is visible.

- Polish site chrome, review rows, and citations.

  - **SiteHeader**
    - The header collapses into its menu toggle below a 40rem container width (previously 48rem), matching AppHeader, so tablet widths keep inline navigation and actions.
  - **SiteFooter**
    - The brand name is semibold and its tagline muted.
    - Group headings use a smaller semibold label.
    - Group links are muted 0.875rem rows of at least 2rem, or the density touch target when it is larger.
  - **KanbanBoard**
    - Cards use 0.875rem text with semibold titles.
  - **ChangeSummary**
    - The state is a small pill (brand for changed, neutral for unchanged) instead of a tinted row.
    - Changed rows strike through the old value and emphasize the new one, and unchanged values recede.
    - The heading is semibold, with a muted summary line.
  - **Item**
    - Strong text is ink, and `small` metadata is muted.
    - A trailing Badge, Button, or ButtonLink aligns to the end edge.
  - **SourceCitation**
    - Renders as a compact neutral chip with a globe mark that darkens on hover. Links keep their accessible name.

- Use the shared chart axis engine for comparison, bullet, and box plots. Automatic bounds round outward to readable ticks; explicit domains retain their exact bounds. Position web tick labels on the numeric scale, including custom domains, and mirror the behavior in Dioxus.

- Soften cards and fields:

  - Cards use a border a step lighter than fields, mixed from the theme line, plus the theme's small
    shadow. Override them with the new `--ui-card-border-color` and `--ui-card-shadow` hooks.
    High-contrast mode restores the full line color. Classic keeps flat Lumen 5 cards, Signal keeps
    its ink border, and Voltage keeps cards without its ring shadow.
  - Fields drop the inset shadow for a soft drop shadow, hover in a neutral tone, and draw focus as a
    2px brand edge with a halo attached to the field instead of an offset outline. Invalid fields use
    the same ring in danger, and input groups and glass fields share it.
  - Outside a density scope, fields now match buttons at 2.5rem (40px). Both grow to 2.75rem on
    touch screens and viewports up to 40rem. Set `data-ui-density="comfortable"` to keep 44px
    fields everywhere.

- Soften the borders of surfaces to match cards. Tables, dialogs, drawers, sheets, menus, popovers,
  accordions, code blocks, charts, calendars, alerts, toasts, attachments and the dividers inside
  them now use a line a step lighter than controls: the theme line mixed toward the surface. Fields,
  checkboxes, switches, buttons, chips and the rich text editor keep the full line. Override the
  surface line with the new `--ui-surface-border-color` hook; high-contrast mode restores the full
  line, and Classic and Signal keep it everywhere. Open Select and DatePicker triggers now keep the
  same focus ring as a focused field.

- Modernize tables, editing chrome, and dashboard primitives.

  - **Table and DataTable**
    - Header rows lose their grey band; labels are muted 0.8125rem text.
    - Rows are 2.5rem with hairline dividers only. The pinned column edge is an inset line that fades in once rows scroll beneath it.
    - Row headers use weight 500.
    - DataTable right-aligns number-sorted columns with tabular figures, and the checkbox column is 2.5rem.
    - Captions now render as a muted footnote below the table.
  - **Toolbar and RichTextEditor**
    - Toolbar controls are compact 2rem ghost buttons, with separators between groups instead of boxed groups.
    - The editor is one frame: a single toolbar row above an unframed writing area that restores list markers and heading sizes under CSS resets.
    - Toolbar rules move into the `lumen.components` layer.
  - **Stat family**
    - Every variant shares one label, value, and description scale.
    - StatIcon is a tinted 2rem tile beside the label.
    - StatTrend is a compact tinted pill.
    - Stat is now a grid, and its rules, along with Rating and Meter, move into the `lumen.components` layer so glass, theme, and consumer overrides apply.
    - The accent variant no longer recolors the value; use `tone="brand"` for that.
  - **Meter and Rating**
    - Meter is an 8px rounded bar filled with the brand color, and maps low, high, and optimum ranges to warning and danger.
    - Rating shows solid 20px stars with focus and hover states.
  - **Terminal, Note, and HeadingAnchor**
    - Terminal's copy action is compact.
    - Note is a hairline panel with a clipped accent bar.
    - HeadingAnchor headings keep a type scale under CSS resets.

- Polish toast dismissal, option highlights, chart chrome, and shell highlighting.

  - Toast dismiss buttons that carry an `aria-label` (every built-in adapter sets one) render as a
    compact x icon button, and the accessible name is unchanged.
  - Select and Combobox options use a neutral highlight on hover and keyboard focus, matching menus.
    The selected option keeps the brand tint. Option and ListBox text use full ink.
  - The chart data disclosure is a compact inline control, and headings placed directly in a chart
    header get the title and subtitle styles.
  - The shell code tokenizer only treats word-initial dashes as flags, so package names such as
    `@santi020k/lumen-astro` are no longer split into a `-astro` flag.

- Make the `Transfer` empty state translatable and name each Astro list by its title.

  - An empty list now shows a `.ui-transfer__empty` paragraph instead of the English `No items` text
    that the stylesheet generated, so translations and screen readers get the real message. Astro and
    React accept `emptyLabel` (default `No items`); pass a translated label for other locales.
  - The message carries `data-ui-transfer-empty="source"` or `"target"` and the `hidden` attribute
    while its list has items. The Astro runtime and `lumen-transfer` update it after every move and
    when they bind, so authored Elements markup can include the paragraph for each list.
  - Astro lists now set `aria-labelledby` to their visible `sourceTitle` and `targetTitle`, matching
    React. The title ids derive from the root `id`, or from a per-render counter when it has none.

- Hide the children of a collapsed `Tree` branch. A `role="group"` placed right after a treeitem, or
  inside it, is now hidden while that item has `aria-expanded="false"`, so server-rendered closed
  branches start hidden and collapsing a branch removes its children from view and from the
  accessibility tree. Before, the Astro runtime flipped `aria-expanded` but the children stayed
  visible. The runtime's arrow, Home, and End keys now skip items in collapsed branches, and the
  branch you expand or collapse keeps the tab stop.

- Hide the rows under a collapsed `TreeGrid` row. Tree grid rows are flat siblings, so the Astro
  runtime now treats each row as belonging to the nearest earlier row with a lower `aria-level`. It
  hides the rows under a row with `aria-expanded="false"` when it binds and again whenever a row
  expands or collapses, from the keyboard or from application code. Arrow keys skip the hidden rows,
  and focus and the tab stop move to the row that collapsed. Rows the runtime hides carry
  `data-ui-tree-grid-collapsed`; render rows under a collapsed row with that attribute and `hidden`
  to start closed without a flash. Rows you hide yourself stay hidden.

- Make React TreeSelect interactive with keyboard navigation, selected values and form
  handling. Align Elements Cascader with Astro availability checks, canceled actions,
  column navigation and focus restoration. Restore Cascader form defaults in both
  Astro and Elements while honoring canceled resets.

  Add ArkUI Progress to the packaged native catalog. The pilot component uses a native
  progress range, finite clamped values and semantic theme colors.

  Distinguish disabled tree and Cascader options with shared semantic styling, and
  prevent unavailable options from receiving hover emphasis.

  Refresh the generated critical stylesheet for the existing responsive Dialog layout.

- Add actionable v6 consumer upgrade reviews for React Select submission, DataTable selection,
  Popconfirm callbacks and web chart/stat tones. Findings include replacement examples, concrete
  verification steps and migration-guide links without rewriting application code.

  Detect retired Field, Clay and KinJar theme imports and literal preset values, plus the old Studio
  factory and native provider presets. Suggest current themes or palette replacements and include
  removal diagnostics in v6 consumer audits. Preserve historical-target review behavior, palette
  names and the supported Studio product theme.

- Refresh the workspace, commerce, and editorial recipes with clear focal content, open supporting
  sections, quieter metric summaries, and accessible navigation actions. Preserve inherited themes
  and responsive layouts without adding a styling dependency.

- Fix issues found reviewing the Lumen 6 surface, field, tree, transfer and chart changes:

  - **Tree and TreeGrid:** the Astro runtime now expands and collapses a branch or row on click, so
    pointer and touch users can open collapsed content. Clicks on links, buttons and form controls
    inside an item, canceled clicks, and `aria-disabled` branches are left alone. A focused item
    takes the tab stop, and plain trees now follow `aria-expanded` changes made by application code,
    moving focus out of a hidden group. Roots marked `data-ui-owner` are left to their adapter. The
    last visible TreeGrid row no longer draws a second bottom line when the rows after it are hidden.
  - **Transfer:** the empty message also follows items that application code adds or removes, in the
    Astro runtime and `lumen-transfer`.
  - **PhoneInput** matches the other fields at 40px, and at 44px on touch screens and phones.
  - **Open Select and DatePicker triggers** keep their ring while hovered, and use the danger ring
    when invalid.
  - **High contrast** keeps the full surface line inside presets nested in Classic or Signal.
  - **Cards:** `--ui-card-shadow` set on any ancestor now wins in Classic, Voltage and Signal too.
  - **Glass fields** inside an input group draw only the group's ring.
  - **Descriptions** dividers and menu separators use the softened surface line, matching their frames.
  - **Chart labels** no longer grow on plots wider than about 900px; they stay at 11px.
  - **CalendarHeatmap:** one malformed tag in a `lang` preference list is skipped instead of making
    the whole list fall back to English.

- Fix `WorldMap` zooming to the wrong region for people who prefer reduced motion. The global
  reduced-motion reset gave the map a 1ms width transition, so `initialView="highlighted"`, the fit
  button, and the zoom buttons wrote the scroll position before the map widened and ended at the top
  left corner. The map plot no longer transitions its zoomed width.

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

- Compose rows and toggles read their words once in TalkBack. `LumenCheckbox`, `LumenCheckboxCard`
  and `LumenRadioCardGroup` cards are named by their visible label and description only. Agenda rows,
  `LumenStat` and `LumenTree` rows keep their fuller spoken name, which adds the day, time, trend or
  level, and no longer also expose the visible text it repeats. `LumenToggle` sets its label as a
  content description only when `showLabel` is `false`; a visible label and description name the row
  through their merged text.

- Give SwiftUI actions, tabs, segmented choices and interactive cards pointer feedback while keeping
  native keyboard activation and disabled states. Radio groups and tabs follow an inherited disabled
  state, and completed step and selected media check marks stay readable in light and dark themes.
  On the Mac, sliders respond to the arrow keys when native events carry keypad flags, and loading
  indicators keep the control's foreground color and stay still when Reduce Motion is on. The Apple
  playground gives its example rows, component rows and theme choices consistent hover, press and
  focus feedback, and expands its icon-button state gallery.

- React Native rich-text formatting and text replacement ignore malformed span ranges. SwiftUI
  rich-text formatting walks style boundaries instead of checking every UTF-16 code unit against
  every span, so overlapping marks are kept and long documents stay responsive.

- Keep chart value labels readable in compact containers. Gutters are reserved at the font size the
  labels render at, and when the available width can't keep the text readable, the plot scrolls
  inside its keyboard-accessible viewport. Line and Combo charts draw declared solid, dashed and
  dotted series strokes, and `PieChart` accepts `presentation="bare"` in every web adapter.

  Elements `DataTable` accepts typed `columns` and `rows` properties, or JSON attributes, using
  Astro's text-only cell contract. It generates semantic records labels, keeps numeric presentation,
  and reuses sorting and selection. Authored table children still work when `columns` isn't set.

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
