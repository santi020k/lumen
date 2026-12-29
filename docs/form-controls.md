# Web form control contracts

Astro, React, and Elements share form behavior while retaining each framework's event model.
Applications own submitted data, validation policy, persistence, and requests. Native adapters use
platform bindings and validation flows rather than HTML form association.

## Native and Rust forms

Keep a stable name for each field, such as `email`. Use that name for local validation, server
errors and focus, even when the visible label is translated. Keep the draft in the app. A rejected
save leaves the values in place. Report edits so that correcting one field clears its message
and a late response cannot overwrite the new draft.

| Adapter                                                                                                                                 | Start a save                                                               | Show a field error and report edits                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [React Native](../packages/react-native/README.md#validate-and-submit-a-form)                                                           | `useLumenForm` and `form.submit()`                                         | Spread `form.field(name)` on `LumenFieldGroup` and call `form.edit(name)`                          |
| [SwiftUI](../packages/swift/README.md#submit-a-form-with-lumenformstate)                                                                | `await form.submit` on `LumenFormState`                                    | Pass `form.message(for: name)` and use `form.binding(for: name, $value)`                           |
| [Compose](../packages/compose/README.md#submit-a-form-with-lumenformstate)                                                              | `rememberLumenFormState()` and `form.submit`                               | Pass `form.message(name)` and call `form.onFieldChange(name)`                                      |
| [HarmonyOS](../packages/arkui/README.md#validate-and-submit-a-form)                                                                     | `LumenFormState.submit`                                                    | Pass `form.message(name)`, call `form.edit(name)` and connect `LumenErrorSummary` to focus targets |
| [Dioxus](../packages/dioxus/docs/components/inputs.md#form)                                                                             | Give `Form` a `submit` callback                                            | Use a named `Field` with a label and a reporting control such as `Input`                           |
| [GPUI](../packages/gpui/README.md#labelled-fields-errors-and-submit) and [GPUI CE](../packages/gpui-ce/README.md#text-fields-and-forms) | Match `LumenFormSubmit::Started` and pass its handle to `finish` or `fail` | Pass `form.field_error(name)` to `LumenTextField` and call `form.edit(name)`                       |

A second press while a submission is pending cannot start another save. Reset clears errors and
invalidates the current attempt. The app decides whether to clear controlled values. An ignored
reply can still correspond to a write on the server, so make retries safe there too.

## Visual sizing

Input, NativeSelect, Select, PhoneInput and Segmented use `visualSize` in Astro/React and
`visual-size` in Elements wherever visual sizing is supported. The shared
`LumenControlVisualSize` type accepts `default`, `sm` and `lg`. Native input and select `size`
remains numeric. PhoneInput forwards native character width through `inputProps.size` in
Astro/React. Button/action, icon, container and native-platform sizing retain their own contracts.

## Form looks

Every form control draws its frame from the same variables, so one setting restyles a whole form.
Set `fieldVariant` and `labelPlacement` on `Form` in Astro and React. On any other container, and on
the native form in Elements, use the attributes. The nearest container wins. A form without a look
uses the theme's default.

**Upgrading existing forms.** Default and Classic keep their original boxes. Paper uses a baseline,
Signal has a bold outline, and Voltage has a thin ring. Studio uses a shallow inset, Mono keeps
square corners, and Dots rounds the frame. Luminous adds a light tint and Aura uses a soft fill.
Set `fieldVariant="outline"` on a form or `data-ui-field-variant="outline"` on a container to keep
a visible box when the theme changes. A nested form can still choose another look.

| `fieldVariant` or `data-ui-field-variant` | Look                                         | Use it for                              |
| ----------------------------------------- | -------------------------------------------- | --------------------------------------- |
| `outline`                                 | The box, whatever the preset's default       | Most forms, and resetting a nested part |
| `filled`                                  | A tinted field with a strong bottom line     | Short public forms and phone layouts    |
| `underline`                               | A bottom line without a box                  | Editorial pages and large type          |
| `quiet`                                   | A frame that shows on hover, focus and error | Editing content that's already there    |
| `soft`                                    | Tinted and rounded, framed on focus or error | Friendly sign-up and onboarding forms   |
| `inset`                                   | A recessed surface with an inner shadow      | Dense tools and settings panels         |

Try the [form playground](https://lumen.santi020k.com/playground#forms) to compare field styles,
themes and label positions on login, checkout, settings and dashboard forms. The examples run
locally in the browser.

All six looks are available on the web, Dioxus, React Native, SwiftUI, Compose, both GPUI editions
and the ArkUI pilot. Native forms default to an outline. Use an explicit look to match a web form.

| `labelPlacement` or `data-ui-label-placement` | Label position                                                     |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `top`                                         | Above the control, the default                                     |
| `inside`                                      | Inside the frame, or above it when the form is narrower than 13rem |
| `start`                                       | Beside the control, and back on top in narrow containers           |

```astro
<Form fieldVariant="filled" labelPlacement="inside">
  <Field><Label for="email">Email</Label><Input id="email" name="email" type="email" /></Field>
</Form>
```

```html
<form data-ui-form data-ui-field-variant="filled" data-ui-label-placement="inside">
  <lumen-field>
    <lumen-label id="email-label">Email</lumen-label>
    <lumen-input aria-labelledby="email-label" name="email" type="email"></lumen-input>
  </lumen-field>
</form>
```

Use top labels for long questions or translations. Inside labels use a single line. When text grows
and the form has less than `13rem` of space, the web controls move the label above the field so it can wrap.

Avoid `quiet` for a new form because an empty quiet field is hard to find. Checkboxes, switches and
groups without a single frame keep their label on top when the form uses `inside`. For a look of
your own, set the [field variables](styling-contract.md#form-fields) on the form.

### Coordinated presets

Set `preset` on an Astro or React form, `data-ui-form-preset` on an HTML form, or
`preset: FormPreset::Soft` in Dioxus. Omit it to inherit the theme. Use the normal button
for the primary action and `variant="secondary"` for its companion.

| Preset   | Field                                          | Primary | Secondary |
| -------- | ---------------------------------------------- | ------- | --------- |
| default  | Outline                                        | Solid   | Outline   |
| soft     | Soft                                           | Solid   | Soft      |
| minimal  | Underline                                      | Solid   | Ghost     |
| elevated | Inset                                          | Raised  | Outline   |
| rounded  | Soft with rounded ends on single-line controls | Pill    | Soft pill |

An explicit field variant overrides the preset's frame. Specific button variants such as
`destructive`, `ghost` and `outline` keep their own look. Use `density` (`data-ui-density` in HTML)
to select `compact`, `comfortable` or `spacious`. This reuses the control height and padding tokens.
Override `--ui-form-gap` for the spacing between fields and `--ui-field-row-min` for the minimum
width of a separate column (12rem by default).

### Form layout

- Import `TextField`, `SelectField`, `TextareaField` and `FieldRow` from the Astro or React
  package's `/form-controls` entry. Supply a label and name, then pass control attributes directly.
  Each field accepts a hint, error and span. Use `Field` for custom children.
- `FieldRow` lays out separate fields in up to one, two or three columns. It wraps when space runs out.
  [Compare layouts and copy the examples](https://lumen.santi020k.com/docs/forms#form-recipes).

- `FieldGroup` joins short fields people read as one thing, such as card details. Give a `Field`
  `span="half"` or `span="third"` (`data-ui-field-span` in Elements) to share a row.
- `FormSection` titles a part of a long form. Its text sits beside the fields in wide containers.
- `FormActions` closes a form with its buttons and an optional announced `status`. `sticky` keeps it
  at the bottom of the viewport.
- `ChoiceList` shows `RadioCard` or `CheckboxCard` choices as rows in one frame. The cards also take
  `variant="tile"` for a large icon over the text and `variant="chip"` for short labels.

In Elements, author the parts yourself with their `data-slot` names. The
[component pages](https://lumen.santi020k.com/docs/components/field-group) show the markup.

### Number field buttons

Use `NumberField` for quantities. Set `stepper={{ decrement: 'Remove a seat', increment: 'Add a seat' }}`
in Astro or React. On `lumen-number-field`, supply `decrement-label` and `increment-label`. Give the
input its own label too. Astro shows the buttons once `UIPrimitives` loads. Without the two button
names, with `step="any"`, or for another input type, the field stays a plain input.

Buttons use native stepping, including decimal steps, `min` and `max`. They preserve arrow-key
editing and never submit the form. A change fires one `input` and one `change` event. Disabled and
read-only fields cannot be stepped.

## Value ownership and resets

React controlled `value` or `checked` remains application-owned. Uncontrolled controls use their
configured defaults. An accepted native reset restores uncontrolled defaults, closes transient
selection drafts, and does not report a user change. Canceling the reset preserves current values
and open drafts. Keep the controlled owner in sync through the documented callback; do not change
control modes during an edit.

Astro controls use native form values, with progressive enhancement preserving the native reset.
Elements scalar controls expose current `value` and `checked` properties separately from their
configured `defaultValue` and `defaultChecked`. Setting `checked` changes the current selection
without rewriting its reset default. A host `value` attribute deliberately configures its value;
use the current-value property for edits that should preserve the reset baseline.

Moving an Elements scalar control preserves its current native value and configured reset baseline.
Reconnection rebinds event forwarding and validity synchronization once. Disconnecting removes those
listeners. Applications should listen on the public host rather than the generated child.

## Submission, disabled state, and validity

Native controls submit through `name`. Where documented, `form` associates a control with an
external form; its reset follows that owner. Disabled controls and controls inside a disabled
fieldset are excluded from submission. Read-only controls retain their submitted value.

Elements scalar controls use ElementInternals when available, with a native light-DOM fallback.
Both paths submit a single value once, omit unchecked checkboxes, and preserve native validity.
A multiple NativeSelect submits every selected enabled option under its name. Reset restores the
original selected options. Attribute updates must not reactivate a control disabled by its fieldset.
`checkValidity`, `reportValidity`, and `setCustomValidity` retain native semantics; the application
supplies safe validation text and visible field feedback.

## Events and accessible controls

Astro and Elements expose their documented DOM input/change events. Scalar Elements events bubble
from the public host once. React keeps native `onChange` alongside component-specific typed
callbacks where documented; an interaction invokes each corresponding callback once. Reset and
programmatic property assignment do not synthesize user-change callbacks.

Elements Select uses `ui-select-field` for its frame; `ui-select` styles its native input and
visible trigger.

Use a visible label associated with the focusable input or trigger. Elements hosts and generated
native inputs can have distinct IDs; follow the package's documented association contract. Keep
required, disabled, read-only, and error descriptions consistent with visible copy.

## Field errors and server messages

Astro and Elements forms with `data-ui-form`, and React forms with `Form` or `useFormValidation`,
share these rules:

| Event                          | Error added by validation                   | Error your server rendered  |
| ------------------------------ | ------------------------------------------- | --------------------------- |
| A valid field loses focus      | Clears                                      | Stays                       |
| The field's value changes      | Is checked again                            | Clears                      |
| The field fails a native check | Shows the `data-error-*` or browser message | Replaced by the new message |
| An accepted reset              | Clears                                      | Stays                       |
| A canceled reset               | Stays                                       | Stays                       |

`useFormValidation` is the exception: it leaves a server message alone when the value changes. An error
returned from a submission, through `Form submit` or `waitUntil`, also clears on an accepted reset.

A replaced server message does not come back when the field becomes valid. Render it again from the
next response if it still applies.

An invalid submit fills the form's ErrorSummary and focuses it, even when the summary started hidden.
Without a summary, focus goes to the first invalid control. In a `DialogForm`, focus goes to the first
invalid control unless there is a form-level message, which only the summary shows. A pending form is
`aria-busy` and ignores repeated submits. `useFormValidation` does neither: it focuses the first invalid control and leaves the
request to you.

An accepted Astro or Elements reset also returns the form's `data-status` to `idle`. In React, call
`formProps.onReset` from your own `onReset` if you pass one after spreading `formProps`; otherwise the
added errors stay.

## ListBox accessibility and validation

Enhanced Astro and Elements ListBox and React ListBox expose one accessible control: the visible
list. The native select retains submission and validity but leaves the tab order and accessibility
tree. Labels targeting or wrapping the select name the list; explicit `aria-labelledby` and
`aria-label` take precedence. Label clicks and native select focus move focus to the visible list.
Descriptions, required state, and consumer validation ARIA attributes reach that list.

An unselected required single ListBox remains invalid until an option is chosen. Native validation
marks and focuses the visible list when it is the first invalid control. Consumer `aria-invalid`
takes precedence over Lumen-generated validity feedback. An accepted reset clears generated
invalid feedback; a canceled reset preserves it and the current selection.

React ListBox `onFocus` and `onBlur` fire once when focus enters or leaves the visible list.
Their event target remains the `HTMLSelectElement`, including its form name, so existing form
integrations retain their native event contract. `LumenListBoxController` validates once on blur.

## DatePicker feedback and placement

The visible trigger mirrors `aria-invalid`, `aria-describedby`, and `aria-errormessage` from the
input. Astro and Elements also track later native input attribute changes. Generated native
validation feedback clears after valid values, relevant constraint changes, or accepted resets;
explicit application errors remain application-owned. Astro keeps an open calendar and focused
day when only input ARIA feedback changes. React reopens on the currently selected month.

Calendars use shared floating placement and enter the top layer when the Popover API is available,
avoiding clipping inside scrolling dialogs. Older browsers retain fixed placement. Verify scroll,
resize, Escape, and dialog dismissal in the application's supported browsers.

## React InputOTP paste

`InputOTP` paste reports the sanitized code once to consumer `onChange` and `onValueChange`
callbacks, including controlled values and React Hook Form controllers. `useInputOTP` also
notifies `onValueChange` once per input. A consumer `onPaste` handler can call `preventDefault()`
to cancel Lumen's paste handling. Uncontrolled InputOTP retains typed digits without requiring
an `onValueChange` callback.

## Seat maps

SeatMap lets people choose a seat by its position, or shows how full a place is. It draws straight
`rows`, an `arc` around a stage, a `cabin` or round `tables`. Every seat is a native checkbox that
submits its id under `name`.

With fewer than about 10 options and no layout to show, use Checkbox or Select. For general
admission, ask how many places with NumberField: people choose a number there, not a seat.

### Describe the seats

Pass one of `sections`, `rows`, `plan` or `capacity`. If you pass more, the first one in that order is
used.

`plan` is text with one line per row. Letters can be upper or lower case.

| Character                              | Meaning                     |
| -------------------------------------- | --------------------------- |
| `o`                                    | Available                   |
| `x`                                    | Taken                       |
| `h`                                    | Held                        |
| `#`                                    | Blocked                     |
| `w`                                    | Wheelchair place, available |
| space, `_`, `.` or any other character | Gap, such as an aisle       |
| empty line                             | Walkway before the next row |

```astro
---
import { SeatMap } from '@santi020k/lumen-astro'

const plan = ['ooo xxoo', 'ooo oooo', '', 'ww  oooo'].join('\n')
---

<SeatMap label="Choose your seats" name="seats" max={4} stage="Screen" plan={plan} />
```

Rows are named A, B, C and so on. Start a line with a label and a colon, such as `12: ooo ooo`, to name
it yourself. Seats are numbered from the left without counting gaps, so ids look like `A1`, or `12-3`
when the row label ends in a digit. Leading spaces are gaps too, so don't indent the lines. For tiers,
call `parseLumenSeatPlan(text, { tiers })` and pass the result as `rows`.

`createLumenSeatRows` builds numbered rows, as in a plane or a bus:

```ts
import { createLumenSeatRows } from '@santi020k/lumen-core'

const rows = createLumenSeatRows({
  pattern: 'ABC DEF',
  rows: 20,
  spaceBefore: [12],
  notes: { 12: 'Exit' },
  skip: ['12A', '12F'],
  taken: ['3A', '3B'],
  tiers: [{ id: 'legroom', from: 12, to: 13 }]
})
```

Ids are the row number and the letter, such as `12A`. `start` sets the first row number, and `held`,
`blocked` and `accessible` take ids like `taken` does. An id in several lists is blocked before taken,
and taken before held.

`capacity={{ total: 80, taken: 52 }}` draws one dot per place without a seating plan. It also takes
`held`, `blocked` and `rows`. The map is always read-only, and its summary says "52 of 80 taken".

A map holds up to 2,000 seats and a row up to 80 places, gaps included. Anything past that is dropped.
A `capacity` above 2,000 is drawn to scale instead, and its text keeps the real numbers.

`suggestLumenSeats(sections, count)` returns the ids of the best free seats next to each other in one
row, or an empty list when there are none. It never suggests wheelchair places.

### Check every seat on the server

A selection in the browser is not a reservation. Two people can choose the same seat, and `max` and
`required` only run in the browser. When the form arrives, read the ids with
`formData.getAll('seats')`, check that each one exists, is still free and fits the limit, and hold
them together on the server.

Statuses can also go stale while the page is open. Pass new data to update them: new props in React,
the property again in Elements, or a new render in Astro. A selected seat that is no longer available
leaves the selection and is not submitted. If it had the focus, the closest free seat gets it, or the
plan when no seat is free.

### Keyboard, screen readers and touch

In Astro, choosing and submitting work without a script, and then every seat is a tab stop. The script
adds one tab stop for all seats, arrow keys that follow the drawing, Home and End for the ends of a row
or table, `max`, `required` and the live summary. Server-rendered React works the same way before it
hydrates. Elements draws the map itself, so it needs its script. Space selects a seat, and arrow keys
skip seats that can't be chosen.

The plan is a named region that scrolls when it is too wide. It is a tab stop of its own, so people can
scroll it with the keyboard. Each row says its name, how many seats are free and its note, such as "Row
12, 4 of 4 free, Exit". Each seat says its name, tier, price and status, such as "Seat A, Extra legroom,
$24, Taken". The key is hidden from screen readers because the seats already say the same.

Tiers and statuses differ by their mark as well as their color. A `brand` tier is a plain ring, `accent`
has a dot in its center and `neutral` is dashed.

On touch screens, seats grow up to 44px while the whole plan fits, and shrink a little, from 36px to 32px,
when that keeps a plan from scrolling. A wider plan scrolls and opens at the first selected seat, or else
at its center. A read-only map always shrinks to fit.

### Differences between frameworks

|                                   | Astro and Elements                                      | React                                                            |
| --------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------- |
| Report                            | `ui:seat-map-change` with `detail.selected`             | `onValueChange(selected, { result })`                            |
| Refused press                     | No event                                                | Runs with `result: 'full'`                                       |
| Selected seat becomes unavailable | Fires the event                                         | No call, so compare `value` with the new data                    |
| Form reset                        | Returns to the default seats, no event                  | Returns to `defaultValue` or keeps a controlled `value`, no call |
| Script                            | `UIPrimitives` in Astro, the element itself in Elements | The component itself                                             |

`result` is `added`, `removed`, `replaced`, `full` or `unavailable`. With `max={1}` a new seat replaces
the old one.

Elements takes `sections`, `rows`, `tiers`, `capacity` and `labels` as properties or JSON attributes,
and `default-value='["12A"]'` for the first selection. Its `value` property reads or sets the selected
ids without an event. With React Hook Form, use a `Controller` and pass `field.value` and
`field.onChange` as `value` and `onValueChange`.

The `lumen-dioxus` crate has its own `SeatMap` with the same layouts and text plan. Build seats with
`create_seat_rows`, `parse_seat_plan` or `SeatCapacity`, and read `value` and `result` in
`on_value_change`. Dioxus Native differs in places; see the
[Dioxus inputs guide](../packages/dioxus/docs/components/inputs.md#seatmap).

## Mixed web adapters

React DatePicker, Calendar (including `useCalendar` roots), InputOTP, and SeatMap render
`data-ui-owner="react"`. Astro and Elements enhancers skip those roots, preserving React IDs,
label associations, and state across hydration. Retain the marker when composing custom roots;
use each adapter's documented initialization rather than enhancing the same control twice.

## Verification coverage

The web package suites cover controlled/uncontrolled values, canceled and accepted resets, pending
reset cleanup, date validity, phone values, Combobox state, and callback counts. In particular:

- React: `date-controls.test.ts`, `phone-input.test.ts`, `combobox.test.ts`,
  `image-comparison.test.ts`, `seat-map.test.tsx`, `segmented.test.ts`, `select-form-contract.test.ts`,
  `form-validation.test.tsx`, and `state-updates.test.ts`.
- Elements: `dates.test.ts`, `phone-input.test.ts`, `file-upload.test.ts`,
  `image-comparison.test.ts`, `index.test.ts`, `form-association.test.ts`, `shadow-scope.test.ts`,
  `scalar-form-lifecycle.test.ts`, and `seat-map.test.ts`.
- Astro: package runtime tests exercise native controls and their shared Core controllers.
- Browser conformance: `tests/frameworks/framework-conformance.spec.ts` checks real form association,
  callback counts, resets, relocated controls, disabled fieldset containers, and multiple-select submission.

Use `pnpm run test` for the package suites and `pnpm run test:framework-conformance` for browser
coverage. jsdom alone cannot verify ElementInternals submission and browser reset callbacks.

React consumers can compose more complex flows with the optional [form workflow hooks](powerful-forms.md).
