# Inputs

Form inputs and choices for `lumen-dioxus`: option lists, comboboxes, numeric fields, choice
groups, and form helpers. Each component renders the classes and attributes of its
`@santi020k/lumen-react` counterpart unless its section lists a deviation, and every interaction runs
in Rust, so it works without JavaScript on Dioxus Native.

Renderer notes that apply to the whole group:

- Dioxus Native (Blitz) has no focus or blur events and does not fire `onmounted`, so focus does not
  move programmatically there. Keyboard handling continues from the last active item instead.
- Floating lists render in the tree without the `popover` attribute, with a `DismissLayer` before
  them while open. On Native, `position: fixed` currently behaves like `absolute`, so a click
  outside the component's box may not reach the layer; Escape and Tab still close the list.
- Native radios and checkboxes ignore `appearance: none` in Blitz, so choice controls render ARIA
  buttons with hidden inputs for form submission.
- Form `reset` events cannot be observed from a control, so components keep their state on reset
  unless a section says otherwise.

## AmountField

A localized money amount: the visible input shows grouped, localized text (`1.234,50` in `es-CO`),
and a hidden input submits the exact ASCII decimal (`1234.50`) under `name`.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | Controlled ASCII draft, such as `"1234.50"`. |
| `default_value` | `String` | `""` | Initial ASCII draft when uncontrolled. |
| `locale` | `String` | `"en-US"` | Separators, minus sign, and digits. |
| `fraction_digits` | `u8` | `2` | 0 to 20. |
| `allow_negative` | `bool` | `false` | Accepts negative amounts. |
| `min`, `max` | `Option<String>` | `None` | Inclusive bounds as complete ASCII decimals. |
| `invalid_message` | `Option<String>` | `None` | Message for incomplete or invalid amounts. |
| `range_underflow_message` | `Option<String>` | `None` | `{min}` is replaced with the formatted bound. |
| `range_overflow_message` | `Option<String>` | `None` | `{max}` is replaced with the formatted bound. |
| `on_value_change` | `Option<EventHandler<AmountFieldChange>>` | `None` | `draft` and complete `value` after accepted edits. |
| `name`, `form` | `Option<String>` | `None` | `name` goes on the hidden input only. |
| `disabled` | `bool` | `false` | A disabled amount is not submitted. |
| `class` | `Option<String>` | `None` | Classes for the visible input. |
| `attributes` | `<input>` attributes | | For the visible input; `required` is mirrored on the hidden input. |

```rust
let mut amount = use_signal(|| None::<String>);

rsx! {
    Label { r#for: "amount", "Monto" }
    AmountField {
        id: "amount",
        name: "amount",
        locale: "es-CO",
        default_value: "1234.50",
        min: "1000",
        on_value_change: move |change: AmountFieldChange| amount.set(change.value),
    }
}
```

Edits follow lumen-core's amount controller: text that does not parse is reverted, deleting a
group separator removes the adjacent digit, a repeated decimal separator moves the caret past the
existing one, pasted text must use exact grouping, and values are never rounded or converted to
floating point. `AmountFieldOptions::format_draft`, `AmountFieldOptions::parse_draft`,
`amount_field_value`, and `amount_field_range_state` expose the same rules.

Renderer notes:

- Rust has no `Intl.NumberFormat`. Separators come from a built-in table that matches ICU for
  about 60 common locales (English, Spanish, Portuguese, French, German, Italian, Dutch, Nordic,
  Slavic, Baltic, Turkish, Greek, Hungarian, Romanian, Japanese, Chinese, Korean, Thai, Malay,
  Indonesian, Vietnamese, Hebrew, Urdu, Hindi and Bengali with Indian grouping, Arabic with
  Arabic-Indic digits in Egypt, Saudi Arabia, and Iraq, and Persian digits). Unknown regions use
  their language's entry, and unknown or malformed tags use `en-US`, as lumen-core does for
  malformed tags. Unicode extensions such as `-u-nu-` are ignored.
- Dioxus form events carry no `inputType`, so Backspace and Delete come from `keydown` and pastes
  from `paste` events. Dioxus Native has no paste event; there, an edit that inserts several
  characters at once is treated as a paste.
- Web and desktop place the caret after each correction and set the custom validity message
  (range and incomplete-amount errors) on the focused input through `document::eval`. Dioxus Native
  runs no JavaScript and has no constraint validation, so the caret goes where Blitz puts it and
  apps should validate with `amount_field_range_state`.
