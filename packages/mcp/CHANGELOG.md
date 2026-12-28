# @santi020k/lumen-mcp

## 7.2.0

### Minor Changes

- Combine rotating borders, shine and moving icons on any Button variant, with TextRoll for an animated label.

- Coordinate fields and actions with five form presets and shared density settings. Compose responsive rows and labelled fields with the Astro and React form-controls entry points.

- Add Orbit, Shine and Launch button variants with a traveling border, a diagonal highlight and a moving icon on hover or keyboard focus.

- Add wave and iris Button fills for pointer hover and keyboard focus, with a static color change for reduced motion.

- Add soft, dashed and raised Button variants and an optional pill shape across Astro, React, Web Components and Dioxus.

- Add segmented progress and rounded avatars across native and web components, animate native step changes with reduced motion support, and add a status dot to GPUI CE badges.

- Add visual upgrade comparisons, Button API guidance, responsive overlay placement and editable React records.

- Compare native component catalogs with the optional `missingOn` filter in `lumen_list_native_components`.

- Look up task recipes alongside component contracts and get correction suggestions for invalid API usage.

### Patch Changes

- Keep React component batches compact by expanding types for requested components and the parts their examples render.

- Share ButtonLink presets and common action groups across Astro and React. React ButtonLink now supports showArrow and newTab.

- Reuse shared button sizes and variants in Astro and React starters and refresh their MCP examples.

- Use shared form presets and labelled controls in Astro and React recipes and starter apps.

- Improve step marker contrast and motion, mirror navigation and counts in right-to-left layouts, and respect menu density in Cascader, Mentions and TreeSelect. GPUI trees now mirror keyboard navigation. ArkUI steps wrap long labels.

- Refresh bundled component sources for motion and reduced motion.

- Update native component guidance for QR styling, local logos and Dioxus Native interactions.

## 7.1.0

### Minor Changes

- Add DotBorder, DotBurst, DotConstellation, DotDrawing, DotScroll, DotSpectrum, DotTrail and DotTransition for interactive dot scenes and action feedback.

- Add DotText for ordered letter reveals, DotMorph for changing SVG marks and DotCursor for local mouse and pen trails. DotField now accepts a speed multiplier from 0.25 to 2.

- Add Living Icons with five action presets, a download progress ring and transitions between selected catalog icons.

- Add particle scenes, 3D geometry, audio visualization, signatures and reusable timeline, gradient and preset editors.

- Add Soft and Inset field styles to SwiftUI, Compose, ArkUI and both GPUI editions. Include the new cases in exhaustive field style switches and use the updated native examples in the component catalog.

- Add ten dot components for typography, title transitions, posters, preview effects and reading progress.

- Add the Dots theme in light and dark. Import `styles/themes/dots.css` and set `data-lumen-preset="dots"` for orange actions, pill controls, halftone cards and dotted progress. Native adapters share the colors and Geist typography. Pair the theme with DotStatus and DotProgress for live feedback.

- Add the opt-in `liquid` property to Button, Tabs, Progress and DotTransition for waves at the press location, a stretching tab indicator, a rising water level and a flowing reveal. All four respect reduced motion.

- Add VoiceRecorder for short voice notes. Record, pause, preview with DotWave, trim the audio and include the WAV file in a form or chat attachment.

- Connect two live elements with `Thread`. A solid, dotted, dashed or glowing line can pulse when the source is activated, flow continuously or stay still. The controls keep their normal actions and keyboard behavior.

- Describe `DotField`, `DotSurface`, `DotVeil`, `DotStatus`, `DotShape`, `DotImage`, `DotProgress`, `DotGlobe`, `DotFlow`, `DotChart`, `DotWave` and `MotionToggle`, with their props and usage for Astro, React, Elements and Dioxus. `Particles` is marked as deprecated, so agents choose `DotField` in new work.

- Show agents how to connect HarmonyOS error summaries to labelled fields and focus a field that needs correction.

- Describe labelled `Field`, `Form submit` and the `ui:form-submit` event, so agents stop hand-writing labels, error paragraphs and pending state.

