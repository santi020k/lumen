# AI Usage Guide

Use this guide when an AI agent is building an app with Lumen or updating examples that teach
another agent how to use the library.

## Choose the right version

This checkout documents **Lumen 7**. The [release manifest](../registry/release-manifest.json)
lists the version of each package. Check the app's resolved versions before using v7 APIs.

1. Read the app's dependency lockfiles and installed public types. Keep the existing major unless
   the user requested an upgrade.
2. Ask the connected server for `lumen_get_meta` and run `lumen_check_compatibility` with resolved
   versions. A hosted server, pinned plugin and local checkout can each describe a different catalog.
3. For v7, read the [release notes](releases/v7.0.0.md), [migration guide](migrating-v6-to-v7.md)
   and [selective installation guide](selective-installation.md). For v6, use the
   [v5 to v6 guide](migrating-v5-to-v6.md) and [Lumen Classic](lumen-classic.md) for the v5 appearance.

## Install in ChatGPT or Codex

The [Lumen UI plugin](https://chatgpt.com/plugins/plugin_asdk_app_6a8f6c526c5481918eb8a48806fa112b)
is published in the shared Plugins Directory for ChatGPT and Codex.

1. Open the listing and select **Install plugin**. Sign in to ChatGPT if prompted.
2. Start a request with **@Lumen UI**, or choose one of the listing's starter prompts.
3. Describe the interface and target framework, for example: “Find the right Lumen components for
   an accessible React settings screen.”

The plugin combines the Lumen workflow skill with the hosted public MCP catalog. It requires no
separate Lumen account, API key, or local server. Its tools only read public Lumen documentation;
they do not access private repositories or modify files and services. Your coding agent performs
implementation work using the retrieved contracts and its own permissions.

See the [publication record](./openai-plugin-submission.md) for version and verification details.

## Install the Lumen Agent Skill

Lumen ships a portable Agent Skill for AI coding tools that support the open `SKILL.md` format:

```bash
npx skills add santi020k/lumen --skill lumen-ui
```

The source lives in [`skills/lumen-ui`](../skills/lumen-ui). Its `SKILL.md` holds the shared rules
and lookup workflow and points each kind of project to one framework reference; the other references
cover component selection, theming, charts, and verification.
Use it by naming `$lumen-ui` in a prompt, or let a compatible agent trigger it from Lumen-specific
requests.

The portable skill records its guidance revision in `metadata.guidance-version` in `SKILL.md`.
An unstamped installation predates versioned guidance. For a manager-tracked global skill, run
`npx skills check -g` and refresh only Lumen with `npx skills update lumen-ui -g`. Use `-p` for
a project install. The configured source determines which revision the manager offers.

For a manual copy or release candidate, compare the whole skill with the intended Lumen checkout,
including its framework references. For example, from the checkout:

```bash
installed_skill="$HOME/.codex/skills/lumen-ui"
git diff --no-index --stat -- skills/lumen-ui "$installed_skill"
```

Exit 1 identifies differences and exit 0 means the files match. Use the path your agent
actually loaded. Modern manager installations can live under `~/.agents/skills` while an
older manual copy still lives under `~/.codex/skills`. For a manual directory, review local
edits and replace that exact copy from the checkout, keeping the original outside skill discovery:

```bash
skill_backup="$HOME/lumen-ui-backup"
mkdir "$skill_backup" && mv "$installed_skill" "$skill_backup/lumen-ui" && cp -R skills/lumen-ui "$installed_skill"
git diff --no-index --stat -- skills/lumen-ui "$installed_skill"
```

For a manager-owned installation, use the manager instead. Run
`npx skills add . --skill lumen-ui --agent codex -g` from the intended checkout, or omit `-g`
and supply its absolute path from a project directory. The adapter installed in the application
determines which CSS instructions apply.

The skill and MCP server complement each other: the skill explains how to work, while
`@santi020k/lumen-mcp` supplies structured catalog search, framework-specific contracts, recipes,
source, tokens, resources, and rules.

## Choose visible controls

Reuse a project component built on Lumen when it already implements the interaction. Otherwise
choose the public component from the installed adapter, such as a Lumen button for an action or a
Lumen field for text entry. Check platform availability before suggesting a replacement. Keep
native semantics inside primitives, documented compound children, progressive fallbacks, and
system pickers required by the product. On Astro, React, and Elements, use `lumen_validate` to
locate raw controls and review its suggestions in context.

## Web selection controls

Use `Select` as the default for web product option lists, and `Combobox` when the user needs to
search the choices. When a searchable field must submit an option's value rather than the typed
text, use `Combobox` with `mode="select"`; it shows the chosen label and reverts stray text. `NativeSelect` remains supported for a product requirement that explicitly
calls for the browser or platform picker. Do not remove native fallbacks from custom controls.

Mount the matching framework behavior before verifying the result: Astro uses `UIPrimitives`,
React uses the public Select behavior hook, and Elements uses registered custom elements. Check
that opening the control shows the enhanced list, that keyboard selection and Escape work, and
that dependent choices, forms, mobile layouts, and both appearances remain correct.

For personal projects that require custom lists, enforce the choice in ESLint as well as agent
guidance. The prepared `lumenCustomSelects()` helper in `@santi020k/eslint-config-libraries` rejects
`NativeSelect` imports (including aliases), namespace JSX usage, raw JSX selects, and JSX native
select custom elements without replacing the project's existing syntax restrictions. Enable it
only after that package version is available. Keep intentional native-control exceptions scoped
to specific files with a documented product reason. Library source and fallback implementations
should not opt into a consumer-only policy.

## Forms with labels, errors and pending state

Since 7.1, use a labelled `Field` and let `Form` run the submission. Don't hand-write a label, a
required mark, an error paragraph, `aria-describedby` or a pending flag for each field.

- React: `<Form submit={async values => save(values)}>` with `<ErrorSummary />` and
  `<Field label="Email" name="email" required><Input type="email" /></Field>`. `submit` resolves with
  `{ email: 'That email is taken.' }` or nothing. Pass server action state as `errors`.
- Astro: `<Field label="Email" name="email" required>{(control) => <Input {...control} type="email" />}</Field>`
  in an enhanced `Form`. Listen for `ui:form-submit` and call `event.detail.waitUntil(promise)` to
  submit from script; without a listener the form posts natively.
- Elements: `<lumen-field label="Email" required><lumen-input name="email" type="email"></lumen-input></lumen-field>`
  in a `<form data-ui-form>`, with the same event.

For a rule across fields, pass `validate` to React's `Form`, or call `setLumenFormValidator(form, validator)`
in Astro and Elements. It returns errors such as `{ end: 'Choose an end date after the start date.' }`.
For a Zod, Valibot or ArkType schema, pass `createLumenSchemaValidator(schema)`. Don't copy the schema's
rules into `submit`.

Write messages with `data-error-required` and the other `data-error-*` attributes. When the page isn't
in the browser's language, pass `messages={resolveLumenValidationMessages(locale)}` to `Form` instead of
writing every message by hand. All of these helpers come from `@santi020k/lumen-core`. Keep `Label`,
`FieldError` and a `Field` without `label` for custom layouts. Don't combine `submit` with
`useFormValidation`, `useLumenFormWorkflow` or React Hook Form.

## Form integration in v7

For a React `Combobox` that submits one predefined option, use `mode="select"`. Pass
`name`, `form` and `required` to the component. Use `nativeSelect={{ ref }}` when the form
library needs a ref to the underlying select. Verify the submitted value, reset, validation
and keyboard selection after filtering. For editable free text, keep the default mode.

## Form looks and layout

Choose a look per form instead of restyling controls. Set `fieldVariant` (`outline`, `filled`,
`underline`, `quiet`, `soft`, `inset`) and `labelPlacement` (`top`, `inside`, `start`) once on
`Form`, or `data-ui-field-variant` and `data-ui-label-placement` on another container and on the
native form in Elements. Don't repeat them on each field, and don't write CSS for `.ui-input`. Keep
one look per form. Leave the look out to follow the theme preset's default, and set `outline` when
the form must keep the box. `soft` suits friendly sign-up forms, `inset` suits dense tools, and
`quiet` is only for editing content that already exists. All six looks are also available in
SwiftUI, Compose, React Native, Dioxus, GPUI and ArkUI. A placeholder never replaces a label.

- Group short related fields, such as card details, in `FieldGroup` with `span="half"` on `Field`.
- Split a long form with `FormSection`, and end it with `FormActions`. Add `sticky` when the form is
  taller than the screen.
- Show three or more described options as `RadioCard` or `CheckboxCard` rows in `ChoiceList`. Use
  `variant="tile"` when an icon helps people choose and `variant="chip"` for short labels.
- For one question per step or a form written as sentences, install `question-form` or
  `sentence-form` instead of building it. See the [form recipes](form-recipes.md).

<a id="compose-a-v6-interface"></a>

## Compose an interface

In v7, use the [type roles and page spacing](migrating-v6-to-v7.md#type-roles-and-page-rhythm)
before adding overrides. Review existing margins around notices, headings and form actions.
The composition guidance below also applies to v6.

Read the project's design brief if one exists. On an existing site, inspect a related screen
alongside the target page and trace the repeated spacing, typography, imagery and navigation to
their source. Keep observed conventions separate from proposed changes.

The [design playground](https://lumen.santi020k.com/guides/design-playground) pairs seven art
directions with four layouts. Its Markdown export records the audience, task, design evidence,
proposed direction and verification steps. Adapt it to the project's own content and keep
reusable decisions with its existing design documentation. The direction names describe
composition. Use the installed theme contract for `data-lumen-preset`.

The [design challenges](https://lumen.santi020k.com/guides/design-challenges) pair eight working
sites with their briefs, Astro source and sample assets. Use examples with a similar decision.
For instance, the [bench configurator](https://lumen.santi020k.com/guides/design-challenges/furniture)
keeps dimensions visible while finishes change. The
[rail guide](https://lumen.santi020k.com/guides/design-challenges/travel) keeps the last train
visible while walks change. Identify the fact your reader needs to keep in view.

When reviewing an implementation, name the task that suffers before proposing a visual change.
For example, equal cards can help compare plans but bury start times on a festival timetable.
Use the [component stress test](https://lumen.santi020k.com/guides/component-stress) to rehearse
long translations, missing media and retry behavior. For coordinated transitions, try the
[cover picker](https://lumen.santi020k.com/docs/motion-playground#motion-choreography)
with reduced motion and interrupt a replay by choosing another cover.

Choose a product, editorial, or expressive direction using the existing themes described in the
[brand guidelines](brand-guidelines.md#flagship-directions). These are design directions, not new
preset names. Retrieve the installed component contract before choosing props.

For an open brief, compare two structures with the same data, actions and palette. In the
[photo layout guide](https://lumen.santi020k.com/guides/design-with-lumen), a reader following
a walk starts with the lead photograph. An editor comparing frames needs equal image sizes.
Someone finding a shot by time needs aligned timestamps. Pick the structure that makes the
first task easiest on a phone and a wide screen. Keep the surrounding app's conventions.

Use the [public header slots and Hero properties](styling-contract.md#headers-and-hero-composition)
when the installed version exposes them. A shorter title measure and more space around one lead
can distinguish a cover from a working view without changing the heading level or shared theme.

1. Identify the main task, primary content, and one dominant action per task group.
2. Sketch the reading order with Container, Stack, Grid, and Typography. Let layout own gaps and
   surfaces own padding; do not add a card merely to obtain spacing.
3. Give the screen a focal area. Keep summary metrics open, supporting content quiet, and related
   rows grouped. Avoid equal-weight grids of nested cards.
4. Choose materials by purpose: default Card for independent content, muted Card for tonal grouping,
   interactive Card only when an actual action exists, and `WorkspacePanel` to frame one area of an
   app view with the title, description and controls that describe it. Keep long reading and forms
   opaque.
5. Set action emphasis independently from semantic meaning. Web Button supports optional
   `tone="danger"` or `tone="success"` alongside its existing variant. Native adapters use their
   documented tone enum/union and intent. Tone never supplies confirmation or authorization.
6. Compose loading, empty, error, and success states alongside the happy path. Keep labels stable,
   announce meaningful changes, and preserve keyboard focus across adaptive overlays.
7. Inspect the rendered phone and desktop layouts in light and dark. Check long labels, enlarged
   text, keyboard navigation, reduced motion, and control contrast before polishing decoration.

For example, a quiet destructive action in Astro is:

```astro
<Button tone="danger" variant="ghost">Remove draft</Button>
```

Use explicit text to communicate consequences. A primary destructive confirmation can use the same
tone with the default variant. Existing `variant="destructive"` remains supported; omission of tone
preserves the previous behavior. Check that the installed adapter supports these props.

The project-workspace, commerce-dashboard, and editorial templates demonstrate these composition
patterns. Copy their public component structure and wire actions to the consuming product; their
illustrative data is not a persistence or authorization implementation.

## Responsive app shells

Compose an application shell from `AppHeader`, `Sidebar`, `SidebarItem`, and `SidebarTrigger`. Do
not build a second, mobile-only navigation drawer from `Sheet`, `Drawer`, or `Dialog`.

- Give the `Sidebar` `collapse="sheet"`, an `id`, and an `aria-label`, and put the destinations in a
  `nav` of `SidebarItem`s. From 48rem it stays in the page flow; below 48rem it stays hidden until
  a trigger opens it as an off-canvas sheet.
- Put a `SidebarTrigger` whose `target` is that `id` in the `AppHeader` leading slot (the `leading`
  prop in React), and a second one with `action="close"` at the top of the sidebar. Both triggers
  hide from 48rem. Pass `label` only to localize the default `Menu` and `Close menu` names.
- Escape, outside press, and focus return come from the native Popover API. The Lumen runtime
  (`UIPrimitives` in Astro) also closes the sheet after a link is followed, when focus leaves it,
  and when the viewport widens. Routing and the current page stay in the application.

```astro
<AppHeader>
  <SidebarTrigger slot="leading" target="app-nav" />
  <span>Inbox</span>
</AppHeader>
<Sidebar aria-label="App" collapse="sheet" id="app-nav">
  <SidebarTrigger action="close" target="app-nav" />
  <nav aria-label="Workspace">
    <SidebarItem current href="/inbox" label="Inbox" />
    <SidebarItem href="/settings" label="Settings" />
  </nav>
</Sidebar>
```

## Responsive site headers

Use `SiteHeader` for a public website header. Do not build a mobile menu for it from `Dialog`,
`Sheet`, or `Drawer`.

- Pass the brand in the `brand` slot (`brand` prop in React), the links as children, and buttons or
  calls to action in the `actions` slot. Mark the current page with `aria-current="page"`.
- Below a 40rem header width the links and actions collapse behind a menu button. The default
  `collapse="panel"` opens them below the brand; `collapse="sheet"` opens them in an off-canvas
  native popover with a close button. Pass `menuLabel` and `closeLabel` only to localize the
  default `Menu` and `Close menu` names.
- The Lumen runtime (`UIPrimitives` in Astro) closes either mode after a link is followed and when
  the header widens, and returns focus to the menu button. Routing stays in the application.

```astro
<SiteHeader collapse="sheet" navLabel="Main">
  <a slot="brand" href="/">Acme</a>
  <a href="/" aria-current="page">Home</a>
  <a href="/pricing">Pricing</a>
  <ButtonLink slot="actions" href="/signup">Get started</ButtonLink>
</SiteHeader>
```

### Translated pages in v7

For a translated page, give each locale its own destination. In Astro, `SiteHeader` matches
`items` against the request pathname. Set `currentPath` explicitly when routing uses a different
canonical path. Keep `UIPrimitives` in the layout for the mobile menu.

```astro
---
import { LanguageToggle, Link, SiteHeader } from '@santi020k/lumen-astro'

const locales = [
  { value: 'en', label: 'English', href: '/en/pricing/' },
  { value: 'es', label: 'Español', href: '/es/precios/' }
]
---

<SiteHeader
  navLabel="Main"
  collapse="sheet"
  items={[
    { label: 'Pricing', href: '/en/pricing/' },
    { label: 'Learn', children: [{ label: 'Guides', href: '/en/guides/' }] }
  ]}
>
  <Link slot="brand" href="/en/">Acme</Link>
  <LanguageToggle slot="actions" locales={locales} value="en" variant="segmented" />
</SiteHeader>
```

Omit locale destinations for in-place language changes. Use a sticky `Banner` above the header for
a site-wide notice. Its measured height updates `--ui-banner-height` when text wraps.

## Site search

Use `SearchDialog` with a `SearchDialogTrigger` for site or documentation search opened from the
header. Do not rebuild it from `Dialog`, `SearchField`, and hand-written result links. Use `Command`
for app actions and `Combobox` for choosing a form value instead.

- Give the `SearchDialog` an `id` and point each trigger's `target` at it. Give the trigger a
  `fallbackHref` to a real search or browse page: without JavaScript, before the dialog is ready,
  and on a modified click, the trigger is that link.
- Supply results with a provider `(query, signal) => results`: the `search` prop in React, the
  `search` property in Elements, or `bindLumenSearchDialog(id, provider)` from
  `@santi020k/lumen-astro/search-dialog` in Astro, with `UIPrimitives` mounted. Each result is
  `{ href, title, description? }`. Pass `signal` to `fetch`; a newer query, closing, or removal
  aborts it. Throwing or rejecting shows a Retry search button. Keep the React provider stable.
- In Astro, `inline` renders a search landmark and `listbox` keeps focus on the query field.
  Set `minQueryLength` to keep short queries out of the provider. Use `commands` for grouped
  shortcuts, `meta` for a result's secondary line and `shortcut="toggle"` to close with the same
  shortcut that opens the dialog.
- Ctrl+K and Command+K open the dialog outside text fields. Set `shortcut={false}` (Elements:
  `shortcut="false"`) when the app already uses that shortcut or the page has a second dialog.
- Localize with `labels` (Elements: the `*-label` attributes) and keep `{count}` in the results
  label. Indexing, ranking, and routing stay in the application. The `site-search-dialog` recipe
  wraps both components for Astro, React, and Elements.

```astro
<SearchDialogTrigger fallbackHref="/search/" target="site-search" />
<SearchDialog id="site-search" />

<script>
  import { bindLumenSearchDialog } from '@santi020k/lumen-astro/search-dialog'

  import { searchPages } from '../lib/search'

  bindLumenSearchDialog('site-search', (query, signal) => searchPages(query, signal))
</script>
```

For a static v7 site, publish a JSON array of pages with `href`, `title` and an optional
`description`. Replace the provider script above with this one. The index loads on demand.

```astro
<script>
  import { bindLumenSearchDialog, createLumenStaticSearchProvider } from '@santi020k/lumen-astro/search-dialog'

  const search = createLumenStaticSearchProvider('/search.json', { limit: 8 })
  bindLumenSearchDialog('site-search', search)
</script>
```

## AI conversation surfaces

Compose a conversation from `PromptSuggestions`, `PromptComposer`, `Reasoning`, `StreamMessage`,
`MessageActions`, `SourceCitation`, `ToolActivity`, and `ApprovalCard`. Lumen never contacts a model;
the application owns requests, streaming, cancellation, storage, and authorization.

- Use `PromptSuggestions` above the `PromptComposer` of an empty conversation. Give the composer an
  `id` and pass the same value as `target`. Choosing a suggestion fills the composer and moves focus
  there, so people can edit before sending. Set `submitOnSelect` only for prompts that are complete
  on their own.
- Use `Reasoning` above the streamed answer for the model's reasoning text; tool steps belong in
  `ToolActivity`. Set its `status` to `streaming` while reasoning arrives and to `complete` once the
  answer starts, so it closes as the answer appears, unless the person already opened or closed it.
  Localize `label` in the application and update it with the status, such as "Thinking…" and then
  "Thought for 12 seconds".
- Do not announce every token. `Reasoning` and `StreamMessage` content stays out of live regions;
  announce progress once through the `StreamMessage` `statusLabel`.
- Use `MessageActions` under an assistant response for Copy, Retry, and a good or bad rating. Pass
  `disabled` while the answer streams; Copy stays available. Retry and rating only report intent:
  `onRetry` and `onFeedback` in React, `ui:message-retry` and `ui:message-feedback` in Astro and
  Elements. The application regenerates the response, stores the rating, and asks any follow-up
  question, such as what was wrong with a bad response.
- Do not rebuild these controls from `ui-*` classes or a raw `<details>` element. The `ai-workbench`
  recipe composes all of them in a complete React conversation.
- In React Native, SwiftUI, and Compose, use the matching `LumenMessage`, `LumenStreamMessage`,
  `LumenPromptComposer`, `LumenReasoning`, `LumenMessageActions`, `LumenPromptSuggestions`,
  `LumenToolActivity`, `LumenApprovalCard`, and `LumenSourceCitation`. Native suggestions report the
  chosen value through a callback, and the application fills its own composer state. React Native
  copy needs an `onCopy` handler that writes the clipboard, such as `expo-clipboard`.

## Pick the Right Package

Use the requested framework. The [package directory](https://lumen.santi020k.com/docs/packages)
has copyable commands and registry links for each platform. The versions below are the published v7
packages, except for the ArkUI pilot. Keep an existing app on its major until its upgrade is approved.

| App Target                 | Install                                                                     | Import Components From                       | Style setup                                      |
| -------------------------- | --------------------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------ |
| Astro                      | `@santi020k/lumen-astro`                                                    | `@santi020k/lumen-astro`                     | Automatic component CSS since v5                 |
| React                      | `@santi020k/lumen-react`                                                    | `@santi020k/lumen-react`                     | Foundation + component CSS, or full `styles.css` |
| React Hook Form composites | `@santi020k/lumen-react-hook-form` with Lumen React and `react-hook-form`   | `@santi020k/lumen-react-hook-form`           | Uses React styles                                |
| Web Components             | `@santi020k/lumen-elements`                                                 | `@santi020k/lumen-elements/define`           | Foundation + component CSS, or full `styles.css` |
| React Native / Expo        | `@santi020k/lumen-react-native react-native-svg`                            | `@santi020k/lumen-react-native`              | Not applicable                                   |
| Apple / SwiftUI            | Swift Package `https://github.com/santi020k/lumen-swift`, pinned to `7.2.0` | `LumenUI`                                    | Not applicable                                   |
| Apple widgets / WidgetKit  | Same Swift package, link `LumenWidgetUI` to the widget extension            | `LumenWidgetUI`                              | Not applicable                                   |
| Android / Compose          | Maven Central `com.santi020k:lumen-compose:7.2.0`                           | `com.santi020k.lumen`                        | Not applicable                                   |
| Wear OS / Compose          | Maven Central `com.santi020k:lumen-compose-wear:7.2.0`                      | `com.santi020k.lumen`                        | Not applicable                                   |
| Rust / Dioxus              | crates.io `lumen-dioxus = "7.2"`                                            | `lumen_dioxus::prelude`                      | `LumenStyles` once near the root                 |
| Rust / GPUI theme          | `cargo add lumen-gpui-theme`                                                | `lumen_gpui_theme::prelude`                  | Use a preset or a custom palette                 |
| Rust / gpui-kit            | `cargo add lumen-gpui`                                                      | `lumen_gpui::prelude`                        | Initialize Lumen before opening windows          |
| Rust / GPUI CE             | `cargo add lumen-gpui-ce`                                                   | `lumen_gpui_ce::prelude`                     | Initialize Lumen before opening windows          |
| HarmonyOS / ArkUI pilot    | `ohpm install @santi020k/lumen-arkui@6.0.0` or a pinned v7 source module    | The pilot's `Index.ets` public exports       | Native tokens; no CSS                            |
| Package metadata           | `@santi020k/lumen-core`                                                     | `@santi020k/lumen-core`                      | Not applicable                                   |
| Optional web brand icons   | `@santi020k/lumen-icons-brand`                                              | Register once, then use the framework `Icon` | Uses framework styles                            |

Each framework package includes the shared foundation. Install `@santi020k/lumen` separately only
as a development dependency when you need its framework-neutral CLI or registry metadata. Web
adapters do not install the `lumen` command since v5.

For React Native, mount one `LumenProvider` near the app root. Add
`@react-native-community/datetimepicker@^9.1.0` only when using the date and time fields from
`@santi020k/lumen-react-native/datetime`.

For SwiftUI, attach the `LumenUI` Swift Package product to the application target, use an exact
or compatible release-version rule, and apply `.lumenTheme(...)` near the root. In v7, link
`LumenPhone` for phone fields, `LumenIcons` for the icon catalog and `LumenFonts` for bundled fonts.

For Compose, install
`com.santi020k:lumen-compose:7.2.0` from Maven Central and wrap content in `LumenTheme`. Add
`lumen-compose-icons`, `lumen-compose-phone`, `lumen-compose-qr` or `lumen-compose-fonts` at the same
version for catalog icons, `LumenPhoneInput`, `LumenQRCode` or the bundled fonts. Native adapters
do not load CSS or the Astro runtime.

WidgetKit extensions use `LumenWidgetUI`, and Wear OS apps use the dedicated Wear artifact and
`LumenWearTheme`; their focused presentation and wearable components are not the full app catalog.
Read the returned native `supportedPlatforms` before selecting a component for iOS, macOS, tvOS,
visionOS, watchOS, widgets, or Wear OS. The [HarmonyOS guide](harmonyos.md) distinguishes the
ArkUI pilot from the React Native Harmony preview. For Lumen 7 APIs, use the
[pinned ArkUI source module](../packages/arkui/README.md#install) until ohpm lists that version.
Both adapters still need device verification.

React Native can use ordinary React hooks and platform-neutral application hooks. Import native
Lumen controllers such as `useDialog`, `useTabs`, `useSelect`, `useLanguageToggle`,
`useThemeToggle`, and `useToast` from `@santi020k/lumen-react-native`; their state semantics track
the reusable React contracts while their returned props target native Lumen components. Never
import DOM-dependent hooks from `@santi020k/lumen-react` into a native bundle. Share business state
in an application workspace package and keep the Lumen rendering adapter at each app boundary.

For watchOS, use the focused `LumenWatch*` contracts from the same Swift package. For Wear OS,
install `com.santi020k:lumen-compose-wear:7.2.0` and wrap wearable content in `LumenWearTheme`
inside the application-owned Wear Material theme. Keep complications, tiles, rotary input,
Always On behavior, haptics, synchronization, navigation, and health or safety logic app-owned.

Brand marks are intentionally excluded from the default web Lucide bundle. In Astro, React, or Web
Components, install and register the optional pack once before rendering a namespaced icon:

```ts
import { registerLumenBrandIcons } from '@santi020k/lumen-icons-brand'

registerLumenBrandIcons()
```

Then use any canonical Font Awesome Free brand name, such as `brand:github`, `brand:discord`,
`brand:figma`, `brand:linkedin`, `brand:whatsapp`, or `brand:youtube`, through the existing Astro,
React, or Web Component `Icon` API. Lumen 6 removed the `brand:x` alias; use `brand:x-twitter`.

Brand marks keep their recognizable filled geometry instead of being redrawn as Lucide outlines.
They still inherit the same Lumen size, alignment, `currentColor`, and accessible-label behavior as
the default icon catalog. React Native and SwiftUI already include the corresponding complete brand
catalog without a separate package: React Native imports `LumenBrandGithubIconGraphic` from
`@santi020k/lumen-react-native/icons/brand-github`, and SwiftUI accepts `.brandGithub` from the
`LumenIcons` product. Compose takes `LumenIcons.BrandGithub` from the
`com.santi020k:lumen-compose-icons` artifact.

## Consumer composition patterns

- For reporting filters, use React `DateRangeInput` with controlled `value`/`onValueChange`, localized
  `labels`, bounds and explicit presets. Keep draft changes inside the picker until Apply. See the
  [reporting example](https://lumen.santi020k.com/docs/web/reporting) and [migration guide](migrating-to-lumen.md).
- Keep date-only values as validated `YYYY-MM-DD` strings. Do not round-trip a local date through
  UTC timestamps. Use the native adapter's existing date field and application-owned calendar/time-zone rules.
- Compose a metric card from `Card`, `Stat` and a chart with `presentation="bare"`; do not invent
  MetricCard or Status components. Products own status labels, aggregation, currency units and rounding.
- Use unique chart X identities, abbreviated `xLabel` text and full `formatCategory` labels.
  Preserve absent observations explicitly; never turn missing data into a fabricated zero.
- Compare two media treatments with `ImageComparison` and matching source dimensions. Supply a
  visible localized control label and useful image alternatives. See [image comparison](image-comparison.md).
  Native apps use `LumenImageComparison` from React Native, SwiftUI, or Compose with a controlled
  0–1 reveal fraction and optional `LumenImageComparisonMode`; do not rebuild a clip-and-drag view.
- Use `TextRoll` for a short link or button label that rolls on hover and keyboard focus. It is
  CSS-only in Astro, React, and Web Components, reads the label once to assistive technology, and
  respects reduced motion. Pass `mode="chars"` for a per-grapheme stagger. It is web-only; native
  text animation stays in the app.
- Use `Parallax` for decorative scroll depth and `ViewProgress` to scrub one element's own styles;
  do not add GSAP or scroll listeners for either. Both are CSS-only, web-only, and static under
  reduced motion. `Parallax` moves its direct children: for a framed photo pass `clip` with a `zoom`
  of at least 1 + 2 × the largest offset (`from={-3} to={3} zoom={1.08}`). `ViewProgress` runs
  `--ui-view-progress` from 0 to 1 on its root; read it with `calc()` in a class on that root and
  make 1 the static appearance.
- Use `DotSurface` around content that arrives after a wait, such as a card being added: set `status`
  (`pending`, `ready`, `error`) from the real request and update `label` with it. Keep `Skeleton` for
  page loading and `Progress` for a known share. Use `DotStatus` as a small loader that settles into a
  check or a cross, `DotShape` once per page for a number, word or SVG mark, and `DotField backdrop`
  for a quiet lattice behind a hero. Don't stack several fields or write a canvas for this look; see
  [dots](visual-interactions.md#dots). Native apps have the same four as `LumenDotField`,
  `LumenDotSurface`, `LumenDotStatus` and `LumenDotShape`. `Particles` is deprecated since Lumen 7.1;
  use `DotField` in new work.
- Use `DotTypography` for a heading that wraps, `DotScramble` for a short entrance, `DotMagnet`
  for pointer interaction and `DotPageTransition` for a title with a previous value. Use
  `DotCounter` for a number, `DotTicker` for a moving line and `DotReadingProgress` for an article.
  Give a decorative `DotPoster` a stable seed. Wrap a preview in `DotReveal` or `DotDissolve`.
- Use `DotConstellation` for grouped links, `DotDrawing` for sketches, `DotScroll` for scroll-linked
  outlines, `DotSpectrum` for a ribbon of color and `DotTrail` to trace a path. Use `DotBorder`
  for focus and hover, `DotBurst` for activation and `DotTransition` for changing content.
  See [interactive dots](visual-interactions.md#interactive-dots).
- On the web and in Dioxus, use `DotText` for an ordered word reveal, `DotMorph` for a changing
  filled SVG path with an accessible label, and `DotCursor` for a mouse or pen trail in one region.
  Use `DotField speed={0.5}` for half-speed motion. Keep the motion toggle available.
- Use `DotVeil` to cover a spoiler, a quiz answer or a guest Wi-Fi password until someone asks for it.
  Name what is covered with `label="the ending"`; the button adds "Show" or "Hide". It hides content
  from view and does not protect it, because the page contains it, so use `SecretValue` for a value that
  must not be in the page. Don't blur text or write your own reveal button for this. It has no native
  port yet. See [dot veil](visual-interactions.md#dot-veil).
- Use `DotImage` for one picture that arrives from dots, with real `alt`, `width` and `height`.
  Use `DotProgress` for a goal with an amount on its way: pass `pending` and write both amounts in
  `valueLabel`. Use `Progress` for a task the app is running.
- Use `DotGlobe` for a few routes, with `WorldMap` country ids and `status` `planned` or `done`, and
  `WorldMap` when people choose or compare countries. Use `DotFlow` to split one total, with at most
  seven amounts on each side.
- Use `DotChart` when each dot is one item people can picture, and change `groupBy` for another
  question. Use `BarChart` for totals over time. Use `DotWave` for one recording, pass `peaks` for
  long ones, and add a transcript for speech. Use one of these drawings per view.
- Add one `MotionToggle` to the header or footer of a page that keeps moving for more than five
  seconds, and pass `motionStorageKey="lumen-motion"` to `ThemeScript` so a saved pause applies before
  first paint. Don't write `data-ui-motion` by hand for a pause button.
- Use `SeatMap` to let people choose places in a cinema, theater, plane, bus or round tables, and
  `SeatMap capacity={{ total, taken }}` to show how full a place is. Describe a room with a text
  `plan`, or build numbered rows with `createLumenSeatRows`. Don't draw seats with a grid of buttons.
  With fewer than about 10 options and no layout, use `Checkbox` or `Select`; for general admission
  ask for a number with `NumberField`. A selection is not a reservation, so check and hold every seat
  on the server. See [seat maps](form-controls.md#seat-maps).
- Draw trips on a `WorldMap` with `routes`: each one has `from`, `to` and a `planned` or `done`
  status. Add `animated="assemble"` to move the dots of planned routes, together with a `MotionToggle`,
  because they keep moving. Don't lay your own SVG over the map. See [routes](world-map.md#routes).
- Use `Prose` for ordinary Markdown, `Code`/`CodeTabs` for examples, and `CopyButton` for dynamic
  command output. Localize clipboard success/error feedback; do not swallow rejected writes.
- Use `SecretValue` for stored credentials, keys, or PINs shown masked. Load the value on reveal
  (`loadValue` in React, `ui:secret-value-request` in Astro and Elements) instead of rendering it
  into page source, and use obviously fake values in examples. Do not build a mask from `ui-*` classes.
  Add `dots` to draw the mask as loose dots.
- Use public `asChild` composition when a semantic link needs button styling. Disable nested form
  controls separately. On Input, native numeric `size` and Lumen `visualSize` have different meanings.
- Map the complete semantic theme in light and dark modes, including `brand-solid`/`on-brand` and
  `danger`/`on-danger`. Text-safe colors matter more than matching a decorative swatch.
- NavigationMenu and a collapsible Sidebar compose a documentation shell; see
  [responsive app shells](#responsive-app-shells). Keep ordinary links in normal Tab order and
  application routing in the app. Do not rebuild primitives with `ui-*` classes.

### Theme bootstrap and generated command output

Set the theme before first paint with `ThemeScript`, early in `<head>`, and give it the storage key
and theme names of the page's `ThemeToggle`. Do not copy a hand-written pre-paint script:

```astro
---
import ThemeScript from '@santi020k/lumen-astro/theme-script'
import { ThemeToggle } from '@santi020k/lumen-astro'
---

<head>
  <ThemeScript storageKey="application-theme" themeColor={{ dark: '#101014', light: '#ffffff' }} />
</head>
<body>
  <ThemeToggle storageKey="application-theme" system />
</body>
```

React renders `ThemeScript` from `@santi020k/lumen-react/server` with the same props and needs
`suppressHydrationWarning` on `<html>`. Elements pages and other HTML templates inline the string
from `createLumenThemeScript` in `@santi020k/lumen-core`.

- The script follows `prefers-color-scheme` until the visitor chooses. `system` on the toggle lets a
  visitor return to the system preference.
- Map values an earlier version saved with `aliases` instead of reading two keys.
- Pass `motionStorageKey` when the page has a `MotionToggle`, so a saved pause applies before first paint.
- Listen for `ui:theme-change` to react to any theme change, including system changes, where the
  detail has `followsSystem: true`. Do not write toggle attributes by hand.

When the application owns theme state, use `ThemeToggle controlled` and its own click handler. The
owner's click handler updates the document and the toggle's `aria-pressed` state, and persists inside
a guarded storage write. Use a server-rendered theme when the application already has one. A
controlled Lumen toggle does not read storage or change that state itself.

For links and generated text, use `CopyButton recoveryLabel="Select and copy the complete value"`
(`recovery-label` in Elements) when manual recovery is useful. A failed clipboard request exposes a
labelled read-only field without moving focus from the trigger. Recovery stays available after the
button feedback resets; a successful retry removes it. Keep the recovery label localized. Place
separate copy actions in a vertical `Stack align="start"` so recovery stays beside its trigger in
reading order without stretching other buttons.

For commands generated from a form, point `CopyButton` at the current output element. It reads the
latest text when clicked, so the application only updates the output rather than managing clipboard
promises or feedback timers:

```astro
---
import { CopyButton } from '@santi020k/lumen-astro'
---

<output id="generated-command">pnpm run check</output>
<CopyButton target="#generated-command" label="Copy command" copiedLabel="Command copied" errorLabel="Copy failed; select the command and copy it manually">
  Copy command
</CopyButton>
```

## MCP-Assisted Workflow

Connect `@santi020k/lumen-mcp` when the agent supports Model Context Protocol. The server returns
validated structured content as well as readable text, so agents can select components without
scraping documentation.

The MCP per-component catalog covers Astro, React, Web Components, Dioxus, React Native, SwiftUI,
Compose, and the ArkUI pilot. WidgetKit and Apple wearable contracts use `platform: "swiftui"`;
Wear OS uses `platform: "compose"`, and ArkUI uses `platform: "harmonyos"`.
Use `lumen_list_native_components` to discover adapter and operating-system availability and
`lumen_get_native_component` for installation, setup, API, examples, accessibility guidance, and
optional reference source. The skill still verifies installed packages when local versions differ.

```bash
codex mcp add lumen -- npx -y @santi020k/lumen-mcp
```

For Codex project configuration:

```toml
[mcp_servers.lumen]
enabled = true
command = "npx"
args = ["-y", "@santi020k/lumen-mcp"]
```

Use this sequence:

1. Read `lumen://meta` and `lumen://diagnostics` to identify and verify the snapshot.
2. Read `lumen://rules`.
3. If you already know your Astro, React or Elements components, include `includeSetup: true`
   in the batch in step 5 and skip the separate setup call. For setup alone, call
   `lumen_get_setup` with the target, package manager and theme. In addition
   to the main adapters, use `widgetkit`, `wearos`, or `harmonyos` for those dedicated setups.
4. Search for the use case with `lumen_search`, passing the target `framework` (including
   `dioxus`) when known, or the native `platform` for native components.
5. Inspect every selected web component in one `lumen_get_components` call with the target
   `framework` and `detail: "usage"`. It returns merged imports, shared hooks, and recipes that
   already compose the set. Astro, React and Elements batches include `icons` from the examples.
   Use `optionalIconImports` only for the suggested triggers you choose.
   Names past the size limit come back in `deferred`. Request
   them when you build the screen that uses them. React batches add the props of parts you didn't
   request (`parts`) and the Lumen types the contracts reference (`types`); each contract still names a
   `typesFile`, the component's small generated declaration file, for a type it leaves out. React
   `Dialog` and `AlertDialog` take `open` and `onOpenChange` and close with `DialogClose`; spread
   `useDialog` props only onto plain surfaces such as `Drawer`. Use `lumen_get_native_component` for native
   targets and check its `supportedPlatforms`.
6. Follow its framework behavior setup and hook/controller contract.
7. Read related web composition guidance with `lumen_get_recipe`. Editable recipe starters target
   Astro, React, or Elements; compose native and Rust interfaces from their verified contracts.
   Install several starters at once with `lumen add <recipe> [<recipe>...] --target <framework>`,
   which prints the packages, ordered stylesheet imports, module imports, and setup notes;
   `lumen list recipes --target <framework>` lists them.
8. Request `detail: "source"` only when the usage contract is insufficient.
9. Read `lumen://tokens` before introducing custom styling; pass a theme to `lumen_get_tokens` only
   when applying one. Look up missing icons with `lumen_search_icons` and the target `framework`.
10. Check generated Astro, React, or Elements code with `lumen_validate` and fix reported errors.
    It names the Lumen form of names and props from shadcn/ui or Radix, such as `DialogContent`,
    `TableRow` or `onCheckedChange`, so write the first draft from the batch contracts and let the
    validator correct it instead of looking up each part. When the code joins an existing app, pass `projectPath` (local stdio server only) and review the
    `new-variant` infos. Rust and native targets use the installed compiler, platform checks, and
    rendered verification; a web validator cannot establish their correctness.
11. Retain `lumen://catalog-manifest` and use `lumen_diff_catalog` after upgrades to identify contracts that need refreshing.

Clients that support MCP prompts also list `lumen-build`, `lumen-review`, and `lumen-migrate`, which
run the same workflows as the Lumen agent skills.

Example framework-aware component request:

```json
{
  "name": "lumen_get_component",
  "arguments": {
    "name": "DateRangePicker",
    "framework": "react",
    "detail": "usage"
  }
}
```

Stable resources are available at `lumen://rules`, `lumen://tokens`, `lumen://components`,
`lumen://meta`, `lumen://catalog-manifest`, `lumen://diagnostics`,
`lumen://components/{name}`, and `lumen://recipes/{name}`. See
[`packages/mcp/README.md`](../packages/mcp/README.md) for Claude Desktop, Cursor, generic stdio,
local repository, and programmatic examples.

## Minimal Setup

Since v5, Astro components import their own CSS and shared foundation automatically. React and Elements
import `styles/foundation.css` once, then `styles/components/<kebab-name>.css` with each component.
Include styles for conditional content and application-generated markup. The full stylesheet remains
a supported convenience option in all web adapters, as shown below. Each independent Lumen CSS entry
establishes the same public layer order, so an automatically loaded component chunk can precede
Tailwind without putting its base reset above Lumen controls.

This section applies to web targets. Native adapters use their provider or theme APIs instead of a
stylesheet.

```css
@import "@santi020k/lumen-react/styles.css";
```

If Tailwind is present, keep these imports in the same shared CSS entry.

```css
@import "@santi020k/lumen-react/layers.css";
@import "tailwindcss";
@import "@santi020k/lumen-react/styles.css";
@import "@santi020k/lumen-react/tailwind.css";
```

Keep the layer prelude first. It places Tailwind base styles below Lumen components and Tailwind
utilities above them, so consumer spacing, display, radius, width, and responsive visibility
classes override Lumen defaults predictably. The optional `tailwind.css` bridge (Lumen 4.3+)
provides semantic color utilities such as `bg-surface`, `text-ink`, and `border-line` through
inline aliases that follow nested themes. Keep class names literal and scan consumer code only;
Lumen ships its component CSS. See the [Tailwind guide](https://lumen.santi020k.com/docs/web/tailwind).

Put global element rules in the `base` layer, with or without Tailwind. CSS outside a layer beats every
normal Lumen rule, so an unlayered `a { color: inherit }` can hide the text of a primary `ButtonLink`,
a linked `Badge` or the current `LanguageToggle` link.

```css
@layer base {
  a {
    color: inherit;
  }
}
```

`SkipLink` keeps its text color under such a rule unless you give it a class of its own. To change that
color, set `--ui-skip-link-color` to one that contrasts with the `ink` background in light and dark.

Astro apps should mount `UIPrimitives` once in the root layout when using interactive primitives
such as dialogs, menus, popovers, tabs, carousels, command lists, toggles, validated forms, or
toasts. Do not place `UIPrimitives` in each component example or next to each primitive instance;
one root include enhances all matching `data-ui-*` markup on the page.

```astro
---
import UIPrimitives from '@santi020k/lumen-astro/runtime'
---

<UIPrimitives />
```

## Astro

Use direct named imports from `@santi020k/lumen-astro`.

```astro
---
import { Button, Card, Input, Label } from '@santi020k/lumen-astro'
---

<Card>
  <Label for="email">Email</Label>
  <Input id="email" type="email" placeholder="you@example.com" />
  <Button type="submit">Subscribe</Button>
</Card>
```

`Stat` defaults to a `div`. Choose `as="article"` for a self-contained metric with supporting
content, or `as="section"` for a labeled region. Do not use a semantic root solely for styling.
Its visual variants are `default`, `accent`, and `glass`; reserve `accent` for featured metrics and
keep glass selective.

Activating an ordinary local link moves focus to its destination while preserving native hash
scrolling and history. A heading receives temporary `tabindex="-1"`, removed on blur; authored
tab order is preserved. Canceled clicks, modifier keys, downloads, and other browsing targets
keep their normal behavior. Passive scrolling only updates the current link and never moves focus.

For long reading surfaces, use `Anchor` for local section navigation and pass each item’s optional
heading `depth`, `index`, and `description` when hierarchy matters. Anchor also respects root `scroll-padding-top` and heading `scroll-margin-top` after text resizing. Use `activationOffset` for fixed
application headers. Use `ScrollProgress` for document position; keep `Progress` for
application-controlled task completion. Add `showValue` to print the rounded percentage beside the
bar, or pass `valueLabel` (such as "24 of 48") to replace that text and `aria-valuetext`. In Astro,
dispatch `ui:progress-change` with `{ value, max?, valueLabel? }` from the `Progress` root when
browser state changes after hydration. Non-finite or missing fields keep the current state, and
every adapter clamps to finite ARIA values. Use `Spinner` for unknown-duration waits.

Skeleton and Spinner are decorative (`aria-hidden`) unless named. For a group of placeholders,
announce loading once: wrap them in one `role="status"` region with `aria-busy="true"` and a
`VisuallyHidden` label, and keep the Skeletons unnamed. Size placeholders with `shape`
(`rectangle`, `text`, `circle`), `width`, and `height`, and use deterministic widths rather than
random values so server and client markup match. Use `pattern="dots"` for a dotted fill on any
shape. The default is `solid`. Both support `animation="shimmer"`, `"pulse"`, or `"none"`.
The application controls data fetching and when to show placeholders.

`Pill` accepts `neutral`, `brand`, and `outline` variants, plus native link and count composition.

## React

In v7, `TabsContent` aliases `TabsPanel` and `DialogDescription` connects its paragraph to the
closest mounted dialog. For server-rendered descriptions, supply matching `id` and
`aria-describedby` values too. `IconButton` requires a nonempty `aria-label`. Inside
`<Table><table>`, use native sections and rows or the React parts `TableHeader`, `TableBody`
and `TableRow`. Keep the native `table` element in either case.

React components share the same visual classes and data attributes as Astro components. For
behavior-heavy primitives, use the React behavior hooks from `@santi020k/lumen-react` (`useDialog`,
`usePopover`, `useDropdownMenu`, `useTabs`, `useSelect`, `useToast`, and `useTooltip`), which track
the Astro runtime's ARIA, keyboard, Escape, dismissal, and toast controller semantics.

The React package entry is a client boundary. In Next.js, it can be imported by a Server Component
without evaluating Lumen's contexts and hooks in the React server runtime; the rendered Lumen
subtree becomes a Client Component boundary. Vite and other client-rendered React applications use
the same entry without additional setup.
For stateless Badge, Card composition, layout, form-label, progress, loading, typography, and
visually-hidden usage in a React Server Component, import from
`@santi020k/lumen-react/server`. That entrypoint contains the implementations directly and avoids
creating a client boundary. Keep event handlers, hooks, and interactive primitives on the package
root inside a Client Component.
`Button`, `Link`, `ButtonLink`, and `Input` accept React 19 DOM refs directly as props.
`Button asChild` composes the button contract onto one child element. Across adapters, native
numeric `size` remains available on `Input` and `NativeSelect`; use `visualSize` in Astro and React,
or `visual-size` in Elements, for presentation.
`Stat as` and `variant` follow the same semantic-root and visual guidance as the Astro component.

```tsx
import '@santi020k/lumen-react/styles.css'
import { Button, Card, Input, Label } from '@santi020k/lumen-react'

export function SubscribeForm() {
  return (
    <Card>
      <Label htmlFor="email">Email</Label>
      <Input id="email" type="email" placeholder="you@example.com" />
      <Button type="submit">Subscribe</Button>
    </Card>
  )
}
```

Use `ErrorBoundary` from `@santi020k/lumen-react` for render errors instead of writing a class
boundary. Its default fallback is a politely announced `ErrorState` with a retry `Button`; it never
renders the thrown message or stack. Pass localized `title`, `description`, and `retryLabel`, report
through `onError`, and reset with `resetKeys` or the retry action. A `fallback` node or
`({ error, reset })` render function replaces the default and must sanitize anything it shows. Event
handler, async, and server errors stay in the data layer or router.

```tsx
import { ErrorBoundary } from '@santi020k/lumen-react'

;<ErrorBoundary
  onError={(error, info) => reportError(error, info.componentStack)}
  resetKeys={[projectId]}
  retryLabel="Try again"
  title="Could not load projects"
>
  <ProjectList projectId={projectId} />
</ErrorBoundary>
```

For React Hook Form, spread `register()` directly onto native-backed controls. Install
`@santi020k/lumen-react-hook-form` only for controlled composites such as `Select`, `DatePicker`,
`InputOTP`, and `ListBox`. Do not combine React Hook Form and `useFormValidation` unless the
application intentionally coordinates two validation sources. For schema validation, use
`zodResolver` or `yupResolver` from `@hookform/resolvers`; keep Zod or Yup in the application and
render the resulting React Hook Form errors through Lumen's `FieldError` contract.

## Web Components

Register custom elements once, then use `lumen-*` tags in HTML. The elements adapter includes
interactive behavior parity for DataTable, Dialog, Popover, DropdownMenu, ContextMenu, Tabs,
Select, ThemeBuilder, Toast, Tooltip, forms, RichTextEditor, Schedule, and VirtualList: selection,
validation, rich text command, context menu, schedule drag/drop, theme, and range events, ARIA
state, roving/listbox keyboard paths, Escape/outside dismissal, focus return/trapping, native
select form participation, and the same toast controller events as the Astro runtime.

```html
<script type="module">
  import { defineLumenElements } from "@santi020k/lumen-elements/define";

  defineLumenElements();
</script>

<lumen-card>
  <label for="email">Email</label>
  <lumen-input
    id="email"
    type="email"
    placeholder="you@example.com"
  ></lumen-input>
  <lumen-button type="submit">Subscribe</lumen-button>
</lumen-card>
```

For a surface that uses only Badge, Button, Card, and Combobox, import
`@santi020k/lumen-elements/components/badge`, `/button`, `/card`, and `/combobox` and call their
corresponding `defineLumenBadge`, `defineLumenButton`, `defineLumenCard`, and `defineLumenCombobox`
functions. Those implementation-level entrypoints avoid the complete catalog bundle; the Combobox
entrypoint includes its filtering and keyboard behavior. Continue using `defineLumenElements` for
any component without a granular entrypoint.

For a foundation-only custom-element surface, import `defineLumenFoundations` from
`@santi020k/lumen-elements/components/foundations`. It registers Card compound parts, Container,
Direction, Grid, Label, Separator, Skeleton, Spinner, Stack, Typography, and VisuallyHidden without
pulling the complete catalog implementation.

Put input elements inside a native `<form data-ui-form>`. Scalar Lumen controls participate in
`FormData`, validity, disabled state, focus, and reset through form-associated custom-element
behavior with a native-control fallback. Do not generate `<lumen-form>` as the submission
container.

## Dioxus

Use `lumen-dioxus` for Rust apps built with Dioxus 0.7 on the web, desktop, mobile, or Dioxus
Native. It covers the complete component catalog with the same markup as the React adapter and
runs interactions in Rust. Add `lumen-dioxus = "7.2"` to `Cargo.toml`, keep the renderer choice in
the app's own `dioxus` dependency, render `LumenStyles` once, and wrap the app in `LumenTheme`:

```rust
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

#[component]
fn App() -> Element {
    let mut email = use_signal(String::new);

    rsx! {
        LumenStyles {}
        LumenTheme { scheme: LumenScheme::Light,
            Card {
                Field { control_id: "email",
                    Label { r#for: "email", "Email" }
                    Input { id: "email", r#type: "email", value: email(), oninput: move |event: FormEvent| email.set(event.value()) }
                }
                Button { r#type: "submit", "Subscribe" }
            }
        }
    }
}
```

Props use snake case versions of the React names (`default_value`, `on_value_change`), option
enums instead of strings (`ButtonVariant::Secondary`), and `r#for`/`r#type` for reserved words.
Use icon constants such as `Icon { icon: &icons::lucide::SEARCH }`; brand icons need the
`brand-icons` feature. Dioxus v7 enables `icon-names` and `locale-data` by default. If you use only
icon constants and still need localized numbers, disable default features and re-enable
`locale-data`. Enable `fonts` for the preset faces, including JetBrains Mono with
`LumenPreset::Mono`. On Dioxus Native, check controls render as ARIA buttons, and clipboard,
scroll-observer, `contenteditable`, and Rive features fall back to documented states. Each
component's reference lives in `packages/dioxus/docs/components/`.

## Tauri v2 and Rust desktop

For Rust desktop apps built with **Tauri v2**, keep local models, file access, and IPC in Rust and
use Lumen's existing web or Rust frontend adapters inside the system webview:

- **React 19 + Tauri v2**: Use `@santi020k/lumen-react` and install `lumen add tauri-ai-workbench --target react`
  for a Studio-themed AI workbench wired to Tauri v2 `Channel` streaming and explicit approval
  commands. Pass `{ Channel, invoke }` from `@tauri-apps/api/core` to `TauriAIWorkbench`.
- **Web Components + Tauri v2**: Use `@santi020k/lumen-elements` with `defineLumenElements()` and
  `data-lumen-preset="studio"` for minimal-JS HTML frontends.
- **Dioxus + Tauri v2**: Compile `lumen-dioxus` with `dioxus = { version = "0.7", features = ["web"] }`
  into WASM inside Tauri's webview when sharing Rust types across frontend and backend.

For native GPU-rendered Rust desktop apps built with Zed's **GPUI** and `gpui-kit` /
`gpui-component`, use `lumen-gpui-theme = "7.1"` (zero required runtime dependencies): typed tokens
for all ten presets (`Default`, `Studio`, `Mono`, `Paper`, `Luminous`, `Voltage`, `Signal`, `Classic`, `Aura`, `Dots`) in
light and dark modes, 100+ `gpui-component` `ThemeConfigColors` tokens + harmonized Zed/GPUI
syntax highlighting (`preset.theme_set_json()`), pure-Rust WCAG AA/AAA custom palettes
(`create_palette`), optional `lumen-gpui-fonts` with six TrueType faces (`fonts` feature), and optional Lucide
SVG assets (`icons` feature). For `gpui-kit` 1.0 apps, the companion `lumen-gpui` crate adds
one-line setup, live theme switching, a theme picker, controls, and AI workbench widgets. `gpui-kit`
uses Zed's `gpui` 0.3, so GPUI Community Edition (`gpui-ce` 0.3) apps use `lumen-gpui-ce` for the
same widgets instead: add `lumen-gpui-ce = "7.2"` next to `gpui-ce`, as its
[README](../packages/gpui-ce/README.md) shows. With Lumen MCP, call
`lumen_get_setup(target: "gpui")` for the theme crate. Include
`components: ["Button", "Tree"]` for the corresponding `gpui-kit` controls, imports and setup.

Both runtimes expose `MessageActions`, `PromptSuggestions`, and `SourceCitation`. Keep the
rating in the host view and resolve citation destinations before navigating.

For a `gpui-kit` review window, use [`lumen-gpui` 7](../packages/gpui/README.md#reviewing-images).
Use `ImageComparison` with two images or columns of tiles, keeping the after percentage in the
view. Use `StepNavigation` for previous and next actions and `Segmented::compact` to collapse
mode choices into a menu. Share the selected frame index with `Filmstrip`. Give `ChangeMinimap`
marker and viewport ranges as fractions of the full content height.
For a [code diff](../packages/gpui/README.md#reviewing-code), keep a `CodeDiffState` in the
view and replace it when the patch changes. Keep browser embedding and capture logic in the app.
To customize primary actions without replacing the preset, call `apply_brand` with light and
dark colors after `init_with`.

## Component Selection

Lumen 7.1 deprecates `AnimatedPortrait`, `Affix`, `Direction`, `Marker` and `Note` on the web. Existing
uses keep working in Lumen 7, but don't add new ones: use `Image` with `Badge`, `position: sticky`,
the `dir` attribute, `Badge` with `dot`, and `Callout` with a `label`. Pin a `FloatingBadge` with
`placement` inside a parent that has `position: relative`.

The shared catalog includes:

`Accordion`, `Alert`, `AlertDialog`, `Agenda`, `AspectRatio`, `Attachment`, `Autocomplete`,
`Avatar`, `Badge`, `BarChart`, `Breadcrumb`, `Bubble`, `Button`, `ButtonGroup`, `Calendar`, `Card`,
`Carousel`, `CharacterCount`, `Chart`, `Checkbox`, `CheckboxGroup`, `Collapsible`, `Code`, `Combobox`, `Command`,
`Container`, `ColorPicker`,
`ContextMenu`, `DataTable`, `DatePicker`, `DateRangePicker`, `Dialog`, `DialogForm`, `Direction`, `Drawer`,
`DropdownMenu`, `Empty`, `ErrorState`, `ErrorSummary`, `Field`, `FieldError`, `Form`, `Grid`, `HoverCard`, `Icon`,
`Graphic`, `Backdrop`, `Illustration`, `InlineEdit`, `Input`, `InputGroup`, `InputOTP`, `SeatMap`, `Item`, `KanbanBoard`, `KanbanColumn`, `Kbd`, `Label`, `LineChart`, `ListBox`, `Marker`, `Menubar`,
`Message`, `MessageScroller`, `NativeSelect`, `ContextNavigation`, `NavigationMenu`, `NumberField`, `Pagination`,
`PasswordField`, `PieChart`, `Popover`, `Progress`, `QRCode`, `CopyButton`, `RadioGroup`, `Resizable`, `RichTextEditor`,
`ScrollArea`, `Schedule`, `SearchDialog`, `SearchDialogTrigger`, `SearchField`, `SecretValue`,
`Select`, `Separator`, `Sheet`, `Sidebar`, `SidebarTrigger`, `Skeleton`,
`Slider`, `Sparkline`, `Spinner`, `Stack`, `Switch`, `Table`, `Tabs`, `TagGroup`, `Textarea`, `ThemeBuilder`,
`TimeField`, `Toast`, `Toggle`, `ToggleGroup`, `Tooltip`, `Tree`, `TreeGrid`, `Typography`, and
`VirtualList`, and `VisuallyHidden`.

## Product Recipes

- Follow [the error-handling guide](./error-handling.md) when a generated interface needs failure
  feedback. Use `FieldError` and `ErrorSummary` for validation, `Alert` for persistent inline
  problems, `Toast` for brief non-blocking failures, and `ErrorState` only when a page or region
  cannot show its primary content. For a 404 page, render `ErrorState kind="not-found"` with
  `homeHref` instead of building one from `Empty`. In React, wrap such a region in `ErrorBoundary`
  to render that fallback for render errors with safe, localizable copy. Keep exception capture, logging, retry
  policy, and safe message mapping in application code. For React Native, SwiftUI, and Compose, follow the guide's native API
  mapping and announcement rules; do not invent a cross-platform error manager inside the component
  layer.

- Start full product surfaces from the bundled `analytics-dashboard`, `saas-admin`,
  `commerce-dashboard`, `project-workspace`, or `auth-onboarding` recipe. Install with
  `lumen add <recipe>` for Astro, or add `--target react` / `--target elements`. Keep the generated
  shared template stylesheet, then replace sample data and routes while preserving public Lumen
  components, semantic tokens, accessible names, focus paths, and responsive navigation.
- Start pricing sections from `lumen add interactive-pricing` and edit the plan data at the top of
  the installed file. Never build card-number, expiry, or security-code inputs: collect card details
  in the payment provider's hosted fields and theme them with `lumen add hosted-payment-fields`
  (`toStripeAppearance(resolveLumenPaymentTheme())`). See the hosted payment fields section of
  `docs/consumer-ui-recipes.md`.
- Use `Sparkline` for a compact trend beside a labelled metric, `BarChart` for categorical
  comparison, `LineChart` for ordered or time-series data, `PieChart` for a small
  part-to-whole breakdown. Pass already-aggregated `LumenChartSeries` data; keep statistics,
  resampling, model evaluation, and domain calculations in application code. Keep `showTable`
  enabled unless the same values are already available in a nearby semantic table. Prefer a bar
  chart when precise slice comparison matters or the pie would exceed roughly seven categories.
  Use `ScatterChart` for numeric relationships, `Heatmap` for a labeled matrix, `RangeChart` for
  low-to-high intervals, and `ComboChart` only when mixed marks share a meaningful domain.
  Use `WaterfallChart` for signed balance changes, `LollipopChart` for ranking, `DumbbellChart`
  for reference/current comparison, and `BulletChart` for actual/target comparison. Use `Histogram`
  for supplied bins, `BoxPlot` for supplied distribution summaries, `CalendarHeatmap` for daily
  activity, and `FunnelChart` for ordered cohort stages. Retrieve each specialized data contract;
  these components do not all accept `LumenChartSeries`. Keep statistical and conversion policy
  in the application, preserve missing days, and use density for unequal histogram bin widths. Use
  `Chart` as the custom SVG/canvas escape hatch. Preserve `null` gaps and the default accessible
  summary and fallback data. See `docs/data-visualization.md` for the full contract.
  Pass `labels` to replace every library-owned visible and assistive phrase. Finite zero is valid
  data, while an empty chart has no finite values; do not silently reinterpret an all-zero series
  as missing. Set `showTable={false}` (`showData={false}` on native adapters) only when an
  equivalent accessible table or scoreboard is adjacent.
  Keep stable identity in `datum.x` and put display text in `datum.xLabel`. Use `formatCategory`
  and `formatValue` for localized axes, SVG titles, and data tables. Choose
  `presentation="bare"` inside an existing Card, `categoryWidth` for long horizontal labels,
  `markers="auto"` or a numeric marker step for dense lines, and `emptyLabel` for actionable
  source-specific guidance.
- Use `FormattedNumber` for display-only numbers, amounts, percentages, compact counts, and
  units. Pass the raw number as `value` with `locale`, `format` (`decimal`, `currency`, `percent`,
  or `unit`; not `style`), `currency`, `notation`, `signDisplay`, and fraction digits. It renders
  `<data value>` without client JavaScript and reads ambiguous symbols such as `$` with the full
  currency name. Show quotas such as "3 of 5 seats" with `Meter segments={5} max={5} value={3}`,
  and wrap related `Stat`s in `StatGroup` (`dividers` for a joined strip). Compose a changelog
  from `Timeline`, `Badge`, and `FormattedDate`, and a notification bell from `Popover`, a bell
  `Icon`, and an `aria-hidden` `FloatingBadge` with the unread count in the button name; see the
  changelog and notification bell sections of `docs/consumer-ui-recipes.md`.
- Use `QRCode` to open a link, network or contact from another screen or from print. Set `label` to
  the outcome, such as "Join the guest Wi-Fi"; the default name reads the encoded value. Build Wi-Fi,
  contact, email, phone, message and location values with `createLumenQRCodeValue` from
  `@santi020k/lumen-core/qr-code` instead of writing them by hand. A Wi-Fi value holds the password,
  so set `label` and `caption` too. Style it with `shape`, `corners`, hex colors and `logo`, not CSS.
  Keep dark modules on a light background in dark themes, and keep values under about 120 characters
  with a logo. For downloads and print, use `svg` from `createLumenQRCode`. These designs exist on
  the web and in Dioxus; the native adapters
  [draw plain squares](native-parity/qrcode.md#differences-from-the-web-component).
- Use `Icon name="search"` or any Lucide icon name for standard interface pictograms. Kebab-case
  names work; Lumen 6 removed the old Lucide alias names, so look names up with
  `lumen_search_icons` or the icon catalog. In React, import icons known at build time from
  `@santi020k/lumen-react/icons`, including `Icon` itself, and render `<Icon icon={Search} />`.
  The root `Icon name` loads artwork on demand, but bundlers can emit a chunk for every name.
  Pair decorative icons with `decorative`, and pass `label` only
  when the icon carries meaning on its own. On the web, install and register
  `@santi020k/lumen-icons-brand` for supported brand marks; native adapters include those names.
  Then use `brand:github` or the adapter's generated equivalent. Render project-specific or
  unsupported brand SVGs through the default `Icon` slot. Astro reports unknown named icons during
  development instead of failing silently.
- Use `Schedule` with `Agenda`, `Calendar`, and `DatePicker` for booking, CRM, content calendar, and
  event planning screens. Mark slots with `data-ui-schedule-slot` and events with
  `data-ui-schedule-event`; the runtime emits `ui:schedule-change` when a draggable event is moved.
  `Calendar` renders a hidden input plus selectable date grid; Astro `UIPrimitives` and registered
  Web Components wire month navigation and roving keyboard focus directly, while React apps can use
  the `Calendar` component or `useCalendar` for the same date selection contract.
  Astro `UIPrimitives` and registered Web Components bind schedule drag/drop directly; React apps
  can use `useSchedule` for `rootProps`, `getEventProps`, `getSlotProps`, and `ui:schedule-change`
  parity. Use `createScheduleSlots`, `moveScheduleEvent`, and `expandRecurringScheduleEvent` from
  `@santi020k/lumen-core` for reusable schedule state; use `getScheduleConflicts` and
  `canPlaceScheduleEvent` before committing drag/drop changes. Persist local schedule edits with
  `createScheduleStorageKey`, `saveScheduleEvents`, and `loadScheduleEvents` against any
  `localStorage`-compatible adapter. Use `resizeScheduleEvent` and `resizeScheduleEvents` for
  snap-to-grid resize handles.
- Use `KanbanBoard` and `KanbanColumn` for status-based workspaces while continuing to use `Card` for
  items. Mark items with `data-ui-kanban-item` and put `data-ui-kanban-handle` on a dedicated button;
  do not make the whole card draggable. Astro and Elements emit the cancellable, controlled
  `ui:kanban-move-request` event, and React provides `useKanban`. The event reports `itemId`,
  `fromColumn`, `toColumn`, optional `beforeId`, and keyboard or pointer input, but never moves DOM or
  persists application data. The host owns validation, `aria-busy`, optimistic state, rollback,
  status names, and APIs. Use compact `Empty` states inside columns, preserve every column with
  `Skeleton` blocks while loading, and paginate large columns. Left and Right Arrow on a focused handle
  already request moves to the adjacent column, and the move detail is the server payload: persist
  `{ itemId, toColumn, beforeId }` and roll back on failure. Show column counts from host data next to
  the column heading, because paginated columns do not mount every card. Native `LumenKanbanColumn`
  renders counts through `formatCount`, and native `LumenKanbanBoard` offers localized move actions
  through `formatMove`. See [Kanban composition and movement](kanban.md).
- React applications can compose [TanStack-powered table views](data-table-views.md) through
  `DataTableView`, preserving application-owned cells and server queries. Numeric/date ranges and
  page-scoped selection are opt-in. Use `DataTableSavedViews` for explicit host-owned preference
  persistence, and `useLumenReviewWorkflow` for reviewed commands with stale-revision and unknown-outcome
  guards. Install `review-workflow`, `import-review` or `record-workspace` for executable React compositions.
- Use `DataTable`, `Tree`, `TreeGrid`, `VirtualList`, `Pagination`, and `Command` for dense data
  collection workflows. Astro and Elements wire selectable/sortable `DataTable` behavior and
  `VirtualList` range events; React also provides built-in fixed-height list windowing. `Tree`
  and `TreeGrid` use roving keyboard focus, and `VirtualList` emits `ui:virtual-list-range` as the
  rendered range changes. Use `createDataViewState`,
  `serializeDataViewState`, `parseDataViewState`, `applyDataViewState`, and `getVirtualRange` for
  saved views, filtering, sorting, pagination, and virtualization math. Use
  `createDataViewStorageKey`, `saveDataViewState`, and `loadDataViewState` when saved views should
  survive navigation or reloads. Use `pinDataViewColumn`, `unpinDataViewColumn`,
  `toggleDataViewSelection`, `createDataViewSearchParams`, and `createDataViewServerRequest` when
  connecting dense views to router state or server-backed data.
- Write a `Table` for rows people read or compare, and a `DataTable` when the rows come from columns
  and records. `layout="scroll"` (the default) scrolls sideways; add `scrollCue` when the overflow
  isn't obvious. `layout="records"` stacks rows into cards and `layout="condensed"` hides secondary
  columns while the table itself is narrower than 48rem; a table inside a shrink-to-fit parent
  (inline-grid, `width: max-content`) needs a definite width. Write cells with `TableCell` in Astro
  and React: `record="title"`, `"trailing"`, `"actions"`, `"meta"` or `"wide"` places a cell in a
  records card, `secondary` hides a column whose values the title repeats inside
  `ui-table__meta ui-table__narrow`, `numeric` marks figures, and `header` renders the column
  header. Elements and Dioxus keep native cells with the `ui-table__cell--*` classes. Link the row title with `ui-table__row-link` instead of a row
  click handler, and keep totals in `tfoot`. Use `stickyHeader` with `--ui-table-max-height` for
  long tables. `DataTable` takes `record`, `secondary` and `numeric` on columns, and `loading` and
  an empty message (`emptyLabel` or the `empty` slot in Astro, `empty` in React, `empty-label` in
  Elements). It doesn't filter or search rows; pair it with `FilterBar`, or use React
  `DataTableView`.
- Use `Resizable` for split-pane editors, dashboards, inspectors, and side-by-side review layouts.
  Astro `UIPrimitives` and registered Web Components generate separator handles and pane sizing
  directly; React apps can use the `Resizable` component or `useResizable` for pointer, keyboard,
  min/max, and double-click reset parity.
- Use `ThemeBuilder`, `ColorPicker`, `Card`, `Button`, and `Input` to build token preview and export
  tools. Add `data-ui-theme-brand-hue`, `data-ui-theme-accent-hue`, `data-ui-theme-scheme`,
  `data-ui-theme-mode`, manual color inputs such as `data-ui-theme-primary-hex`, and
  `data-ui-theme-target` for scoped live previews. Add `data-ui-theme-export-format`,
  `data-ui-theme-export`, and `data-ui-theme-output` to copy CSS, Figma variable JSON, or design
  token JSON. Astro `UIPrimitives` and registered Web Components wire those controls directly;
  React apps can use `useThemeBuilder` for the same tokens, exports, and control props. Use
  `createThemePalette`, `createThemeBuilderTokens`, `exportThemeBuilderValue`, `exportThemeCss`,
  `parseThemeCss`, and `scoreThemeContrast`
  for theme import/export and accessibility checks. Use `suggestReadableInk`, `mergeThemeTokens`,
  and `tuneThemeContrast` when generated palettes need readable foreground repair.
- Use `RichTextEditor` with `ButtonGroup`, `ToggleGroup`, and `Textarea` for editor compositions.
  Controls with `data-ui-editor-command` request formatting, block, history, link or list commands;
  use `data-ui-editor-value` for value-bearing commands. Before the browser executes a command,
  Lumen emits the bubbling, cancelable `ui:editor-command-request` event. External engines must
  call `preventDefault()` and set `event.detail.executed` to their synchronous result. A failed
  external command never falls back to the browser. The existing `ui:editor-command` event reports
  completion; use it for notifications, not executing the command again.
  Editable surfaces support formatting shortcuts and emit `ui:editor-change` with HTML and text.
  Set `data-ui-editor-native-state="false"` when an external engine owns toolbar state.
  React apps can use `useRichTextEditor({ commandHandler: ({ command, value }) => boolean })`;
  providing a handler disables native toolbar state syncing by default. Use `nativeState` to
  explicitly control that policy. Engine commands are synchronous; engines with asynchronous
  work should manage completion themselves. Keep Tiptap, ProseMirror, Lexical and other engines
  in the application.
- Use `Autocomplete`, `SearchField`, `NumberField`, `TimeField`, `DateRangePicker`, `ColorPicker`,
  and `TagGroup` when forms need more than plain text inputs. Add `data-ui-form` to forms that
  should reflect native Constraint Validation API state into `Field` error slots on blur and submit.
  For `InputOTP`, Astro `UIPrimitives` and registered Web Components render/sync a real native input
  with visual OTP segments; React apps can use the `InputOTP` component or `useInputOTP` for the
  same sanitization, paste handling, and caret navigation.
  For `SeatMap`, each seat is a native checkbox that submits its id under `name`. Astro
  `UIPrimitives` and registered Web Components add arrow keys, `max`, `required` and
  `ui:seat-map-change` with `detail.selected`; React reports `onValueChange(selected, { result })`.
  For `DateRangePicker`, Astro `UIPrimitives` and registered Web Components sync the paired native
  date input `min`/`max` constraints directly; React apps can use `useDateRangePicker` for the same
  start/end syncing props.
  Use native attributes such as `required`, `pattern`, `min`, `max`, and `type`; add
  `data-error-required`, `data-error-pattern`, `data-error-min`, `data-error-max`, or
  `data-error-custom` when a control needs custom copy. Listen for `ui:validate` to call
  `control.setCustomValidity(message)` before the runtime reads validity, and listen for
  `ui:invalid` or `ui:valid` on the form for submission state. Astro `UIPrimitives` and registered
  Web Components bind `data-ui-form` directly. In React, use `Form` with `submit`; reach for
  `useFormValidation` only when you need its CustomEvents on a form you submit yourself, and call
  `formProps.onReset` from a custom `onReset`.
  Validation clears only the errors it added, so render server errors straight into the field: they
  survive blur and reset until the value changes or fails a native check. Inside a shadow root, call
  `enhanceLumenForms(root)`; registration only reaches the document. See
  [field errors and server messages](form-controls.md#field-errors-and-server-messages).
- Use `InlineEdit` to change one value where people read it, such as a project name or description
  on a details page. Use a `Form` instead when several fields are saved together, need a review
  step, or must work without JavaScript: without the runtime, InlineEdit shows only the value. Give
  it a `label`, native constraints (`required`, `maxLength`, `pattern`), and `multiline` for longer
  text. Lumen trims and validates the value, but saving it is up to the application. In Astro
  (with `UIPrimitives`) and Elements, listen for the cancelable `ui:inline-edit-change` event and
  send `event.detail.value` to the server. Call `event.preventDefault()` to keep the editor open, or
  `event.detail.revert()` to show the previous value again when a later request fails. In React,
  pass a controlled `value` with `onValueChange(value, details)`; call `details.preventDefault()`
  to keep the editor open, and set `value` back to `details.previousValue` to revert. Do not
  rebuild it from `ui-*` classes or a hidden `Input`.
- Use `Toast` for transient feedback. Static `<Toast>` markup works without
  JavaScript. With Astro `UIPrimitives` or registered Web Components, create toasts with
  `window.LumenToast.create(detail)`, `LumenToast.create(detail)` from `@santi020k/lumen-elements`,
  or `document.dispatchEvent(new CustomEvent('ui:toast', { detail }))`; update them with
  `.update(id, detail)` or `ui:toast-update`; and dismiss them with `.dismiss(id?)` or
  `ui:toast-dismiss`. `detail` supports `title`, `description`, `variant`, `duration`, `placement`,
  `max`, and `action: { label, value }`. Destructive toasts use `role="alert"`; other variants use
  `role="status"`. Runtime toasts pause their timeout on hover or focus, and Escape dismisses the
  focused toast.

## Runtime CustomEvents

When `UIPrimitives` is mounted, or when Web Components are registered for matching behavior, Lumen
uses these CustomEvents:

| Event                            | Target                                                   | Detail                                                                                                                         | Fires When                                                                                                |
| -------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `ui:data-table-selection-change` | `DataTable` root `[data-ui-datatable]`                   | `{ values: string[] }`                                                                                                         | Selectable row checkboxes, the select-all checkbox, or form reset changes selected row values.            |
| `ui:data-table-expansion-change` | `DataTable` root `[data-ui-datatable]`                   | `{ value: string, expanded: boolean, values: string[] }`                                                                       | A `[data-ui-datatable-expand]` button shows or hides its detail row.                                      |
| `ui:schedule-change`             | `Schedule` root `[data-ui-schedule]`                     | `{ eventId?: string, slot?: string }`                                                                                          | A draggable schedule event is dropped on a `[data-ui-schedule-slot]`.                                     |
| `ui:virtual-list-range`          | `VirtualList` root `[data-ui-virtual-list]`              | `{ startIndex: number, endIndex: number }`                                                                                     | The virtual list calculates its visible range on init or scroll.                                          |
| `ui:kanban-move-request`         | `KanbanBoard` root `[data-ui-kanban]`                    | `{ itemId: string, fromColumn: string, toColumn: string, beforeId?: string, input: 'keyboard' \| 'pointer' }`                  | A handle requests a controlled move; the event is cancellable and never moves data or DOM.                |
| `ui:tag-remove`                  | `TagGroup` root `.ui-tag-group` or `[data-ui-tag-group]` | `{ value?: string }`                                                                                                           | A `[data-ui-tag-remove]` control removes its closest tag or list item.                                    |
| `ui:search-dialog-request`       | `SearchDialog` dialog or `lumen-search-dialog` host      | `{ query: string, signal: AbortSignal, respondWith(results): void }`                                                           | A query runs without a `search` provider; `bindLumenSearchDialog` answers it.                             |
| `ui:editor-command-request`      | `RichTextEditor` root `[data-ui-rich-text-editor]`       | `{ command: string, executed: boolean, value?: string }`                                                                       | Cancel before execution and set executed for external engine ownership.                                   |
| `ui:editor-command`              | `RichTextEditor` root `[data-ui-rich-text-editor]`       | `{ command: string, executed: boolean, value?: string }`                                                                       | A toolbar control or keyboard shortcut runs an editor command.                                            |
| `ui:editor-change`               | `RichTextEditor` root `[data-ui-rich-text-editor]`       | `{ html: string, text: string }`                                                                                               | Editable content changes or an editor command runs.                                                       |
| `ui:theme-change`                | `ThemeToggle` control or `lumen-theme-toggle`            | `{ previousTheme?: string, storageKey: string, theme: string }`                                                                | A visitor picks a theme in any adapter; restoring a saved theme on load does not fire it.                 |
| `ui:theme-change`                | `ThemeBuilder` root `[data-ui-theme-builder]`            | `{ hue: number, accentHue: number, mode: 'generated' \| 'manual', scheme: 'dark' \| 'light', tokens: Record<string, string> }` | Hue, manual color, mode, or scheme controls update generated tokens.                                      |
| `ui:theme-export`                | `ThemeBuilder` root `[data-ui-theme-builder]`            | `{ css?: string, format: 'css' \| 'figma' \| 'tokens', tokens: Record<string, string> \| null, value: string }`                | A `[data-ui-theme-export]` control writes the selected export to the output and clipboard when available. |
| `ui:language-change`             | `LanguageToggle` control                                 | `{ previousValue: string, value: string }`                                                                                     | Requests or applies the next configured locale.                                                           |
| `ui:validate`                    | Form `[data-ui-form]`                                    | `{ control, form, value }`                                                                                                     | Before validation state is read, so custom code can call `control.setCustomValidity(message)`.            |
| `ui:invalid`                     | Form `[data-ui-form]`                                    | `{ control?, controls?, form }`                                                                                                | Blur or submit validation finds invalid controls. Failed submits focus the ErrorSummary or first control. |
| `ui:valid`                       | Form `[data-ui-form]`                                    | `{ control?, controls?, form }`                                                                                                | Blur or submit validation finds the checked control or form valid.                                        |
| `ui:form-submit`                 | Form `[data-ui-form]`                                    | `{ form, submitter, values, waitUntil(promise): void }`                                                                        | A submit passes validation. Cancelable. Call `waitUntil` to submit from script and show returned errors.  |
| `ui:inline-edit-change`          | InlineEdit `[data-ui-inline-edit]`, `lumen-inline-edit`  | `{ name, previousValue, value, revert(): void }`                                                                               | A valid, changed value is saved. Cancelable: `preventDefault()` keeps the editor open.                    |
| `ui:toast`                       | `document`                                               | `{ id?, title?, description?, variant?, duration?, placement?, action? }`                                                      | Creates a runtime toast in the matching notification viewport.                                            |
| `ui:toast-update`                | `document`                                               | `{ id, title?, description?, variant?, duration? }`                                                                            | Updates a runtime toast.                                                                                  |
| `ui:toast-dismiss`               | `document`                                               | `{ id? }`                                                                                                                      | Dismisses one runtime toast, or all runtime toasts when `id` is omitted.                                  |
| `ui:toast-action`                | Toast `[data-ui-toast]`                                  | `{ id, value? }`                                                                                                               | A runtime toast action button is pressed, unless the action specifies a custom event name.                |

## Registry Helper

`@santi020k/lumen` exports typed component, recipe, and documentation metadata from
`@santi020k/lumen/registry`. Install the optional `@santi020k/lumen` development dependency for its small
`lumen` binary. Web adapters do not install CLI tooling since v5. Individual components are addressable by name, including
kebab-case aliases such as `data-table`:

```bash
lumen list
lumen show Button
lumen show data-table
lumen add Button
lumen add Button --target react
lumen add Button --target elements
lumen add data-table
lumen show scheduler
lumen add scheduler
lumen add scheduler --target react
lumen add scheduler --target elements
lumen add scheduler --dry-run
lumen add scheduler --fail-on-conflict
lumen add scheduler --force
lumen add scheduler --merge
lumen list --registry ./registry/lumen.registry.json
lumen add custom-recipe --registry ./registry/custom.registry.json
lumen add private-recipe --registry https://example.com/lumen.registry.json --registry-token "$TOKEN"
lumen install
lumen doctor --json
lumen doctor-native --json
lumen init --framework astro --tailwind
```

`lumen doctor-native` emits the same adoption inventory and Android toolchain preflight in readable
text or JSON. Treat direct-primitive matches as review suggestions, not rewrite instructions: first
confirm whether a surface is product-owned and whether the public Lumen contract preserves its
behavior. A failed JDK, SDK, platform-package, or required-NDK preflight should be fixed before
starting Gradle so native compilation does not obscure the setup problem.

`lumen add <component>` defaults to an Astro wrapper. Use `--target react` for a local React wrapper
or `--target elements` for a custom-elements starter. Check each recipe’s available frameworks before installation. Most bundled recipes accept `--target astro`,
`--target react`, and `--target elements`; external registry inline files keep their authored paths
and sources. Those paths must be unique, relative forward-slash paths: the installer rejects
absolute paths, parent traversal, symbolic-link path segments, and paths inside `.git`,
`node_modules` or Husky's `.husky/_` hooks folder before writing any file. Setup dependencies must
be npm package names with an optional exact version, caret or tilde range, x-range or dist-tag, such
as `@scope/name@^1.2.3`; comparators, `||`, `*` and protocols such as `npm:` or `file:` fail the add.
Registry manifests are limited to 5 MiB
by default; programmatic `loadLumenRegistry` callers can lower the
limit with `maxBytes` and control remote request time with `timeoutMs`.

Before inventing a wrapper or custom class pattern, check the component source in
`packages/astro/components`. Astro is the reference implementation for props, class names, data
attributes, and accessible markup.

## Styling Rules for Generated Code

- Read the [content flow contract](content-flow.md). Stack and Grid own sibling gaps; surfaces own
  padding; Field owns label/control/feedback spacing. Do not add another child margin for the same
  relationship. Use `gap="related"` for closely related controls, `gap="group"` for separate groups,
  `gap="section"` for major sections and `gap="page"` between page bands such as a hero and the
  section after it. Retrieve spacing tokens through MCP.
- Use Card parts for header/body/actions and a nested Stack inside complex CardContent. Card
  handles missing or hidden parts and wraps footer actions. Choose `density="compact"`,
  `"comfortable"` (default) or `"spacious"` instead of scattering padding overrides.
- Root density is separate from Card's `density` prop. Without `data-ui-density`, controls are
  40px with a fine pointer and 44px on touch screens and narrow viewports;
  `data-ui-density="comfortable"` makes them 44px everywhere, a step larger than unset. Map an
  app's "Comfortable" or "Default" setting to unset unless it should enlarge controls.
- Keep text rhythm inside Prose or Typography. Verify long and translated text, enlarged text,
  validation states, optional sections and mobile wrapping before calling a composition finished.
- Size one-off text with a type role, never a literal `font-size`: `<Typography variant="headline">`
  wrapping the heading element the outline needs, or `var(--ui-text-<role>)` in application CSS.
  The roles, largest first, are `display`, `headline`, `title`, `title-sm`, `lead`, `body`,
  `body-md`, `body-sm`, `label`, `caption` and `micro`. Use one `display` or `headline` per page.
- For content-led Astro pages, install `editorial` with `lumen add editorial --target astro`.
  Reuse its cover spread, introduction, content card, replacement notice, contact panel,
  testimonial spotlight, linked timeline, site footer, or video dialog.
  Pass application copy, links, media, and unique heading IDs explicitly. See the
  [editorial recipe guide](editorial-recipes.md); React and Elements ports are not included.
- For interactive Astro editorial pages, install `article-reading`, `site-search-dialog`, or
  `image-viewer`. See the [interactive editorial recipe guide](interactive-editorial-recipes.md)
  for heading IDs, search provider registration, and optimized media slots. `site-search-dialog`
  composes `SearchDialog` and `SearchDialogTrigger`; see [site search](#site-search).
- Use the `page-header` and `section-header` recipes for dashboard identity, optional breadcrumbs,
  status/count badges and independent actions. Keep headings in document order, pass translated
  navigation/action labels and unique heading ids, and connect buttons to application-owned handlers.
- Retrieve complete `content-flow-header`, `content-flow-settings`, `content-flow-list` and
  `content-flow-actions` examples with `lumen_get_recipe`; the CLI installs the same compositions.
  Keep one outer Container for fluid gutters. Card permits interactive overflow; use AspectRatio
  to clip media. Reading blocks trim their outer margins, so avoid compensating offsets.

- Do not require consumers to configure Tailwind for Lumen components.
- Prefer component props and composition before adding custom CSS.
- Assign each visible outer edge to one container. For flush content inside a rounded frame,
  let the frame own the border and corner clipping; remove child rounding with supported props.
  For example, use `<Image radius="none" ... />` below a framed header: `Image` defaults to
  `radius="lg"`, which otherwise leaves rounded gaps at the shared edge. Keep standalone image
  rounding when appropriate. Prose preserves the public Image radius prop; its generic media
  rounding applies only to unstyled article images.
- Dedicated media frames (AspectRatio, CoverImage, DeviceFrame, ImageComparison, MediaViewport,
  and MediaThumbnail) own clipping and flatten flush media corners, including public Image and
  optimized picture children. Keep interactive cards outside those frames. See the
  [frame styling contract](styling-contract.md#frame-borders-and-corners).
- Use a single divider between header and body rather than overlapping full borders. Inset
  surfaces with padding may have their own radius; account for the inset so their curves align.
  Clip artwork at its frame, not an entire interactive surface where focus rings or overlays
  could be cut off. Verify shared corners, borders, and keyboard focus at phone and desktop
  widths in both light and dark themes.
- Use the shared token names for custom surfaces: `canvas`, `surface`, `surface-muted`,
  `surface-strong`, `line`, `ink`, `ink-soft`, `ink-muted`, `brand`, `brand-solid`, `brand-soft`,
  `accent`, `success`, `warning`, and `danger`. Write them as `hsl(var(--surface))`, or use the
  `--ui-color-<name>` OKLCH alias when you mix or derive a color, for example
  `color-mix(in oklch, var(--ui-color-brand) 16%, transparent)`.
- Animate custom movement (position, scale, size) with `--ui-spring-fast`, `--ui-spring-standard`
  or `--ui-spring-slow` and the matching `--ui-spring-<name>-duration`. Keep color and opacity on
  `--ui-ease`. Use `--ui-shadow-sm`, `--ui-shadow-md` and `--ui-shadow-lg` for elevation instead of
  custom shadows.
- Use `glass` as a boolean prop or attribute for glass surfaces when supported.
- Preserve semantic labels, keyboard paths, focus states, and native form attributes. Let visible
  text name links and buttons; an `aria-label` on an element with visible text must start with that
  text.
- Write the app's default appearance on `<html>` in the root document: `data-theme`,
  `data-lumen-preset`, `data-lumen-palette` and `data-ui-density`. A user preference may change them
  at runtime, but a new page, a later session or a sibling app reads the defaults from source.
- Before adding a page or a sibling app, call `lumen_get_project` (or run `lumen context`) on the
  existing app, then read the closest existing page, and reuse their attributes, including values set
  only at runtime, palette and spacing. Give the same meaning the
  same component, variant, tone and size; don't add a badge variant, colored metric values or a
  control size that no existing page uses.
- At phone width, check that words, emails, numbers and percentages don't break across lines, that
  a record's actions stay with the record, and that initials and icons sit centered.

## Figma Handoff

Use `exportLumenThemePackFigma(pack)` from `@santi020k/lumen-core` to export a `LumenThemePack`
with paired light and dark Figma modes. For single-mode theme builder output, use
`exportThemeBuilderValue(tokens, scheme, 'figma')`. The earlier `exportThemeFigmaVariables`
export was removed in v6. Use `exportThemeDesignTokens` from `@santi020k/lumen-core/figma` for
standard design-token JSON. See [docs/figma.md](figma.md) for the complete workflow and examples.

## When Editing This Repo

- Shared contracts belong in `packages/core`.
- Astro implementation and standalone CSS belong in `packages/astro`.
- React-specific primitives belong in `packages/react`.
- Web Component-specific primitives belong in `packages/elements`.
- Update the relevant package README when public usage changes.
- Add tests beside package code as `*.test.ts` when behavior, exported metadata, or component
  contracts change.

### React inline range calendar

For a range editor with both endpoint calendars visible, use the React-only
`DateRangeCalendar` export. Pass `value={{ start, end }}`, `onValueChange`, required
`labels={{ start, end, presets }}`, `locale`, optional `min`/`max`, and optional
`presets={[{ label, value: { start, end } }]}`. `formatDate` customizes the displayed
endpoint summaries. Keep a draft in the consuming application and apply it only
when confirmed. ISO endpoints must be valid and ascending. Crossing a boundary
moves the other endpoint; presets outside the bounds are disabled. The component
shares `useCalendar` keyboard behavior and stacks its calendars on narrow screens.

For React input-attached range selection, import `DateRangeInput` from
`@santi020k/lumen-react`. Pass controlled ISO `value`/`onValueChange`, an accessible
`label`, and localized `labels` containing `start`, `end`, `presets`, `apply`, and
`cancel`. It owns draft state and confirmation, anchors a non-modal popover to its
trigger, and supports keyboard dismissal and responsive scrolling. Use `validate`
for domain restrictions and `renderSummary` for draft details. Optional
`name={{ start: 'from', end: 'to' }}` submits applied ISO values through hidden inputs.
See the React README for the complete usage and browser fallback contract.

## Fixed-height virtual lists

`VirtualList` uses the same DOM windowing controller in Astro, React and Elements. All rows remain
mounted; offscreen rows are hidden, and inert spacers preserve the complete scroll height. This
reduces displayed rows, not the cost of creating the initial DOM. Use pagination or an application
renderer when retaining the entire dataset in the DOM is too expensive.

Use `itemSize` (Astro/React) or `item-size` (Elements) for a fixed row height in pixels, defaulting
to 44. `overscan` defaults to four rows on each side. Every direct element child is a row; put
controls inside it, and keep headers or empty-state actions outside the list. Rows must fit the
configured height; variable-height measurement is not supported. Do not add external row margins
or gaps. Initially hidden rows remain hidden and are excluded from the window.

The controller refreshes on scrolling, resizing, direct child changes and sizing attribute changes.
A focused row and its neighboring rows remain available for native Tab navigation, which can extend
the displayed window until focus moves. Name the scroll container using `aria-label` or
`aria-labelledby`; it is keyboard-focusable by default. `ui:virtual-list-range` reports inclusive
`startIndex` and `endIndex` when the displayed range or item count changes. Empty lists use
`{ startIndex: 0, endIndex: -1 }`. `data-ui-range-start` and `data-ui-range-end` mirror the current
window. Elements disconnect and React unmount restore original row styles and hidden state.

## NumberField boundary

`NumberField` remains a native number-input wrapper. The v4 consumer audits do not establish a
shared requirement for a locale-aware draft parser. Applications needing decimal-comma entry,
lossless monetary drafts or currency rules should retain their explicit parsing and validation
policy; Lumen must not infer currency units or precision from locale.

## Combobox keyboard behavior

Combobox keeps DOM focus in its input while Arrow Up/Down changes the active option through
`aria-activedescendant`. Enter commits the active option only while the list is open; without an
active option, normal form submission remains available. Home, End, Left and Right retain native
text editing. Composition input and canceled keyboard events do not trigger selection or dismissal.
Escape closes the innermost open control first, preserving an enclosing popup or dialog until the
next Escape. Tab dismisses the list when focus leaves the component.

Astro and Elements observe added, removed, relabeled and disabled options. React derives options
from its current props. Disabled and read-only inputs stay closed. All three match both option labels
and values. Astro and React take strings or `{ value, label, disabled }` options. Elements reads
authored options with `data-value`.

- In text mode, choosing an option writes its value into the visible input. React reports typing
  and selections through both `onChange` and `onValueChange`.
- With `mode="select"` in Astro or React, the input displays the label and a hidden input submits
  the option value under `name`. In Elements, supply that hidden `input[data-ui-combobox-value]`
  and omit the visible input's name. Closing the list restores the chosen label unless the user
  emptied the field, which clears the choice. React reports typing through `onChange` and changes
  to the submitted value through `onValueChange`.

Astro, React and Dioxus take `clearLabel` (`clear_label`) for an in-field clear button and
`emptyMessage` (`empty_message`) for a polite no-match status. Elements reads an authored
`[data-ui-combobox-clear]` button and a `[data-ui-combobox-empty]` status with the message in
`data-message`.

## Fonts and typography

The web foundation self-hosts variable Inter under the family name `Lumen Inter`. Do not add a
Google Fonts request or another Inter dependency for the default. Astro components import the
foundation automatically; React and Elements applications import their adapter foundation once.
The full adapter stylesheet also includes the font declarations. Set ordinary document text to
`font-family: var(--ui-font)` so it follows the same typography as public Lumen components.

Theme stylesheets register their own faces. To choose a bundled family independently of a theme,
import one of `fonts/inter.css`, `fonts/manrope.css`, `fonts/bricolage-grotesque.css`,
`fonts/montserrat.css`, or `fonts/geist.css` from `@santi020k/lumen` or `@santi020k/lumen-core`. These imports only register
faces; they do not select a theme or override application typography:

```css
@import "@santi020k/lumen/fonts/manrope.css";

:root {
  --ui-font: "Lumen Manrope", system-ui, sans-serif;
}

body {
  font-family: var(--ui-font);
}
```

Use the `Lumen` family alias shown in the [font guide](https://lumen.santi020k.com/docs/fonts).
Apply overrides at the intended theme boundary. Use system fonts by setting `--ui-font` to
`system-ui, sans-serif`; supply an application-owned `@font-face` when a brand requires another
family. Keep font fallbacks and relative sizes. Use `Typography` for composed heading and paragraph
rhythm, `Prose` for reading content, and `Code` for code rather than rebuilding their styles.
Code surfaces read `--ui-font-mono`, which defaults to system monospace fonts. Override that token
after loading an application-owned code font when needed, independently of the interface family.
Set `--ui-font-heading` to give component titles and article headings a display face; unset, they
keep the face they inherit.

The bundled web fonts use upright variable faces, latin and latin-ext subsets, and
`font-display: swap`. Only preload a face used above the fold when needed. For adapter foundations,
use `@santi020k/lumen-core/fonts/inter-latin.woff2?url`; for the umbrella full stylesheet or its
font-only imports, use `@santi020k/lumen/fonts/inter-latin.woff2?url`. Declare the imported package
as a direct dependency and match the stylesheet's owning package so Astro/Vite resolve its asset URL.
Do not preload every font. Keep real italic or additional language coverage in application-owned
assets when required. Font licensing is recorded in the packages' `FONT_NOTICES.md`.

Native setup follows each adapter: SwiftUI registers its bundled faces, Compose preserves explicit
typography and platform fallbacks, and React Native leaves font registration to the application.
React Native themes render the system font until the app registers the fonts and passes
`fonts="bundled"` to `LumenProvider`.
Handle React Native font-loader errors as well as loading; never leave the application waiting
indefinitely. Android React Native retains its documented system fallback unless static weights
are registered and an explicit family override is configured. See the font guide's native links.

## Appearance presets

The selective foundation ships Lumen light and dark. Add only the appearances you use from your adapter: `styles/themes/paper.css`, `styles/themes/luminous.css`, `styles/themes/voltage.css`, `styles/themes/signal.css`, `styles/themes/classic.css`, `styles/themes/studio.css`, `styles/themes/mono.css`, `styles/themes/aura.css`, `styles/themes/dots.css`, `styles/themes/santi020k.css`, or `styles/effects/glass.css`. Full `styles.css` includes every appearance. Set `data-lumen-preset="paper"`, `"luminous"`, `"voltage"`, `"signal"`, `"classic"`, `"studio"`, `"mono"`, `"aura"` or `"dots"` for the optional web palettes; Luminous, Voltage, Signal, Classic, Studio, Mono, Aura and Dots self-host their open-licensed fonts. Classic keeps the Lumen 5 default look. Studio is the dense, quiet theme for pro tools such as editors, consoles and admin workspaces. Use Dots for orange actions, pill controls, dotted progress tracks and halftone card edges. Pair it with `DotStatus` for feedback and `DotProgress` for quantities. Pick Aura for AI products, developer tools and launch pages that want a bright, lit look: Geist, `glow` elevation and a violet-to-blue gradient on filled brand surfaces such as primary buttons, checked switches and progress bars. Don't pick Aura for dense data tools or reading views, and don't paint gradients on other elements by hand; any other theme keeps solid fills. To give a brand palette a gradient, pass `brandGradient: { to }` to `createLumenPalette`; it sets `--ui-brand-fill`, the one public gradient property. High contrast and forced colors fall back to the solid `--brand-solid` automatically. See [appearance presets](appearance-presets.md) for exact framework APIs. For brand colors, generate a palette with `createLumenPalette` from `@santi020k/lumen-core`, export it with `exportLumenPaletteCss`, and apply it with `data-lumen-palette` on top of any preset. For the retired Field, Clay and KinJar themes or the Lumen 5 Studio colors, start from `lumenPaletteStarters`. Glass remains explicit per supporting surface; React Native and Compose retain solid fallbacks without adding blur dependencies. Customize semantic colors, typography and surface dimensions through public theme APIs.

For a native reading screen, scope Paper to the view through the adapter's public named theme.
Luminous, Voltage, Signal, Classic, Studio, Mono, Aura, Dots and santi020k follow the same pattern. Use the React Native theme subpath for the selected
definition. Keep preferred scheme and persisted theme selection in the app.
See the [mobile examples](appearance-presets.md#named-themes-on-mobile).

For a compact developer surface use `data-lumen-preset="mono"`. The `santi020k-mono-light` and
`santi020k-mono-dark` values change colors through `data-theme` and keep their existing typography.
Use `createLumenReadingThemePack('mono')` and `exportLumenThemePackFigma` to prepare offline
variables and text styles.

## Native search and editing

SwiftUI, Compose and React Native expose `LumenSearchDialog` for provider-backed results,
`LumenDialogForm` for submission with a dismissal guard, and `LumenInlineEdit` for a single
editable value. Use `LumenCommand` for local command groups. Preserve the provider cancellation
signal and return stable identifiers. See the [SwiftUI recipes](../packages/swift/Recipes.md),
[Compose guide](../packages/compose/README.md) and [React Native examples](../packages/react-native/README.md#search-and-editing).

## Version-aware build, review, and migration

The portable skills are `lumen-ui` for implementation, `lumen-review` for a read-only audit, and
`lumen-migrate` for an explicitly requested upgrade. Their canonical sources live under `skills/`;
`pnpm run generate:plugin-package` produces the client snapshots. Inspect the installed plugin's MCP pin
and the connected catalog before applying version-specific guidance. The v7 server returns text by
default. Clients that parse `structuredContent` can opt in with `--structured`,
`LUMEN_MCP_STRUCTURED=1` or `structured=1` in an HTTP URL.

Before applying MCP contracts, call `lumen_check_compatibility` with resolved versions from installed
metadata or native lock files. A manifest range is not an installed version. When versions differ,
inspect installed public types and README or use a matching MCP package. Do not silently upgrade.
Search supports English and Spanish queries with framework and platform filters.

For a v7 upgrade, request `lumen_get_migration` with `targetVersion: "7.0.0"` on a v7 catalog. There is no `lumen migrate v7` command. With the v7 CLI, run
`lumen doctor --json` and `lumen audit-consumer . --version 7.0.0 --json`. Review moved phone,
icon, Elements and React Native imports. After updating the React Native adapter, preview
`lumen codemod react-native-icons --dry-run` and review skipped names before using `--apply`.
Follow the [v7 verification steps](migrating-v6-to-v7.md#6-verify-the-upgrade).

For a v6 upgrade, request `lumen_get_migration` with `targetVersion: "6.0.0"`, then run
`lumen doctor --json` and `lumen audit-consumer . --version 6.0.0 --json`. Lumen 6 has no source
migration; the doctor reports removed surfaces and the audit flags behavior to review. The v6
removals and their doctor ids are listed in [the v6 migration guide](migrating-v5-to-v6.md).

For a v5 upgrade, run `npx @santi020k/lumen@6 migrate v5 --dry-run --json`: Lumen 7 removed the v5
migration from the CLI and the MCP catalog. V5 performs no source rewrites;
`--dependencies --apply` opts into dependency changes through the existing pnpm workflow.
The v5 contract supplies each package's 5.0.0 release version, including companions still on v4;
projects already on Lumen 5 skip this step.
Await `window.LumenInitUiPrimitives(scope)` before using newly enhanced Astro markup. Keep full
CSS and local patches until selective setup passes equivalent route and interaction checks.
See [the v5 migration guide](migrating-v4-to-v5.md) for commands, failure recovery and rollback.

For a v4 upgrade, read [the v4 migration guide](migrating-v3-to-v4.md) and preview
`npx @santi020k/lumen@5 migrate v4 --dry-run --json` locally; Lumen 6 removed `lumen migrate v4`
and the MCP `4.0.0` migration target. `--apply` rewrites only known static SDK import paths in JavaScript and TypeScript. It preserves
comments and examples and reports UI/native review triggers. Dependency updates and application-owned
workarounds require review; the CLI does not infer that a workaround can be removed. JSX, Astro,
native source, dynamic imports, and dependency manifests are not automatically rewritten by the
SDK import transform.

See [agent benchmarks](agent-benchmarks.md) for actual agent benchmark coverage.

The Lumen 5 CLI's `lumen migrate v4` command also retains the release's web spacing migrations and
optional coordinated dependency workflow. SDK edits compose into that command's source transform,
so its apply ledger fingerprints the final source and repeat runs do not rewrite spacing twice.
SDK import edits remain limited to `.ts`, `.js`, and `.mjs`; this restriction does not disable the
separate documented JSX/Astro spacing migration. The JSON report includes installed package
versions and explicit SDK dependency-review findings.

## Login examples and Auth

Use the `auth-onboarding` recipe for visual email-code sign-in, code verification, and passkey
recovery states in Astro, React, or Elements. The preview controls are disabled and do not authenticate.
Lumen supplies the UI; the optional `@santi020k/auth-client` supplies protocol operations.
See the [login integration reference](../packages/templates/README.md#login-examples-and-auth)
for helper calls, safe result handling, and the application-owned server and session requirements.

## Complex React forms

Use the optional `@santi020k/lumen-react/forms` hooks with public form primitives for dependent
validation, unsaved edits, stable repeatable rows, step navigation, and cancellation-safe checks.
Read [composable form workflows](powerful-forms.md) before implementation. Choose one validation
owner; keep schemas, financial policy, requests, authorization, and draft storage in the consumer.

Follow [form recipes](form-recipes.md) for four common gaps:

- Put `CharacterCount` under a length-limited input or textarea instead of a hand-built
  `aria-live` counter. It never truncates; validate the limit in the form with
  `countLumenCharacters` and show the failure in `FieldError`. Don't add `maxlength` when an
  over-limit state should be visible.
- Wrap captcha widgets with `lumen add captcha-field` and `--target astro`, `--target react` or
  `--target elements`. The app supplies the widget mount function and verifies tokens on its server.
  Call the installed `bindCaptchaField` in Astro and Elements, and dispose it on unmount.
- Use `lumen add schema-form --target react` for Standard Schema validation (Zod, Valibot,
  ArkType), and `normalizeLumenSchemaIssues` to map schema issues to `LumenFormErrors` elsewhere.
- Use `lumen add form-dialog --target react` for a ready-made form dialog with pending,
  destructive, and Cancel/Submit footer states. It is built on `DialogForm`.

Use `DialogForm` for a form inside `Dialog` or `AlertDialog` in Astro, React, or Elements. It
blocks every way to close the dialog while a submission is pending, fills the `ErrorSummary`,
focuses the first error, keeps values after a failure, and closes on success. In React, pass
`submit` and render `ErrorSummary errors={errors}` and `<Button type="submit" loading={pending}>`
from its children function. In Astro and Elements, call `event.detail.waitUntil(promise)` in a
`ui:dialog-form-submit` listener. Don't rebuild the pending lock with `dismissOnEscape` or
`dismissOnOutsidePress`. Custom adapters can use the core `createLumenDialogFormController` and
`setLumenDialogDismissLock`.

For photo and media editors, install the `media-workspace` recipe and follow
[Studio media workspaces](studio-media-workspaces.md). Reuse public media controls; keep
image processing, storage and export in the consumer application.

## Manual code-copy recovery

For documentation and generated commands, set `recoveryLabel="Select and copy the complete source"`
on `Code` or `CodeTabs` in Astro and React. Elements accepts `recovery-label` on `lumen-code` or
its enclosing `lumen-code-tabs`. Clipboard failure then exposes the complete text in a labelled,
read-only field that selects on focus. Recovery never takes focus automatically, stays usable
after transient feedback resets, and clears on a successful retry or a tab change. This is opt-in;
keep `errorLabel` useful when no recovery field is requested. Supply `code` when highlighted or
folded previews do not contain the full source.