- Form resets are not observed; reset through the controlled `value` prop.
- Deviations from lumen-react: `fraction_digits` above 20 counts as 20 and drafts that cannot be
  formatted render as typed (lumen-react throws), and invalid bounds are ignored by validation
  (lumen-react reports them and leaves the field unformatted).

## Autocomplete

A search input with `role="combobox"` that suggests values from a `<datalist>`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `list` | `String` | required | Id of the `<datalist>` with the suggestions |
| `options` | `Vec<SelectOption>` | `[]` | Renders that datalist after the input; leave empty to supply your own |
| `r#type` | `String` | `"search"` | The native input type |
| `oninput` | `EventHandler<FormEvent>` | | Fires on every edit |
| `onchange` | `EventHandler<FormEvent>` | | Fires when the value is committed |
| `class` | `Option<String>` | | Extra classes after `ui-input ui-autocomplete` |

Other `<input>` attributes, such as `value`, `name`, and `placeholder`, pass through to the input.

```rust
let mut city = use_signal(String::new);

rsx! {
    Autocomplete {
        aria_label: "City",
        list: "cities",
        options: vec!["Bogotá".into(), "Lima".into(), "Madrid".into()],
        value: city(),
        oninput: move |event: FormEvent| city.set(event.value()),
    }
}
```

Renderer notes: browsers and desktop webviews draw the datalist popup. Dioxus Native has no
datalist popup, so there the input is a plain search field; use `Combobox` when the suggestions
must show on every renderer. Without `options` the markup matches lumen-react exactly; the
`options` datalist is a lumen-dioxus convenience (lumen-react expects you to render the datalist).

## Combobox

A text input with a list of suggestions that filters as you type. Lumen's default for searchable
choices.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `list` | `String` | required | Id of the list; options get `{list}-option-{index}` |
| `label` | `Option<String>` | | Visible label; it also names the list |
| `options` | `Vec<SelectOption>` | `[]` | Suggestions, matched by label or value |
| `value` | `Option<String>` | | Controlled text |
| `default_value` | `String` | `""` | Initial text when uncontrolled |
| `on_value_change` | `EventHandler<String>` | | New text after an edit or a choice |
| `id` | `Option<String>` | `{list}-input` | Id of the input |
| `r#type` | `String` | `"text"` | The native input type |
| `disabled` | `bool` | `false` | Disables the input and keeps the list closed |
| `readonly` | `bool` | `false` | Makes the input read-only and keeps the list closed |
| `aria_label` | `Option<String>` | | Names the input and the list without a visible label |
| `aria_labelledby` | `Option<String>` | | Names the input and the list from another element |
| `onkeydown` | `EventHandler<KeyboardEvent>` | | Runs first; `prevent_default` skips the combobox's handling |
| `onfocus`, `onblur` | `EventHandler<FocusEvent>` | | Focus handlers for the input |
| `class` | `Option<String>` | | Extra classes on the input (lumen-react `className`) |
| `wrapper_class` | `Option<String>` | | Extra classes on the wrapper (lumen-react `wrapperClassName`) |

Other `<input>` attributes, such as `name`, `placeholder`, and `form`, pass through to the input,
as in lumen-react. With `name`, the input submits its text with the form.

```rust
let mut framework = use_signal(String::new);

rsx! {
    Combobox {
        label: "Framework",
        list: "frameworks",
        name: "framework",
        options: vec![
            "Astro".into(),
            "Dioxus".into(),
            SelectOption::from("Svelte").disabled(true),
            "Web Components".into(),
        ],
        value: framework(),
        on_value_change: move |value: String| framework.set(value),
    }
}
```

Keyboard: `ArrowDown` and `ArrowUp` open the list and move the active option (wrapping and
skipping disabled options) while focus stays in the input; `Enter` chooses it, `Escape` closes the
list, and `Tab` leaves and closes it. Typing filters options whose label or value contains the
trimmed text, ignoring case, and choosing an option puts its value in the input.

Renderer notes and deviations:

- The open list renders in place, without the `popover` attribute, after a `DismissLayer` that
  becomes the wrapper's first child; Escape that closes the list also stops propagating, so a
  parent dialog stays open. The closed markup matches lumen-react.
- `options` takes `SelectOption`s instead of lumen-react's strings, so options can have a separate
  label and be disabled (rendered with `disabled` and `aria-disabled="true"`, as in the Astro
  component). String options render exactly like lumen-react.