- Use dotted loading placeholders by default in the Dots theme and add fading dot edges to standard native cards. Set the Skeleton pattern to solid to keep a continuous fill.

### Patch Changes

- Count every finding in `lumen_validate` reports. A report still lists the first 200 findings, but its summary now includes the rest, and an error past the limit makes the code invalid.

- Replace placeholder catalog descriptions, such as "A rating component.", with what each component does, and correct `QRCode`, which renders the code itself.

- Component searches now surface `Combobox` for searchable options and `VirtualList` for large virtualized collections.

- Keep the full component catalog concise while preserving complete descriptions for filtered results. Combined Elements examples now show registration instructions only once.

- Refresh the bundled React Native sources for disclosure, accordion and card motion.

- Refresh the bundled SwiftUI and Compose sources so default Dots skeletons use a solid fill with increased contrast. Explicit patterns still take precedence.

- Keep web component batches smaller by shortening prop and hook descriptions and comparisons with other components. Use `lumen_get_component` for the full text.

- Refresh the bundled native carousel and disclosure data with localized controls, slide positions and states.

## 7.0.0

### Major Changes

- Tools return only readable text by default, written for the model. Clients such as Claude Code gave
  the model the structured JSON instead of the text, and the JSON was larger and harder to read. Pass
  `--structured`, set `LUMEN_MCP_STRUCTURED=1`, or add `structured=1` to an HTTP URL to keep declaring
  output schemas and returning `structuredContent` for programmatic clients.

  `lumen_get_components` text is compact: one line per prop and part, keys only for keyboard support,
  and full detail only for hooks its examples call. Web batches are measured by that text, so about
  twice as many components fit before some are deferred.

- Retire the Lumen 5 migration. `lumen migrate` runs no migration in Lumen 7 and names the CLI that
  still ships the one requested: `npx @santi020k/lumen@6 migrate v5`, or `npx @santi020k/lumen@5` for
  v2 to v4. `migrateLumenVersion`, `formatLumenVersionMigration` and their types, the `--dependencies`
  option and the bundled v5 contract are removed, and 5.x `rollout` and `audit-consumer` targets point
  to the Lumen 6 CLI. `lumen audit-consumer --version 7.0.0` reports the moved phone imports, plus the
  Lumen 6 behavior reviews for consumers still below Lumen 6. The MCP `lumen_get_migration` tool serves
  the `6.0.0` and `7.0.0` contracts and defaults to `7.0.0`.

### Minor Changes

- Expose and recognize IconButton, DialogDescription, TabsContent, TableHeader, TableBody and TableRow in React.

- Recognize the Mono stylesheet in integration diagnostics and expose its platform setup through theme discovery.

- Combine setup and web component contracts with `includeSetup`. Limit project context and repeated examples while retaining complete local validation.

- Add a static JSON search provider and a legal page recipe for Astro, React and Elements. Bring the captcha field recipe to Astro and Elements. Improve critical CSS coverage reports and consumer audits for pnpm and npm.

- Add sticky announcement banners, Markdown rendering for Astro, native form integration for React Combobox, typed date and amount controls, row actions, sign-in recipe hooks, shadcn color aliases and React Native layout primitives.

- Add translated route links to LanguageToggle, submenu items and alternate mobile links to SiteHeader, and shared package manager choices to InstallCommand.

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

- `lumen_validate` names the Lumen form of names and props from shadcn/ui and Radix, such as
  `DialogContent`, `TableRow`, `useTheme`, `onCheckedChange` or `tone`, with an example
  (`unknown-component` and the new `unknown-prop` rule). `lumen_get_setup` for React lists the same
  mapping. On the local server, `lumen_get_setup` and `lumen_get_components` start with the existing
  app's `<html>` appearance, runtime-only values and variants in use.

  A text `lumen_get_components` result now holds about 60,000 characters, so a screen's worth of
  contracts (about 30) comes in one call. A deferred list asks for the same detail, since a summary
  leaves the props out. Structured results keep the 40,000-character JSON budget.

- Include web example icons and optional trigger suggestions in lumen_get_components. React examples use static Lucide imports for known icons.

