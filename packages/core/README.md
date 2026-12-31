<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · Core</h1>

<p align="center">Shared contracts · Metadata · Framework-neutral helpers</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen-core"><img src="https://img.shields.io/npm/v/@santi020k/lumen-core?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/foundations">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen-core">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/core">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

**Package:** `@santi020k/lumen-core`

**On this page:** [Install](#install) · [Quick start](#quick-start) · [Appearance presets](#appearance-presets) · [Resources](#resources)

<details>
<summary>Browse all sections</summary>

- [Install](#install)
- [Quick start](#quick-start)
- [Data view state](#data-view-state)
- [Schedule helpers](#schedule-helpers)
- [Static site search](#static-site-search)
- [Appearance presets](#appearance-presets)
- [Language Helpers](#language-helpers)
- [Date Helpers](#date-helpers)
- [Chart Helpers](#chart-helpers)
- [Phone Helpers](#phone-helpers)
- [Icon Credits](#icon-credits)
- [Theme Builder Helpers](#theme-builder-helpers)
- [Figma and Design Tokens](#figma-and-design-tokens)
- [Static interface icon data](#static-interface-icon-data)
- [Consumer diagnostics and exact amounts](#consumer-diagnostics-and-exact-amounts)
- [Combobox DOM controller](#combobox-dom-controller)
- [Virtual collections and direction](#virtual-collections-and-direction)
- [Exact localized input drafts](#exact-localized-input-drafts)
- [Attachment preview state](#attachment-preview-state)
- [Chart datum activation](#chart-datum-activation)
- [Dashboard contracts](#dashboard-contracts)
- [Extended chart models](#extended-chart-models)
- [Optional visual integrations](#optional-visual-integrations)
- [Presence motion](#presence-motion)
- [World map](#world-map)
- [Studio media workspace](#studio-media-workspace)
- [Resources](#resources)

</details>

Shared metadata, token constants, and tiny utilities used by the Lumen package family.

`getLumenActiveAnchorIndex(targets, activationOffset)` selects an index from document headings in
reading order, or returns `-1` for an empty list. It accounts for live root scroll padding (including
percentages), each target's scroll margin, an explicit minimum offset, and native rounding. The last
heading wins at the bottom of a scrollable document; non-scrolling pages use heading positions.
The framework adapters share this helper while retaining their event and lifecycle ownership.
`decodeLumenAnchorFragment(fragment)` also decodes links safely, preserving literal percent signs
when a fragment is not valid URI encoding. Mixed percentage/length scroll padding is resolved by
the browser once per computed value and viewport size; ordinary pixel and percentage values need
no measurement node.

`activateLumenAnchor(link, event)` focuses an ordinary local fragment destination in the link's
own document and returns whether focus succeeded. Call it after click propagation so canceled
navigation is respected. It preserves native scrolling/history and removes a temporary `tabindex`
on blur. The adapters use this helper; most applications should use `Anchor`.

Most consumers should install a framework package such as `@santi020k/lumen-astro`, `@santi020k/lumen-react`, or `@santi020k/lumen-elements`.

The package exports `lumenCssColorTokens`, `lumenChartCssColorTokens`, and `lumenGlass` for
consumers that need to mirror Lumen theme tokens outside the shared stylesheet.

It also publishes shared web behavior contracts such as `LumenTabsChangeDetail` and
`LumenTabsChangeEvent`. Import them from the root or `@santi020k/lumen-core/tabs` when application
code listens for `ui:tabs-change`.

`bindLumenFormBlurValidation(form, validate)` coordinates native blur validation for Astro and
Elements. It holds feedback during a submit pointer press, then lets submission validate current
values or completes the field callback after an abandoned press. The first registered adapter
owns the callback. Rebind after adopting a form into another document to observe its new owner.
Applications should use their framework's `Form` API.

`LumenDataTableSort` and `LumenDataTableSortChangeDetail` describe ordered web table criteria and
the `ui:data-table-sort-change` payload. `createLumenDataTableSortingController(root, table)`
provides the shared Astro/Elements DOM enhancement, including stable ordering, localized priority
labels, manual mode, and detail-row cohesion. Its `sorting` getter returns a copy, `setSorting`
updates silently, and `destroy` releases listeners and attribute observation. Most consumers
should use their adapter's `DataTable` API. `parseLumenDataTableSorting` validates an array or
serialized JSON, retaining the first valid occurrence of each key and discarding malformed input.

Loading helpers are available from the root export for custom web adapters:
`normalizeLumenProgress(max, value)` produces finite, clamped progress values;
`resolveLumenSkeletonShape`, `resolveLumenSkeletonAnimation`, `resolveLumenSkeletonPattern`, and
`resolveLumenSkeletonSize` normalize placeholder options. The pattern defaults to `solid`
unless the consumer requests `dots`. Numeric sizes become pixels, and bounded CSS size expressions retain
custom-property casing. `resolveLumenLoadingSemantics` supplies decorative or named status defaults;
adapters must preserve explicit consumer ARIA attributes when applying those defaults.

Use `lumenButtonPresets` for repeated size and variant combinations in Astro or React.
The compact options are `compact` (outline), `compactGhost` and `compactSecondary`.
For icon-only actions, choose `icon` (ghost) or `iconOutline` and supply an accessible name.
For larger actions, `start`, `remix`, `publish` and `discover` share the [button mixer](https://lumen.santi020k.com/docs/components/button#button-mixer) styles.
Add a trailing icon for launch motion or wrap the label in `TextRoll` for rolling text.
Override an individual prop after the spread and keep submit and reset behavior on the button itself.

```tsx
import { lumenButtonPresets as buttons } from '@santi020k/lumen-core'
import { Button, Icon } from '@santi020k/lumen-react'

export const Actions = () => (
  <>
    <Button {...buttons.compact} type="reset">
      Reset filters
    </Button>
    <Button {...buttons.icon} aria-label="Delete draft" tone="danger">
      <Icon decorative name="trash" />
    </Button>
  </>
)
```

Use `lumenButtonLinkPresets` for navigation. Choose `forward`, `related` or `more` for a primary,
secondary or inline arrow. `external` and `externalSecondary` open a new tab with a diagonal arrow.
`source` opens a new tab without the arrow. Give `icon` a label and an icon child.

For [common action groups](https://lumen.santi020k.com/docs/components/button-group#action-groups),
spread the layout on `Stack` and each action on its button or link. Use just the actions inside
`FormActions`, `DialogFooter` or a compact `ButtonGroup`. The same props work with Astro imports.

```tsx
import { lumenActionGroups as groups } from '@santi020k/lumen-core'
import { ButtonLink, Stack } from '@santi020k/lumen-react'

export const Welcome = () => (
  <Stack {...groups.hero.layout}>
    <ButtonLink {...groups.hero.primary} href="/docs">
      Get started
    </ButtonLink>
    <ButtonLink {...groups.hero.secondary} href="/templates">
      Explore templates
    </ButtonLink>
  </Stack>
)
```

Use `resources` for guide, source and download links. In forms, `edit.discard` resets fields,
while `edit.save` and `steps.next` submit. Wire `steps.back`, `confirm.cancel` and `confirm.remove`
to your handlers. Give `toolbar.layout` an accessible label and use `action`, `quiet` or `icon` inside.

`setLumenButtonLoading(button, loading)` toggles Button's loading state on rendered `.ui-button`
markup from a plain script, such as an Astro Button. It sets `aria-busy`, `aria-disabled`, the
loading class, and the spinner instead of the native `disabled` attribute, so a focused button keeps
keyboard focus. The Astro runtime blocks activation of an `aria-disabled` button; elsewhere, ignore
activation in your own handler. `isLumenFieldErrorShown(control)` reports whether a control's field
already shows a Lumen error message, so a form workflow can skip `reportValidity()` and the
browser's duplicate bubble.

Cross-platform foundations originate in `tokens/lumen.tokens.json` and are published as
`@santi020k/lumen-tokens`. Core also exports generated hexadecimal light/dark palettes and native
numeric spacing, radius, typography, duration, easing, and elevation values. The `/tokens` entry
also exports the native surface foundations `lumenShadows`, `lumenControlHeights`,
`lumenControlMetrics`, and `lumenColorMix`.
`lumenCssColorTokens.light` and `lumenCssColorTokens.dark` carry CSS-ready HSL values.

### Bundled fonts

The web foundation includes variable Inter. Named-theme stylesheets select their matching bundled
font automatically. Core also exposes the same font assets independently of component styles:

```css
@import "@santi020k/lumen-core/fonts/manrope.css";

:root {
  --ui-font: "Lumen Manrope", "Manrope", system-ui, sans-serif;
}
```

Use `inter`, `manrope`, `bricolage-grotesque`, `montserrat`, or `geist` for the face stylesheet. Each registers
normal-style variable faces with `font-display: swap` and Latin/Latin Extended subsets; it does not
select a family or change the palette. The browser fetches a face when text uses it. Importing the
JavaScript root or `/tokens` does not load fonts or CSS.

For an optional Vite/Astro preload, import a public asset such as
`@santi020k/lumen-core/fonts/inter-latin.woff2?url`, then use the URL in a font preload with
`crossorigin`. Preload only the subset needed above the fold. Other bundlers should use their asset
pipeline. See the [font guide](https://lumen.santi020k.com/docs/fonts) and
[FONT_NOTICES.md](FONT_NOTICES.md).

## Install

Install Core directly for tooling, a custom adapter or imports from `@santi020k/lumen-core`.
Use Node.js 22.12 or newer and match your adapter's major version.

```bash
pnpm add @santi020k/lumen-core
```

Core provides data and helpers; it does not register elements, render components, or load CSS.
Use documented subpath exports such as `/charts`, `/phone`, `/phone-flags`, `/language`,
`/native-input`, and `/icon-data` for focused imports. Phone helpers are available only from
`/phone`, and the synchronous map of every flag only from `/phone-flag-sources`, for server
rendering and native apps. The chart entrypoint includes the shared bullet, comparison,
heatmap, histogram, and waterfall helpers. `/native-input` provides decimal, numeric OTP, and time
selection helpers without loading the root catalog.
Image-comparison helpers use `/image-comparison`; DOM windowing uses
`/virtual-list`, and data-renderer window calculations use `/virtual-window`.
Countdown and elapsed-time math, formatting, completion transitions, and announcement policies
use `/timer`; native adapters own their platform clock and application lifecycle.
Bounded metric normalization and segmented-meter rules use `/status-display`.
The DialogForm submit controller, its validation summary helpers, and the dialog dismissal lock use
`/dialog-form`; `/text` trims optional author text such as labels and titles.

`/qr-code` draws the QR codes behind the `QRCode` components. For a native renderer,
`createLumenQRCodeDrawing` returns module and marker paths, fills, gradient coordinates and an
optional logo rectangle in the same units as the SVG. Pass `logo: true` to reserve the center. `createLumenQRCode` returns a standalone
SVG for downloads and print, and `createLumenQRCodeValue` writes Wi-Fi, contact, email, phone, message
and location values:

```ts
import { createLumenQRCode, createLumenQRCodeValue } from '@santi020k/lumen-core/qr-code'

const value = createLumenQRCodeValue({ type: 'wifi', ssid: 'Harbor Guest', password: 'see-you-soon' })
const code = createLumenQRCode(value, { shape: 'fluid', color: '#4c1d95', gradientColor: '#be185d' })

if (code.status === 'ready') await writeFile('guest-wifi.svg', code.svg)
```

A value that is empty or too long returns `status: 'error'` with a `reason` instead of throwing. The
quiet zone defaults to the standard four modules here. The components use one, because their frame adds
padding. With a `logo`, keep values under about 120 characters: denser codes stop scanning on some
phones.

## Shared web styles

The selective foundation ships Lumen light and dark. Add only the style presets you use from your adapter: `styles/themes/paper.css`, `styles/themes/luminous.css`, `styles/themes/voltage.css`, `styles/themes/signal.css`, `styles/themes/classic.css`, `styles/themes/studio.css`, `styles/themes/mono.css`, `styles/themes/aura.css`, `styles/themes/dots.css`, `styles/themes/santi020k.css`, or `styles/effects/glass.css`. Full `styles.css` includes every style preset. For brand colors, generate a [palette](#palettes) instead of a theme. Aura paints filled brand surfaces with a gradient, and a palette can opt into one with `brandGradient`; see [brand gradient fills](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#brand-gradient-fills).

Core publishes the generated web foundation, full stylesheet, and component CSS. Adapter exports
forward these files without installing CLI tooling. `styles/manifest.json` records component style
parts and dependencies. Contributors edit `packages/lumen/styles.css` and `registry/web-css.json`,
then run `pnpm run generate:component-css`; generated files are never edited directly.

`lumenStylingContracts` lists the public slots of Hero, PageHeader and SectionHeader. Use
`lumenStylingContracts.Hero.customProperties` to discover the title and spacing controls.
See [header styling](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md#headers-and-hero-composition).

## Quick start

Read semantic foundations through the focused token entry:

```ts
import { lumenCssColorTokens } from '@santi020k/lumen-core/tokens'

const brandChannels = lumenCssColorTokens.light.brand
```

`lumenCssColorTokens` contains CSS-ready HSL channels for the `light` and `dark` schemes, and
`lumenChartCssColorTokens` does the same for chart series. For portable JSON and native generated palettes,
use the [design tokens package](https://github.com/santi020k/lumen/blob/main/packages/tokens/README.md).

## Data view state

`serializeDataViewState` and `parseDataViewState` preserve named filters, including names that
match built-in object properties, as ordinary own properties. Repeated filter parameters use
the last value. `createDataViewRequestUrl` and `createDataViewServerRequest` append state to
an endpoint's query before its fragment, preserving existing query parameters and fragment text.
Import these helpers from the root or `@santi020k/lumen-core/data`.

## Currency amounts, filter builders and editable grids

These root exports build on the exact amount drafts. Amounts stay ASCII decimal strings or `bigint`
minor units and never pass through a floating-point number.

`formatLumenCurrencyDraft(draft, { currency, locale })` shows a draft with the locale's symbol and
grouping. `parseLumenCurrencyDraft(text, options, strictGrouping)` reads typed or pasted text back
into a draft. It accepts the symbol, narrow symbol or ISO code on either side, the locale's or an
ASCII minus, accounting parentheses, localized digits and typed spaces for no-break group separators.
It returns `undefined` for text it can't keep exactly. Precision follows the currency's ISO minor units
(`JPY` 0, `BHD` 3) unless `fractionDigits` overrides it. `normalizeLumenCurrencyValue` pads a complete
draft for storage (`'12.5'` becomes `'12.50'`) and rejects excess precision instead of rounding.
`toLumenCurrencyMinorUnits` and `fromLumenCurrencyMinorUnits` convert to and from integer minor units.
`compareLumenAmountValues` orders complete decimal strings exactly.

```ts
const options = { currency: 'EUR', locale: 'de-DE' }

parseLumenCurrencyDraft('1.234,5 €', options) // '1234.5'
normalizeLumenCurrencyValue('1234.5', options) // '1234.50'
toLumenCurrencyMinorUnits('1234.50', options) // 123450n
```

The filter builder models nested AND and OR groups, with negation, as plain immutable data. Use
`createLumenFilterGroup`, `createLumenFilterCondition`, `addLumenFilterNode`, `updateLumenFilterNode`,
`moveLumenFilterNode` and `removeLumenFilterNode` to edit the tree. Each field has a `text`, `decimal`,
`date`, `boolean` or `enum` type, and `getLumenFilterOperators(field)` lists the operators it accepts.
`validateLumenFilter` reports unknown fields, unsupported operators, missing or invalid values, empty
groups and trees over the depth and size limits (4 levels and 200 nodes by default). `filterLumenRecords`
and `createLumenFilterPredicate` skip invalid conditions, so a half-edited filter never empties the
table. Decimal conditions compare exactly, so store decimal record values as strings.

`serializeLumenFilter` writes compact JSON without ids, and `parseLumenFilter` rejects malformed,
oversized or too deeply nested input. `createLumenFilterUrl(location.href, filter)` writes the
`filters` parameter and keeps other parameters and the fragment. Pass the result to
`history.replaceState`. `readLumenFilterSearchParams(location.search)` restores the filter.
`saveLumenFilter`, `removeLumenSavedFilter` and `findLumenSavedFilter` manage named filters.
`storeLumenSavedFilters` and `loadLumenSavedFilters` persist them under
`createLumenSavedFiltersStorageKey(tableName)`, and loading drops malformed entries.

Editable grids use `parseLumenGridClipboard` for spreadsheet text, including quoted cells, CRLF and
size limits. `planLumenGridPaste({ columns, rows, anchor, data, selection })` parses every target
cell for its column type and returns `changes`, `errors` and `skipped` cells without changing any
rows. Read-only and out-of-range cells are skipped, and unchanged cells are left out. Column types are
`text`, `decimal`, `integer`, `currency`, `boolean`, `date` and `enum`. A column can also set `required`,
`min`, `max`, `maxLength`, `options` and a `validate` callback. Clipboard cells repeat to fill a
selection that is an exact multiple of them. For an all-or-nothing paste, apply nothing when `errors`
isn't empty. `planLumenGridEdit` validates a single typed cell the same way.

`applyLumenGridChanges(rows, changes)` returns new rows matched by id, so sorting between planning and
applying is safe. `recordLumenGridTransaction`, `undoLumenGridHistory` and `redoLumenGridHistory`
keep a bounded, immutable history. Undo restores the original values, including their types. It
leaves cells edited since then unchanged and lists them in `conflicts`. `copyLumenGridRange` copies
localized amounts that paste back to the same exact value.

## Static site search

`createLumenStaticSearchProvider('/search.json', { limit: 8 })` returns a `LumenSearchProvider` for
SearchDialog. Publish an array of records with `title`, `href` and optional `description`, `text`
and `keywords` (a string or an array of strings). All query words must match. Title matches rank
first and ties keep index order. Results contain only the title, link and optional description.

The provider fetches on the first nonblank query, honors its abort signal and caches a successful
index. A failed load can be retried. Set `base` to an absolute URL outside the browser or to
override the document base for the index and result links. Only HTTP and HTTPS links without
credentials are accepted. Keep one provider per index.

## Schedule helpers

`canPlaceScheduleEvent` rejects malformed or reversed candidate intervals, including in an empty
schedule. `scheduleEventsOverlap` conservatively treats an invalid interval as a conflict with
a different event sharing its resource; distinct resources and identical event IDs retain their
existing behavior. Adjacent valid intervals remain available.

`resizeScheduleEvent` and `expandRecurringScheduleEvent` reject invalid date-times with `TypeError`.
Recurrence validates the event even when its count is zero. Integer day intervals preserve UTC
time-of-day independently of the host time zone; zero repeats the same interval, and negative
integers generate earlier occurrences. Applications own civil-time recurrence policies and DST conversion.

Invalid bounds, non-finite snapping/recurrence options, unsupported resulting date-times, and
fractional recurrence intervals or non-integer/negative recurrence counts produce `RangeError`.
Recurrence validates its numeric options before its event interval. Applications own validation and
recovery feedback. `parseScheduleEvents` preserves structurally valid records with malformed
date-times so applications can repair the original data; these helpers do not rewrite storage.

## Appearance presets

Use `createThemePreset('glass', { scheme: 'dark', overrides: { 'ui-radius': '0.75rem' } })` for a named starting point. Default and Glass share the [appearance contract](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md).

## Palettes

A palette changes only colors, so it works on its own or on top of any style preset. `createLumenPalette`
builds light and dark semantic colors from a brand color and meets the contrast target for every text and
action pair in both schemes:

```ts
import { createLumenPalette, exportLumenPaletteCss, lumenPaletteToThemePack } from '@santi020k/lumen-core'

const palette = createLumenPalette({
  brand: '#0f766e', // #rrggbb, #rgb or "H S% L%"
  accent: '#b45309', // optional; defaults to the brand hue rotated 150 degrees
  neutralHue: 40, // optional; defaults to the brand hue
  neutralTint: 0.4, // 0 is pure grey, 1 is strongly tinted
  actions: 'brand', // or 'ink' for monochrome actions
  contrast: 'AA' // or 'AAA'
})

// Load after the Lumen stylesheet and set data-lumen-palette="brand", with or without data-lumen-preset.
const css = exportLumenPaletteCss('brand', palette)
// Feed the Figma and native exporters below.
const pack = lumenPaletteToThemePack('Brand', palette)
```

- Validate seeds or palettes from forms or storage with `parseLumenPaletteSeeds` and `parseLumenPalette`.
- `auditLumenPalette` reports contrast findings for both schemes, including any point along a gradient where
  `on-brand` falls below the target.
- Pass `brandGradient: { to, via?, angle? }` for a [brand gradient](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md#brand-gradient-fills).
  `brand` is the first stop, the middle stop is the Oklab midpoint unless `via` is given, and the angle defaults to
  135. The 17 colors don't change; the result gains `gradient` with `light` and `dark` stops, and
  `exportLumenPaletteCss` writes `--ui-brand-fill`. `actions: 'ink'` with a gradient throws a `TypeError`.
  `lumenPaletteToThemePack` copies the fitted pair into `pack.brandGradient`.
- `lumenPaletteStarters` offers Field, Clay, KinJar and Studio seeds, which are starting points based on the
  retired Field, Clay and KinJar themes and the Lumen 5 Studio preset. For the dense Lumen 6 Studio
  look, use the Studio product theme instead.
- Palettes don't change chart, typography, shape or elevation tokens.

## Language Helpers

The root entry and `/language` subpath export the shared locale contract used by the Astro, React,
and Elements language controls. `normalizeLumenLocales` trims labels and values, removes duplicate or invalid values, and
falls back to `lumenDefaultLocales`. `getLumenLocalePair` resolves the current locale and the next
cyclic option, while `formatLumenLanguageLabel` fills the `{current}` and `{next}` placeholders in
an accessible-label template.

In Lumen 7, `resolveLumenLanguageLinks(locales, value, "segmented")` returns every safe destination
and marks the current language. Omit the variant for the next translation. A result of
`undefined` selects the in-place button. An empty array means the supplied options have no usable
destination.

```ts
import {
  formatLumenLanguageLabel,
  getLumenLocalePair,
  type LumenLocaleOption,
  normalizeLumenLocales
} from '@santi020k/lumen-core'

const locales: readonly LumenLocaleOption[] = normalizeLumenLocales([
  { label: 'English', value: 'en' },
  { label: 'Español', value: 'es' }
])

const { current, next } = getLumenLocalePair(locales, 'en')
const label = formatLumenLanguageLabel('Change language from {current} to {next}', current, next)
```

## Navigation and install commands in Lumen 7

`resolveLumenSiteHeaderItems(items, currentPath)` accepts links and one level of labelled groups.
It compares local paths without query strings, hashes or trailing slashes. The header controller
maintains `--ui-site-header-offset` on the header’s parent and restores it on teardown.

`formatLumenInstallCommand("ui", "npm", "dev")` returns `npm install -D ui`. Use
`lumenPackageManagers` for the available choices. The web adapters share the page’s preference
through `readLumenInstallManager`, `selectLumenInstallManager` and `subscribeLumenInstallManager`.

## Form workflow

`enhanceLumenForm(form)` from the root entry or `@santi020k/lumen-core/form-controller` runs the Lumen
form workflow on a native `<form>`: validation on blur and while an error shows, a filled
`ErrorSummary`, focus, pending state and returned errors. Astro and Elements call it for every
`data-ui-form`, so use it only in a custom adapter. The same entry exports `focusLumenFormErrors`,
`followLumenFormErrorLink`, `linkLumenFormErrors` and `readLumenFormSubmitDetail`.

### Rules across fields

`setLumenFormValidator(form, validator)` gives an enhanced form rules that involve more than one
field. The validator receives the `FormData` and returns field or form errors, or nothing:

```ts
import { setLumenFormValidator } from '@santi020k/lumen-core/form-controller'

setLumenFormValidator(form, values => {
  const start = String(values.get('start'))
  const end = String(values.get('end'))

  return { end: start && end && end < start ? 'Choose an end date after the start date.' : null }
})
```

- Its field errors work like native constraints. They show when a field is left or a submit fails,
  next to the native ones, and leave as soon as any edit fixes them. A control that breaks its own
  constraint, such as `required`, reports that first.
- Errors under `form`, and errors for a field without an editable control, show in the `ErrorSummary`.
- It also runs while fields are still empty, so skip values that aren't there yet.
- It runs on every edit and answers synchronously. Return errors that need a request from the
  submission. A validator that throws blocks the submit and shows the failure message.
- A `formnovalidate` button skips it. Pass `null` to remove it.

`createLumenSchemaValidator(schema, toInput?)` makes a validator from a Zod, Valibot, ArkType or
other [Standard Schema](https://standardschema.dev). The same function works on a server that receives
the `FormData`. `toInput` maps repeated names, checkboxes, numbers or nested values for the schema.

A custom adapter calls `runLumenFormValidator(form)` before `form.checkValidity()`. It returns the
errors no control can show.

### Validation messages for a form

A browser writes its messages in its own language, which may not be the page's.
`resolveLumenValidationMessages(locale, overrides?)` returns messages for native constraints in
English, Spanish, French, Portuguese and Arabic. Pass them to `Form messages` in Astro or React, or
write them on any `<form>` with `getLumenValidationMessageAttributes(messages)`.

A form accepts every `data-error-*` attribute, plus `data-error-email`, `data-error-url`,
`data-error-earliest` and `data-error-latest`. An attribute on a control or its `Field` wins.
`{min}`, `{max}`, `{minlength}`, `{maxlength}` and `{step}` are replaced by the control's own
attributes, with numbers and dates written for the nearest `lang`. They work in every `data-error-*`
attribute.

## Date Helpers

Calendar adapters share `parseLumenDate`, `isLumenDateBoundsValid`, and
`isLumenDateRangeValid` from the core root entry. They accept complete Gregorian
`YYYY-MM-DD` dates in years 0001–9999, reject overflow dates, and require ordered,
inclusive bounds. `resolveLumenLocale` normalizes an explicit locale or the
browser locale, falling back to English for invalid locale tags.
`resolveLumenDateLabels` supplies English, Spanish, French, Portuguese and Arabic navigation,
picker, and invalid-range defaults through the `LumenDateLabels` contract. Regional locale tags
select their language pack; unsupported languages fall back to English. `lumenLocales` lists
the bundled languages. Pass an optional second argument with nonempty product-specific label
overrides, or use each component's existing `labels` API. Returned labels are independent copies.
Pass an explicit locale during SSR and set `dir="rtl"` on Arabic interfaces. These message packs
do not change Gregorian date storage, week-start rules or the application's calendar policy.

`isLumenDateRangeValid` accepts unknown restored data and returns `false` for a missing record
or non-string range fields instead of dereferencing malformed input.

### Shared state and validation messages

`resolveLumenMessages(locale, overrides?)` provides opt-in loading, empty, error, retry, required,
invalid, saving, saved and cancelled messages in English, Spanish, French, Portuguese and Arabic.
Pass them to public component props or application-owned status text; no global locale replaces
consumer copy. Regional tags select their base language, unknown languages use English, and
nonempty explicit overrides take precedence. `lumenLocales` lists the supported message packs.

```astro
---
import { Button, ErrorState, FieldError, Spinner } from '@santi020k/lumen-astro'
import { resolveLumenMessages } from '@santi020k/lumen-core'

const messages = resolveLumenMessages('fr-CA')
---
<Spinner aria-label={messages.loading} />
<ErrorState kind="empty" title={messages.empty} />
<ErrorState title={messages.error} announce="polite">
  <Button type="button">{messages.retry}</Button>
</ErrorState>
<FieldError>{messages.required}</FieldError>
<p role="status">{messages.saved}</p>
```

Show each state only when it describes the current operation, associate validation with its
control, and connect retry actions in the application. The application owns detailed domain errors,
pluralization, translation review, direction and date/number formatting. Set `dir="rtl"` for Arabic
layouts; messages alone do not change layout direction.

## Chart Helpers

Import `createLumenWaffleModel`, `createLumenSlopeModel`, `createRadarGeometry`,
`createTreemapLayout`, `createColorScale` and `radialReading` from
`@santi020k/lumen-core/summary-charts` for the same calculations as Astro, React, Web Components
and React Native. React and Web Components share `@santi020k/lumen-core/styles/summary-charts.css`.

The package root exports `LumenChartSizeOptions`, `LumenChartSize`, and `resolveLumenChartSize`
for adapter sizing. The resolver defaults to 640 × 240, clamps finite dimensions to at least 240,
and falls back for non-finite values. A second options argument supplies family defaults, such as
`resolveLumenChartSize(options, { height: 320 })` for range and combo charts. This shares the
existing line-chart minimum and leaves low-level geometry helpers' defaults unchanged.

The package root also exports `createLumenLineChartModel`, `createLumenWaterfallGeometry`,
`createLumenHistogramGeometry`, and `createLumenHeatmapModel`. These pure models share web geometry,
validation, ticks, and annotations. The optional `createLumenChartInteractionController` owns only
DOM listeners and cursor/legend state; call `destroy()` when removing its surface.
Line chart models ignore malformed annotation entries and containers before reading overlay fields.
When annotation IDs repeat, the first valid entry wins so overlay identities stay unique.
Destroying a chart controller restores series marks, inspection values, and legend pressed state
so rebinding starts with all series visible.
Waterfall and histogram geometry accept arrays of unknown decoded rows, validate their complete
shape before accumulation or sorting, and return `valid: false` with empty marks when a row is
malformed. Typed component props continue to use `LumenWaterfallDatum` and `LumenHistogramBin`.
`normalizeLumenHeatmapData` validates decoded cell arrays before adapters read coordinates or
format labels. It returns an empty array when any row has malformed coordinates, measurement
types, labels, identity, or tone. Heatmap geometry and models use it internally. Explicit `null`
and non-finite numeric measurements retain the existing missing-cell behavior; numeric coordinates
must be finite.

`@santi020k/lumen-core/charts` exports the shared `LumenChartSeries` contract plus deterministic
domain, tick, scaling, line/area, grouped/stacked bar, and pie/donut geometry helpers. They render
no DOM and perform no statistical analysis; framework packages use them to keep chart output
aligned. Linear x coordinates ignore blank strings rather than treating them as zero.
`getLumenChartTicks` caps the requested tick count at 4,096 and falls back to five for non-finite
counts. Ticks use 1, 2, 2.5, or 5 × 10ⁿ steps and land within one of the requested count; a
fractional 2.5 step (such as 2.5 or 0.25) is used only when no whole step fits. For finite,
increasing domains, returned ticks remain finite, distinct, and increasing even when floating-point
precision cannot represent the requested spacing.

Automatic value axes are nice: `getLumenChartNiceDomain(domain)` extends a domain outward to the
nearest ticks, and `getLumenChartAxisDomain(values, includeZero)` does the same for data, using
0–1 for empty or all-zero data. `resolveLumenChartAxisDomain(values, requested)` keeps finite
requested bounds exact and rounds only the automatic side. The line, bar, range, scatter
(linear axes), waterfall, histogram, comparison, bullet, and box-plot geometry use them, so the data
never rises past the last labelled gridline and both automatic domain ends are ticks. Small-chart
explicit domains remain exact, and labels use numeric positions rather than assuming three evenly
spaced labels.

`formatLumenChartTicks(ticks, { formatValue, locale })` formats one value axis with a single rule:
grouped standard notation (`1,500`) unless the longest label would exceed five characters, in
which case the whole axis switches to compact notation (`5K`, `20K`, `1.25M`) with just enough
significant digits to keep every tick exact. A supplied `formatValue` is used unchanged, and
the locale defaults to `en-US` so server and client renders match. Web adapters pass the chart
element's `lang` attribute as the locale.

```ts
import { createLumenLineGeometry, getLumenChartAxisPadding, type LumenChartSeries } from '@santi020k/lumen-core/charts'

const series: LumenChartSeries = {
  id: 'views',
  label: 'Views',
  data: [
    { x: 'Mon', y: 42 },
    { x: 'Tue', y: 68 }
  ]
}

const valueLabels = ['$0', '$68,000']
const paddingLeft = getLumenChartAxisPadding(valueLabels)

createLumenLineGeometry(series.data, {
  paddingBottom: 24,
  paddingLeft,
  paddingRight: 16,
  paddingTop: 16
})
```

Use `getLumenChartAxisPadding` when formatted value-axis labels need more than the default inset.
It estimates proportional and wide Unicode glyphs during server rendering, honors an optional
minimum, and caps the result at 240 so labels cannot consume the complete plot. The line geometry
helper accepts `paddingTop`, `paddingRight`, `paddingBottom`, and `paddingLeft` to reserve each edge
independently; unspecified edges fall back to `padding`.

## Phone Helpers

`@santi020k/lumen-core/phone` provides localized country metadata, supplementary flag labels,
as-you-type formatting, validation, pasted international-number detection, and E.164 output for the
web and React Native adapters. It's built on libphonenumber-js and adds about 53 KB gzip to a
bundle. Since Lumen 7 the root entry no longer re-exports it.
Malformed locale tags retain ISO country-name fallbacks and use English collation for country lists.

```ts
import { getLumenPhoneCountry, resolveLumenPhoneNumber } from '@santi020k/lumen-core/phone'

const colombia = getLumenPhoneCountry('CO', { locale: 'en-US' })
if (!colombia) throw new Error('Missing Colombia metadata')

const phone = resolveLumenPhoneNumber(colombia, '6015550123')
```

In the browser, load the engine on demand instead. `@santi020k/lumen-core/phone-loader` exports
`loadLumenPhoneEngine`, which bundlers split into its own chunk, and `getLoadedLumenPhoneEngine`,
which returns the engine synchronously once it has loaded. It also exports the helpers that need no
engine: `getLumenPhoneCountries`, `getLumenPhoneCountry`, `getLumenPhoneFlag`,
`formatLumenPhoneNumber`, `createEmptyLumenPhoneNumber` and `sanitizeLumenPhoneInput`, about 3 KB
gzip together. The React and Elements phone components use it.

```ts
import { getLumenPhoneCountry, loadLumenPhoneEngine } from '@santi020k/lumen-core/phone-loader'

const colombia = getLumenPhoneCountry('CO', { locale: 'en-US' })
const engine = await loadLumenPhoneEngine()

if (colombia && engine) render(engine.resolveLumenPhoneNumber(colombia, '6015550123'))
```

Flag artwork is separate, and each flag is its own module of about a kilobyte.
`@santi020k/lumen-core/phone-flags` loads one flag on demand, so a browser downloads only the flags
it shows. Once a flag has loaded, `getLoadedLumenPhoneFlagSource` returns it synchronously, so a
component can show it without waiting. `@santi020k/lumen-core/phone-flag-sources` returns every
flag synchronously (about 200 KB gzip); use it only for server rendering and native apps.

```ts
import { getLoadedLumenPhoneFlagSource, loadLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flags'

const source = getLoadedLumenPhoneFlagSource('CO') ?? (await loadLumenPhoneFlagSource('CO'))

if (source) image.src = source
else image.removeAttribute('src')
```

## Icons by name

`@santi020k/lumen-core/icon-loader` loads one Lucide icon at a time, by any name `getLumenIcon`
takes. Each icon is its own module of a few hundred bytes, so a browser downloads only the icons a
page shows. The first icon also loads the map of icon modules. `getLoadedLumenIcon` returns
an icon that has already loaded, and registered packs such as `brand:github` are available at once.

```ts
import { loadLumenIcon, renderLoadedLumenIconSvg } from '@santi020k/lumen-core/icon-loader'

await loadLumenIcon('search')
element.innerHTML = renderLoadedLumenIconSvg('search') ?? ''
```

`@santi020k/lumen-core/icons` holds the whole Lucide-backed map (`lumenIcons`, `lumenIconNames`)
with `getLumenIcon`, `resolveLumenIconName` and `renderLumenIconSvg`. Use it on
servers, in build scripts and on pages that list the catalog. Since Lumen 7 the root entry no longer
re-exports them; it keeps `registerLumenIconPack`, `createLumenIconElement`, `renderLumenIconDataSvg`
and the icon types.

Client code that draws a few known icons can skip the full map: `createLumenIconElement` builds the
same decorative `<svg>` with DOM APIs from one definition in `@santi020k/lumen-core/icon-data`.

```ts
import { createLumenIconElement } from '@santi020k/lumen-core'
import { ChevronDown } from '@santi020k/lumen-core/icon-data'

button.append(createLumenIconElement(document, ChevronDown, { className: 'my-hook__icon' }))
```

Icon resolution only accepts dictionary-owned names; inherited object properties are rejected.

## Icon Credits

Icons are provided by [Lucide](https://lucide.dev/) and its open-source contributors. Lucide is
licensed under the ISC License, with Feather-derived icons covered by the MIT License. See
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the complete notices.

## Theme Builder Helpers

Use the ThemeBuilder helpers when an adapter or app needs the same token generation and export
contract as the Astro runtime.

```ts
import { createThemeBuilderTokens, exportThemeBuilderValue } from '@santi020k/lumen-core'

const theme = createThemeBuilderTokens({
  accentHue: 140,
  hue: 260,
  scheme: 'dark'
})

exportThemeBuilderValue(theme.tokens, theme.scheme, 'css')
```

## Figma and Design Tokens

Use the Figma helpers when a design workflow needs the same semantic colors as Lumen's CSS tokens.

```ts
import { createThemePalette, exportThemeDesignTokens, hslTokenToFigmaColor } from '@santi020k/lumen-core'

const theme = createThemePalette('221 83% 53%', '168 76% 36%')

hslTokenToFigmaColor(theme.brand ?? '0 0% 0%')
exportThemeDesignTokens(theme)
```

`hslTokenToFigmaColor` returns Figma variable-friendly color values (`r`, `g`, `b`, `a`), and
`createFigmaVariableName` produces hierarchical names such as `color/surface/muted`.
`exportThemeDesignTokens` returns standard design token JSON that importers can map into Figma
variables or other design tools. For a complete Figma variable collection, export a theme pack with
`exportLumenThemePackFigma`; the single-mode `exportThemeFigmaVariables` helper was removed in 6.0.

Color export accepts three finite HSL channels, with optional percent suffixes on saturation and
lightness, and an optional finite numeric alpha after `/`. Hue wraps, saturation/lightness clamp
to 0–100, and alpha clamps to 0–1. Malformed channels, missing alpha after `/`, and extra channels
or slash segments throw the existing HSL parsing error instead of producing invalid color values.

### Springs and OKLCH values

`lumenSprings` exposes the canonical motion springs (`fast`, `standard`, `slow` and `bouncy`).
Each one carries its unit-mass `stiffness`, `dampingRatio` and physical `damping`, plus a CSS
`linear()` `easing` and the `durationMs` that easing needs. `lumenMotion` also has `springFast`,
`springFastDuration` and the other spring pairs as CSS strings, matching `--ui-spring-<name>` and
`--ui-spring-<name>-duration` in the shared stylesheet. Use springs for movement and keep the
cubic Bézier easings for color and opacity.

```ts
import { lumenMotion, lumenOklchColorTokens, lumenSprings } from '@santi020k/lumen-core'

element.style.transition = `transform ${lumenMotion.springStandardDuration} ${lumenMotion.springStandard}`
lumenSprings.standard.stiffness // 700, for a native or JS spring
lumenOklchColorTokens.light.brand // 'oklch(0.4666 0.2456 278.73)'
```

`lumenOklchColorTokens` and `lumenChartOklchColorTokens` are generated from the same canonical
sRGB colors as `lumenColorTokens`. In CSS, each semantic color also has a `--ui-color-<name>`
alias derived in OKLCH from its HSL channel token, so `color-mix(in oklch, var(--ui-color-brand)
20%, transparent)` and relative colors such as `oklch(from var(--ui-color-brand) calc(l - 0.05) c
h)` work in every Lumen theme. The aliases recompute on elements that set `data-theme`,
`data-lumen-preset` or `data-lumen-scheme`. When you override a channel token such as `--brand`
on another element, use `hsl(var(--brand))` there or set the theme attribute on it too.

### Portable light and dark theme packs

Use a pack to retain both palettes and their appearance values through an editable JSON file:

```ts
import {
  createLumenThemePack,
  createThemeBuilderTokens,
  exportLumenThemePackCss,
  exportLumenThemePackFigma,
  exportLumenThemePackNative,
  parseLumenThemePack,
  serializeLumenThemePack
} from '@santi020k/lumen-core'

const pack = createLumenThemePack({
  name: 'Harbor',
  rootFontSize: 16,
  modes: {
    light: createThemeBuilderTokens({ hue: 215, scheme: 'light' }).tokens,
    dark: createThemeBuilderTokens({ hue: 215, scheme: 'dark' }).tokens
  }
})
const serialized = serializeLumenThemePack(pack)
const decoded: unknown = JSON.parse(serialized)
const restored = parseLumenThemePack(decoded)
const css = exportLumenThemePackCss(restored)
const figma = exportLumenThemePackFigma(restored)
const native = exportLumenThemePackNative(restored, 'react-native')
```

The versioned parser validates both semantic palettes and matching known token names. It rejects malformed,
unresolved color values, rule injection and external-resource values instead of substituting a
palette. JSON retains original CSS units and values. The CSS uses `data-lumen-theme-pack="light"`
and `data-lumen-theme-pack="dark"` boundaries; the application selects the scheme.

An optional `brandGradient` holds a `light` and a `dark` object. Each has an `angle` from 0 to 360
degrees and exactly three opaque `H S% L%` strings in `stops`. The CSS sets `--ui-brand-fill` for each
mode and clears any inherited gradient on a solid pack. The native exporters set
`appearance.brandGradient` in React Native and `LumenBrandGradient` in SwiftUI and Compose.
Keep `brand-solid` as the fallback and verify `on-brand` contrast after manually editing stops.

Figma export includes two modes with matching semantic names, numeric `FLOAT` dimensions resolved
using `rootFontSize`, and `STRING` variables for CSS-only values. A gradient adds three `COLOR`
variables under `color/brand-fill/` and the `FLOAT` angle `appearance/brand-fill/angle` in degrees.
A STRING shadow or font stack
still needs a design-tool mapping; it is not automatically a Figma effect or typography style.

Import a reviewed collection with `importLumenThemePackFigma(JSON.parse(collectionJson))`. The
collection retains `rootFontSize` and original `cssValue` metadata. Unchanged values preserve the
original HSL channels, CSS units and effects; edited COLOR, FLOAT and STRING values take precedence.
An edited numeric dimension becomes an explicit pixel value, so the changed value reaches both
web CSS and native output. Colors edited in Figma are converted to HSL; the design export rounds
RGB channels to 8-bit values. If a design-tool adapter omits collection metadata, supply
`{ name: 'Reviewed theme', rootFontSize: 16 }` as the second argument. The importer validates both
modes, known names, matching variable types, channel/dimension bounds and safe CSS. This API
imports Lumen's collection format; it does not fetch or publish a live Figma file.

Native output returns `{ target, filename, source, unsupportedTokens }`. Save and review the source
in the consumer application. React Native maps semantic colors, numeric radii, spacing and border
width through `createLumenTheme`; SwiftUI and Compose map paired semantic palettes and all three
numeric radii through their public named-theme APIs. CSS effects, typography and other unmapped
values stay in the pack and appear in `unsupportedTokens`. SwiftUI and Compose spacing and border
overrides require app-owned appearance configuration. No platform silently approximates those
values. A rem conversion uses the explicit root size; native accessibility text scaling remains
platform-owned. Native output is editable configuration, not a visual equivalence guarantee.

Maintainers can compile generated source against the current adapters after building Core and
React Native with `node scripts/check-theme-pack-native.mjs react-native`, `swiftui`, or `compose`.
The latter two require the repository's documented Swift/Android toolchains. Consumers should
also verify their generated themes with real components in the target application.
After building the umbrella package, add `--include-create` to the Compose command to compile
every named Create theme in both color schemes alongside the portable theme fixture.

## Static interface icon data

Import individual definitions from `@santi020k/lumen-core/icon-data` when icon names are known at
build time. This entrypoint has no runtime registry and allows unused definitions to be removed:

```ts
import { Search, X } from '@santi020k/lumen-core/icon-data'
```

Lumen generates the static exports and lazy loaders from the same pinned Lucide catalog. Applications
can use either API without installing `@lucide/icons`. An unbundled dev server or server renderer
that imports the static entrypoint loads every icon module. Lumen's own components import the
few icons they draw from `@santi020k/lumen-core/component-icons` instead, a small copy generated
from the same catalog.

React consumers can import both the renderer and definitions from
`@santi020k/lumen-react/icons`. Runtime names and registered icon packs load through
`@santi020k/lumen-core/icon-loader`, and `getLumenIcon` remains in `@santi020k/lumen-core/icons`. The interface selection in `icons/lumen.icons.json`
controls the generated exports; run `pnpm run generate:platform-icons` after catalog changes.
See [consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#static-react-icons).

## Consumer diagnostics and exact amounts

`auditLumenTheme` requires every semantic color mapping and checks normal-text contrast for
resolved opaque HSL channels. `inspectLumenTheme(element)` reads computed mappings in each
representative light, dark and nested scope. Unsupported color syntax produces a finding rather
than an assumed pass; these checks supplement rendered accessibility verification.

`formatLumenAmountDraft`, `parseLumenAmountDraft` and `getLumenAmountValue` preserve exact ASCII
decimal strings across localized display and editing. Invalid locale tags fall back to `en-US`
consistently in server rendering, parsing and browser controllers. Call the amount controller’s
`refresh()` after moving it to a different document or shadow root; this rebinds native form resets
without replacing its draft. Localized negative amounts accept the directional marks emitted by
`Intl.NumberFormat` and ASCII minus signs while retaining strict grouping validation. Invalid
programmatic `setValue()` calls leave the previous draft intact. The shared amount and message-scroller DOM controllers power the web
adapters. Message state remains consumer-owned. For currency symbols and minor units, see
[currency amounts](#currency-amounts-filter-builders-and-editable-grids).

## Combobox DOM controller

`createLumenComboboxController(root)` enhances a client-side root containing an
`input[role="combobox"]` and a `[role="listbox"]` with `[role="option"]` children.
It preserves editing focus, observes option changes and supports delegated selection. It returns
`close()` and `destroy()`; call `destroy()` when the owner disconnects. Astro and Elements manage
that lifecycle automatically. If another controller has already taken over the field, use
`destroy({ preserveDOM: true })` to stop listeners and observers without changing the new owner's
input or list. React uses its state-driven component with the same keyboard contract.
An accepted native form reset closes options, clears the active descendant, and refilters against
the restored input value without emitting change events. Canceled resets preserve editing state;
`destroy()` cancels pending reset work. Pointer selection cancels native option-button submission.
Filtering preserves application-hidden options; cleanup restores options hidden by the filter.
The controller respects disabled fieldset ancestors and uses the input's current form association
when handling resets.

A hidden `input[data-ui-combobox-value]` inside the root (`lumenComboboxValueSelector`) turns on
select mode. The field shows the chosen option's label, a choice writes the option's value to the
hidden input and dispatches `input` and `change` from it, typed text reverts when the list closes,
and emptying the text clears the value. A reset restores the hidden input's first value.
`resolveLumenComboboxMode(value)` maps any input to `'text'` or `'select'` for adapters.

The mounted VirtualList controller supports roots and rows created in another document, including
same-origin iframe documents.
Data-mode collections preserve iframe keyboard focus across distant scrolling and keyed updates,
and return focus to the list when the focused record is removed.

## Floating panel placement

`connectLumenFloatingPanel(panel, trigger, { onDismiss })` shows a panel anchored to its trigger. When the
Popover API exists the panel enters the top layer, so scrolling or transformed dialogs cannot clip it;
older browsers keep fixed placement. The panel flips above or below to stay in the visual viewport,
aligns to the trigger's logical start or end in RTL, and follows scroll, resize, and enclosing transform
transitions or animations once they settle. `onDismiss` runs when focus moves outside the panel and
trigger, when the trigger's containing dialog closes, or when the trigger or panel leaves the document.
Pass `placement`, `offset`, `collisionPadding`, or an `initialFocus` selector when needed. Connecting
makes the panel visible, and the caller owns hiding it again: on dismissal, set your closed state and hide the
panel, then call the returned cleanup. Cleanup leaves the top layer, returns owned focus to the trigger
without stealing focus handed elsewhere, restores the panel's inline styles and popover attributes, and
removes every listener and observer. React, Astro, and Elements date pickers and React menus share this helper.

## Virtual collections and direction

`createLumenVirtualCollectionController(root, { items, getKey, renderItem, itemSize, overscan })`
owns an empty data-mode VirtualList root. It mounts only visible rows and focused neighbors, retains
stable keyed wrappers, and returns `update(items)` and `destroy()`. Declare data mode before the
Astro or Elements runtime initializes. See [data rendering](https://github.com/santi020k/lumen/blob/main/docs/virtual-list-data.md) for
setup, state ownership and lifecycle examples.

`getLumenVirtualWindow` calculates a fixed-height window with optional disjoint focus retention.
`observeLumenVirtualWindow` observes scroll, resize and focus; its handle provides `update()` and
`destroy()`. Applications using these lower-level helpers own row rendering and cleanup.
Data-mode controllers also preserve focus and reusable keyed content in same-origin iframe
documents, including elements adopted from another document. Range events and resize observation
use the root's document.

`getLumenDirectionalKey(element, key)` resolves the element's current inherited CSS direction and
swaps horizontal arrows in RTL. Other keys are unchanged. Web adapters use it for visual keyboard
navigation; native range inputs retain browser-owned behavior.

## Exact localized input drafts

`parseLumenDecimalDraft(value, locale)` distinguishes empty, incomplete, invalid and valid decimal
input. `isLumenDecimalInBounds(value, { locale, min, max, step })` validates complete values;
`stepLumenDecimalDraft(value, direction, options)` performs exact steps and inclusive clamping without
floating-point conversion. Bounds and steps use ASCII decimal strings; drafts use localized decimal
separators, the locale's numbering-system digits, and Unicode decimal digits. This includes Chinese
decimal numerals (`hanidec`), so formatted steps remain editable on subsequent steps.
The directional marks emitted by `Intl.NumberFormat` are ignored when parsing, while the
128-character limit applies to the original input. Grouping, exponents, whitespace and longer inputs
are rejected. Empty drafts stay distinct from zero; unfinished drafts cannot step.
Malformed locale tags safely use English decimal symbols.
Applications own units, currency policy, required validation and submission serialization.

`normalizeLumenNumericOTP(proposal, length)` normalizes Unicode decimal digits, whitespace and hyphens
into ASCII, rejects unrelated text and excess digits, and bounds input to 128 characters. Length must
be 1–12. `LumenTimeSelection`, `isLumenTimeSelection` and `isLumenTimeInBounds` describe wall-clock
hours/minutes with inclusive same-day bounds, leaving dates and time zones to the application.

## Attachment preview state

`resolveLumenAttachmentPreviewState` resolves explicit fallback states, unsupported MIME types,
and image failures. `createLumenAttachmentPreviewController` enhances the documented DOM child
contract with safe state events and lifecycle cleanup. Use the framework components for product UI;
see the [attachment recipe](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#attachment-previews-and-file-lists).

Non-string source or MIME metadata resolves to `unavailable`; explicit loading and error states
still take precedence.

## Chart datum activation

`createLumenChartDatumActivation(seriesId, datum)`, `createLumenHeatmapDatumActivation(datum)`,
and `createLumenRangeDatumActivation(datum)` return a validated `LumenChartDatumActivationDetail`
or `null` for an unavailable observation. The discriminated payload preserves raw axes and optional
datum IDs. `parseLumenChartDatumActivation(unknown)` validates event data and removes unrelated
fields. These helpers are also available from `@santi020k/lumen-core/charts`.

For custom browser charts, `createLumenChartActivationController(root)` delegates clicks from
`[data-ui-chart-datum]` descendants owned by a `[data-ui-chart-activation]` root. Each target's
attribute contains a JSON payload from the builders. Use native buttons with descriptive labels
as keyboard equivalents for decorative SVG marks; the controller does not create that UI.
It emits the bubbling, composed `ui:chart-datum-activate` event and returns `destroy()` for cleanup.
Applications own navigation, filtering, detail views, and server authorization.

## Dashboard contracts

Kanban feedback uses `LumenKanbanLabels` templates (`requested`, `completed`, `failed`) with
`{column}` and `{item}` placeholders. `resolveLumenKanbanLabels(locale, overrides)` supports the
shared English, Spanish, French, Portuguese and Arabic locales, with English fallback;
`formatLumenKanbanMessage` substitutes values as text in one pass.

`LumenKanbanMoveResultDetail` extends the move request with explicit `status: 'completed' | 'failed'`
and optional `columnLabel`/`itemLabel`. `createLumenKanbanMoveResultDetail` narrows unknown event
payloads. `reportLumenKanbanMoveResult(board, result)` reports that outcome to Astro/Elements using
`ui:kanban-move-result`; its boolean indicates valid connected-board dispatch, not persistence.
React hosts use `useKanban().reportMoveResult`. The application owns saving, rollback and deciding
which out-of-order responses are still relevant. See [Kanban](../../docs/kanban.md).

`LumenChangeSummaryItem` carries explicit display values and caller-owned changed state;
`LumenActiveFilter` identifies an active criterion. `readLumenChangeSummaryItems` and
`readLumenActiveFilters` validate unknown input, reject duplicate/empty IDs, and copy records.

Scatter geometry supports positive logarithmic X coordinates, explicit domains, and shared
reference projection. `createLumenScatterReferences`, `scaleLumenScatterX`, and
`getLumenScatterXTicks` use the same coordinate contract as `createLumenScatterGeometry`.
See [consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md) for application ownership boundaries.

## Extended chart models

`createLumenCalendarHeatmapGeometry`, `createLumenFunnelGeometry`, and
`createLumenBoxPlotGeometry` validate complete datasets and provide normalized geometry.
Sparse datasets and sparse box-plot outlier arrays are invalid, including empty array slots.
Comparison chart geometry follows the same rule. Use explicit `null` measurements for missing
observations; invalid datasets return no plotted rows or cells.
See [data visualization](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md) for date-only identities, ordered
stages, precomputed quartiles, missing values, and domain rules.

`resolveLumenCalendarHeatmapMonthLabels(model, { locale })` names the months on a calendar heatmap
axis: one short Gregorian month name per month, at the week column of its first day in the range.
Names that would overlap the next one or run past the plot are dropped. Omitted, malformed, or
unsupported locales use English (`Jan`…`Dec`).

`isLumenTimeSelection` narrows unknown decoded values to valid same-day wall-clock selections.
`isLumenTimeInBounds` returns false for malformed selections and preserves explicit bounds validation.

## Optional visual integrations

Coordinated DOM motion, chart continuity, safe citation URLs, and prompt/approval controllers are
exported from the main package without an animation SDK. See [visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md).
The optional `@santi020k/lumen-core/rive` entry requires the optional peer `@rive-app/canvas@^2.44.0`.
It owns playback, data bindings, reduced motion, visibility, and cleanup for a consumer-owned asset.

## Threads

Call `bindLumenThread(root)` on a positioned overlay with `data-from` and `data-to` set to the endpoint IDs. Run the returned cleanup function on unmount.
The line follows both controls and pulses on source activation. Keep the result accessible without
the drawing. See [Threads](../../docs/visual-interactions.md#threads) for stroke and motion options.

## Presence motion

`animateLumenPresence(element, options)` animates a mounted DOM reference using the browser's Web
Animations API. It is also exported from `@santi020k/lumen`. No animation dependency is required.

```ts
import { animateLumenPresence } from '@santi020k/lumen-core'

const controller = new AbortController()
await animateLumenPresence(element, {
  duration: 'standard',
  preset: 'slide-up',
  signal: controller.signal
})

// Before exiting, move focus out of the item and prevent further interaction.
element.inert = true
const result = await animateLumenPresence(element, {
  phase: 'exit',
  preset: 'fade',
  signal: controller.signal
})
if (result !== 'cancelled') element.remove()
else element.inert = false
```

Presets are `fade`, `slide-up`, and `scale`. Durations are `fast`, `standard`, `slow`, `entrance`,
and `scene`; the helper reads the matching `--ui-duration-fast`, `--ui-duration`, `--ui-duration-slow`,
`--ui-duration-entrance`, or `--ui-duration-scene` and
`--ui-ease-emphasized` CSS tokens, with shared-token fallbacks. Existing transforms and opacity are
preserved. Use a wrapper when another animation already owns those properties.

The promise resolves to `finished`, `cancelled`, or `skipped`. Reduced motion, zero duration,
detached elements, and missing browser animation support skip the effect. Abort on unmount or when
an operation becomes stale. A new presence request cancels the previous one on the same element.
System reduced-motion changes cancel a running effect and resolve it as `skipped`. DOM removal,
framework state, focus restoration, inertness, and announcements belong to the consumer; an exit
animation does not hide or remove the element itself. Unexpected animation failures reject the
promise and should use the application's error handling.

Use `data-ui-motion="reduce"` on a container to skip new presence requests and, with the optional
stylesheet, disable descendant CSS motion. A running presence animation settles when an ancestor requests reduced motion. An application must never
override the user's system reduced-motion preference to force animations.

Disclosure height transitions ship with the component styles. Import
`@santi020k/lumen/styles/motion.css` for a broader CSS reduction scope across Astro, React and
Elements. The presence helper's system and local reduced-motion checks work without this import.

Import `@santi020k/lumen/styles/route-motion.css` as well to give page view transitions directional
presets. They act only while the document root carries `data-ui-route-motion`, which
`runLumenViewTransition(document, update, { routeMove })` or the Astro `bindLumenRouteMotion` hook
sets from `resolveLumenRouteMove`. See [visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md).

When using Tailwind, import Lumen's layer order before either stylesheet:

```css
@import "@santi020k/lumen/layers.css";
@import "tailwindcss";
@import "@santi020k/lumen/styles.css";
@import "@santi020k/lumen/styles/motion.css";
```

## Form looks

`@santi020k/lumen-core/form-appearance` holds the values the adapters accept for field looks, label
placement, field spans and selection cards, with `resolveLumenFormAppearance`, which turns them into
`data-ui-field-variant` and `data-ui-label-placement`. Use it when you write a form container of your
own.

## Voice notes

`bindLumenVoiceRecorder` from `@santi020k/lumen-core/voice-recorder` enhances the adapter markup.
Call its cleanup function on removal to release the microphone and any preview URL.
See [recording and attaching voice notes](../../docs/visual-interactions.md#voice-recorder).

## Dot Studio

Import `readDotProject`, `dotFrameAt`, `createDotRenderer` and `bindDotComposition` from
`@santi020k/lumen-core/dot-studio`. Pass a project through `readDotProject` to bound its scene
and layer counts, timings, colors, shape, media samples and keyframes. Call
`createDotRenderer(project)(canvas, seconds)` to render an individual frame in a browser.
Use `DotProjectInput` for a partial scene or a project with scenes, layers and playback settings.
The component adapters handle visibility, reduced motion, pointer interaction and cleanup.
On a bound element, `data-paused` freezes playback and `data-position` seeks the whole project
from 0 to 1. Removing the position resumes from that point unless playback is paused.

For image scenes, pass the RGBA bytes of a square canvas to `sampleDotImage` from the same entry.
Set both canvas dimensions to `dotImageSide` (1024) before drawing the image. The sampler follows
individual points of light in dotted artwork and uses staggered rows for continuous tones.

```ts
const { pixels, density } = sampleDotImage(context.getImageData(0, 0, dotImageSide, dotImageSide).data)
const portrait = readDotProject({ pattern: 'image', pixels, density, brilliance: 0.7, bloom: 0.8 })
```

Use `sampleDotImage(data, 'afterglow')` to trace a portrait's contours and add warm highlights
and violet trails. Try a side-lit subject against a plain background. The sampler frames a distinct
silhouette, keeps the full frame of other photos when their edges vary, preserves existing fields
of isolated lights and falls back to regular sampling on flat images. Only the dots are saved. Set `imageStyle: 'afterglow'` on the scene to remember the
choice for future imports in Studio. Changing it alone does not resample existing dots.

To supply your own points, `encodePicture(samples)` packs up to `maxPictureDots` samples into `pixels`.
Each sample has `x` and `y` in the 1024 × 1024 square, a `radius` of 0.5 to 5.5 and a numeric
`rgb` color from 0 to 0xffffff. Include `glint` (0–1) for highlight intensity, half-pixel positions
and quarter-pixel radii from 0.25 to 8. `pictureCount(pixels)` counts both packed formats and
returns zero for invalid data or older grids. Studio still renders earlier image projects.

Detailed image scenes also accept `saturation` (0–2, default 1) and `bloomTint` (0–1, default 1).
Saturation 0 produces gray dots and values above 1 deepen colors. Bloom tint 0 follows local
colors and 1 uses the last palette color. For a monochrome image layer, set `saturation`,
`bloomTint` and `brilliance` to 0. Earlier scenes keep their original colors by default.

They also accept `flowDirection` (0–360 degrees clockwise, 0 points right) and `flow` (0–1). Both
default to 0. `dispersion` scatters dots toward `flowDirection`, and `flow` moves nearby dots
together in a wave that returns to its start at the end of each loop. `direction` still controls
scene transitions only. When the renderer collects vector dots from a single flowing image scene,
dots in the same band share one `drift` function, so an animated SVG can move each band once.

Use `pattern: 'ribbon'` for a moving sheet of up to 20,000 dots. The rotation and amplitude
controls change the folds. The web binding reads `data-assembly` on the host, from 0 (scattered
out of view) through 1 (fully assembled). Omit the attribute to show the finished scene.
`bindDotScroll(root, update)` reports the opening animation and progress between
`[data-dot-stop]` sections. Call the function it returns when you remove the page.
Reduced motion shows the complete artwork immediately.

To move particles between live scenes, call `readDotFrame(element)` on each mounted scene.
It returns the current width, height and fully assembled particles without clearing the canvas.
It returns `undefined` for an unmounted host. With a separate renderer, call
`createDotRenderer(project)(canvas, seconds, undefined, 'particles')` to skip drawing and highlights.
To avoid painting an expensive scene for the first time during a swipe, call `primeDotFrame(element)`
in an idle callback after the mounted scene has been sized. It paints the offscreen canvas once
without starting playback. It skips visible, suspended, already painted and unmounted scenes.

Set `data-dot-suspended` while another canvas draws the transition, then remove it to resume the
scene. For a smaller preview set `data-dot-limit` to a whole number from 80 to 20,000. This caps
the particles per layer without changing the saved project.

Pass the same count to `createDotTracks` for each artwork. Each seven-value track in the returned
`Float32Array` holds `x / width`, `y / height`, radius in canvas pixels, alpha, and RGB channels from 0 to 255. Tracks
follow a space-filling curve, so track `i` of one artwork travels to track `i` of the next and
neighbors stay together. The first 65,536 entries are ranked by position. With fewer tracks than dots, the tracks
take evenly spaced dots. With more, each dot appears once at full alpha and the extra tracks sit
on it with zero alpha, so the artwork doesn't get brighter. `count` is capped at 24,000, and the
function returns an empty array for invalid sizes or counts. Dots without a position, radius,
alpha or `#rrggbb` color are skipped. Without any visible dot, every track rests at the center
with zero alpha.

```ts
import { createDotTracks, readDotFrame } from '@santi020k/lumen-core/dot-studio'

function tracksFor(element: HTMLElement) {
  const frame = readDotFrame(element)
  if (frame) return createDotTracks(frame.particles, frame.width, frame.height, 6000)
}
```

See [Dot Studio and particle animations](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#dot-studio-and-particle-animations).

## Dots and paused motion

Native renderers can import `layoutDotVeil` and `openDotVeil` from
`@santi020k/lumen-core/dot-veil-model`. The `/dot-veil-options` entry provides
`resolveLumenDotVeilLabels` to format the show and hide actions.

The web adapters bind a liquid button with `bindLumenLiquidButton(root)` from
`@santi020k/lumen-core/liquid-button`. Call the returned cleanup on removal. With
`data-ui-liquid="true"` on their roots, `bindLumenTabIndicator` stretches the marker and
`bindLumenDotEffect` reveals the changed contents of a DotTransition with a wave.

`bindLumenDotEffect(root)` from `@santi020k/lumen-core/dots` reads the root's `data-slot`
and loads the behavior for DotBorder, DotBurst, DotConstellation, DotDrawing, DotScroll,
DotSpectrum, DotTrail, DotTransition, DotTypography, DotScramble, DotTicker, DotCounter,
DotMagnet, DotReveal, DotDissolve, DotPoster, DotReadingProgress or DotPageTransition.
Call the returned function when removing the root.

The web dot runtime handles touch alongside hover and focus. Tapping interactive text, shapes or
lettering sends a short ripple through the dots. A swipe keeps scrolling the page. Pausing motion
or requesting reduced motion suppresses the ripple.

For a page that only needs effects, import `bindLumenDotEffect` from
`@santi020k/lumen-core/dot-effects`. This entry skips the general dots loader.
It attaches the behavior immediately and returns a cleanup function. React loads
this entry on demand when an effect mounts.

For an SVG icon grid, import `bindLumenDotPreview` from `@santi020k/lumen-core/dots`. Call
`const disconnect = bindLumenDotPreview(grid, preview, 'button')` with a grid of buttons containing
trusted inline SVGs and a hidden, fixed-position preview containing a DotShape with an inline SVG.
Set `aria-hidden="true"` and `pointer-events: none` on the preview. Hover and keyboard focus show the
current icon. A tap keeps it visible for 1.8 seconds and leaves the button's click action intact.
Escape, scrolling or tapping outside dismisses it. Call `disconnect()` when removing the grid.

`createLumenDotDrawingPath(value)` converts saved drawing cells into a filled 36 × 36 SVG path.

Use `renderLumenDotSnapshot` for a standalone SVG in a printed document or social image.
It runs without a DOM. Supply a DotDrawing value in `cells`, a short `word`, or a `pattern`
(`spectrum`, `knot`, `wave` or `orbit`), in that order of precedence. The default is a transparent
1200 × 630 image. Set `background: true` for the dark studio background. Static text uses system fonts.

```ts
import { renderLumenDotSnapshot } from '@santi020k/lumen-core'

const svg = renderLumenDotSnapshot({ background: true, pattern: 'knot', label: 'A trefoil' })
```

`@santi020k/lumen-core/dots` holds the canvas controllers behind DotCursor, DotField, DotShape,
DotMorph, DotText, DotSurface,
DotVeil, DotImage, DotProgress, DotGlobe, DotFlow, DotChart, DotWave, a SecretValue with `dots` and the
assembling WorldMap. Each `bindLumenDotField(root)`-style function starts one root and returns its
cleanup; `bindLumenDots(root)` picks the function from `data-ui-dots`. The adapters load this entry on
demand, so import it only to drive markup they don't render. It needs a browser.

The root entry exports the rest, which is safe on a server: the option normalizers,
`createLumenDotStatusModel` for the DotStatus paths, `resolveLumenDotVeilLabels` for the DotVeil button
text, the models that validate the data of the other components, such as `createLumenDotFlowModel`,
`createLumenDotGlobeModel` and `createLumenDotChartModel`, and the helpers behind MotionToggle:
`commitLumenMotionPause` pauses or resumes and saves the choice, `restoreLumenMotionPause` applies a
saved one, and `isLumenMotionPaused` and `observeLumenMotionPause` read the page. See
[visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#dots).

## World map

WorldMap supports highlighted countries, location markers, dotted or solid styles, country selection,
and theme customization. `routes` draws planned and done trips between countries or coordinates.
`animated="assemble"` gathers a dotted map from loose dots and moves the dots of planned routes. Use `initialView="highlighted"` (Elements: `initial-view`) to start with a
regional view. Zoom toward the cursor with Ctrl/Cmd-scroll, or fit highlighted countries using the
map controls. Import geography explicitly from
`@santi020k/lumen-core/world-map-data`; it is excluded from root exports. See the
[WorldMap usage guide](https://github.com/santi020k/lumen/blob/main/docs/world-map.md) for adapter examples, events, localization,
accessibility, and customization.

## Seat maps

The root entry exports the model behind SeatMap. It needs no browser, so a server can use it to build
the seats and to check a submitted selection:

```ts
import { createLumenSeatRows } from '@santi020k/lumen-core'

const rows = createLumenSeatRows({ pattern: 'ABC DEF', rows: 20, taken: ['3A', '3B'] })
const free = new Set(rows.flatMap(row => row.seats.flatMap(seat => (seat?.status === 'available' ? [seat.id] : []))))

const canBook = (ids: readonly string[], max: number) =>
  ids.length > 0 && ids.length <= max && ids.every(id => free.has(id))
```

- `createLumenSeatRows`, `parseLumenSeatPlan` and `createLumenSeatCapacity` build seats from a pattern
  of letters, from text, or from totals. `lumenSeatMapLimits` has the limits of a map and a row.
- `countLumenSeats` counts seats by status, and `suggestLumenSeats` finds free seats next to each other.
- `toggleLumenSeat`, `moveLumenSeat`, `layoutLumenSeatMap` and `createLumenSeatMapView` hold the
  selection rules, the arrow keys, the positions and the spoken names that every adapter shares.
- `bindLumenSeatMap(root)` adds the behavior to rendered markup in a browser and returns its cleanup.
  Astro and Elements call it for you, and React has its own.

See [seat maps](https://github.com/santi020k/lumen/blob/main/docs/form-controls.md#seat-maps) for the
text format, the limits and the server check.

## Studio media workspace

Compose MediaViewport, MediaThumbnail, MediaFilmstrip and ImageComparison modes with the
[Studio media workspace recipes](https://github.com/santi020k/lumen/blob/main/docs/studio-media-workspaces.md). Applications retain
media loading, selection, adjustment algorithms, processing, export and persistence.

## Resources

The `@santi020k/lumen-core/component-delivery` entry provides `componentDeliveryEntries`,
`getComponentEntry`, `componentCssName`, and `reactServerComponents` for tooling that generates
adapter imports. The CLI and Figma exporter share this metadata. Entries describe verified exports
in this release. A missing selective entry requires a catalog fallback.

| Guide                                                                                              | What you will find                                         |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| [Cross-platform architecture](https://github.com/santi020k/lumen/blob/main/docs/cross-platform.md) | Shared foundations, adapter boundaries, and support tiers. |
| [Data visualization](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md)      | Data visualization guidance and examples.                  |
| [Figma token export](https://github.com/santi020k/lumen/blob/main/docs/figma.md)                   | Variables, token export, and Code Connect workflows.       |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)                       | Setup, checks, and contribution workflow.                  |
| [Release history](https://github.com/santi020k/lumen/releases)                                     | Published releases and version notes.                      |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.

The DOM-only `@santi020k/lumen-core/reveal` entry shares reveal threshold normalization and observer
lifecycle across web adapters. `createLumenRevealController(element, { once, threshold })` returns a
`destroy()` cleanup; use the framework components in application code. This helper is intentionally
outside the root entry so native consumers do not traverse browser behavior.

ThemeBuilder accepts `fontFamily: 'sans' | 'serif' | 'mono'` for safe system font stacks and
`elevation: 'flat' | 'default'` to remove shadows or preserve the preset. Omit either to retain
existing typography and elevation. Both are included in CSS and design-token JSON exports.
`exportLumenThemePackFigma` also preserves typography and elevation as appearance variables for paired round trips.

### Responsive chart category labels

`getLumenChartCategoryTicks(labels, { start, end, positions, fontSize })` selects axis labels
without changing source observations. `fontSize` is the rendered SVG font size in user units
(default `11`); use it when a responsive chart increases label size. Long labels are bounded,
and invalid font sizes use the default. Every label is centred on its point or band. Labels are
culled only when centred labels would collide (`minimumGap`, default `8`), keeping an even stride
plus the first and last labels. Pass `bounds` (usually the SVG viewport) to keep edge labels
inside it, and `maximumFontSize` when a compact container draws labels larger; labels then move
inward only as far as needed at that size. Geometry gives edge points a small inline inset
(`inset`, 8 units for line and range charts) instead of shifting labels away from their data.
Range and scatter geometry report their plotting area as `plot` (`top`, `right`, `bottom`,
`left`), and the line-chart model reports `paddingTop`, `paddingRight`, `paddingBottom`, and a
`clip` rectangle that leaves room for markers on the top and bottom gridlines. Preserve full category labels in chart descriptions,
mark titles, and the accessible data table even when the visible axis abbreviates or omits labels.

The web BarChart adapters render regular and compact category-label groups. Container queries
select the compact group below 480px, matching the larger mobile label style without JavaScript.

## Lumen Classic

Use `data-lumen-preset="classic"` for the previous warm-paper and teal appearance while
keeping the redesigned v6 default elsewhere. Import `styles/themes/classic.css` from this
package when using selective styles; full Lumen CSS already includes it. Light/dark follows
the surrounding scheme. Classic restores Montserrat, 6/10/12px radii, historical chart colors
and shadows; explicit preset boundaries keep the new default-only control treatments out.
The new v6 APIs and behavior remain available: Classic is an appearance, not a v5 runtime.

Status colors use the v6 accessible values, so status text meets AA contrast on Classic
surfaces.

## Dashboard presentation contracts

`LumenSectionHeaderSize` is `'sm' | 'md'`; `resolveLumenSectionHeaderSize` defaults unknown input
to `'md'` independently of `resolveLumenHeadingLevel`. `resolveLumenTableNumeric(numeric, sort)`
honors an explicit boolean and otherwise follows `sort === 'number'`. Adapters use its result for
the public `data-numeric` cell marker without changing sorting behavior.

## Sticky banner measurement

Adapters call `connectLumenBanner(element)` once per sticky notice and run its cleanup on
unmount. The document exposes `--ui-banner-height` for site navigation. Each notice receives
`--ui-banner-offset` in document order.

## Named theme packs and design styles

```ts
import { createLumenReadingThemePack, exportLumenThemePackFigma } from '@santi020k/lumen-core'

const pack = createLumenReadingThemePack('aura')
const { modes } = exportLumenThemePackFigma(pack)
```

Each mode carries editable variables and derived text, paint and effect styles. Use `mono` for
square corners and JetBrains Mono. On the web, import `styles/themes/mono.css` and set
`data-lumen-preset="mono"` for the complete component treatment, including compact density.

## Motion scenes

The opt-in `@santi020k/lumen-core/scenes` entry provides `defineLumenScenes`, the
`lumenSceneTags` map, scene attribute helpers and scroll progress math shared by the web
adapters. Pair it with `@santi020k/lumen-core/styles/scenes.css` and follow the
[scene markup guide](https://github.com/santi020k/lumen/blob/main/packages/elements/README.md#motion-scenes).