- Dioxus Native has no focus events, so a click on the input also opens the list and `Tab`
  closes it; on the web, focus and blur do this too.
- The active option scrolls into view on the web and desktop only.
- On Dioxus Native, Blitz keeps the caret's position when a chosen option replaces the text, so
  the caret can land inside the new value; press End to continue typing.
- A form reset does not restore `default_value`, because Dioxus has no form reset event on the
  input.

## InputOTP

A one-time code field: one real `<input autocomplete="one-time-code">` holds the code, and segment
buttons show its characters.

<!-- cspell:words usize -->

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `length` | `usize` | `6` | Segments and code length; 0 also means 6. |
| `max_length` | `Option<usize>` | `length` | The real input's `maxlength`. |
| `value` | `Option<String>` | `None` | Controlled code. |
| `default_value` | `Option<String>` | `None` | Initial code when uncontrolled. |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | The sanitized code after every edit or paste. |
| `disabled` | `bool` | `false` | Disables the input and segments. |
| `input_mode` | `InputOTPInputMode` | `Numeric` | Numeric codes keep ASCII digits only. |
| `pattern` | `String` | `"[0-9]*"` | The default pattern also keeps digits only. |
| `input_class` | `Option<String>` | `None` | Classes for the real input. |
| `class` | `Option<String>` | `None` | Classes for the root element. |
| `attributes` | `<input>` attributes | | For the real input: `name`, `aria_label`, `aria_invalid: "true"`, and others. |

```rust
let mut code = use_signal(String::new);

rsx! {
    Label { r#for: "otp", "Verification code" }
    InputOTP { id: "otp", name: "otp", on_value_change: move |next: String| code.set(next) }
}
```

Typing, Backspace, the arrow keys, Home, and End work in the real input, the active segment
follows the caret, clicking a segment moves the caret there, and the form submits the real input.
`input_otp_sanitize` is the sanitizer, and `input_otp_normalize_numeric` ports lumen-core's strict
`normalizeLumenNumericOTP` for apps that validate codes themselves.

Renderer notes:

- The root keeps lumen-react's `data-ui-owner="react"` marker for markup parity; the Lumen web
  runtime only checks that the attribute exists, so it leaves the field alone.
- Dioxus clipboard events carry no text. On web and desktop a small script, installed once
  through `document::eval`, replaces the whole code with the sanitized clipboard text and
  dispatches an `input` event, like lumen-react, so `maxlength` cannot cut a formatted code such as
  `123 456` short. The caret position is read and placed through `document::eval` as well.
- Dioxus Native runs no JavaScript and cannot move focus or the caret from Rust, so it renders
  Lumen's no-JavaScript fallback: the real input stays visible and the segments are hidden. Typing
  and Blitz's own paste are sanitized the same way.
- Form resets are not observed; reset through the controlled `value` prop.

## ListBox

An always-visible list for single or multiple selection. The list is one focus stop and
`aria-activedescendant` marks the active option, following the WAI-ARIA listbox pattern.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `Vec<SelectOption>` | `[]` | Options without a section heading, shown first |
| `groups` | `Vec<ListBoxGroup>` | `[]` | Options under section headings, shown after `options` |
| `value` | `Option<Vec<String>>` | `None` | Controlled selection; leave unset for an uncontrolled list |
| `default_value` | `Vec<String>` | `[]` | Initial selection when uncontrolled |
| `on_value_change` | `EventHandler<Vec<String>>` | | Called with the whole selection after every change |
| `multiple` | `bool` | `false` | Activating an option toggles it instead of replacing the selection |
| `selection_follows_focus` | `bool` | `false` | Arrow keys, Home, End, and typeahead also select |
| `label` | `Option<String>` | `None` | Visible label that names the list |
| `disabled` / `loading` / `required` | `bool` | `false` | Block selection, show `loading_message`, or require a value |
| `empty_message` / `loading_message` | `Option<String>` | English defaults | Text for an empty or loading list |
| `name` / `form` | `Option<String>` | `None` | Form field name and owner form |
| `aria_label`, `aria_labelledby`, `aria_describedby`, `aria_invalid`, `aria_errormessage` | `Option<String>` | `None` | Naming and error semantics of the list |

