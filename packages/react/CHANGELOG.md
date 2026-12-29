# @santi020k/lumen-react

## 7.2.0

### Minor Changes

- Share ButtonLink presets and common action groups across Astro and React. React ButtonLink now supports showArrow and newTab.

- Combine rotating borders, shine and moving icons on any Button variant, with TextRoll for an animated label.

- Add WaffleChart, SlopeChart, DataLegend, RadarChart, Treemap, ColorScale, GaugeChart, ProgressRing and MetricComparisonCard with shared summary chart models.

- Coordinate fields and actions with five form presets and shared density settings. Compose responsive rows and labelled fields with the Astro and React form-controls entry points.

- Add Orbit, Shine and Launch button variants with a traveling border, a diagonal highlight and a moving icon on hover or keyboard focus.

- Add wave and iris Button fills for pointer hover and keyboard focus, with a static color change for reduced motion.

- Add soft, dashed and raised Button variants and an optional pill shape across Astro, React, Web Components and Dioxus.

- Add scroll-driven section curves to ViewProgress and seven heading effects to SplitText. Show one-time reveals immediately after fast scrolling and anchor jumps.

- Add segmented progress and rounded avatars across native and web components, animate native step changes with reduced motion support, and add a status dot to GPUI CE badges.

- Add ten opt-in motion scenes for scrolling, previews, media, introductions and decorative effects.

- Animate expanding panels, interrupted list moves and control feedback across adapters. Web disclosures now resize by default in supporting browsers. Motion preferences apply during active transitions.

- Pause and seek DotScene and DotSequence across scenes and layers. Astro and React also accept typed Studio projects directly.

- Use `useLumenTextField` and `useLumenField` to connect controlled text inputs and value-based controls to React form libraries with linked labels and errors. Use `getFieldProps(name)` from `useLumenFormWorkflow` to display validation errors on a labelled `Field`.

### Patch Changes

- Validate Select fields on blur when focus leaves the trigger and options. Moving between them keeps the field active.

- Respect reduced motion on portraits and cover images, improve feedback on form controls and keep dashboard figures aligned on narrow screens.

- Changing a named `Rating` now updates managed form validation after the new score is available.

- Improve step marker contrast and motion, mirror navigation and counts in right-to-left layouts, and respect menu density in Cascader, Mentions and TreeSelect. GPUI trees now mirror keyboard navigation. ArkUI steps wrap long labels.

- Keep calendar navigation, Gregorian labels and date range limits consistent. Refresh mention suggestions when the caret moves.

- Keep React form validation and repeatable rows working in local previews without randomUUID.

- Keep the caret beside the edited digits when deleting formatting in a phone number.

- Load dot effects directly when they mount so they skip the general dots loader.

- Polish modal transitions, glass lighting and title icons. Fade scroll edges in dialogs with persistent actions.

- Refine dialog surfaces and backdrops, make actions easier to reach on phones and support optional title icons for prompts.

- Settle AnimatedNumber counts at the formatted value when motion is paused or the system switches to reduced motion.

- Updated dependency: @santi020k/lumen-core@7.2.0

## 7.1.0

### Minor Changes

- Add `DotField`, a lattice of dots that breathes, thins out behind text and answers the pointer. Use `backdrop` to place it behind a section you already have. `Particles` keeps working and is now deprecated in favor of `DotField`; `lumen doctor` lists its imports, elements and stylesheets as a `deprecated-particles` notice.

- Add DotBorder, DotBurst, DotConstellation, DotDrawing, DotScroll, DotSpectrum, DotTrail and DotTransition for interactive dot scenes and action feedback.

- Add an optional dotted fill to Skeleton. Use `pattern="dots"` in Astro, React, Elements and React Native, `SkeletonPattern::Dots` in Dioxus, `.dots` in SwiftUI or `LumenSkeletonPattern.Dots` in Compose and ArkUI. The default stays solid. Both fills share the same sizing, motion and accessibility behavior.

- Add DotText for ordered letter reveals, DotMorph for changing SVG marks and DotCursor for local mouse and pen trails. DotField now accepts a speed multiplier from 0.25 to 2.

- Add Living Icons with five action presets, a download progress ring and transitions between selected catalog icons.

- Add particle scenes, 3D geometry, audio visualization, signatures and reusable timeline, gradient and preset editors.

- Add ten dot components for typography, title transitions, posters, preview effects and reading progress.

- Add the Dots theme in light and dark. Import `styles/themes/dots.css` and set `data-lumen-preset="dots"` for orange actions, pill controls, halftone cards and dotted progress. Native adapters share the colors and Geist typography. Pair the theme with DotStatus and DotProgress for live feedback.

- Add the opt-in `liquid` property to Button, Tabs, Progress and DotTransition for waves at the press location, a stretching tab indicator, a rising water level and a flowing reveal. All four respect reduced motion.

- Add touch feedback to dots, reusable SVG icon previews and larger touch targets for segmented controls and sliders.

- Add VoiceRecorder for short voice notes. Record, pause, preview with DotWave, trim the audio and include the WAV file in a form or chat attachment.

- Accept `animated="assemble"` on `WorldMap` to gather a dotted map from loose dots when it scrolls into view and send a ripple from a selected country. The type of `animated` is now `boolean | 'assemble'`. A TypeScript wrapper that reads the prop as `boolean` needs the wider type.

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

- Apply `accept` to files dropped on `FileUpload`, as the file picker does. The upload says when it left some out; translate that message with `rejectedFilesLabel`, or `rejected-files-label` in Elements. Dropping a file on a disabled upload no longer opens it in the browser, and the React upload highlights while you drag over it.

- Let `Form` and `Field` run a whole form. `Field label` renders the label, required mark, hint and error and connects them to the control. React `Form submit` validates, stays pending, shows returned errors and moves focus; Astro and Elements do the same with a `ui:form-submit` event and `waitUntil`. `ErrorSummary` fills itself.

  An invalid submit now fills and focuses an `ErrorSummary` that starts hidden, instead of focusing the first invalid control. A field with an error is checked again on every edit. A form no longer stays locked in `submitting` after an application cancels the submit, a `method="dialog"` or new-tab submit, or a return through the back button.

- Add `DotSurface`, which shows its own content as loose dots while work is pending and settles into the content when it's ready, `DotStatus`, a small loader that settles into a check or a cross, and `DotShape`, which gathers dots into a short text or an SVG mark. Each one falls back to CSS, text or its content without JavaScript, in forced colors and under reduced motion.

- `RadioCard` and `CheckboxCard` take `variant="tile"`, with a large icon over the text, and `variant="chip"`, a compact pill for short labels. Both keep the native input.

- Add `DotGlobe`, which turns to done and planned routes between `WorldMap` countries or coordinates, `DotFlow`, which splits one total into where it goes, and `DotChart`, which shows one dot for each item and moves the same dots into new groups. The routes, amounts and counts are text, so they work without color and without JavaScript.

- Add `transition` to `ThemeToggle`, `useThemeToggle` and `lumen-theme-toggle`. `dots` spreads the new theme from the button as a halftone, `none` switches at once, and the default `circle` keeps the shrinking circle.

- Submit the selected items of an Astro or Elements `Transfer` under its `name`; they were left out of the form before. Resetting a form now restores the initial arrangement of `Transfer` and the initial choice of `TreeSelect`. The Astro `TreeSelect` accepts `value`, `disabled` and disabled nodes.

- Use dotted loading placeholders by default in the Dots theme and add fading dot edges to standard native cards. Set the Skeleton pattern to solid to keep a continuous fill.

### Patch Changes

- Correct a full `InputOTP` code by clicking a digit or typing over it. In Safari, clicking a digit while the field has focus did nothing before. The caret stays in place when an invalid character is removed, keyboard shortcuts and text selection work, a paste without usable characters keeps the code, and the segments follow later changes to `disabled` and `aria-invalid`.

- Explore labeled DotChart items with a tap, keyboard or screen reader. Identify the selected DotGlobe route and keep DotWave playback from repeatedly announcing the time over the recording.

- Hide a visible password when its form is submitted, so the browser can offer to save it. `PasswordField` turns off automatic capitalization, correction and spell checking while the password shows, and disabling the field disables its toggle.

- Keep the `min` and `max` you set on the inputs of a `DateRangePicker`. Choosing a date replaced them before, and clearing it removed them. The limits also follow a form reset.

- Keep DotWave still when paused and seek one second with each arrow press. Draw DotGlobe and DotSurface with less work, slow DotField when the pointer rests, keep DotFlow visible in centered grids and update DotProgress in forced colors.

- Keep an error your server rendered when a valid field loses focus, in Elements forms and React `useFormValidation`. Resetting a form now clears the errors validation added, and in Elements a canceled reset no longer changes the form's status. If you pass your own `onReset` after spreading `formProps`, call `formProps.onReset` from it.

- Keep unavailable seats out of submitted `SeatMap` choices when they become free again. Apply the limit before form input listeners read the seats in Astro and Web Components. In React, clear an old limit announcement when the limit or the selected seats change.

- Make selected chips and radio cards easier to recognize, give switches a clearer thumb, and improve hover, focus, disabled and error states on selection controls. Fields adapt to larger text, browser autofill and forced colors.

- Suggest mentions with accents, hyphens and letters of any script, such as `@josé` or `@小明`. `Mentions` no longer opens while someone types an email address.

- Read each DotChart group count and name together in one screen reader navigation step, including after regrouping.

- Return focus to the `DotVeil` button when the focused content closes. Dot animations now follow changes to a parent’s motion setting and stay stopped after cleanup. `DotWave` follows right-to-left controls, cancels obsolete downloads and reuses the waveform when labels, duration or tone change.

- Share one calendar, list box and rich text editor implementation across Astro, Elements and React through the new `@santi020k/lumen-core/calendar` and `@santi020k/lumen-core/list-box` entry points and new helpers in `@santi020k/lumen-core/rich-text`. Astro's `DeviceFrame` no longer loads its styles twice, which removes about 19 KB of minified CSS from pages that use it.

- Let Backspace delete digits across `PhoneInput` formatting. Static `SearchDialog` search reuses the index download as you type.

- Updated dependency: @santi020k/lumen-core@7.1.0

## 7.0.0

### Major Changes

- Mark the generated DataTable busy while the adjacent status announces loading. CSS that targets
  the busy wrapper should target the generated table instead. Keep wrapper behavior for authored
  tables.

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

- Load phone flags on demand. React `CountryFlag`, `PhoneNumber` and `PhoneInput`, and the Elements
  `lumen-country-flag`, `lumen-phone-number` and `lumen-phone-input`, render an empty 24 × 18 image
  slot and fill it when the flag arrives, about a kilobyte per flag, instead of bundling every flag. A
  flag that already loaded shows at once, and a flag that can't load leaves the slot empty rather than
  keeping another country's flag. React server rendering includes only flags loaded before rendering.
  Astro still renders the first flag on the server and loads later ones in the browser. Tests that read
  a flag `src` right after render must wait for it.

- Load the phone engine on demand. The new `@santi020k/lumen-core/phone-loader` exports
  `loadLumenPhoneEngine` and `getLoadedLumenPhoneEngine`, and the phone helpers that need no engine:
  `getLumenPhoneCountries`, `getLumenPhoneCountry`, `getLumenPhoneFlag`, `formatLumenPhoneNumber`,
  `createEmptyLumenPhoneNumber` and `sanitizeLumenPhoneInput`. `@santi020k/lumen-core/phone` keeps
  every helper synchronous for servers and native apps.

  React `PhoneInput` and the Elements `lumen-phone-input` and `lumen-phone-number` load
  libphonenumber-js with its metadata after they render, so a React bundle with `PhoneInput` falls
  from 61.5 KB to 10.2 KB gzip before the 52.5 KB engine chunk, and registering one Elements
  component from 230.6 KB to 179.2 KB. Phone inputs accept typing and country choices at once, keep the number as
  typed with no validation error until the engine loads, then format and validate it and report it
  again. Streaming React server rendering and hydration wait for the engine; `renderToString` and
  `renderToStaticMarkup` send the number as typed unless the server awaited `loadLumenPhoneEngine`.
  Tests that read a phone input's validity, `e164` or formatted number right after rendering must
  await `loadLumenPhoneEngine` first.

### Minor Changes

- Expose and recognize IconButton, DialogDescription, TabsContent, TableHeader, TableBody and TableRow in React.

- Add the Mono preset with JetBrains Mono, square corners, flat cards and compact controls.