- `lumen_validate` now warns about design composition, following the brand guidelines: a contained
  Card inside another (`nested-card`), a second primary action in one group
  (`multiple-primary-actions`), glass on a form or behind three or more fields (`glass-dense-form`),
  literal font sizes and spacing outside the `--ui-text-*` and `--ui-space-*` scales
  (`raw-font-size`, `raw-spacing`), a heading that skips a level on the way down
  (`heading-level-skip`) and more than three motion components in one source (`excess-motion`). Each
  is a warning, so `valid` still turns false only on errors. `lumen_get_tokens` lists the eleven type
  roles with their sizes, line heights and fluid ranges, and the `page` spacing role.

- Preview static React Native icon conversions with `lumen codemod react-native-icons` and write them with `--apply`. The command reports dynamic, ambiguous and conflicting props for manual review. CLI and MCP migration guidance cover the new workflow. Rollout and the codemod reject conflicting write and preview flags.

- Follow the softer santi020k 5 palette. The `santi020k-light` and `santi020k-dark` themes, and the
  santi020k named themes for React Native, SwiftUI and Compose, take their colors from
  `@santi020k/theme` 5.0.1: charcoal and soft-white backgrounds, lighter ink and muted violet. Light
  backgrounds move from `#FFFFFF` to `#FAFAFA` and dark ones from `#0A0A0A` to `#141414`. The site
  green and amber are darker in light mode, so light success and warning text now meets 4.5:1 on
  the canvas and surfaces. Filled success buttons in light mode now use
  a white label, at 6.5:1, instead of black, which falls to 3.2:1 on the new green. Dark mode keeps
  the canvas label. `santi020k-mono-light` and `santi020k-mono-dark` keep their ink actions and take
  the new violet for `--ui-website-brand` and their sequential chart colors.

### Patch Changes

- Check versions for every release package and Swift product. Include optional native icon
  dependencies, framework-specific component APIs and installation guidance for GPUI desktop
  controls.

- Include React Native SVG in component installs, add the native picker for date and time fields,
  link LumenPhone for SwiftUI phone inputs, and distinguish the published ArkUI pilot from the v7
  source checkout.

- Keep registry instructions on one terminal line, cap printed diagnostics, identify old workspace
  panel patches and count repeated component lookups once per batch.

- Report the Android compile SDK requirement for Compose and Wear OS and explain how to migrate GPUI
  apps to asynchronous window creation in gpui-kit 1.0.

- Stop publishing declaration maps. Every `.d.ts.map` pointed at a `src` folder that no package
  publishes, so editors could not follow them. The packages drop 3,529 files and about 1.85 MB, 2,887
  files and 1.3 MB of them from `@santi020k/lumen-react-native`, which also stops shipping
  `dist/static-icon-exports.generated.*`, about 485 KB that its `exports` map never exposed. Inside
  the repository the maps still link workspace packages to their sources.

- `lumen_validate` accepts Astro compound parts, such as `StepsItem`, `TabsTrigger` and `TableCell`,
  instead of reporting them as unknown components.

- Include the Compose phone and QR artifacts in component installation instructions, Gradle snippets and version guidance. The base Compose example now uses only the foundation.

- `lumen_search_icons` gives Compose and Wear OS snippets that use `LumenIcons` from
  `com.santi020k:lumen-compose-icons`, which replaces `LumenIconName` in Lumen 7.

- Use the system appearance for SwiftUI preset examples. Explain how to migrate exhaustive scheme switches and Compose sliders, and how to adopt GPUI desktop controls in Lumen 7.

- SwiftUI phone components report `import LumenPhone` and the `LumenPhone` product, which holds the
  phone field in the Lumen 7 Swift package.

## 6.1.1

### Patch Changes

- Adapt the Claude directory plugin to the hosted Lumen catalog. The build, review and migration
  skills use public contracts without local setup commands. The optional reviewer reads project
  files locally. The listing includes the Lumen icon and privacy policy.