```rust
let mut reviewers = use_signal(|| vec!["bruno".to_string()]);

rsx! {
    ListBox {
        label: "Reviewers",
        multiple: true,
        name: "reviewers",
        options: vec![
            SelectOption::new("amina", "Amina"),
            SelectOption::new("bruno", "Bruno"),
            SelectOption::new("chen", "Chen").disabled(true),
        ],
        value: reviewers(),
        on_value_change: move |values| reviewers.set(values),
    }
}
```

Arrow keys wrap and skip disabled options, Home and End jump to the first and last enabled option,
Enter and Space select (or toggle), and printable keys jump to the first label that starts with the
typed text (the query resets 700 ms after the last key). Build sections with
`ListBoxGroup::new("Heading", options)` and `ListBoxGroup::ungrouped(options)`; adjacent groups
with the same heading merge, like lumen-react's `section` field.

Renderer notes and deviations from lumen-react:

- `groups` replaces lumen-react's per-option `section` field, because `SelectOption` is shared with
  the other option lists.
- A named list submits through hidden `<input type="hidden">` elements (one per selected value, in
  option order; a single list with no selection submits an empty value, like the native control),
  and the hidden `<select>` carries no `name`. Dioxus Native does not submit `<select>` values yet.
  Named lists are therefore left out of the markup parity fixtures.
- The visible list is named by `label`, `aria_label`, or `aria_labelledby`. lumen-react also adopts
  external `<label for>` elements that point at the hidden select; that needs a DOM observer, so
  use `aria_labelledby` instead.
- Form resets do not restore `default_value`, and lumen-react's consumer `onFocus` and `onBlur`
  pass-through is not available. A disabled `<fieldset>` does not disable the list; set `disabled`.
- On the web and desktop, a failed `required` check marks the list `aria-invalid="true"` and moves
  focus to the first invalid list, like lumen-react. Dioxus Native has no constraint validation.
- Keyboard and pointer interaction work the same on every renderer, because focus stays on the list.

## Mentions

A textarea that suggests people or things after a trigger such as `@`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `Vec<SelectOption>` | `[]` | Suggestions; a value that starts with the query is shown |
| `trigger` | `String` | `"@"` | The text that starts a mention |
| `value` | `Option<String>` | | Controlled text |
| `default_value` | `String` | `""` | Initial text when uncontrolled |
| `on_value_change` | `EventHandler<String>` | | New text after an edit or an insertion |
| `label` | `String` | `"Mentions"` | Accessible name of the textarea |
| `name` | `Option<String>` | | Form field name of the textarea |
| `placeholder` | `Option<String>` | | Placeholder of the textarea |
| `class` | `Option<String>` | | Extra classes after `ui-mentions` |

Other `<div>` attributes, such as `id`, pass through to the wrapper.

```rust
let mut comment = use_signal(String::new);

rsx! {
    Mentions {
        label: "Comment",
        name: "comment",
        options: vec![
            SelectOption::new("ana", "Ana Torres"),
            SelectOption::new("bruno", "Bruno Costa"),
        ],
        placeholder: "Type @ to mention a teammate",
        value: comment(),
        on_value_change: move |value: String| comment.set(value),
    }
}
```

Typing the trigger followed by ASCII letters, digits, or underscores lists the options whose value
starts with that text, ignoring case. `ArrowDown` and `ArrowUp` move through them (wrapping),
`Home` and `End` jump to the ends, `Enter` (with or without Shift) or a click inserts
`{trigger}{value} `, and `Escape`, `Tab`, blur, or a click outside closes the list.

Renderer notes and deviations:

- Dioxus cannot read the caret position, so the mention must be at the end of the text: typing a
  trigger in the middle of existing text does not open suggestions, and insertion replaces the
  trailing query. lumen-react uses the caret position.
- While suggestions show, a `DismissLayer` becomes the wrapper's first child, and Escape that
  closes them also stops propagating, so a parent dialog stays open. The closed markup matches
  lumen-react.
- On Dioxus Native, Blitz keeps the caret's position when an inserted mention changes the text,
  so the caret stays inside the mention; press End to continue typing.
- Disabled options are never suggested; lumen-react ignores `disabled` here.
- Dioxus SSR writes non-empty text as the textarea's `value` attribute instead of its content.
  Browsers, desktop webviews, and Dioxus Native all show the same text.
- Trigger detection is a linear scan, so very long text cannot slow typing down.

## NativeSelect