- Add optional inline and popover help to server-rendered `SectionHeader`.

- Add a static JSON search provider and a legal page recipe for Astro, React and Elements. Bring the captcha field recipe to Astro and Elements. Improve critical CSS coverage reports and consumer audits for pnpm and npm.

- Add sticky announcement banners, Markdown rendering for Astro, native form integration for React Combobox, typed date and amount controls, row actions, sign-in recipe hooks, shadcn color aliases and React Native layout primitives.

- Add translated route links to LanguageToggle, submenu items and alternate mobile links to SiteHeader, and shared package manager choices to InstallCommand.

- `Combobox` takes `{ value, label, disabled }` option objects (`ComboboxOption`) alongside strings,
  as the Astro component does. The list shows labels, typing filters by label or value, choosing an
  option writes its value, and disabled options can't be chosen. `clearLabel` adds an in-field clear
  button, and `emptyMessage` shows a polite status when a typed query matches nothing.

- `Combobox` has a select mode for searchable choices that submit an option's value. With
  `mode="select"` (or, in Elements and the core controller, a hidden `input[data-ui-combobox-value]`),
  the field shows the chosen option's label, a hidden input submits its value under `name`, typed text
  reverts when the list closes, and emptying the text clears the choice. React adds `onValueChange`,
  and core exports `resolveLumenComboboxMode`, `lumenComboboxModes` and `lumenComboboxValueSelector`.

- `ErrorState` takes `kind="not-found"` for a missing page. In Astro and React it supplies the title
  ("Page not found"), the description and an icon on a tinted badge, and `homeHref` with `homeLabel`
  adds a link home; pass `title` or `description` to change the copy. The Elements
  `lumen-error-state` styles the kind and leaves the copy to you. Core exports
  `resolveLumenErrorStateCopy` and the not-found defaults.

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

- Animate keyed TagGroup removals and client DataTable sorts of up to 100 visible rows, respecting reduced motion.

- Follow the softer santi020k 5 palette. The `santi020k-light` and `santi020k-dark` themes, and the
  santi020k named themes for React Native, SwiftUI and Compose, take their colors from
  `@santi020k/theme` 5.0.1: charcoal and soft-white backgrounds, lighter ink and muted violet. Light
  backgrounds move from `#FFFFFF` to `#FAFAFA` and dark ones from `#0A0A0A` to `#141414`. The site
  green and amber are darker in light mode, so light success and warning text now meets 4.5:1 on
  the canvas and surfaces. Filled success buttons in light mode now use
  a white label, at 6.5:1, instead of black, which falls to 3.2:1 on the new green. Dark mode keeps
  the canvas label. `santi020k-mono-light` and `santi020k-mono-dark` keep their ink actions and take
  the new violet for `--ui-website-brand` and their sequential chart colors.

- `SiteFooterGroup` (`lumen-site-footer-group`) renders one titled column of footer links from a
  `title` and `links`, or from authored list items, and `SiteFooter` takes a `colophon` for the
  copyright line that opens its bottom row. Consumer sites no longer hand-write footer columns.

- Write `Table` cells with `TableCell` instead of `ui-table__cell--*` classes. It renders a `td`, or a
  `th` with `header`, and its `record` (`title`, `trailing`, `actions`, `meta` or `wide`),
  `secondary`, `numeric` and `label` props write the records and condensed layout classes, the
  `data-numeric` marker and the records label. Column headers keep only `title` and `secondary`, and
  header cells get `scope="col"` unless you pass one. Core adds `resolveLumenTableCellClasses` for
  adapters that write native cells.

- Set the theme before first paint with `ThemeScript`, instead of copying a pre-paint script. Astro
  imports it from `@santi020k/lumen-astro/theme-script`, React renders it from `@santi020k/lumen-react`
  or `/server`, and Elements pages inline `createLumenThemeScript` from `@santi020k/lumen-core`. It
  applies the saved theme or the system preference, follows the system until the visitor chooses, maps
  legacy saved values with `aliases`, keeps `theme-color` in step, and themes pages during Astro view
  transitions. `ThemeToggle`, `useThemeToggle` and `lumen-theme-toggle` take a `system` option that
  forgets the saved choice when the visitor picks the system theme, and `ui:theme-change` reports those
  changes with `followsSystem: true`.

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

- Add `WorkspacePanel`, a titled panel that groups a heading, optional controls and the content they
  describe. Its title names the section; `description`, `actions`, `padded`, `headingLevel` and
  `layout="rail"` cover the rest. Astro and React render it, `lumen-workspace-panel` generates the
  header text from `heading`, `description` and `heading-level` or takes authored `data-slot` parts,
  and core adds `resolveLumenWorkspacePanelLayout` and `getLumenWorkspacePanelBodyClasses`. The rules
  now ship as the `workspace-panel` component stylesheet in every web adapter, and the 6.2 React
  path `@santi020k/lumen-react/styles/workspace-panel.css` imports it.

### Patch Changes

- Restore focus after closing a SiteHeader menu and keep WebKit from dismissing the sheet before a
  link receives its click. Keep focus on native sharing controls after cancellation. Expose table
  loading and empty results through live regions and support enabling scroll cues after hydration.

- Keep native-backed Combobox values, required validation and form resets consistent when choices
  are disabled, repeated or removed. Announce consecutive empty searches without rerendering every
  table cell.

- Prevent Astro from attaching a second controller to comboboxes, amount fields, native sharing
  buttons and table scroll cues owned by other adapters.

- Remove browser margins from direct Alert children while preserving the gap between the title and message and the alignment of leading icons.

- Keep select-mode Combobox labels and submitted values in sync when a field is disabled or its options change. Preserve the initial selection across Elements updates and let Escape dismiss the list from the clear button.

- Stop loading every Lucide icon in dev servers and server rendering. Lumen components imported the few icons they draw from `@santi020k/lumen-core/icon-data`, which re-exports Lucide's barrel, so importing the core, React or Elements root loaded 2,154 icon modules. They now import them from the new `@santi020k/lumen-core/component-icons`, a small generated copy. The React root's unbundled module graph falls from 2,464 to 314 modules, `@santi020k/lumen-react/server` from 2,178 to 29, the Elements root from 2,311 to 158, and the core root from 2,266 to 113. Production bundles are unchanged.

- Use the shared text roles for web headings, editorial copy, controls and labels. Preserve minimum input sizes and scale calendar arrows and rating stars with body text.

- Stop publishing declaration maps. Every `.d.ts.map` pointed at a `src` folder that no package
  publishes, so editors could not follow them. The packages drop 3,529 files and about 1.85 MB, 2,887
  files and 1.3 MB of them from `@santi020k/lumen-react-native`, which also stops shipping
  `dist/static-icon-exports.generated.*`, about 485 KB that its `exports` map never exposed. Inside
  the repository the maps still link workspace packages to their sources.

- Release completed icon requests, including unknown names, and retry failed requests on the next React server render. Clear stale Elements artwork when the requested icon changes during loading.

- Keep script-driven transitions in sync with CSS motion intensity and respect reduced motion across nested presets and shadow hosts.

- Validate copied phone edits when the engine loads in React and React Native, including React Native fields with an empty country list. Honor explicit Elements phone errors while validation is unavailable.

- The installed `AGENTS.md` adds a one-screen signature card for the common components and the
  shadcn/ui and Radix names Lumen doesn't have, so agents can write first and check with types or
  `lumen_validate`.

- Keep the theme chosen by ThemeScript when a toggle mounts. Ignore retired saved values and preserve choices across page swaps when storage is read-only.

- Accept Motion 15 for the optional `motion` peer of `@santi020k/lumen-react/motion`
  (`^14.0.0 || ^15.0.0`). The Motion wrappers use the same public API in both majors.

- Updated dependency: @santi020k/lumen-core@7.0.0

## 6.2.0

### Minor Changes

- Expose stable styling slots for Hero, PageHeader and SectionHeader and apply preset typography to their titles. Hero now wraps long action labels and accepts CSS custom properties for title size, line length, vertical padding and the gap beside media. The Astro editorial template reserves its largest heading for the cover and fits its article grid to the available space.

- Add an opt-in workspace panel stylesheet with a stacked header and an optional responsive side rail.

### Patch Changes

- Mirror the Switch thumb in right-to-left layouts. The off position starts on the right and the thumb moves left when checked.
- Updated dependencies [`d89b7fb`, `d89b7fb`]:
  - @santi020k/lumen-core@6.2.0

## 6.1.0

### Patch Changes

- Select the character in a clicked or tapped `InputOTP` segment so typing replaces it and Backspace or Delete removes it, including the last remaining digit. Empty segments still place the caret at the end, and keyboard navigation keeps its collapsed caret behavior.

