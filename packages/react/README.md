<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-dark.svg">
      <img src="https://raw.githubusercontent.com/santi020k/lumen/main/docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen UI · React</h1>

<p align="center">React primitives · Shared styles · Typed component APIs</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@santi020k/lumen-react"><img src="https://img.shields.io/npm/v/@santi020k/lumen-react?style=flat-square&color=0369a0" alt="npm version"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://lumen.santi020k.com/docs/frameworks/react">Documentation</a>
  ·
  <a href="https://www.npmjs.com/package/@santi020k/lumen-react">npm</a>
  ·
  <a href="https://github.com/santi020k/lumen/tree/main/packages/react">Source</a>
  ·
  <a href="https://github.com/santi020k/lumen/issues">Issues</a>
</p>

> **For AI agents:** don't read this whole README. Read the short [AGENTS.md](AGENTS.md) for setup,
> then each component's API in `dist/types/<kebab-name>.d.ts`, about 1 KB each (`ls dist/types` lists
> them). The Lumen MCP server (`npx -y @santi020k/lumen-mcp`) and the `lumen-ui` skill give usage
> contracts.

**Package:** `@santi020k/lumen-react`

**On this page:** [Install](#install) · [Usage](#usage) · [Appearance presets](#appearance-presets) · [Resources](#resources)

<details>
<summary>Browse all sections</summary>

- [Install](#install)
- [Selective imports](#selective-imports)
- [Appearance presets](#appearance-presets)
- [Usage](#usage)
- [Dropdown menus](#dropdown-menus)
- [Tree selection](#tree-selection)
- [Language selection](#language-selection)
- [Forms](#forms)
- [Error states](#error-states)
- [Data visualization](#data-visualization)
- [Next.js and server components](#nextjs-and-server-components)
- [Compatibility wrappers](#compatibility-wrappers)
- [Context navigation](#context-navigation)
- [Optimized images](#optimized-images)
- [QR codes](#qr-codes)
- [Kanban boards](#kanban-boards)
- [Motion](#motion)
- [Glass surfaces](#glass-surfaces)
- [Semantic stat roots](#semantic-stat-roots)
- [Consumer composition recipes](#consumer-composition-recipes)
- [Exact amount fields](#exact-amount-fields)
- [Inline date range calendar](#inline-date-range-calendar)
- [Input-attached date range selection](#input-attached-date-range-selection)
- [Phone presentation in v4](#phone-presentation-in-v4)
- [Combobox keyboard behavior](#combobox-keyboard-behavior)
- [Content flow](#content-flow)
- [Attachment composition](#attachment-composition)
- [Chart datum actions](#chart-datum-actions)
- [Dashboard composition](#dashboard-composition)
- [Hook state updates](#hook-state-updates)
- [Advanced table views](#advanced-table-views)
- [Advanced form workflows](#advanced-form-workflows)
- [Device demonstrations](#device-demonstrations)
- [Visual interactions](#visual-interactions)
- [World map](#world-map)
- [Operational workflows](#operational-workflows)
- [Studio media workspace](#studio-media-workspace)
- [Resources](#resources)

</details>

React components and behavior hooks for Lumen UI, using the shared standalone stylesheet.
Load the foundation and selected component CSS, or retain the full stylesheet convenience option.

See the [shared web form contracts](https://github.com/santi020k/lumen/blob/main/docs/form-controls.md) for value ownership, reset,
submission, disabled state, and event behavior.

Form controls use `visualSize` (`visual-size` in Elements) with `default`, `sm` and `lg`.
Select, PhoneInput and Segmented follow Input and NativeSelect; numeric input/select `size` keeps
its native meaning. See the [v4 migration guide](https://github.com/santi020k/lumen/blob/main/docs/migrating-v3-to-v4.md#form-control-visual-sizing).

## Install

Use Node.js 22.12 or newer and React 19 or newer. This command installs the
latest npm version, Lumen 7. For an app that stays on v6, use the
[v6 examples](https://github.com/santi020k/lumen/tree/v6.1.0/packages/react#install).

```bash
pnpm add @santi020k/lumen-react
```

Import the shared foundation once and component CSS where the component is used. Include styles for
conditional and runtime-inserted content as well as the initial render.

```tsx
import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/button.css'
import { Button } from '@santi020k/lumen-react'

export function ContinueButton() {
  return <Button>Continue</Button>
}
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

```tsx
import '@santi020k/lumen-react/styles.css'
```

For an essential application shell using forms, feedback, tabs, dialogs, calendar, and DataTable,
import `@santi020k/lumen-react/styles/critical.css` instead. It is generated from the canonical
stylesheet and remains materially smaller than the complete catalog.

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

Lumen styles its components, not the document. Paint the page once so plain text and the canvas
follow the active theme:

```css
body {
  margin: 0;
  background: hsl(var(--canvas));
  color: hsl(var(--ink));
  font-family: var(--ui-font);
}
```

## Selective imports

Production builds compact component JavaScript without renaming identifiers or changing the
ES2022 target. Declaration files and public imports retain their existing contracts.

Root imports remain supported. Standalone component entrypoints include `/components/attachments`,
`/components/bullet-chart`, `/components/comparison-chart`, `/components/data-table`,
`/components/date-range-calendar`, `/components/date-range-input`, `/components/expanded-charts`,
`/components/image-comparison`, `/components/interval-charts`, and `/components/virtual-list`.
Import behavior hooks from `/hooks`; use `/server` for the server-safe primitive catalog.
Load the existing stylesheet once, regardless of the import path.

```tsx
import { ImageComparison } from '@santi020k/lumen-react/components/image-comparison'
import { VirtualList } from '@santi020k/lumen-react/components/virtual-list'
```

These entries use the same implementation and types as root imports. Interactive entries retain
`use client` for React Server Component consumers. A smaller module graph does not guarantee a
smaller final bundle: a bundler can already remove unused root exports. Run the repository's
`pnpm run measure:selective-imports` benchmark for the measured comparison.

Each public component also ships a small declaration file at `dist/types/<kebab-name>.d.ts` with its
props, import line and stylesheets; [AGENTS.md](AGENTS.md) describes them.

## Public styling parts

Use `className` on Hero to scope `--ui-hero-title-size`, `--ui-hero-title-measure`,
`--ui-hero-gap` and `--ui-hero-padding-block`. Hero, PageHeader and SectionHeader follow
the preset's heading typography. See [header styling](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md#headers-and-hero-composition).

Use the [shared styling contract](https://github.com/santi020k/lumen/blob/main/docs/styling-contract.md)
for Timeline item tail/dot/content, ThemeToggle sun/moon icons, and WorldMap frame/zoom controls.
ThemeToggle supports `--ui-theme-toggle-icon-size` independently of its control size, and
`--ui-theme-toggle-glow-color` sets the hover border highlight, which defaults to `--accent`.

## Appearance presets

Use a scoped `data-lumen-preset="glass"` container, or select a preset with `useThemeBuilder`. Add `data-lumen-palette` for colors generated with `createLumenPalette` from `@santi020k/lumen-core`. See [appearance presets](https://github.com/santi020k/lumen/blob/main/docs/appearance-presets.md) for theme overrides, custom palettes and explicit glass surfaces.

## Usage

```tsx
import { Button, Card, Input, Label } from '@santi020k/lumen-react'

export function SubscribeForm() {
  return (
    <Card>
      <Label htmlFor="email">Email</Label>
      <Input id="email" type="email" placeholder="you@example.com" />
      <Button>Subscribe</Button>
    </Card>
  )
}
```

`PhoneInput` uses a controlled international phone model. Restrict the picker by passing
`countryOptions` (`LumenPhoneCountry[]` from `getLumenPhoneCountry`); omit it for every supported
country:

```tsx
const colombia = getLumenPhoneCountry('CO', { locale: 'en-US' })
if (!colombia) throw new Error('Missing Colombia metadata')

const [phone, setPhone] = useState(() => createEmptyLumenPhoneNumber(colombia))

<PhoneInput value={phone} onValueChange={setPhone} locale="en-US" />
```

`PhoneInput` loads the phone engine, libphonenumber-js with its metadata, after it renders. Until
then it accepts typing and country choices, keeps the number as typed and shows no validation error;
once the engine loads, it formats and validates the number and calls `onValueChange` again.
Streaming server rendering and hydration wait for the engine. With `renderToString` or
`renderToStaticMarkup`, await `loadLumenPhoneEngine` from `@santi020k/lumen-core/phone-loader`
before rendering to send the formatted number.

## Additional React parts in v7

`IconButton` uses the icon size of `Button` and requires a nonempty `aria-label`. Import it
from the package root or the `/components/button` entry. `TabsContent` is an alias for `TabsPanel`.

`DialogDescription` renders a paragraph. Each mounted description contributes its ID to the nearest
dialog's `aria-describedby`. Pass a matching explicit ID and `aria-describedby` for server rendering.
Both the root and `/components/dialog` export the part.

`TableHeader`, `TableBody` and `TableRow` forward refs and native attributes to `thead`, `tbody`
and `tr`. Keep the native table inside the scrolling wrapper.

```tsx
;<Table>
  <table>
    <TableHeader>
      <TableRow>
        <th scope="col">Project</th>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <td>Lumen</td>
      </TableRow>
    </TableBody>
  </table>
</Table>
```

## Dropdown menus

Compose dropdown menus from the public trigger, content, item, and separator parts. Items close the
menu after a successful selection; preventing the item's click event keeps it open. Disabled items
remain unavailable, and `status` adds short trailing context to the item.

Disclosure keyboard navigation skips hidden or inert regions, invisible controls, and native
disabled controls, including a disabled fieldset. Available controls in a fieldset's first legend
retain their native keyboard behavior; removing `inert` makes a region available again.

Mentions keeps suggestion navigation on the textarea through `aria-activedescendant`; suggestion
buttons are excluded from the Tab sequence while Enter and pointer selection still insert a mention.

Select and `useSelect` treat Space like Enter on the trigger and options unless it continues an
active typeahead query, focus the target option after the opened listbox renders, and close the
listbox when focus leaves the field. Select passes its
`aria-label` or `aria-labelledby` to the listbox as well as the trigger. Without either, the trigger
and listbox are named from a `<label for>` or wrapping label associated with the Select `id`.
Clicking that label focuses the visible trigger instead of the hidden native control, and focus
that reaches the native control through validation or `focus()` moves to the trigger.

Select reads declarative `<option>` and `<optgroup>` children when `options` is omitted; a
disabled group disables its options. When both are provided, `options` drives the listbox. Localize
the trigger text with `placeholder` and the empty listbox with `emptyMessage`.
While nothing is selected, or a controlled `value` matches no option, the native control keeps an
empty value, so forms never submit an option the person did not choose and `required` reports a
missing value.

```tsx
<Label htmlFor="city">City</Label>
<Select emptyMessage="No cities yet" id="city" name="city" placeholder="Choose a city">
  <option value="bog">Bogotá</option>
  <optgroup label="Andes">
    <option value="med">Medellín</option>
  </optgroup>
</Select>
```

```tsx
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@santi020k/lumen-react'

;<DropdownMenu>
  <DropdownMenuTrigger>Download</DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem>macOS</DropdownMenuItem>
    <DropdownMenuItem>Windows</DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem disabled status="Soon">
      Android
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

## Confirmation popovers

`Popconfirm` accepts one trigger element (including a single-child fragment) or a text label.
Text and noninteractive intrinsic elements are wrapped in a native button.
Custom trigger components must forward their ref and DOM event/ARIA props to the actual control.
It opens a named dialog, initially focuses Cancel, and restores trigger focus after dismissal
when focus was inside the panel. Disabled triggers do not open it. Escape and outside presses
close without invoking either action callback.

```tsx
;<Popconfirm title="Delete this record?" onConfirm={() => deleteRecord()}>
  <Button variant="destructive">Delete</Button>
</Popconfirm>
```

Use `defaultOpen` for an initial uncontrolled state or `open` and `onOpenChange` for controlled
state. `onConfirm` and `onCancel` receive a React button mouse event; call `event.preventDefault()`
to keep the confirmation open (for example, while application-owned validation fails). A callback
requesting closure does not override a controlled `open` value. Supply translated `title`,
`confirmLabel`, and `cancelLabel` text. `onCancel` handles the Cancel action; it is no longer
forwarded as a generic root DOM cancellation handler.

## Transfer lists

`Transfer` moves checked items between labeled source and target lists using native checkboxes
and buttons. `items` and `targetItems` supply the item catalog; keys must be unique across both
arrays. If duplicate keys are supplied, the first item wins. Missing target keys are ignored.
Set an item's `disabled` flag to prevent moving it, or disable the whole transfer with `disabled`.

```tsx
;<Transfer
  items={[
    { key: 'read', label: 'Read' },
    { key: 'write', label: 'Write' }
  ]}
  name="permissions"
  onValueChange={setSelectedPermissions}
  value={selectedPermissions}
/>
```

Without `value`, membership is local state initialized by `defaultValue`, or by `targetItems`
keys when `defaultValue` is omitted. Changing those initial keys deliberately resets membership;
recreating arrays with the same keys preserves moves. Updating item labels or availability
updates the rendered catalog. With `value`, the application owns the target keys and receives
requested membership through `onValueChange`; target membership never changes until the
owner updates `value`. Checked rows are temporary move selections and clear after an accepted move. A controlled
request that the owner declines keeps the checks and focused action available. Accepted keyboard
moves focus a moved checkbox unless application code has moved focus elsewhere.

`name` submits one hidden form field per target key. A disabled transfer submits no fields.
Form reset restores uncontrolled initial membership and clears checks, respecting a canceled
reset; controlled membership stays application-owned. Supply translated `sourceTitle` and
`targetTitle` labels, which also name each list, and a translated `emptyLabel` for the message an
empty list shows (`No items` by default); move buttons use the same `Move to …` naming convention
as Astro.

## Tree selection

Use `TreeSelect` for a single choice from a hierarchy. Give each node a unique string `value`,
a `label` and optional `children`. Parents and leaves are selectable. Setting `disabled` on a
node disables its descendants. The control's `disabled` prop also excludes it from form submission.

```tsx
;<TreeSelect
  defaultValue="drafts"
  name="destination"
  placeholder="Choose destination"
  treeData={[
    { value: 'projects', label: 'Projects', children: [{ value: 'drafts', label: 'Drafts' }] },
    { value: 'archive', label: 'Archive' }
  ]}
/>
```

Opening the tree focuses the selected or first enabled node. Up/Down and Home/End move focus.
Branches start expanded. Left collapses a branch or moves to its parent. Right expands a
branch or moves to its first enabled child. Enter or Space selects the focused node.
Escape returns focus to the trigger. Pass
`aria-label` or `aria-labelledby` to give the control a persistent accessible name.

Use `value` and `onValueChange(value)` for controlled selection. Activating an option also emits
a bubbling `ui:tree-select-change` event with `{ value }` in its detail. The trigger and named
form field reflect the accepted value. When its node is absent, the trigger displays the
placeholder and the form submits an empty string. Resetting the form restores the uncontrolled
default and closes the tree. A canceled reset preserves both selection and disclosure.

## Language selection

`LanguageToggle` cycles through an ordered locale list and generates an accessible label that
describes the current and next languages. Uncontrolled usage synchronizes
`document.documentElement.lang` and can restore the selection from `storageKey` when browser
storage is available.

```tsx
import { LanguageToggle } from '@santi020k/lumen-react'

const locales = [
  { label: 'English', value: 'en' },
  { label: 'Español', value: 'es' }
]

<LanguageToggle
  defaultValue="en"
  locales={locales}
  storageKey="site-language"
/>
```

Pass `value` and `onValueChange` when the application owns locale state. Controlled usage requests
the next value without changing document language or browser storage; update those application
concerns alongside the controlled value. `useLanguageToggle` exposes the same contract through
`value`, `currentLocale`, `nextLocale`, and `selectNext` for custom controls. Both forms use English
and Spanish defaults when `locales` is omitted.

## Voice notes

Import `@santi020k/lumen-react/styles/components/voice-recorder.css` and render
`<VoiceRecorder name="voice" label="Voice note" onRecordingChange={({ file }) => setNote(file)} />`.
Use a multipart form to submit the file. Discarding a note clears it.
See [recording and attaching voice notes](../../docs/visual-interactions.md#voice-recorder).

## Forms

Give `Form` a `submit` function and it runs the whole form: validation, errors, pending state and
focus. Give `Field` a `label` and it renders the label, the required mark, the `hint` and the error,
and wires them to its one control.

```tsx
import { Button, ErrorSummary, Field, Form, Input } from '@santi020k/lumen-react'

export const InviteForm = () => (
  <Form
    failureMessage="We could not send the invite. Try again."
    onSuccess={form => form.reset()}
    submit={async values => sendInvite(values.get('email'))}
  >
    {({ pending }) => (
      <>
        <ErrorSummary />
        <Field hint="We send the invite here." label="Email" name="email" required>
          <Input type="email" />
        </Field>
        <Button loading={pending} type="submit">
          Send invite
        </Button>
      </>
    )}
  </Form>
)
```

- A control validates when it loses focus. Once its error shows, it validates on every edit.
- An invalid submit shows every error, fills the `ErrorSummary` and focuses it. Without a summary,
  focus goes to the first invalid control. `ErrorSummary` reads the form's errors by itself.
- `submit` receives the `FormData`. Resolve with field or form errors, such as
  `{ email: 'That email is taken.' }`, to show them; each stays until its value changes. Resolve with
  nothing for success. A rejection shows `failureMessage` and keeps every value.
- Repeated submits do nothing while a request is pending.
- `validate` checks the values as a whole. Its errors show with the native ones and leave once any
  edit fixes them. See [rules across fields](#rules-across-fields).
- `messages` replaces the browser's text for native constraints, which follows the browser's language:
  `<Form messages={resolveLumenValidationMessages('es')}>`. A control's own `data-error-*` attribute wins.
- For a server action, pass its state as `errors` instead of `submit`: `<Form action={formAction}
  errors={state.errors}>`. Keep the object's identity between renders, as `useActionState` does.

A `Field` can also take a function child, `{control => <Input {...control} />}`, when the control is
nested or isn't the only child. Without `label`, `Field` renders only its children. Without
`submit`, `errors`, `validate`, `messages` or a function child, `Form` is a plain form for `useFormValidation`, React Hook Form
or your own state. Native-backed controls forward refs to their submitted DOM controls and work
directly with React Hook Form's `register()`. Choose one validation owner per form.

### Controlled fields with other form libraries

Use `useLumenTextField` for text inputs or `useLumenField` for value-based controls when a hook already owns the value and you need a custom field layout.
The library decides when to show an error. Lumen links the label, control and visible error,
and keeps any hint IDs you pass in `describedBy`. For a single native input with React Hook
Form, `register()` inside a labelled `Field` is usually simpler.

```tsx
import { Field, FieldError, Input, Label, useLumenTextField, type LumenFieldOptions } from '@santi020k/lumen-react'

function EmailField(props: LumenFieldOptions<string>) {
  const email = useLumenTextField(props)

  return (
    <Field invalid={email.invalid}>
      <Label {...email.labelProps}>Email</Label>
      <Input {...email.inputProps} type="email" />
      <FieldError {...email.errorProps} />
    </Field>
  )
}
```

With [TanStack Form](https://tanstack.com/form/latest/docs/framework/react/quick-start),
initialize `email` to `''` and render the component inside `form.Field`. This example uses
a validator that returns a string. For schema errors, pass the issue's message.

```tsx
;<form.Field name="email" validators={{ onBlur: ({ value }) => (value ? undefined : 'Enter an email.') }}>
  {field => (
    <EmailField
      name={field.name}
      value={field.state.value}
      onValueChange={field.handleChange}
      onBlur={field.handleBlur}
      error={field.state.meta.errors[0]}
    />
  )}
</form.Field>
```

For controls that accept `value` and `onValueChange`, spread `controlProps` directly.
With React Hook Form's `useController`, forward the ref to the focusable input and keep the
disabled state. Initialize `amount` to a string in the parent form's `defaultValues`.

```tsx
import { AmountField, Field, FieldError, Label, useLumenField } from '@santi020k/lumen-react'
import { type Control, useController } from 'react-hook-form'

function Price({ control }: { control: Control<{ amount: string }> }) {
  const { field, fieldState } = useController({ control, name: 'amount' })
  const amount = useLumenField({
    name: field.name,
    value: field.value,
    onValueChange: field.onChange,
    onBlur: field.onBlur,
    invalid: fieldState.invalid,
    error: fieldState.error?.message
  })

  return (
    <Field invalid={amount.invalid}>
      <Label {...amount.labelProps}>Price in USD</Label>
      <AmountField {...amount.controlProps} ref={field.ref} disabled={field.disabled} />
      <FieldError {...amount.errorProps} />
    </Field>
  )
}
```

### Rules across fields

`validate` receives the `FormData` and returns field or form errors, or nothing. Pass a function, or a
Zod, Valibot or ArkType schema through `createLumenSchemaValidator`:

```tsx
import { createLumenSchemaValidator } from '@santi020k/lumen-core'
import { Button, ErrorSummary, Field, Form, Input } from '@santi020k/lumen-react'
import { z } from 'zod'

const tripSchema = z
  .object({ end: z.iso.date(), start: z.iso.date() })
  .refine(trip => trip.end >= trip.start, { message: 'Choose an end date after the start date.', path: ['end'] })

const validateTrip = createLumenSchemaValidator(tripSchema)

export const TripForm = () => (
  <Form submit={saveTrip} validate={validateTrip}>
    <ErrorSummary />
    <Field label="Start" name="start" required>
      <Input type="date" />
    </Field>
    <Field label="End" name="end" required>
      <Input type="date" />
    </Field>
    <Button type="submit">Save trip</Button>
  </Form>
)
```

It runs on every edit and answers synchronously, so return errors that need a request from `submit`.
It also runs while fields are still empty. The schema reads one entry per field name; pass `toInput`
as the second argument for lists, numbers, checkboxes or nested values. `DialogForm` accepts
`validate` and `messages` too. For steps, repeatable rows or draft tracking, use the
[workflow hooks](../../docs/powerful-forms.md).

Choose a coordinated `preset` on `Form` or `DialogForm` and set `density` once for the whole form.
Import the labelled controls from `@santi020k/lumen-react/form-controls`. They pass native attributes
to the underlying control and connect its label, hint and error through `Field`.

```tsx
import { Button, Form, FormActions } from '@santi020k/lumen-react'
import { FieldRow, SelectField, TextField, TextareaField } from '@santi020k/lumen-react/form-controls'

;<Form preset="soft" density="comfortable" method="post">
  <FieldRow columns={2}>
    <TextField label="Name" name="name" required />
    <SelectField label="Role" name="role" options={['Writer', 'Editor']} />
  </FieldRow>
  <TextareaField label="Bio" name="bio" hint="Shown on your profile." />
  <FormActions>
    <Button type="reset" variant="secondary">
      Discard
    </Button>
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
rows. The four are also in the `/server` entry. Import `styles/components/field-group.css` and the
matching file for each one you use. See [form looks](https://github.com/santi020k/lumen/blob/main/docs/form-controls.md#form-looks).

```tsx
;<Form fieldVariant="underline">
  <FormSection title="Profile" description="People see this on your public page.">
    <Field>
      <Label htmlFor="name">Name</Label>
      <Input id="name" name="name" />
    </Field>
  </FormSection>
  <FormActions status={dirty ? 'Unsaved changes' : ''} sticky>
    <Button type="submit">Save changes</Button>
  </FormActions>
</Form>
```

`useFormValidation` fills each `FieldError` on an invalid submit and focuses the first invalid
control. The browser's own validation bubble appears only when that control's `FieldError` shows no
message, so the two never repeat each other. A marked control is checked again on every edit.

Validation clears only the errors it added. A message your server rendered stays when its valid field
loses focus and after a reset; if the field fails a native check, the new message replaces it. An
accepted reset clears the added errors, and a canceled one changes nothing. If you pass your own
`onReset` after spreading `formProps`, call `formProps.onReset` from it.

Native form resets defer past the browser's default action and honor a cancelled `reset` event:
`DatePicker`, `DateRangeInput`, `PhoneInput`, `InputOTP`, `SeatMap`, and `Combobox` only restore uncontrolled defaults when
the reset is not prevented, and leave a controlled `value` untouched. `DatePicker` calendar
selection fires the native `onChange` exactly once, matching typed input, and restores trigger focus
only when the consumer has not moved focus elsewhere or reopened/disabled the control. `DateRangeInput` attaches
its reset listener even without `name`, honoring an explicit `form` id as well as the nearest
ancestor form. `Segmented` controls default to `name="segmented"`; when rendering multiple `Segmented`
instances within the same form or page, assign a distinct explicit `name` to each control so their
radio groups remain independent in the DOM and form submission.

For controlled composites, install the optional adapter:

```bash
pnpm add @santi020k/lumen-react-hook-form react-hook-form@^7.76.0
```

It exports adapters for `AmountField`, `Select`, `DatePicker`, `InputOTP`, and `ListBox`. React Hook Form owns
validation, dirty/touched state, and submission state in this mode; do not also mount
`useFormValidation` unless two validation sources are intentional.

Zod and Yup schemas work through the official `@hookform/resolvers` package. Schema libraries stay
optional application dependencies; Lumen consumes the resulting React Hook Form field errors
without wrapping or changing the resolver contract.

See the [forms guide](https://lumen.santi020k.com/docs/forms/react-hook-form) for typed examples.

`ListBox` exposes a single focusable list with `label`, `aria-label`, or `aria-labelledby` naming.
External labels targeting its `id` and wrapping labels also name the visible list; explicit names take precedence.
Its native select retains form submission and required validation while staying out of the tab order
and accessibility tree. An unselected required single list remains invalid until a choice is made;
validation focuses the visible list. Canceled form resets preserve the current selection, and
`aria-activedescendant` identifies the enabled option reached by keyboard navigation.

## Pending buttons

`Button loading` shows a spinner and sets `aria-busy` and `aria-disabled` instead of the native
`disabled` attribute, so a focused button keeps keyboard focus while its request runs. It ignores
clicks until loading ends, which also blocks form submission, including Enter in a text field, and
`onClick` isn't called. With `asChild`, the child gets the same state and stays focusable. Use
`disabled` for an action that is unavailable; it also removes the button from the tab order.

```tsx
;<Button loading={saving} onClick={saveView}>
  Save view
</Button>
```

## Error states

Use `ErrorState` as a visible fallback when a page or region cannot show its primary content. It can
be rendered by an application or router error boundary, but Lumen does not catch exceptions, log
diagnostics, or decide whether retrying is safe.

```tsx
;<ErrorState
  actions={<Button onClick={reload}>Try again</Button>}
  description="Check your connection and try again."
  title="Could not load projects"
/>
```

For a missing page, set `kind="not-found"`. It shows the file-question-mark icon with the default
title "Page not found" and a short description. `homeHref` adds a primary `ButtonLink` home before
any other actions, named by `homeLabel` (default "Go to the home page"). Pass `title`,
`description` and `homeLabel` to localize the copy, or `description=""` to show none.

```tsx
export default function NotFound() {
  return <ErrorState headingLevel={1} homeHref="/" kind="not-found" layout="page" />
}
```

See the repository [React error-handling guide](https://github.com/santi020k/lumen/blob/main/docs/error-handling.md#react) for the complete
example, error-boundary ownership, announcement behavior, and verification guidance.

`ErrorBoundary` is a React-only adapter utility, not a cross-framework catalog component. It catches
render errors in its children and, by default, shows a politely announced `ErrorState` with a retry
`Button`. The default copy never includes the thrown message or stack; localize it with `title`,
`description`, and `retryLabel`, and record diagnostics through `onError(error, info)`.

```tsx
import { ErrorBoundary } from '@santi020k/lumen-react'

;<ErrorBoundary
  onError={(error, info) => reportError(error, info.componentStack)}
  onReset={() => queryClient.resetQueries({ queryKey: ['projects'] })}
  resetKeys={[projectId]}
  retryLabel="Try again"
  title="Could not load projects"
>
  <ProjectList projectId={projectId} />
</ErrorBoundary>
```

`fallback` replaces the default with a node or a render function receiving `{ error, reset }`; any
error details you show from it must be sanitized first. The retry action and a change to any
`resetKeys` entry (compared with `Object.is`) clear the error, render the children again, and call
`onReset`. Like every React error boundary, it does not catch errors from event handlers, async
work, or server rendering.

For long articles, `Anchor` accepts optional `depth`, `index`, and `description` metadata plus an
`activationOffset`. It synchronizes the current link on click and scroll. `ScrollProgress` tracks
the document without requiring a separate hook. Its `tone` prop accepts `brand` (default),
`accent`, `success`, `warning`, `danger` or `ink`; the root `--ui-scroll-progress-color` custom
property sets any other bar color without descendant selectors. The activation line uses the greater of
`activationOffset` and the root `scroll-padding-top` plus each heading's `scroll-margin-top`, with a
one CSS pixel rounding tolerance. Live styles keep enlarged text and responsive headers aligned
with native fragment navigation. A page that cannot scroll keeps its first visible section current.

Activating an ordinary local link moves focus to its destination while preserving native hash
scrolling and history. A heading receives temporary `tabindex="-1"`, removed on blur; authored
tab order is preserved. Canceled clicks, modifier keys, downloads, and other browsing targets
keep their normal behavior. Passive scrolling only updates the current link and never moves focus.

For article reading, `ScrollProgress targetId="article-id"` measures the selected content element.
Omitting the prop or referencing a missing element retains document progress. Measurements refresh
on scrolling, resize, and content reflow. The selective export is
`@santi020k/lumen-react/components/scroll-progress`.

```tsx
import { Anchor, ScrollProgress } from '@santi020k/lumen-react'

<ScrollProgress aria-label="Article reading progress" />
<Anchor items={[
  { depth: 2, href: '#install', label: 'Install' },
  { depth: 3, href: '#react', label: 'React' }
]} />
```

Use `CopyButton` for clipboard actions on generated names, descriptions, messages, and links. Pass
either a `value` or a `target` selector; `toast` opts into Lumen Toast feedback.

```tsx
;<CopyButton
  copiedContent="Link copied"
  recoveryLabel="Select and copy the link"
  size="sm"
  value="https://lumen.santi020k.com"
  variant="default"
  toast
>
  Copy link
</CopyButton>
```

`CopyButton` shares `Button` presentation variants and sizes. `copiedContent` and `errorContent`
customize its visible feedback while the localized label props remain the accessible announcement.
Stable `data-slot` hooks expose the idle, copied, and error parts.

Manual recovery renders beside the trigger in DOM order. Use a vertical Lumen `Stack` with
`align="start"` for separate copy actions so a recovery field does not stretch neighboring buttons.

Wrap React copy actions in `ToastProvider` to display their optional toast feedback. Target selectors
resolve in the clicked button's owning document, including iframe portals. Updating a closing or moved
toast reapplies the destination viewport limit without dismissing toasts in another placement.

Pass a localized `recoveryLabel` to React `CopyButton`, or `recovery-label` to
`lumen-copy-button`, to offer manual selection when clipboard access fails. The labelled read-only
field retains the complete value after transient feedback resets, selects its text on focus, and
clears after a successful retry. Changing the value, target selector, or recovery label clears stale
recovery. Missing or invalid targets produce error feedback without an empty recovery field.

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

Use `interactive`, `syncGroup`, and optional `cursor`/`onCursorChange` on `LineChart`. A supplied
`cursor` is controlled; the owner must accept requests before the selection changes.

`Sparkline`, `BarChart`, `LineChart`, `PieChart`, `ScatterChart`, `Heatmap`, `RangeChart`, and
`ComboChart` use the shared chart contracts and
render without an external charting dependency. Data charts expose a revealable semantic table by
default. `PieChart` accepts one series and defaults to a donut presentation.

Every chart includes a factual screen-reader summary by default and accepts `summary` for more
useful domain context. See [data visualization](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md) for selection,
missing-data, live-data, and accessibility guidance.

```tsx
import { LineChart } from '@santi020k/lumen-react'

const series = [{
  id: 'views',
  label: 'Views',
  data: [{ x: 'Mon', y: 42 }, { x: 'Tue', y: 68 }]
}]

<LineChart aria-label="Views by day" heading="Website traffic" series={series} />
```

## Next.js and server components

React Select (including custom `useSelect` roots), DatePicker, Calendar (including custom
`useCalendar` roots), InputOTP, SeatMap, ListBox, and a `collapse="sheet"` Sidebar render
`data-ui-owner="react"`. The Astro runtime and Elements enhancers skip owned roots, so React islands
keep their ids, labels, and state on pages that also load those runtimes.

The package entry is marked as a client module because the full catalog includes stateful
components and behavior hooks. Next.js Server Components can import and render Lumen components;
Next keeps the Lumen subtree behind the client boundary instead of evaluating React client APIs in
the server runtime.

```tsx
// app/page.tsx — this file remains a Server Component.
import { Badge, Card } from '@santi020k/lumen-react'

export default function Page() {
  return (
    <Card>
      <Badge>Ready</Badge>
      Server-rendered page content
    </Card>
  )
}
```

This boundary is specific to React environments that recognize the `"use client"` directive.
Other React applications continue to consume the same package and exports normally.

For stateless primitives that should execute directly in a React Server Component, use the
server-safe entrypoint:

```tsx
import { Badge, Progress, Skeleton } from '@santi020k/lumen-react/server'

export default function Status() {
  return (
    <section>
      <Badge variant="success">Ready</Badge>
      <Progress aria-label="Migration progress" value={72} />
      <Skeleton aria-label="Loading activity" />
    </section>
  )
}
```

Skeleton accepts `shape` (`rectangle`, `text`, `circle`), `width`, `height`, and `animation`
(`shimmer`, `pulse`, `none`). Add `pattern="dots"` to any shape for a fixed grid of dots.
The Dots theme uses this grid by default. Set `pattern="solid"` to keep a continuous fill.
Numeric sizes are pixels, and explicit heights can be smaller than the
1rem default. Unnamed Skeletons and Spinners are decorative; wrap a group in one `role="status"`
region instead of naming each placeholder.

The server entrypoint contains Badge, Card and its compound parts, Container, Direction, Grid,
Input, Label, Progress, Separator, Skeleton, Spinner, Stack, Textarea, Typography, and
VisuallyHidden plus the component-name metadata. The package root reuses those exact
implementations and remains the full client catalog. Import interactive primitives, hooks, or
stateless primitives that receive event handlers from the root entrypoint inside a Client
Component.

`DatePicker` reopens its calendar on the current selected month, including controlled values loaded
while it was closed. The visible trigger receives `aria-invalid`, `aria-describedby`, and
`aria-errormessage`. Native validation feedback clears after a valid update or an uncanceled reset;
explicit application validation attributes remain authoritative.

## Compatibility wrappers

Spread `lumenButtonLinkPresets` or `lumenActionGroups` from `@santi020k/lumen-core` onto
[links](https://lumen.santi020k.com/docs/components/button-link) and
[action groups](https://lumen.santi020k.com/docs/components/button-group#action-groups).
`ButtonLink` accepts `showArrow` and `newTab` even with `asChild`. Opening a new tab adds
`noreferrer noopener` and changes the optional arrow to point up and right.

The common wrapper primitives preserve their underlying DOM handles with React 19's ref-as-prop
contract. `Button`, `ButtonLink`, `Link`, `Input`, `Textarea`, `Label`, `Badge`, `Card`, and
`Skeleton` accept `ref` directly. Use `Button asChild` or `ButtonLink asChild` to apply the
corresponding contract to one existing React element without adding another DOM node:

```tsx
import { Button, ButtonLink, NativeSelect } from '@santi020k/lumen-react'
import NextLink from 'next/link'

<Button asChild variant="secondary">
  <NextLink href="/projects">Projects</NextLink>
</Button>

<ButtonLink asChild variant="ghost">
  <NextLink href="/docs">Docs</NextLink>
</ButtonLink>
```

`Input` and `NativeSelect` keep the native numeric `size` attribute. Use `visualSize="sm"` or
`visualSize="lg"` for Lumen's visual size modifiers:

```tsx
<Input size={32} visualSize="sm" />
<NativeSelect size={8} visualSize="lg" />
```

## Breadcrumb trails

Pass `items` to render the semantic `<nav><ol>` trail. The first item marked `current`, otherwise
the last item, renders with `aria-current="page"` and no link; ancestors without `href` render as
text. Labels accept React nodes. Children keep working when `items` is omitted.

```tsx
;<Breadcrumb
  items={[{ label: 'Docs', href: '/docs' }, { label: 'Components', href: '/docs/components' }, { label: 'Breadcrumb' }]}
/>
```

## Context navigation

Use `ContextNavigation` below a primary header when links change with a selected platform,
product, or workspace. Pass the stable selector or identity through `context` and compose the
related links with one independently named `NavigationMenu`. Long link sets scroll horizontally.

```tsx
import { ContextNavigation, NativeSelect, NavigationMenu } from '@santi020k/lumen-react'

;<ContextNavigation
  context={
    <NativeSelect aria-label="Documentation platform" visualSize="sm">
      <option>Web</option>
      <option>Apple</option>
      <option>Android</option>
    </NativeSelect>
  }
>
  <NavigationMenu aria-label="Web documentation" variant="unstyled">
    <a href="/docs/web" aria-current="page">
      Overview
    </a>
    <a href="/docs/components">Components</a>
    <a href="/docs/web/playground">Playground</a>
  </NavigationMenu>
</ContextNavigation>
```

Use `Icon` for Lucide icons by name across framework adapters.

```tsx
import { Button, Icon } from '@santi020k/lumen-react'

export function SettingsButton() {
  return (
    <Button variant="secondary">
      <Icon name="wand-sparkles" decorative />
      Generate
    </Button>
  )
}
```

## Responsive app shell

`Sidebar collapse="sheet"` stays in the page flow from 48rem and becomes an off-canvas popover below
that width, so it requires an `id`. Point a `SidebarTrigger` at that `id`, usually from the
`AppHeader` leading slot. The native Popover API opens it before hydration and closes it on Escape
or an outside press; React also closes it after a link inside is followed, when focus leaves it, and
when the viewport widens. The trigger hides itself from 48rem and in browsers without popover
support, where the sidebar stays in the page flow.

```tsx
import '@santi020k/lumen-react/styles/components/app-header.css'
import '@santi020k/lumen-react/styles/components/sidebar.css'
import '@santi020k/lumen-react/styles/components/sidebar-item.css'
import '@santi020k/lumen-react/styles/components/sidebar-trigger.css'

import { AppHeader, Sidebar, SidebarItem, SidebarTrigger } from '@santi020k/lumen-react'

export function ProjectsShell() {
  return (
    <>
      <AppHeader leading={<SidebarTrigger target="app-nav" />}>Projects</AppHeader>
      <Sidebar aria-label="App" collapse="sheet" id="app-nav">
        <nav aria-label="Workspace">
          <SidebarItem current href="/projects" label="Projects" />
          <SidebarItem href="/settings" label="Settings" />
        </nav>
      </Sidebar>
    </>
  )
}
```

`SidebarTrigger` renders a ghost icon `Button` named "Menu"; set `label` to rename it, or pass
children to replace the icon and name. Use `action="close"` for a close button inside the sidebar.
Without `collapse`, `Sidebar` keeps its in-flow markup and needs no `id`.

## Responsive site header

`SiteHeader` collapses its navigation and actions behind a menu button below a 40rem header width.
The default `collapse="panel"` opens them below the brand. `collapse="sheet"` opens them in an
off-canvas native popover from the inline-end edge, with a close button named by `closeLabel`
(default "Close menu"). The Popover API opens the sheet before hydration; React moves focus into it,
closes it after a link is followed, when focus leaves it, and when the header widens, and returns
focus to the menu button. Browsers without popover support keep the links inline.

```tsx
import '@santi020k/lumen-react/styles/components/site-header.css'

import { SiteHeader } from '@santi020k/lumen-react'

export function MarketingHeader() {
  return (
    <SiteHeader brand={<a href="/">Acme</a>} collapse="sheet" navLabel="Main">
      <a aria-current="page" href="/">
        Home
      </a>
      <a href="/pricing">Pricing</a>
    </SiteHeader>
  )
}
```

Do not build a separate mobile menu from `Dialog`, `Sheet` or `Drawer` for a site header.

## Translated pages and install commands in Lumen 7

Add `href` to the locales for route navigation. Without destinations, the existing language
button still cycles in place. The segmented variant marks the active translation with
`aria-current="page"`.

```tsx
<LanguageToggle value="en" variant="segmented" locales={[
  { label: 'English', value: 'en', href: '/en/' },
  { label: 'Español', value: 'es', href: '/es/' }
]} />
<SiteHeader
  currentPath="/docs"
  items={[{ label: 'Learn', children: [{ label: 'Docs', href: '/docs' }] }]}
  collapsed={<a href="/docs">Docs</a>}
/>
<InstallCommand managers command="@santi020k/lumen-react" />
```

The header publishes its measured height
as `--ui-site-header-offset` on its parent. With `managers`, pass only package names or arguments.
Use `operation="dev"` for development dependencies or `operation="exec"` for a package runner.
The selected manager updates every opted-in command and its copy button on the page.

## Site footer

`SiteFooter` lays out a brand column, link groups inside a footer navigation landmark, and a bottom
row. Add one `SiteFooterGroup` per group: `title` renders its heading (an `h2` unless you set
`headingLevel`) and `links` renders the list, or pass `li` children instead. `colophon` holds the
copyright and credit line, and `legal` holds legal links. Both components render on the server.

```tsx
import '@santi020k/lumen-react/styles/components/site-footer-group.css'

import { SiteFooter, SiteFooterGroup } from '@santi020k/lumen-react'

const productLinks = [
  { href: '/docs', label: 'Docs' },
  { href: '/pricing', label: 'Pricing' }
]

export function MarketingFooter() {
  return (
    <SiteFooter brand={<a href="/">Acme</a>} colophon={<p>© 2026 Acme</p>} legal={<a href="/privacy">Privacy</a>}>
      <SiteFooterGroup links={productLinks} title="Product" />
    </SiteFooter>
  )
}
```

## Site search dialog

For a [static JSON index](../core/README.md#static-site-search), import
`createLumenStaticSearchProvider` from `@santi020k/lumen-react/components/search-dialog` and use
`createLumenStaticSearchProvider('/search.json')` as the provider below. Create it once so the
loaded index can serve later queries.

`SearchDialog` is a modal site search, and `SearchDialogTrigger` is the header control that opens
it. Pass the provider as `search`: it receives the trimmed query and an `AbortSignal`, and returns
`{ href, title, description? }` results, directly or as a promise. A newer query, closing the
dialog, or unmounting it aborts the signal, and late responses are ignored. Keep the provider
stable: define it outside the component or wrap it in `useCallback`, because a new function runs
the open query again. Import both components from the package root or from
`@santi020k/lumen-react/components/search-dialog`, which also exports the `LumenSearchProvider`
and `LumenSearchResult` types.

```tsx
'use client'

import '@santi020k/lumen-react/styles/components/search-dialog.css'
import '@santi020k/lumen-react/styles/components/search-dialog-trigger.css'

import {
  type LumenSearchResult,
  SearchDialog,
  SearchDialogTrigger
} from '@santi020k/lumen-react/components/search-dialog'

const pages: LumenSearchResult[] = [
  { description: 'Add Lumen to a React app.', href: '/guides/install/', title: 'Install' },
  { href: '/guides/themes/', title: 'Themes' }
]

const searchPages = (query: string) => pages.filter(page => page.title.toLowerCase().includes(query.toLowerCase()))

export function SiteSearch() {
  return (
    <>
      <SearchDialogTrigger fallbackHref="/search/" target="site-search" />
      <SearchDialog id="site-search" search={searchPages} />
    </>
  )
}
```

Before hydration and without JavaScript, the trigger is a plain link to `fallbackHref`, and a
modified click such as Ctrl+click still follows it. Once the dialog mounts, the trigger opens it and
shows a Ctrl K or ⌘K hint, and Ctrl+K or Command+K opens it outside text fields; set
`shortcut={false}` when the app already uses that shortcut. Set `search` inside a Client Component,
as above, because a Server Component can't pass a function as a prop. Without `search`, the dialog
dispatches the cancelable `ui:search-dialog-request` event, which `bindLumenSearchDialog` from
`@santi020k/lumen-core` answers. Throwing or rejecting shows a Retry search button; `labels`
localizes every string, and `labels.results` keeps its `{count}` placeholder.

## Disclosure indicators

`Accordion` accepts `icon="chevron" | "plus" | "none"` (default `chevron`), and its items inherit it.
A `Collapsible` with its own `icon` overrides the inherited value. The plus turns into a minus when
the item opens. `variant="hairline"` draws top and bottom rules only, without card chrome or summary
bleed, and hides the indicator circle unless `--ui-disclosure-indicator-display: block` brings it back.

```tsx
;<Accordion icon="plus" variant="hairline">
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

## Optimized images

The React `Image` uses a lazy native `img` by default. In Next.js, pass `next/image` through `as` so
Next keeps control of image sizing, format negotiation, caching, placeholders, and preloading while
Lumen supplies its presentation class.

```tsx
import NextImage from 'next/image'
import { Image as LumenImage } from '@santi020k/lumen-react'

;<LumenImage
  alt="Team collaborating around a table"
  as={NextImage}
  height={800}
  sizes="(max-width: 768px) 100vw, 50vw"
  src="/team.jpg"
  width={1200}
/>
```

Keep the default lazy loading for images below the fold. For the single likely LCP image, follow
your framework's preload or fetch-priority guidance. `invertOnDark` is available for monochrome
artwork authored for light surfaces; leave it off for photos and colorful illustrations.

`AnimatedLogo` accepts your own inline SVG rather than imposing brand artwork. Put the accessible
name on the SVG itself.

```tsx
import { AnimatedLogo } from '@santi020k/lumen-react'

;<AnimatedLogo style={{ height: '3rem' }}>
  <svg aria-label="Acme" role="img" viewBox="0 0 120 32">
    {/* Your logo artwork */}
  </svg>
</AnimatedLogo>
```

For a choreographed logo, set `animation="sequence"` and mark individual SVG layers with
`data-ui-logo-pop`, `data-ui-logo-draw`, or `data-ui-logo-reveal`. Timing can be adjusted per layer
with `--ui-logo-delay`.

React is Lumen's visual adapter layer plus headless behavior hooks. The components emit the same
`ui-*` classes and `data-ui-*` attributes as Astro, while hooks such as `useDialog`, `usePopover`,
`useDropdownMenu`, `useContextMenu`, `useTabs`, `useSelect`, `useFormValidation`, `useCalendar`,
`useInputOTP`, `useDateRangePicker`, `useRichTextEditor`, `useSchedule`, `useThemeBuilder`,
`useKanban`, `useResizable`, `useThemeToggle`, `useToast`, and `useTooltip` track the Astro runtime's
ARIA, keyboard, Escape, dismissal, context menu, form
validation, calendar grids, OTP segmentation, date range syncing, rich text command, schedule
drag/drop, controlled Kanban move requests, theme export and switching, resizable pane sizing, and
toast controller semantics for React applications.
`useThemeToggle({ lightTheme, darkTheme, storageKey, defaultTheme, system })` shares the theme
contract of the Astro `ThemeToggle` and `lumen-theme-toggle`: it reads the theme from the document
root, saves the visitor's choice under `lumen-theme`, and dispatches a bubbling `ui:theme-change`. On
mount it only restores a saved choice, and it follows changes any other toggle makes. Pass `isDark`
to the toggle's `aria-pressed`. With `system`, choosing the theme that matches the system preference
forgets the saved choice, so the page follows the system again.
Pass the click to `toggleTheme` to start the change at the button. `transition` picks how: `circle`
(the default) shrinks the old page color toward it, `dots` spreads the new theme from it as a
halftone, and `none` switches at once.
Render `ThemeScript` from `@santi020k/lumen-react` or `@santi020k/lumen-react/server` in the
document head to apply the saved or system theme before first paint. Give it the hook's theme names
and storage key, and add `suppressHydrationWarning` to `<html>`, because the script sets its
attributes before React hydrates:

```tsx
;<html lang="en" suppressHydrationWarning>
  <head>
    <ThemeScript storageKey="app-theme" themeColor={{ dark: '#101014', light: '#ffffff' }} />
  </head>
</html>
```

It takes the same options as `createLumenThemeScript` from `@santi020k/lumen-core`, plus `nonce`.
Add `motionStorageKey="lumen-motion"` when the page renders a `MotionToggle`.
Toast timeouts pause while hovered or focused and resume only after both interactions end;
moving focus between a toast's controls preserves its remaining duration. Updating a closing toast
reopens it with a fresh lifetime using its current duration.
Set `announce="off"` on `Toast`, or pass `announce: 'off'` to `useToast().create`, when another
status region already announces the result. The option also accepts `polite` and `assertive`;
omitting it preserves the variant default. Explicit `aria-live` and `role` props override the
static Toast defaults. ToastViewport and the provider viewport default to `aria-live="off"`,
leaving each toast responsible for its own announcement.
`useRichTextEditor` honors consumer event cancellation before toolbar and shortcut commands.
It also provides `getEditableProps`, value-bearing commands, common formatting
shortcuts, active toolbar state, and `{ html, text }` change details.
`DataTable` can render structured `columns` and `rows`; sortable columns use native header buttons,
update `aria-sort`, and order string or numeric values without mutating the supplied rows. The
shared selectable/sortable data attributes remain available for app-level adapters, and
`VirtualList` provides built-in fixed-height windowing with the shared sizing attributes.
`useTabs` keeps the selected trigger visible when a narrow horizontal list scrolls. The package
also exports `LumenTabsChangeDetail` and `LumenTabsChangeEvent` for integrations that consume the
shared `ui:tabs-change` contract.

Keyboard navigation stays within the current tab group when tabs are nested and skips disabled triggers.

## QR codes

`QRCode` encodes `value` itself, with no request to an image service.

```tsx
import { QRCode } from '@santi020k/lumen-react'

export const JoinCode = () => (
  <QRCode
    caption="Scan to join"
    color="#4c1d95"
    gradientColor="#be185d"
    label="Join the workspace"
    logo="/icon.svg"
    shape="fluid"
    value="https://example.com/join"
  />
)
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
- A value too long for a QR code shows `errorLabel`, or `children`, instead of throwing.

Codes use spare room for stronger error correction, so the pattern for a value can differ from Lumen
7.0.0. It still opens the same content.

For Wi-Fi, contacts, email, calls, messages and places, build the value with `createLumenQRCodeValue`
from `@santi020k/lumen-core/qr-code`. A Wi-Fi value holds the password, so set both `label` and
`caption`. `createLumenQRCode` returns the same drawing as an SVG file for downloads and print. See the
[QRCode examples](https://lumen.santi020k.com/docs/components/qrcode).

## Kanban boards

Use `KanbanBoard`, `KanbanColumn`, and ordinary `Card` items for status-based workspaces. The
`useKanban` hook supplies root, column, item, and dedicated handle props and emits controlled move
requests for keyboard, mouse, and touch input. It never moves application data or DOM. Keep pending
state, persistence, rollback, and workflow rules in the host. Use `Empty variant="compact"` inside
columns and card-shaped `Skeleton` blocks while loading.

`useKanban({ locale, labels: { requested, completed, failed }, onMoveRequest })` exposes
`announcement` and `liveRegionProps`. Render `<span {...kanban.liveRegionProps} />` inside the board
for polite, atomic announcements. Message templates accept `{column}` and `{item}`; locale defaults
to the board's inherited `lang`. Identical messages are cleared briefly before being announced again.
After the host confirms the outcome, call `kanban.reportMoveResult({ ...move, status: 'completed' })`
or `'failed'`. A callback returning or its promise resolving never implies success. Results can
include `columnLabel` and `itemLabel`, and always use their own move detail instead of the latest request.
See [Kanban feedback](https://github.com/santi020k/lumen/blob/main/docs/kanban.md#keyboard-moves-and-announcements).

## Threads

Use `<Thread from="save" to="saved" />` in a positioned container with both endpoints.
The line follows both controls and pulses on source activation. Keep the result accessible without
the drawing. See [Threads](../../docs/visual-interactions.md#threads) for stroke and motion options.

## Motion

Use `ScrollReveal` for one entrance, `RevealGroup` for tokenized child staggering, and
`AnimatedNumber` for meaningful metric changes. Their `duration` prop uses the shared `fast`,
`standard`, and `slow` vocabulary, plus `entrance` and `scene` for editorial entrances, and every
primitive honors reduced-motion preferences. Reveals accept `animation="curtain"`, which uncovers
content from its bottom edge while direct media settles, and `animation="rule"`, which draws a
divider from the start edge; neither stays clipped once revealed. `distance="sm" | "md" | "lg"`
sets slide-up travel.
`ScrollReveal` and `RevealGroup` use the latest visibility update when the browser delivers a
batch. They stop observing after that update reveals the content by default; use `once={false}`
to repeat the entrance as the content leaves and enters the viewport.

```tsx
<RevealGroup stagger={80}>
  <Card>Plan</Card>
  <Card>Build</Card>
  <Card>Ship</Card>
</RevealGroup>

<AnimatedNumber decimals={1} suffix="%" value={99.8} />
<AnimatedNumber grouping={false} value={2026} variant="odometer" />
```

`SplitText` renders masked word or character spans (`by="char"` keeps emoji and accents intact)
with one visually hidden accessible copy. Decorative fragments use generated content, so the DOM
contains the phrase only once. `trigger` accepts `visible` (default), `load`
(CSS-only), or `none` to follow an enclosing `ScrollReveal` or `RevealGroup`; `as` selects the root
element and `offset` continues a stagger across several runs. `maxDelay` caps the last item's
delay in milliseconds, and `by="line"` staggers each rendered line as one step after mount,
regrouping after resizes.

```tsx
;<SplitText as="h1" stagger={50} text="Ship calm interfaces" trigger="load" />
```

`Parallax` and `ViewProgress` follow the scroll position with CSS scroll-driven animations; they
use no hooks, effects, or scroll listeners. Both stay static where scroll-driven animations are
unsupported, under reduced motion, and inside a `data-ui-motion="reduce"` ancestor.
Their roots are `div` elements. With selective styles, import
`@santi020k/lumen-react/styles/components/parallax.css` and `.../view-progress.css`.

`Parallax` moves its direct children with the individual `translate` and `scale` properties while
the root crosses the viewport. `from` and `to` (defaults `-6` and `6`) are percentages of each
child's height, clamped to -50–50; `zoom` (1–1.5) keeps an image covering its frame when `clip` is
set, so use at least 1 + 2 × the largest offset. Reduced motion drops the zoom with the drift. A
`style` prop is merged with the generated `--ui-parallax-*` properties. Lumen owns `translate`,
`scale`, and `animation` on the direct children, so wrap a child that already sets them, and keep
unclipped drift modest because a moving child paints above its neighbors.

`ViewProgress` runs a registered, non-inherited `--ui-view-progress` number from 0 to 1 on its own
root across the `range` (`cover`, `contain`, `entry`, or `exit`). Style the root through
`className` with `calc()`, make 1 the intended static appearance, and opt a descendant in with
`--ui-view-progress: inherit`.

```tsx
<Parallax clip from={-3} to={3} zoom={1.08}>
  <Image alt="Team planning around a whiteboard" height={800} src="/team.jpg" width={1200} />
</Parallax>

<ViewProgress className="arc-sheet" range="entry">
  <h2>Release notes</h2>
</ViewProgress>
```

## Glass surfaces

Load `@santi020k/lumen-react/styles.css` once in your app, then use the shared glass API from React.

```tsx
<Card glass>Glass card</Card>
<Dialog glass>Glass dialog</Dialog>
<Popover glass>Glass popover</Popover>
<DatePicker glass="subtle" />
<Select glass="strong" options={['Astro', 'React']} />
```

## Semantic stat roots

`Stat` renders a `div` by default. Use `as="article"` when the metric and its supporting content
form a standalone item, or `as="section"` when it is a labeled region in a larger view.

```tsx
;<Stat as="article" label="Active workspaces" value="1,234" variant="accent">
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

For icons known at build time, use the static entrypoint to avoid loading the runtime registry:

```tsx
import { Icon, Search } from '@santi020k/lumen-react/icons'

;<Icon icon={Search} label="Search" />
```

For a [living icon](../../docs/visual-interactions.md#living-icons), pass the current state
to the root `Icon`, for example `<Icon living="bookmark" state={saved ? 'saved' : 'idle'} decorative />`.
With the static entry point, import `Icon` and `bookmarkLivingIcons` from
`@santi020k/lumen-react/icons` and pass `livingIcons={bookmarkLivingIcons}` as well.

The root `Icon name="search"` still takes runtime-selected names and icon packs. Since Lumen 7 it
loads a map with the first named icon and fetches each definition on demand. It shows its children
until the icon arrives. The root `Icon` also takes `icon={Search}` to draw
imported artwork at once. A server that should send named icons in its HTML loads them first with
`loadLumenIcon` from `@santi020k/lumen-core/icon-loader`, or streams the page so React waits for them.
`Table layout="records"` opts into the responsive record recipe; its semantic child markup and
shared mobile labels are documented in the consumer recipe linked above. Write its cells with
`TableCell`: `record` places a cell in a records card (`title`, `trailing`, `actions`, `meta` or
`wide`), `secondary` hides it, `numeric` marks figures, and `header` renders a `th` with
`scope="col"`. `layout="condensed"` keeps the row layout and hides `secondary` cells while the table
is narrower than 48rem; repeat their values in the title cell inside
`<span className="ui-table__meta ui-table__narrow">`.
`stickyHeader` keeps the header row in view while rows scroll; set `--ui-table-max-height` through
`style` to change the 32rem cap.

## Exact amount fields

`AmountField` accepts editable ASCII decimal strings, formats a requested locale, and submits a
complete decimal string through its named hidden input. Use `defaultValue` for an uncontrolled
field or `value` with `onValueChange` for application-owned drafts. It preserves precision and
never rounds through a JavaScript number. Updating `defaultValue` changes the next reset baseline
without replacing the active draft. `min` and `max` are exact ASCII decimal bounds that set native
validity; `rangeUnderflowMessage` and `rangeOverflowMessage` localize the messages with `{min}` and
`{max}` tokens. `required`, `min` and `max` are mirrored on the submitted hidden input. An invalid
bound such as `"1,000"` is reported with `reportError` and leaves only that field without
enhancement, so sibling components keep rendering. Currency rules remain application-owned.

```tsx
<AmountField name="amount" locale="es-CO" defaultValue="1234.50" aria-label="Amount COP" />
<AmountField name="deposit" min="1000" max="5000000" required aria-label="Deposit" />
```

See [consumer workflows](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#executable-consumer-workflows) for
validation, reset, operational-record actions and opt-in MessageScroller following.

## Inline date range calendar

`DateRangeCalendar` is a controlled React range editor with two visible calendars,
inclusive range highlighting, a preset sidebar and the keyboard behavior of `useCalendar`,
including inherited RTL arrow navigation and focus movement in iframe documents.
On narrow screens the presets scroll horizontally and the calendars stack. It uses the shared Lumen stylesheet.

```tsx
const [range, setRange] = useState({ start: '2026-09-01', end: '2026-09-30' })

<DateRangeCalendar
  value={range}
  onValueChange={setRange}
  locale="en-US"
  min="2000-01-01"
  max="2100-12-31"
  labels={{ start: 'From', end: 'To', presets: 'Quick range' }}
  presets={[{ label: 'September', value: { start: '2026-09-01', end: '2026-09-30' } }]}
/>
```

Supply valid ISO date endpoints in ascending order. Choosing a start after the end,
or an end before the start, moves the opposite endpoint to the chosen day.
Presets outside `min`/`max` or in descending order are disabled. Only one matching
preset is highlighted, including when multiple presets resolve to the same range. `formatDate` can customize
the endpoint summaries without changing ISO values. The consumer owns draft state,
Apply/Cancel actions and domain limits such as maximum report duration. Labels are required;
`locale` controls month, weekday, navigation and day announcements. React date controls default
to English on both the server and browser; pass the application locale explicitly for localized
SSR and hydration.

## Input-attached date range selection

`DateRangeInput` wraps `DateRangeCalendar` in an anchored, non-modal popover.
`useCalendar` presses keep focus on the pressed day or month button, including in Safari, which does
not focus buttons on click, so popover-hosted calendars stay open and keep roving focus. The date
grid resets generic table rules from the user agent and layered app CSS; unlayered app CSS still
wins, so scope global table rules with `:where(table:not(.ui-calendar__grid))` or a cascade layer.
It measures and observes its owning viewport, including iframe documents. Apply and Cancel restore
trigger focus, and native reset follows the current associated form. Outside-focus dismissal
follows the owning document, including same-origin iframe and portal rendering. Use it
when the range should be edited directly from an input-like control. It keeps draft
changes internal and calls `onValueChange` only when the user chooses Apply.
The existing `DateRangePicker` and inline `DateRangeCalendar` remain available.

```tsx
import { useState } from 'react'
import { DateRangeInput } from '@santi020k/lumen-react'
import '@santi020k/lumen-react/styles.css'

export function ReportPeriod() {
  const [range, setRange] = useState({ start: '2026-09-01', end: '2026-09-30' })

  return (
    <DateRangeInput
      value={range}
      onValueChange={setRange}
      label="Report period"
      locale="en-US"
      labels={{ start: 'From', end: 'To', presets: 'Quick ranges', apply: 'Apply', cancel: 'Cancel' }}
      presets={[{ label: 'September', value: { start: '2026-09-01', end: '2026-09-30' } }]}
      name={{ start: 'from', end: 'to' }}
      validate={draft => (draft.start < '2026-01-01' ? 'Choose dates in 2026 or later.' : undefined)}
      renderSummary={draft => `${draft.start} through ${draft.end}`}
    />
  )
}
```

- `value` must contain real, ascending ISO dates (`YYYY-MM-DD`). `min`, `max`,
  `presets`, `locale`, and `formatDate` follow the inline calendar contract.
- `label` names both the trigger and dialog. Supply localized start, end, presets,
  apply, and cancel labels. For Spanish, use `Desde`, `Hasta`, `Períodos`, `Aplicar`,
  and `Cancelar` with `locale="es-CO"`. Navigation announcements follow `locale`.
- `validate` runs on the draft; return a localized error to disable Apply. The error
  is announced politely and associated with the Apply button. Keep validation pure.
- `renderSummary` optionally renders localized draft details. `formatDate` changes
  visible dates, while optional hidden form fields always submit the applied ISO values.
- Cancel, Escape, outside pointer interaction, or moving focus outside discard the
  draft. Apply, Cancel, and Escape return focus to the trigger. Opening again starts
  from the latest controlled value. Calendar arrows retain their date-navigation behavior.
- The panel uses the browser Popover API top layer without a modal backdrop or focus
  trap. A fixed-position fallback works where the API is unavailable; ancestor clipping
  can affect that fallback. The page remains interactive.
- The panel tracks viewport changes, scroll, and trigger size. Narrow screens scroll
  the trigger into view, stack the calendars, and scroll presets horizontally.
  Only the body scrolls vertically; confirmation actions stay visible.
- `disabled` disables the trigger and optional form entries. `className` styles the
  outer container. Import the shared stylesheet once at the application boundary.

This component is currently React-only. Publication is separate from local implementation.

### Accessible code examples

`Code` and `CodeTabs` accept `copyLabel`, `copiedLabel`, `errorLabel`, and
`codeLabel`. Copy controls work directly in React, emit `ui:copy-success` or
`ui:copy-error`, and announce localized success or recovery guidance. Repeated
clicks restart feedback; unmounting clears its timer. No Astro runtime is needed.

Unwrapped code uses a named, keyboard-focusable region. `codeLabel` defaults to
`Code example`; set a descriptive localized name when several examples are
present. Highlighted `pre` children receive the same behavior while retaining
authored names and tab order. Wrapped code does not add an extra tab stop.

### Server-sorted tables

`DataTable` accepts `sort` and `onSortChange` for controlled sorting, or
`defaultSort` for an initial uncontrolled sort. A `DataTableSort` contains a
column `key` and `direction: 'ascending' | 'descending'`; `null` means unsorted.
Header buttons request the next direction, and `aria-sort` describes the applied
state. Replacing `rows` does not reset that state.

Use `sortMode="manual"` with server pagination. In this mode the table preserves
the supplied row order, even when a header is activated. Apply the requested sort
to the complete dataset on the server before selecting the page, then supply the
returned rows and controlled sort. Keep authentication, query validation, loading
state, and network errors in the application. The default `sortMode="client"`
sorts a copy of the supplied rows. Client sorts animate up to 100 visible records. Manual sorts,
larger tables and reduced motion apply the new order immediately.

### Removing tags

Give each direct child of `TagGroup` a stable React `key` and `role="listitem"`. When you remove
a tag from the list, the remaining tags glide into place unless reduced motion is active.

### Dialog dismissal and focus

`Dialog`, `AlertDialog`, and `useDialog` accept `dismissOnOutsidePress` and
`dismissOnEscape`. Ordinary dialogs allow both by default; alert dialogs ignore
outside presses by default. Set both to `false` while an application requires an
explicit decision or is completing a pending mutation. These policies govern
implicit dismissal; explicit close actions remain under application control.

Native Escape requests `onOpenChange(false)` without overriding a controlled
`open` value. Content padding and a drag that begins inside the dialog do not
count as backdrop dismissal. Consumer `onCancel` or `onClick` handlers can prevent
the corresponding default action.

A controlled dialog can open without hook trigger props: it captures the focused
opener before opening and returns focus on close or unmount, including when rendered into an iframe.
Focus capture and restoration use the dialog's own document. StrictMode replay
preserves that opener, and cleanup does not steal focus from a nested or
replacement dialog. Hook trigger props remain useful when the same component
owns the opener and dialog. Keep an accessible dialog name and logical initial
focus; native `autoFocus` can select the initial control.

### Virtual list and editor ownership

`VirtualList` displays fixed-height rows with inert spacers that retain the full scroll extent.
Rows stay mounted; use pagination when the initial DOM cost matters. Scrolling, resizing, sizing
changes and direct row changes refresh the window. Focused rows remain available. See the
[fixed-height list contract](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md#fixed-height-virtual-lists).

External rich-text engines should handle the cancelable `ui:editor-command-request` event before
execution and use `ui:editor-command` only for completion notifications. React also supports
`useRichTextEditor({ commandHandler })`. Disable native toolbar state syncing when the external
engine owns it. See the [editor guidance](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md).

With native state enabled, `useRichTextEditor` initializes toolbar toggle states on mount,
including `aria-pressed`, before the first editing interaction. External command handlers
disable this synchronization by default so the application can own toolbar state.
Native toolbar and keyboard commands execute in the editor root's owning document, including
editors portaled into a same-origin iframe.

## Phone presentation in v4

Phone inputs bundle the same offline flag artwork on every platform. The selected country shows
its flag and calling code inside one continuous input border. Country names remain in the native
picker and its accessible name; flags are supplementary. Unknown flag codes fall back to text.
Since Lumen 7, `CountryFlag` loads its artwork after render, about a kilobyte per flag, instead of
shipping every flag in the bundle. A flag that already loaded shows on the first render.
Server-rendered HTML holds an empty 24 × 18 image slot until the flag loads in the browser, unless
the server awaited `loadLumenPhoneFlagSource` from `@santi020k/lumen-core/phone-flags` for that
country before rendering.

Astro and React `PhoneInput` accept `disabled`, `readOnly`, `required`, `errorMessage`,
`showValidationError`, and `inputProps`. Their `id` targets the number input in v4; React also
accepts `inputRef`. Web Components use `disabled`, `readonly`, `required`, `error-message`,
`show-validation-error="false"`, and `input-id`, with native input attributes on the host.
Both controls lock together and validation remains associated with the input. React forwards
`inputProps.form` to the country picker and read-only country value as well as the number input,
so an external form receives both values. The selected country is retained while read-only and
restored after an accepted native form reset.

The `phone-input`, `phone-country`, and `country-flag` styling parts plus `--ui-phone-height`,
`--ui-phone-padding`, and `--ui-phone-country-gap` replace consumer CSS overlays.

Astro and React also export `CountryFlag` (`regionCode`, optional `decorative`) and `PhoneNumber`
(`value: LumenPhoneNumber`, optional `link`). A telephone link is rendered only for a complete
E.164 value. Use the model returned by the phone normalizer; keep domain persistence in your app.
Artwork attribution is shipped with the core package in `PHONE_FLAG_LICENSE.txt`.

## Combobox keyboard behavior

Combobox `options` take strings, `{ value, label, disabled? }` objects (`ComboboxOption`), or a
mix. The list shows each label, and typing filters by label or value, ignoring case. In the default
text mode, choosing an option writes its `value` into the input and fires `onChange`. Disabled options
carry `aria-disabled="true"`, Arrow keys skip them, and they can't be chosen. A decoded collection
must be dense and well formed: one invalid entry exposes no options.

Pass `clearLabel` to show an in-field clear button while an editable field has a value. It clears
the text or selection, closes the list and returns focus to the input. Pass `emptyMessage` to
replace the empty list with a polite status message when a typed query matches nothing. Localize
both with the surrounding copy.

```tsx
;<Combobox
  label="Country"
  list="country-options"
  options={[{ value: 'co', label: 'Colombia' }, { value: 'ca', label: 'Canada', disabled: true }, 'Chile']}
  clearLabel="Clear country"
  emptyMessage="No countries match"
/>
```

Combobox retains input focus and exposes its active option through `aria-activedescendant`.
Enter commits an active option. Text editing and composition remain native. Escape dismisses one
nested control at a time. See the [shared keyboard contract](https://github.com/santi020k/lumen/blob/main/docs/ai-usage.md#combobox-keyboard-behavior)
for dynamic options, controlled inputs and form values.

Combobox also supports native form reset: resetting the owning form restores an uncontrolled
`defaultValue`, closes the open option list, and clears the active selection without emitting
`onChange`. A controlled `value` is left unchanged.

Set `mode="select"` when the field must submit an option's value instead of the typed text. The
field shows the chosen option's label. By default, a hidden input submits its value under `name`.
Use [`nativeSelect`](#native-forms-and-sticky-notices) to delegate required validation to a select.
Opening the list shows every option and typing filters them. Closing without a choice puts the
label back, and emptying the text clears the choice. `value` and `defaultValue` hold the option
value, `onValueChange` reports each new choice, and `onChange` reports only typing.

```tsx
const [country, setCountry] = useState('co')

;<Combobox
  label="Country"
  list="country-options"
  mode="select"
  name="country"
  options={[
    { value: 'co', label: 'Colombia' },
    { value: 'jp', label: 'Japan' }
  ]}
  value={country}
  onValueChange={setCountry}
/>
```

## Content flow

Stack and Grid own sibling spacing. Their gap accepts `related`, `group` (default) and `section`,
or canonical `none`, `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl` sizes. Card owns the inset and gap
between its visible parts; use `density="compact"`, `"comfortable"` (default) or `"spacious"`.
Elements uses the same names as attributes. Use a nested Stack for CardContent groups and Field
for label/control/feedback. Render Grid or Stack as a list with `as="ul"` or `as="ol"`
and `role="list"`: Lumen removes the bullets and indent, and the role keeps the list announced in Safari. See [content flow](https://github.com/santi020k/lumen/blob/main/docs/content-flow.md) and the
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

React `VirtualList` accepts typed `items`, `getKey` and `renderItem` for data mode.
Only the visible window, overscan and focused neighbors mount. Stable keys retain row identity;
applications own offscreen editing state. See [data rendering](https://github.com/santi020k/lumen/blob/main/docs/virtual-list-data.md) for
setup, lifecycle, accessibility and the mounted-mode tradeoff.

### Compound dialog tasks

`DialogHeader`, `DialogTitle`, `DialogBody`, `DialogFooter`, and `DialogClose`
compose long forms with fixed actions and an independently scrolling body. Keep
`DialogBody` directly inside `Dialog`. Give `DialogTitle` an `id` and reference it
from `Dialog aria-labelledby`; `as` supports `h2`, `h3`, and `h4`.
`DialogClose` accepts Button props, honors `onClick` cancellation, and requests
closure through the enclosing Dialog controller, including controlled dialogs.
The four static structural parts are also exported from `@santi020k/lumen-react/server`.

```tsx
;<Dialog open={open} onOpenChange={setOpen} aria-labelledby="record-title">
  <DialogHeader>
    <DialogTitle id="record-title">Edit record</DialogTitle>
  </DialogHeader>
  <DialogBody>
    <Form id="record-form">
      <Input name="name" aria-label="Name" />
    </Form>
  </DialogBody>
  <DialogFooter>
    <DialogClose variant="outline">Cancel</DialogClose>
    <Button type="submit" form="record-form">
      Save
    </Button>
  </DialogFooter>
</Dialog>
```

`FileUpload selectedFilesLabel` accepts localized text containing `{count}`.
FileUpload keeps its native file input uncontrolled: `value` and `defaultValue` are excluded from its props and ignored in decoded JavaScript input.
Reset feedback follows the current native form owner, including replaced external forms.
Accepted native form resets clear selected-file feedback; cancelled resets preserve it.

### Dialog forms

Put `DialogForm` inside `Dialog` or `AlertDialog` to run a form in the dialog. It renders the
dialog's native form, so place `DialogHeader`, `DialogBody`, and `DialogFooter` inside it. Its
children can be a function that receives `errors` and `pending`.

```tsx
;<Dialog open={open} onOpenChange={setOpen} aria-labelledby="rename-title">
  <DialogForm failureMessage="The project was not renamed. Try again." submit={renameProject}>
    {({ errors, pending }) => (
      <>
        <DialogHeader>
          <DialogTitle id="rename-title">Rename project</DialogTitle>
        </DialogHeader>
        <DialogBody>
          <ErrorSummary errors={errors} heading="Check these fields" />
          <Field>
            <Label htmlFor="project-name">Project name</Label>
            <Input id="project-name" name="name" required />
          </Field>
        </DialogBody>
        <DialogFooter>
          <DialogClose variant="outline">Cancel</DialogClose>
          <Button type="submit" loading={pending}>
            Rename
          </Button>
        </DialogFooter>
      </>
    )}
  </DialogForm>
</Dialog>
```

- Client validation runs first. Invalid fields fill the `ErrorSummary`, and focus moves to the
  first one. A field with a `label` shows its own message, and each error leaves once it is fixed.
- `submit` receives the `FormData`. Resolve with field or form errors to keep the dialog open and
  focus the first error that has a `controlId`. Resolve with `undefined` to close the dialog, return
  focus to the opener, and call `onSuccess`.
- While `submit` is pending, Escape, outside presses, and `DialogClose` can't close the dialog. You
  don't need `dismissOn*` props. The form sets `aria-busy`, and `DialogClose` disables itself.
- A rejected `submit` shows `failureMessage` in the summary and keeps every value. Closing the
  dialog clears the errors.
- Without `submit`, a valid form submits natively with `method="dialog"`, the default.

### Rich description rows

`DescriptionItem`, `DescriptionTerm`, and `DescriptionDetail` accept native props
and refs and render `div`, `dt`, and `dd`. Compose them inside `Descriptions` for
rich values, alongside the existing `items` array when needed. The three static
parts are also available from `@santi020k/lumen-react/server` for use inside a native `dl`.

```tsx
;<Descriptions>
  <DescriptionItem>
    <DescriptionTerm>Status</DescriptionTerm>
    <DescriptionDetail>
      <Badge variant="success">Active</Badge>
    </DescriptionDetail>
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

## Chart datum actions

Pass `onDatumActivate(detail)` to BarChart, LineChart, PieChart, ScatterChart, ComboChart, Heatmap,
or RangeChart to enable drilldown. The callback receives `LumenChartDatumActivationDetail`,
exported from this package, with raw axes and optional datum IDs. Applications own navigation,
filtering, detail views, and authorization. React charts use their own event handling and do not
require `UIPrimitives`.

Each available plotted datum has an equivalent native button in the actions disclosure, even
with `showTable={false}` or hidden line markers. Translate `labels.exploreData` and
`labels.formatDatumAction(context)` alongside the chart's existing labels and value formatters.
Missing observations have no action and never reach datum-action value formatters; pie actions cover only positive slices. Updated values and
callbacks take effect on rerender, while stable datum identities retain focused action buttons.
Chart activation uses the owning document, including iframe rendering.
The chart's native `onClick` can cancel activation with `event.preventDefault()`.

## Dashboard composition

`FilterBar` groups host-owned filtering controls, active criteria, reset actions, and a polite
result announcement. `ChangeSummary` presents explicit before/after values and application-owned
changed state. Neither component owns requests, persistence, parsing, or financial policy.
Omit `FilterBar.open` for native disclosure ownership. Unrelated rerenders preserve native toggles
when `defaultOpen` is unchanged. Pass `open` and `onOpenChange` for application-controlled disclosure.

ScatterChart supports independent X/Y formatting, explicit domains, logarithmic positive X values,
and labeled reference lines/regions. See [consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md)
for dashboard tables, freshness, import review, activity inbox, and persistent Kanban patterns.

React DataTable adds `layout="records"`, rich `column.render`, and expandable `renderDetails`.
`layout="condensed"` and `stickyHeader` work as on `Table`. A column's `record` slot (`title`,
`meta`, `trailing`, `actions` or `wide`; `wide: true` stays an alias) places it in a stacked record
card; without a `title` column the first non-secondary column without a slot is the title. `secondary: true` hides a column
while a records or condensed table is narrower than 48rem and repeats its non-empty values under the
title.
`loading` marks the generated table busy and announces `loadingLabel` in an adjacent status.
When you supply children without columns, the wrapper carries `aria-busy`. With columns and no rows, it shows `loadingRows`
placeholder rows (3 by default, at most 100). With no rows and no loading, `empty` (default
“No records”) fills one full-width row. Placeholder and empty rows are never selectable or sorted.
A header cycles ascending, descending, then the original order; with `multiSort` it toggles between
ascending and descending.
Use stable record IDs and controlled `expandedRowIds` across pages. Row identity uses `rowValue`,
then `id`, then a legacy `value` fallback; ordinary value cells do not override explicit IDs.
Rows without an explicit identity keep their original input index across client sorting.
Decoded row and column collections are validated before sorting or rendering. Invalid rows, columns, identities,
cell shapes, empty identities, and duplicate resolved identities fail closed to an empty table while
the column headers remain available. Client sorting only applies to columns marked `sortable`.
`DataTableSortControls` shares
`sort`/`onSortChange` with table headers; manual sorting preserves server page order.
Rows without an explicit `rowValue`, `value`, or `id` use their original input index as identity
during client sorting, preserving expanded details and local edits. Supply stable IDs when replacing,
filtering, or paginating the input rows.
`selectable` renders a checkbox column controlled by `selectedRowIds`/`onSelectedRowIdsChange`
or started with `defaultSelectedRowIds`. Ordered `sorting`/`onSortingChange` criteria sort by several
columns, and `multiSort` adds criteria with Shift+click or Shift+Enter. Multi-sort needs `sorting` or
`defaultSorting`: a controlled `sort` holds a single criterion, so Shift additions collapse back to the
primary column. Selected rows carry `data-state="selected"`; the table has no `aria-selected` because
it is a static table, not a grid. `getRowLabel` names the
disclosure, selection and row-action controls after the record. Put row actions in a
`column.render` DropdownMenu whose trigger is labelled “Actions for {record}”.

Popover and DropdownMenu support anchored top-layer placement, viewport collision handling, logical
start/end alignment, and focus handoff in their owning document, including iframes.
Set `positioning="none"` for application-owned placement. Context menus dismiss outside pointer
presses; tooltips close when focus leaves their owner and cancel pending opening timers.

### Actual-versus-target charts

`BulletChart` compares a nullable actual `value` with a finite `target` and optional
labeled `ranges`. A strong actual bar, target marker, readable value labels, and expandable exact
data work together. Domains include zero and all measurements; invalid inputs fail closed.
Invalid measurements do not reach `formatValue`.
Null values stay distinct from zero. See the [chart guide](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#actual-values-and-targets)
for the input, localization, and domain contracts.

### Rankings and paired comparisons

Use `LollipopChart` for zero-based rankings and `DumbbellChart` for paired measurements (native
`LumenLollipopChart` and `LumenDumbbellChart`). Supply ordered comparison data with `id`, `label`,
nullable `value`, optional nullable `reference`, and optional `tone`. Both charts preserve missing
values and expose exact data. See the [shared visualization contract](https://github.com/santi020k/lumen/blob/main/docs/data-visualization.md#rankings-and-paired-comparisons).

### Calendar activity, ordered stages and distributions

`CalendarHeatmap`, `FunnelChart`, and `BoxPlot` share validated geometry with every Lumen adapter.
CalendarHeatmap takes date-only UTC `startDate`/`endDate`, nullable `{ date, value }` data and optional
`weekStartsOn` (0 for Sunday or 1 for Monday). It fills omitted dates as missing, keeps zero distinct,
and limits the inclusive range to 3,660 days. `weekdayLabels` always indexes Sunday through Saturday;
`formatDate` customizes readable dates without changing their identity. The axis names each month
once in the chart's `lang` (English by default), for example `lang="es"` for `ene`, `feb`.

FunnelChart takes ordered `{ id, label, value, tone? }` stages with nonnegative nullable values.
Stages retain the supplied order, including increasing values; the chart derives no conversion rates.
BoxPlot takes precomputed `{ id, label, min, q1, median, q3, max, outliers?, tone? }` statistics.
Statistics must be ordered and finite, or all five must be null for a missing row. Explicit domains
must contain all observations and outliers. `statisticLabels` localizes the six statistic names.

All three accept `formatValue`, chart `labels`, `summary`, and `showTable` (default true).
Exact data and missing measurements remain readable; invalid input fails closed instead of dropping
observations or clipping the domain. Prefer retaining the data table for complete visual inspection.

```tsx
import { BoxPlot, CalendarHeatmap, FunnelChart } from '@santi020k/lumen-react'

<CalendarHeatmap heading="Daily visits" startDate="2026-01-01" endDate="2026-01-31"
  data={[{ date: '2026-01-01', value: 42 }]} />
<FunnelChart heading="Checkout stages" data={[
  { id: 'view', label: 'Viewed', value: 120 },
  { id: 'paid', label: 'Paid', value: 32 }
]} />
<BoxPlot heading="Response times" data={[
  { id: 'api', label: 'API', min: 20, q1: 45, median: 60, q3: 90, max: 140, outliers: [210] }
]} />
```

## Hook state updates

Public hook setters accept React functional updates. In uncontrolled mode, consecutive calls in
one event compose against the latest pending value. Change callbacks run once per setter call,
including under Strict Mode. Controlled values remain owned by the application.

`useToast().dismiss()` closes only the newest open toast. Pass an ID to dismiss a specific toast.

Highlighted Code updates generated region labels and removes its generated focus attributes when
wrapping is enabled, while preserving consumer-owned accessibility attributes.

## Advanced table views

`DataTableView` is an opt-in TanStack Table companion for application-owned record tables. It adds
search, exact column filters, column visibility, density, pagination and controlled sorting state
while preserving your cells, details, actions and query ownership. Column keys must be nonempty
and unique; column labels, accessors, boolean flags and dense filter-option arrays are validated before
controls are constructed. Restored controlled and default snapshots require string search/filter values,
boolean visibility/sort directions, valid density and integer pagination; malformed state is rejected
before table processing. Import it from
`@santi020k/lumen-react/components/data-table-view` or the package root. Load
`@santi020k/lumen-react/styles/data-table-view.css` after the base stylesheet. See the
[composition and server-mode guide](https://github.com/santi020k/lumen/blob/main/docs/data-table-views.md).

Existing `Table` and `DataTable` APIs remain available. This integration is React-specific and does
not change the Astro or Elements runtime. A `Table` or `DataTable` rendered inside the view defaults
to `stickyHeader` (pass `stickyHeader={false}` to opt out), and compact density sets
`data-ui-density="compact"` on the view root so both inherit the compact cell padding.

## Advanced form workflows

Use the optional `@santi020k/lumen-react/forms` entry point for validation, dependent fields,
unsaved edit tracking, step navigation, stable repeatable rows, and cancelable asynchronous checks.

Spread `getFieldProps(name)` onto a labelled `Field` to show the first visible error for that name.
The field wires the label and message to its control. Call `validate()` on submit to check all fields
and focus the first invalid control.

```tsx
import { Button, Field, Form, Input } from '@santi020k/lumen-react'
import { useLumenFormWorkflow } from '@santi020k/lumen-react/forms'

function Signup() {
  const workflow = useLumenFormWorkflow()

  return (
    <Form
      {...workflow.formProps}
      method="post"
      onSubmit={event => {
        if (!workflow.validate()) event.preventDefault()
      }}
    >
      <Field label="Email" {...workflow.getFieldProps('email')}>
        <Input required type="email" />
      </Field>
      <Button type="submit">Subscribe</Button>
    </Form>
  )
}
```

Controls associated from outside the form through `form="id"` participate in edit tracking,
blur validation and dependent-field validation. Portaled controls use React form callbacks without
repeating validation through native document listeners. Each native edit is processed once, and
controls associated with another form are ignored even when React bubbles their portal events.
Adopted native controls retain checkbox, multiple-selection and file details in dirty-state tracking.

Accepted native reset buttons refresh dirty state after the browser restores defaults; canceled resets
preserve the draft, errors, and attempted state, including cancellation by a native ancestor after
React dispatch. `PromptComposer` keeps its standard `id` on the form for external submit controls
and derives a separate labelled textarea ID.

See [composable form workflows](https://github.com/santi020k/lumen/blob/main/docs/powerful-forms.md). Applications retain schemas, financial
rules, requests, draft storage, and authorization. Do not combine validation owners on one form.

`useResizable` accepts finite `panelCount` values up to 1,000. Fractions round down and negative values
normalize to zero; non-finite or larger counts throw `RangeError` before allocating panel state.
Context-menu item activation and keyboard focus follow the menu's owning document, including iframe
portals. Date-range synchronization clamps an earlier end date before updating both input constraints.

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

```tsx
import { DeviceFrame } from '@santi020k/lumen-react/components/device-frame'

;<DeviceFrame device="laptop" screenWidth={1440} screenHeight={900}>
  <iframe src="/demo" title="Application demo" loading="lazy" />
</DeviceFrame>
```

This component uses a client effect to maintain the scaled iframe viewport.

## Visual interactions

Pass `liquid` to `Button`, `Tabs`, `Progress` or `DotTransition` for press waves, a stretching
selection underline, a rising water level or a flowing reveal. Keep the wrapper mounted when
updating the children of `DotTransition`.
[Try the four effects](https://lumen.santi020k.com/docs/motion-playground#liquid).

`MotionGroup`, `ChartMotion`, `VisualEffect`, `PromptComposer`, `StreamMessage`, `SourceCitation`,
`ToolActivity`, and `ApprovalCard` are exported by the main package. `Tabs` accepts `indicator` for
an optional moving selection underline. See [visual interactions](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md).
Install `motion` 14 or 15 only when using `@santi020k/lumen-react/motion`; its Motion wrappers remain
separate from normal imports.

`DotField`, `DotSurface`, `DotVeil`, `DotStatus` and `DotShape` draw in dots, and `MotionToggle` pauses
motion on the whole page. `DotImage`, `DotProgress`, `DotGlobe`, `DotFlow`, `DotChart` and `DotWave`
draw pictures, amounts, routes and sound. Import `styles/components/dot-field.css` and the matching
file for each component you use. All but `DotStatus` load their drawing code after they mount. See
[dots](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#dots) and
[pause motion](https://github.com/santi020k/lumen/blob/main/docs/visual-interactions.md#pause-motion).

`<DotText text="Hello" reveal="rise" />` draws a short word from the baseline up. The default
`sweep` goes from left to right. For a changing mark, pass a filled SVG path to
`<DotMorph label="Diamond" path="M12 1 23 12 12 23 1 12Z" />`. Change `path` and `label` together to update the mark. Keep the component mounted across changes.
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
`ui:dot-drawing-change` with a grid value and SVG path. Pass `onDrawingChange` to receive both. See
[interactive dots](../../docs/visual-interactions.md#interactive-dots).

Use `<DotField pattern="knot" />` for a trefoil, `pattern="orbit"` for a ring or
`pattern="wave"` for a wide section. The default is `lattice`. Give a knot or ring a roughly
square area. With reduced motion the field draws a still frame. Without the runtime it keeps the
CSS lattice.

```tsx
;<DotSurface label={added ? 'Card added' : 'Adding your card'} status={added ? 'ready' : 'pending'}>
  <PaymentCard last4="4242" />
</DotSurface>
<DotProgress label="Trip savings" max={1000} pending={80} value={620} valueLabel="€620 of €1,000, €80 on the way" />
```

Keep `routes`, `from`, `to`, `data` and `peaks` in a constant or `useMemo`, so a render that doesn't
change them does no work.

`DotVeil` covers a spoiler, an answer or a guest Wi-Fi password until someone asks for it. It hides
content from view and does not protect it, because the page contains it; use
[`SecretValue`](#secret-values) for a value that must not be in the page. It keeps its own state from
`defaultOpen`, or takes `open` with `onOpenChange(open)`. `label` completes the "Show" and "Hide" button:

```tsx
;<DotVeil label="the ending">
  <p>The keeper wrote every letter herself.</p>
</DotVeil>
```

`Reasoning`, `MessageActions`, and `PromptSuggestions` complete the assistant surfaces and render the
same markup as their Astro counterparts. `Reasoning` opens while `status="streaming"` and closes once
when streaming ends, unless the person opened or closed it; `defaultOpen` sets the initial state and
`collapseOnComplete={false}` keeps it open. `MessageActions` reports `onRetry({ messageId })` and
`onFeedback({ messageId, value })`, where `value` is `null` when the person clears their rating. Pass
`feedback` (`'positive'`, `'negative'`, or `null`) to control the rating, or `defaultFeedback` to let
the component keep it. `copyValue` adds a copy action, and `disabled` turns off retry and rating while
copy stays available. `PromptSuggestions` calls `onSuggestionSelect({ value })`; with `target` set to a
`PromptComposer` `id`, it also fills that composer, and `submitOnSelect` sends it. The application
owns regeneration, rating storage, and sending.

```tsx
<Reasoning label={thinking ? 'Thinking…' : 'Thought for 12 seconds'} status={thinking ? 'streaming' : 'complete'}>
  {reasoning}
</Reasoning>
<MessageActions copyValue={answer} messageId={message.id} onFeedback={saveRating} onRetry={regenerate} retry />
<PromptSuggestions suggestions={[{ label: 'Summarize', value: 'Summarize this thread' }]} target="composer" />
<PromptComposer id="composer" onPromptSubmit={send} />
```

## Editorial and sharing

`Marquee`, `TextRoll`, `Testimonial`, `TestimonialGroup`, and `ShareLinks` are exported by the main
package. They render the same markup and classes as their Astro and Elements counterparts.
`ShareLinks` requires an absolute `url`; it reveals its native share button only on the client when
`navigator.share` exists. `onShareStart` runs when a native share begins, and `onShareResult`
receives the outcome after focus returns to the button if the share sheet left nothing focused.
A press while a share is pending runs neither callback. `Pagination` accepts
`current`, `total`, and `href` to render its own page list, and `BackToTop` accepts `revealAfter`
and `focusTarget`.

`Marquee` also accepts `<li>` children instead of `items`. They render once in a visible list,
named by `label`, and again in an `aria-hidden`, `inert` loop clone with every `id` prop removed.
`decorative` defaults to true for `items` and false for children, so always pass `label` with
children; `decorative` with children hides the whole track.
`direction` adds `up` and `down`, `gap` (`sm`, `md`, `lg`, `xl`) and `fade` style the band, and
`duration` sets seconds per loop (clamped to 2–600) over `speed`. Focus inside the loop pauses it,
and reduced motion renders a static result. `velocity="boost"` speeds the loop up with page scroll
speed, and `velocity="follow"` also reverses it while scrolling up; only then does `Marquee` add a
small client binder, so a band without `velocity` still renders on the server.

```tsx
;<Marquee fade gap="sm" label="Partner organizations">
  {partners.map(partner => (
    <li key={partner.href}>
      <a href={partner.href}>{partner.name}</a>
    </li>
  ))}
</Marquee>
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

For controlled selection, pair `selectedCountry` with `onSelectedCountryChange(countryId)` and
store the requested value in application state. An empty string clears the selection while keeping
the map controlled. `onCountrySelect(detail)` remains the country-detail callback for nonempty selections.

## Operational workflows

Extend `DataTableView` with inclusive numeric/date ranges and explicit page-scoped selection.
Use `DataTableSavedViews` for named preferences through application-owned persistence callbacks;
`parseDataTableViewState` validates external preferences without retaining records or selection.
See [table views](https://github.com/santi020k/lumen/blob/main/docs/data-table-views.md) for server pagination and selection boundaries.

`useLumenReviewWorkflow` from the root or `/forms` guards review, confirmation, stale revisions,
duplicate submission and uncertain outcomes. Compose it with the installable React
`review-workflow`, `import-review` and `record-workspace` recipes.
See [operational recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md#installable-operational-workflows).

## Secret values

`SecretValue` masks a credential, key, or PIN until the user reveals it. Pass `loadValue` to fetch
the value on the first reveal, with a busy Spinner state and a retryable alert on failure, or pass
`value` when it is already on the client. The reveal toggle uses disclosure semantics
(`aria-expanded`) because its visible text changes between Show and Hide. Hidden values leave the
DOM and accessibility tree, and the CopyButton appears only after reveal.

A `value` passed from a server-rendered page or a Server Component is serialized into the page
source and the hydration payload, so masking does not keep it from anyone who can view the page.
Use `loadValue` for sensitive values so they are requested only when the user reveals them.

```tsx
const loadKey = async (): Promise<string> => {
  const response = await fetch('/api/key')

  // Reject failures so the retryable alert appears instead of revealing an error body.
  if (!response.ok) throw new Error(`Key request failed with ${response.status}`)

  return response.text()
}

;<SecretValue autoHideAfter={30000} label="API key" loadValue={loadKey} onLoadError={reportToMonitoring} />
```

Loaded values are discarded on hide unless `cacheOnHide` is set, and in-flight loads are ignored
after hiding or unmounting. Lumen never logs the value or the load error; `onLoadError` lets the
application decide how to report failures. `labels` localizes every visible and announced string. `dots`
draws the mask as loose dots, as wide as `mask` or `maskLength` makes it.

## Inline editing

`InlineEdit` shows one value as text with an Edit button. Edit swaps in a labelled Input, or a
Textarea with `multiline`, plus Save and Cancel, and moves focus to the field. Save trims the text,
checks native constraints such as `required`, `maxLength`, and `pattern` (single-line only), and
shows the browser's message in a FieldError. A `data-error-required` attribute, or another
`data-error-*` attribute, on the root replaces that message. A server render without hydration
shows only the value, because Edit stays hidden until the component runs.

```tsx
const [name, setName] = useState('Ada Lovelace')

const handleNameChange = (next: string, { previousValue }: InlineEditChangeDetails) => {
  setName(next)

  // Restore the previous value if the request fails.
  saveDisplayName(next).catch(() => {
    setName(previousValue)
  })
}

;<InlineEdit label="Display name" name="displayName" onValueChange={handleNameChange} required value={name} />
```

Enter saves a single-line field; in `multiline`, Enter adds a line and Control or Command with Enter
saves. Escape or Cancel restores the committed value, and Escape doesn't reach a surrounding dialog
or popover. `onValueChange(value, details)` runs only when a valid save changed the value; call
`details.preventDefault()` before it returns to keep the editor open with focus in the field. Pass
`value` to control the committed value, or `defaultValue` to let the component hold it. After a
saved change, focus returns to Edit and a polite status announces `labels.saved`. `headingLevel`
renders the value as a heading, and `labels` localizes the buttons and the announcement.

Persistence stays in the application: Lumen never awaits a request. Save optimistically, as above,
or validate first and call `preventDefault()` to reject a value. The React component reports
changes only through `onValueChange`; it doesn't dispatch the `ui:inline-edit-change` DOM event.

## Workspace panels

`WorkspacePanel` frames one area of an app view: a title that names the section, an optional
description and controls, and the content they describe. Import its component stylesheet with the
foundation. `layout="rail"` places the header beside the content once the panel itself is at least
56rem wide. A rail panel measures its own width, so give it a width from its parent, such as a
block, a grid track or a flex item that grows. The default `stack` layout keeps the header on top
at every width. `padded` spaces a group of controls or cards inside the body. The rules sit in
Lumen's component layer, so Tailwind utilities can override them.

```tsx
import '@santi020k/lumen-react/styles/components/workspace-panel.css'

import { Button, WorkspacePanel } from '@santi020k/lumen-react'
import type { ReactNode } from 'react'

export function SchedulePanel({ children }: { children: ReactNode }) {
  return (
    <WorkspacePanel
      actions={
        <Button size="sm" variant="secondary">
          New appointment
        </Button>
      }
      description="Upcoming appointments for your team."
      layout="rail"
      padded
      title="Schedule"
    >
      {children}
    </WorkspacePanel>
  )
}
```

The panel generates the id that links its title to the section; pass `id` to choose it, and the
title id becomes `{id}-title`. `@santi020k/lumen-react/styles/workspace-panel.css` from 6.2 still
loads the same rules.

## Studio media workspace

Compose MediaViewport, MediaThumbnail, MediaFilmstrip and ImageComparison modes with the
[Studio media workspace recipes](https://github.com/santi020k/lumen/blob/main/docs/studio-media-workspaces.md). Applications retain
media loading, selection, adjustment algorithms, processing, export and persistence.

## Resources

| Guide                                                                                                           | What you will find                                            |
| --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| [Consumer UI recipes](https://github.com/santi020k/lumen/blob/main/docs/consumer-ui-recipes.md)                 | Complete product compositions and application-owned behavior. |
| [React Hook Form adapters](https://github.com/santi020k/lumen/blob/main/packages/react-hook-form/README.md)     | Managed fields, composite controls, and schema validation.    |
| [Import and icon performance](https://github.com/santi020k/lumen/blob/main/docs/import-and-icon-performance.md) | Selective imports and reproducible bundle measurements.       |
| [Contributing](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md)                                    | Setup, checks, and contribution workflow.                     |
| [Release history](https://github.com/santi020k/lumen/releases)                                                  | Published releases and version notes.                         |

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](https://github.com/santi020k/lumen/blob/main/LICENSE); third-party artwork retains its own notices.

## Tailwind CSS v4 complement

Tailwind is optional. For utility-based customization, load these imports once in your global CSS:

```css
@import "@santi020k/lumen-react/layers.css";
@import "tailwindcss";
@import "@santi020k/lumen-react/styles.css";
@import "@santi020k/lumen-react/tailwind.css";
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

The subscribe-form components have individual entries under `/components/button`, `/components/card`,
`/components/input` and `/components/label`. See the [React quick start](https://lumen.santi020k.com/docs/frameworks/react).

### Selective form primitives

`components/field` exports Field and FieldError with their prop types; `components/checkbox` exports
Checkbox and CheckboxProps. These entries share the catalog implementations and preserve native
form values, refs, error visibility and glass styling. A `Field` with a `label` is a client component. Import the foundation and matching `field.css`,
`field-error.css`, and `checkbox.css` component styles used by the form. They support server rendering
without pulling the interactive catalog into the module graph.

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
`aria-labelledby`, `role="region"`, and `tabindex="0"` (`tabIndex` in React). The Astro and React
`scrollCue` option supplies the keyboard region and an overflow-only hint automatically with the
`scroll` and `condensed` layouts; pass a string to replace the default label.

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

### Manual code-copy recovery

Pass `recoveryLabel="Select and copy the complete source"` to `Code` or `CodeTabs`
to show a labelled read-only field when clipboard access fails. It contains the exact source,
including empty strings, and selects its contents on focus. Recovery does not take focus and
remains available after transient feedback resets. A successful retry, source update, or tab
change removes it. Omit the prop to keep the existing feedback-only behavior.

## Selection cards

`CheckboxCard` and `RadioCard` provide descriptive choices using real native inputs. Their
`label`, `description`, `icon` and children compose the visible card without replacing native
form submission, reset, required validation or radio grouping.

```tsx
import { RadioCard, RadioGroup } from '@santi020k/lumen-react'
import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/radio-card.css'
import '@santi020k/lumen-react/styles/components/radio-group.css'

;<RadioGroup>
  <legend>Workspace</legend>
  <RadioCard name="workspace" value="personal" label="Personal" description="For your own projects." defaultChecked>
    One member
  </RadioCard>
  <RadioCard name="workspace" value="team" label="Team" description="Shared projects and resources." variant="soft" />
</RadioGroup>
```

Use `CheckboxGroup` with `CheckboxCard` for independent choices. Both support `outline`
(default), `soft`, `tile` (a large icon over the text) and `chip` (a pill for a short label), `invalid`, `disabled`, `required`, and native input props. `className`
styles the card; the `ref`, `id`, ARIA and remaining input props reach the native input.
`icon` is decorative, and children are supplementary metadata. Keep all supplied content
non-interactive. Labels and descriptions receive stable generated IDs; caller-supplied ARIA
references are preserved. Cards support controlled `checked`/`onChange` or uncontrolled
`defaultChecked` and are exported from the main React entry, not the server-only entry.

## Seat maps

`SeatMap` shows places to choose from as `rows`, an `arc` around a stage, a `cabin` or round `tables`.
Every seat is a native checkbox, so the map submits its seat ids under `name`, also before hydration.

```tsx
import { createLumenSeatRows } from '@santi020k/lumen-core'
import { SeatMap } from '@santi020k/lumen-react'

const rows = createLumenSeatRows({ pattern: 'ABC DEF', rows: 12, taken: ['1A', '4C'], notes: { 6: 'Exit' } })

;<SeatMap
  label="Choose your seats"
  layout="cabin"
  max={2}
  name="seats"
  onValueChange={(selected, { result }) => {
    setSeats(selected)

    if (result === 'full') showUpgradeOffer()
  }}
  rows={rows}
  value={seats}
/>
```

Pass seats as `sections`, `rows` or a text `plan`, or pass `capacity={{ total: 80, taken: 52 }}` for a
read-only picture of how full a place is. `readOnly` does the same for the other three. Set `value`
to control the selection, or `defaultValue` to let the component hold it. With `max={1}` a new seat
replaces the old one. With a higher `max`, a press past it is refused: the selection stays, `result`
is `full` and the summary says why. `required` blocks the form until a seat is chosen.

The seats are one tab stop. Arrow keys move by the drawn position, and Home and End go to the ends of
a row. If the focused seat becomes taken, focus moves to the closest free seat. With React Hook Form,
use a `Controller` and pass `field.value` and `field.onChange` as `value` and `onValueChange`.

## Record editing and collection workbenches

Use `RecordEditor` for reviewed row or cell changes, `DataTableView`'s optional `layout` controls for
column widths/order/pinning, and `useCollectionMovement` for controlled collection moves. These
capabilities preserve host ownership of data, revisions, authorization and persistence. Optional
entry points are `/components/record-editor`, `/components/data-table-layout` and
`/collection-movement`. See the [complete workbench recipes](../../docs/workbench-recipes.md) for
installation, runnable examples and the provider-neutral AI conversation workflow.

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
other, `tone`, `shape`, `liquid` and `asChild`. For a rolling label, put a `TextRoll` inside the
button.

```tsx
;<Button launch orbit shine variant="outline">
  <TextRoll text="Get started" />
  <Icon icon={ArrowRight} decorative />
</Button>
```

Button accepts optional `tone="danger"` or `tone="success"` independently of `variant`.
Use `variant="ghost"` for a quiet action, `outline` or `secondary` for supporting actions,
and the default variant for the primary action. Tone changes color only; keep explicit action
labels and confirmation behavior in the application.

Omitting tone uses the selected theme’s treatment. Default Lumen 6 uses a tinted `destructive`
variant; named themes can retain a filled treatment. Explicit tone takes precedence over the
variant’s semantic color. The API is unchanged; replace
`variant="destructive"` with `variant="ghost" tone="danger"` only when a quiet action is intended.

## Hover card previews

Use `HoverCard` with the existing `PopoverTrigger` and `PopoverPanel` components to enable
pointer and keyboard previews. Raw children remain supported as static content; they are not
cloned or automatically bound as triggers.

```tsx
;<HoverCard>
  <PopoverTrigger>Preview profile</PopoverTrigger>
  <PopoverPanel>
    <a href="/profile">View profile</a>
  </PopoverPanel>
</HoverCard>
```

Import these components from `@santi020k/lumen-react`, plus the foundation, hover-card,
button, and popover component styles. The panel opens on pointer or focus entry and stays open
while focus moves within the card. Pointer departure waits 150 ms so the pointer can cross the
panel gap; re-entry cancels that timer. Escape closes it and returns focus to the trigger; outside
pointer presses and focus departure close it. Disabled triggers do not open previews on hover
or focus. Root mouse/focus handlers compose with this behavior and can prevent it.

`open` and `onOpenChange` provide controlled state; `defaultOpen` initializes local state.
Floating placement options match `Popover`. Existing `glass`, class names, aside attributes,
and static children keep their previous behavior.

## Lumen Classic

Use `data-lumen-preset="classic"` for the previous warm-paper and teal appearance while
keeping the redesigned v6 default elsewhere. Import `styles/themes/classic.css` from this
package when using selective styles; full Lumen CSS already includes it. Light/dark follows
the surrounding scheme. Classic restores Montserrat, 6/10/12px radii, historical chart colors
and shadows; explicit preset boundaries keep the new default-only control treatments out.
The new v6 APIs and behavior remain available: Classic is an appearance, not a v5 runtime.

Status colors use the v6 accessible values, so status text meets AA contrast on Classic
surfaces.

## Cascading selection

`Cascader` supports controlled `value`/`onValueChange` and uncontrolled `defaultValue` leaf
selection across nested `options`, with `disabled` propagation on branches, full keyboard column
navigation (`ArrowDown`/`ArrowUp`/`Home`/`End`/`ArrowRight`/`ArrowLeft`/`Escape`), form submission
via a hidden input when `name` is set, and native form `reset` handling. Selecting a leaf closes
the popover, emits a bubbling `ui:cascader-change` event with `{ value }` in its detail, and calls
`onValueChange`. Focus returns to the trigger when it was in the panel or fell back to the page
or enclosing dialog. A control that your application explicitly focused keeps focus.

## Guided tours

`Tour` supports controlled `open`/`onOpenChange` and `step`/`onStepChange` alongside uncontrolled
`defaultOpen`/`defaultStep`. The open state sets the root `hidden` attribute, so `Tour` doesn't
accept a `hidden` prop. Set `label` for the dialog `aria-label` (default `"Guided tour"`) and
`prevLabel` to render a Back control on steps after the first. When `id` is provided, matching
`[data-ui-tour-open="#id"]` triggers request opening the tour. Escape, `[data-ui-tour-close]`,
`[data-ui-tour-backdrop]`, and advancing past the final step request closure. In controlled
mode these actions call `onOpenChange`, and the tour follows the supplied `open` value. When
the tour closes, focus returns to the element that had focus before opening if it is still connected.

## Interactive toggles

`Toggle` activates on click in React without requiring the Astro runtime. Pressed state follows
`pressed` over inherited `aria-pressed` over uncontrolled `defaultPressed`; passing `pressed` or
`aria-pressed` keeps pressed state externally owned and calls `onPressedChange` with the requested
boolean state without self-mutating `aria-pressed`. Setting `controlled` or a direct
`data-ui-controlled` attribute also prevents internal state mutation while still emitting
`ui:toggle-intent` and invoking `onPressedChange`. On click, consumer `onClick` runs first; if
`event.defaultPrevented` is set, or the button is disabled (`disabled`, an enclosing
`<fieldset disabled>`, or `aria-disabled="true"`), toggle activation (`ui:toggle-intent`,
`onPressedChange`, and pressed state updates) is blocked. Otherwise `Toggle` dispatches a bubbling,
cancelable `ui:toggle-intent` event with `{ pressed }` in its detail, and calling
`event.preventDefault()` on that intent cancels `onPressedChange` and state updates.

`ToggleGroup` manages roving keyboard focus across its owned toggles, buttons, links, and
`[role="button"]` / `[role="menuitem"]` controls with Arrow, `Home`, and `End` keys (including RTL
direction reversal), skipping native disabled, hidden, and inert controls while keeping
`aria-disabled="true"` controls focusable. Arrow navigation moves focus only without altering
`aria-pressed` or emitting toggle activation events; individual `Toggle` controls retain independent
click, keyboard activation, cancellation, and controlled state. Nested roving groups and foreign
`[data-ui-owner]` subtrees remain isolated, and `ToggleGroup` forwards React 19 `ref` handles.

`Toolbar` and `Menubar` share the same focus-only roving keyboard contract with Arrow, `Home`, and
`End` navigation (including RTL horizontal reversal), skipping native disabled, hidden, and inert
items while keeping `aria-disabled="true"` controls focusable. Navigation moves focus only without
changing pressed or expanded state or emitting click or change events; nested roving groups (such as
a `ToggleGroup` inside a `Toolbar`) and foreign `[data-ui-owner]` subtrees stay isolated, and both
components forward React 19 `ref` handles to their root elements.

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

```tsx
<SectionHeader title="Revenue" headingLevel={3} size="sm" help="Net of refunds." helpLabel="About revenue" helpMode="inline" />
<DataTable
  columns={[{ key: 'amount', header: 'Amount', numeric: true }]}
  rows={[{ id: 'invoice-1', amount: 'COP 24,000' }]}
/>
```

## Native forms and sticky notices

Use `nativeSelect` with `mode="select"` when the form needs a real select, its validity state
or a ref. Keep the visible input id distinct from the select id. The select owns the form name,
required constraint and native change event. A typed query remains a draft until a choice is
committed. Pass `commitExact` to accept a single enabled exact label on Enter or blur, or provide
a custom matching function and `filterOption` for locale-aware search.

An empty option value clears the selection, regardless of its position in the list. If the
current value is missing or disabled, the select submits an empty string and a required field
fails validation. This also applies when the form resets to an unavailable default.
With `nativeSelect`, the popup and select share one option per value. They keep the first
enabled option for each value, or the first disabled option if all matches are disabled.

```tsx
import { Combobox } from '@santi020k/lumen-react'
import { useRef } from 'react'

function Region() {
  const ref = useRef<HTMLSelectElement>(null)
  return (
    <Combobox
      id="region-search"
      label="Region"
      list="regions"
      mode="select"
      name="region"
      nativeSelect={{ id: 'region', ref }}
      options={[{ label: 'Bogotá', value: 'bog' }]}
      commitExact
      clearLabel="Clear region"
      required
    />
  )
}
```

- `<AmountField currencyPrefix="COP" aria-label="Amount in COP" name="total" />` keeps the
  currency outside the submitted decimal.
- `<NumberField stepper={{ decrement: 'Remove', increment: 'Add' }} min={1} step={1} />`
  follows the native input step and bounds. Omit the buttons for `step="any"`.
- `<DatePicker editable name="due" aria-label="Due date" />` exposes the browser's editable
  date segments alongside the calendar. The form receives an ISO date.
- Put `DropdownMenuItem` children in `<DropdownMenuRowActions label="Actions for invoice 12">`
  inside a scrollable table. It anchors at the logical end and uses the browser popover layer
  where available.
- Place `<Banner sticky aria-label="Archive">Archived version</Banner>` before `SiteHeader`.
  Its contribution to `--ui-banner-height` updates on resize and is removed on unmount.

For a single icon action, use the button's accessible name for the tooltip as well. A compact
action can remain recognizable when its tooltip is closed.

```tsx
import { Button, Icon, Tooltip, TooltipContent } from '@santi020k/lumen-react'

function EditAction({ edit }: { edit: () => void }) {
  return (
    <Tooltip>
      <Button aria-label="Edit invoice" onClick={edit} size="icon" type="button" variant="ghost">
        <Icon decorative name="pencil" />
      </Button>
      <TooltipContent>Edit invoice</TooltipContent>
    </Tooltip>
  )
}
```

## Summary charts

The nine components in `@santi020k/lumen-react/summary-charts` render on the server.
Load the shared summary styles alongside the foundation.

```tsx
import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-core/styles/summary-charts.css'
import {
  ColorScale,
  DataLegend,
  GaugeChart,
  MetricComparisonCard,
  ProgressRing,
  RadarChart,
  SlopeChart,
  Treemap,
  WaffleChart
} from '@santi020k/lumen-react/summary-charts'

const sources = [
  { label: 'Search', value: 48 },
  { label: 'Direct', value: 32 },
  { label: 'Links', value: 20 }
]

export function Overview() {
  return (
    <>
      <WaffleChart label="Visits" data={sources} />
      <Treemap label="Sources" data={sources} />
      <RadarChart label="Channel scores" data={sources} />
      <SlopeChart label="Weekly visits" data={[{ label: 'Search', before: 41, after: 48 }]} />
      <GaugeChart label="Capacity" value={72} />
      <ProgressRing label="Reviews" value={18} max={24} />
      <MetricComparisonCard label="Visits" value={100} previous={85} previousLabel="Last week" better="higher">
        <DataLegend label="By channel" data={sources} />
      </MetricComparisonCard>
      <ColorScale
        label="Load"
        stops={[
          { label: 'Low', color: 'green' },
          { label: 'High', color: 'orange' }
        ]}
      />
    </>
  )
}
```

Pass a larger `total` to leave empty waffle cells. Use `null` for missing slope endpoints.
The gauge and ring clamp readings to the given bounds and accept a `formatValue` callback.

## Motion scenes

Import `@santi020k/lumen-core/styles/scenes.css` alongside the foundation. Install
`@santi020k/lumen-core` as a direct dependency when using this stylesheet.

```tsx
import { ScrollScene, ScrollShrink } from '@santi020k/lumen-react/scenes'

export function Stage() {
  return (
    <ScrollScene sticky duration="200vh">
      <ScrollShrink to={0.65}>Selected work</ScrollShrink>
    </ScrollScene>
  )
}
```

The same entry exports `HorizontalScroll`, `HoverPreview`, `ImageMosaic`, `ScrollTimeline`,
`IntroLoader`, `CurvedSection`, `MediaTransition` and `Guidelines`. Use the
[shared scene options](https://github.com/santi020k/lumen/blob/main/packages/astro/README.md#motion-scenes)
with React children and pass the preview as a `preview` prop. Include a `MotionToggle` for looping scenes.