The platform's own `<select>`, styled by Lumen. Prefer `Select`, which also works on Dioxus Native;
use `NativeSelect` when the platform picker is a requirement.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `Vec<SelectOption>` | `[]` | Generated options, rendered after `children` |
| `placeholder` | `Option<String>` | `None` | A first, disabled empty option; selected while no value is set |
| `value` | `Option<String>` | `None` | Controlled value |
| `default_value` | `Option<String>` | `None` | Initial value when uncontrolled |
| `visual_size` | `ControlSize` | `Default` | `Default`, `Sm`, or `Lg` |
| `onchange` / `oninput` | `EventHandler<FormEvent>` | | Change handlers; `event.value()` is the new value |
| `children` | `Element` | | Extra `option` or `optgroup` elements |

Any other `<select>` attribute, such as `id`, `name`, `disabled`, or `required`, goes to the
element.

```rust
let mut status = use_signal(|| "draft".to_string());

rsx! {
    NativeSelect {
        aria_label: "Status",
        name: "status",
        options: vec![
            SelectOption::new("draft", "Draft"),
            SelectOption::new("published", "Published"),
        ],
        value: status(),
        onchange: move |event: FormEvent| status.set(event.value()),
    }
}
```

Renderer notes and deviations from lumen-react:

- The selected option is marked with `selected`, which is also what lumen-react's server markup
  renders. Options passed as `children` keep whatever `selected` state you give them.
- Dioxus Native (Blitz 0.2) has no `<select>` widget: it draws every option's text inline, cannot
  open a picker or change the value, and does not submit the value in forms. Use `Select` there.

## NumberField

A number input, `<input type="number" class="ui-input ui-number-field">`, like lumen-react.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | Controlled value. |
| `default_value` | `Option<String>` | `None` | Initial value when uncontrolled. |
| `min`, `max` | `Option<String>` | `None` | Inclusive bounds as ASCII decimals such as `"0.5"`. |
| `step` | `Option<String>` | `None` (1) | Arrow-key step size. |
| `r#type` | `String` | `"number"` | The native input type. |
| `on_value_change` | `Option<EventHandler<String>>` | `None` | The input's text after every edit or step. |
| `oninput`, `onchange` | `Option<EventHandler<FormEvent>>` | `None` | Raw form events. |
| `class` | `Option<String>` | `None` | Appended after the Lumen classes. |
| `attributes` | `<input>` attributes | | `id`, `name`, `aria_label`, `readonly`, `disabled`, and others. |

```rust
let mut guests = use_signal(|| "2".to_string());

rsx! {
    Label { r#for: "guests", "Guests" }
    NumberField {
        id: "guests",
        default_value: "2",
        min: "1",
        max: "12",
        on_value_change: move |value: String| guests.set(value),
    }
}
```

Renderer notes:

- Web and desktop use the browser's number input, including its stepping and character filtering.
- Dioxus Native draws `type="number"` as a plain text field, so there the component adds both in
  Rust: `ArrowUp` and `ArrowDown` add or subtract `step` with exact decimal arithmetic (no floating
  point) and clamp to `min` and `max`, and keys that cannot appear in a number are ignored. Steps
  follow lumen-core's `stepLumenDecimalDraft`: an empty field starts from `min`, a negative `max`,
  or zero, and results are not snapped to a step grid the way browsers snap them.
- Invalid `min`, `max`, or `step` values (such as `step="any"`) turn off the Rust stepping.
- The decimal helpers are public: `number_field_parse_draft`, `number_field_step_draft`, and
  `number_field_in_bounds` port lumen-core's `native-input` contracts, with the same 128-character
  limit and errors (`NumberFieldError`) where lumen-core throws a `RangeError`.

## Select

Lumen's default option list: a `combobox` trigger that opens a `listbox` of options, with a hidden
native `<select>` for labels and validation.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `Vec<SelectOption>` | `[]` | The choices; a first option with an empty value is a selectable placeholder choice |
| `value` | `Option<String>` | `None` | Controlled value |
| `default_value` | `String` | `""` | Initial value when uncontrolled |
| `on_value_change` | `EventHandler<String>` | | Called with the value each time the person picks an option |
| `placeholder` | `Option<String>` | `None` | Trigger text while nothing is selected (default "Select an option") |
| `empty_message` | `Option<String>` | `None` | Listbox text without options (default "No options available") |
| `disabled` / `required` | `bool` | `false` | Disable the select or require a value |
| `id` | `Option<String>` | generated | Native control id; the trigger is `{id}-trigger`, the list `{id}-listbox` |
| `name` / `form` | `Option<String>` | `None` | Form field name and owner form |
| `visual_size` | `ControlSize` | `Default` | `Default`, `Sm`, or `Lg` |
| `glass` | `Glass` | `Off` | `On`, `Subtle`, or `Strong`; also accepts `true` |
| `aria_label`, `aria_labelledby`, `aria_describedby`, `aria_invalid`, `aria_errormessage` | `Option<String>` | `None` | Naming and error semantics of the trigger |