- [`895e54b`](https://github.com/santi020k/lumen/commit/895e54bf4ae38b2ba7772bbddeace032b8c65025) Thanks [@santi020k](https://github.com/santi020k)! - Keep pressed controls under the pointer while a reveal enters. `ScrollReveal`, `RevealGroup`, and `SplitText` finished their entrance whenever focus entered them, so a mouse press that focused a link or button moved it between the press and the release and the click was lost. Keyboard focus still finishes the entrance at once; a pointer press now keeps the entrance running and leaves the reveal shown. `MotionGroup` likewise no longer finishes an entering item on a press. `Parallax` now drops its `zoom` under `prefers-reduced-motion: reduce` and inside `data-ui-motion="reduce"`, so resting media shows whole instead of cropped.

- [`df71645`](https://github.com/santi020k/lumen/commit/df71645bec58a35a983b466f645268bc0090e641) Thanks [@santi020k](https://github.com/santi020k)! - Add a subtle token-driven entrance animation to visible CopyButton copied and error feedback across web adapters, while keeping feedback immediate when reduced motion is preferred. Regenerate shared component styles and the bundled Dioxus stylesheet.
- Updated dependencies [[`895e54b`](https://github.com/santi020k/lumen/commit/895e54bf4ae38b2ba7772bbddeace032b8c65025), [`df71645`](https://github.com/santi020k/lumen/commit/df71645bec58a35a983b466f645268bc0090e641)]:
  - @santi020k/lumen-core@6.1.0

## 6.0.0

### Major Changes

- Remove the Card `variant="glass"` alias. Use `glass`, `glass="subtle"` or `glass="strong"`
  instead; `Stat variant="glass"` is unchanged.

- Remove the legacy PhoneInput `countries` picker. Pass `countryOptions` (`LumenPhoneCountry[]`, for
  example from `getLumenPhoneCountry`) to restrict or reorder countries; per-option `disabled` is no
  longer supported. When `countryOptions` drops the selected country, PhoneInput falls back to the
  default country, else the first option, and reports it through `onValueChange`.

- Remove the 48 renamed Lucide icon re-exports (for example `CircleAlert`, `Trash2`, `Bold`) from the
  static web icon exports. Import the current names (`CircleExclamationPoint`, `Trash`, `LetterB`);
  `docs/releases/v6.0.0.md` lists every rename.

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

### Minor Changes

- `Table` takes `layout="condensed"`, `stickyHeader` and `scrollCue` (`true` or a label), which
  adds the keyboard scroll region and an overflow-only hint for the `scroll` and `condensed` layouts.
  The hint re-measures when the table grows or is replaced, not only when the region resizes.
  Records and condensed tables respond to the table's width (48rem), not the viewport.

- `DataTable` takes `layout`, `stickyHeader`, `loading`, `loadingLabel`, `loadingRows` (default 3,
  at most 100) and `empty` (default "No records"; `null` renders no row). Columns take `record`
  (`'title' | 'meta' | 'trailing' | 'actions' | 'wide'`; `wide: true` stays an alias) and
  `secondary`, and a narrow table repeats secondary values under the title. Placeholder and empty
  rows are never selected, sorted or counted. `stickyHeader` makes the `Table` or `DataTable` frame
  a focusable region named "Table" unless authored props say otherwise. A sortable header now
  cycles ascending, descending, then the original order, matching Astro and Elements; with
  `multiSort` it still toggles between ascending and descending. The loading `role="status"` is
  always rendered and filled only while loading, so screen readers announce loading that starts
  after the table renders.

- `DataTableView` gives the `Table` or `DataTable` it renders a sticky header by default (36rem
  cap), sets `data-ui-density="compact"` on its root for compact density, which also tightens its
  own search, filter and pagination controls, and reports empty results through its own status
  instead of an inner empty row. Tables nested in its cells or details rows keep their own defaults.

- `Avatar` takes `size` (`'sm' | 'md' | 'lg'`). `Badge` takes `variant="info"` and `dot`.
  `Progress` takes `showValue` and `valueLabel`; `valueLabel` also sets `aria-valuetext`.

- `Table layout="records"` now restores the semantics its stacked display drops. It adds
  `table`, `rowgroup`, `row`, `columnheader`, `rowheader` and `cell` roles where none is written and
  copies each column header into its body cells' `data-label`, which the records CSS shows as the
  cell label with empty alternative text. Labels follow colspan and rowspan and stay current as rows
  change. Hand-written roles, `data-label` values and `ui-table__label` children are kept, and
  `data-label=""` hides a cell's label. React binds it when the table mounts.

- Add `ui-table__cell--actions` for a table row's action buttons or menu trigger. The column hugs its
  content at the row end; in `layout="records"` the cell moves to the end of the record's first line
  and hides its label.

- Ship a small declaration file for each public component at `dist/types/<component>.d.ts`. It holds
  the component, its parts and their props with JSDoc, plus the import line and stylesheets to load;
  `dist/types/index.json` lists every file. Each file includes the `@santi020k/lumen-core` types it
  uses, except those that need another package's types. An agent checks a component's props in about
  1 KB instead of searching the bundles or the 72 KB `dist/components.d.ts`.

- `SiteHeader` adds `collapse="sheet"` and `closeLabel`. The sheet opens through the Popover API
  before hydration.

- Add `SearchDialog`, with a `search` provider prop, and `SearchDialogTrigger`, also exported from
  `@santi020k/lumen-react/components/search-dialog`.

- Add `DialogForm` with `submit`, `failureMessage`, `onSuccess` and a `({ errors, pending })` render
  child. `Dialog`, `AlertDialog` and `DialogClose` refuse dismissal while it is pending, with no
  `dismissOn*` props to wire.

- Add `InlineEdit`, controlled or uncontrolled, with
  `onValueChange(value, { name, previousValue, preventDefault })`.

- `Grid` and `Stack` rendered with `as="ul"` or `as="ol"` drop the browser bullets, indent and
  margins. Add `role="list"` so Safari keeps announcing the list.

- Localize Kanban requested, completed and failed announcements with shared locale defaults and
  safe message templates. Astro and Elements accept explicit application-owned move results; React
  useKanban exposes announcement state, live-region props and a result-reporting method. Accepted
  requests and callback promises never imply a persisted move. Preserve cancellation and callbacks,
  scope feedback to its board and move detail, repeat identical messages and clean up pending work.

- Add an opt-in `layout="responsive"` to Dialog. It stays a centered panel on wide screens and becomes
  a full-width bottom drawer at 40rem and below, sliding up from the lower edge. Its last region, a
  footer or a closing body, stays clear of the home indicator. It stays the same dialog element, so
  typed values survive a rotation. `centered` remains the default.

- Add cycle-safe collection movement, optional table width/order/pinning controls, and reviewed record
  editing with retained drafts and uncertain-outcome reconciliation. Ship complete React record,
  conversation and collection recipes with runnable local demonstrations. Conversation recipes include
  separate threads, editable response versions, cancellable uploads and streaming, citations, tool
  activity and explicit approval callbacks without automatic persistence.

- Add three optional product themes with bundled open-licensed fonts. Luminous pairs cool neutrals and cyan-teal actions with Manrope, pill buttons and soft brand-tinted shadows. Luminous remains an optional product theme. Voltage is a dense product theme with graphite neutrals, indigo actions, Inter, tabular numbers, ring outlines and compact controls on fine pointers. Signal is a graphic theme with vermilion actions, Bricolage Grotesque display headings, 1.5px ink borders and solid offset shadows. Import `styles/themes/<name>.css` and set `data-lumen-preset="luminous|voltage|signal"` on the web; each stylesheet self-hosts its OFL font from `fonts/` and loads it only when themed text renders. React Native, SwiftUI and Compose expose the same themes with bundled variable fonts. Font licenses ship in `FONT_NOTICES.md`.

- Adopt Theme 4 neutral surfaces with violet accents for the santi020k themes and refresh
  compatible runtime dependencies. Preserve accessible muted text contrast across web and
  native adapters. The documentation shell now uses self-hosted Inter typography.

  Consumers using the santi020k themes should review their visual baselines and custom color
  overrides. Other Lumen theme typography remains unchanged.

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

- Add `CharacterCount` to show the characters left for an input or textarea. Pair it with
  `controlId` (Elements: `for`) or let it find the control of the enclosing `Field`; it adds itself
  to the control's `aria-describedby`. It counts grapheme clusters with `Intl.Segmenter` (code points
  otherwise), localizes `{count}` templates with `Intl.PluralRules`, and sets `data-state` to
  `within`, `near`, or `over`. A polite live region announces only when typing crosses `announceAt`
  thresholds (default 20, 10, and 0 left), goes over the limit, or returns within it, and stays silent
  during IME composition. It never truncates input: validate the limit in the form with the exported
  `countLumenCharacters`.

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

- Make React Transfer interactive with controlled and uncontrolled target membership,
  disabled items, named form values, and form reset handling. Add hover and keyboard
  focus behavior to Elements HoverCard and React HoverCard compound children.

  React HoverCard accepts PopoverTrigger and PopoverPanel children plus controlled
  or uncontrolled visibility. Existing static children remain supported.

  Keep hover previews open briefly while the pointer crosses the gap to the panel.
  Cancel pending hover dismissal when focus or the pointer returns.

  Refresh the packaged native catalog with the ArkUI pilot foundations and selection controls.

- Make Popconfirm interactive in React and Web Components with accessible triggers,
  confirmation and cancellation handling, keyboard dismissal, and focus restoration.

  React Popconfirm now requires a single trigger element or text child (single-child fragments
  are supported). Its `onCancel` prop handles the Cancel button rather than a native root cancel
  event. Handle the confirmed operation in `onConfirm`; dismissing the panel does not perform it.

- React Popconfirm joins text and number children, such as `Delete {name}`, into one text trigger,
  so interpolated labels render instead of throwing. `null`, `undefined` and boolean children are
  ignored, as React ignores them. Several elements, or elements mixed with text, still throw a
  `TypeError` that names the accepted children; wrap them in one element.

- Refine the v6 web design language with flat content surfaces, opaque tonal card groups, theme-aware
  balanced headings, and quieter secondary actions. Interactive cards expose focus feedback; buttons
  use motion-aware press feedback without shifting their pointer targets on hover. Segmented tabs
  keep visible selection in forced colors. Paper, Voltage, and Signal retain distinct editorial,
  product, and expressive treatments. Existing component APIs and palette tokens are preserved.

- Add interactive React parity to `Cascader` and `Tour`:

  - `Cascader` adds `value`, `defaultValue`, `onValueChange`, `disabled`, and `CascaderOption.disabled` propagation, `usePopover` disclosure and positioning, full column keyboard navigation, focus restoration before `ui:cascader-change` / `onValueChange`, and form `reset` handling.
  - `Tour` adds controlled/uncontrolled `open`, `defaultOpen`, `onOpenChange`, `step`, `defaultStep`, `onStepChange`, `prevLabel`, and `label` (`Guided tour` default), drives the root `hidden` attribute from the open state instead of a `hidden` prop, manages target positioning and step focus, handles `Escape` and `[data-ui-tour-open="#id"]` triggers, and restores opener focus on close.

- Add standalone interactive activation parity to React `Toggle`:

  - Support uncontrolled `defaultPressed`, externally owned `pressed` / inherited `aria-pressed` (with `pressed` taking precedence), `onPressedChange`, and `controlled` / `data-ui-controlled` modes without changing static SSR markup.
  - Compose consumer `onClick` ahead of a bubbling, cancelable `ui:toggle-intent` event (`{ detail: { pressed } }`), honoring `preventDefault()` on either event and blocking activation when disabled (`disabled`, `<fieldset disabled>`, or `aria-disabled="true"`).

- Add roving keyboard focus management to `ToggleGroup` matching the Astro runtime contract while preserving independent `Toggle` activation, controlled state, and SSR markup.

- Add focus-only roving keyboard navigation to `Toolbar` and `Menubar` matching the Astro runtime contract while preserving SSR markup.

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

  React `ReorderableList` cancels a pending or active move when the grabbed item becomes disabled or
  the item identities change, so a drop can't move a disabled item or leave newly added entries out
  of `onReorder`.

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
    overload.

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

- Make React TreeSelect interactive with keyboard navigation, selected values and form
  handling. Align Elements Cascader with Astro availability checks, canceled actions,
  column navigation and focus restoration. Restore Cascader form defaults in both
  Astro and Elements while honoring canceled resets.

  Add ArkUI Progress to the packaged native catalog. The pilot component uses a native
  progress range, finite clamped values and semantic theme colors.

  Distinguish disabled tree and Cascader options with shared semantic styling, and
  prevent unavailable options from receiving hover emphasis.

  Refresh the generated critical stylesheet for the existing responsive Dialog layout.

- Align BarChart with LineChart on a 640 × 240 SVG coordinate frame and expose validated width and
  height across Astro, React, and Web Components. RangeChart and ComboChart also accept dimensions
  and retain their 640 × 320 defaults. LineChart's minimum and custom sizing are unchanged.

  Dimensions below 240 clamp to 240; missing or non-finite values use the family default. Set a
  BarChart width of 480 to retain its earlier proportions. Coordinate sizes control the aspect ratio;
  CSS continues to determine the responsive rendered width.

- Add optional danger and success Button tone independently of visual prominence. Existing variants
  retain their appearance when tone is omitted. Quiet, outlined, supporting, and primary actions can
  now share semantic meaning without sharing visual weight.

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

### Patch Changes

- `Avatar` without `src` now names itself from a non-empty `alt` with `role="img"` and
  `aria-label`, as the Astro component does.

- `Avatar` no longer renders an empty fallback element when only `children` are given, so initials
  passed as children are centered instead of pushed below an empty grid row.

- Stacked `layout="records"` rows now wrap their cells in a flex row instead of a fixed grid, and cells
  use `overflow-wrap: break-word`. A value too long to share a line, such as an email address, takes a
  line of its own instead of breaking mid-word, and figures such as `100%` no longer split across lines.

- Ship `AGENTS.md`, a guide of about 2,400 characters for coding agents. It covers setup, the
  per-component declaration files in `dist/types/`, and listing components with `ls`, so an agent
  doesn't need to read the 109,000-character README. The README links to it near the top.

- Give every component root the theme font. 89 component roots, including `Stat`, `StatGroup`,
  `DataTable`, `Breadcrumb`, `Toolbar`, the charts, the AI components and the layout primitives
  `Container`, `Stack` and `Grid`, set no font, so in an app that styled no `body` they rendered in
  the browser's default font next to components that did. The foundation stylesheet now sets
  `var(--ui-font)` on them at zero specificity. Parts still inherit from their root and `Code` keeps
  its mono font. Your own text inside a layout primitive now follows the theme font as well: if your
  app sets a different font on `body`, set `--ui-font` to that font.

- Stop `ThemeToggle`, `Calendar`, `Rating`, `Transfer`, `Cascader`, `FilterBar`, `DataTable`,
  `DateRangeCalendar`, `DateRangeInput`, `WorldMap`, `DatePicker`, `PasswordField`, `FileUpload` and
  `Code` from bundling the whole icon catalog. Their built-in icons looked names up at runtime, so
  an app that rendered only a `ThemeToggle` shipped about 172 KB of gzipped icon data; it now ships
  2.6 KB. The icons and markup are unchanged.

- Size `Anchor` index numbers and descriptions at 0.75rem, one step below their links, and round the
  `WorldMap` hover label with the theme's `--ui-radius`. Both rules read tokens that Lumen never
  defined (`--ui-text-xs` and `--ui-radius-md`), so in apps that didn't define them either, the
  Anchor meta text took the link size and the label had square corners.

- Fix the `ThemeToggle` hover border outside the Lumen docs site. The conic border read a glow color
  and an angle registration that only the docs site defined, and its spin pointed at keyframes that
  didn't exist, so other apps rendered no border and the border never turned anywhere. The stylesheet
  now ships both, and the highlight defaults to `--accent`. Set `--ui-theme-toggle-glow-color` to any
  CSS color to change it.

- A loading `Button` stays focusable: it renders `aria-busy` and `aria-disabled` instead of the native
  `disabled` attribute and ignores activation, including form submission, until loading ends, so
  keyboard focus no longer drops to the page. An explicit `disabled` is still native. `asChild`
  buttons get the same treatment.

- `BarChart`, `ComboChart`, `RangeChart`, `ScatterChart`, and `CalendarHeatmap` name their plot region
  from `aria-label`, then `heading`, then `labels.chartData`, like `LineChart`, instead of always
  "Chart data".

- `ErrorSummary`, `FieldError`, and `Alert` accept a `ref` to their root element.

- `useFormValidation` shows the browser's validation bubble only when no field error already shows its
  message.

- Polish the Luminous, Voltage and Signal themes on phones. On touch devices and viewports up to 40rem, form fields use 16px text so iOS Safari no longer zooms the page when a field gains focus, and buttons, fields and menu options keep 44px touch targets without a density attribute. On narrow viewports, cards use a 1rem inset so content gets more width. Desktop layouts and the classic themes are unchanged.

- Tune the default Lumen status and chart colors to the brand palette. Danger, success, and warning
  now meet 4.5:1 as text on light surfaces, destructive buttons use white text on a deeper red, and
  chart series 3–8 are less saturated while keeping 3:1 against surfaces.

  Polish component states: loading buttons keep their label, disabled buttons use flat neutral colors,
  only solid buttons lift on hover, the select chevron is a line chevron, glass fields keep a visible
  border and chevron, and an alert with a leading icon places it in its own column with a tone color.

  Remove doubled table borders: the last body row and its row header no longer draw a line under
  the frame, row headers share the body divider tone, prose table rules no longer restyle Table or
  DataTable markup, and sticky-column tables give the whole header row the pinned cell's fill.

- Select compact bar-chart category labels using their enlarged rendered font size. Responsive
  labels retain endpoint context and readable spacing while every bar, full tooltip, and accessible
  data-table row remains available. Label density adapts without client JavaScript.

  The shared `getLumenChartCategoryTicks` helper accepts optional `fontSize` in SVG user units.
  Omitting it retains the existing 11px estimate.

- Space an icon from the label inside `Badge`, as a status dot already was. A badge such as
  `<Badge><Icon name="layout-template" />Templates</Badge>` no longer renders the icon touching its text.

- `ButtonLink` in Astro and React now renders an unsupported `variant` with the default `primary`
  style. A Button-only value such as `destructive`, or any other value from untyped markup, previously
  produced a link with a border and minimum height but no button padding or colors. Core exports
  `normalizeLumenButtonLinkVariant` and `lumenButtonLinkVariants` so other adapters can share the same
  rule. TypeScript still rejects unsupported values; valid variants render as before.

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

- Refine empty states, steppers, disclosures, resizable handles, and input group addons.

  - Empty gives its first heading a semibold title and the following paragraph a muted hint, with a
    slightly stronger dashed border.
  - Completed Stepper steps fill with the brand and show a check. The numeral stays available to
    assistive technology, and progress uses one accent.
  - Accordion and Collapsible indicators stay neutral on hover and when open. The
    `--ui-disclosure-*` properties still override them.
  - Resizable handles are a hairline with a 0.75rem hit area, plus a grip on hover, focus, and drag.
  - InputGroup text addons are muted segments separated from the field by a hairline.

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

- Keep chart ticks within explicit domains at large numeric offsets and preserve React Sidebar callback-ref cleanup when it collapses into a sheet.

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

- Fix React ref/handler composition, Tabs indicator binding, Dialog alert prop forwarding,
  useResizable state stability, and Web Component parity for ThemeToggle, LanguageToggle,
  DropdownMenu, Rating, Toast, VisuallyHidden, and ToolActivity.

- `useThemeToggle` no longer writes a theme when it mounts. It reads the theme from the document
  root, so a page that sets `data-theme="dark"` or a custom theme keeps it, and it follows changes
  other toggles make. On mount it only restores a choice saved by an earlier toggle. Server rendering
  reports `defaultTheme`, so hydration matches, and the reveal overlay now starts from the page's own
  background instead of fixed santi020k colors. The React docs shell starter marks its theme toggle
  with `aria-pressed`.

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

- `Watermark` now draws its tiled text with `Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI,
  sans-serif`, the system-safe tail of the Theme 4 sans stack. It previously kept the Lumen 5
  `Montserrat, Avenir Next, Segoe UI, sans-serif` stack. The tile is an SVG data-URI mask, which can't
  load the self-hosted `Lumen Inter` face, so it uses an installed Inter when one exists and otherwise
  the platform UI font. `lumen-dioxus` emits the same markup, and the MCP component snapshot shows the
  new source.

- Fix `WorldMap` zooming to the wrong region for people who prefer reduced motion. The global
  reduced-motion reset gave the map a 1ms width transition, so `initialView="highlighted"`, the fit
  button, and the zoom buttons wrote the scroll position before the map widened and ended at the top
  left corner. The map plot no longer transitions its zoomed width.

- Keep chart value labels readable in compact containers. Gutters are reserved at the font size the
  labels render at, and when the available width can't keep the text readable, the plot scrolls
  inside its keyboard-accessible viewport. Line and Combo charts draw declared solid, dashed and
  dotted series strokes, and `PieChart` accepts `presentation="bare"` in every web adapter.

  Elements `DataTable` accepts typed `columns` and `rows` properties, or JSON attributes, using
  Astro's text-only cell contract. It generates semantic records labels, keeps numeric presentation,
  and reuses sorting and selection. Authored table children still work when `columns` isn't set.

- Updated dependencies [`0a8b437`, `e91f7ac`, `f384c9e`, `78bab55`, `0a8b437`, `811fcb0`, `ace4d76`]:
  - @santi020k/lumen-core@6.0.0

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

- Keep toast dismissal timers independent of sibling updates. Guard ListBox interaction while
  disabled, loading, composing, or canceled, including controls within a disabled fieldset.

- Preserve consumer focus changes and rapid DatePicker reopens across shadow roots. Restore
  uncontrolled InputOTP defaults after accepted resets, preserve controlled updates, follow live
  form ownership, and cancel pending reset work on unmount.

- Leave canceled, composing, and Alt-, Ctrl-, or Meta-modified Mentions keyboard events to the
  consumer. Preserve ordinary Enter and Shift+Enter selection, and document distinct explicit
  names for multiple Segmented controls without changing their default form submission name.

- Updated dependencies [`77f02b8`, `77f02b8`, `77f02b8`]:
  - @santi020k/lumen-core@5.3.0

## 5.0.0

- Add selective Field, FieldError and Checkbox entries sharing the catalog implementations.

- Use warm paper and charcoal surfaces, clearer muted text and coordinated cyan chart accents in the default palette.

Expose selective Card and Input entries, with packed subscribe-form delivery budgets.

### Major Changes

- Ship Lumen light and dark in selective CSS. Add Studio, santi020k, Paper, Field, and glass independently with optional style imports. Paper and Field support light and dark reading surfaces and forms. The full stylesheet includes every appearance. The santi020k web theme includes the website’s editorial type, section spacing, paper cards, ink actions, and shared website colors from `@santi020k/theme/site.css` with increased-contrast support.

- Deliver shared foundation and component CSS through the existing packages. Astro components now
  import their own styles automatically; React and Elements can import `styles/foundation.css` once
  and `styles/components/<kebab-name>.css` where needed. Full and critical styles remain supported.
  Icon defaults use low specificity so component state and sizes survive shared CSS chunk ordering.
  Generated style dependencies include manual-copy recovery and dynamically created toasts.

  Web adapters no longer install the umbrella CLI or expose its binary. Install `@santi020k/lumen`
  as a development dependency to continue using `lumen add`, discovery, and diagnostics. Runtime styles
  resolve through Core, so adapters no longer require the umbrella package or its TypeScript tooling.

### Minor Changes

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

- Add an opt-in editorial Code appearance with a code icon and visible localized copy feedback. Make block headers wrap at narrow widths and keep copy targets at least 44px without scaling on press. Improve code printing and adopt compact, expandable examples with exact-source copying and overflow hints in the documentation.

- Add an opt-in editorial Prose appearance across the web adapters, with a configurable reading measure, clearer section hierarchy, attributed quotations, and connected native figure captions. Keep authored HTML and component-owned figures intact, including Code and charts.

  Adopt the shared appearance in documentation migration/theme guides and expand the editorial article guide with semantic quotations and media.

  The editable article-reading recipes print article text without contents controls or reading progress.

- Refine editorial Code headers with deliberate metadata hierarchy, a restrained surface, and a distinct copy control that adapts to narrow containers.

  Add opt-in sticky first columns to Table across web adapters. Row identifiers remain visible during horizontal scrolling, respect RTL, and return to normal flow in narrow containers, records layouts, and print. Documentation reference tables adopt this mode with named keyboard regions and overflow-only reading hints.

  Documentation code examples expose complete-source manual recovery when clipboard access fails.

- Expose selective reading, search, and dialog controls without importing the full adapter catalog. Full and selective Elements registrations share constructors. Add article-scoped reading progress to React and Elements.

  Narrow per-control entries keep implementation helpers private, and the core loading helpers have a lightweight public subpath.

  Keep focus inside an Elements native dialog when a delayed close event arrives after reopening it.

- Expose matching stable Timeline item, ThemeToggle icon, and WorldMap frame/control parts across web
  adapters. ThemeToggle accepts `--ui-theme-toggle-icon-size`. Elements Timeline decorates native list
  items without replacing their content or listeners and provides a selective registration entry.
  Empty Elements ThemeToggle controls receive accessible default icons and reconnect without duplicate
  click handlers. Doctor guidance recognizes the same shared styling contract.
  Elements SkipLink reveals its host when the native child receives focus and preserves link contrast.

### Patch Changes

- Move focus to local Anchor destinations consistently across web adapters without replacing native
  hash scrolling or history. Preserve modified and canceled navigation and authored tab order,
  use the rendering document in React and Elements, and prevent duplicate Astro runtime ownership.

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

- Copy buttons can write the active code sample to the clipboard from embedded editors such as Figma Desktop.

- Restore the outlines and diagonal strokes of the empty, success, error, and offline illustrations across the web adapters.

- Preserve public Image radius props inside default and editorial Prose. Generic article image rounding no longer overrides `radius="none"` or other explicit Image radii, so a figure can own its outer border and corner clipping without rounded gaps between the image and its caption.

- Preserve the public layer order when component styles load before Tailwind. Keep enhanced native controls hidden and component colors and borders above Tailwind base styles regardless of stylesheet chunk order.

- Preserve React Select ownership when the Astro runtime initializes or observes the same page.
  Expose the existing adapter ownership marker through useSelect root props and exclude those roots
  from Astro Select initialization and outside dismissal. Keep native Astro Select enhancement intact.

- Honor explicit reveal thresholds across web adapters. Keep tall or clipped content visible when its
  threshold cannot be reached, and bypass decorative hiding for keyboard focus and reduced motion.
  Clean up reveal observers on navigation, disconnection, and unmount.

- Clear the native dialog's opposing horizontal inset when centering dialogs and alert dialogs.
  RTL layouts with enlarged text now keep dialog content and close controls inside the viewport.
- Updated dependencies [`1487f80`, `94d13ff`, `73a4b13`, `8ba0ca5`, `3e1d507`, `23d5ef6`, `94cf634`, `d4cb325`]:
  - @santi020k/lumen-core@5.0.0

## 4.3.0

### Minor Changes

- Add an optional Tailwind CSS v4 theme bridge through `tailwind.css`, mapping Lumen semantic colors to utilities that follow root and nested themes. Include the bridge in `lumen init --tailwind`, preserve standalone CSS, and document framework setup, cascade order, component customization, and Preflight choices.

### Patch Changes

- Use the latest visibility change in each observer batch for ScrollReveal and RevealGroup,
  matching the Astro runtime. A stale entry no longer hides newly visible content or disconnects
  a one-time reveal before its latest visibility state is applied. Existing thresholds, reduced
  motion, and repeatable entrances retain their behavior.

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
- Updated dependencies [`27cf27f`, `29e3b05`]:
  - @santi020k/lumen-core@4.3.0
  - @santi020k/lumen@4.3.0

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

### Patch Changes

- ListBox follows external labels across document adoption and ignores non-string runtime selection values.

- [#103](https://github.com/santi020k/lumen/pull/103) [`1b6ca9a`](https://github.com/santi020k/lumen/commit/1b6ca9acaa04a411a93259c1adc35245436f1c99) Thanks [@santi020k](https://github.com/santi020k)! - React DatePicker, Calendar (including `useCalendar` roots), and InputOTP now render
  `data-ui-owner="react"`, and the document-wide Elements enhancers skip owned roots. On pages that
  register Elements before or after a React island mounts, the React DatePicker keeps its trigger id
  and label association, Calendar selections reach React state, and InputOTP segments stay rendered by
  React. Standards-based `data-ui-*` markup and `lumen-*` elements are enhanced as before.

- [#103](https://github.com/santi020k/lumen/pull/103) [`936a640`](https://github.com/santi020k/lumen/commit/936a640b6ec1f9d635f9bb9bee878471996dcab1) Thanks [@santi020k](https://github.com/santi020k)! - Fix DatePicker state when applications load values and provide validation feedback.

  - React reopens the calendar on the current selected month without preventing month navigation.
  - The visible trigger mirrors consumer `aria-invalid`, `aria-describedby`, and `aria-errormessage`
    attributes. Astro and Elements also respond when these native input attributes change.
  - Generated native validation feedback clears after valid values, relevant constraint changes, or
    uncanceled resets. Explicit application errors remain intact.
  - Escape still dismisses React DatePicker when pointer month navigation moves focus to the document.

- [#103](https://github.com/santi020k/lumen/pull/103) [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da) Thanks [@santi020k](https://github.com/santi020k)! - React `DatePicker` places its calendar with the shared floating panel, so short or scrolling dialogs no
  longer clip it. The calendar follows its trigger through scroll and resize, respects RTL, closes on outside
  focus, and restores its styles when it closes. The popover inherits its text color instead of the browser's
  popover default.

- [#103](https://github.com/santi020k/lumen/pull/103) [`bed5ca8`](https://github.com/santi020k/lumen/commit/bed5ca8af0aa9ad14662fbe6b382f37dfefca38c) Thanks [@santi020k](https://github.com/santi020k)! - `InputOTP` and `useInputOTP` leave a paste alone when the consumer `onPaste` handler calls
  `preventDefault()`, matching the cancellation contract of other Lumen handlers.

- [#103](https://github.com/santi020k/lumen/pull/103) [`5b0b231`](https://github.com/santi020k/lumen/commit/5b0b231c327c5ee457a155b66a1ceac5f11ab2a2) Thanks [@santi020k](https://github.com/santi020k)! - `InputOTP` paste now reaches consumer `onChange` handlers, controlled values, and react-hook-form controllers
  once with the sanitized code. Uncontrolled `InputOTP` keeps typed digits without an `onValueChange`, and
  `useInputOTP` notifies `onValueChange` once per input instead of twice.

- [#103](https://github.com/santi020k/lumen/pull/103) [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da) Thanks [@santi020k](https://github.com/santi020k)! - React `ListBox` now exposes one accessible control. The hidden native select leaves the tab order and the
  accessibility tree, and the visible list receives the `label`, `aria-label`, `aria-labelledby`, description,
  error, and required semantics. Label clicks focus the list. Options get stable ids, and
  `aria-activedescendant` follows the active option, starting at the selected one and skipping disabled or
  missing options. An unselected required single ListBox now fails native validation instead of submitting
  the first option, marks the list invalid, and focuses it when it is the first invalid control. A canceled
  form reset keeps the current selection.

- [#103](https://github.com/santi020k/lumen/pull/103) [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da) Thanks [@santi020k](https://github.com/santi020k)! - React `ListBox` `onFocus` and `onBlur` now fire once when focus enters or leaves the visible list, whether
  focus arrives by label click, pointer, keyboard, or the select ref, so touched-on-blur form integrations
  work. The events keep their `HTMLSelectElement` target and form name.

- [#103](https://github.com/santi020k/lumen/pull/103) [`4140c1b`](https://github.com/santi020k/lumen/commit/4140c1b16cb581af41cd19cbab862f1d624c27da) Thanks [@santi020k](https://github.com/santi020k)! - React `ListBox` lists are now named by labels that target or wrap the hidden select, after an explicit
  `aria-labelledby`, `aria-label`, or `label`. Astro and Elements list boxes clear Lumen-generated invalid state
  when the select is valid again, disabled, or no longer required, while consumer `aria-invalid` stays. Leaving a
  react-hook-form `LumenListBoxController` now validates once instead of twice.

- Loading indicators treat non-string runtime `aria-label` and `aria-labelledby` values as unnamed instead of
  throwing. Floating panels skip focus for a malformed `initialFocus` selector and still return their cleanup.
  React `ListBox` keeps its list name current when an external label mounts, leaves, changes its `id` or `for`, or
  is replaced after the first render, and releases the label ids it generated. Skeleton shimmer and pulse stop
  looping under reduced motion in `critical.css`, which omits the full stylesheet's universal reduction.

- [#103](https://github.com/santi020k/lumen/pull/103) [`131c5a9`](https://github.com/santi020k/lumen/commit/131c5a9f75a0b6196574f18c3ebc1451fd78ecd4) Thanks [@santi020k](https://github.com/santi020k)! - Align Select and `useSelect` keyboard and dismissal behavior with the Astro reference. Space opens
  the listbox and selects the focused option unless it continues an active typeahead query, moving
  focus outside the field closes the listbox, and Select passes its `aria-label` or
  `aria-labelledby` to the listbox. Opening with Space, Enter, the arrow keys, Home, End, or
  typeahead now focuses the option after the listbox renders, so the selected option receives focus
  in browsers that cannot focus hidden content.

  Refresh the MCP Select example to include the listbox's accessible name.

- [#103](https://github.com/santi020k/lumen/pull/103) [`131c5a9`](https://github.com/santi020k/lumen/commit/131c5a9f75a0b6196574f18c3ebc1451fd78ecd4) Thanks [@santi020k](https://github.com/santi020k)! - Mirror the Select and NativeSelect chevron in right-to-left layouts so it stays inside the
  inline-end padding instead of overlapping the selected value. The position follows the nearest
  `dir="rtl"` or `dir="ltr"` ancestor, including nested LTR regions, and does not depend on `:dir()`,
  which some consumer CSS pipelines compile into language selectors.
  The generated critical stylesheets retain these inherited direction rules.

- [#103](https://github.com/santi020k/lumen/pull/103) [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da) Thanks [@santi020k](https://github.com/santi020k)! - Add `connectLumenFloatingPanel` to `@santi020k/lumen-core`: one shared placement helper for anchored panels.
  React menus and date pickers now use it, and Astro and Elements date pickers do too, so their calendars
  leave short or scrolling dialogs through the top layer instead of being clipped. Panels close when their
  containing dialog closes, including in browsers that move focus to the page body without a focus event,
  and settle back against their trigger after enclosing transform transitions or animations.

- React `WaterfallChart` and `Histogram` bars render their `label: value` SVG tooltip during server rendering
  instead of an empty `<title>`, without React's title-children warning.
- Updated dependencies [[`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da), [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da), [`80d908f`](https://github.com/santi020k/lumen/commit/80d908f1cc9fbca3c506b3ee4c1eee78695a7a86), [`960b62b`](https://github.com/santi020k/lumen/commit/960b62bdd6f663029e8f43041fb375df3f84bf05), `e65d7e5`, [`131c5a9`](https://github.com/santi020k/lumen/commit/131c5a9f75a0b6196574f18c3ebc1451fd78ecd4), [`14a6191`](https://github.com/santi020k/lumen/commit/14a61912dc0162cd3fc44f8df30ce0c9bf4cd4da)]:
  - @santi020k/lumen@4.1.0
  - @santi020k/lumen-core@4.1.0

## 4.0.0

- Preserve draft validation when a native ancestor cancels form reset after React dispatch.

- Keep PromptComposer form IDs available to external submit controls; resolve CopyButton targets in their owning document and deliver feedback through ToastProvider. Refresh dirty state after native reset default actions, and enforce destination toast limits when records reopen or move.

- Request a valid server page when matching results shrink, preserving controlled view preferences and avoiding duplicate requests.

- Animate bar geometry and filled line-chart areas inside ChartMotion using stable decorative identities, while keeping accessible chart data immediate.

- Add mouse and pen drag panning and extend WorldMap zoom to 800%. Render the selection outline above all country fills with rounded joins so neighboring regions cannot clip it or produce spikes at high zoom.

- Rebuild DeviceFrame hardware with tapered laptop decks, curved desktop stands, rounded phone glass, separate side rails and controls, and tablet home recesses. Support white, black, and custom hex finishes through the color prop or attribute while preserving screen content and iframe viewports.

- Add separate MacBook Air and iPad Pro device presets with a tapered deck and even tablet bezels, and refine MacBook Pro hardware with a display notch and full front edge. Improve DeviceFrame documentation with individual device slides, Lumen content, finish controls, and copyable image, HTML, and iframe examples.

- Add accessible WorldMap zoom in, zoom out, and reset controls across web adapters, with center-preserving scaling, native viewport scrolling, bounded zoom, and localized control labels. Split the dotted and solid documentation examples into independent framework code panels using Lumen semantic colors.

- Add cursor-centered modified-wheel zoom and fitting to highlighted countries, with an optional regional initial view and localized fit controls. Organize npm packages by purpose and add dedicated WorldMap navigation and destination guides with separate framework examples.

### Minor Changes

- Add saved table views, inclusive amount/date ranges, controlled page selection and guarded review workflows. Ship installable React review, import reconciliation and record workspace recipes with synthetic interactive examples. Applications retain persistence, authorization, financial rules and command reconciliation.

  Use the readable secondary text token for description labels on light surfaces.

- Add controlled media viewport, thumbnail and filmstrip primitives, persistent comparison modes, and installable Studio workspace, adjustment and processing recipes. Keep media services and export host-owned. Include interactive qualification examples and native adapter contracts.

- Add coordinated keyed motion, optional semantic visual effects, chart continuity, and application-owned AI surfaces across web adapters. Include installable product blocks, an interactive visual playground, and optional Motion and Rive integration entry points.

- Add WorldMap for Astro, React, and Web Components with dotted and solid styles, highlighted countries, labeled markers, country selection, theme customization, and reduced motion. Ship public-domain country geometry behind an explicit core subpath, with no runtime requests or new dependencies.

### Patch Changes

- Refine DeviceFrame with MacBook Pro, iMac, and Pixel presets, minimalist matte frames, camera details, side buttons, and simple bases. Reserve hardware space for live HTML and iframe content, and let phone images fill the glass. Refresh the interactive gallery and retain all generic device presets.

- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0
  - @santi020k/lumen@4.0.0

### Patch Changes

- [#95](https://github.com/santi020k/lumen/pull/95) [`569dd56`](https://github.com/santi020k/lumen/commit/569dd564a6bd3a857b2d42c610f59735e3785c42) Thanks [@santi020k](https://github.com/santi020k)! - Preserve fallback row identity during client-side DataTable sorting so expanded details, local
  edits, and disclosure accessibility references remain attached to the original record.

- Respect system reduced motion on overlay backdrops as well as panels. Preserve drawer centering inside Stack and Grid instead of resetting overlay margins. Add drawer and sheet previews alongside the dialog in the motion playground, with keyboard, interrupted-close, layout, and system/local preference coverage.

- Initialize native rich-text toolbar toggle states on mount so assistive technology can read their pressed state before the first editing interaction. Preserve external engine ownership of toolbar state.

- Fix four React form correctness issues: `DatePicker` calendar selection now sets the native input
  value through React's value setter so `onChange` fires exactly once; `PhoneInput` defers its form
  reset past the default action and honors a cancelled reset, a disconnected or unmounted control,
  and a controlled value; `DateRangeInput` attaches its reset listener even without `name`, using an
  always-present wrapper ref that respects an explicit `form` id as well as the nearest ancestor
  form; and `Combobox` now supports native form reset, restoring an uncontrolled `defaultValue`,
  preserving a controlled value, and closing options without emitting `onChange`.
- Updated dependencies [[`b5cff90`](https://github.com/santi020k/lumen/commit/b5cff90c682a36b7cc5d51b7f9bc06c34dab2a37), `aca1577`, `647314a`, `71e96d2`, `f112720`, [`6fdb48b`](https://github.com/santi020k/lumen/commit/6fdb48bc21aec3c3c34500d8cb9f5ad1b3b4b566), [`c8d7a4b`](https://github.com/santi020k/lumen/commit/c8d7a4b7a529d6f7a06209103c0ee9790a040ca2)]:
  - @santi020k/lumen@4.0.0
  - @santi020k/lumen-core@4.0.0

- Add DeviceFrame for laptop, desktop, iPhone-style, Android-style, and tablet demonstrations with
  slotted HTML, images, fixed iframe viewports, orientation, shell tones, and configurable screen sizes.

- Add dependency-free presence motion with shared timing, fade/slide/scale presets, abortable enter/exit effects, and reduced-motion support. Smooth native disclosure transitions progressively enhance supporting browsers while retaining immediate native toggles elsewhere. Add a local reduced-motion scope and an interactive motion playground for component entrances, dialogs, feedback, and list changes.

- Preserve iframe context-menu activation and focus, update date constraints after end-date clamping, and reject non-finite or excessive resizable panel counts before allocating state.

- Validate complete table column and restored state shapes before model or control construction.

- Reject ambiguous table-view column identities, keep filter IDs distinct from toolbar controls and reset uncontrolled amounts to updated defaults without discarding active drafts.

- Validate externally associated required controls and fingerprint adopted checkbox, selection and file state. Preserve collision-safe record details for all string IDs and dismiss date pickers in their owning document.

- Reject malformed table expansion/sort state and handle each owned native form edit once, including portal controls.

- Deduplicate React portal form events against external native listeners.

- Observe externally associated form controls and keep omitted date locales deterministic across server rendering and hydration.

- Assign stable field identities before the first blur validation of unnamed controls.

- Validate and fingerprint form controls in their owning browser realm, including same-origin iframe forms.

- Mark the optional form workflow hooks as a React client boundary and keep initial field-row identities stable through server rendering and hydration.

### Minor Changes

- Add exact localized AmountField drafts across web adapters and a React Hook Form controller.
  Add opt-in MessageScroller following and reader-anchor preservation. Introduce consumer upgrade
  review signals, semantic theme diagnostics, and installable React form and operational-record recipes.

- Add opt-in TanStack-powered React table views with typed record accessors, search, column filters,
  visibility, density, pagination, controlled state and sorting priorities. Preserve application-owned
  cells, actions and server ordering, with an opt-in stylesheet for sticky headers and responsive table-view styling.

### Patch Changes

- Updated dependencies [`6cfcdf7`, `70519e6`]:
  - @santi020k/lumen-core@4.0.0
  - @santi020k/lumen@4.0.0

- Add optional React form workflows for dependent validation, unsaved edits, stable repeatable rows,
  step navigation, and cancellation-safe asynchronous checks. Schemas and persistence remain owned
  by the application.

- Accept chart cursor events from their owning iframe realm and move recreated toast records to the newest stack position.

- Preserve caret navigation within nested editable popup content, and keep FileUpload values uncontrolled for typed and decoded consumers.

### Patch Changes

- Verify that fallback DataTable row identities retain expanded details, local edits, and disclosure accessibility references across client sorting.

- Validate decoded calendar presets and preserve popup focus across callback-only rerenders while using the latest dismissal handler.

- Validate decoded Combobox options and DataTable columns, preserve iframe chart and date-range interactions, clean up owned highlighted-code attributes, and follow current external form owners on reset.

- Position date-range popovers using their owning viewport and honor canceled consumer rich-text commands.

- Dismiss context menus and tooltips on outside interactions, preserve fallback table identities across sorting, restore iframe panel focus, and restart reopened toast lifetimes. Optimize shipped controller modules with the established React build minification.

- Reject duplicate table identities, respect sortable columns, and dismiss date-range popovers when focus leaves their owning document.

- Reject malformed decoded table rows, cells, identities, and sparse collections before sorting or rendering.

- Preserve iframe calendar focus, newest-only toast dismissal, explicit table record identities, legacy read-only phone country submission, and valid decoded annotation axes.

- Keep chart annotation IDs unique, preserve RTL range calendar navigation, and associate phone country values with explicit external forms.

- Validate decoded chart annotations, restore chart legend inspection state on teardown, refresh external image-comparison reset values, restore iframe dialog focus, and preserve uncontrolled filter disclosure state.

- Keep sparkline endpoints circular and line strokes uniform when a chart stretches to fit a wide or shallow container.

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

- Add dashboard filter and change-summary composition, richer responsive React DataTable records and
  shared sorting controls, top-layer React overlays with collision placement and focus handoff, and
  ScatterChart logarithmic X scales, independent formatting, explicit domains, and labeled references.
  Document host-owned freshness, import review, activity inbox, and persistent Kanban recipes.
  Keep controlled filter disclosure under host ownership and advance manual table sorting from the
  authored header state without changing server row order.

- Add DialogHeader, DialogTitle, DialogBody, DialogFooter, and DialogClose across the web adapters. Compound dialogs keep their header and actions visible while long task content scrolls. Close actions honor cancelled clicks and disabled controls.

  FileUpload accepts localized selected-file count labels and clears selected-file feedback after an accepted native form reset.

- Add callback-driven datum actions to all seven React data charts, with localized native buttons
  and matching pointer payloads. Preserve focused action identity across value updates and keep
  Astro's runtime from enhancing React-owned chart roots on mixed-framework pages.

- Add DescriptionItem, DescriptionTerm, and DescriptionDetail for rich description values across the web adapters. Astro and React preserve native definition-list markup; Web Components provide explicit group, term, and definition roles. Long values wrap within their grid column.

- Add Histogram and WaterfallChart to the web catalog with explicit data contracts, shared geometry,
  validation, accessible summaries, and source tables. Add continuous numeric and time axes,
  reference annotations, optional keyboard and pointer inspection, interactive legends, and cursor
  synchronization to LineChart. React supports controlled cursor selection.

  Heatmaps now label axes, display a sequential or diverging color legend, and mark missing cells
  distinctly from measured zero. Duplicate coordinates use the first observation consistently.
  Existing category line spacing remains the default. Native component coverage is unchanged.

- Add ImageComparison for Astro, React, and Web Components with aligned media clipping, a labelled native range control, localized accessible values, and controlled React state. Preserve media framing across reveal changes and support writing direction without pointer-only interaction.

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

- Show category labels and value scales in combo and range charts, with visible line markers in combo charts.

- Keep success Alert and Toast text readable on their tinted surfaces by using the semantic
  ink color. Success borders and backgrounds retain their status color across web adapters.

- Prevent combobox option clicks from submitting forms, preserve application-hidden options during
  filtering, and restore filter-owned visibility on cleanup. Support mounted virtual lists in
  same-origin iframe documents. Respect disabled fieldset ancestors and current form ownership for
  combobox resets. Bind Web Component comboboxes when children arrive or are replaced after connection.

  Compose consecutive functional updates through uncontrolled React hook setters without losing earlier updates or duplicating change notifications.

- Restore the Mentions caret with the committed value instead of a delayed animation frame,
so immediate edits and focus changes cannot be overwritten. Controlled values wait for the
host update and cancel pending caret restoration when the field is edited or blurred.

- Keep disclosure keyboard navigation on available controls: skip hidden and inert regions,
CSS-invisible controls, and native disabled controls while preserving enabled legend actions
and controls restored by removing inert.
- Keep Mentions suggestion buttons out of the form's Tab sequence while retaining keyboard and
pointer selection. Rebind static Astro toast markup after client navigation without duplicating
Escape dismissal or the document toast API.

- Reduce published web artifact sizes within the existing v4 budgets. React compacts its component build
  without renaming identifiers, Web Components use native private methods for internal behavior, and
  the shared stylesheet retains the same rules with concise section comments. Public APIs stay unchanged.

- Keep anchor navigation working with malformed fragments and short pages. Preserve native dialog autofocus, dismiss only genuine backdrop presses, and restore anonymous triggers without requiring a secure-context UUID API. Clear phone validation references when their error element is removed. Keep React and Elements tab keyboard navigation within its own tab group and skip disabled tabs across all web adapters.

- Refine web chart presentation with responsive plots, fading area fills, quieter grids, compact
  legends, clearer typography, and a floating inspection panel that stays inside the chart. Improve
  heatmap legend alignment and preserve all row labels at narrow sizes. The default line aspect ratio
  is wider and pie charts are more compact; existing data contracts and imports remain unchanged.

- Repair chart data disclosures with full-width controls, bounded keyboard scrolling, and sticky
  headers across the web adapters. Add WaterfallChart and Histogram to React Native, SwiftUI, and
  Compose, with matching invalid-input behavior, exact values, and native expandable data lists.

- Initialize native rich-text toolbar toggle states on mount so assistive technology can read their pressed state before the first editing interaction. Preserve external engine ownership of toolbar state.

- Fix four React form correctness issues: `DatePicker` calendar selection now sets the native input
  value through the native prototype setter, deliberately bypassing React's tracking, so `onChange`
  fires exactly once; `PhoneInput` defers its form reset past the default action and honors a
  cancelled reset, a disconnected or unmounted control, and a controlled value; `DateRangeInput`
  attaches its reset listener even without `name`, using an always-present wrapper ref that respects
  an explicit `form` id as well as the nearest ancestor form; and `Combobox` now supports native form
  reset, restoring an uncontrolled `defaultValue`, preserving a controlled value, and closing options
  without emitting `onChange`.

- Focus the popup trigger on pointer activation so popovers with arbitrary content keep an Escape
  dismissal path in Safari. Honor canceled activation and preserve menu item focus and application-owned
  positioning.

- Preserve accessible scatter datum actions alongside reference overlays and independent axis
  formatters. Keep pointer targets usable at domain boundaries while clipping visual marks and
  references to the plot. Retain keyboard-accessible chart data tables across the web adapters.

- Updated dependencies [`dcbb1c0`, `c71c50a`, `7163f95`, `ef5187d`, `788125f`, `55a1032`, `551f903`, `1150318`, `19964b1`, `20aa235`, `85f332c`, `0ea4a4e`, `3cc6c23`, `bd11bc0`, `4ba4561`, `7a17060`, `79d9b0a`, `11c8574`, `edf9cbe`, `a5d6fe4`, `07a4a31`, `4dbb3b0`, `059aae9`, `bd11bc0`, `aba0839`]:
  - @santi020k/lumen-core@4.0.0
  - @santi020k/lumen@4.0.0

- Updated dependencies []:
  - @santi020k/lumen@4.0.0
  - @santi020k/lumen-core@4.0.0

- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0
  - @santi020k/lumen@4.0.0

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

- Fit line, bar, scatter, range, and combo chart geometry to the available container width. Keep every plotted value visible on phones with readable axis text and a compact plot height, and resize when the container changes.

  Fit web bar charts to narrow cards across Astro, React, and Web Components, reserving more room for horizontal category labels and spacing value-axis labels to avoid overlap.

- Validate decoded heatmap cells through the shared normalizeLumenHeatmapData helper before geometry or native category formatting. Fail closed for malformed rows while preserving unavailable measurements. Execute React rich-text toolbar and keyboard commands in the editor root's owning document, including same-origin iframe portals.
- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0

- Validate decoded BulletChart range containers and avoid formatting invalid measurements. Fall back safely for malformed decimal locale tags. Resume React toast timeouts after keyboard focus leaves while preserving overlapping hover pauses. Remove only enhancer-owned Code copy controls and focus attributes when configuration changes, and cancel stale clipboard feedback.
- Updated dependencies []:
  - @santi020k/lumen-core@4.0.0

- Reject malformed Astro Bullet range containers, exclude missing heatmap observations from drilldown formatters and targets, keep generated code-region names current after label updates and reconnects, and safely format native image comparison percentages with malformed locales.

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

## 3.0.1

### Patch Changes

- [#88](https://github.com/santi020k/lumen/pull/88) [`b4af91a`](https://github.com/santi020k/lumen/commit/b4af91a087644fcb430a0e0895eafd4a60a1c251) Thanks [@santi020k](https://github.com/santi020k)! - Prevent line-chart value labels from being clipped by sizing the SVG plot padding from the formatted axis values across Astro, React, and Web Components. Chart data disclosures now use a clear, touch-friendly open and close control instead of the browser's cramped default marker.
- Updated dependencies [[`b4af91a`](https://github.com/santi020k/lumen/commit/b4af91a087644fcb430a0e0895eafd4a60a1c251)]:
  - @santi020k/lumen@3.0.1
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
  - @santi020k/lumen@3.0.0

## 2.1.0

### Minor Changes

- Complete the v2 consumer-improvement contracts: localizable chart support copy, semantic native
  chart references and datum tones, richer SwiftUI form composition, adaptive native layouts,
  success actions, contextual React Native fields, complete CopyButton and reveal semantics,
  component-aware diagnostics, explicit shared-library integration boundaries, packed Astro runtime
  coverage, rendered migration checks, and adoption-ready registry output.

### Patch Changes

- Keep inactive CopyButton feedback hidden so only the current state is visible.

- Updated dependencies [`da315f0`, `da315f0`, `42b9f27`]:
  - @santi020k/lumen@2.1.0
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
  - @santi020k/lumen@2.0.0
  - @santi020k/lumen-core@2.0.0

## 1.8.0

### Minor Changes

- [#51](https://github.com/santi020k/lumen/pull/51) [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082) Thanks [@santi020k](https://github.com/santi020k)! - Bring Combobox keyboard behavior into parity across web adapters. Registered Elements comboboxes now filter, traverse, commit, dismiss, and restore input focus, while React combobox options support the same roving Arrow, Home, End, Escape, Enter, and Space interactions.

- [#51](https://github.com/santi020k/lumen/pull/51) [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082) Thanks [@santi020k](https://github.com/santi020k)! - Expand pay-only-for-use web delivery with selector-loaded Astro phone and overlay controllers, a grouped
  granular Elements foundations entrypoint, and server-safe React Card, layout, typography, and
  accessibility primitives that are shared with the full client catalog. Add accessible in-memory
  string and numeric sorting to structured React DataTable columns. Publish a generated critical-web
  stylesheet for the essential forms, feedback, navigation, overlay, and data-table surface.
  Keep non-native custom-element dialogs above surrounding content so their controls remain operable on
  mobile layouts.

### Patch Changes

- Updated dependencies [[`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`3fb570d`](https://github.com/santi020k/lumen/commit/3fb570d7226780ce6d0d5ff09d2d22121bf1e7f0), [`09fa666`](https://github.com/santi020k/lumen/commit/09fa666828dbae116b254445de1a33eaee7b54e8), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082), [`888187c`](https://github.com/santi020k/lumen/commit/888187c7f5f244f0bf14610a0fdb2e876dfe7082)]:
  - @santi020k/lumen-core@1.8.0
  - @santi020k/lumen@1.8.0

## 1.7.0

### Minor Changes

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Allow `defineLumenElements` to register an explicit typed component set while preserving the
  complete-catalog default and custom-registry compatibility.

  Add implementation-level Badge, Button, and Card entrypoints for applications that need a small
  granular custom-element bundle.

  Add a server-safe React entrypoint for stateless Badge, Input, Label, Progress, Skeleton, Spinner,
  and Textarea primitives while retaining the full client catalog at the package root.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Bring Combobox keyboard behavior into parity across web adapters. Registered Elements comboboxes now filter, traverse, commit, dismiss, and restore input focus, while React combobox options support the same roving Arrow, Home, End, Escape, Enter, and Space interactions.

- [#43](https://github.com/santi020k/lumen/pull/43) [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105) Thanks [@santi020k](https://github.com/santi020k)! - Add a shared ErrorState contract and accessible recovery surface for unavailable regions and pages,
  with error and offline contexts, compact and page layouts, explicit live-region policy, safe support
  references, application-owned actions, and an error-handling decision guide.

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
- Updated dependencies [[`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`b318703`](https://github.com/santi020k/lumen/commit/b318703196b134d08c9c58c04ed5c743c8b6c105), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb), [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92)]:
  - @santi020k/lumen-core@1.7.0
  - @santi020k/lumen@1.7.0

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
- Updated dependencies [[`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb), [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`909483d`](https://github.com/santi020k/lumen/commit/909483df12f71eca7df403d6ccd4147f7f272beb), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92), [`9b1542a`](https://github.com/santi020k/lumen/commit/9b1542a850392c8dd7d2d8dc63aba19fcdc09c92)]:
  - @santi020k/lumen@1.7.0-rc.0
  - @santi020k/lumen-core@1.7.0-rc.0

## 1.6.0

### Patch Changes

- [#36](https://github.com/santi020k/lumen/pull/36) [`1c4de1b`](https://github.com/santi020k/lumen/commit/1c4de1bbf7d2414896b04c69f2b6810f10b4a0dd) Thanks [@santi020k](https://github.com/santi020k)! - Keep Kanban pointer interactions scoped to their owning board, initialize dynamically added drag handles, and clear React drag state when a pointer is cancelled.
- Updated dependencies [[`1c4de1b`](https://github.com/santi020k/lumen/commit/1c4de1bbf7d2414896b04c69f2b6810f10b4a0dd)]:
  - @santi020k/lumen@1.6.0

## 1.4.0

### Minor Changes

- [#30](https://github.com/santi020k/lumen/pull/30) [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce) Thanks [@santi020k](https://github.com/santi020k)! - Add token-aware `Graphic`, `Backdrop`, and `Illustration` primitives across Astro, React, Elements,
  React Native, SwiftUI, and Compose. Shared decorative presets frame application artwork, add ambient
  patterns behind content, and provide semantic empty, success, error, and offline scenes without
  bundling platform-specific bitmap assets.

### Patch Changes

- Updated dependencies [[`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce), [`6299eae`](https://github.com/santi020k/lumen/commit/6299eaefd2f09d50c10105eb81dc1e21e9e644ce)]:
  - @santi020k/lumen@1.4.0
  - @santi020k/lumen-core@1.4.0

## 1.3.0

### Minor Changes

- [#28](https://github.com/santi020k/lumen/pull/28) [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled and uncontrolled language-toggle behavior across the shared core, Astro, React, and
  Elements adapters, including persistence, document-language synchronization, accessible labels,
  events, and a React hook. Add discoverable dropdown-menu trigger, content, item, separator,
  disabled, and status contracts across Astro and React.

### Patch Changes

- Updated dependencies [[`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75), [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75), [`f2bd75a`](https://github.com/santi020k/lumen/commit/f2bd75a4fcae423d1096bdffc33591025c13eb75)]:
  - @santi020k/lumen@1.3.0
  - @santi020k/lumen-core@1.3.0

## 1.2.0

### Minor Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add controlled Kanban board and column primitives with keyboard, pointer, and touch move requests,
  plus a compact Empty state for dense collection layouts.

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Add a cross-framework ContextNavigation primitive for pairing a stable product, platform, or
  workspace context with an independently named, horizontally scrollable navigation group.

### Patch Changes

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Expose native element refs through the React Avatar and Separator component contracts so shared UI
  packages can replace compatibility wrappers without giving up focus or measurement access. Include
  React Native and the complete Lumen package family in rollout inventories and verification routing,
  and preserve the first repository when an inventory is run without an optional target version.

- [#25](https://github.com/santi020k/lumen/pull/25) [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684) Thanks [@santi020k](https://github.com/santi020k)! - Improve package discovery with framework-specific documentation homepages and npm search keywords.

- Updated dependencies [[`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684), [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684), [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684), [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684), [`2c480eb`](https://github.com/santi020k/lumen/commit/2c480eb61ff3e14d526fd1f528f9c0a7d1591684)]:
  - @santi020k/lumen@1.2.0
  - @santi020k/lumen-core@1.2.0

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

- Updated dependencies [[`6e84499`](https://github.com/santi020k/lumen/commit/6e84499b05e1e3cda0087e686db88663de351c48), [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914), [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914), [`32448b0`](https://github.com/santi020k/lumen/commit/32448b02030177788ebcdbb4ee91eb55f3bbfbff), [`988c097`](https://github.com/santi020k/lumen/commit/988c097967ddfc904e4bf308dadbf9eed153d793), [`46c2aca`](https://github.com/santi020k/lumen/commit/46c2aca5bac0579f8265b77a4991a7c640903914), [`da44247`](https://github.com/santi020k/lumen/commit/da44247c127a77744bdd84ace78b85a9ba586839)]:
  - @santi020k/lumen@1.0.0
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

- [#9](https://github.com/santi020k/lumen/pull/9) [`0b68131`](https://github.com/santi020k/lumen/commit/0b681319874b1ad2f6fe68f68df15dc14c6c0922) Thanks [@santi020k](https://github.com/santi020k)! - Add opt-in, namespaced icon-pack registration and the optional Lumen brand icon package with the
  complete Font Awesome Free brand catalog plus a convenient `brand:x` alias.

### Patch Changes

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Add a polymorphic `as` prop to `Stat` so standalone metrics can use an `article` or `section`
  root while preserving `div` as the default. Add `default`, `accent`, and `glass` visual variants
  across Astro, React, and Web Components.

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Restore the `Particles` primitive as a density-controlled field of softly glowing,
  slowly drifting particles across Astro, React, and Web Components. Keep the
  decorative field static-free when reduced motion is requested.

- [#9](https://github.com/santi020k/lumen/pull/9) [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79) Thanks [@santi020k](https://github.com/santi020k)! - Use the canonical Santi020k Montserrat family stack across Lumen interface text, including generated
  Watermark tiles, while keeping font loading and the `--ui-font` override under application control.
- Updated dependencies [[`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79), [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79), [`0b68131`](https://github.com/santi020k/lumen/commit/0b681319874b1ad2f6fe68f68df15dc14c6c0922), [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79), [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79), [`43197cc`](https://github.com/santi020k/lumen/commit/43197cc6d3c8fd831cb28f247b1212329ab67d79)]:
  - @santi020k/lumen@0.4.0
  - @santi020k/lumen-core@0.4.0

## 0.3.0

### Minor Changes

- [#7](https://github.com/santi020k/lumen/pull/7) [`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f) Thanks [@santi020k](https://github.com/santi020k)! - Add `CodeTabs` to the shared catalog with accessible, synchronized, copyable code examples across
  Astro, React, custom elements, and MCP discovery.

- [#7](https://github.com/santi020k/lumen/pull/7) [`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f) Thanks [@santi020k](https://github.com/santi020k)! - Add a coordinated pnpm consumer rollout command, full-screen dialog layouts across every framework,
  and circular focus treatment for the theme toggle.

### Patch Changes

- [#7](https://github.com/santi020k/lumen/pull/7) [`069b6aa`](https://github.com/santi020k/lumen/commit/069b6aaf1e391aec9830ecaa98a6b9bf8c7420b7) Thanks [@santi020k](https://github.com/santi020k)! - Refine Accordion and Collapsible surfaces with clearer open states, roomier disclosure targets, and more polished hover and focus feedback.

- Updated dependencies [[`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f), [`325ad43`](https://github.com/santi020k/lumen/commit/325ad438380de27f4cba8eda6878a2aad7a2b33f), [`069b6aa`](https://github.com/santi020k/lumen/commit/069b6aaf1e391aec9830ecaa98a6b9bf8c7420b7)]:
  - @santi020k/lumen@0.3.0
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

- [`30f5474`](https://github.com/santi020k/lumen/commit/30f5474844d84e96e5d257e213f5c70afb067a48) Thanks [@santi020k](https://github.com/santi020k)! - Make the React catalog safe to import from Next.js Server Components through an explicit client
  boundary. Adopt React 19 ref props for Button, Link, ButtonLink, and Input, add Button child
  composition, and restore the native numeric Input size attribute while moving visual sizing to
  visualSize.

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
- Updated dependencies [[`e6c1737`](https://github.com/santi020k/lumen/commit/e6c17377f79fc2dc27b88166531175917184fd3b), [`81bf725`](https://github.com/santi020k/lumen/commit/81bf7256a1091b0e05cdbf919b5b42691ab861d8), [`241e1b6`](https://github.com/santi020k/lumen/commit/241e1b6e1d0de6e12e4e0b54a3714d69aba49063), [`485ef4b`](https://github.com/santi020k/lumen/commit/485ef4bc2d56969ba7292ff009c31877cbc3c627), [`d7a8a84`](https://github.com/santi020k/lumen/commit/d7a8a8408c03c0c3005e7f0f515e815b59c51c17)]:
  - @santi020k/lumen@0.2.0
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

- [`d9b8f71`](https://github.com/santi020k/lumen/commit/d9b8f71158b07fce909224a58451f371766ddf4b) Thanks [@santi020k](https://github.com/santi020k)! - Add React and Elements Calendar parity with generated date grids, hidden input values, month navigation, date selection, min/max clamping, and keyboard focus.

- [`d9b8f71`](https://github.com/santi020k/lumen/commit/d9b8f71158b07fce909224a58451f371766ddf4b) Thanks [@santi020k](https://github.com/santi020k)! - Add React and Elements context menu parity with the Astro right-click and keyboard runtime contract.

- [`bb6a229`](https://github.com/santi020k/lumen/commit/bb6a229f43c2684ae92c84d5216ae803eb6b3118) Thanks [@santi020k](https://github.com/santi020k)! - Add data-display parity by wiring Web Components DataTable and VirtualList behavior and by expanding React DataTable and VirtualList data contracts.

- [`d9b8f71`](https://github.com/santi020k/lumen/commit/d9b8f71158b07fce909224a58451f371766ddf4b) Thanks [@santi020k](https://github.com/santi020k)! - Add React and Elements date range picker parity with the Astro native date input synchronization contract.

- [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654) - Expand rich text editors with value-bearing commands, keyboard shortcuts, active toolbar states,
  HTML and text change events, accessible editable props, and richer toolbar/content styling.

- [`8d22caf`](https://github.com/santi020k/lumen/commit/8d22caf1521ddaa663a9f392c5a87cf69cb3d436) Thanks [@santi020k](https://github.com/santi020k)! - Add React and Elements form validation parity with the Astro `data-ui-form` runtime contract.

- [`d9b8f71`](https://github.com/santi020k/lumen/commit/d9b8f71158b07fce909224a58451f371766ddf4b) Thanks [@santi020k](https://github.com/santi020k)! - Add React and Elements InputOTP parity with segmented native-input behavior, sanitization, paste handling, and caret navigation.

- [`b6f7d70`](https://github.com/santi020k/lumen/commit/b6f7d7091f099e964371fd75844eb645e858e866) Thanks [@santi020k](https://github.com/santi020k)! - Add a Lucide-backed Icon primitive with shared full-catalog icon names across Astro, React, and Web Components. Credit the upstream Lucide and Feather creators and ship their license notices with the core package.

- [`4760e13`](https://github.com/santi020k/lumen/commit/4760e13631d7c5f84540eaf5013c22325481a2b7) - Preserve framework-native image optimization, lazy-load native images by default, and add opt-in
  dark-theme inversion for monochrome artwork.

- [`255e9fd`](https://github.com/santi020k/lumen/commit/255e9fd43b1d367418d3b3112bc973f510143356) - Add sixteen components to close the gap with enterprise UI libraries (Ant Design, MUI, Mantine, Chakra, React Aria): Stepper, FileUpload, Tour, Anchor, Segmented, Toolbar, Descriptions, Popconfirm, Transfer, Cascader, TreeSelect, Mentions, QRCode, Watermark, Affix, and SpeedDial. Each ships as a thin, token-driven wrapper across Astro (reference), React, and Web Components, with shared CSS and progressive-enhancement runtime for the interactive primitives (FileUpload drag-and-drop, Anchor scroll-spy, Tour step navigation, Transfer list movement, Mentions autocomplete, Cascader and TreeSelect value selection). Toolbar reuses the existing roving-focus runtime and Popconfirm/Cascader/TreeSelect reuse the popover disclosure runtime.

- [`bf6ea87`](https://github.com/santi020k/lumen/commit/bf6ea8786fdb307bf7b3fc2313e5a2850bfdf579) Thanks [@santi020k](https://github.com/santi020k)! - Add headless React behavior hooks and wired primitives for Dialog, Popover, DropdownMenu, Tabs, Select, Toast, and Tooltip, matching the Astro runtime's ARIA, keyboard, dismissal, and toast controller semantics.

- [`0b0c038`](https://github.com/santi020k/lumen/commit/0b0c03827675cbe9763a15e1e885a4648ea273e8) - Improve SpeedDial with rendered action icons, polished directional motion, an initial-open option,
  and complete click, dismissal, and keyboard menu behavior.

- [`d9b8f71`](https://github.com/santi020k/lumen/commit/d9b8f71158b07fce909224a58451f371766ddf4b) Thanks [@santi020k](https://github.com/santi020k)! - Add React and Elements Resizable parity with pane sizing, generated separator handles, keyboard resizing, pointer resizing, and reset behavior.

- [`b2f179c`](https://github.com/santi020k/lumen/commit/b2f179cc634cb498a9ee3483b602fdbf29055acc) Thanks [@santi020k](https://github.com/santi020k)! - Add React and Elements rich text command parity with the Astro `data-ui-editor-command` runtime contract.

- [`d9b8f71`](https://github.com/santi020k/lumen/commit/d9b8f71158b07fce909224a58451f371766ddf4b) Thanks [@santi020k](https://github.com/santi020k)! - Add React and Elements schedule drag/drop parity with the Astro `ui:schedule-change` runtime contract.

- [`5aab08e`](https://github.com/santi020k/lumen/commit/5aab08e1e765444d16f5e41956dca486128e812f) Thanks [@santi020k](https://github.com/santi020k)! - Add shared ThemeBuilder controller helpers, React `useThemeBuilder`, and Web Components ThemeBuilder behavior for token previews and exports.

### Patch Changes

- [`0b0c038`](https://github.com/santi020k/lumen/commit/0b0c03827675cbe9763a15e1e885a4648ea273e8) - Complete glass surface support for DatePicker and Select across framework adapters, intensity
  variants, fallback styles, documentation, and examples.

- [`cce1501`](https://github.com/santi020k/lumen/commit/cce1501aa26f1b72d166b331fc4fe5d59ab4cc6d) - Prevent closed top-layer floating panels from intercepting pointer interactions, and keep Cascader columns ordered, resettable, and keyboard navigable.

- [`8b02a95`](https://github.com/santi020k/lumen/commit/8b02a957d301db9b66ca613b7b7dc80e2abce626) Thanks [@santi020k](https://github.com/santi020k)! - Fix Combobox option positioning and make the ScrollArea example visibly scroll.

- [`0fd7938`](https://github.com/santi020k/lumen/commit/0fd793833f470373da6e74a5cd22496953ebe402) - Repeat Watermark labels across protected content at the configured gap and rotation instead of rendering a single centered label.

- [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654) - Replace the FileUpload placeholder with a clear upload icon and improve its focus, drag, disabled,
  selected-file, and responsive visual states.

- [`1df25dc`](https://github.com/santi020k/lumen/commit/1df25dce01ef07b91a0e54c76abead493e7a5570) Thanks [@santi020k](https://github.com/santi020k)! - Add glass surface tokens, boolean glass props and attributes, and documentation for supported glass surfaces. Expand glass support across layout, data display, feedback, navigation, and editor-style container primitives with matching Astro, React, and Elements examples.

- [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654) - Replace the browser-native DatePicker surface with Lumen's accessible Calendar popover, including localized display values, keyboard navigation, form-backed values, and matching Astro, React, and Elements behavior.

- [`5ae75c5`](https://github.com/santi020k/lumen/commit/5ae75c5f60b4fb4382bba9c0634bef8c0721fa96) Thanks [@santi020k](https://github.com/santi020k)! - Polish Code block layout so headers avoid control overlap, inline code uses the component palette, framed examples preserve multiline formatting without inheriting global pre borders, and the Astro/React Code components can render a normalized `code` string with lightweight theme-aware token colors.

- [`ffe0107`](https://github.com/santi020k/lumen/commit/ffe0107d26ae36c4e5434f538fdc056e467f2eb9) - Present DateRangePicker as a cohesive responsive pair of custom Calendar-backed fields, expose range state for styling, and synchronize composed React DatePicker children automatically.

- [`971c892`](https://github.com/santi020k/lumen/commit/971c8927b143e84241a83c5e9068314b01a88fde) - Expose the shared stylesheet through every framework package so consumers only install and import
  from their selected adapter. Keep `@santi020k/lumen/styles.css` available for umbrella-package
  consumers.

- [`24990c5`](https://github.com/santi020k/lumen/commit/24990c52f458b4a157d22e197e520fc6eec72ce8) Thanks [@santi020k](https://github.com/santi020k)! - Include glass surface variables in generated ThemeBuilder tokens, CSS exports, scoped previews, Figma color variables, and design-token JSON.

- Updated dependencies [[`b30a72a`](https://github.com/santi020k/lumen/commit/b30a72aec1742b0ce39214fbf299099011d1a510), [`a32b14d`](https://github.com/santi020k/lumen/commit/a32b14ddaac5cd8fcc939ae26008c84479e1ad0f), [`aed151a`](https://github.com/santi020k/lumen/commit/aed151a6ef9f2bf9558dadac328f8f439e73b8c3), [`26053f4`](https://github.com/santi020k/lumen/commit/26053f437784f4f771a7af8ddee8426c5bfc8cc5), [`bf6ea87`](https://github.com/santi020k/lumen/commit/bf6ea8786fdb307bf7b3fc2313e5a2850bfdf579), [`0b0c038`](https://github.com/santi020k/lumen/commit/0b0c03827675cbe9763a15e1e885a4648ea273e8), [`f5c36ab`](https://github.com/santi020k/lumen/commit/f5c36ab1b22daf6f532869c576be97fa22474a43), [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654), [`d802296`](https://github.com/santi020k/lumen/commit/d80229694b15c0c23e8846ed68780fce5222f2dd), [`a32b14d`](https://github.com/santi020k/lumen/commit/a32b14ddaac5cd8fcc939ae26008c84479e1ad0f), [`0fd7938`](https://github.com/santi020k/lumen/commit/0fd793833f470373da6e74a5cd22496953ebe402), [`7c6ad35`](https://github.com/santi020k/lumen/commit/7c6ad35e4d55c8a080bee93e58e5260a4258653a), [`0fd7938`](https://github.com/santi020k/lumen/commit/0fd793833f470373da6e74a5cd22496953ebe402), [`0b6f99e`](https://github.com/santi020k/lumen/commit/0b6f99edf2c3858683ac2370eead964cc618a965), [`64b69c1`](https://github.com/santi020k/lumen/commit/64b69c1ffee89fa43bee7b446ba045a0ffd5f01e), [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654), [`1df25dc`](https://github.com/santi020k/lumen/commit/1df25dce01ef07b91a0e54c76abead493e7a5570), [`c417a07`](https://github.com/santi020k/lumen/commit/c417a0728fe0aebebcf3a8f3b636c03f89ef3654), [`a32b14d`](https://github.com/santi020k/lumen/commit/a32b14ddaac5cd8fcc939ae26008c84479e1ad0f), [`b6f7d70`](https://github.com/santi020k/lumen/commit/b6f7d7091f099e964371fd75844eb645e858e866), [`4760e13`](https://github.com/santi020k/lumen/commit/4760e13631d7c5f84540eaf5013c22325481a2b7), [`255e9fd`](https://github.com/santi020k/lumen/commit/255e9fd43b1d367418d3b3112bc973f510143356), [`5ae75c5`](https://github.com/santi020k/lumen/commit/5ae75c5f60b4fb4382bba9c0634bef8c0721fa96), [`ae13d36`](https://github.com/santi020k/lumen/commit/ae13d363b21dc677dc9a8c16120ae7a07f269390), [`ffe0107`](https://github.com/santi020k/lumen/commit/ffe0107d26ae36c4e5434f538fdc056e467f2eb9), [`bf6ea87`](https://github.com/santi020k/lumen/commit/bf6ea8786fdb307bf7b3fc2313e5a2850bfdf579), [`0fd7938`](https://github.com/santi020k/lumen/commit/0fd793833f470373da6e74a5cd22496953ebe402), [`0b0c038`](https://github.com/santi020k/lumen/commit/0b0c03827675cbe9763a15e1e885a4648ea273e8), [`160fd16`](https://github.com/santi020k/lumen/commit/160fd16ca51104c3d2b217f333b548f6dbc5f37c), [`ffe0107`](https://github.com/santi020k/lumen/commit/ffe0107d26ae36c4e5434f538fdc056e467f2eb9), [`4760e13`](https://github.com/santi020k/lumen/commit/4760e13631d7c5f84540eaf5013c22325481a2b7), [`e5dcf54`](https://github.com/santi020k/lumen/commit/e5dcf54cb2635406a66ca65cfa53d99423d6235a), [`971c892`](https://github.com/santi020k/lumen/commit/971c8927b143e84241a83c5e9068314b01a88fde), [`4760e13`](https://github.com/santi020k/lumen/commit/4760e13631d7c5f84540eaf5013c22325481a2b7), [`5aab08e`](https://github.com/santi020k/lumen/commit/5aab08e1e765444d16f5e41956dca486128e812f), [`24990c5`](https://github.com/santi020k/lumen/commit/24990c52f458b4a157d22e197e520fc6eec72ce8)]:
  - @santi020k/lumen@0.1.0
  - @santi020k/lumen-core@0.1.0