- `lumen_validate` suggests DatePicker for a native date input. It accepts the native children that
  Elements DatePicker and DateRangePicker require, and reports a DatePicker trigger that nothing names.
  It finds a picker's parts the way the enhancer does: the first element carrying each marker, never
  inside a template in the picker. It reads character references, comments and textarea text the
  way HTML does.

- Guide web builds and reviews to inspect existing screens and design briefs, choose a layout around the reader's first task and check its reading order at narrow widths. Review repeated layouts, effects and placeholder content against the actual task. Link seven optional art directions to the design playground. Include the updated Hero guidance and editorial template in the bundled reference.
  
  Point agents to eight working Astro examples with copyable briefs and source. Show how to keep key details visible when a visitor changes a product finish or a travel itinerary.

- Use the themed Select for the WorldMap country picker and reuse Lumen buttons and fields in Astro compositions. Guide AI-generated interfaces toward project components built on Lumen and the public controls available in each adapter. GPUI builds use gpui-kit or gpui-component widgets, since lumen-gpui-theme ships none.

- Use a labeled Lumen Input in the data-collections recipe and a Lumen Textarea for Theme Builder CSS output across Astro, React, and Elements. Include both controls in recipe installation metadata.

## 6.1.0

### Patch Changes

- [`bb496a8`](https://github.com/santi020k/lumen/commit/bb496a83abcdd171a1a03c49f20e95ef5759a74f) Thanks [@santi020k](https://github.com/santi020k)! - HarmonyOS setup installs the ArkUI pilot from a pinned checkout using an ohpm file dependency.

- [`895e54b`](https://github.com/santi020k/lumen/commit/895e54bf4ae38b2ba7772bbddeace032b8c65025) Thanks [@santi020k](https://github.com/santi020k)! - Keep pressed controls under the pointer while a reveal enters. `ScrollReveal`, `RevealGroup`, and `SplitText` finished their entrance whenever focus entered them, so a mouse press that focused a link or button moved it between the press and the release and the click was lost. Keyboard focus still finishes the entrance at once; a pointer press now keeps the entrance running and leaves the reveal shown. `MotionGroup` likewise no longer finishes an entering item on a press. `Parallax` now drops its `zoom` under `prefers-reduced-motion: reduce` and inside `data-ui-motion="reduce"`, so resting media shows whole instead of cropped.

## 6.0.0

### Major Changes

- `lumen_get_migration` now serves the Lumen 6 contract by default and accepts `targetVersion` `"5.0.0"`
  or `"6.0.0"`. The retired `"4.0.0"` target is rejected as invalid input; run
  `npx @santi020k/lumen@5 migrate v4` for projects older than Lumen 5. The bundled snapshot drops the
  `migration` field, the retired 4.0.0 contract, keeps `migrationV5` and adds `migrationV6`; the
  release manifest drops the always-empty
  `migration.deprecatedExports` field. The Lumen 6 guidance and the `lumen-migrate` prompt run both
  `lumen doctor` and `lumen audit-consumer . --version 6.0.0`, since Lumen 6 has no source migration.

- `lumen_list_components` returns `{ categories, count, detail }` grouped by category. Without a
  query or recipe it lists names only, about 3 KB for one framework, in `categories[].names`. A
  query, a recipe or `detail: "descriptions"` lists `categories[].components` with one-line
  descriptions instead, about 25 KB for the React catalog where the flat list was 64 KB. Those
  entries list `frameworks` only when the component is missing from a target; collections and recipe
  membership moved to `lumen_get_component`. The `lumen://components` resource keeps the
  descriptions. Clients that read the flat `components` array should iterate
  `categories[].components` and pass `detail: "descriptions"` when they need descriptions.

- `lumen_list_native_components` also lists names only by default, grouped by category in
  `categories[].names`: about 2.5 KB for SwiftUI, where every entry with its availability was
  53,395 characters and went past Claude Code's 50,000-character tool-result limit. A query or
  `detail: "descriptions"` returns the full entries.

- The stdio server registers only the tools the project in its working directory uses, detected
  from `package.json`, `Cargo.toml`, `Package.swift` or an Xcode project, Compose Gradle files, and
  `oh-package.json5`, and defaults `framework` or `platform` to that project. A React project gets
  11 of the 19 tools, which keeps about 3,000 characters of tool definitions out of every model
  request. Scoped servers also narrow each `framework` or `platform` enum and description to their
  targets and list only the components and recipes their targets use as resources: 294 entries for
  React instead of 475. `--target <list>` or `LUMEN_MCP_TARGET` chooses the targets, and `--target all`, or a
  directory with no recognized manifest, keeps every tool. `createLumenServer({ scope })`,
  `parseScopeTargets`, `detectLumenScope` and `resolveLumenScope` expose the same choice.

### Minor Changes

- Add `lumen_get_project`, a local-only tool that summarizes an existing app's Lumen setup: packages,
  root appearance attributes and settings applied only at runtime, stylesheets and page base, and the
  components and variant values in use. Use it before adding a page or building a sibling app. The
  hosted HTTP and Worker servers don't register it, and `@santi020k/lumen-mcp/project` exports the
  scanner.
- `lumen_validate` adds `label-content-mismatch`: a warning when an `aria-label` doesn't contain the
  element's visible text, and a note when it contains it later. On the local server, `projectPath`
  compares the code's variant, tone, size, density, layout and appearance values with the project's
  and reports values the project never uses (`new-variant`).
- React component batches add the props of related parts you didn't request (`parts`) and one map
  of the Lumen types the contracts reference (`types`), so agents don't need the declaration files.

- The hosted server and the Streamable HTTP transport read targets from the URL: `/mcp?target=react`,
  or a list such as `?target=react,swiftui`, registers only those targets' tools (12 for React, which
  keeps `lumen_get_migration` because a URL can't show the installed version). No target, an empty
  one, or `all` keeps every tool, and an unknown target returns `400` with `validTargets`.
  `LumenServerScope.source` adds `'url'`.

- Add `lumen_get_native_components`, which reads up to 30 native contracts for one platform in one
  call. Each package's install and setup, the imports, and API rows several components share are
  listed once, unknown names are in `missing`, and names past about 40,000 characters are in
  `deferred`. Eight SwiftUI contracts at `usage` detail take 17,913 characters, where eight
  `lumen_get_native_component` calls returned 24,918. The native build and review prompts use it.

- `lumen_get_component` and `lumen_get_components` accept names from other libraries. An
  unambiguous one, such as `Modal`, `Snackbar`, `SegmentedControl` or `EmptyState`, resolves to the
  Lumen component and is reported in `requested` (one component) or `resolved` (a batch), and
  another spelling such as `TextArea` or `list_box` finds `Textarea` or `ListBox`. A name that could
  mean several components, such as `Navbar` or `Chip`, or a name Lumen doesn't have, returns up to
  three close Lumen names in `suggestions`, so an agent can ask for what it needs without listing
  the catalog first.

- Add `lumen_get_components`, which reads up to 30 component contracts in one call. It returns each
  contract at `summary` or `usage` detail, one merged import block limited to the requested
  components, their parts and hooks, the stylesheets with the foundation first, unknown names, and
  recipes that already compose several of the components with their `lumen add` command. An agent
  building a screen no longer spends one model request per component. Each entry carries only what
  the selected framework needs: catalog fields, per-component imports and styles are left out, a hook
  such as `useDialog` and attribute rows several components repeat are listed once, and a prop's API
  reference row folds into the prop with its allowed `values`. A result stays under about 40,000
  characters; components past that are named in `deferred` for a later call, instead of overflowing
  the client's tool-result limit. React contracts from both
  component tools also name `typesFile`, the component's generated declaration file in
  `@santi020k/lumen-react`, and recipe results use the registry's one-line descriptions.

- Close the gaps that sent agents from the MCP into Lumen's source:

  - React `lumen_get_component` usage adds `parts`, each public compound part with its props, such
    as `DropdownMenuItem`, `TabsTrigger`, and `ToastProvider`. The package root exports its
    `LumenComponentPartSnapshot` type.
  - `lumen_get_setup` adds `appearance` for web targets: light by default, dark mode through
    `data-theme="dark"` (the CSS does not follow `prefers-color-scheme`), how to wire the theme
    toggle, preset attributes, and `data-ui-density`.
  - `Dialog`, `AlertDialog`, `Drawer`, and `Sheet` list their keyboard and focus behavior.
  - `lumen_validate` accepts React compound parts and the native `<table>` or `<dialog>` child a
    Lumen wrapper requires, while still reporting invented part names and loose native tables.
  - `lumen_search_icons` returns an exact match for each name in a list such as
    `menu, plus, folder` before partial matches, including Lumen 6 replacements.
  - The `Table` example wraps the native `<table>` its contract requires.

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

- Cover the Lumen 6 surface in the MCP catalog:

  - `lumen_get_component`, `lumen_list_components`, and `lumen_search` accept `framework: "dioxus"`
    and return `lumen-dioxus` contracts: crate setup, Rust props, an example, and renderer notes.
    `lumen_diagnose` reports Dioxus coverage, and recipes stay web-only. Component `frameworks` lists
    now include `"dioxus"`; `lumen_validate` and `lumen_get_recipe` still accept only Astro, React, and
    Elements, so filter that value out before passing a component's frameworks to them.
  - The new `lumen_get_setup` tool returns install commands at exact catalog versions, style imports,
    one-time runtime setup, theme steps, and a verification checklist for Astro, React, Elements,
    Dioxus, React Native, SwiftUI, and Compose.
  - `lumen_get_tokens` lists `themes`: the core presets and the optional Classic, Paper, Luminous,
    Voltage, Signal, Studio, and santi020k stylesheet themes, with their attributes,
    stylesheet imports, fonts, key colors, and native APIs.
  - The new `lumen_search_icons` tool finds canonical Lucide and brand icon names with per-target
    usage, and returns the replacement for names Lumen 6 removed.
  - `lumen_validate` reports removed icon names, `Card variant="glass"`, the PhoneInput `countries`
    prop, imports of removed exports, and unknown icon names. Each issue's `ruleId` is a closed enum
    that includes the `unknown-icon` rule.
  - The `lumen-build`, `lumen-review`, and `lumen-migrate` prompts bring the Lumen agent workflows to
    clients that support MCP prompts.

  The snapshot schema version is now 9.

- Add the `lumen_validate` tool. It statically checks Astro, React, and Web Components snippets against
  the bundled contracts and reports recreated `ui-*` components, unsupported literal prop values,
  missing required props, missing alt text and accessible names, palette classes and raw colors,
  wrong-framework imports, native controls with a Lumen equivalent, and missing Astro runtime or
  Elements registration, each with a line, column, and suggestion.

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

- Return smaller MCP payloads so agents spend fewer tokens per call.

  - `lumen_search_icons` accepts an optional `framework`. Each match then carries one `code` snippet
    for that target instead of usage for every target, and the notes cover only that target. React
    snippets import the icon statically from `@santi020k/lumen-react/icons`. Without `framework`, the
    output keeps its usage map.
  - `lumen_get_tokens` lists compact theme summaries by default. Pass `theme` (an id or label) for one
    theme's fonts, key colors, stylesheet imports, and native APIs; an unknown theme is an error that
    lists the valid ids. The `lumen://tokens` resource returns the compact form. The exported
    `getTokens()` now takes `{ theme }` before the optional data snapshot, and `IconSearchReport` is a
    union of the two icon report shapes.
  - The server instructions, `lumen_get_rules`, and `lumen://rules` say to read the rules only when no
    Lumen skill is loaded or the full documentation index is needed.
  - React `lumen_get_component` usage drops Astro markup hooks the React example doesn't use, and React
    and Elements usage drop Astro reference `files`; Astro usage and `source` detail keep both. Web
    usage adds `relatedComponents`, such as `DialogHeader` and `DialogFooter` for `Dialog`.
  - `lumen_get_setup` for React and Elements returns `styles.pageBase`, a body rule that applies the
    canvas, ink, and `--ui-font` tokens, with a matching verification step.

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

- Add compact action rows, controlled toggles and bounded integer value steppers to the watchOS and
  Wear OS adapters. The new controls provide accessible names, disabled states, wearable touch
  targets and safe adjustment at numeric boundaries. Playgrounds include interactive examples, and
  the native registry and AI catalog expose the new watch-only contracts.

  The Wear artifact keeps its existing Compose foundation dependencies. Navigation, rotary input,
  haptics, Tiles, complications, synchronization and background work remain application-owned.

### Patch Changes

- Tools bound their inputs: `lumen_search`, `lumen_list_components` and `lumen_list_native_components`
  reject queries over 500 characters, and component, native component and recipe names over 80
  characters are invalid input. `lumen_check_compatibility` compares at most 100 packages, and each
  `lumen_diff_catalog` baseline section lists at most 2,000 entries with keys up to 80 characters.
  Search ranks each distinct word once, up to 32 words, so a repeated word no longer repeats in every
  result's `matchedTerms`.

- Component examples use each component's own API: Avatar takes initials in `fallback`, Dialog and
  AlertDialog compose their parts with `open` and `onOpenChange`, and Card, DropdownMenu, Tabs, Form
  and DialogForm use their parts.

- `lumen_get_setup` tells web targets to write the app's default `data-theme`, `data-lumen-preset`,
  `data-lumen-palette` and `data-ui-density` on `<html>` in the root document, so a later page,
  session or sibling app can match them. A default set only from runtime code didn't reach a second
  app built from the first app's source.

- `lumen_get_setup` explains that unset web density is the default and that the root
  `data-ui-density="comfortable"` is a step larger than it, unlike Card's `density="comfortable"`.

- `lumen_get_setup` called without components no longer offers the full `styles.css` as an equal
  choice. It says that `lumen_get_components` lists the stylesheets the requested components need,
  and keeps `styles.css` for prototypes, since it loads the CSS of every component and theme.

- React examples for `AppHeader`, `ContextNavigation`, `Hero`, `PageHeader`, `SectionHeader`,
  `SiteFooter` and `SiteHeader` pass named content as props such as `actions` and `brand`. They used Astro `slot` attributes, which React renders in the wrong place. The `Table`
  `layout="records"` row now names the explicit roles and the `ui-table__label` span each cell needs.

- `lumen_search_icons` resolves up to 40 names listed in one query instead of 8, and a list of three or
  more names that all resolve returns just those icons, without partial matches after them.

- The React `Select` example uses the `Select` component with a `Label` instead of building a listbox
  from `useSelect`, and its guidance says a label for its `id`, or `aria-label`, also names the
  enhanced trigger and list.

- The React `ThemeToggle` contract now pairs the button with `useThemeToggle`, which reads, applies
  and saves the theme, and hook options and controller values print their defaults, such as
  `storageKey = "lumen-theme"`.

- `lumen_get_setup` and `lumen_get_component` return complete import statements for multi-line
  examples such as `DropdownMenu`, which previously came back as `import {`. React and Elements
  `lumen_get_component` usage now names the component stylesheet and the foundation, matching
  `lumen_get_setup`, instead of the full `styles.css`.

- Add installable `notification-bell` and `changelog` recipes for Astro, React, and Elements.
  The editable starters include loading, empty, error, and ready states, explicit retry requests,
  and application-owned notification read state. They compose public Lumen primitives and retain
  safe text rendering, stable release links, and accessible unread-count announcements.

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

- Name months on the CalendarHeatmap axis instead of printing raw dates.

  - **CalendarHeatmap**
    - The axis shows short month names such as `Jan` and `Feb`, once per month, under the week column of the month's first day. It no longer prints an `MM-DD` date every fourth week.
    - A partial first or last month without two columns of room is left unnamed, so names never overlap or run past the plot.
    - Month names follow the chart's `lang` attribute (for example `lang="es"` shows `ene`, `feb`) and default to English. They always use the Gregorian calendar and read months from the `YYYY-MM-DD` dates, so time zones never shift them.
    - Month names use the new `ui-calendar-heatmap__month` class instead of `ui-calendar-heatmap__weekday`.
    - Every adapter orders the legend as low value, scale, high value, then the missing-day mark. Astro now prefixes the values with the `low` and `high` labels, and React reads `× Not available` with a space like the others.
  - **Core**
    - `resolveLumenCalendarHeatmapMonthLabels(model, { locale })` returns the month names and columns for a `createLumenCalendarHeatmapGeometry` result.

- Point agents at existing components that consumer projects kept rebuilding. The bundled rules and
  AI usage guide now cover React `ErrorBoundary`, `TextRoll`, native `LumenImageComparison`, and
  KanbanBoard keyboard moves, server persistence of the move payload, and host-owned column counts.

- Add compact SectionHeader sizing and numeric table presentation independent of sorting across
  web adapters, mirrored by Dioxus. `size="sm"` preserves the chosen heading level. DataTable
  columns accept `numeric`; native Table cells accept `data-numeric="true"`. Numeric-sort columns
  retain their previous presentation unless explicitly opted out with `numeric: false`.

  Fix Elements Stat `label` and `value` shorthand: attributes fill missing parts as plain text,
  update or remove only generated parts, and preserve authored content and supporting children.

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

- `lumen_get_native_component` now tells agents to install Compose and Wear OS components from Maven
  Central at the catalog version, for example `implementation("com.santi020k:lumen-compose:5.0.0")`.
  It no longer points them to a Git checkout and a project dependency. `lumen_get_tokens` and
  `lumen_get_setup` report that the `glass` preset self-hosts Inter through the foundation. The React
  Native Inter registration note stays limited to the default preset, the only React Native preset
  that applies Inter.

- Correct generated React and Web Components examples that carried over Astro-only syntax or removed
  props. `HoverCard` for Elements now uses a `data-ui-trigger` button and a `data-ui-panel`.
  `Parallax` uses a plain image path in React and Elements instead of an imported Astro asset.
  `RouteProgress` for React passes the required `active` state instead of `transition:persist`.
  `SidebarItem` for React uses the `icon` prop instead of a slotted child. `PhoneInput` uses
  `defaultCountryValue` in React instead of the removed `countries` prop, and the `country`
  attribute in Elements.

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

- Return named native usage examples from `lumen_get_native_component`. Components with several
  examples, such as Button, Text field, Alert, and Sheet, list each one with its label and
  description; every example declares its own state so it can be pasted and run. The first example
  remains available as `example`.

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

- Include the extracted Sidebar, SidebarTrigger, and Elements ButtonLink modules in generated metadata, with examples that preserve each adapter's child contract.

- Give `SplitText` a stagger budget and a line mode, shaped by santi020k.com's GSAP headings.

  - `maxDelay` (Elements: `max-delay`) caps the delay of the last item in milliseconds. CSS
    derives the step as `min(stagger, maxDelay / last index)`, so long headings shorten the
    stagger instead of dragging on. Adapters write `--ui-split-last` and `--ui-split-max-delay`
    beside `--ui-split-stagger`.
  - `by="line"` renders words and staggers each rendered line as one step. The Astro runtime,
    React, and Elements group the words after layout with Core's `bindLumenSplitTextLines` and
    regroup after resizes and font loads; without JavaScript the words rise one by one.
  - Core exports `lumenSplitTextStyleProperties` and `normalizeLumenSplitTextMaxDelay`.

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

- The native catalog exposes all 120 non-wearable ArkUI component contracts with their public APIs and
  native consumer examples, including the shared `Icon` and `IconButton` contracts with accessible
  action names and loading and disabled states. The HarmonyOS pilot bundles and registers the
  canonical theme fonts. ArkUI remains an unpublished pilot.

- Add dedicated `widgetkit`, `wearos` and `harmonyos` setup and prompt targets, report native
  operating-system availability in component responses, and add ArkUI theme and icon guidance. The
  shared Codex and Claude plugin workflows cover the same platforms. Platform maturity labels are
  unchanged, and `lumen_validate` stays web-only: native workflows check code with each platform's
  compiler.

- `lumen_get_setup` includes the components of a requested recipe when it derives the runtime,
  stylesheet and custom-element registration requirements, even when the request also selects
  individual components.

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