Other `<select>` attributes, such as `autocomplete`, go to the hidden native control, like
lumen-react's rest props.

```rust
let mut plan = use_signal(|| "pro".to_string());

rsx! {
    Label { id: "plan-label", "Plan" }
    Select {
        aria_labelledby: "plan-label",
        name: "plan",
        options: vec![
            SelectOption::new("free", "Free"),
            SelectOption::new("pro", "Pro"),
            SelectOption::new("team", "Team").disabled(true),
        ],
        value: plan(),
        on_value_change: move |value| plan.set(value),
    }
}
```

The keyboard model follows lumen-react: ArrowDown, ArrowUp, Home, and End open the list and move
between enabled options (starting from the selected one); Enter and Space open on the selected
option and pick the focused one; Escape closes and returns focus to the trigger; Tab closes; and
printable keys open the list on the next option whose label starts with the typed text. Space
extends an active typeahead query instead of picking, and the query resets 700 ms after the last
key.

Renderer notes and deviations from lumen-react:

- lumen-react parses declarative `<option>` and `<optgroup>` children. Dioxus children are opaque,
  so `Select` takes `options` only.
- A named select submits through a hidden `<input type="hidden">` (only when an enabled option is
  selected and the select is enabled), and the native `<select>` carries no `name`, because Dioxus
  Native does not submit `<select>` values yet. Named selects are left out of the parity fixtures.
- The open list renders in the tree without the `popover` attribute, with a `DismissLayer` before
  it that closes it on an outside click, so open markup is not part of the parity fixtures. The
  focused option also gets `data-active="true"` while the list is open.
- Name the trigger with `aria_label` or `aria_labelledby`. lumen-react also reads `<label for>`
  elements associated with the hidden select; that needs DOM queries.
- Escape that closes the list also stops propagation, so an enclosing dialog stays open. Form
  resets do not restore `default_value`.
- Dioxus Native cannot move focus or report focus changes, so focus stays on the trigger: keys
  there act on the active option, and the active option shows through `data-active`. Leaving with
  Tab closes the list on every renderer; on the web and desktop, focus leaving the select by other
  means closes it too.

## Slider

A range slider, `<input type="range" class="ui-slider">`, like lumen-react.

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `value` | `Option<f64>` | `None` | Controlled value. |
| `default_value` | `Option<f64>` | `None` | Initial value; the browser default is the midpoint. |
| `min`, `max`, `step` | `Option<f64>` | `None` (0, 100, 1) | Rendered only when set. |
| `disabled` | `bool` | `false` | Disables the slider. |
| `name` | `Option<String>` | `None` | Form field name. |
| `on_value_change` | `Option<EventHandler<f64>>` | `None` | Called while the user drags or presses keys. |
| `class` | `Option<String>` | `None` | Appended after the Lumen class. |
| `attributes` | `<input>` attributes | | `id`, `aria_label`, `aria_valuetext`, and others. |

```rust
let mut volume = use_signal(|| 40.0);

rsx! {
    Slider {
        aria_label: "Volume",
        value: volume(),
        step: 5.0,
        on_value_change: move |next: f64| volume.set(next),
    }
}
```

Renderer notes:

- Server rendering, web, and desktop render lumen-react's markup, and the browser draws and drives
  the range input.
- Dioxus Native (Blitz) cannot draw `<input type="range">`. Once the component detects that the
  renderer runs no JavaScript, it renders a `div` with `role="slider"`, `tabindex="0"`,
  `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and `aria-orientation`, the classes
  `ui-slider ui-dioxus-slider`, a track, a filled range, a thumb, and up to 101 invisible hit zones.
  Clicking or dragging across the track sets the value without measuring layout, which Dioxus
  Native cannot do; the arrow keys, `PageUp`, `PageDown`, `Home`, and `End` move it after the
  slider receives focus with Tab. A hidden input submits the value under `name`. Values snap to
  `step` from `min` and clamp like a range input.
- The Native slider needs the `ui-dioxus-slider` rules of the bundled stylesheet to be visible.
