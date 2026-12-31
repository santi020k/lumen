<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · Astro</h1>

<p align="center">Reference components · Progressive enhancement · Standalone CSS</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen-astro"><img src="https://img.shields.io/npm/v/@santi020k/lumen-astro?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/frameworks/astro">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen-astro">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/astro">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

> **For AI agents:** don't read this whole README. Read the short [AGENTS.md](AGENTS.md) for setup,
> then each component's `Props` interface in the front matter of `components/<PascalName>.astro`
> (`ls components` lists them). The Lumen MCP server (`npx -y @santi020k/lumen-mcp`) and the
> `lumen-ui` skill give usage contracts.

**Package:** `@santi020k/lumen-astro`

**On this page:** [Install](#install) · [Appearance presets](#appearance-presets) · [Resources](#resources)

<details>
<summary>Browse all sections</summary>

- [Install](#install)
- [Appearance presets](#appearance-presets)
- [Compound interactive components](#compound-interactive-components)
- [Context navigation](#context-navigation)
- [Forms and Astro Actions](#forms-and-astro-actions)
- [Error states](#error-states)
- [Long-form navigation](#long-form-navigation)
- [Data visualization](#data-visualization)
- [Code tabs](#code-tabs)
- [Optimized images](#optimized-images)
- [QR codes](#qr-codes)
- [Kanban boards](#kanban-boards)
- [Motion](#motion)
- [Scroll-linked motion](#scroll-linked-motion)
- [Glass surfaces](#glass-surfaces)
- [Semantic stat roots](#semantic-stat-roots)
- [Consumer composition recipes](#consumer-composition-recipes)
- [Exact amount fields](#exact-amount-fields)
- [Phone presentation in v4](#phone-presentation-in-v4)
- [Combobox keyboard behavior](#combobox-keyboard-behavior)
- [Content flow](#content-flow)
- [Attachment composition](#attachment-composition)
- [Chart datum actions](#chart-datum-actions)
- [Dashboard composition](#dashboard-composition)
- [Visual interactions and product blocks](#visual-interactions-and-product-blocks)
- [Device demonstrations](#device-demonstrations)
- [World map](#world-map)
- [Studio media workspace](#studio-media-workspace)
- [Resources](#resources)

</details>

Production-ready Astro primitives for Lumen UI. The stylesheet is standalone CSS, so no Tailwind
configuration is required to render the components.

Form controls use `visualSize` (`visual-size` in Elements) with `default`, `sm` and `lg`.
Select, PhoneInput and Segmented follow Input and NativeSelect; numeric input/select `size` keeps
its native meaning. See the [v4 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-v3-to-v4.md#form-control-visual-sizing).

`Select` accepts slotted native options and option groups. Enhancement preserves disabled options,
including options inside a disabled `optgroup`, for pointer selection and keyboard navigation.

## Install

Use Node.js 22.12 or newer and Astro 5 or newer. This command installs the
latest npm version, Lumen 7. For an app that stays on v6, use the
[v6 examples](https://github.com/santi020k/lumen/tree/v6.1.0/packages/astro#install).

```bash
pnpm add @santi020k/lumen-astro
```

Astro components import their own styles and shared foundations automatically. Try a button
in an `.astro` page.

```astro
---
import { Button } from '@santi020k/lumen-astro'
---

<Button>Continue</Button>
```

For interactive components such as dialogs, menus, tabs or toasts, mount `UIPrimitives` once
in your main layout. It enhances every matching component on the page.

```astro
---
import UIPrimitives from '@santi020k/lumen-astro/runtime'
---

<UIPrimitives />
<slot />
```

### Optional CLI and upgrades

For component discovery, editable recipes and diagnostics, install the CLI separately.

```bash
pnpm add -D @santi020k/lumen
pnpm exec lumen show Tabs
```

For `pnpm exec lumen doctor` and other source checks, Lumen 7 also needs the
[TypeScript compiler API](https://github.com/santi020k/lumen/tree/main/packages/lumen#install)
from TypeScript 5.9 or 6.

When upgrading, follow the guide for your current release
([v6](https://github.com/santi020k/lumen/blob/main/docs/migrating-v6-to-v7.md),
[v5](https://github.com/santi020k/lumen/blob/main/docs/migrating-v5-to-v6.md) or
[v4](https://github.com/santi020k/lumen/blob/main/docs/migrating-v4-to-v5.md)).
See [selective installation](https://github.com/santi020k/lumen/blob/main/docs/selective-installation.md)
for component imports, CSS and editable recipes.

### Runtime and styles

The runtime loads controllers only for features present in the page. Static components do not need
it. The loader shares in-flight module requests, initializes controllers in dependency order, and
cleans up navigation-sensitive controllers before an Astro page swap. Cold button clicks and
navigation keys wait for the required feature; native inputs and links retain their browser fallback.

Enhancement is asynchronous. After inserting new markup, await
`window.LumenInitUiPrimitives(container)` in browser code before reading enhanced state. A successful
initialization also dispatches `ui:ready` on `document`, with the initialized `scope` in its detail.
The scope includes a matching root and its descendants. It can be an element, document fragment,
or shadow root, including detached content prepared before insertion. Scoped initialization leaves
sibling controls for their own initialization. Repeated interactions initialize their owning
feature root, including the containing form or code block for compound controls. Dialog triggers
also initialize their referenced dialog before opening it.
Compound control IDs resolve within their owning DOM tree, so shadow content does not select
an unrelated document element with the same ID. Initialized shadow popovers retain outside-click
dismissal. Document navigation and Anchor links retain native document-fragment URL semantics.
A failed module does not prevent other available controllers from initializing. The returned promise
rejects with an `AggregateError`; automatic initialization reports `ui:runtime-error` and a browser
error. Keep native fallbacks and provide a reload path for unavailable deployment assets.

`window.LumenToast` remains available when no toast markup exists. Its first operation loads the toast
controller; `create` returns a stable ID immediately, and rendering follows asynchronously. Mount a
`ToastViewport` and await initialization if an application needs the controller ready in advance.

The selective foundation ships Lumen light and dark. Add only the style presets you use from your adapter: `styles/themes/paper.css`, `styles/themes/luminous.css`, `styles/themes/voltage.css`, `styles/themes/signal.css`, `styles/themes/classic.css`, `styles/themes/studio.css`, `styles/themes/mono.css`, `styles/themes/aura.css`, `styles/themes/dots.css`, `styles/themes/santi020k.css`, or `styles/effects/glass.css`. Full `styles.css` includes every style preset. For brand colors, generate a [palette](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#custom-palettes) instead of a theme. Aura paints filled brand surfaces with a gradient, and a palette can opt into one with `brandGradient`; see [brand gradient fills](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#brand-gradient-fills).

The full stylesheet remains available for legacy setup or application-generated markup:

```css
@import "@santi020k/lumen-astro/styles.css";
```

Applications using the essential forms, feedback, tabs, dialogs, calendar, and data-table surface
can instead load `@santi020k/lumen-astro/styles/critical.css`. The generated entry includes shared foundations and the documented critical components;
switch to `styles.css` when using components outside that set. Measure the built route rather than
assuming source stylesheet size equals transferred bytes.

The foundation self-hosts variable Inter with `font-display: swap`; the normal stylesheet import
loads its font declarations automatically. Luminous uses bundled Manrope, Voltage and
Studio use Inter, Signal uses Bricolage Grotesque, Classic uses Montserrat, and Aura and Dots use Geist. Browsers fetch the faces and
Latin or Latin Extended subsets only when used. No font-service request or separate font setup is
required for these appearances.

To choose a family independently of its theme, use the public face stylesheets from
`@santi020k/lumen` or `@santi020k/lumen-core`, then override `--ui-font`. Those packages also export
WOFF2 URLs for optional preloads. For a custom font, keep your application's font loader and set
`--ui-font` at the desired theme boundary. See the
[font guide](https://lumen.santi020k.com/docs/fonts) for complete examples and font licenses.

With Tailwind CSS v4, keep the Lumen imports in the same shared CSS entry. The optional
`tailwind.css` bridge (Lumen 4.3+) maps semantic colors to utilities such as `bg-surface` and
`text-ink`, including nested themes. See the [Tailwind guide](https://lumen.santi020k.com/docs/web/tailwind):

```css
@import "@santi020k/lumen-astro/layers.css";
@import "tailwindcss";
@import "@santi020k/lumen-astro/styles/foundation.css";
@import "@santi020k/lumen-astro/tailwind.css";
```

```astro
---
import { Button, Card, Input, Label } from '@santi020k/lumen-astro'
---

<Card>
  <Label for="email">Email</Label>
  <Input id="email" type="email" placeholder="you@example.com" />
  <Button>Subscribe</Button>
</Card>
```

`Input` and `NativeSelect` preserve the native numeric `size` attribute. Use `visualSize="sm"` or
`visualSize="lg"` for presentation so native behavior and visual styling remain separate.

```astro
<Input size={32} visualSize="sm" />
<NativeSelect size={8} visualSize="lg" />
```

`PhoneInput` generates localized country names, supplementary flags, and calling codes for every
supported country, or for the `LumenPhoneCountry[]` passed as `countryOptions`. Mount `UIPrimitives` once to enable as-you-type formatting,
metadata-backed validation, automatic country detection for pasted international numbers, and the
`ui:phone-change` event with a `LumenPhoneNumber` detail. Validation messages and inherited locale
resolve in the phone control's owning document, including after iframe adoption. Repeated runtime
initialization binds adopted phone controls to their current reset root; reset synchronization follows
the current form owner and honors cancellation without duplicating edit listeners.

The phone metadata and normalization controller are selector-loaded only when a rendered page
contains `PhoneInput`; pages without the component do not evaluate or download that controller.

```astro
<PhoneInput countryValue="CO" locale="en-US" name="hospitalPhone" />
```

## Workspace panels

`WorkspacePanel` frames one area of an app view: a title that names the section, an optional
description and `actions` slot, and the content in the default slot. `layout="rail"` places the
header beside the content once the panel itself is 56rem wide, and `padded` spaces a group of
cards in the body.

```astro
<WorkspacePanel title="Usage" description="Requests in the last 30 days." padded>
  <Button slot="actions" size="sm" variant="secondary">Export</Button>
  <StatGroup>…</StatGroup>
</WorkspacePanel>
```

## Public styling parts

Give a `Hero` instance a class and set `--ui-hero-title-size`, `--ui-hero-title-measure`,
`--ui-hero-gap` or `--ui-hero-padding-block` on it. Hero, PageHeader and SectionHeader follow
the preset's heading typography. See [header styling](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md#headers-and-hero-composition).

Use the [shared styling contract](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md)
for Timeline item tail/dot/content, ThemeToggle sun/moon icons, and WorldMap frame/zoom controls.
ThemeToggle supports `--ui-theme-toggle-icon-size` independently of its control size, and
`--ui-theme-toggle-glow-color` sets the hover border highlight, which defaults to `--accent`.

## Appearance presets

Import `@santi020k/lumen-astro/styles/themes/santi020k.css` once and set `data-theme="santi020k-light"` or `data-theme="santi020k-dark"` on `html` for the website appearance. Card, Eyebrow and ButtonLink then use the shared editorial styling.

Set `data-lumen-preset="glass"` and an optional `data-lumen-scheme="light|dark"` on the application root. Add `data-lumen-palette` for colors generated with `createLumenPalette` from `@santi020k/lumen-core`. See [appearance presets](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md) for Default, Glass, custom palettes and scoped customization.

## Theme toggle

`ThemeToggle` switches `data-theme` on `html` between a light and a dark theme and keeps the `dark`
class in step. It shares one contract with the React `useThemeToggle` hook and `lumen-theme-toggle`,
and the page root is the source of truth, so toggles from any adapter on one page stay in sync.

- **Light and dark themes:** `lightTheme` and `darkTheme` default to `light` and `dark`. A press
  switches from any dark theme to `lightTheme`, and from anything else to `darkTheme`. A dark theme is
  the toggle's `darkTheme`, `dark`, or any theme ending in `-dark`, so `paper-dark` switches to the
  light theme.
- **Saved choice:** a press saves the theme in `localStorage` under `lumen-theme`. Pass `storageKey`
  to use another key, and give toggles that should share a choice the same key.
- **On load:** a toggle only puts a saved choice back. When nothing was saved, the theme your page
  rendered with stays as it is; the toggle never writes a default or changes the `dark` class.
- **Event:** each press dispatches `ui:theme-change` from the toggle. It bubbles to `window` with
  `{ previousTheme, storageKey, theme }` in `event.detail`. Restoring a saved choice doesn't dispatch it.
- **Pressed state:** `aria-pressed` is `true` while the page shows a dark theme. It follows the root,
  so it also updates when React, Elements or your own script changes the theme.
- **System:** with `system`, choosing the theme that matches the visitor's system preference forgets
  the saved choice, so the page follows the system again. The event then carries `followsSystem: true`.
- **Controlled:** with `controlled`, the toggle doesn't restore, save or switch the theme. Handle the
  press and set the theme yourself; the toggle still reflects it.
- **Transition:** by default the old page color shrinks toward the toggle in a `circle`.
  `transition="dots"` spreads the new theme from the toggle as a halftone, also on touch screens, and
  `transition="none"` switches at once. See
  [theme changes](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#theme-changes).

```astro
<ThemeToggle darkTheme="paper-dark" lightTheme="paper-light" storageKey="docs-theme" />
```

### Theme before first paint

A toggle runs after the page loads, so a visitor who chose dark sees a light flash first. Render
`ThemeScript` early in `<head>` with the toggle's theme names and storage key. It puts the saved
choice, or the system preference when nothing is saved, on `html` before first paint.

```astro
---
import ThemeScript from '@santi020k/lumen-astro/theme-script'
---

<head>
  <ThemeScript
    darkTheme="paper-dark"
    lightTheme="paper-light"
    storageKey="docs-theme"
    themeColor={{ dark: '#101014', light: '#ffffff' }}
  />
</head>
```

- **System preference:** with the default `defaultTheme="system"`, the page follows
  `prefers-color-scheme` until the visitor chooses, and announces each change with
  `ui:theme-change` and `followsSystem: true`. Pass a theme name to start from it instead.
- **Saved values:** only the light theme, the dark theme and the names in `themes` are accepted. Map
  values an older version of your site saved with `aliases`, such as `{ 'site-dark': 'paper-dark' }`;
  the script rewrites them under the storage key.
- **Blocked storage:** a choice made on the page still holds across view transitions.
- **View transitions:** the incoming page gets the theme before it shows, and again after the swap.
- **`theme-color`:** with `themeColor`, the `theme-color` meta tag without a `media` query follows
  the root's mode. The script adds one when the page has none.
- **Content Security Policy:** pass `nonce` when your policy allows inline scripts by nonce.

## Compound interactive components

DatePicker, Calendar, and InputOTP enhancement skips markup marked `data-ui-owner`, such as the
matching React controls, so those islands keep their ids, labels, and state before and after hydration.
Calendar presses keep focus on the pressed day or month button, including in Safari, which does
not focus buttons on click, so popover-hosted calendars stay open and keep roving focus. The date
grid resets generic table rules from the user agent and layered app CSS; unlayered app CSS still
wins, so scope global table rules with `:where(table:not(.ui-calendar__grid))` or a cascade layer.

Popover, dropdown menu, tabs, and tooltip parts expose the DOM and ARIA contracts consumed by the
shared progressive-enhancement runtime. Prefer these parts over recreating roles and `data-ui-*`
attributes by hand.

Disclosure keyboard navigation skips hidden or inert regions, invisible controls, and native
disabled controls, including a disabled fieldset. Available controls in a fieldset's first legend
retain their native keyboard behavior; removing `inert` makes a region available again.

Mentions keeps suggestion navigation on the textarea through `aria-activedescendant`; suggestion
buttons are excluded from the Tab sequence. Returning focus before the delayed blur dismissal
preserves reopened suggestions. Static Toast markup is enhanced again after client
navigation, retaining Escape dismissal without duplicate listeners.

Tabs keep the selected trigger visible when a narrow tab list scrolls horizontally and emit a
typed `ui:tabs-change` event. Import `LumenTabsChangeDetail` or `LumenTabsChangeEvent` from this
package when application behavior follows the selected value.

Keyboard tab navigation skips disabled triggers and stays within the current group when tabs are nested.
Dialogs preserve native `autofocus`, restore their connected opener on close, and dismiss only a
backdrop press that starts and ends outside the dialog. Alert dialogs retain explicit dismissal.

```astro
---
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverPanel,
  PopoverTrigger,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  Tooltip,
  TooltipContent
} from '@santi020k/lumen-astro'
---

<DropdownMenu>
  <DropdownMenuTrigger>Download</DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem>macOS</DropdownMenuItem>
    <DropdownMenuItem>Windows</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem disabled status="Soon">Android</DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>

<Popover>
  <PopoverTrigger>Filters</PopoverTrigger>
  <PopoverPanel>Filter controls</PopoverPanel>
</Popover>

<Tabs initialValue="preview">
  <TabsList aria-label="Workspace view">
    <TabsTrigger value="preview">Preview</TabsTrigger>
    <TabsTrigger value="code">Code</TabsTrigger>
  </TabsList>
  <TabsPanel value="preview">Rendered result</TabsPanel>
  <TabsPanel value="code">Source code</TabsPanel>
</Tabs>

<Tooltip>
  <Button aria-label="Save changes">Save</Button>
  <TooltipContent>Save changes</TooltipContent>
</Tooltip>
```

## Breadcrumb trails

Pass `items` to render the semantic `<nav><ol>` trail. The first item marked `current`, otherwise
the last item, renders with `aria-current="page"` and no link; ancestors without `href` render as
text. Separators are decorative CSS. Slotted `<ol>` children keep working when `items` is omitted.

```astro
<Breadcrumb items={[{ label: 'Docs', href: '/docs' }, { label: 'Components', href: '/docs/components' }, { label: 'Breadcrumb' }]} />
```

## Context navigation

Use `ContextNavigation` below a primary header when the available links change with a selected
platform, product, or workspace. Put the stable selector or identity in the `context` slot and one
independently named `NavigationMenu` in the default slot. Long link sets scroll horizontally.

```astro
---
import { ContextNavigation, NativeSelect, NavigationMenu } from '@santi020k/lumen-astro'
---

<ContextNavigation>
  <NativeSelect slot="context" aria-label="Documentation platform" visualSize="sm">
    <option>Web</option>
    <option>Apple</option>
    <option>Android</option>
  </NativeSelect>
  <NavigationMenu aria-label="Web documentation" variant="unstyled">
    <a href="/docs/web" aria-current="page">Overview</a>
    <a href="/docs/components">Components</a>
    <a href="/docs/web/playground">Playground</a>
  </NavigationMenu>
</ContextNavigation>
```

## Voice notes

Mount `UIPrimitives` once. Place `<VoiceRecorder name="voice" label="Voice note" />` beside a
text field in a form with `method="post"` and `enctype="multipart/form-data"`. The chosen clip
submits as a WAV file. Recording starts only after a press.
See [recording and attaching voice notes](../../docs/visual-interactions.md#voice-recorder).

## Forms and Astro Actions

`Form` renders a semantic form and preserves native `method`, `action`, `enctype`, autocomplete,
reset, and no-JavaScript submission. Give `Field` a `label` and it renders the label, the required
mark, the `hint` and the error, and passes their wiring to the control:

```astro
---
import { Button, ErrorSummary, Field, Form, Input } from '@santi020k/lumen-astro'
---

<Form action="/invite" method="POST">
  <ErrorSummary />
  <Field label="Email" name="email" hint="We send the invite here." required>
    {(control) => <Input {...control} type="email" />}
  </Field>
  <Button type="submit">Send invite</Button>
</Form>
```

`control` holds `id`, `name`, `required`, `aria-describedby` and `aria-invalid`. To lay the parts out
yourself, leave out `label` and compose `Label`, the control and `FieldError` as children.

With `UIPrimitives` mounted:

- A control validates when it loses focus. Once its error shows, it validates on every edit, so the
  message goes away as soon as the value is fixed.
- An invalid submit fills each `FieldError` and the `ErrorSummary`, and focuses the summary. Entries
  link to their controls and leave the summary as they are fixed. Without an `ErrorSummary`, focus
  goes to the first invalid control. A browser message such as "Please fill out this field" gets the
  field's label in the summary.
- A button with `formnovalidate`, such as Save draft, skips validation.
- The browser's own validation bubble appears only for a control whose error shows nowhere else.

To submit from script, listen for `ui:form-submit` and pass your request to `waitUntil`:

```ts
import { lumenFormSubmitEventName, readLumenFormSubmitDetail } from '@santi020k/lumen-core'

document.addEventListener(lumenFormSubmitEventName, event => {
  const detail = readLumenFormSubmitDetail(event)

  if (detail?.form.id === 'invite') detail.waitUntil(sendInvite(detail.values))
})
```

The form is busy until the promise settles, its submit buttons load, and repeated submits do
nothing. Resolve with field or form errors, such as `{ email: 'That email is taken.' }`, to show them
in place. A rejection shows `failureMessage` and keeps every value. Success sets
`data-status="success"` until the next edit. Without a listener the form submits natively.

For a rule that involves more than one field, or a whole schema, give the form a validator from the
same script. Its errors show with the native ones and leave once any edit fixes them:

```ts
import { setLumenFormValidator } from '@santi020k/lumen-core'

const form = document.querySelector<HTMLFormElement>('#trip')

if (form) {
  setLumenFormValidator(form, values => {
    const start = String(values.get('start'))
    const end = String(values.get('end'))

    return { end: start && end && end < start ? 'Choose an end date after the start date.' : null }
  })
}
```

`createLumenSchemaValidator(schema)` makes that function from a Zod, Valibot or ArkType schema. See
[rules across fields](../core/README.md#rules-across-fields).

The browser writes its messages in its own language. Pass `messages` to write them in the page's:

```astro
---
import { Form } from '@santi020k/lumen-astro'
import { resolveLumenValidationMessages } from '@santi020k/lumen-core'
---

<Form messages={resolveLumenValidationMessages(Astro.currentLocale)}>…</Form>
```

A control's own `data-error-*` attribute still wins.

For quantities, give `NumberField` localized button names with
`stepper={{ decrement: 'Remove a seat', increment: 'Add a seat' }}`. Mount `UIPrimitives` to
reveal the buttons. Without JavaScript or with `step="any"`, the native input stays usable.

Choose a coordinated `preset` on `Form` or `DialogForm` and set `density` once for the whole form.
Import the labelled controls from `@santi020k/lumen-astro/form-controls`. They pass native attributes
to the underlying control and connect its label, hint and error through `Field`.

```astro
---
import { Button, Form, FormActions } from '@santi020k/lumen-astro'
import { FieldRow, SelectField, TextField, TextareaField } from '@santi020k/lumen-astro/form-controls'
---

<Form preset="soft" density="comfortable" method="post">
  <FieldRow columns={2}>
    <TextField label="Name" name="name" required />
    <SelectField label="Role" name="role" options={['Writer', 'Editor']} />
  </FieldRow>
  <TextareaField label="Bio" name="bio" hint="Shown on your profile." />
  <FormActions>
    <Button type="reset" variant="secondary">Discard</Button>
    <Button type="submit">Save</Button>
  </FormActions>
</Form>
```

`FieldRow` wraps one to three separate fields, defaulting to two columns. Use `FieldGroup` for a joined frame.
[Compare presets and copy complete recipes](https://lumen.santi020k.com/docs/forms#form-presets).

Give a form its own look with `fieldVariant` (`outline`, `filled`, `underline`, `quiet`, `soft` or
`inset`) and `labelPlacement` (`top`, `inside` or `start`). Another container takes
`data-ui-field-variant` and `data-ui-label-placement`. Without a look, fields use the preset’s default.
Set `outline` to keep a box across themes. `FieldGroup` joins short fields in one frame, `FormSection` titles part of
a long form, `FormActions` holds its buttons and status, and `ChoiceList` shows selection cards as
rows. None of them needs JavaScript. See [form looks](https://github.com/santi020k/lumen/blob/main/docs/form-controls.md#form-looks).

```astro
<Form fieldVariant="filled" labelPlacement="inside">
  <FieldGroup legend="Card details">
    <Field><Label for="number">Card number</Label><Input id="number" name="number" /></Field>
    <Field span="half"><Label for="expiry">Expiry</Label><Input id="expiry" name="expiry" /></Field>
    <Field span="half"><Label for="code">Code</Label><Input id="code" name="code" /></Field>
  </FieldGroup>
  <FormActions><Button type="submit">Pay</Button></FormActions>
</Form>
```

Validation clears only the errors it added. A message your server rendered in `FieldError` stays when
its valid field loses focus and after a reset; if the field fails a native check, the new message
replaces it. An accepted reset clears the added errors, and a canceled one changes nothing.

Astro Actions remain application-owned. Use `accept: 'form'`, read the result with
`Astro.getActionResult()`, and pass `ActionInputError` to `normalizeAstroActionErrors()` so field
errors receive stable control IDs.

```astro
---
import { actions, isInputError } from 'astro:actions'
import { Button, ErrorSummary, Field, Form, Input, normalizeAstroActionErrors } from '@santi020k/lumen-astro'

const result = Astro.getActionResult(actions.updateProfile)
const errors = result?.error && isInputError(result.error)
  ? normalizeAstroActionErrors(result.error)
  : normalizeAstroActionErrors(result?.error)
---

<Form action={actions.updateProfile} method="POST">
  <ErrorSummary {errors} />
  <Field {errors} label="Display name" name="displayName" required>
    {(control) => <Input {...control} />}
  </Field>
  <Button type="submit">Save</Button>
</Form>
```

`Field` shows the first error for its `name`. An error your server rendered stays until its control's
value changes.

See the [Astro Actions form guide](https://lumen.santi020k.com/docs/forms/astro-actions).

## Pending buttons

`Button loading` renders a spinner, `aria-busy`, and `aria-disabled` instead of the native
`disabled` attribute, so a focused button keeps keyboard focus while its request runs. The
`UIPrimitives` runtime cancels clicks on a `.ui-button` with `aria-disabled="true"`, which also
blocks form submission, including Enter in a text field. The markup alone doesn't block
activation, so without the runtime guard your own handler. Use `disabled` for an action that is
unavailable; it also removes the button from the tab order.

In a client script, toggle the same state with `setLumenButtonLoading` from `@santi020k/lumen-core`.
Add that package to your dependencies to import it.

```astro
<Button data-save>Save</Button>

<script>
  import { setLumenButtonLoading } from '@santi020k/lumen-core'

  const button = document.querySelector<HTMLButtonElement>('[data-save]')

  if (button) {
    button.addEventListener('click', async () => {
      setLumenButtonLoading(button, true)

      try {
        await saveView()
      } finally {
        setLumenButtonLoading(button, false)
      }
    })
  }
</script>
```

## Error states

Use `ErrorState` when a page or region cannot show its primary content. Pass recovery controls
through the `actions` slot; the application still owns retry and logging behavior. Static states are
not live regions by default, so set `announce="polite"` only when a newly rendered failure needs an
announcement.

```astro
<ErrorState title="Could not load projects" description="Check your connection and try again.">
  <Button slot="actions">Try again</Button>
</ErrorState>
```

For a missing page, set `kind="not-found"`. It shows the file-question-mark icon with the default
title "Page not found" and a short description. `homeHref` adds a primary link home before any other
actions, named by `homeLabel` (default "Go to the home page"). Pass `title`, `description` and
`homeLabel` to localize the copy, or `description=""` to show none.

```astro
<ErrorState headingLevel={1} homeHref="/" kind="not-found" layout="page" />
```

See the repository [Astro error-handling guide](https://github.com/santi020k/lumen/blob/main/docs/error-handling.md#astro) for the complete
example, retry ownership, announcement behavior, and verification guidance.

Use `Icon` for Lucide icons by name across framework adapters.

```astro
---
import { Button, Icon } from '@santi020k/lumen-astro'
---

<Button variant="secondary">
  <Icon name="wand-sparkles" decorative />
  Generate
</Button>
<Icon name="search" label="Search" />
```

Give `Icon` a `living` preset to transition in place. For example,
`<Icon living="copy" state="idle" decorative />` draws a check after you set
`data-ui-living-state="copied"`. Keep the button label in sync with the copy result.
See [living icons](../../docs/visual-interactions.md#living-icons) for the five presets and custom pairs.

## Long-form navigation

`Anchor` accepts heading `depth`, `index`, and `description` metadata plus an `activationOffset`.
Its current link stays synchronized on click and scroll, including at the end of the document.
The activation line uses the greater of `activationOffset` and the root `scroll-padding-top` plus
each heading's `scroll-margin-top`, with a one CSS pixel rounding tolerance. Styles are read live so
text resizing and responsive headers keep native fragment links and the current section aligned.
Activating an ordinary local link moves focus to its destination while preserving native hash
scrolling and history. A heading receives temporary `tabindex="-1"`, removed on blur; authored
tab order is preserved. Canceled clicks, modifier keys, downloads, and other browsing targets
keep their normal behavior. Passive scrolling only updates the current link and never moves focus.

`ScrollProgress` derives reading progress from the document and pins the indicator to the top or
bottom viewport edge. Both use the single root `UIPrimitives` runtime.
Set `tone` to `brand` (default), `accent`, `success`, `warning`, `danger` or `ink`, or set the
public `--ui-scroll-progress-color` custom property on the root for any other color instead of
styling the bar part with descendant selectors.

```astro
---
import { Anchor, CopyButton, ScrollProgress } from '@santi020k/lumen-astro'
---

<ScrollProgress aria-label="Article reading progress" />
<Anchor items={[
  { depth: 2, href: '#install', label: 'Install' },
  { depth: 3, href: '#astro', label: 'Astro' }
]} />
```

Enhanced `DatePicker` controls mirror native input `aria-invalid`, `aria-describedby`, and
`aria-errormessage` attributes onto the visible trigger, including later attribute changes.
Valid updates and uncanceled resets clear generated validation feedback while preserving explicit
application errors.

`Skeleton` accepts `shape` (`rectangle`, `text`, `circle`), `width`, `height`, and `animation`
(`shimmer`, `pulse`, `none`). Add `pattern="dots"` to any shape for a fixed grid of dots.
The Dots theme uses this grid by default. Set `pattern="solid"` to keep a continuous fill.
Numeric sizes are pixels; CSS lengths, percentages, and math or
custom-property expressions also work. Explicit styles take precedence. Empty placeholders default
to 1rem high, while text and element content can grow naturally. Reduced motion stops animations.
Unnamed Skeletons and Spinners are decorative. Give a standalone indicator an accessible name, or
wrap a group in one named status region with `VisuallyHidden` text.

```astro
<Skeleton shape="circle" width={40} />
<Skeleton shape="text" width="80%" />
<Skeleton animation="pulse" height={8} width="60%" />
```

`Progress` can be updated after hydration by dispatching `ui:progress-change` from its root with
`{ value, max? }`. Set `showValue` to print the rounded percentage beside the bar, or pass
`valueLabel` to show and announce your own text, such as “3 of 5 files”. With `showValue`, add
`valueLabel` to the event detail to replace that text; an update without one falls back to the
percentage. Use `CopyButton` to copy arbitrary text or a referenced element without giving
non-code content `Code` semantics.

```astro
---
import { CopyButton, Icon, Stack } from '@santi020k/lumen-astro'
---

<p id="invite">Join the Lumen workspace</p>
<Stack align="start" gap="related">
  <CopyButton
    size="sm"
    target="#invite"
    label="Copy invite"
    copiedLabel="Invite copied"
    errorLabel="Could not copy invite"
    recoveryLabel="Copy invite manually"
    variant="outline"
  >
    <Icon name="copy" decorative /> Copy invite
    <Fragment slot="copied"><Icon name="check" decorative /> Invite copied</Fragment>
    <span slot="error">Could not copy invite</span>
  </CopyButton>
</Stack>
```

Manual recovery renders beside the trigger in DOM order. Use a vertical Lumen `Stack` with
`align="start"` for separate copy actions so a recovery field does not stretch neighboring buttons.

`CopyButton` accepts the same presentation `variant` and `size` vocabulary as `Button`. Its stable
`copy-idle`, `copy-copied`, and `copy-error` slots keep visible feedback in
sync with the accessible label; free-form default children remain the idle presentation.
Prefer it over a custom clipboard handler for links, commands, and identifiers. Name what was copied
in both `copiedLabel` and any custom `copied` slot, rather than a generic “Copied”. Success and
failure feedback use a subtle entrance animation that respects reduced-motion preferences; icons
and text communicate the result without relying on color. Feedback resets after `resetAfter`
(default: 2000 ms), while keyboard focus stays on the trigger. Use `target` for a changing input or
textarea value; when supplying dynamic text directly in Astro, update the trigger’s
`data-copy-value` before copying. Add `toast` only when an additional notification is useful.

## Data visualization

`BarChart` and `LineChart` share a 640 × 240 SVG coordinate frame. Both accept `width` and
`height`; `RangeChart` and `ComboChart` accept the same options and retain their 640 × 320 default.
Finite dimensions below 240 clamp to 240; missing or non-finite values use the family default.
These values set the plot aspect ratio, while CSS keeps it responsive. Give neighboring plots
matching dimensions and matching heading/legend content to align their frames.

The web visualization milestone adds `WaterfallChart` for signed changes and explicit totals, and
`Histogram` for precomputed numeric bins (`frequency="density"` for unequal widths). Line charts
support explicit continuous axes, annotations, optional keyboard/pointer/touch inspection, and
synchronized cursors. Heatmaps show labeled axes, a color legend, and explicit missing cells.
See the [visualization contracts](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md) and
[interactive web example](https://lumen.santi020k.com/docs/web/data-visualization).

Set `interactive` on `LineChart` and mount `UIPrimitives` to enable inspection and legend buttons.
Static charts continue to render without client JavaScript. After moving an enhanced chart into another
document, rerun `UIPrimitives` initialization so cursor synchronization follows that document's peers.

Use `Sparkline` beside a metric, `BarChart` for categorical comparison, `LineChart` for ordered
trends, `PieChart` for a small part-to-whole breakdown, `ScatterChart` for numeric relationships,
`Heatmap` for a matrix, `RangeChart` for intervals, and `ComboChart` for a shared-domain mix of bars,
lines, and areas. The chart components accept
already-aggregated series, use Lumen data-color tokens, and include a revealable semantic data
table by default.

```astro
---
import { LineChart } from '@santi020k/lumen-astro'

const series = [{
  id: 'views',
  label: 'Views',
  data: [{ x: 'Mon', y: 42 }, { x: 'Tue', y: 68 }]
}]
---

<LineChart aria-label="Views by day" heading="Website traffic" {series} />
```

`PieChart` accepts one `LumenChartSeries`; its data points become slices. It defaults to
`variant="donut"` and also supports `variant="pie"`.

Every chart includes a factual screen-reader summary by default and accepts `summary` for more
useful domain context. See [data visualization](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md) for selection,
missing-data, live-data, and accessibility guidance.

Lucide intentionally excludes brand marks. For GitHub and other project-specific icons, put the
SVG in the default slot instead of passing an unsupported `name`; Astro warns about unknown named
icons during development.

## Code tabs

Use `CodeTabs` for related install commands, language variants, or configuration examples. Each
item supplies a stable value, visible label, code string, and optional language. A shared
`storageKey` keeps matching instances synchronized and remembers the reader's selection.

For long examples, set `highlightInactive={false}` to send initially hidden panels as plain
text. The first panel selected on the server still has syntax highlighting. Other panels
keep their copy buttons and expose `code[data-code-plain]` inside the block with
`data-language`. The docs use these markers to highlight a panel when it opens.

```astro
---
import { CodeTabs } from '@santi020k/lumen-astro'

const installCommands = [
  { value: 'pnpm', label: 'pnpm', code: 'pnpm add @santi020k/lumen-astro', language: 'bash' },
  { value: 'npm', label: 'npm', code: 'npm install @santi020k/lumen-astro', language: 'bash' }
]
---

<CodeTabs
  ariaLabel="Package manager"
  items={installCommands}
  storageKey="preferred-package-manager"
/>
```

## Optimized images

Lumen's Astro `Image` delegates to `astro:assets`, so imported image metadata, responsive layouts,
generated `srcset` values, output formats, quality, and remote-size inference stay available. It
loads lazily by default. Use `loading="eager"` and `fetchpriority="high"` only for the single image
that is likely to be the page's LCP image.

```astro
---
import { Image } from '@santi020k/lumen-astro'
import hero from '../assets/hero.jpg'
---

<Image
  alt="Team collaborating around a table"
  layout="full-width"
  quality="high"
  src={hero}
/>
```

For monochrome artwork whose pixels were authored for a light background, add `invertOnDark`.
Colorful photography should keep the default so its colors remain unchanged.

`CoverImage` and `AnimatedPortrait` also take a URL string. Astro optimizes it when it can, for
example a remote host listed in `image.domains`. A file in `public/` or on an unlisted host renders
as a plain `img` and is served unchanged, which keeps embedded metadata such as C2PA provenance.
`CoverImage` needs the file's intrinsic size for a string source:

```astro
<CoverImage
  alt="A desk with an open notebook in soft daylight"
  image="/media/workspace.webp"
  imageHeight={960}
  imageWidth={1440}
/>
```

`AnimatedLogo` accepts your own inline SVG rather than imposing brand artwork. Put the accessible
name on the SVG itself.

```astro
---
import { AnimatedLogo } from '@santi020k/lumen-astro'
---

<AnimatedLogo style="height: 3rem">
  <svg aria-label="Acme" role="img" viewBox="0 0 120 32">
    <!-- Your logo artwork -->
  </svg>
</AnimatedLogo>
```

For a choreographed logo, set `animation="sequence"` and mark individual SVG layers with
`data-ui-logo-pop`, `data-ui-logo-draw`, or `data-ui-logo-reveal`. Timing can be adjusted per layer
with `--ui-logo-delay`.

The package ships the complete Astro primitive catalog plus a small progressive-enhancement runtime for dialogs, popovers, tabs, menus, command filtering, carousels, and toasts.

## QR codes

`QRCode` encodes `value` itself, with no request to an image service.

```astro
---
import { QRCode } from '@santi020k/lumen-astro'
---

<QRCode
  caption="Scan to join"
  color="#4c1d95"
  gradientColor="#be185d"
  label="Join the workspace"
  logo="/icon.svg"
  shape="fluid"
  value="https://example.com/join"
/>
```

Set `label` to say what the code does. Without it, the accessible name repeats the encoded value.
`caption` replaces the value under the code, and `showValue={false}` hides it.

- `shape` draws the modules as `square`, `rounded`, `dots`, `fluid`, `bars` or `leaf`. `corners`
  draws the position markers as `square`, `rounded`, `circle` or `leaf`, and matches `shape` by
  default.
- `color`, `cornerColor`, `gradientColor` and `background` take hex values, dark on light. A color
  below 3:1 against the background falls back to black, and a background too dark to scan falls back
  to white.
- `logo` shows a square image in the center and raises error correction to `H`. Keep the value under
  about 120 characters and scan the code at its final size.
- A value too long for a QR code shows `errorLabel`, or the default slot, instead of throwing.

Codes use spare room for stronger error correction, so the pattern for a value can differ from Lumen
7.0.0. It still opens the same content.

For Wi-Fi, contacts, email, calls, messages and places, build the value with `createLumenQRCodeValue`
from `@santi020k/lumen-core/qr-code`. A Wi-Fi value holds the password, so set both `label` and
`caption`. `createLumenQRCode` returns the same drawing as an SVG file for downloads and print. See the
[QRCode examples](https://lumen.santi020k.com/docs/components/qrcode).

## Kanban boards

Compose `KanbanBoard` and `KanbanColumn` with ordinary `Card` items. Give every item a stable
`data-ui-kanban-item` and add a dedicated button with `data-ui-kanban-handle`. `UIPrimitives` emits
the cancellable `ui:kanban-move-request` event for keyboard, mouse, and touch movement without
changing the DOM. Keep persistence, pending state, rollback, and status rules in the application.
Use `Empty variant="compact"` inside empty columns and `Skeleton` cards while loading.

Pass `locale` and optional `labels={{ requested, completed, failed }}` to localize feedback;
templates accept `{column}` and `{item}`. Without `locale`, the board inherits its nearest `lang`.
An accepted request announces only that a move was requested. After the application determines the
outcome, call `reportLumenKanbanMoveResult(board, { ...move, status: 'completed' })` or use `'failed'`
from `@santi020k/lumen-core`. This dispatches the validated `ui:kanban-move-result` event on the board.
Optional `columnLabel` and `itemLabel` preserve labels when records are no longer rendered.
See [Kanban feedback](https://github.com/santi020k/lumen/blob/main/docs/kanban.md#keyboard-moves-and-announcements).

## Disclosure indicators

`Accordion` accepts `icon="chevron" | "plus" | "none"` (default `chevron`), and its items inherit it.
A `Collapsible` with its own `icon` overrides the inherited value. The plus turns into a minus when
the item opens. `variant="hairline"` draws top and bottom rules only, without card chrome or summary
bleed, and hides the indicator circle unless `--ui-disclosure-indicator-display: block` brings it back.

```astro
<Accordion icon="plus" variant="hairline">
  <Collapsible>
    <summary>Can I change my plan later?</summary>
    <p>Yes. Upgrades apply immediately.</p>
  </Collapsible>
</Accordion>
```

Theme the indicator with public custom properties instead of overriding internal selectors:
`--ui-disclosure-icon-size`, `--ui-disclosure-icon-stroke`, `--ui-disclosure-icon-color`,
`--ui-disclosure-icon-color-hover`, `--ui-disclosure-icon-color-open`,
`--ui-disclosure-indicator-display` (`block` or `none` for the container circle),
`--ui-disclosure-indicator-size`, `--ui-disclosure-indicator-radius`,
`--ui-disclosure-indicator-background`, `--ui-disclosure-indicator-background-open`,
`--ui-disclosure-indicator-border-width`, `--ui-disclosure-indicator-border-color`,
`--ui-disclosure-indicator-border-color-open`, and `--ui-disclosure-padding-block` (hairline only).
The plus morph and the built-in open and close transitions respect reduced motion.

## Threads

Use `<Thread from="save" to="saved" />` in a positioned container with both endpoints. Mount `UIPrimitives` once.
The line follows both controls and pulses on source activation. Keep the result accessible without
the drawing. See [Threads](../../docs/visual-interactions.md#threads) for stroke and motion options.

## Motion

Use the shared `fast`, `standard`, and `slow` duration vocabulary across motion primitives, and
`entrance` or `scene` for editorial entrances. `ScrollReveal` handles one entrance, `RevealGroup`
staggers direct children, and `AnimatedNumber` animates a formatted metric while preserving a stable
accessible value. All three keep their final content readable without JavaScript and honor
reduced-motion preferences.

Reveals take `animation="fade"`, `"slide-up"`, `"scale"`, `"curtain"`, or `"rule"`. A curtain
uncovers the content from its bottom edge while direct `img`, `picture`, `video`, or `svg` children
settle from a slight zoom; a rule draws a divider from the start edge. Both clip only while they
animate, so focus rings and shadows return once revealed, and keyboard focus reveals them at once.
`distance="sm" | "md" | "lg"` sets slide-up travel. `AnimatedNumber variant="odometer"` puts each
digit on a reel that rolls a full turn into place the first time the number is seen, over the
`scene` duration unless `duration` is set; separators and affixes stay plain text, and the reels
rest on the final value without JavaScript, with reduced motion, and in print. Pass
`grouping={false}` for years and identifiers.

```astro
<ScrollReveal animation="slide-up" as="section" duration="slow">
  <h2>Release highlights</h2>
</ScrollReveal>

<RevealGroup as="ul" stagger={80}>
  <li><Card>Plan</Card></li>
  <li><Card>Build</Card></li>
  <li><Card>Ship</Card></li>
</RevealGroup>

<AnimatedNumber decimals={1} suffix="%" value={99.8} />

<AnimatedNumber grouping={false} value={2026} variant="odometer" />

<ScrollReveal animation="curtain" duration="scene">
  <Image alt="Release dashboard" height={720} src={dashboard} width={1280} />
</ScrollReveal>
```

`SplitText` splits a string during render into masked word or character spans for a staggered
rise-in. The split spans are `aria-hidden` and one visually hidden copy carries the text, so it is
announced once. Decorative fragments use generated content, so DOM text contains the phrase only
once; whitespace stays outside the masks. `trigger="visible"` (default) uses the shared
reveal runtime, `trigger="load"` is CSS-only, and `trigger="none"` lets an enclosing
`ScrollReveal` or `RevealGroup` drive the words. Use `offset` to continue one stagger across runs.
`maxDelay` caps the last item's delay in milliseconds, so a long heading shortens its stagger
instead of dragging on; it applies to each run on its own. `by="line"` renders words, and the
runtime staggers each rendered line as one step and regroups after resizes; without JavaScript the
words rise one by one. Pair line mode with `trigger="visible"` or `"none"`, because a load
animation can start before the lines are grouped. Keep a count or
badge outside `SplitText` as a sibling so it is not split. Text is fully visible without
JavaScript and with reduced motion.

```astro
<h1>
  <SplitText text="Ship calm interfaces" trigger="load" />
  <SplitText offset={3} text="faster." trigger="load" />
</h1>

<ScrollReveal>
  <h2><SplitText by="char" maxDelay={500} text="Release highlights" trigger="none" /></h2>
</ScrollReveal>

<p><SplitText by="line" duration="entrance" text="A long statement that rises one line at a time." trigger="visible" /></p>
```

By default, native `Collapsible` and `Accordion` content smoothly expands and collapses in browsers supporting
`::details-content` and `interpolate-size`. Other browsers retain the immediate native toggle.
Dialogs, drawers, sheets, menus, and toasts retain their existing shared-token transitions.

For optional insertion, removal, or state feedback, use
[`animateLumenPresence`](https://github.com/santi020k/lumen/blob/main/packages/core/README.md#presence-motion) on a DOM reference. Applications keep
ownership of state, focus, and DOM removal. Set `data-ui-motion="reduce"` on a container for a local
reduced-motion preference; the system preference is always respected.
Try dialogs, bottom drawers, and side sheets in the [motion playground](https://lumen.santi020k.com/docs/motion-playground).
System reduced motion shortens both panel and backdrop transitions.

## Dots and pausing motion

`DotField`, `DotSurface`, `DotVeil` and `DotShape` draw a lattice of dots that `UIPrimitives` animates,
and `DotStatus` is a loader that settles into a check or a cross with CSS alone. Each one shows a CSS
lattice, its text or its content without JavaScript. `DotImage`, `DotProgress`, `DotGlobe`, `DotFlow`,
`DotChart` and `DotWave` draw pictures, amounts, routes and sound the same way.

`<DotText text="Hello" reveal="rise" />` draws a short word from the baseline up. The default
`sweep` goes from left to right. For a changing mark, pass a filled SVG path to
`<DotMorph label="Diamond" path="M12 1 23 12 12 23 1 12Z" />`. Change the child path's `d` and the mark's `aria-label` together to update the mark.
Wrap a region in `DotCursor` to trace a mouse or pen. Touch and reduced motion skip the trail.
`DotField` accepts `speed` from 0.25 to 2, with a default of 1.

Use `DotTypography` for a wrapping heading, `DotScramble` for an entrance or `DotMagnet` for
interactive lettering. Set `text` and size the letters with `--ui-dot-type-size`. Pass the
previous title as `from` to `DotPageTransition`. Use `DotCounter` for a number and `DotTicker`
for moving text. Wrap a preview in `DotReveal` or `DotDissolve`. Give each `DotPoster` a stable
`seed` and point `DotReadingProgress` at the article ID with `target`. See
[dotted lettering and artwork](../../docs/visual-interactions.md#dotted-lettering-and-artwork).

Try [Dot Studio](https://lumen.santi020k.com/dots) to copy a live example.
For a layered canvas or particle sequence, pass a project object or JSON string as `config` to
`DotScene` or `DotSequence`.
Use `paused` to freeze the frame or set `position` from 0 to 1 to scrub scenes and layers together.
Remove `position` to resume playback from that point.
The [Dot Studio guide](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#dot-studio-and-particle-animations)
covers geometry, audio levels, signatures, gestures, timelines and keyframes.
Set `data-composition` with `data-config` on `DotText` or `DotMorph` to draw sampled lettering or
marks with the same renderer. On `DotDrawing`, `data-brush` selects `paint`, `erase` or `auto`.

Use `DotSpectrum` for a ribbon of color, `DotTrail` for a path and `DotScroll` for changing
outlines. Wrap actions with `DotBorder` or `DotBurst` and changing content with `DotTransition`.
`DotConstellation` groups links or buttons by `data-dot-group`. `DotDrawing` emits
`ui:dot-drawing-change` with a grid value and SVG path. See
[interactive dots](../../docs/visual-interactions.md#interactive-dots).

Use `<DotField pattern="knot" />` for a trefoil, `pattern="orbit"` for a ring or
`pattern="wave"` for a wide section. The default is `lattice`. Give a knot or ring a roughly
square area. With reduced motion the field draws a still frame. Without the runtime it keeps the
CSS lattice.

Change `data-status` and the text of `[data-slot="dot-surface-status"]` to update a rendered surface.

```astro
---
import { DotSurface } from '@santi020k/lumen-astro'
---

<DotSurface id="card" label="Adding your card"><article>•••• 4242</article></DotSurface>

<script>
  const surface = document.querySelector<HTMLElement>('#card')

  document.addEventListener('card:added', () => {
    if (!surface) return

    surface.dataset.status = 'ready'

    const status = surface.querySelector('[data-slot="dot-surface-status"]')

    if (status) status.textContent = 'Card added'
  })
</script>
```

Move the others with one attribute on their root: `aria-valuenow` and `data-pending` for `DotProgress`,
`data-selected` for `DotGlobe`, and `data-group-by` or `data-color-by` for `DotChart`. List the extra
fields a script will use in `DotChart fields`, because no other field reaches the page.

`DotVeil` covers a spoiler, an answer or a guest Wi-Fi password until someone asks for it. It hides
content from view and does not protect it, because the page contains it; use
[`SecretValue`](#secret-values) for a value that must not be in the page. `label` completes the "Show"
and "Hide" button, `open` starts it open, and `ui:dot-veil-change` reports `detail.open`:

```astro
<DotVeil label="the ending"><p>The keeper wrote every letter herself.</p></DotVeil>
```

`MotionToggle` pauses motion on the whole page and saves the choice. Pass
`motionStorageKey="lumen-motion"` to `ThemeScript` so a saved pause applies before first paint. See
[dots](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#dots) and
[pause motion](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#pause-motion).

## Scroll-linked motion

`Parallax` and `ViewProgress` follow the scroll position with CSS scroll-driven animations only, so
they do not need `UIPrimitives`. Both stay static where scroll-driven animations are unsupported,
under the system reduced-motion preference, and inside a `data-ui-motion="reduce"` ancestor. They
are decorative: content order, reading order, and focus never change.

`Parallax` moves its direct children while the root crosses the viewport. The root names a view
timeline and never moves; each child uses the individual `translate` and `scale` properties and an
animation, so wrap a child that already sets them or runs its own animation, such as a
`ScrollReveal`. A `figcaption` or a nested `Parallax` root stays put. `from` and `to` (defaults `-6`
and `6`) are vertical offsets as a percentage of each child's own height, clamped to -50–50. `zoom`
(1–1.5) is a constant scale, and `clip` clips the children to the root for framed images. Choose a
zoom of at least 1 + 2 × the largest offset so the image always covers its frame, which caps clipped
offsets at ±25. Reduced motion drops the zoom with the drift, so media shows whole. Keep unclipped
drift modest: a moving child paints above its neighbors and can cover their links. Children must be
block or replaced boxes (give a `picture` `display: block`), and an `overflow: hidden` ancestor
becomes the scroll container that drives the timeline. `as` accepts `div`, `figure`, or `section`.

```astro
<Parallax as="figure" clip from={-3} to={3} zoom={1.08}>
  <Image alt="Team planning around a whiteboard" src={cover} />
</Parallax>

<Parallax from={0} to={-20}>
  <Card>Notes that drift past the copy</Card>
</Parallax>
```

`ViewProgress` exposes a registered, non-inherited `<number>` custom property,
`--ui-view-progress`, that runs from 0 to 1 on its own root while the root crosses the viewport.
Style the root through `class` with `calc()`; a descendant opts in with
`--ui-view-progress: inherit`. `range` (`cover`, `contain`, `entry`, or `exit`) selects the part of
the pass that maps to 0–1. The property rests at 1 without scroll-driven animations or with reduced
motion, so make 1 the intended static appearance.

```astro
<ViewProgress as="section" class="arc-sheet" range="entry">
  <h2>Release notes</h2>
</ViewProgress>
```

```css
.arc-sheet {
  border-start-start-radius: calc((1 - var(--ui-view-progress)) * 4rem);
  border-start-end-radius: calc((1 - var(--ui-view-progress)) * 4rem);
}
```

For a full-width curved edge, set `data-curve="top"`, `"bottom"` or `"both"`. Edges reserve
space for their deepest point, follow scrolling independently and stay curved when motion is off.
Use [Motion Studio](https://lumen.santi020k.com/docs/motion-playground#motion-studio) to tune the
shape and preview `SplitText` effects. Choose `trigger="visible"` for a single entrance or combine
`trigger="none"` and `data-scrub="true"` to follow the scroll in both directions.

```astro
<ViewProgress as="section" data-curve="top" data-surface="surface" style="--ui-curve-depth: 6rem; --ui-curve-range: 80vh">
  <SplitText as="h2" text="Selected work" by="char" data-effect="wave" trigger="visible" />
</ViewProgress>
```

To round an element you already have, import `@santi020k/lumen-core/styles/motion.css` and add
`data-ui-curve` for the top edge or `data-ui-curve-end` for the bottom edge. They change only the
border radius, never the padding. Set the depth range with `--ui-curve-flat` and `--ui-curve-deep`,
and the scroll distance with `--ui-curve-range`. The bottom edge reads `--ui-curve-end-flat`,
`--ui-curve-end-deep` and a full animation range in `--ui-curve-end-range`. A revealed link can keep its own hover color with
`transition: color 150ms, var(--ui-reveal-transition, opacity 0s)`. In a section with a `DotField`
backdrop, mark a button with `data-ui-dot-ripple`. Each activation sends one ripple from
its center, even with `interactive={false}`. Other clicks still don't ripple a non-interactive field.

## Route motion

Page changes through `ClientRouter` can read as one connected map. Import the opt-in presets and
bind the router hook once, and mark the navigation's section links in order:

```astro
---
import '@santi020k/lumen/styles/route-motion.css'
---

<nav>
  <a data-ui-route-section href="/">Home</a>
  <a data-ui-route-section href="/work/">Work</a>
  <a data-ui-route-section href="/blog/">Blog</a>
</nav>

<script>
  import { bindLumenRouteMotion } from '@santi020k/lumen-astro/route-motion'

  bindLumenRouteMotion()
</script>
```

Choosing a section pans the way the navigation reads, opening a page rises over the one it left, returning settles back, and a history step back
replays the move in reverse. Pass `normalizePath` to strip a locale prefix so translated pages only
fade, and `archivePages: true` to pan through numbered archive pages such as `/blog/2/`. The hook sets `data-ui-route-motion` (and `data-ui-route-glide` when the section changes) on
the incoming root and clears both once the transition settles; reduced motion keeps pages still.

## Marquee

`Marquee` drifts a band of short items with CSS only and does not need `UIPrimitives`. Pass text
`items` for a decorative band (the default), or author `<li>` children in the default slot. Children
render once in a visible list, named by `label`, and again in an `aria-hidden`, `inert` loop clone
with `id` attributes removed, so assistive technology and the tab order see each item once.

```astro
<Marquee items={['Build', 'Lead', 'Ship']} outline="alternate" />

<Marquee fade gap="sm" label="Partner organizations" speed="slow">
  <li><a href="/partners/north">North Studio</a></li>
  <li><a href="/partners/harbor">Harbor Labs</a></li>
</Marquee>
```

`direction` is `start` (default), `end`, `up` or `down`; vertical loops use
`--ui-marquee-block-size` (16rem). `gap` (`sm`, `md`, `lg`, `xl`) replaces the responsive default,
`fade` masks the travel edges, and `duration` sets seconds per loop (clamped to 2–600) over `speed`.
The loop pauses on hover (`pauseOnHover`), while focus is inside it, and through the native
`pauseControl` checkbox. Reduced motion stops the loop, hides the clone and lets children wrap.
`separator` and `outline` apply to `items` only. `decorative` defaults to true for `items` and false
for children, so always pass `label` with children.

`velocity="boost"` speeds the loop up with window scroll speed and eases it back;
`velocity="follow"` also reverses it while the page scrolls up. These bands require
`<UIPrimitives />`, which loads a small controller only for them; it changes the CSS animation's
playback rate, so a paused loop stays paused and reduced motion stays still. Inner scroll
containers do not drive it.

```astro
<Marquee items={['Design systems', 'Native apps', 'Developer experience']} velocity="follow" />
```

## Glass surfaces

Lumen includes glassmorphism tokens and reusable classes in the shared stylesheet. Cards use a
boolean prop, and overlays or navigation primitives use the same prop while preserving semantic
variants. Use `glass="subtle"` or `glass="strong"` to adjust the fill intensity.

```astro
<Card glass>Glass card</Card>
<Dialog glass>Glass dialog</Dialog>
<Popover glass>Glass popover</Popover>
<DatePicker glass="subtle" />
<Select glass="strong" options={['Astro', 'React']} />
```

## Semantic stat roots

`Stat` renders a `div` by default. Use `as="article"` when the metric and its supporting content
form a standalone item, or `as="section"` when it is a labeled region in a larger view.

```astro
<Stat as="article" label="Active workspaces" value="1,234" variant="accent">
  <p>Across all production organizations.</p>
</Stat>
```

Use `variant="default"` for the original neutral surface, `variant="accent"` for a featured metric,
or `variant="glass"` for selective translucency.

Set `tone` to `success`, `warning`, `danger` or `brand` to color the value and icon parts; `default`
keeps ink values and brand icons. Status tones are mixed with ink to keep WCAG AA text contrast on
Stat surfaces, and `--ui-stat-tone-color` overrides the tone color on the root.

## Consumer composition recipes

See [consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md) for static React icons, responsive
record tables, keyboard-aware native sheets, whole-unit amount fields, adaptive editors, and
asynchronous action states. Each recipe identifies the public primitives and the behavior that
remains owned by the application.

## Exact amount fields

`AmountField` formats an ASCII decimal-string `value` in the requested locale and submits a
complete ungrouped value through its named hidden input. Include `UIPrimitives` for editing,
validity and reset behavior. Domain validation and monetary units remain application-owned.
`min` and `max` are exact ASCII decimal bounds that set native validity; `rangeUnderflowMessage` and
`rangeOverflowMessage` localize the messages with `{min}` and `{max}` tokens. The caret stays with
the edited digit while grouping changes. A bound such as `"1,000"` or `"1e3"` fails the render with
a `RangeError`; the runtime reports invalid hand-authored markup with `reportError` and still
enhances the other fields. Because an invalid `min` or `max` fails the render, validate bounds that
come from request data before passing them in.

```astro
<AmountField name="amount" locale="es-CO" value="1234.50" aria-label="Amount COP" />
<AmountField name="deposit" min="1000" max="5000000" required
  rangeUnderflowMessage="El mínimo es {min}." aria-label="Deposit" />
<UIPrimitives />
```

See [consumer workflows](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#executable-consumer-workflows).

### Accessible documentation controls

`Code` and `CodeTabs` accept `copyLabel`, `copiedLabel`, `errorLabel`, and
`codeLabel` strings. The first three customize clipboard controls and their live
success/error feedback; `codeLabel` names the keyboard-focusable region for an
unwrapped code block. A denied or unavailable clipboard reports the error label
and keeps the source available for manual selection. `CodeTabs` forwards these
labels to each code example. Set `recoveryLabel="Select and copy the complete source"`
to show a labelled read-only field after clipboard failure. It contains the complete source,
selects on focus, and stays available after button feedback clears. Successful copying or
changing tabs removes it. Recovery never takes focus automatically.

`Code` with `highlighted` enhances the supplied `pre` when the Astro runtime loads.
For keyboard scrolling before JavaScript loads, give that `pre` `tabindex="0"`,
`role="region"`, and an accessible name; existing attributes are preserved.
Wrapped blocks do not add an extra tab stop.

Opt into `scrollCue` on an unwrapped block `Code` or a `Table` with the default
`layout="scroll"` or with `layout="condensed"`. The default messages are “Scroll
horizontally to read more” and “Scroll horizontally to compare”; pass a string to
localize either message. Inline
or wrapped Code and records-layout Table ignore the option. Import `styles.css` and
mount `UIPrimitives` once in the root layout; it includes the cue stylesheet. The cue is hidden without JavaScript.
It appears only when content overflows, stays outside the scrolling viewport, and
updates after resizing, font loading, hidden-panel changes, and Astro navigation.
Native scrolling and existing accessible descriptions are preserved.

```astro
<Code variant="block" code={source} language="ts" copy scrollCue />
<Table scrollCue="Scroll horizontally to compare" aria-label="Plan comparison">
  <table><!-- Native caption, header and body cells --></table>
</Table>
```

A cue-enabled Table supplies `role="region"`, `tabindex="0"`, and the fallback name
“Table”; pass a meaningful `aria-label` or `aria-labelledby` for each table. With the
option off, Table retains its original markup and runtime-free behavior. Style the
optional message with `[data-slot="scroll-cue"]`.

Markdown renderers can emit the same contract: an outer `[data-ui-scroll-cue]`, a
native scrolling `[data-scroll-cue-viewport]` containing a `table` or `code`, and a
sibling `[data-scroll-cue-message][data-slot="scroll-cue"]` with `hidden`. The runtime
also finds Code's `pre` automatically, assigns a unique message ID if omitted, and
adds only its own description token while the message is visible. Keep the viewport
named and focusable in server HTML, and provide a decorative icon and localized text.
Astro skips cues inside `lumen-table` and on or inside `[data-ui-owner]` so Elements,
React and Dioxus can manage their own visibility and descriptions.

`NavigationMenu` contains ordinary site links, so every enabled link remains in
native Tab order. Use `Menubar` or `Toolbar` for their documented composite-widget
keyboard behavior. For `ThemeToggle` ownership, see [Theme toggle](#theme-toggle).

### Virtual list and editor ownership

`VirtualList` displays fixed-height rows with inert spacers that retain the full scroll extent.
Rows stay mounted; use pagination when the initial DOM cost matters. Scrolling, resizing, sizing
changes and direct row changes refresh the window. Focused rows remain available. After document
adoption, rerun the standard initializer to rebind the controller to the destination document. See the
[fixed-height list contract](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md#fixed-height-virtual-lists).

External rich-text engines should handle the cancelable `ui:editor-command-request` event before
execution and use `ui:editor-command` only for completion notifications. React also supports
`useRichTextEditor({ commandHandler })`. Disable native toolbar state syncing when the external
engine owns it. See the [editor guidance](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md).

## Phone presentation in v4

Phone inputs bundle the same offline flag artwork on every platform. The selected country shows
its flag and calling code inside one continuous input border. Country names remain in the native
picker and its accessible name; flags are supplementary. Unknown flag codes fall back to text.
Since Lumen 7, the server renders the first flag and the browser loads each later one on demand,
about a kilobyte per flag, instead of shipping every flag in the client bundle.

Astro and React `PhoneInput` accept `disabled`, `readOnly`, `required`, `errorMessage`,
`showValidationError`, and `inputProps`. Their `id` targets the number input in v4; React also
accepts `inputRef`. Web Components use `disabled`, `readonly`, `required`, `error-message`,
`show-validation-error="false"`, and `input-id`, with native input attributes on the host.
Both controls lock together and validation remains associated with the input. Astro forwards
`inputProps.form` to the number input, country picker and read-only country fallback so external
form submission and reset include every part.

The `phone-input`, `phone-country`, and `country-flag` styling parts plus `--ui-phone-height`,
`--ui-phone-padding`, and `--ui-phone-country-gap` replace consumer CSS overlays.

Astro and React also export `CountryFlag` (`regionCode`, optional `decorative`) and `PhoneNumber`
(`value: LumenPhoneNumber`, optional `link`). A telephone link is rendered only for a complete
E.164 value. Use the model returned by the phone normalizer; keep domain persistence in your app.
Artwork attribution is shipped with the core package in `PHONE_FLAG_LICENSE.txt`.

## Combobox keyboard behavior

Combobox retains input focus and exposes its active option through `aria-activedescendant`.
Enter commits an active option. Text editing and composition remain native. Escape dismisses one
nested control at a time. See the [shared keyboard contract](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md#combobox-keyboard-behavior)
for dynamic options, controlled inputs and form values.

Set `mode="select"` when the field must submit an option's value instead of the typed text. The
field shows the chosen option's label and a hidden input submits its value under `name`; `value`
holds the option value. Opening the list shows every option and typing filters them; closing the
list without a choice puts the label back, and emptying the text clears the choice. Select mode
needs the client runtime: without it, the form submits the initial value.

Pass `clearLabel` to add an in-field clear button, named by the label, while an editable field has
text. It empties the text, or the choice in select mode, and returns focus to the input. Pass
`emptyMessage` to replace the list with a polite status while a typed query matches no option. The
button renders hidden and the client runtime shows it, so pages without the runtime don't get a
button that does nothing.

```astro
<Combobox
  clearLabel="Clear country"
  emptyMessage="No countries match"
  label="Country"
  list="country-options"
  mode="select"
  name="country"
  options={[{ value: 'co', label: 'Colombia' }, { value: 'jp', label: 'Japan' }]}
  value="co"
/>
```

## Content flow

Stack and Grid own sibling spacing. Their gap accepts `related`, `group` (default) and `section`,
or canonical `none`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl` sizes. Card owns the inset and gap
between its visible parts; use `density="compact"`, `"comfortable"` (default) or `"spacious"`.
Elements uses the same names as attributes. Use a nested Stack for CardContent groups and Field
for label/control/feedback. Render Grid as a list with `as="ul"` or `as="ol"` and
`role="list"`: Lumen removes the bullets and indent, and the role keeps the list announced in Safari. See [content flow](https://github.com/santi020k/lumen/blob/main/docs/content-flow.md) and the
[v4 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-to-lumen.md) for ownership and changed explicit gaps.

### Reading and complete compositions

Prose and Typography trim outer child margins and separate headings from preceding text.
Give one-off text a type role with `variant`, from `display` to `micro`:
`<Typography variant="headline"><h1>Plan</h1></Typography>` sizes the heading the outline needs. Use `gap="page"` between page bands such as a hero and
the section after it; it grows from 48px on phones to 96px.
Container gutters grow from 16px to 32px with viewport width; override `--ui-container-gutter`
when a product needs fixed gutters. Card allows interactive overflow; use AspectRatio to clip media.
Install `content-flow-header`, `content-flow-settings`, `content-flow-list` or `content-flow-actions`
with `lumen add <recipe> --target astro|react|elements`. MCP returns the same complete examples.
Connect application actions and replace sample IDs before reuse. See
[content flow](https://github.com/santi020k/lumen/blob/main/docs/content-flow.md) for composition and migration guidance.

### Large fixed-height collections

`VirtualList` supports an empty `mode="data"` root with the public Core data controller.
Only the visible window, overscan and focused neighbors mount. Stable keys retain row identity;
applications own offscreen editing state. See [data rendering](https://github.com/santi020k/lumen/blob/main/docs/virtual-list-data.md) for
setup, lifecycle, accessibility and the mounted-mode tradeoff.

Action-error normalization ignores malformed fields and non-string messages. Enhanced forms include
externally associated native controls. Reinitialize with `LumenInitUiPrimitives(destination)` after
adopting an enhanced form into another document so blur validation follows its owner, including
controls created in another document. Timed toasts stay paused while hovered or focused.

Use `<Toast announce="off">` or `LumenToast.create({ title: 'Saved', announce: 'off' })` when
another status region already announces that result. `announce` also accepts `polite` and
`assertive`; omitting it keeps the variant default. An explicit `aria-live` or `role` on a static
Toast takes precedence. ToastViewport defaults to `aria-live="off"` because each toast owns its
announcement. Application-authored live viewports remain an explicit override.

RevealGroup leaves groups already in the viewport stationary when the runtime initializes, so
late enhancement cannot move an available control away from an early click. Groups initially
below the viewport keep their entrance animation. ScrollProgress keeps its track hidden until
the runtime measures its first value.

Astro form blur validation waits while an enabled submit button is being pressed, including a
button associated through `form`, so an error cannot move the button before its click completes.
Submission validates current values once; canceled clicks still finish field validation afterward.
Keyboard blur remains immediate. `ui:valid` with `detail.control` describes one field; the
form-level event instead supplies `detail.controls`. Submit application data only from the native
`submit` event or the form-level result, not every field-valid event.

### Compound dialog tasks

Use `DialogHeader`, `DialogTitle`, `DialogBody`, `DialogFooter`, and `DialogClose`
for long forms. Associate the title explicitly so labeling works before enhancement.
`DialogBody` must be a direct child of `Dialog` for independent scrolling. Footer
submit actions target a form inside the body with the native `form` attribute.

```astro
<Dialog id="record-dialog" aria-labelledby="record-title">
  <DialogHeader><DialogTitle id="record-title">Edit record</DialogTitle></DialogHeader>
  <DialogBody><Form id="record-form"><Input name="name" aria-label="Name" /></Form></DialogBody>
  <DialogFooter>
    <DialogClose variant="outline">Cancel</DialogClose>
    <Button type="submit" form="record-form">Save</Button>
  </DialogFooter>
</Dialog>
```

Mount `UIPrimitives` once and open the dialog with a button carrying
`data-ui-dialog-trigger="record-dialog"`. Set `selectedFilesLabel="{count} files selected"`
on `FileUpload` to supply localized multiple-file feedback; the single-file label is its filename.
A trigger ignores its own click when that click arrives canceled (`event.preventDefault()`) or
when the trigger matches `:disabled` or `[aria-disabled="true"]`, matching close control behavior.
Register cancellation listeners before the runtime binds the trigger. Activating a trigger for an
already open dialog preserves its mode and original focus-return target.

### Dialog forms

Put `DialogForm` inside `Dialog` or `AlertDialog` to run a form in the dialog. It renders the
dialog's native form with `method="dialog"`, so place the header, body, and footer inside it.
`UIPrimitives` adds the behavior below. Without JavaScript, the form still submits natively.

```astro
<Dialog id="rename-dialog" aria-labelledby="rename-title">
  <DialogForm id="rename-form" failureMessage="The project was not renamed. Try again.">
    <DialogHeader><DialogTitle id="rename-title">Rename project</DialogTitle></DialogHeader>
    <DialogBody>
      <ErrorSummary heading="Check these fields" id="rename-errors" />
      <Field>
        <Label for="project-name">Project name</Label>
        <Input id="project-name" name="name" required />
        <FieldError />
      </Field>
    </DialogBody>
    <DialogFooter>
      <DialogClose variant="outline">Cancel</DialogClose>
      <Button type="submit">Rename</Button>
    </DialogFooter>
  </DialogForm>
</Dialog>

<script>
  import { lumenDialogFormSubmitEventName, readLumenDialogFormSubmitDetail } from '@santi020k/lumen-core'

  document.getElementById('rename-form')?.addEventListener(lumenDialogFormSubmitEventName, event => {
    const detail = readLumenDialogFormSubmitDetail(event)

    // Resolve with field or form errors, or undefined to close the dialog.
    detail?.waitUntil(renameProject(detail.values))
  })
</script>
```

- On submit, invalid fields fill the `ErrorSummary`, and focus moves to the first one.
- A valid submit dispatches the cancelable `ui:dialog-form-submit` event with `form`, `submitter`,
  `values`, and `waitUntil(promise)`. Call `waitUntil` before the listener returns. If no listener
  calls it, the form submits natively; `preventDefault()` cancels that.
- While the promise is pending, Escape, outside presses, and `DialogClose` can't close the dialog.
  The dialog has `data-dismiss-locked`, the form has `data-status="submitting"` and
  `aria-busy="true"`, close controls are disabled, and submit buttons show loading.
- Resolved errors fill the summary and focus the first error that has a `controlId`. A field error
  also marks its control `aria-invalid` and shows in the field's `FieldError` until the field
  validates again. A rejection shows `failureMessage` and keeps every value. Success closes the dialog and returns focus to the
  opener. Closing the dialog clears the errors.

### Rich description rows

Use `Descriptions` with `DescriptionItem`, `DescriptionTerm`, and `DescriptionDetail`
when a value contains links, badges, formatted dates, or actions. Astro renders a
native `dl` containing `div`, `dt`, and `dd` elements. The existing `items` array
remains available and can be combined with child rows.

```astro
<Descriptions>
  <DescriptionItem>
    <DescriptionTerm>Status</DescriptionTerm>
    <DescriptionDetail><Badge variant="success">Active</Badge></DescriptionDetail>
  </DescriptionItem>
</Descriptions>
```

## Attachment composition

Use `AttachmentList` to group native `li` children and `AttachmentPreview` for browser-owned images
with localized loading, error, and unsupported-file states. Compose independent actions rather
than nesting controls inside a linked Attachment. The application retains file validation,
authorization, persistence, and object URL cleanup. See the
[attachment composition recipe](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#attachment-previews-and-file-lists)
for adapter props, slots, child contracts, retry identity, and safe state events.

## Inline editing

`InlineEdit` shows one value as text with an Edit button. Edit swaps them for a labelled field with
Save and Cancel in the same place. Save trims the text and checks the field's native constraints;
an invalid value keeps the editor open with the message under the field. A valid change dispatches
the cancelable, bubbling `ui:inline-edit-change` event with `{ name, previousValue, value, revert }`.
Unless a listener calls `preventDefault()`, the new value shows, focus returns to Edit, and a polite
status announces `{label} saved.` Escape or Cancel restores the saved value and returns focus to
Edit. Persistence stays in your application.

Include `UIPrimitives` (`@santi020k/lumen-astro/runtime`). The Edit button and the editor render
`hidden` and appear only after runtime enhancement, so a page without JavaScript shows the value as
plain text without a control that does nothing.

```astro
<InlineEdit
  id="project-name"
  label="Project name"
  name="projectName"
  value="Atlas"
  required
  maxLength={80}
  data-error-required="Enter a project name."
/>
<script>
  import type { LumenInlineEditChangeDetail } from '@santi020k/lumen-core'

  const isProjectChange = (event: Event): event is CustomEvent<LumenInlineEditChangeDetail> => (
    event instanceof CustomEvent && event.target instanceof HTMLElement && event.target.id === 'project-name'
  )

  // Reject failures so the previous value comes back.
  const saveField = async (name: string, value: string): Promise<void> => {
    const response = await fetch('/api/project', {
      body: JSON.stringify({ [name]: value }),
      headers: { 'Content-Type': 'application/json' },
      method: 'PATCH'
    })

    if (!response.ok) throw new Error(`Saving ${name} failed with ${response.status}`)
  }

  document.addEventListener('ui:inline-edit-change', event => {
    if (!isProjectChange(event)) return

    const { name, revert, value } = event.detail

    // The editor already closed with the new value; show the previous one again if the request fails.
    saveField(name, value).catch(revert)
  })
</script>
```

Call `event.preventDefault()` in the listener to keep the editor open with focus in the field, for
example for a value the page can reject right away. Call `event.detail.revert()` later, when the
request that saves the value fails; it does nothing once a newer save replaced the value.

`label` names the field, the Edit button, and the saved announcement. `name`, `required`,
`maxLength`, `pattern`, and `placeholder` go to the native field, and the placeholder also shows,
muted, while the value is empty. `multiline` edits with a `Textarea`, where Enter adds a line and
Control or Command with Enter saves. `headingLevel` (1-6) renders the value as a heading, for
example an editable page title. `labels` localizes `edit` (default `Edit {label}`), `save`,
`cancel`, and `saved` (default `{label} saved.`), with `{label}` replaced by the label. A
`data-error-*` attribute on the root, such as `data-error-required`, replaces the browser's
validation message for that constraint.

## Secret values

`SecretValue` masks a credential, key, or PIN until the user reveals it. The reveal toggle is a
disclosure (`aria-expanded` with `aria-controls`) because it shows and hides content and its
visible text changes between Show and Hide. While hidden, the value is removed from the DOM and
the accessibility tree; the Copy action appears only after reveal and never copies the mask.

Include `UIPrimitives`: the Show and Copy actions render `hidden` and appear only after runtime
enhancement, so a page without JavaScript shows the label and mask without a control that does
nothing. Supply the value on reveal by answering the cancelable `ui:secret-value-request` event.
Call `event.detail.respondWith()` synchronously with a string or a Promise; call
`preventDefault()` to cancel the reveal. A missing response or rejection shows a retryable alert.

```astro
<SecretValue id="api-key" label="API key" autoHideAfter={30000} />
<script>
  import type { LumenSecretValueRequestDetail } from '@santi020k/lumen-core'

  const isKeyRequest = (event: Event): event is CustomEvent<LumenSecretValueRequestDetail> => (
    event instanceof CustomEvent && event.target instanceof HTMLElement && event.target.id === 'api-key'
  )

  // Reject failures so the retryable alert appears instead of revealing an error body.
  const loadKey = async (): Promise<string> => {
    const response = await fetch('/api/key')

    if (!response.ok) throw new Error(`Key request failed with ${response.status}`)

    return response.text()
  }

  document.addEventListener('ui:secret-value-request', event => {
    if (isKeyRequest(event)) event.detail.respondWith(loadKey())
  })
</script>
```

`value` requires `embedValue`, which writes the value into page source inside an inert template;
use it only for values every viewer may read. Loaded values are discarded on hide unless
`cacheOnHide` is set. `labels` localizes every visible and announced string. Lumen never logs the
value, but a revealed value is readable by page scripts, including `ui:copy-success` listeners. `dots`
draws the mask as loose dots, as wide as `mask` or `maskLength` makes it.

## Seat maps

`SeatMap` picks seats or shows how full a place is. Pass the seats as `sections`, `rows`, or a text
`plan` with one line per row: `o` is free, `x` taken, `h` held, `#` blocked, `w` a wheelchair place,
and a space is an aisle. `layout` arranges them in one of four ways:

```astro
---
import { SeatMap } from '@santi020k/lumen-astro'
import { createLumenSeatRows } from '@santi020k/lumen-core'

const cabin = createLumenSeatRows({
  pattern: 'ABC DEF',
  rows: 20,
  notes: { 12: 'Exit' },
  spaceBefore: [12],
  taken: ['3A', '3B'],
  tiers: [{ id: 'legroom', from: 12, to: 13 }]
})

const tables = [1, 2].map(table => ({
  id: `table-${table}`,
  label: String(table),
  rows: [{ label: '', seats: [1, 2, 3, 4, 5, 6].map(seat => ({ id: `${table}-${seat}`, label: String(seat) })) }]
}))
---

<form method="post">
  <!-- Cinema rows -->
  <SeatMap label="Choose your seats" name="seats" max={4} stage="Screen" plan={'ooo xxoo\nooo oooo'} />

  <!-- A theater around its stage -->
  <SeatMap label="Choose your seats" name="stalls" layout="arc" plan={'oooooo\noooooooo'} />

  <!-- A plane or bus, with aisles that line up -->
  <SeatMap
    label="Choose your seats"
    name="cabin"
    layout="cabin"
    rows={cabin}
    tiers={[{ id: 'legroom', label: 'Extra legroom', price: '$24', tone: 'accent' }]}
  />

  <!-- Round tables, one section each -->
  <SeatMap label="Choose your table" name="tables" layout="tables" sections={tables} />
</form>
```

Each seat is a native checkbox inside a fieldset, so the map works and submits without JavaScript.
`UIPrimitives` adds arrow keys, `max`, `required`, the live summary, and the `ui:seat-map-change`
event with `detail.selected`. Check every seat again on the server before booking it. With `readOnly`
or `capacity={{ total: 80, taken: 52 }}` the map is a figure without controls or a script.

## Translated pages and install commands in Lumen 7

Add `href` to the locales for route navigation. Without destinations, the existing language
button still cycles in place. The segmented variant marks the active translation with
`aria-current="page"`.

```astro
<LanguageToggle value="en" variant="segmented" locales={[
  { label: 'English', value: 'en', href: '/en/' },
  { label: 'Español', value: 'es', href: '/es/' }
]} />
<SiteHeader
  currentPath="/docs"
  items={[{ label: 'Learn', children: [{ label: 'Docs', href: '/docs' }] }]}
>
  <a slot="collapsed" href="/docs">Docs</a>
</SiteHeader>
<InstallCommand managers command="@santi020k/lumen-astro" />
```

Astro defaults `currentPath` to the request pathname. Mount `UIPrimitives` once. The header publishes its measured height
as `--ui-site-header-offset` on its parent. With `managers`, pass only package names or arguments.
Use `operation="dev"` for development dependencies or `operation="exec"` for a package runner.
The selected manager updates every opted-in command and its copy button on the page.

## Site footer

`SiteFooter` lays out a brand column, link groups inside a footer navigation landmark, and a bottom
row. Add one `SiteFooterGroup` per group: `title` renders its heading (an `h2` unless you set
`headingLevel`) and `links` renders the list, or pass `li` children instead. Put the copyright and
credit line in the `colophon` slot and legal links in the `legal` slot.

```astro
---
const productLinks = [
  { href: '/docs', label: 'Docs' },
  { href: '/pricing', label: 'Pricing' }
]
---

<SiteFooter>
  <a slot="brand" href="/">Acme</a>
  <SiteFooterGroup links={productLinks} title="Product" />
  <p slot="colophon">© 2026 Acme</p>
  <a slot="legal" href="/privacy">Privacy</a>
</SiteFooter>
```

## Site search dialog

For a [static JSON index](../core/README.md#static-site-search), import
`createLumenStaticSearchProvider` from `@santi020k/lumen-astro/search-dialog` and use
`createLumenStaticSearchProvider('/search.json')` as the provider below. Create it once so the
loaded index can serve later queries.

`SearchDialog` is a modal site search, and `SearchDialogTrigger` is the header control that opens
it. The trigger renders a link to `fallbackHref`, so your search page still works without
JavaScript and with a modified click such as Ctrl+click. Once `UIPrimitives` enhances the dialog,
the link becomes a button with a Ctrl K or ⌘K hint, and Ctrl+K or Command+K opens the dialog
outside text fields. Set `shortcut={false}` when the page already uses that shortcut.

Supply results from a page script with `bindLumenSearchDialog` from
`@santi020k/lumen-astro/search-dialog`. The provider receives the trimmed query and an
`AbortSignal`, and returns `{ href, title, description?, meta? }` results, directly or as a promise. A
newer query, closing the dialog, or removing it aborts the signal, and late responses are ignored.
Pass the signal to `fetch` and validate the response before returning it. Only http and https links
render, and duplicate links are dropped. A thrown error or rejected promise shows a Retry search
button.

```astro
---
import { SearchDialog, SearchDialogTrigger } from '@santi020k/lumen-astro'
---

<SearchDialogTrigger fallbackHref="/search/" target="site-search" />
<SearchDialog id="site-search" labels={{ title: 'Search the guides' }} />

<script>
  import { bindLumenSearchDialog, type LumenSearchResult } from '@santi020k/lumen-astro/search-dialog'

  const pages: LumenSearchResult[] = [
    { description: 'Add Lumen to an Astro project.', href: '/guides/install/', title: 'Install' },
    { href: '/guides/themes/', title: 'Themes' }
  ]

  bindLumenSearchDialog('site-search', query =>
    pages.filter(page => page.title.toLowerCase().includes(query.toLowerCase()))
  )
</script>
```

The binding listens on `document`, so it also answers a dialog rendered after a client-side
navigation. It returns a function that removes the listener; call it before binding a new provider
for the same id. In the dialog, ArrowDown and ArrowUp move from the field to the results and between
them, Enter in the field follows the first result, following a result closes the dialog, and Escape
returns focus to the trigger. `labels` localizes the title, field, close, status, and retry text;
keep `{count}` in `labels.results`. The `site-search-dialog` recipe wraps both components.

### Inline search and quick commands

Use `inline` to render a search landmark without a trigger or modal shortcut. It includes listbox
navigation. Set `listbox` on a modal for the same behavior. Focus stays in the field while the arrow
keys change its `aria-activedescendant`. Enter follows the active result and Escape dismisses the
list or dialog. Set `shortcut="toggle"` to close a modal with the same shortcut that opened it.
For an icon-only header link, use `<SearchDialogTrigger iconOnly label="Search guides" ...>` with
a decorative Icon in its default slot.

`commands` sends the provider an empty query on focus and any query beginning with `/`, even below
`minQueryLength`. Return these links locally to avoid fetching an index until a regular search starts.
The `meta` line can show a slash command or a category.

```astro
<SearchDialog
  clearable
  commands
  id="inline-guides"
  inline
  labels={{
    empty: 'No guide matches “{query}”.',
    failure: 'Could not search for “{query}”.',
    field: 'Search guides',
    minimum: 'Type at least {min} characters.'
  }}
  minQueryLength={2}
  placeholder="Find a guide or type /"
/>

<script>
  import { bindLumenSearchDialog, createLumenStaticSearchProvider } from '@santi020k/lumen-astro/search-dialog'

  const search = createLumenStaticSearchProvider('/search.json')
  const commands = [{ href: '/guides/install/', title: 'Install Lumen', meta: '/install' }]
  bindLumenSearchDialog('inline-guides', (query, signal) =>
    !query || query.startsWith('/')
      ? commands.filter(item => item.meta.startsWith(query.toLowerCase()))
      : search(query, signal)
  )
</script>
```

Translate `labels.clear`, `listbox`, `commands`, `commandResults` and `emptyCommands` as needed.
`minimum` accepts `{min}` and `{remaining}`, `commandResults` accepts `{count}`, and `empty`,
`emptyCommands` and `failure` accept `{query}`. The `prefix`, `close` and `clear` slots accept
decorative icons. Use `description` for supporting text and `empty` for artwork beside the empty
message.

## Summary charts

Use the `@santi020k/lumen-astro/summary-charts` entry point for static dashboards.
These components include their styles and need no runtime. The
[chart gallery](https://lumen.santi020k.com/docs/web/data-visualization/gallery) shows all nine.

```astro
---
import {
  ColorScale, DataLegend, GaugeChart, MetricComparisonCard, ProgressRing,
  RadarChart, SlopeChart, Treemap, WaffleChart
} from '@santi020k/lumen-astro/summary-charts'

const channels = [
  { label: 'Search', value: 48 },
  { label: 'Direct', value: 32 },
  { label: 'Referral', value: 20 }
]
---

<WaffleChart label="Visits per 100" data={channels} />
<Treemap label="Traffic sources" data={channels} />
<DataLegend label="Visits" data={channels} orientation="horizontal" />
<SlopeChart label="Weekly visits" data={[
  { label: 'Search', before: 38, after: 48 },
  { label: 'Direct', before: 42, after: 32 }
]} />
<RadarChart label="Review scores" max={5} data={[
  { label: 'Speed', value: 4 },
  { label: 'Quality', value: 5 },
  { label: 'Cost', value: 3 }
]} />
<ColorScale label="Load" stops={[
  { label: 'Low', color: 'hsl(var(--success))' },
  { label: 'High', color: 'hsl(var(--danger))' }
]} />
<GaugeChart label="Storage used" value={64} />
<ProgressRing label="Completed" value={18} max={24} />
<MetricComparisonCard label="Reviews" value={18} previous={14} previousLabel="Last week" better="higher" />
```

- WaffleChart assigns 100 cells by share. Set `total` above the sum for an unfilled remainder.
  Treemap sizes rectangles by positive value. Both accept nonnegative amounts.
- SlopeChart uses a shared domain. Pass `null` for an unavailable endpoint. RadarChart needs
  three or more axes and clamps the plot to the range from zero to `max` (default 100).
- DataLegend accepts numbers, strings and missing values. ColorScale evenly spaces two or more stops.
- GaugeChart and ProgressRing default to 0–100. They clamp values and display the percentage
  of the range. Pass `formatValue` to show a short reading in the original units.
- MetricComparisonCard displays the signed difference from `previous`. Set `better` to
  `higher` or `lower` to color the difference. The default is neutral.

## Chart datum actions

Set `drilldown` on BarChart, LineChart, PieChart, ScatterChart, ComboChart, Heatmap, or RangeChart
and mount `UIPrimitives` once. Each available plotted datum has a corresponding native button in
the actions disclosure, including when `showTable={false}`. Marks remain decorative to assistive
technology. The figure emits `ui:chart-datum-activate` with a validated
`LumenChartDatumActivationDetail`; apps decide whether to navigate, filter, or open a detail view.

Translate `labels.exploreData` and `labels.formatDatumAction(context)`, and format visible values
with the chart's existing formatters. Missing observations have no action; pie actions cover only
positive slices. A line's `markers="none"` hides visible markers while retaining pointer targets
and native keyboard actions. See [data visualization](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#astro-chart-actions).

## Dashboard composition

`FilterBar` groups host-owned filtering controls, active criteria, reset actions, and a polite
result announcement. `ChangeSummary` presents explicit before/after values and application-owned
changed state. Neither component owns requests, persistence, parsing, or financial policy.

ScatterChart supports independent X/Y formatting, explicit domains, logarithmic positive X values,
and labeled reference lines/regions. Automatic domains leave room for complete bubbles; explicit
domain limits stay exact and can intentionally crop marks. ComboChart and RangeChart include
category labels and value scales. See [consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md)
for dashboard tables, freshness, import review, activity inbox, and persistent Kanban patterns.

### Actual-versus-target charts

`BulletChart` compares a nullable actual `value` with a finite `target` and optional
labeled `ranges`. A strong actual bar, target marker, readable value labels, and expandable exact
data work together. Domains include zero and all measurements; invalid inputs fail closed, including malformed range containers.
Null values stay distinct from zero. See the [chart guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#actual-values-and-targets)
for the input, localization, and domain contracts.

### Rankings and paired comparisons

Use `LollipopChart` for zero-based rankings and `DumbbellChart` for paired measurements (native
`LumenLollipopChart` and `LumenDumbbellChart`). Supply ordered comparison data with `id`, `label`,
nullable `value`, optional nullable `reference`, and optional `tone`. Both charts preserve missing
values and expose exact data. See the [shared visualization contract](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#rankings-and-paired-comparisons).

### Calendars, funnels, and distributions

Use `CalendarHeatmap` for daily date-only observations with an explicit start/end range,
`FunnelChart` for ordered nonnegative stages, and `BoxPlot` for precomputed quartiles, whiskers,
and outliers. All retain missing values and expose exact data. See the
[data visualization guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#calendars-funnels-and-box-plots).

Media controllers for ImageComparison and FileUpload load only when matching components are present.
Keep mounting `UIPrimitives` once; no additional consumer setup is required. Image comparisons
follow their current native form owner for reset and honor canceled resets. Reinitialize after
document adoption to register destination reset delegation without duplicate input listeners.

## Visual interactions and product blocks

Pass `liquid` to `Button`, `Tabs`, `Progress` or `DotTransition` for press waves, a stretching
selection underline, a rising water level or a flowing reveal. Mount `UIPrimitives` once.
[Try the four effects](https://lumen.santi020k.com/docs/motion-playground#liquid).

See [visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md) for keyed motion, semantic effects,
chart continuity, AI surfaces, optional SDK integrations, and the four installable product recipes.
Disclosure height transitions ship with the component styles. Import
`@santi020k/lumen/styles/motion.css` for a broader CSS reduction scope across Astro, React and
Elements. The presence helper's system and local reduced-motion checks work without this import.

## Device demonstrations

`DeviceFrame` presents slotted HTML, an image, or a titled iframe inside `macbook-pro`, `macbook-air`, `imac`,
`iphone`, `pixel`, and `ipad-pro` frames, with generic `laptop`, `desktop`, `android`, and `tablet` options.
Device-specific enclosures include a MacBook Pro display notch and full front edge, a tapered MacBook Air deck, curved iMac
stand and chin, rounded phone glass with separate rails and buttons, and an iPad Pro with even
bezels and no Home button. The generic `tablet` retains its classic enclosure.
Shells are decorative and do not emulate device hardware. `orientation` selects portrait or landscape; `tone` selects
light or dark chrome independently of the screen content. Use `color="white"`,
`color="black"`, or a 3-, 4-, 6-, or 8-digit hex color such as `color="#a9b8ac"` for
a custom hardware finish. `color` takes precedence over `tone`; invalid values fall back to the
tone. The finish stays independent of the content theme. For CSS-driven updates, set
`--ui-device-color` to a CSS color on the frame.

Iframe layouts use the preset screen viewport and scale to the available width. Override
`screenWidth` and `screenHeight` for a custom viewport (1–16384 CSS pixels). Slotted HTML shares
the host viewport; container queries can adapt it to the screen. Images preserve their proportions.
`scroll={false}` clips HTML overflow; an iframe manages its own scrolling.

Supply image alternative text and iframe titles. Consumers own iframe `sandbox`, `allow`,
loading, and referrer policies. Remote sites can refuse embedding through their response headers.
The decorative shell does not alter focus or intercept interactions. Camera and home-indicator
details occupy separate chrome outside live HTML and iframe viewports. Direct phone images extend
under the decorative camera and home indicator for a full-bleed presentation.
Screen presets are 1280 × 800 for MacBook Pro and MacBook Air, 1440 × 810 for iMac, 390 × 844 for iPhone,
412 × 915 for Pixel, and 834 × 1194 for iPad Pro (1194 × 834 in landscape). These are demonstration
viewports, not physical display specifications.

```astro
---
import { DeviceFrame } from '@santi020k/lumen-astro'
---
<DeviceFrame device="iphone">
  <iframe src="/demo" title="Mobile application demo" loading="lazy"></iframe>
</DeviceFrame>
```

The component bundles its resize behavior; `UIPrimitives` is not required for this frame.

## World map

WorldMap supports highlighted countries, location markers, dotted or solid styles, country selection,
and theme customization. `routes` draws planned and done trips between countries or coordinates.
`animated="assemble"` gathers a dotted map from loose dots and moves the dots of planned routes. Use `initialView="highlighted"` (Elements: `initial-view`) to start with a
regional view. Zoom toward the cursor with Ctrl/Cmd-scroll, or fit highlighted countries using the
map controls. Adopted maps emit selection events in their current document; reinitialization follows
interaction mode changes without duplicating listeners or resetting zoom. Import geography explicitly from
`@santi020k/lumen-core/world-map-data`; it is excluded from root exports. See the
[WorldMap usage guide](https://github.com/santi020k/lumen/blob/main/docs/world-map.md) for adapter examples, events, localization,
accessibility, and customization.

## Studio media workspace

Compose MediaViewport, MediaThumbnail, MediaFilmstrip and ImageComparison modes with the
[Studio media workspace recipes](https://github.com/santi020k/lumen/blob/main/docs/studio-media-workspaces.md). Applications retain
media loading, selection, adjustment algorithms, processing, export and persistence.

## Resources

| Guide                                                                                     | What you will find                                        |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [Styling contract](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md) | Stable styling parts, component variables, and overrides. |
| [Error handling](https://github.com/santi020k/lumen/blob/main/docs/error-handling.md)     | Field feedback, summaries, alerts, and recovery surfaces. |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)              | Setup, checks, and contribution workflow.                 |
| [Release history](https://github.com/santi020k/lumen/releases)                            | Published releases and version notes.                     |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.

### Long-form article controls

- Give `ScrollProgress` a `targetId` to measure an article or another named element. Progress starts at the root scroll padding and ends when the bottom of the content fits in the viewport. A missing target falls back to document progress. Use `Anchor` for fragment links that respect sticky headers and heading scroll margins.
- Use `scrollCue` with `wrap={false}` on `CodeTabs` to describe horizontal overflow in the visible panel. Pass a string to localize the cue. With a shared `storageKey`, matching groups change selection in place; only the group the reader operates scrolls its trigger into view.
- Pass a localized `recoveryLabel` such as “Select and copy the code” to `CopyButton`, `Code`, or `CodeTabs` to opt into manual recovery. If clipboard access fails, the next available copy field holds the full text and selects it on focus. Successful retries and tab changes clear the field.
- Set `fallbackFormat="webp"` on `CoverImage` to generate an AVIF source with a WebP fallback. Omit the prop to keep the default picture formats.

Mount `UIPrimitives` once to enable the reading and clipboard controls.

## Reveal visibility safety

`ScrollReveal` and `RevealGroup` preserve explicit thresholds (clamped to 0–1; the default is 0.15).
An intersecting element waits until that ratio is reached. If its size or a clipping ancestor makes
the threshold unreachable, it stays visible without animation. Resizing and enlarged text are
rechecked. Keyboard focus within a reveal and reduced motion bypass decorative hiding immediately.
A pointer press that focuses a control inside a reveal keeps the entrance running instead, so the
control stays under the pointer and the click lands; the reveal then stays shown.
Content stays readable without JavaScript; navigation, unmount, and disconnection clean up observers.

## Editorial code blocks

Use `appearance="editorial"` on a block `Code` (or `<lumen-code>`) for a theme-aware
code icon, wrapping header metadata, and visible copy feedback. The default appearance retains
the window dots and icon-only copy control. Both appearances provide stable 44px copy targets.
Existing copy labels also supply the visible editorial feedback, so localize them together:
`copyLabel`, `copiedLabel`, and `errorLabel` in Astro/React; `copy-label`, `copied-label`, and
`error-label` in Elements. Set a descriptive `codeLabel` (`code-label` in Elements) for each
keyboard-scrollable example. Astro also supports `scrollCue` for an overflow-only reading hint.

The docs compose public `Code` and `Collapsible` primitives to preview the first 12 lines of
examples longer than 24 lines. Folding is application policy; clipboard content always remains
the complete source. Pass the original `code` when supplying highlighted or preview content.

## Anchored table row labels

Set `stickyFirstColumn` on `Table` in Astro/React or `sticky-first-column="true"` on
`<lumen-table>` to keep the first cell of each row visible during horizontal scrolling.
Use `th scope="row"` for row identifiers and label the scroll region with `aria-label` or
`aria-labelledby`, `role="region"`, and `tabindex="0"` (`tabIndex` in React). Astro's
`scrollCue` option supplies the keyboard region and an overflow-only hint automatically.

The first column follows writing direction, including RTL. It returns to normal flow in
containers narrower than 12rem, in records layouts, and when printing, so enlarged text and
printed data retain the available width. Keep column widths suitable for the content; avoid
pinning an unusually wide description column.

## Responsive table layouts

`Table` and `DataTable` accept `layout="scroll"` (default), `"records"` or `"condensed"`. Below a
48rem container width, `records` stacks each row into a card and `condensed` keeps the table but
hides secondary columns. Set `stickyHeader` to keep column headers visible while rows scroll; the
height cap comes from `--ui-table-max-height` (32rem by default), which you can set with `style`.
The capped wrapper scrolls, so it becomes a focusable region named "Table"; pass `aria-label` or
`aria-labelledby` to name it, or your own `role` and `tabindex`.

In a plain `Table`, write cells with `TableCell`. `record="title"`, `"trailing"`, `"meta"`,
`"actions"` or `"wide"` places the cell in a records card, `secondary` hides it in a condensed table
or a card, `numeric` marks figures, and `header` renders a `th` with `scope="col"`. `label` writes the
records label for pages without the `UIPrimitives` runtime. Repeat a secondary value inside the
title cell as `<span class="ui-table__meta ui-table__narrow">` so it stays readable when its column
hides.

```astro
<Table layout="records">
  <table>
    <thead>
      <tr>
        <TableCell header record="title">Customer</TableCell>
        <TableCell header numeric>Amount</TableCell>
        <TableCell header><VisuallyHidden>Actions</VisuallyHidden></TableCell>
      </tr>
    </thead>
    <tbody>
      <tr>
        <TableCell record="title">Linden Studio</TableCell>
        <TableCell numeric record="trailing">$1,240.00</TableCell>
        <TableCell record="actions"><Button size="sm" variant="ghost">Open</Button></TableCell>
      </tr>
    </tbody>
  </table>
</Table>
```

`DataTable` does this for you: give a column `record: 'title' | 'meta' | 'trailing' | 'actions' |
'wide'` and `secondary: true`. Only the first `record: 'title'` column is the title. Without one,
the first column that is not secondary and has no slot becomes the title. Without any title,
nothing repeats secondary values, so secondary columns stay visible.

```astro
<DataTable
  layout="records"
  stickyHeader
  columns={[
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email', secondary: true },
    { key: 'amount', header: 'Amount', numeric: true, record: 'trailing' }
  ]}
  rows={rows}
  loading={pending}
  emptyLabel="No invoices yet"
/>
```

`loading` sets `aria-busy` on the generated table and updates an adjacent, visually hidden status (`loadingLabel`, default
“Loading rows”). With no rows it also renders `loadingRows` placeholder rows (default 3). An
empty, settled table shows one full-width row with `emptyLabel` (default “No records”); use the
`empty` slot for richer content. Placeholder and empty rows never get selection checkboxes.

Inside rows, `Avatar` accepts `size="sm" | "md" | "lg"`, and `Badge` adds the soft brand
`variant="info"` and `dot` for a leading status dot.

For a rounded-square portrait use `<Avatar fallback="LU" data-ui-rounded="true" />`.
Split a linear bar into eight cells with `<Progress value={62.5} data-ui-segmented="true" />`.
Set the CSS property `--ui-progress-segments` to a whole number from 1 to 24 to customize the count.
The mask leaves the value label intact. Liquid progress keeps its circular shape.
These attributes also work on the React, Elements and Dioxus web components.

## Editorial prose

Use `appearance="editorial"` on `Prose` (or `<lumen-prose>`) for long-form reading with
clear section rhythm, attributed blockquotes, and connected native figure captions. The default
appearance remains unchanged. The editorial surface keeps ordinary paragraphs and lists at a
readable measure while media and technical blocks can use the available width. Override
`--ui-prose-measure` on the root to set that measure (the default is `65ch`).

Supply semantic HTML: keep heading IDs and inline formatting; place quoted paragraphs and an
optional `footer`/`cite` inside `blockquote`; keep media and its `figcaption` together inside
`figure`. Write image alternatives separately from captions and use the framework's public Image
or optimized native image integration. Component-owned figures, including Code and charts,
retain their own styling. Prose styles content; the application owns parsing, sanitization,
heading IDs, captions, citations, and localization.

## Selection cards

`CheckboxCard` and `RadioCard` combine a visible native input, a label, an optional description,
and supplementary metadata. The entire label is clickable; native keyboard behavior, required
validation, form submission and reset remain available without `UIPrimitives`.

```astro
---
import { Icon, RadioCard, RadioGroup } from '@santi020k/lumen-astro'
---

<RadioGroup>
  <legend>Workspace</legend>
  <RadioCard name="workspace" value="personal" label="Personal" description="For your own projects." checked>
    <Icon slot="icon" name="check" />
    One member
  </RadioCard>
  <RadioCard name="workspace" value="team" label="Team" description="Shared projects and resources." variant="soft" />
</RadioGroup>
```

Use `CheckboxGroup` and `CheckboxCard` for independent choices. Both cards support `outline`
(default), `soft`, `tile` (a large icon over the text) and `chip` (a pill for a short label) variants, `disabled`, `required`, `invalid`, and native input attributes.
Associate an external error with `aria-describedby`. The `class`/`className` styles the card;
`id`, ARIA and remaining input attributes reach the native input. The named `icon` slot is
hidden from assistive technology, and the default slot contains non-interactive metadata.
Keep links, buttons and other controls outside the card label. New selection cards currently
link to the Figma library overview; exact component design nodes are not yet published.

## Button prominence and tone

Use `variant="soft"` for a tinted action, `dashed` to invite additions, or `raised` for a solid
button whose lower edge flattens on press. Add `shape="pill"` for rounded ends.

On hover or keyboard focus, `wave` fills an outline and `iris` reveals the surface underneath.
Three more variants play once per interaction when motion is enabled.

- `orbit` moves a gradient around the border.
- `shine` sweeps a diagonal highlight across a solid fill.
- `launch` slides the final Lumen Icon out and back in. Place the icon after the label.

To mix these effects with any variant, set the `orbit`, `shine` and `launch` boolean props. Each
one is off by default and adds only its `ui-button--effect-*` class, so they combine with each
other, `tone`, `shape` and `liquid`. For a rolling label, put a `TextRoll` inside the button.

```astro
<Button launch orbit shine variant="outline">
  <TextRoll text="Get started" />
  <Icon decorative name="arrow-right" />
</Button>
```

Tune each effect with CSS custom properties on the button or an ancestor. Durations take a CSS
time, directions take `normal` or `reverse`, and colors take any CSS color.

| Effect   | Properties                                                                                | Defaults                             |
| -------- | ----------------------------------------------------------------------------------------- | ------------------------------------ |
| Orbit    | `--ui-button-orbit-duration`, `--ui-button-orbit-direction`, `--ui-button-orbit-color`    | `1.25s`, `normal`, the tone accent   |
| Shine    | `--ui-button-shine-duration`, `--ui-button-shine-direction`, `--ui-button-shine-color`    | `850ms`, `normal`, text color at 26% |
| Launch   | `--ui-button-launch-duration`, `--ui-button-launch-direction`, `--ui-button-launch-color` | `620ms`, `normal`, the icon color    |
| TextRoll | `--ui-text-roll-duration`, `--ui-text-roll-distance`, `--ui-text-roll-color`              | `480ms`, `1.25em`, the label color   |

The shine color is painted as given, so include transparency, for example
`color-mix(in srgb, white 30%, transparent)`. `--ui-text-roll-distance` is signed: set `-1.25em`
to roll the label down. The color applies to the incoming copy.

```astro
<Button
  orbit
  shine
  style="--ui-button-orbit-duration: 2s; --ui-button-orbit-direction: reverse; --ui-text-roll-distance: -1.25em"
>
  <TextRoll text="Get started" />
</Button>
```

Add `data-ui-button-preview` to the `.ui-button` element to play the hover state without a
pointer, for example to replay a demo. Remove the attribute and add it again on a later frame to
replay. Disabled, busy and loading buttons ignore it, and reduced motion still turns the effects off.

Button accepts optional `tone="danger"` or `tone="success"` independently of `variant`.
Use `variant="ghost"` for a quiet action, `outline` or `secondary` for supporting actions,
and the default variant for the primary action. Tone changes color only; keep explicit action
labels and confirmation behavior in the application.

Omitting tone uses the selected theme’s treatment. Default Lumen 6 uses a tinted `destructive`
variant; named themes can retain a filled treatment. Explicit tone takes precedence over the
variant’s semantic color. The API is unchanged; replace
`variant="destructive"` with `variant="ghost" tone="danger"` only when a quiet action is intended.

## Lumen Classic

Use `data-lumen-preset="classic"` for the previous warm-paper and teal appearance while
keeping the redesigned v6 default elsewhere. Import `styles/themes/classic.css` from this
package when using selective styles; full Lumen CSS already includes it. Light/dark follows
the surrounding scheme. Classic restores Montserrat, 6/10/12px radii, historical chart colors
and shadows; explicit preset boundaries keep the new default-only control treatments out.
The new v6 APIs and behavior remain available: Classic is an appearance, not a v5 runtime.

Status colors use the v6 accessible values, so status text meets AA contrast on Classic
surfaces.

## Dashboard composition

`SectionHeader size="sm"` fits headings inside cards; `size="md"` keeps the default section
scale. Choose `headingLevel` for the document outline independently of visual size.

Set `numeric: true` on a `DataTable` column to end-align its header and cells and use tabular
figures without enabling sorting. When omitted, numeric presentation follows `sort: 'number'`;
`numeric: false` explicitly opts out without changing the comparison or sort controls.

The native child contract of `Table` also supports `data-numeric="true"` on matching `th` and
`td` elements. Use semantic table children, keep `scope="col"` on column headers, and apply the
marker to each numeric cell. Alignment follows the writing direction, including RTL. The compact
records layout retains its start-aligned labels and values.

```astro
<SectionHeader title="Revenue" headingLevel={3} size="sm" help="Net of refunds." helpLabel="About revenue" helpMode="inline" />
<DataTable
  columns={[{ key: 'amount', header: 'Amount', numeric: true }]}
  rows={[{ id: 'invoice-1', amount: 'COP 24,000' }]}
/>
```

### Ordered table sorting

Set `multiSort` on `DataTable` to let Shift+click or Shift+Enter append or reverse a secondary
sort without changing its priority. A plain activation replaces the criteria with one column.
Multi-sort alternates ascending and descending; tables without `multiSort` keep the existing
ascending, descending, unsorted cycle. Explicit criteria may contain multiple columns even when
the Shift gesture is disabled, matching React's `sorting` contract.

```astro
<DataTable
  multiSort
  defaultSorting={[
    { key: 'status', direction: 'ascending' },
    { key: 'amount', direction: 'descending' }
  ]}
  columns={[
    { key: 'status', header: 'Status', sortable: true },
    { key: 'amount', header: 'Amount', sortable: true, sort: 'number' }
  ]}
  rows={rows}
  sortPriorityLabel="Orden {priority}, {direction}"
  sortAscendingLabel="ascendente"
  sortDescendingLabel="descendente"
/>
```

Mount `UIPrimitives` to enhance sorting. `defaultSorting` takes effect during enhancement; render
rows in the desired fallback order when JavaScript is unavailable. Only the primary header has
an active `aria-sort`; additional criteria have numbered badges and accessible priority names.
`sortPriorityLabel` is a serializable template, unlike React's callback, and supports `{priority}`
and `{direction}`. Its default is `Sort priority {priority}, {direction}`; direction labels default
to `ascending` and `descending`. Localization strings render as text.

The bubbling `ui:data-table-sort-change` event retains `key`, `columnIndex`, and `direction`
for the activated column and adds `sorting`, the complete ordered array of `{ key, direction }`.
Import `LumenDataTableSort` and `LumenDataTableSortChangeDetail` from this package for application
types. Set `sortMode="manual"` for server sorting: controls update and report the full array,
while supplied row order stays unchanged. A request does not imply server completion.

The root's `data-ui-datatable-sorting` attribute reflects current criteria. Replace it with a JSON
array to synchronize state without emitting another event; `[]` clears criteria and restores
the original client order. Attribute changes apply on the next mutation delivery. Manual mode
never reorders rows. Unknown keys, nonsortable columns, malformed entries and duplicate keys are
ignored; invalid JSON clears criteria. Stable ties retain original record order, including any
expanded detail rows, and selection stays attached to each record.

## Publishing notices and Markdown

Use `<Banner sticky aria-label="Archive">Archived version</Banner>` before a sticky `SiteHeader`.
Include `UIPrimitives` once for automatic height measurement. Omit `sticky` for a notice that
scrolls away. For a self-contained preview, wrap the banner and header in a container with
`data-ui-banner-scope`. In forms, `<AmountField currencyPrefix="COP" aria-label="Amount in COP" />` shows
a currency code alongside the decimal input.

For a Markdown pipeline that runs rehype plugins on HAST, import `rehypeLumen` from `@santi020k/lumen-astro/markdown`. Register it after
the syntax highlighter. In the page layout load `@santi020k/lumen-astro/styles.css` and include
`UIPrimitives` for interactive tabs and copy buttons.

```js
import { defineConfig } from 'astro/config'
import { rehypeLumen } from '@santi020k/lumen-astro/markdown'

export default defineConfig({
  markdown: { rehypePlugins: [[rehypeLumen, { packageManagers: true }]] }
})
```

The plugin retains highlighted nodes, captions and native table semantics. A blockquote beginning
with `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]` becomes a Callout.
Give adjacent fences distinct `tab="Label"` metadata or set `dataTab` on their code nodes for
CodeTabs. The optional `packageManagers` setting also groups adjacent npm, pnpm, yarn and bun
commands. Use `copy: false` to omit copy controls. Localize `codeLabel`, `tabsLabel`, `tableLabel`,
`copyLabel`, `copiedLabel` and `errorLabel` as needed.

## Motion scenes

Import these web effects from the opt-in scenes entry point. Astro includes their styles
and registers their elements automatically. Keep a visible `MotionToggle` near continuous motion.

```astro
---
import { ScrollScene, ScrollShrink, HorizontalScroll } from '@santi020k/lumen-astro/scenes'
---

<ScrollScene sticky duration="200vh">
  <ScrollShrink from={1} to={0.65}><h2>Selected work</h2></ScrollShrink>
</ScrollScene>
<HorizontalScroll progress snap>
  <article>Research</article>
  <article>Prototypes</article>
  <article>Release</article>
</HorizontalScroll>
```

- `ScrollScene` exposes `--ui-scene-progress` from 0 to 1. Wrap the entire stage in one child
  for sticky positioning. Travel defaults to 100vh and accepts 10–1000vh in whole viewport units.
- `ScrollShrink` scales its content from 1 to 0.65 by default. `CurvedSection` flattens its lower
  corners as you scroll. Set a background and bottom padding to accommodate `--ui-curve-depth`.
  Both can follow a parent scene or the viewport.
- `HorizontalScroll` moves equal-width panels. Set `--ui-panel-width` and `--ui-rail-gap` to
  adjust spacing. Touch, narrow screens and keyboard focus keep native scrolling.
- `ScrollTimeline` gives each child an equal share of the scene, marks the active child with
  `data-current` and fills its underline with `--ui-step-progress`. Wrap it in a sticky scene
  for a pinned replay.
- `HoverPreview` takes a focusable link and a decorative sibling with `slot="preview"`.
  Hover or focus shows the preview. Escape dismisses it.
- `ImageMosaic` accepts `images={[{ src: '/lake.webp', alt: 'Lake' }]}`. Add `velocity` for a
  scroll boost. Set `--ui-mosaic-height`, `--ui-mosaic-tile` and `--ui-mosaic-period` to tune it.
- `IntroLoader` cycles through child spans once per browser session and lifts away after
  `delay` milliseconds (300–4000, default 1200). Use `storageKey` for independent greetings.
  Input dismisses the greeting. Keep all essential content outside it.
- `MediaTransition` takes a direct trigger link or button followed by a labeled `Dialog`.
  Use a link to the media for a no-script fallback. Include a close button in a
  `<form method="dialog">` inside the dialog. Closing pauses audio and video.
- `Guidelines` renders two decorative pointer-responsive guides. Place it outside transformed
  containers so the guides follow the viewport.

Reduced motion and the page motion toggle disable pinning and decorative animation.
The preview and media controls stay available.
