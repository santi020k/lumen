<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · Web Components</h1>

<p align="center">Custom elements · Browser-native composition · Shared styles</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen-elements"><img src="https://img.shields.io/npm/v/@santi020k/lumen-elements?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/frameworks/elements">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen-elements">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/elements">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

> **For AI agents:** don't read this whole README. Read the short [AGENTS.md](AGENTS.md) for setup
> and for where each element's attributes live; `ls styles/components` lists the components. The
> Lumen MCP server (`npx -y @santi020k/lumen-mcp`) and the `lumen-ui` skill give usage contracts.

**Package:** `@santi020k/lumen-elements`

**On this page:** [Install](#install) · [Usage](#usage) · [Appearance presets](#appearance-presets) · [Resources](#resources)

<details>
<summary>Browse all sections</summary>

- [Install](#install)
- [Appearance presets](#appearance-presets)
- [Usage](#usage)
- [Language selection](#language-selection)
- [Forms](#forms)
- [Context navigation](#context-navigation)
- [Statistics](#statistics)
- [Data visualization](#data-visualization)
- [Optimized images](#optimized-images)
- [Interactive behavior](#interactive-behavior)
- [Motion](#motion)
- [Glass surfaces](#glass-surfaces)
- [Consumer composition recipes](#consumer-composition-recipes)
- [Exact amount fields](#exact-amount-fields)
- [Phone presentation in v4](#phone-presentation-in-v4)
- [Combobox keyboard behavior](#combobox-keyboard-behavior)
- [Content flow](#content-flow)
- [Attachment composition](#attachment-composition)
- [Dashboard composition](#dashboard-composition)
- [Combobox lifecycle](#combobox-lifecycle)
- [Device demonstrations](#device-demonstrations)
- [Visual interactions and product blocks](#visual-interactions-and-product-blocks)
- [World map](#world-map)
- [Studio media workspace](#studio-media-workspace)
- [Resources](#resources)

</details>

Web Components for Lumen UI.

This package registers standards-based custom elements for the shared Lumen primitive catalog.

`ImageComparison` form resets restore the latest externally configured `value`; user range input
does not replace that reset baseline.

See the [shared web form contracts](https://github.com/santi020k/lumen/blob/main/docs/form-controls.md) for value ownership, reset,
submission, disabled state, and event behavior.

Form controls use `visualSize` (`visual-size` in Elements) with `default`, `sm` and `lg`.
Select, PhoneInput and Segmented follow Input and NativeSelect; numeric input/select `size` keeps
its native meaning. See the [v4 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-v3-to-v4.md#form-control-visual-sizing).

## Install

Use Node.js 22.12 or newer and a bundler that supports CSS imports. This command installs the
latest npm version, Lumen 7. For an app that stays on v6, use the
[v6 examples](https://github.com/santi020k/lumen/tree/v6.1.0/packages/elements#install).

```bash
pnpm add @santi020k/lumen-elements
```

Import the shared foundation once and component CSS where the component is used. Include styles for
conditional and runtime-inserted content as well as the initial render.

```ts
import '@santi020k/lumen-elements/styles/foundation.css'
import '@santi020k/lumen-elements/styles/components/button.css'
import { defineLumenElements } from '@santi020k/lumen-elements/define'

defineLumenElements(['Button'])
```

After registering the element in your browser entry point, add it to your HTML.

```html
<lumen-button>Continue</lumen-button>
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

### Styles

The selective foundation ships Lumen light and dark. Add only the style presets you use from your adapter: `styles/themes/paper.css`, `styles/themes/luminous.css`, `styles/themes/voltage.css`, `styles/themes/signal.css`, `styles/themes/classic.css`, `styles/themes/studio.css`, `styles/themes/mono.css`, `styles/themes/aura.css`, `styles/themes/dots.css`, `styles/themes/santi020k.css`, or `styles/effects/glass.css`. Full `styles.css` includes every style preset. For brand colors, generate a [palette](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#custom-palettes) instead of a theme. Aura paints filled brand surfaces with a gradient, and a palette can opt into one with `brandGradient`; see [brand gradient fills](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#brand-gradient-fills).

The full stylesheet remains available as a convenient alternative:

```css
@import "@santi020k/lumen-elements/styles.css";
```

Pair granular registrations with `@santi020k/lumen-elements/styles/critical.css` when the product
uses only the essential forms, feedback, tabs, dialogs, calendar, and data-table surface. Use the
complete stylesheet for the full element catalog.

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

## Public styling parts

Set `--ui-hero-title-size`, `--ui-hero-title-measure`, `--ui-hero-gap` and `--ui-hero-padding-block`
on `lumen-hero`. Authored and generated title slots follow the active preset's typography in
all three [header components](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md#headers-and-hero-composition).

Use the [shared styling contract](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md)
for Timeline item tail/dot/content, ThemeToggle sun/moon icons, and WorldMap frame/zoom controls.
ThemeToggle supports `--ui-theme-toggle-icon-size` independently of its control size, and
`--ui-theme-toggle-glow-color` sets the hover border highlight, which defaults to `--accent`.

`defineLumenTimeline` from `components/timeline` decorates native `li` children, including a named
`slot="dot"` child, and shares its constructor with complete registration.

## Appearance presets

Wrap registered components in `data-lumen-preset="glass"`, and add `data-lumen-palette` for colors generated with `createLumenPalette` from `@santi020k/lumen-core`; ThemeBuilder preset buttons use `data-ui-theme-preset`. See [appearance presets](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md).

## Usage

Register the elements once per custom-element registry, then use `lumen-*` tags anywhere HTML is
valid. Repeated calls are idempotent, and an explicitly supplied scoped registry is populated
independently from the document registry.

```html
<script type="module">
  import { defineLumenElements } from '@santi020k/lumen-elements/define'

  defineLumenElements()
</script>

<lumen-card>
  <lumen-label id="email-label">Email</lumen-label>
  <lumen-input aria-labelledby="email-label" id="email" type="email" placeholder="you@example.com"></lumen-input>
  <lumen-button>Subscribe</lumen-button>
</lumen-card>
```

To limit registration to the tags a scoped surface owns, pass their catalog names before an
optional custom registry:

```ts
import { defineLumenElements } from '@santi020k/lumen-elements/define'

defineLumenElements(['Card', 'Input', 'Button'])
```

The component-name list is typed, duplicate names are ignored, already-registered tags are
preserved, and omitting it retains complete-catalog registration. This controls registry scope; the
`define` module contains every implementation except the chart and phone elements, which it loads
on demand.

### Charts and phone inputs on demand

Since Lumen 7, the sixteen chart elements and `lumen-phone-input` live in their own modules.
`defineLumenElements` registers every other element at once and loads those modules the first time
it registers a chart or `PhoneInput`. Their tags upgrade when the module arrives, and properties set
before then reach the element. A page that registers neither doesn't download them: registering
any other component loads about 143 KB gzip, with 28 KB more for charts and 8 KB for phone inputs.
A module that fails to load is reported through `reportError` and requested again by the next
registration.

To define them at once, for example before a script reads `instanceof` or in tests, register them
from their entries, which also export their constructors:

```ts
import { defineLumenChartElements, LumenBarChartElement } from '@santi020k/lumen-elements/charts'
import { defineLumenPhoneElements } from '@santi020k/lumen-elements/phone'

defineLumenChartElements(['BarChart'])
defineLumenPhoneElements()
```

Otherwise wait for a tag with `customElements.whenDefined('lumen-bar-chart')`.

For a small surface that uses only Badge, Button, Card, and Combobox, import their implementation-level
entrypoints instead:

```ts
import { defineLumenBadge } from '@santi020k/lumen-elements/components/badge'
import { defineLumenButton } from '@santi020k/lumen-elements/components/button'
import { defineLumenCard } from '@santi020k/lumen-elements/components/card'
import { defineLumenCombobox } from '@santi020k/lumen-elements/components/combobox'

defineLumenBadge()
defineLumenButton()
defineLumenCard()
defineLumenCombobox()
```

Each function accepts an optional custom-element registry, is idempotent, and registers the exact
constructor used by the complete catalog. The Combobox entrypoint includes its filtering, keyboard,
selection, dismissal, and focus behavior without importing the complete catalog. Other components
still use `defineLumenElements`; do not replace the full entrypoint when the application needs a
behavior-backed element that does not yet have a granular module.

VirtualList also has an independent registration entrypoint, including windowing and cleanup:

```ts
import { defineLumenVirtualList } from '@santi020k/lumen-elements/components/virtual-list'

defineLumenVirtualList()
```

It registers the same constructor as the full catalog and accepts an optional registry. Pair it
with the matching stylesheet. `pnpm run measure:selective-imports` compares this entry with the
complete catalog using an equivalent single-component consumer.

Foundation-only pages can register fifteen layout, composition, and accessibility elements as one
small implementation-level bundle:

```ts
import { defineLumenFoundations } from '@santi020k/lumen-elements/components/foundations'

defineLumenFoundations()
```

This bundle contains the Card compound parts, Container, Direction, Grid, Label, Separator,
Skeleton, Spinner, Stack, Typography, and VisuallyHidden. It does not import the complete catalog.

`lumen-phone-input` can generate its complete country and telephone controls. It exposes `value`,
`valid`, and `e164`, and emits `ui:phone-change` with the normalized phone model. Country names and
calling codes remain visible so the flag is never the only identifier. The phone engine loads after
the element connects: the input accepts typing at once, and `valid`, `e164`, its validity and
`ui:phone-change` follow once the engine loads. `lumen-phone-number` shows the number as written
until then. Await `loadLumenPhoneEngine` from `@santi020k/lumen-core/phone-loader` before reading
them synchronously, for example in tests.

```html
<lumen-phone-input country="CO" locale="en-US" name="hospitalPhone"></lumen-phone-input>
```

## Language selection

`lumen-language-toggle` cycles through an ordered JSON `locales` list and generates visible
next-language text plus an accessible label. Uncontrolled usage synchronizes
`document.documentElement.lang`; `storage-key` also restores and persists the selection when
browser storage is available.

```html
<lumen-language-toggle
  default-value="en"
  locales='[{"label":"English","value":"en"},{"label":"Español","value":"es"}]'
  storage-key="site-language"
></lumen-language-toggle>
```

The element defaults to English and Spanish when `locales` is absent or has no valid entries. Use
`label-template="Switch language from {current} to {next}"` to customize its accessible label; the
`{current}` and `{next}` placeholders expand to the configured labels. Custom child content
replaces only the generated visible label.

Every activation emits a bubbling, composed `ui:language-change` event with
`{ previousValue, value }`. Adding a `value` attribute enables controlled usage: the event requests
the next locale, while the application updates `value`, document language, and persistence.

```js
const languageToggle = document.querySelector('lumen-language-toggle')

languageToggle.addEventListener('ui:language-change', event => {
  languageToggle.setAttribute('value', event.detail.value)
  document.documentElement.lang = event.detail.value
})
```

## Theme toggle

`lumen-theme-toggle` is a switch that moves the page between a light and a dark theme. It reads and
writes the theme on the document root: `data-theme`, with the `dark` class kept in step. It follows
the same contract as the Astro `ThemeToggle` and the React `useThemeToggle` hook.

```html
<lumen-theme-toggle dark-theme="dark" light-theme="light" storage-key="lumen-theme"></lumen-theme-toggle>
```

- `light-theme` and `dark-theme` name the two themes. They default to `light` and `dark`. A root
  theme counts as dark when it is the `dark-theme` value, `dark`, or ends in `-dark`, the same rule
  Lumen's CSS uses, so `santi020k-dark` switches to the light theme.
- `storage-key` names the `localStorage` key for the visitor's choice. It defaults to `lumen-theme`.
  Give it another value, such as `storage-key="site-theme"`, to keep a separate choice.
- `system` makes choosing the theme that matches the system preference forget the saved choice, so
  the page follows the system again. The event then carries `followsSystem: true`.
- `transition` picks how the page changes: `circle` (the default), `dots` or `none`.

On mount, the toggle only puts back a choice saved under its key. It never writes a default, so a
`data-theme` your page sets stays as it is until the visitor clicks. Restoring a choice doesn't fire
an event or write to storage.

A click, Enter, or Space applies the other theme, saves it, and dispatches `ui:theme-change` with
`{ previousTheme, storageKey, theme }`. The event starts at the toggle and bubbles to `window`.

```js
const themeStatus = document.querySelector('#theme-status')

window.addEventListener('ui:theme-change', event => {
  // lumen-theme-builder also bubbles ui:theme-change, with its generated tokens as the detail.
  if (!event.detail.storageKey) return

  themeStatus.textContent = `Theme: ${event.detail.theme}`
})
```

The switch's `aria-checked` state comes from the root's theme. When a React or Astro toggle, or any
script, changes the root's `data-theme` or `dark` class, every `lumen-theme-toggle` on the page
updates to match, so toggles from different adapters stay in sync.

The toggle reveals the new theme with a circular transition that starts at the toggle. The overlay
uses the page's background from just before the change, so it fits any theme or palette. The theme
switches at once when the visitor prefers reduced motion or uses a touch screen.

With `transition="dots"`, the new theme spreads from the toggle as a halftone of dots, on touch screens
too. It needs the View Transitions API and the ThemeToggle styles; without the API, with reduced motion
or with forced colors, the theme switches at once. `transition="none"` always switches at once.

A custom element defines itself after the page parses, so a visitor who chose dark sees a light
flash first. Generate the head script with `createLumenThemeScript` from `@santi020k/lumen-core`
when you build the page, and place it early in `<head>`:

```js
import { createLumenThemeScript } from '@santi020k/lumen-core'

const themeScript = `<script>${createLumenThemeScript({ storageKey: 'site-theme' })}</script>`
```

It applies the saved choice, or the system preference when nothing is saved, before first paint.
Its options match the Astro `ThemeScript`: `lightTheme`, `darkTheme`, `storageKey`, `defaultTheme`,
`themes`, `aliases` and `themeColor`.

## Voice notes

Register `VoiceRecorder`, import `@santi020k/lumen-elements/styles/components/voice-recorder.css`
and place `<lumen-voice-recorder name="voice" label="Voice note"></lumen-voice-recorder>` inside a
multipart form. Listen for `ui:voice-recorder-change` to update the attachment preview.
See [recording and attaching voice notes](../../docs/visual-interactions.md#voice-recorder).

## Forms

Use a native `<form data-ui-form>` as the container. Scalar Lumen controls are form-associated
custom elements: they expose `value`, `form`, `validity`, `validationMessage`, `willValidate`,
`checkValidity()`, `reportValidity()`, and `setCustomValidity()`, plus `checked` where relevant.
They participate in `FormData`, disabled state, reset, focus, and state restoration. A single
internal native control provides the same contract when `ElementInternals` is unavailable.

Set `label` on `lumen-field` and it renders the label, the required mark, the `hint` and the error
message, and connects them to the control inside:

```html
<form data-ui-form data-failure-message="We could not send the invite. Try again." id="invite">
  <section data-ui-error-summary class="ui-error-summary" hidden tabindex="-1" aria-labelledby="invite-errors">
    <h2 id="invite-errors">There is a problem</h2>
    <ul></ul>
  </section>
  <lumen-field label="Email" hint="We send the invite here." required>
    <lumen-input name="email" type="email"></lumen-input>
  </lumen-field>
  <lumen-button type="submit">Send invite</lumen-button>
</form>
```

Set `error` on `lumen-field` to show a message yourself. The field removes it when the value
changes. Without `label`, `lumen-field` leaves its children as you wrote them.

To submit from script, listen for `ui:form-submit` and call `event.detail.waitUntil(promise)` while
the event dispatches. The form is busy until the promise settles. Resolve with field or form errors to
show them, or with nothing for success; a rejection shows `data-failure-message`. Without a listener
the form submits natively.

Enhanced native fields defer blur feedback while a submit button is pressed, so an error cannot
move the button before activation. Submission validates current values once; an abandoned or
canceled click still finishes field validation after release. Astro and Elements share this
timing when both runtimes initialize on the same page. Keyboard blur remains immediate.

```html
<form data-ui-form method="POST">
  <lumen-input name="email" required type="email"></lumen-input>
  <lumen-password-field name="password" required></lumen-password-field>
  <lumen-button type="submit">Sign in</lumen-button>
</form>
```

Set both `decrement-label` and `increment-label` on `lumen-number-field` to add localized
step buttons. A field with `step="any"` keeps the plain input.

Set `data-ui-form-preset="soft"` and `data-ui-density="comfortable"` on a form to coordinate
field frames, control sizes and actions. The other presets are `default`, `minimal`, `elevated`
and `rounded`. Choose `compact` or `spacious` for tighter or looser spacing.
[Compare the presets and group layouts](https://lumen.santi020k.com/docs/forms#form-presets).

Give the form its own look with `data-ui-field-variant` (`outline`, `filled`, `underline`, `quiet`,
`soft` or `inset`) and `data-ui-label-placement` (`top`, `inside` or `start`). Without a look, fields
use the preset’s default. Set `outline` to keep a box across themes.
`lumen-field-group`,
`lumen-form-section`, `lumen-form-actions` and `lumen-choice-list` lay out its parts, which you author
with their `data-slot` names. `lumen-radio-card` and `lumen-checkbox-card` also take
`variant="tile"` and `variant="chip"`. See [form looks](https://github.com/santi020k/lumen/blob/main/docs/form-controls.md#form-looks).

```html
<form data-ui-form data-ui-field-variant="filled" data-ui-label-placement="inside">
  <lumen-field-group aria-labelledby="card-legend">
    <div data-slot="field-group-legend" id="card-legend">Card details</div>
    <div data-slot="field-group-fields">
      <lumen-field data-ui-field-span="half">
        <lumen-label id="expiry-label">Expiry</lumen-label>
        <lumen-input aria-labelledby="expiry-label" name="expiry"></lumen-input>
      </lumen-field>
      <lumen-field data-ui-field-span="half">
        <lumen-label id="code-label">Code</lumen-label>
        <lumen-input aria-labelledby="code-label" name="code"></lumen-input>
      </lumen-field>
    </div>
  </lumen-field-group>
  <lumen-form-actions><lumen-button type="submit">Pay</lumen-button></lumen-form-actions>
</form>
```

`lumen-input` forwards the numeric `size` attribute to its internal native input. Use
`visual-size="sm"` or `visual-size="lg"` for presentation.

```html
<lumen-input name="code" size="12" visual-size="sm"></lumen-input>
<lumen-native-select size="8" visual-size="lg"></lumen-native-select>
```

Write custom messages as `data-error-*` attributes on the control itself, such as
`data-error-required` or `data-error-type`. Scalar controls such as `lumen-input`, `lumen-textarea`,
and `lumen-native-select` forward them, including later changes, to the internal native control the
form workflow validates. A `data-error-*` attribute on `lumen-field`, then on the `<form>`, applies when
the control has no message for that constraint. On the form, `data-error-email`, `data-error-url`,
`data-error-earliest` and `data-error-latest` cover the messages one text can't. `{min}`, `{max}`,
`{minlength}`, `{maxlength}` and `{step}` are replaced by the control's own attributes:

```html
<form data-ui-form data-error-required="Este campo es obligatorio." data-error-min="Introduce {min} o más.">
```

`resolveLumenValidationMessages(locale)` from `@santi020k/lumen-core` has these texts in five languages.
For a rule that involves more than one field, call `setLumenFormValidator(form, validator)` from the
same package. See [rules across fields](../core/README.md#rules-across-fields).

```html
<lumen-field>
  <lumen-label id="email-label">Email</lumen-label>
  <lumen-input
    aria-labelledby="email-label"
    data-error-required="Enter an email address."
    data-error-type="Enter an email address like name@example.com."
    name="email"
    required
    type="email"
  ></lumen-input>
  <lumen-field-error hidden></lumen-field-error>
</lumen-field>
```

On an invalid submit, the form fills its `data-ui-error-summary` and focuses it, or focuses the first
invalid control when there is no summary. A control with an error is checked again on every edit. That control gets the browser's validation bubble only when no `lumen-field-error` already
shows its message, so the same error isn't shown twice.

Validation clears only the errors it added. A message your server rendered in `lumen-field-error`
stays when its valid field loses focus and after a reset; if the field fails a native check, the new
message replaces it. An accepted reset clears the added errors and returns `data-status` to `idle`. A
canceled reset changes neither.

## Breadcrumb trails

Set the `items` property or a JSON `items` attribute to render the ordered trail. The host gains
`role="navigation"` when no role is authored. The first item marked `current`, otherwise the last
item, renders with `aria-current="page"` and no link. Labels are rendered as text. Authored
children remain untouched when no valid items are set and return when items are cleared. An empty
array renders no list, as in the Astro and React adapters.

```html
<lumen-breadcrumb items='[{"label":"Docs","href":"/docs"},{"label":"Breadcrumb"}]'></lumen-breadcrumb>
```

## Context navigation

Use `lumen-context-navigation` below a primary header when links change with a selected platform,
product, or workspace. Mark the stable selector or identity with `slot="context"` and compose the
related links with one independently named navigation menu. Long link sets scroll horizontally.

`lumen-navigation-menu` is a navigation landmark: the host gains `role="navigation"` when no role is
authored, like the `<nav>` the Astro and React adapters render. Don't wrap it in another `<nav>`;
give each menu its own `aria-label` instead.

```html
<lumen-context-navigation>
  <lumen-native-select
    slot="context"
    aria-label="Documentation platform"
    visual-size="sm"
  >
    <option>Web</option>
    <option>Apple</option>
    <option>Android</option>
  </lumen-native-select>
  <lumen-navigation-menu aria-label="Web documentation" variant="unstyled">
    <a href="/docs/web" aria-current="page">Overview</a>
    <a href="/docs/components">Components</a>
    <a href="/docs/web/playground">Playground</a>
  </lumen-navigation-menu>
</lumen-context-navigation>
```

See the [Elements form guide](https://lumen.santi020k.com/docs/forms/elements).

Set `living="play"` on `lumen-icon` and change its `state` attribute between `paused` and `playing`.
Update the control's label at the same time. For a pair of your own, use `living="sun moon"`
and `state="moon"`. See [living icons](../../docs/visual-interactions.md#living-icons).

Use `lumen-icon` for Lucide icons by name across framework adapters.

```html
<lumen-button variant="secondary">
  <lumen-icon name="wand-sparkles" decorative></lumen-icon>
  Generate
</lumen-button>
<lumen-icon name="search" label="Search"></lumen-icon>
```

Use `lumen-scroll-progress` on long reading surfaces. Registration supplies its scroll behavior,
accessible value, and top or bottom positioning. The `tone` attribute accepts `accent`, `success`,
`warning`, `danger` or `ink` (brand is the default); set `--ui-scroll-progress-color` on the host
for any other bar color.

```html
<lumen-scroll-progress
  aria-label="Article reading progress"
  position="top"
></lumen-scroll-progress>
```

## Responsive sidebar

`lumen-sidebar` takes `role="complementary"`, the landmark Astro and React get from `<aside>`, unless
you set another `role`. Name it with `aria-label` or `aria-labelledby` when a page has more than one.

Give `lumen-sidebar` an `id` and `collapse="sheet"` to keep it in the page flow from 48rem and turn
it into an off-canvas native popover below that width. The element adds `popover="auto"` and runs
the shared sidebar controller while connected: the sheet closes after a link inside is followed,
when focus moves outside, and when the viewport grows past 48rem. Escape, outside presses, and focus
return come from the browser.

`lumen-sidebar-trigger` renders a ghost icon `<button>` whose `popovertarget` names the sidebar.
`action` is `toggle` by default, or `close` for a button inside the sheet; `label` names the default
menu icon (`Menu` or `Close menu`). Children replace the icon and its hidden name. Triggers hide from
48rem and in browsers without popover support.

```html
<lumen-app-header sticky>
  <div data-slot="app-header-leading">
    <lumen-sidebar-trigger target="app-nav"></lumen-sidebar-trigger>
  </div>
  <h1>Projects</h1>
</lumen-app-header>

<lumen-sidebar collapse="sheet" id="app-nav">
  <lumen-sidebar-trigger target="app-nav" action="close"></lumen-sidebar-trigger>
  <nav aria-label="Workspace">
    <lumen-sidebar-item current>
      <a data-slot="sidebar-item-link" href="/projects">
        <span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Projects</span></span>
      </a>
    </lumen-sidebar-item>
    <lumen-sidebar-item>
      <a data-slot="sidebar-item-link" href="/settings">
        <span data-slot="sidebar-item-text"><span data-slot="sidebar-item-label">Settings</span></span>
      </a>
    </lumen-sidebar-item>
  </nav>
</lumen-sidebar>
```

## Responsive site header

`lumen-site-header` collapses its navigation and actions behind a menu button below a 40rem header
width. Without `collapse`, they open inline below the brand. Set `collapse="sheet"` to open them in
an off-canvas native popover from the inline-end edge: the element adds `popover="auto"` to the
panel and a close button named by `close-label` (default "Close menu"), moves focus into the sheet,
closes it after a link is followed, when focus moves outside, and when the header widens, and
returns focus to the menu button. Browsers without popover support keep the links inline.

```html
<lumen-site-header collapse="sheet" id="site" nav-label="Main">
  <a data-slot="site-header-brand" href="/">Acme</a>
  <a aria-current="page" href="/">Home</a>
  <a href="/pricing">Pricing</a>
  <lumen-theme-toggle data-slot="site-header-actions"></lumen-theme-toggle>
</lumen-site-header>
```

## Translated pages and install commands in Lumen 7

Pass JSON in the `locales` and `items` attributes. A locale with `href` switches the control
to native links. Set `variant="segmented"` to display all translations.

```html
<lumen-language-toggle value="en" variant="segmented"
  locales='[{"label":"English","value":"en","href":"/en/"},{"label":"Español","value":"es","href":"/es/"}]'>
</lumen-language-toggle>
<lumen-site-header current-path="/docs" items='[{"label":"Learn","children":[{"label":"Docs","href":"/docs"}]}]'>
  <nav data-slot="site-header-collapsed"><a href="/docs">Docs</a></nav>
</lumen-site-header>
<lumen-install-command managers command="@santi020k/lumen-elements"></lumen-install-command>
```

Register `CopyButton` alongside `InstallCommand`. The header publishes its measured height
as `--ui-site-header-offset` on its parent. With `managers`, pass only package names or arguments.
Use `operation="dev"` for development dependencies or `operation="exec"` for a package runner.
The selected manager updates every opted-in command and its copy button on the page.

## Site footer

`lumen-site-footer` lays out a brand column, link groups inside a footer navigation landmark, and a
bottom row. Each `lumen-site-footer-group` generates its heading from `heading` (an `h2` unless you
set `heading-level`) and adopts an authored `ul` or `ol`; bare links are wrapped in list items. A
`data-slot="site-footer-colophon"` child holds the copyright line at the start of the bottom row, so
author the legal part as a container, such as a `div`, when you add both.

```html
<lumen-site-footer>
  <a data-slot="site-footer-brand" href="/">Acme</a>
  <lumen-site-footer-group heading="Product">
    <ul>
      <li><a href="/docs">Docs</a></li>
      <li><a href="/pricing">Pricing</a></li>
    </ul>
  </lumen-site-footer-group>
  <p data-slot="site-footer-colophon">© 2026 Acme</p>
  <div data-slot="site-footer-legal"><a href="/privacy">Privacy</a></div>
</lumen-site-footer>
```

## Site search dialog

For a [static JSON index](../core/README.md#static-site-search), import
`createLumenStaticSearchProvider` from `@santi020k/lumen-elements/components/search-dialog` and use
`createLumenStaticSearchProvider('/search.json')` as the provider below. Create it once so the
loaded index can serve later queries.

`lumen-search-dialog` is a modal site search. Author it empty with an `id`; it renders its own
native `<dialog>`, title, search field, live status, Retry search button, and result list, and
gives the inner dialog the host id plus `-dialog`. `lumen-search-dialog-trigger` opens it by
`target`. Wrap an `<a href>` to your search page in the trigger so the link works without
JavaScript, before the element upgrades, and on a modified click, or set `href` and `label` on the
host. Once the dialog is ready, the link becomes a button with a Ctrl K or ⌘K hint, and Ctrl+K or
Command+K opens the dialog outside text fields.

```html
<lumen-search-dialog-trigger target="site-search"><a href="/search/">Search</a></lumen-search-dialog-trigger>
<lumen-search-dialog id="site-search" title-label="Search the guides"></lumen-search-dialog>
```

Register both elements and set the `search` property to a provider. The granular
`@santi020k/lumen-elements/components/search-dialog` entry exports the define functions, the element
classes, `bindLumenSearchDialog`, and the provider and result types.

```ts
import '@santi020k/lumen-elements/styles/components/search-dialog.css'
import '@santi020k/lumen-elements/styles/components/search-dialog-trigger.css'

import {
  defineLumenSearchDialog,
  defineLumenSearchDialogTrigger,
  LumenSearchDialogElement,
  type LumenSearchResult
} from '@santi020k/lumen-elements/components/search-dialog'

defineLumenSearchDialog()
defineLumenSearchDialogTrigger()

const pages: LumenSearchResult[] = [
  { description: 'Add Lumen to a plain HTML page.', href: '/guides/install/', title: 'Install' },
  { href: '/guides/themes/', title: 'Themes' }
]

const dialog = document.getElementById('site-search')

if (dialog instanceof LumenSearchDialogElement) {
  dialog.search = query => pages.filter(page => page.title.toLowerCase().includes(query.toLowerCase()))
}
```

The provider receives the trimmed query and an `AbortSignal`; a newer query, closing the dialog, or
removing the element aborts it, and late responses are ignored. Pass the signal to `fetch`. Only
http and https result links render, and a thrown error or rejected promise shows Retry search.
Without a `search` property, the host dispatches the cancelable `ui:search-dialog-request` event,
which `bindLumenSearchDialog('site-search', provider)` answers. `title-label`, `field-label`,
`close-label`, `loading-label`, `results-label` (keep `{count}`), `empty-label`, `failure-label`,
and `retry-label` localize the copy; `shortcut="false"` turns off Ctrl+K and Command+K.

## Statistics

Use `variant="default"` for the original neutral surface, `variant="accent"` for a featured metric,
or `variant="glass"` for selective translucency.

Set `tone` to `success`, `warning`, `danger` or `brand` to color the value and icon parts; `default`
keeps ink values and brand icons. Status tones are mixed with ink to keep WCAG AA text contrast on
Stat surfaces, and `--ui-stat-tone-color` overrides the tone color on the root.

```html
<lumen-stat label="Active workspaces" value="1,234" variant="accent">
  <p>Across all production organizations.</p>
</lumen-stat>
```

`label` and `value` create missing `stat-label` and `stat-value` parts as plain text. Attribute
updates change only those generated parts; removing an attribute removes its generated part.
Authored `lumen-stat-label`/`lumen-stat-value` children or matching `data-slot` parts take precedence,
and supporting children retain their identity and event handlers.

`lumen-meter` reads `low`, `high`, and `optimum` like the native `<meter>` the Astro and React
adapters render. `data-state` names the region the value falls in, `optimum`, `suboptimum`, or
`even-less-good`, and the fill takes the brand, warning, or danger color. It updates whenever the
value or a threshold changes.

```html
<lumen-meter aria-label="Storage used" high="450" low="300" max="500" optimum="100" value="412"></lumen-meter>
```

## Data visualization

`lumen-bar-chart` and `lumen-line-chart` share a 640 × 240 SVG coordinate frame. Their `width`
and `height` attributes update the plot when changed. `lumen-range-chart` and `lumen-combo-chart`
accept the same attributes and retain a 640 × 320 default. Finite dimensions below 240 clamp to
240; missing, empty, invalid, or non-finite attributes use the family default. These dimensions
control the plot aspect ratio; CSS still keeps the chart responsive.

The web visualization milestone adds `WaterfallChart` for signed changes and explicit totals, and
`Histogram` for precomputed numeric bins (`frequency="density"` for unequal widths). Line charts
support explicit continuous axes, annotations, optional keyboard/pointer/touch inspection, and
synchronized cursors. Heatmaps show labeled axes, a color legend, and explicit missing cells.
Heatmap JSON is validated as a complete collection: a malformed row rejects the dataset instead
of displaying a partial result. Null and nonfinite numeric measurements remain missing cells.
See the [visualization contracts](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md) and
[interactive web example](https://lumen.santi020k.com/docs/web/data-visualization).

Use `<lumen-histogram bins="...">` and `<lumen-waterfall-chart data="...">` with JSON arrays.
`<lumen-line-chart interactive x-scale="time" sync-group="report">` emits
`ui:chart-cursor-change` with `{ x }`. Set `annotations` to a JSON array.

Set serializable `series` data through the JavaScript property for application data. The JSON
attribute form is useful for static HTML and server output.

```html
<lumen-line-chart
  aria-label="Views by day"
  heading="Website traffic"
  series='[{"id":"views","label":"Views","data":[{"x":"Mon","y":42},{"x":"Tue","y":68}]}]'
></lumen-line-chart>
```

`lumen-sparkline` also accepts comma-separated or JSON `values`. Every data chart includes a
revealable semantic table unless `show-table="false"` is set. `lumen-pie-chart` uses the first
serialized series and defaults to `variant="donut"`.

## Optimized images

When composing `<lumen-image>` with a native `img` child, the image inherits the wrapper's `radius`
and `fit`. Dedicated media frames own their shared corners; see the
[frame styling contract](../../docs/styling-contract.md#frame-borders-and-corners).

Image optimization belongs to the host framework or CDN. Keep its generated `picture`, `srcset`,
and `sizes` output, and put Lumen's `ui-image` class on the final `img`. This works with optimized
markup from Nuxt, SvelteKit, a CMS, an image CDN, or a static build pipeline without sending the
image through a second component.

```html
<picture>
  <source srcset="/team.avif" type="image/avif">
  <source srcset="/team.webp" type="image/webp">
  <img
    alt="Team collaborating around a table"
    class="ui-image"
    decoding="async"
    height="800"
    loading="lazy"
    sizes="(max-width: 768px) 100vw, 50vw"
    src="/team.jpg"
    width="1200"
  >
</picture>
```

Add `ui-image--invert-dark` only to monochrome artwork that needs inversion on dark themes.

Elements emit the same `ui-*` classes and `data-ui-*` attributes as the Astro primitives. Astro
remains the reference package, and the Web Components adapter now carries matching light-DOM
behavior for DataTable, Dialog, Drawer, Sheet, Popover, DropdownMenu, ContextMenu, Tabs, Select,
ThemeBuilder, Toast, Tooltip, forms, Calendar, InputOTP, DateRangePicker, RichTextEditor, Schedule,
Resizable, VirtualList, FileUpload, Tour, Anchor, CopyButton, Progress, Transfer, Mentions,
Cascader, TreeSelect, and SpeedDial: selection, validation, calendar grids, OTP segmentation, date
range syncing, rich text command, context menu, schedule and file drag/drop, anchored tours, scroll
spy, collection transfer, mention insertion, hierarchical selection, speed dial action menus,
resizable pane sizing, theme, and range events, ARIA state, keyboard navigation, Escape/outside
dismissal, focus return/trapping, native form participation, and the document-level toast
controller events.

## Interactive behavior

Internal behavior methods use native JavaScript private members. Public properties, events and
registration APIs retain their existing contracts.

Disclosure keyboard navigation skips hidden or inert regions, invisible controls, and native
disabled controls, including a disabled fieldset. Available controls in a fieldset's first legend
retain their native keyboard behavior; removing `inert` makes a region available again.

Enhanced DatePicker controls mirror native input `aria-invalid`, `aria-describedby`, and
`aria-errormessage` onto the visible trigger, including dynamic changes. Valid updates and
uncanceled form resets clear generated errors while preserving explicit application errors.

`lumen-skeleton` and `lumen-spinner` are decorative (`aria-hidden="true"`) until they have an
`aria-label` or `aria-labelledby`, then they become `role="status"`; explicit `aria-hidden` and
`role` values are kept. `lumen-skeleton` and `lumen-progress` render as blocks. Skeleton
`shape`, `pattern`, `width`, `height`, and `animation` attributes update and reset when changed or removed.
Use `<lumen-skeleton pattern="dots"></lumen-skeleton>` for a dotted fill. Removing the attribute
restores the solid fill.
A `loading` `lumen-button` also sets `aria-busy="true"`.

`lumen-cascader` supports Arrow Up, Arrow Down, Home, and End within each column. Arrow Right
opens a branch and focuses its first available option. Arrow Left returns to the parent column.
Navigation skips disabled controls and hidden or inert options. An `aria-disabled="true"` option
can receive focus, but selection is unavailable. Selecting a leaf updates the label and input,
closes the panel, and returns panel focus to the trigger before emitting `ui:cascader-change`.
Resetting the hidden input’s form restores the input value, label, column visibility, and selected
path captured when the picker connected. A picker without a hidden input follows its enclosing
form. The defaults survive reconnecting the same controls. A canceled reset keeps the current
selection, and resetting emits no selection change.

Mentions keeps suggestion navigation on the textarea through `aria-activedescendant`; suggestion
buttons are excluded from the Tab sequence while Enter and pointer selection still insert a mention.

Select follows the Astro keyboard contract: Space opens the listbox or selects the focused option
unless it continues an active typeahead query, and moving focus outside the field closes the
listbox. The listbox shares the trigger's accessible name. Adding, removing, relabeling, or
disabling native options re-renders the listbox while preserving focus on an available option.
Toggling the native select's `disabled` state updates the trigger.

React and Elements can share a page. React DatePicker, Calendar, and InputOTP render
`data-ui-owner="react"` because React owns their behavior, so the document-wide Elements enhancers
skip them whether elements are registered before or after the React island mounts. Standards-based
`data-ui-*` markup without an owner, and `lumen-*` elements, are enhanced as before.

Registration finds `data-ui-form` forms and `data-ui-context-menu` menus in the document, not inside
your own shadow roots. Pass each root to the enhancer it needs:

```ts
import { defineLumenElements, enhanceLumenContextMenus, enhanceLumenForms } from '@santi020k/lumen-elements/define'

defineLumenElements()

const root = host.attachShadow({ mode: 'open' })

root.append(template.content.cloneNode(true))
enhanceLumenForms(root)
enhanceLumenContextMenus(root)
```

`Field` descriptions and `ErrorSummary` links then find their controls by ID in the same root. A
context menu trigger looks for its menu in its own root first, then in the document. Arrow keys and
outside clicks work in open and closed roots; closing on an outside click needs `defineLumenElements()`.

Registering the elements wires behavior-heavy primitives without a framework runtime. DataTable,
Dialog, Popover, DropdownMenu, ContextMenu, Tabs, Select, ThemeBuilder, Toast, Tooltip, forms,
Calendar, InputOTP, DateRangePicker, RichTextEditor, Schedule, Resizable, and VirtualList track the
Astro runtime's data event, validation, calendar grids, OTP segmentation, date range syncing, rich
text command, context menu, schedule drag/drop, resizable pane sizing, theme export, ARIA,
keyboard, Escape, dismissal, and toast controller semantics while keeping markup declarative and
Declarative-Shadow-DOM friendly.
`<lumen-data-table layout="records">` stacks labelled records while the table is narrower than
48rem. A
`[data-ui-datatable-expand]` button in a record row reveals the `[data-ui-datatable-detail]` row
after it. The detail stays visible until registration and moves with its record during sorting.

For text-only records, provide `columns` and `rows` as element properties or JSON attributes.
Columns accept `key`, `header` (or `label`), `numeric`, `sortable`, `sort: 'number' | 'string'`,
`record: 'title' | 'meta' | 'trailing' | 'actions' | 'wide'` and `secondary`. Without a
`record: 'title'` column, the first non-secondary column without a `record` slot is the title. A `secondary`
column is hidden while a `records` or `condensed` table is narrow; its non-empty values repeat under
the title. Each row maps column keys to scalar values or `{ label, value, sortValue }` cells;
`rowValue`, `value`, or `id` supplies its stable selection identity. Property values take precedence
over attributes. Updating data preserves sorting and selection for retained identities. Invalid
input produces an empty table. Omitting `columns` preserves authored table children, including rich
links, badges, and expandable detail rows.

`layout` accepts `scroll` (default), `records` or `condensed`, and `sticky-header` keeps the header
row visible while the table scrolls within `--ui-table-max-height` (default 32rem). `loading` sets
`aria-busy="true"` on the generated table or on the wrapper for authored children.
It fills a visually hidden `role="status"` with `loading-label` (default
`Loading rows`). The status stays mounted, empty, while idle, so screen readers announce loading
that starts after the table renders. With no rows, a loading table renders `loading-rows` skeleton
rows (default 3, at most 100); otherwise it renders one row with `empty-label` (default
`No records`). Skeleton and empty rows are never selected, sorted or counted.

```html
<lumen-data-table
  layout="records"
  columns='[{"key":"name","header":"Project","sortable":true},{"key":"owner","header":"Owner","secondary":true},{"key":"revenue","header":"Revenue","numeric":true,"record":"trailing"}]'
  rows='[{"id":"lumen","name":"Lumen","owner":"Design","revenue":{"label":"$12,000","sortValue":12000}}]'
></lumen-data-table>
```

Calendar attribute updates preserve the focused day in the owning document after iframe adoption.
Calendar form resets restore the latest configured `value` attribute; interactive date selections
do not replace that reset baseline. Form error summaries can focus associated native controls
outside the form subtree when their `form` attribute names that form.
FileUpload, Tour, Anchor, CopyButton, Progress, ScrollProgress, Transfer, Mentions, Cascader,
TreeSelect, Drawer, Sheet, SpeedDial, Toggle, ToggleGroup, Toolbar, and Menubar also run directly
through their registered custom elements; no Astro runtime or host controller is required.

`lumen-speed-dial` manages `data-state="open" | "closed"` and `aria-expanded` on its owned
`[data-ui-speed-dial-trigger]` and `[data-ui-speed-dial-actions]` controls. Arrow keys on the
trigger open the menu and focus the first or last available action, while Arrow keys, `Home`, and
`End` inside the action list loop across enabled items (retaining `aria-disabled="true"` items in
focus order while suppressing activation). Clicking an enabled action, pressing `Escape`, or
pressing outside closes the menu and restores trigger focus where appropriate.

`<lumen-toggle>` manages standalone pressed state across pointer clicks and `Enter`/`Space`
keyboard activation, dispatching the bubbling, cancelable `ui:toggle-intent` event with
`{ pressed }`. Clicks originating from nested interactive descendants do not toggle the host.
Setting `controlled` or `data-ui-controlled`, or calling `preventDefault()` on the click or
`ui:toggle-intent` event, keeps `aria-pressed` under application control. The `pressed` attribute
synchronizes with `aria-pressed`, and `disabled` reflects `aria-disabled="true"` while preserving
explicit author `aria-disabled` values; either `disabled` or `aria-disabled="true"` suppresses
activation and sets `tabindex="-1"` until re-enabled while preserving authored `tabindex` values.

`<lumen-toggle-group>`, `<lumen-toolbar>`, and `<lumen-menubar>` share focus-only roving `tabindex`
and keyboard focus (`ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown`, `Home`, and `End`, with RTL
horizontal reversal) across their owned toggles, buttons (`<lumen-button>`, `<button>`, and
`[role="button"]`), links (`a[href]`, including links inside `<lumen-link>` and
`<lumen-button-link>`), and menu items (`[role="menuitem"]`) without mutating pressed or expanded
state or emitting activation events. Navigation skips disabled, hidden, and inert items while
keeping `aria-disabled="true"` items in roving focus order, isolates nested roving groups and
`[data-ui-owner]` subtrees, and preserves individual `<lumen-toggle>` and `<lumen-button>`
activation and controlled state.

Rich text controls may provide `data-ui-editor-value` for commands such as `formatBlock` and
`createLink`; editable surfaces emit `ui:editor-change` with both HTML and plain text, support common
formatting shortcuts, and keep toggle controls synchronized through `aria-pressed`.
`lumen-tabs` keeps the selected trigger visible in narrow horizontal lists and emits
`ui:tabs-change`; import `LumenTabsChangeDetail` or `LumenTabsChangeEvent` for its typed detail.

Nested `lumen-tabs` and `lumen-code-tabs` keep independent selection and panel state. Keyboard
navigation skips disabled triggers and stays within the active tab group.

`<lumen-kanban-board>` and `<lumen-kanban-column value="…">` provide the same controlled board
contract. Mark ordinary card items with `data-ui-kanban-item` and put `data-ui-kanban-handle` on a
dedicated button. The board emits the cancellable `ui:kanban-move-request` event for keyboard,
mouse, and touch movement without moving DOM or application data. Use
`<lumen-empty variant="compact">` for column-level empty states.

The board inherits `lang` and accepts `requested-message`, `completed-message` and `failed-message`
attributes with `{column}` and `{item}` placeholders. It announces the request without inferring
persistence. After the host determines an outcome, call
`reportLumenKanbanMoveResult(board, { ...move, status: 'completed' })` or use `'failed'`, importing
the helper from `@santi020k/lumen-core`. It dispatches `ui:kanban-move-result` on that board; nested
boards keep their own feedback. Optional `columnLabel` and `itemLabel` work even after the record
leaves the DOM. Disconnecting cancels pending announcements and removes generated status markup.
See [Kanban feedback](https://github.com/santi020k/lumen/blob/main/docs/kanban.md#keyboard-moves-and-announcements).

```html
<p id="invite">Join the Lumen workspace</p>
<lumen-copy-button target="#invite" toast>Copy invite</lumen-copy-button>
<lumen-progress aria-label="Upload progress" value="40"></lumen-progress>
<lumen-progress aria-label="Files uploaded" value="3" max="5" show-value value-label="3 of 5"></lumen-progress>
```

`show-value` on `lumen-progress` prints the rounded percentage after the bar, or `value-label`
when set, which then also becomes `aria-valuetext`. `lumen-avatar` accepts `size="sm" | "lg"`.
`lumen-badge` accepts `variant="info"`, and `dot` adds a decorative status dot before the label.

```html
<script type="module">
  import { defineLumenElements, LumenToast } from '@santi020k/lumen-elements'

  defineLumenElements()

  LumenToast.create({
    title: 'Saved',
    description: 'Your changes are live.',
    variant: 'success'
  })
</script>

```

You can also use the shared document events: dispatch `ui:toast` to create, `ui:toast-update` to
update, and `ui:toast-dismiss` to dismiss runtime toasts. Toast actions emit `ui:toast-action`
unless an action supplies a custom event name.

Use `<lumen-toast announce="off">` or `LumenToast.create({ title: 'Saved', announce: 'off' })`
when another status region already announces the result. `announce` also accepts `polite` and
`assertive`; omission keeps the variant default. Explicit `aria-live` and `role` attributes on a
static toast take precedence. Toast viewports default to `aria-live="off"`, leaving each toast
responsible for its announcement; an authored live viewport remains an explicit override.

Use `<lumen-error-state>` when a region or page cannot show its primary content. Keep its visible
heading, explanation, optional safe reference, and recovery actions in light DOM, label the region
with `aria-labelledby`, and use the documented `data-slot="error-state-*"` hooks. Lumen presents the
failure; application code owns exception capture, logging, and retry policy. See the repository
[Web Components error-handling guide](https://github.com/santi020k/lumen/blob/main/docs/error-handling.md#web-components) for the complete
light-DOM structure, ARIA ownership, retry boundary, and verification guidance.

`kind="not-found"` styles a missing-page state. The element does not generate copy: author the
heading, description and link home, and put `<lumen-icon name="file-question-mark">` inside a
`data-slot="error-state-icon"` wrapper in the graphic part.

`lumen-anchor` uses the greater of `activation-offset` and the root `scroll-padding-top` plus
heading `scroll-margin-top`, with one CSS pixel of rounding tolerance. It reads live styles for
text resizing and responsive headers, and does not treat a non-scrolling page as the document end.

Activating an ordinary local link moves focus to its destination while preserving native hash
scrolling and history. A heading receives temporary `tabindex="-1"`, removed on blur; authored
tab order is preserved. Canceled clicks, modifier keys, downloads, and other browsing targets
keep their normal behavior. Passive scrolling only updates the current link and never moves focus.

`lumen-pill` wraps long text within its available width. A `.ui-pill__count` child stays together;
plain text labels do not need a wrapper. This reflow behavior is shared by Astro and React `Pill`.

Pass a localized `recoveryLabel` to React `CopyButton`, or `recovery-label` to
`lumen-copy-button`, to offer manual selection when clipboard access fails. The labelled read-only
field retains the complete value after transient feedback resets, selects its text on focus, and
clears after a successful retry. Changing the value, target selector, or recovery label clears stale
recovery. Missing or invalid targets produce error feedback without an empty recovery field.

```html
<lumen-copy-button value="https://lumen.santi020k.com" recovery-label="Select and copy the link">
  Copy link
</lumen-copy-button>
```

Manual recovery renders beside the trigger in DOM order. Use a vertical Lumen `Stack` with
`align="start"` for separate copy actions so a recovery field does not stretch neighboring buttons.

## Disclosure indicators

`Accordion` accepts `icon="chevron" | "plus" | "none"` (default `chevron`), and its items inherit it.
A `Collapsible` with its own `icon` overrides the inherited value. The plus turns into a minus when
the item opens. `variant="hairline"` draws top and bottom rules only, without card chrome or summary
bleed, and hides the indicator circle unless `--ui-disclosure-indicator-display: block` brings it back.

```html
<lumen-accordion icon="plus" variant="hairline">
  <details>
    <summary>Can I change my plan later?</summary>
    <p>Yes. Upgrades apply immediately.</p>
  </details>
</lumen-accordion>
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

Register `Thread` and place `<lumen-thread from="save" to="saved"></lumen-thread>` in a positioned container with both endpoints.
The line follows both controls and pulses on source activation. Keep the result accessible without
the drawing. See [Threads](../../docs/visual-interactions.md#threads) for stroke and motion options.

## Motion

The elements adapter exposes the same motion vocabulary as Astro and React. Use
`lumen-scroll-reveal` for one entrance, `lumen-reveal-group` for a short staggered sequence, and
`lumen-animated-number` for meaningful metric changes. They honor reduced-motion preferences.
`duration` accepts `fast`, `standard`, `slow`, `entrance`, or `scene`; reveals also accept
`animation="curtain"` or `animation="rule"` and `distance="sm" | "md" | "lg"` for slide-up travel.

```html
<lumen-reveal-group animation="slide-up" stagger="80">
  <lumen-card>Plan</lumen-card>
  <lumen-card>Build</lumen-card>
  <lumen-card>Ship</lumen-card>
</lumen-reveal-group>

<lumen-animated-number decimals="1" suffix="%" value="99.8"></lumen-animated-number>
<lumen-animated-number grouping="false" value="2026" variant="odometer"></lumen-animated-number>
```

`lumen-dot-field`, `lumen-dot-surface`, `lumen-dot-veil` and `lumen-dot-shape` draw a lattice of dots,
and `lumen-dot-status` is a loader that settles into a check or a cross. Set `status` and `label`
together to move a surface or a status on. `lumen-dot-image`, `lumen-dot-progress`,
`lumen-dot-globe`, `lumen-dot-flow`, `lumen-dot-chart` and `lumen-dot-wave` draw pictures, amounts,
routes and sound. Lists such as `routes`, `from`, `to`, `data` and `peaks` are properties, and also
JSON attributes. `calm="false"` and `interactive="false"` turn those defaults off. `lumen-motion-toggle` pauses motion on the whole page and saves the choice. See
[dots](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#dots) and
[pause motion](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#pause-motion).

Use `<lumen-dot-text text="Hello" reveal="rise"></lumen-dot-text>` for a short word and
`<lumen-dot-morph label="Diamond" path="M12 1 23 12 12 23 1 12Z"></lumen-dot-morph>` for a
changing mark. Update the `path` and `label` attributes together. Wrap a region in
`lumen-dot-cursor` to trace mouse or pen movements. Touch and reduced motion skip the trail.
The `speed` attribute on `lumen-dot-field` ranges from 0.25 to 2 and defaults to 1.

Use `lumen-dot-typography` for a wrapping heading, `lumen-dot-scramble` for an entrance or `lumen-dot-magnet` for
interactive lettering. Set `text` and size the letters with `--ui-dot-type-size`. Pass the
previous title as `from` to `lumen-dot-page-transition`. Use `lumen-dot-counter` for a number and `lumen-dot-ticker`
for moving text. Wrap a preview in `lumen-dot-reveal` or `lumen-dot-dissolve`. Give each `lumen-dot-poster` a stable
`seed` and point `lumen-dot-reading-progress` at the article ID with `target`. See
[dotted lettering and artwork](../../docs/visual-interactions.md#dotted-lettering-and-artwork).

Try [Dot Studio](https://lumen.santi020k.com/dots) to copy a live example.
For a layered canvas or particle sequence, pass a JSON `config` to `lumen-dot-scene` or `lumen-dot-sequence`.
Use `paused` to freeze the frame or set `position` from 0 to 1 to scrub scenes and layers together.
Remove `position` to resume playback from that point.
The [Dot Studio guide](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#dot-studio-and-particle-animations)
covers geometry, audio levels, signatures, gestures, timelines and keyframes.
Set `data-composition` with `data-config` on `lumen-dot-text` or `lumen-dot-morph` to draw sampled lettering or
marks with the same renderer. On `lumen-dot-drawing`, `data-brush` selects `paint`, `erase` or `auto`.

Use `lumen-dot-spectrum` for a ribbon of color, `lumen-dot-trail` for a path and `lumen-dot-scroll` for changing
outlines. Wrap actions with `lumen-dot-border` or `lumen-dot-burst` and changing content with `lumen-dot-transition`.
`lumen-dot-constellation` groups links or buttons by `data-dot-group`. `lumen-dot-drawing` emits
`ui:dot-drawing-change` with a grid value and SVG path. See
[interactive dots](../../docs/visual-interactions.md#interactive-dots).

Use `<lumen-dot-field pattern="knot"></lumen-dot-field>` for a trefoil, `pattern="orbit"` for a ring or
`pattern="wave"` for a wide section. The default is `lattice`. Give a knot or ring a roughly
square area. With reduced motion the field draws a still frame. Without the runtime it keeps the
CSS lattice.

```html
<lumen-dot-surface status="pending" label="Adding your card"><p>•••• 4242</p></lumen-dot-surface>
<lumen-dot-veil label="the ending"><p>The keeper wrote every letter herself.</p></lumen-dot-veil>
<lumen-dot-progress label="Trip savings" max="1000" pending="80" value="620"></lumen-dot-progress>
<lumen-dot-globe label="Trips" routes='[{"from":"CO","to":"ES","status":"done"}]' selected="CO-ES"></lumen-dot-globe>
<lumen-motion-toggle></lumen-motion-toggle>
```

`lumen-dot-veil` covers a spoiler, an answer or a guest Wi-Fi password until someone asks for it. It
hides content from view and does not protect it, because the page contains it; use
[`lumen-secret-value`](#secret-values) for a value that must not be in the page. `label` completes the
"Show" and "Hide" button, and `show-label` and `hide-label` replace its text. The `open` attribute
follows the button, and `ui:dot-veil-change` reports `detail.open`.

`lumen-split-text` splits its `text` attribute (or initial text content) into masked word or
character spans with one visually hidden accessible copy. Place it inside the heading; `trigger`
accepts `visible` (default), `load`, or `none`, and `offset` continues a stagger across runs.
`max-delay` caps the last item's delay in milliseconds, and `by="line"` staggers each rendered line
as one step, regrouping after resizes.

```html
<h1><lumen-split-text text="Ship calm interfaces" trigger="load"></lumen-split-text></h1>
```

`lumen-parallax` and `lumen-view-progress` follow the scroll position with CSS scroll-driven
animations; the elements only turn their attributes into classes and clamped custom properties.
Both stay static where scroll-driven animations are unsupported, under reduced motion, and inside a
`data-ui-motion="reduce"` ancestor.

`lumen-parallax` moves its direct children with the individual `translate` and `scale` properties
while it crosses the viewport. `from` and `to` (defaults `-6` and `6`) are percentages of each
child's height, clamped to -50–50; `zoom` (1–1.5) keeps an image covering its frame when the boolean
`clip` attribute is set, so use at least 1 + 2 × the largest offset. Reduced motion drops the zoom
with the drift. Wrap a child that already sets `translate`, `scale`, or its own animation.
`lumen-view-progress` runs a registered, non-inherited `--ui-view-progress` number from 0 to 1 on
itself across its `range` (`cover`, `contain`, `entry`, or `exit`); style it through `class` with
`calc()` and make 1 the intended static appearance.

```html
<lumen-parallax clip from="-3" to="3" zoom="1.08">
  <lumen-image>
    <img alt="Team planning around a whiteboard" height="800" src="/team.jpg" width="1200">
  </lumen-image>
</lumen-parallax>

<lumen-view-progress class="arc-sheet" range="entry">
  <h2>Release notes</h2>
</lumen-view-progress>
```

### Elements labels and dialogs

`lumen-input` owns an internal native control. Name that control using `aria-labelledby` pointing
at a visible label, or `aria-label` on the host. A native label's `for` pointing only at the custom
host does not name the internal input. Use the public `lumen-label` for visible label styling.
Do not type a custom host as `HTMLInputElement` or `HTMLButtonElement`; use its exported element
class and runtime narrowing when accessing element-specific methods.

For article reading, `lumen-scroll-progress target-id="article-id"` measures only that content
element. Omit the attribute for document progress. Missing targets retain document progress, and
resize or content reflow refreshes the measurement.

Use `lumen-dialog`, `lumen-drawer`, or `lumen-sheet` as the behavior owner (with matching
`data-ui-dialog-*`, `data-ui-drawer-*`, and `data-ui-sheet-*` trigger and close attributes). Their
public methods are `show(trigger?)` and `close()`, not `showModal()` on the custom host. A sheet
docks to the inline end; `side="start"` docks it to the inline start, and right-to-left pages mirror
both. A native `dialog` child is their documented modal contract. That child is the styled surface:
the component classes, including `layout` and `glass`, apply to it, and the host draws no box of its
own:

```html
<lumen-button data-ui-dialog-trigger="profile-dialog">Edit profile</lumen-button>
<lumen-dialog id="profile-dialog">
  <dialog aria-labelledby="profile-title">
    <h2 id="profile-title">Profile settings</h2>
    <lumen-field>
      <lumen-label id="profile-name-label">Display name</lumen-label>
      <lumen-input aria-labelledby="profile-name-label" value="Ada"></lumen-input>
    </lumen-field>
    <lumen-button data-ui-dialog-close type="button">Cancel</lumen-button>
  </dialog>
</lumen-dialog>
```

Register `Button`, `Dialog` (or `Drawer` / `Sheet`), `Field`, `Input`, and `Label` through
`defineLumenElements` before use. The dialog behavior preserves any `[autofocus]` target before
falling back to the first focusable control, handles Escape and backdrop/outside dismissal, traps
focus, ignores disabled or canceled triggers and close controls, and returns focus to the initial
opener. Keep draft state in the form control or application; closing does not reset it. Do not
replace this behavior with a parallel native-dialog controller.

## DatePicker accessibility

DatePicker uses the positioned `ui-date-picker-field` host shell. It requires authored native input,
control, trigger, and popover children with their `ui-date-picker__native`,
`ui-date-picker__control`, `ui-date-picker__trigger`, and `ui-date-picker__popover` classes. Put
`aria-invalid`, `aria-describedby`, and `aria-errormessage` on the input marked
`data-ui-date-picker-native`. The enhancer mirrors those associations to the visible trigger and
observes later native-input attribute changes. These host attributes are not forwarded.

Calendar presses keep focus on the pressed day or month button, including in Safari, which does
not focus buttons on click, so popover-hosted calendars stay open and keep roving focus. The date
grid resets generic table rules from the user agent and layered app CSS; unlayered app CSS still
wins, so scope global table rules with `:where(table:not(.ui-calendar__grid))` or a cascade layer.

## Glass surfaces

Load `@santi020k/lumen-elements/styles.css` once, register the elements, then use the shared glass
attributes.

```html
<lumen-card glass>Glass card</lumen-card>
<lumen-dialog glass>Glass dialog</lumen-dialog>
<lumen-popover glass>Glass popover</lumen-popover>
<lumen-date-picker glass="subtle"></lumen-date-picker>
<lumen-select glass="strong"></lumen-select>
```

## Consumer composition recipes

See [consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md) for static React icons, responsive
record tables, keyboard-aware native sheets, whole-unit amount fields, adaptive editors, and
asynchronous action states. Each recipe identifies the public primitives and the behavior that
remains owned by the application.

## Exact amount fields

`lumen-amount-field` creates a visible localized input and a named hidden input containing the
complete ASCII decimal string. `ui:amount-change` reports `{ draft, value }`; incomplete drafts
have an undefined value. A host ID `amount` gives its visible input ID `amount-input` for labels.
`min` and `max` are exact ASCII decimal bounds that set native validity; `range-underflow-message`
and `range-overflow-message` localize the messages with `{min}` and `{max}` tokens. An invalid
bound such as `"1,000"` is reported with `reportError` and leaves only that element without
enhancement until a valid bound is set.

```html
<lumen-amount-field name="amount" locale="es-CO" default-value="1234.50"
  aria-label="Amount COP"></lumen-amount-field>
<lumen-amount-field name="deposit" min="1000" max="5000000" required
  aria-label="Deposit"></lumen-amount-field>
```

See [consumer workflows](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#executable-consumer-workflows) for
validation, reset and `auto-scroll` activity feeds.

### Accessible code examples

`<lumen-code variant="block" copy>` enhances its native `pre > code` child with a
copy button. Use `copy-label`, `copied-label`, and `error-label` for clipboard
feedback, and `code-label` to name its keyboard-scrollable source region. The same
labels can be placed on an enclosing `<lumen-code-tabs>`; child labels take
precedence. Copy emits `ui:copy-success` or `ui:copy-error` and announces feedback
in a live region. Set `recovery-label="Select and copy the complete source"` to offer a
visibly labelled read-only field after clipboard failure. It selects on focus without taking
focus automatically. A successful retry, source update, tab change, disabling copy, or disconnect
removes generated recovery UI. Omitting the label keeps feedback-only behavior.

Unwrapped `pre` children receive `tabindex="0"` and region semantics while keeping
authored accessible names. Generated names follow `code-label` updates and the current enclosing code tabs after reconnecting. Changing to `wrap="true"` removes only enhancer-added focus attributes.
Disabling `copy` removes only generated copy controls and cancels pending feedback.
With `wrap="true"`, the component does not add an extra
tab stop. Keep native `pre` and `code` children rather than placing source text in
HTML attributes.

### Virtual list and editor ownership

`VirtualList` displays fixed-height rows with inert spacers that retain the full scroll extent.
Rows stay mounted; use pagination when the initial DOM cost matters. Scrolling, resizing, sizing
changes and direct row changes refresh the window. Focused rows remain available. See the
[fixed-height list contract](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md#fixed-height-virtual-lists).

External rich-text engines should handle the cancelable `ui:editor-command-request` event before
execution and use `ui:editor-command` only for completion notifications. React also supports
`useRichTextEditor({ commandHandler })`. Disable native toolbar state syncing when the external
engine owns it. See the [editor guidance](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md).

## Phone presentation in v4

Phone inputs bundle the same offline flag artwork on every platform. The selected country shows
its flag and calling code inside one continuous input border. Country names remain in the native
picker and its accessible name; flags are supplementary. Unknown flag codes fall back to text.
Since Lumen 7, `lumen-country-flag` and the phone input load each flag on demand, about a kilobyte
per flag, instead of shipping every flag in the element bundle.

Astro and React `PhoneInput` accept `disabled`, `readOnly`, `required`, `errorMessage`,
`showValidationError`, and `inputProps`. Their `id` targets the number input in v4; React also
accepts `inputRef`. Web Components use `disabled`, `readonly`, `required`, `error-message`,
`show-validation-error="false"`, and `input-id`, with native input attributes on the host.
Both controls lock together and validation remains associated with the input.

The `phone-input`, `phone-country`, and `country-flag` styling parts plus `--ui-phone-height`,
`--ui-phone-padding`, and `--ui-phone-country-gap` replace consumer CSS overlays.

Astro and React also export `CountryFlag` (`regionCode`, optional `decorative`) and `PhoneNumber`
(`value: LumenPhoneNumber`, optional `link`). A telephone link is rendered only for a complete
E.164 value. Use the model returned by the phone normalizer; keep domain persistence in your app.
Artwork attribution is shipped with the core package in `PHONE_FLAG_LICENSE.txt`.

When `PhoneInput` is registered, `defineLumenElements` also registers `lumen-country-flag`
(`country`, `decorative`, optional `label`) and `lumen-phone-number` (`country`, `value`, `link`,
optional `locale`) once the phone module loads; `defineLumenPhoneElements` from
`@santi020k/lumen-elements/phone` registers all three at once. The read-only element normalizes its string value before creating a tel link.

## Combobox keyboard behavior

Combobox retains input focus and exposes its active option through `aria-activedescendant`.
Enter commits an active option. Text editing and composition remain native. Escape dismisses one
nested control at a time. See the [shared keyboard contract](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md#combobox-keyboard-behavior)
for dynamic options, controlled inputs and form values.

For select mode, add a hidden `input[data-ui-combobox-value]` that carries the `name` and the chosen
value, and leave the visible input without a name. The element shows the chosen option's label,
writes each choice to the hidden input and dispatches `input` and `change` from it. Typed text
reverts when the list closes, and emptying the text clears the choice.

```html
<lumen-combobox data-mode="select">
  <label class="ui-label" for="country-input">Country</label>
  <input aria-controls="country-options" autocomplete="off" class="ui-input" id="country-input" role="combobox" />
  <input data-ui-combobox-value name="country" type="hidden" value="co" />
  <div class="ui-combobox__list" hidden id="country-options" role="listbox">
    <button data-ui-combobox-option data-value="co" role="option" type="button">Colombia</button>
    <button data-ui-combobox-option data-value="jp" role="option" type="button">Japan</button>
  </div>
</lumen-combobox>
```

Two optional parts work in either mode. A hidden `[data-ui-combobox-clear]` button with the
`ui-combobox__clear` class appears while an editable field has text; it empties the text, or the
choice in select mode, and returns focus to the input. A `[data-ui-combobox-empty]` status after
the list shows its `data-message` in place of the list while a typed query matches no option.

```html
<lumen-combobox>
  <label class="ui-label" for="city-input">City</label>
  <input aria-controls="city-options" class="ui-input" id="city-input" name="city" role="combobox" />
  <lumen-button aria-label="Clear city" class="ui-combobox__clear" data-ui-combobox-clear hidden size="icon" variant="ghost">
    <lumen-icon name="x"></lumen-icon>
  </lumen-button>
  <div class="ui-combobox__list" hidden id="city-options" role="listbox">
    <button data-ui-combobox-option data-value="Bogotá" role="option" type="button">Bogotá</button>
    <button data-ui-combobox-option data-value="Lima" role="option" type="button">Lima</button>
  </div>
  <div class="ui-combobox__empty" data-message="No cities match" data-ui-combobox-empty role="status"></div>
</lumen-combobox>
```

## Editorial and sharing

`lumen-marquee`, `lumen-text-roll`, `lumen-testimonial`, `lumen-testimonial-group`, and
`lumen-share-links` share markup and classes with the Astro and React adapters. Some of them render
other Lumen elements, and defining them also defines those dependencies:
`defineLumenElements(['ShareLinks'])` also registers `lumen-copy-button`, and `TestimonialGroup`
also registers `lumen-testimonial`. With `native-share`, `lumen-share-links` dispatches bubbling
`ui:share-start` and `ui:share-result` events from the host, returning focus to the share button
first if the share sheet left nothing focused; read the outcome with `readLumenShareResult` from
`@santi020k/lumen-core`. Pass `items` to `lumen-marquee` as a JSON string array or
through the `items` property. `lumen-pagination` renders its own page list from `current`, `total`,
and a validated `href-template` containing `{page}`. `lumen-back-to-top` accepts `reveal-after`
and `focus-target`. It is a `role="button"` host in the tab order that activates on click, Enter, and
Space like a native button, so put its label directly inside it rather than nesting a `<button>`.

Without `items`, `lumen-marquee` turns the direct children present at its first render into a
visible list, wrapping non-`<li>` children in a list item, plus an `aria-hidden`, `inert` clone with
`id` attributes removed. The first non-empty set of children is kept across rebuilds and
reconnection; children added after connection, as when the element is defined before parsing, are
picked up until then. `decorative` defaults to true for `items` and false for children, so always
set `label` with children; `decorative` with children hides the whole track. The `direction`
attribute adds `up` and `down`; `gap` (`sm`, `md`, `lg`, `xl`), `fade` and `duration` (seconds,
clamped to 2–600, overriding `speed`) are attributes too. Focus inside the loop pauses it.
`velocity="boost"` speeds the loop up with page scroll speed, and `velocity="follow"` also reverses
it while scrolling up.

```html
<lumen-marquee label="Partner organizations" fade gap="sm">
  <a href="/partners/north">North Studio</a>
  <a href="/partners/harbor">Harbor Labs</a>
</lumen-marquee>
```

## Content flow

Stack and Grid own sibling spacing. Their gap accepts `related`, `group` (default) and `section`,
or canonical `none`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl` sizes. Card owns the inset and gap
between its visible parts; use `density="compact"`, `"comfortable"` (default) or `"spacious"`.
Elements uses the same names as attributes. Use a nested Stack for CardContent groups and Field
for label/control/feedback. See [content flow](https://github.com/santi020k/lumen/blob/main/docs/content-flow.md) and the
[v4 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-to-lumen.md) for ownership and changed explicit gaps.

### Reading and complete compositions

Prose and Typography trim outer child margins and separate headings from preceding text.
Give one-off text a type role with `variant`, from `display` to `micro`:
`<lumen-typography variant="headline"><h1>Plan</h1></lumen-typography>` sizes the heading the outline needs. Use `gap="page"` between page bands such as a hero and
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

Forms validate native controls associated through the `form` attribute even outside the form tree.
Timed toasts retain their remaining duration until both pointer hover and keyboard focus leave.

### Compound dialog tasks

Register `DialogHeader`, `DialogTitle`, `DialogBody`, `DialogFooter`, and
`DialogClose` with `Dialog`. Keep the body directly inside the dialog host for
independent scrolling. Use a native heading inside the title host and a native
button inside the close host; their semantics and disabled behavior remain native.
Associate the heading id with the dialog's `aria-labelledby`.

```html
<lumen-dialog aria-labelledby="record-title">
  <lumen-dialog-header>
    <lumen-dialog-title><h2 id="record-title">Edit record</h2></lumen-dialog-title>
  </lumen-dialog-header>
  <lumen-dialog-body><form id="record-form"><label>Name <input name="name"></label></form></lumen-dialog-body>
  <lumen-dialog-footer>
    <lumen-dialog-close><button type="button">Cancel</button></lumen-dialog-close>
    <button type="submit" form="record-form">Save</button>
  </lumen-dialog-footer>
</lumen-dialog>
```

A cancelled click or disabled native button does not dismiss the dialog. Nested
close actions only dismiss their own dialog. A slotted native `dialog` dismisses only when
a pointer press starts and ends on its backdrop; interior padding and drags out of the dialog
preserve the task. Alert dialogs require an explicit dismissal action. `lumen-file-upload` accepts
`selected-files-label` containing `{count}` for localized multiple-file feedback.

### Dialog forms

Register `DialogForm` and `ErrorSummary` with the dialog parts to run a form inside
`lumen-dialog` or `lumen-alert-dialog`. Put a native `<form data-ui-form>` inside
`lumen-dialog-form`, and put both inside the native `dialog`. The host adds the `ui-form` and
`ui-dialog-form` classes, `data-slot`, and `data-ui-dialog-form` to the form and runs its behavior.

```html
<lumen-dialog id="rename-dialog">
  <dialog aria-labelledby="rename-title">
    <lumen-dialog-form failure-message="The project was not renamed. Try again.">
      <form data-ui-form id="rename-form" method="dialog">
        <lumen-dialog-header>
          <lumen-dialog-title><h2 id="rename-title">Rename project</h2></lumen-dialog-title>
        </lumen-dialog-header>
        <lumen-dialog-body>
          <lumen-error-summary hidden aria-labelledby="rename-errors-heading">
            <h2 id="rename-errors-heading">Check these fields</h2>
            <ul></ul>
          </lumen-error-summary>
          <lumen-field>
            <lumen-label id="project-name-label">Project name</lumen-label>
            <lumen-input aria-labelledby="project-name-label" id="project-name" name="name" required></lumen-input>
            <lumen-field-error hidden></lumen-field-error>
          </lumen-field>
        </lumen-dialog-body>
        <lumen-dialog-footer>
          <lumen-dialog-close><button type="button">Cancel</button></lumen-dialog-close>
          <lumen-button type="submit">Rename</lumen-button>
        </lumen-dialog-footer>
      </form>
    </lumen-dialog-form>
  </dialog>
</lumen-dialog>
```

```js
document.getElementById('rename-form').addEventListener('ui:dialog-form-submit', event => {
  // Resolve with field or form errors, or undefined to close the dialog.
  event.detail.waitUntil(renameProject(event.detail.values))
})
```

- On submit, invalid fields fill the error summary, and focus moves to the first one.
- A valid submit dispatches the cancelable `ui:dialog-form-submit` event with `form`, `submitter`,
  `values`, and `waitUntil(promise)`. Call `waitUntil` before the listener returns. If no listener
  calls it, the form submits natively; `preventDefault()` cancels that.
- While the promise is pending, Escape, outside presses, and close actions can't close the dialog.
  The native dialog has `data-dismiss-locked`, close buttons are disabled, and submit buttons show
  loading.
- Resolved errors fill the summary and focus the first error that has a `controlId`. A field error
  also marks its control `aria-invalid` and shows in the field's error until the field validates
  again. A rejection shows the `failure-message` text and keeps every value. Success closes the dialog and returns
  focus to the opener. Closing the dialog clears the errors.

### Rich description rows

Register `Descriptions`, `DescriptionItem`, `DescriptionTerm`, and `DescriptionDetail`
to compose rich values. The item, term, and detail hosts expose `group`, `term`, and
`definition` roles respectively. Use a labeled group for the overall collection and
associate the detail with its term when the relationship needs an explicit label.
These custom hosts provide ARIA semantics; they are not native `dl`, `dt`, or `dd` tags.

```html
<lumen-descriptions role="group" aria-label="Record details">
  <lumen-description-item>
    <lumen-description-term id="status-label">Status</lumen-description-term>
    <lumen-description-detail aria-labelledby="status-label"><strong>Active</strong></lumen-description-detail>
  </lumen-description-item>
</lumen-descriptions>
```

For native definition-list markup, place a complete native `dl` with `div`, `dt`,
and `dd` children inside `lumen-descriptions` instead of nesting custom hosts inside the `dl`.

### Stepper progress

`lumen-stepper` is a generic element: it applies the shared `ui-stepper` presentation class and
`ui-stepper--vertical` for `orientation="vertical"`, but owns no step generation or current-step
behavior. Provide the complete step markup as light-DOM children:

```html
<lumen-stepper role="list" aria-label="Setup steps">
  <div class="ui-stepper__step" data-state="complete" role="listitem">
    <span class="ui-stepper__marker">1</span>
    <span class="ui-stepper__content"><span class="ui-stepper__title">Account</span></span>
  </div>
  <div aria-current="step" class="ui-stepper__step" data-state="current" role="listitem">
    <span class="ui-stepper__marker">2</span>
    <span class="ui-stepper__content"><span class="ui-stepper__title">Workspace</span></span>
  </div>
</lumen-stepper>
```

Each step is a native `div` with `role="listitem"`, `class="ui-stepper__step"`, and
`data-state="complete" | "current" | "upcoming"`. Give the current step `aria-current="step"`. Each
step holds a `ui-stepper__marker` span and a `ui-stepper__content` span containing a
`ui-stepper__title` span and an optional `ui-stepper__description` span.

## Attachment composition

Use `AttachmentList` to group native `li` children and `AttachmentPreview` for browser-owned images
with localized loading, error, and unsupported-file states. Compose independent actions rather
than nesting controls inside a linked Attachment. The application retains file validation,
authorization, persistence, and object URL cleanup. See the
[attachment composition recipe](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#attachment-previews-and-file-lists)
for adapter props, slots, child contracts, retry identity, and safe state events.

## Inline editing

`lumen-inline-edit` shows one value as text with an Edit button and swaps them for a labelled field
with Save and Cancel in the same place. Register it with `defineLumenElements(['InlineEdit'])`. The
element renders its own parts, so leave it empty. Save trims the text and checks the field's native
constraints, then dispatches the cancelable, bubbling `ui:inline-edit-change` event with
`{ name, previousValue, value, revert }`. Call `preventDefault()` to keep the editor open, or
`event.detail.revert()` to restore the previous value after a failed request. Persistence stays in
your application.

```html
<lumen-inline-edit
  id="project-name"
  label="Project name"
  name="projectName"
  value="Atlas"
  required
  maxlength="80"
></lumen-inline-edit>
<script type="module">
  const takenNames = new Set(['Archive'])

  const saveField = async (name, value) => {
    const response = await fetch('/api/project', {
      body: JSON.stringify({ [name]: value }),
      headers: { 'content-type': 'application/json' },
      method: 'PATCH'
    })

    if (!response.ok) throw new Error(`Save failed with ${response.status}`)
  }

  document.querySelector('#project-name').addEventListener('ui:inline-edit-change', event => {
    const { name, revert, value } = event.detail

    // Keep the editor open for a value the page can reject right away.
    if (takenNames.has(value)) {
      event.preventDefault()

      return
    }

    // The editor already closed with the new value; restore the previous one if the request fails.
    saveField(name, value).catch(revert)
  })
</script>
```

`label` names the field, the Edit button, and the saved announcement. `name`, `required`,
`maxlength`, `pattern`, and `placeholder` go to the native field, and the placeholder also shows,
muted, while the value is empty. `multiline` edits with a textarea, where Enter adds a line and
Control or Command with Enter saves; `heading-level` (1-6) renders the value as a heading. Escape or
Cancel restores the value and returns focus to Edit. `edit-label` (default `Edit {label}`),
`save-label`, `cancel-label`, and `saved-label` (default `{label} saved.`) localize the text, with
`{label}` replaced by the label. A `data-error-*` attribute such as `data-error-required` replaces
the browser's validation message.

The `value` property returns the committed value. Setting the `value` attribute or property
replaces it without an event, even with the same text, so either one can also undo a save; the
element never writes a user's save back to the attribute. `open()` and `cancel()` drive the editor.

## Seat maps

`lumen-seat-map` picks seats or shows how full a place is. Pass the seats as the `sections` or `rows`
property, as the same data in a JSON attribute, or as a text `plan` with one line per row: `o` is free,
`x` taken, `h` held, `#` blocked, `w` a wheelchair place, and a space is an aisle. `layout` is `rows`,
`arc`, `cabin`, or `tables`, where each section is one round table.

```html
<form method="post">
  <lumen-seat-map id="seats" label="Choose your seats" name="seats" layout="cabin" max="4"></lumen-seat-map>
</form>

<script type="module">
  import { createLumenSeatRows } from '@santi020k/lumen-core'

  const map = document.querySelector('#seats')
  const plane = { pattern: 'ABC DEF', rows: 20, spaceBefore: [12] }

  map.rows = createLumenSeatRows({ ...plane, taken: ['3A', '3B'] })

  map.addEventListener('ui:seat-map-change', event => {
    console.log(event.detail.selected)
  })

  // Later, when someone else takes a seat: the free choices, the focus and the scroll position stay.
  map.rows = createLumenSeatRows({ ...plane, taken: ['3A', '3B', '4C'] })
</script>
```

The seats are native checkboxes in the light DOM, so they submit with the form around the element.
`value` reads and sets the selected ids without an event, and `default-value='["12A"]'` is what a form
reset returns to. `tiers`, `labels`, and `capacity` are also properties or JSON attributes. `stage` takes
text or `false`; `size` is `sm`, `md`, or `lg`; `required` and `disabled` work as on a form control; and
`show-key="false"` and `show-summary="false"` hide those parts. With `read-only` or a `capacity` such as
`{ total: 80, taken: 52 }`, the map is a figure without controls.

## Secret values

`lumen-secret-value` masks a credential, key, or PIN until the user reveals it. Register it with
`defineLumenElements(['SecretValue'])`, which also registers the `lumen-copy-button` it composes.
Answer the cancelable `ui:secret-value-request` event by calling `event.detail.respondWith()`
synchronously with a string or a Promise; `preventDefault()` cancels the reveal.

```html
<lumen-secret-value id="api-key" label="API key" auto-hide-after="30000"></lumen-secret-value>
<script type="module">
  // Reject failures so the retryable alert appears instead of revealing an error body.
  const loadKey = async () => {
    const response = await fetch('/api/key')

    if (!response.ok) throw new Error(`Key request failed with ${response.status}`)

    return response.text()
  }

  document.querySelector('#api-key').addEventListener('ui:secret-value-request', event => {
    event.detail.respondWith(loadKey())
  })
</script>
```

An authored `<template data-slot="secret-value-source">` child supplies a value without a request,
but its content is present in page source. Hidden values leave the DOM and accessibility tree;
`cache-on-hide`, `mask`, `mask-length`, `copy="false"`, and `show-label`/`hide-label` with the
other `*-label` attributes configure the element. `dots` draws the mask as loose dots, as wide as
`mask` or `mask-length` makes it. `ui:secret-value-change` reports
`{ state }` and never includes the value. The element also exposes `reveal()` and `hide()`.

### Chart datum actions

All seven data charts accept the opt-in `drilldown` attribute. Each plotted observation gains a
pointer target and a matching native button under an accessible disclosure, even with
`show-table="false"`. Listen for the bubbling, composed `ui:chart-datum-activate` event on the chart
host; its validated `LumenChartDatumActivationDetail` contains original data identities and values.
Missing measurements and invalid ranges have no actions; pie charts expose only positive slices.

```html
<lumen-bar-chart drilldown explore-data-label="Explore chart data"
  datum-action-prefix="Open details: " show-table="false"></lumen-bar-chart>
```

Use the `explore-data-label` and `datum-action-prefix` attributes for localized text, or assign a
`datumActionFormatter(context)` property for a contextual label formatter. The exported
`LumenChartDatumActionsElement` type describes this host property contract. Updating series, data,
or labels preserves the open disclosure and restores focus to the same available action. Chart
hosts own their controller lifecycle across disconnect/reconnect; mixed Astro pages leave these
hosts to Elements. Application code owns navigation, requests, and filtering.

## Dashboard composition

`FilterBar` groups host-owned filtering controls, active criteria, reset actions, and a polite
result announcement. `ChangeSummary` presents explicit before/after values and application-owned
changed state. Neither component owns requests, persistence, parsing, or financial policy.

ScatterChart supports independent X/Y formatting, explicit domains, logarithmic positive X values,
and labeled reference lines/regions. See [consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md)
for dashboard tables, freshness, import review, activity inbox, and persistent Kanban patterns.

### Actual-versus-target charts

`lumen-bullet-chart` compares a nullable actual `value` with a finite `target` and optional
labeled `ranges`. A strong actual bar, target marker, readable value labels, and expandable exact
data work together. Domains include zero and all measurements; invalid inputs fail closed.
Null values stay distinct from zero. See the [chart guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#actual-values-and-targets)
for the input, localization, and domain contracts.

### Rankings and paired comparisons

Use `LollipopChart` for zero-based rankings and `DumbbellChart` for paired measurements (native
`LumenLollipopChart` and `LumenDumbbellChart`). Supply ordered comparison data with `id`, `label`,
nullable `value`, optional nullable `reference`, and optional `tone`. Both charts preserve missing
values and expose exact data. Set `value-label` to name the current measurement and `reference-label`
to name the paired measurement; `summary` supplies an escaped accessible interpretation that remains
available when `show-table="false"`. See the [shared visualization contract](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#rankings-and-paired-comparisons).

### Calendar activity, ordered stages and distributions

`CalendarHeatmap`, `FunnelChart`, and `BoxPlot` share validated geometry with every Lumen adapter.
CalendarHeatmap takes date-only UTC `startDate`/`endDate`, nullable `{ date, value }` data and optional
`weekStartsOn` (0 for Sunday or 1 for Monday). It fills omitted dates as missing, keeps zero distinct,
and limits the inclusive range to 3,660 days. `weekdayLabels` always indexes Sunday through Saturday;
`dateFormatter` customizes readable dates without changing their identity. The axis names each month
once in the element's own `lang` attribute (English by default), for example `lang="es"`.

FunnelChart takes ordered `{ id, label, value, tone? }` stages with nonnegative nullable values.
Stages retain the supplied order, including increasing values; the chart derives no conversion rates.
BoxPlot takes precomputed `{ id, label, min, q1, median, q3, max, outliers?, tone? }` statistics.
Statistics must be ordered and finite, or all five must be null for a missing row. Explicit domains
must contain all observations and outliers. `statisticLabels` localizes the six statistic names.

All three accept `valueFormatter`, chart `labels`, `summary`, and `show-table` (default true).
Exact data and missing measurements remain readable; invalid input fails closed instead of dropping
observations or clipping the domain. Prefer retaining the data table for complete visual inspection.

Register `CalendarHeatmap`, `FunnelChart`, and `BoxPlot` through `defineLumenElements`, or through
`defineLumenChartElements` from `@santi020k/lumen-elements/charts` before assigning properties.
Use `<lumen-calendar-heatmap start-date="2026-01-01" end-date="2026-01-31">`,
`<lumen-funnel-chart>`, and `<lumen-box-plot>`. Assign typed `data`, `labels`, `valueFormatter`,
`dateFormatter`/`weekdayLabels` (calendar), and `statisticLabels` (box) properties, or supply JSON
`data` attributes. Calendar supports `week-starts-on` and JSON `weekday-labels`; domains use
`domain-min`/`domain-max`. Box statistic attributes are `min-label`, `q1-label`, `median-label`,
`q3-label`, `max-label`, and `outliers-label`. `show-table="false"` hides exact-data disclosure;
provide an application-owned summary when additional interpretation is useful.

## Combobox lifecycle

`lumen-combobox` enhances its input and listbox when both are available. Children can arrive after
connection or be replaced by an application renderer. Disconnecting the host releases listeners
and observers; reconnecting binds the current children.

Decoded chart annotations ignore invalid supplied axes; omitted axes use the shared `y` default.

React hosts can assign `type` on scalar input elements before or after connection. The input
reflects that property to its native control without clearing the value. Register elements once
at the app boundary and handle their bubbling native input events.

`lumen-button` activates with Enter or a Space release. Canceled Enter events, canceled Space
keydown events before the host handles them, and canceled Space releases suppress activation. The
host consumes Space keydown to prevent scrolling; cancel its key release or click to suppress activation
from an ancestor after that keydown has been consumed. It blocks
disabled/loading activation, including direct clicks. Blocking flags expose `aria-disabled`;
removing them restores any prior application-supplied ARIA value. Native nested controls retain
their own keyboard path.

Set `type="submit"` to submit the containing form, or use `form="form-id"` for an external
form owner. Submission respects canceled click events, native constraint validation, and disabled
fieldset ancestors (including the first legend exception). The native submitter carries `name`, `value`, and the
`formaction`, `formenctype`, `formmethod`, `formnovalidate`, and `formtarget` overrides. Nested
native submit buttons keep their own submission without triggering a second one. Omitting `type`
or using `type="button"` keeps an ordinary action button.
`SubmitEvent.submitter` is a temporary native button, not the custom-element host. Capture
`new FormData(form, event.submitter)` synchronously in the submit handler when the submitter's
name and value are needed; its attributes remain readable after that native button is removed.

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

```html
<lumen-device-frame device="android" tone="light">
  <iframe src="/demo" title="Mobile application demo" loading="lazy"></iframe>
</lumen-device-frame>
```

Register with `defineLumenElements(['DeviceFrame'])` or `defineLumenDeviceFrame()` from
`@santi020k/lumen-elements/components/device-frame`. Use `screen-width`, `screen-height`, and
`scroll="false"` attributes. The element preserves the initial child nodes inside its screen;
append later content to `.ui-device-frame__screen`.

## Visual interactions and product blocks

Add `liquid` to `lumen-button`, `lumen-tabs`, `lumen-progress` or `lumen-dot-transition` for
press waves, a stretching selection underline, a rising water level or a flowing reveal.
Remove the attribute or set `liquid="false"` to turn the effect off.
[Try the four effects](https://lumen.santi020k.com/docs/motion-playground#liquid).

See [visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md) for keyed motion, semantic effects,
chart continuity, AI surfaces, optional SDK integrations, and the four installable product recipes.

## Reasoning, message actions, and prompt suggestions

`lumen-reasoning`, `lumen-message-actions`, and `lumen-prompt-suggestions` render the Astro and
React markup and run the shared Core bindings. Register them with
`defineLumenElements(['Reasoning', 'MessageActions', 'PromptSuggestions'])`; MessageActions also
registers the `lumen-copy-button` it composes. Localize every label in the application.

- `lumen-reasoning` renders a native `<details class="ui-reasoning">` from `label`, `status`
  (default `complete`), `collapse-on-complete`, and `open`. It opens while `status="streaming"` and
  closes once when streaming ends, unless `collapse-on-complete="false"`; a person's own toggle
  always wins, and the host `open` attribute follows the disclosure. Children become the content,
  which is `aria-live="off"` and `aria-busy` while streaming.
- `lumen-message-actions` needs `message-id`. `copy-value` adds the copy action (`copy-label`,
  `copied-label`, `copy-error-label`), `retry` adds retry (`retry-label`), and
  `show-feedback="false"` removes the rating pair (`positive-label`, `negative-label`). `disabled`
  turns off retry and rating but keeps copy. Retry dispatches `ui:message-retry` with
  `{ messageId }`. A rating dispatches the cancelable `ui:message-feedback` with
  `{ messageId, value }`, and pressing the current rating sends `value: null`. Uncanceled, the
  element records the rating; to own it, cancel the event and set the `feedback` attribute or
  property. Children follow the built-in actions.
- `lumen-prompt-suggestions` takes `suggestions` as a JSON array of `{ label, value? }` objects or
  through the `suggestions` property, and drops entries without a label. Choosing one dispatches
  the cancelable `ui:prompt-suggestion` with `{ value }`. Unless it is canceled, a `target` holding
  the id of a `lumen-prompt-composer`, its form, or its textarea is filled, and `submit-on-select`
  sends it. The group is hidden while it has no suggestions and no children.

```html
<lumen-reasoning label="Thought for 12 seconds">
  <p>The order shipped on Monday, so the refund window is still open.</p>
</lumen-reasoning>
<lumen-message-actions message-id="m1" copy-value="Your refund is on its way." retry>
</lumen-message-actions>
<lumen-prompt-composer id="composer"></lumen-prompt-composer>
<lumen-prompt-suggestions target="composer"
  suggestions='[{"label":"Summarize","value":"Summarize this thread"},{"label":"Draft a reply"}]'>
</lumen-prompt-suggestions>
```

## World map

WorldMap supports highlighted countries, location markers, dotted or solid styles, country selection,
and theme customization. `routes` draws planned and done trips between countries or coordinates.
`animated="assemble"` gathers a dotted map from loose dots and moves the dots of planned routes. Use `initialView="highlighted"` (Elements: `initial-view`) to start with a
regional view. Zoom toward the cursor with Ctrl/Cmd-scroll, or fit highlighted countries using the
map controls. Import geography explicitly from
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

## Tailwind CSS v4 complement

Tailwind is optional. For utility-based customization, load these imports once in your global CSS:

```css
@import "@santi020k/lumen-elements/layers.css";
@import "tailwindcss";
@import "@santi020k/lumen-elements/styles.css";
@import "@santi020k/lumen-elements/tailwind.css";
```

The optional `tailwind.css` bridge (Lumen 4.3+) maps semantic colors to utilities such as
`bg-surface`, `text-ink`, and `border-line`. Inline aliases follow root and nested Lumen themes.
Use component props for behavior and utilities for local presentation. The standalone stylesheet
does not require Tailwind. See the [Tailwind guide](https://lumen.santi020k.com/docs/web/tailwind)
for framework examples, source detection, and Preflight choices.

## Reveal visibility safety

`ScrollReveal` and `RevealGroup` preserve explicit thresholds (clamped to 0–1; the default is 0.15).
An intersecting element waits until that ratio is reached. If its size or a clipping ancestor makes
the threshold unreachable, it stays visible without animation. Resizing and enlarged text are
rechecked. Keyboard focus within a reveal and reduced motion bypass decorative hiding immediately.
A pointer press that focuses a control inside a reveal keeps the entrance running instead, so the
control stays under the pointer and the click lands; the reveal then stays shown.
Content stays readable without JavaScript; navigation, unmount, and disconnection clean up observers.

Use `defineLumenInput` from `@santi020k/lumen-elements/components/input` for a standalone
form input. It shares its constructor with the full catalog. See the [Elements quick start](https://lumen.santi020k.com/docs/frameworks/elements).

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

## Hydrating tables with a scroll cue

When a framework owns the table DOM, **enable `scroll-cue` after hydration**. If an earlier
island has already registered `lumen-table`, a cue enabled on the server can fill the message
before React hydrates it. React then replaces the table and can lose the visitor's focus.

Reserve both direct children in the server markup. Keep the message placeholder empty and put
the table in the viewport. Render the host's default class and slot so both the unregistered
and already registered element match the first client render.

```html
<lumen-table class="ui-table-wrap" data-slot="table" aria-label="Invoices">
  <div data-scroll-cue-message hidden></div>
  <div data-scroll-cue-viewport>
    <table><tbody><tr><td>Invoice 17</td></tr></tbody></table>
  </div>
</lumen-table>
```

For example, in React, set `ref={tableRef}` on the host and enable the cue in an effect.

```tsx
import { defineLumenElements } from '@santi020k/lumen-elements'
import { useEffect, useRef } from 'react'

function useTableCue() {
  const tableRef = useRef<HTMLElement>(null)

  useEffect(() => {
    defineLumenElements(['Table'])
    const host = tableRef.current
    host?.setAttribute('scroll-cue', '')
    return () => {
      host?.removeAttribute('scroll-cue')
    }
  }, [])

  return tableRef
}
```

Call `const tableRef = useTableCue()` in the component. The controller moves the accessible
name to the focusable viewport while the cue is active. It adds the scroll instructions to
`aria-describedby` only when the table overflows. Keep row updates inside the same viewport.

For standalone HTML, set `scroll-cue` directly on `lumen-table`. The element can create both
wrappers around a direct table child.

## Anchored table row labels

Set `stickyFirstColumn` on `Table` in Astro/React or `sticky-first-column="true"` on
`<lumen-table>` to keep the first cell of each row visible during horizontal scrolling.
Use `th scope="row"` for row identifiers and label the scroll region with `aria-label` or
`aria-labelledby`, `role="region"`, and `tabindex="0"` (`tabIndex` in React). Astro's
`scrollCue` option supplies the keyboard region and an overflow-only hint automatically.

On `<lumen-table>`, `scroll-cue` (or `scroll-cue="Custom label"`) does the same for the `scroll` and
`condensed` layouts. The element renders the hint, then moves its children, unchanged, into a
generated scroll viewport with the table classes. The `role`, `tabindex`, `aria-label`,
`aria-labelledby` and `aria-describedby` set on the host move to that viewport, which defaults to
`role="region"`, `tabindex="0"` and the name `Table`. The hint appears only while the table
overflows. Because the children move, give a `scroll-cue` table static children: a framework that
keeps rendering into the host would look for them in the wrong place. Render the table inside the
host once, or use the framework's own Table adapter. `<lumen-table>` also accepts
`layout="condensed"` and `sticky-header`.

The first column follows writing direction, including RTL. It returns to normal flow in
containers narrower than 12rem, in records layouts, and when printing, so enlarged text and
printed data retain the available width. Keep column widths suitable for the content; avoid
pinning an unusually wide description column.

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

`lumen-checkbox-card` and `lumen-radio-card` style a native label/input composition. Register
them with `defineLumenElements(['CheckboxCard', 'RadioCard'])` or the individual
`defineLumenCheckboxCard` / `defineLumenRadioCard` exports. Import the matching
`styles/components/checkbox-card.css` or `styles/components/radio-card.css` alongside the
foundation stylesheet, or use the full stylesheet.

```html
<fieldset>
  <legend>Workspace</legend>
  <lumen-radio-card variant="soft">
    <label>
      <input type="radio" name="workspace" value="personal" checked
        aria-labelledby="personal-title" aria-describedby="personal-description">
      <span data-slot="selection-card-content">
        <span data-slot="selection-card-label" id="personal-title">Personal</span>
        <span data-slot="selection-card-description" id="personal-description">For your own projects.</span>
        <span data-slot="selection-card-addon">One member</span>
      </span>
    </label>
  </lumen-radio-card>
</fieldset>
```

Keep one direct `label` containing one native `input` as shown. Use `type="checkbox"` for
`lumen-checkbox-card`; related radio choices share a `name` inside a labelled fieldset.
State, `disabled`, `required`, `form` and ARIA attributes belong on the native input, not the
custom-element host. Set `aria-invalid="true"` and an associated error description for errors.
The host accepts `variant="outline"` (default) or `variant="soft"`. An optional decorative
`span data-slot="selection-card-icon" aria-hidden="true"` goes between the input and content.
Keep label contents non-interactive. The original native input remains the form control;
registration does not clone it or maintain a second checked state.

## Button prominence and tone

Use `variant="soft"` for a tinted action, `dashed` to invite additions, or `raised` for a solid
button whose lower edge flattens on press. Add `shape="pill"` for rounded ends.

On hover or keyboard focus, `wave` fills an outline and `iris` reveals the surface underneath.
Three more variants play once per interaction when motion is enabled.

- `orbit` moves a gradient around the border.
- `shine` sweeps a diagonal highlight across a solid fill.
- `launch` slides the final Lumen Icon out and back in. Place the icon after the label.

To mix these effects with any variant, add the `orbit`, `shine` and `launch` boolean attributes
to `<lumen-button>`. Each one is off by default and adds only its `ui-button--effect-*` class.
Removing an attribute or setting it to `"false"` turns that effect off. They combine with each
other, `tone`, `shape` and `liquid`. For a rolling label, put a `lumen-text-roll` inside the
button.

```html
<lumen-button launch orbit shine variant="outline">
  <lumen-text-roll text="Get started"></lumen-text-roll>
  <lumen-icon decorative name="arrow-right"></lumen-icon>
</lumen-button>
```

Button accepts optional `tone="danger"` or `tone="success"` independently of `variant`.
Use `variant="ghost"` for a quiet action, `outline` or `secondary` for supporting actions,
and the default variant for the primary action. Tone changes color only; keep explicit action
labels and confirmation behavior in the application. In Elements, use the `tone` attribute on
`<lumen-button>`; changing or removing it updates the treatment.

Omitting tone uses the selected theme’s treatment. Default Lumen 6 uses a tinted `destructive`
variant; named themes can retain a filled treatment. Explicit tone takes precedence over the
variant’s semantic color. The API is unchanged; replace
`variant="destructive"` with `variant="ghost" tone="danger"` only when a quiet action is intended.

For a call to action that navigates, wrap one native `<a href>` in `lumen-button-link`. The host
renders no box of its own and gives the link the classes Astro and React `ButtonLink` render, so the
link keeps native navigation, focus, and context menus. `variant` is `primary` by default, or
`secondary`, `outline`, `ghost`, `inline`, or `unstyled`; unknown values render as `primary`.
`shape="icon"` makes a square icon link, so give the link an accessible name. Links added after the
host connects are styled too, and classes written on the link are kept.

```html
<lumen-button-link><a href="/get-started">Get started</a></lumen-button-link>
<lumen-button-link variant="outline"><a href="/contact">Talk to sales</a></lumen-button-link>
```

## Popconfirm actions

Register `lumen-popconfirm` through `defineLumenElements()`. Provide a native button inside
`data-ui-trigger`, a `data-ui-panel`, and buttons marked `data-ui-popconfirm-confirm` and
`data-ui-popconfirm-cancel`. A `.ui-popconfirm__message` supplies the dialog's accessible name;
an explicit `aria-label` or `aria-labelledby` on the panel takes precedence.

The root emits bubbling, cancelable `ui:popconfirm-confirm` and `ui:popconfirm-cancel`
events with `null` detail. Handle the operation in the confirm listener. Calling
`event.preventDefault()` synchronously keeps the panel open; otherwise the action closes it
and restores focus when focus was inside the panel. Escape and outside dismissal close the
panel without emitting an action event. Disabled triggers and actions do not activate.

## Hover card interaction

`defineLumenElements()` registers `lumen-hover-card` with pointer and keyboard behavior. Supply
an interactive `data-ui-trigger` and a panel referenced by its `aria-controls` (or its next
sibling). The host opens on pointer entry or focus entry and closes when focus leaves. Pointer
exit waits 150 ms so the pointer can cross the panel gap; entering again cancels that close.
It keeps the card open while focus is inside. Disabled and `aria-disabled="true"` triggers
do not open it.

```html
<lumen-hover-card>
  <button data-ui-trigger aria-controls="profile-preview" aria-expanded="false">Preview profile</button>
  <div id="profile-preview" data-ui-panel hidden>
    <a href="/profile">View profile</a>
  </div>
</lumen-hover-card>
```

Arrow Down, Enter, or Space on the trigger opens the panel and focuses its first focusable
child. Escape from the panel closes it and returns focus to the trigger; an outside pointer
press also closes it. Pending close timers and listeners are removed on disconnect and rebound when the element is
reinserted. The panel may be elsewhere in the same document or shadow root when connected
through `aria-controls`.

## Lumen Classic

Use `data-lumen-preset="classic"` for the previous warm-paper and teal appearance while
keeping the redesigned v6 default elsewhere. Import `styles/themes/classic.css` from this
package when using selective styles; full Lumen CSS already includes it. Light/dark follows
the surrounding scheme. Classic restores Montserrat, 6/10/12px radii, historical chart colors
and shadows; explicit preset boundaries keep the new default-only control treatments out.
The new v6 APIs and behavior remain available: Classic is an appearance, not a v5 runtime.

Status colors use the v6 accessible values, so status text meets AA contrast on Classic
surfaces.

## Workspace panels

`lumen-workspace-panel` frames one area of an app view and exposes a region named by its title.
Set `heading`, `description` and `heading-level` to generate the header text, and put the content
in a `workspace-panel-body` child. To add controls, author the header yourself; generated parts
never replace authored ones. `layout="rail"` places the header beside the body once the panel
itself is 56rem wide, and `padded` spaces a group of cards in the body.

```html
<lumen-workspace-panel heading="Usage" description="Requests in the last 30 days." padded>
  <div data-slot="workspace-panel-body">…</div>
</lumen-workspace-panel>

<lumen-workspace-panel layout="rail">
  <div data-slot="workspace-panel-header">
    <div data-slot="workspace-panel-heading">
      <h2 data-slot="workspace-panel-title">Schedule</h2>
      <p data-slot="workspace-panel-description">Upcoming appointments for your team.</p>
    </div>
    <div data-slot="workspace-panel-actions"><lumen-button size="sm">New</lumen-button></div>
  </div>
  <div data-slot="workspace-panel-body">…</div>
</lumen-workspace-panel>
```

## Dashboard composition

Use `size="sm"` on `lumen-section-header` for card-level headings, or `size="md"` for the default
section scale. `heading-level` still controls the document outline independently of visual size.

```html
<lumen-section-header heading="Revenue" heading-level="3" size="sm" help="Net of refunds." help-label="About revenue" help-mode="inline"></lumen-section-header>
<lumen-table>
  <table>
    <thead><tr><th scope="col" data-numeric="true">Amount</th></tr></thead>
    <tbody><tr><td data-numeric="true">COP 24,000</td></tr></tbody>
  </table>
</lumen-table>
```

The native child contract of `lumen-table` and `lumen-data-table` supports `data-numeric="true"`
on matching `th` and `td` elements for end alignment and tabular figures. It follows the writing
direction, including RTL, and does not enable sorting. Set `data-numeric="false"` on the header
and cells to opt out of the legacy numeric-sort presentation. The compact records layout keeps
its start-aligned labels and values.

### Ordered table sorting

Use `multi-sort` on `lumen-data-table` for Shift+click and Shift+Enter additions. Plain activation
selects one column; additive activation appends a new ascending criterion or reverses an existing
one in place. Multi-sort alternates ascending and descending. Without `multi-sort`, the original
ascending, descending, unsorted cycle remains. Explicit `sorting` may contain multiple criteria
even when the Shift gesture is disabled, matching React.

```html
<lumen-data-table
  multi-sort
  sorting='[{"key":"status","direction":"ascending"},{"key":"amount","direction":"descending"}]'
  sort-priority-label="Orden {priority}, {direction}"
  sort-ascending-label="ascendente"
  sort-descending-label="descendente"
>
  <table>
    <thead><tr>
      <th scope="col" data-ui-datatable-sortable="true" data-ui-datatable-sort-key="status">Status</th>
      <th scope="col" data-ui-datatable-sortable="true" data-ui-datatable-sort-key="amount" data-ui-datatable-sort-type="number">Amount</th>
    </tr></thead>
    <tbody><tr data-value="invoice-1"><td>Paid</td><td>24000</td></tr></tbody>
  </table>
</lumen-data-table>
```

The `sorting` attribute reflects the current ordered array of `{ key, direction }`. The typed
`LumenDataTableElement.sorting` instance property reads or replaces the same array synchronously;
assigning the property or attribute is silent. `[]` clears criteria and restores original client
order. Render the desired fallback row order for pages before custom-element registration.
Unknown or nonsortable keys, invalid entries and duplicates are ignored; invalid JSON clears
criteria. Reconnection retains state and does not duplicate controls or event listeners.

`ui:data-table-sort-change` retains the activated column's `key`, `columnIndex`, and `direction`
and adds the full `sorting` array. With `sort-mode="manual"`, headers and events update while
supplied row order stays unchanged, including during programmatic synchronization. Import
`LumenDataTableSort` and `LumenDataTableSortChangeDetail` from this package for application types.

Only the primary header has an active `aria-sort`. Secondary criteria display numbered badges
with accessible text from `sort-priority-label` (default `Sort priority {priority}, {direction}`).
The `{priority}` and `{direction}` placeholders use one-based priority and the localized
`sort-ascending-label`/`sort-descending-label`, which default to `ascending`/`descending`.
All copy remains text. Selection and expanded detail rows remain attached to their records.

## QR codes

`<lumen-qr-code>` encodes its `value` in the browser. The encoder loads the first time a code renders.

```html
<lumen-qr-code
  value="https://example.com/join"
  label="Join the workspace"
  caption="Scan to join"
  shape="fluid"
  color="#4c1d95"
  gradient-color="#be185d"
  logo="/icon.svg"
>
  <a href="https://example.com/join">Join the workspace</a>
</lumen-qr-code>
```

`shape`, `corners`, `color`, `corner-color`, `background`, `gradient-color`, `gradient`, `logo`,
`logo-size`, `correction`, `quiet-zone` and `size` control the drawing. Set `show-value="false"` to
hide the value under the code. The children show before the element is defined and when the value is
too long for a QR code; without children, a long value shows `error-label`. Pass `src` to show an
existing image instead.

## Page notices

Place `<lumen-banner sticky aria-label="Archive">Archived version</lumen-banner>` before
`<lumen-site-header sticky>`. With the catalog registered, sticky notices reserve their
combined height in `--ui-banner-height`. Removing `sticky` returns a notice to normal flow.

## Summary charts

Register the nine elements once, or pass a list of component names for selective registration.
Load the summary styles alongside the foundation.

```ts
import '@santi020k/lumen-elements/styles/foundation.css'
import '@santi020k/lumen-core/styles/summary-charts.css'
import { defineLumenSummaryCharts } from '@santi020k/lumen-elements/summary-charts'

defineLumenSummaryCharts()
```

```html
<lumen-waffle-chart label="Visits" data='[{"label":"Direct","value":42}]' total="100"></lumen-waffle-chart>
<lumen-slope-chart label="Visits" data='[{"label":"Direct","before":38,"after":42}]'></lumen-slope-chart>
<lumen-data-legend label="Sources" data='[{"label":"Direct","value":42}]'></lumen-data-legend>
<lumen-radar-chart label="Scores" data='[{"label":"A","value":80},{"label":"B","value":52},{"label":"C","value":70}]'></lumen-radar-chart>
<lumen-treemap label="Traffic" data='[{"label":"A","value":3},{"label":"B","value":5}]'></lumen-treemap>
<lumen-color-scale label="Load" stops='[{"label":"Low","color":"green"},{"label":"High","color":"orange"}]'></lumen-color-scale>
<lumen-gauge-chart label="Capacity" value="72"></lumen-gauge-chart>
<lumen-progress-ring label="Reviews" value="18" max="24"></lumen-progress-ring>
<lumen-metric-comparison-card label="Reviews" value="18" previous="14" previous-label="Last week" better="higher"></lumen-metric-comparison-card>
```

For typed data or custom formatting, set the element's `options` property to a complete props
object. It takes precedence over attributes until you set it to `undefined`.

## Motion scenes

Install `@santi020k/lumen-core` for the standalone stylesheet. Call the scene registrar with
no arguments for the full collection, or list just the scenes used on the page.

```ts
import '@santi020k/lumen-core/styles/scenes.css'
import { defineLumenScenes } from '@santi020k/lumen-elements/scenes'

defineLumenScenes(['ScrollScene', 'ScrollShrink'])
```

```html
<lumen-scroll-scene data-sticky data-duration="200vh">
  <lumen-scroll-shrink data-to="0.65">Selected work</lumen-scroll-shrink>
</lumen-scroll-scene>
```

Use `lumenSceneTags` for the tag map and kebab-case data attributes for
[scene options](https://github.com/santi020k/lumen/blob/main/packages/astro/README.md#motion-scenes).
Wrap horizontal panels in one focusable div. Make the last preview child inert and hidden
from assistive technology. For a mosaic use one div per column with two identical groups of
images inside, marking the second group `aria-hidden="true"`. Keep introductions and guidelines inert.
