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

| Prop                      | Type                                      | Default   | Notes                                                              |
| ------------------------- | ----------------------------------------- | --------- | ------------------------------------------------------------------ |
| `value`                   | `Option<String>`                          | `None`    | Controlled ASCII draft, such as `"1234.50"`.                       |
| `default_value`           | `String`                                  | `""`      | Initial ASCII draft when uncontrolled.                             |
| `locale`                  | `String`                                  | `"en-US"` | Separators, minus sign, and digits.                                |
| `fraction_digits`         | `u8`                                      | `2`       | 0 to 20.                                                           |
| `allow_negative`          | `bool`                                    | `false`   | Accepts negative amounts.                                          |
| `min`, `max`              | `Option<String>`                          | `None`    | Inclusive bounds as complete ASCII decimals.                       |
| `invalid_message`         | `Option<String>`                          | `None`    | Message for incomplete or invalid amounts.                         |
| `range_underflow_message` | `Option<String>`                          | `None`    | `{min}` is replaced with the formatted bound.                      |
| `range_overflow_message`  | `Option<String>`                          | `None`    | `{max}` is replaced with the formatted bound.                      |
| `on_value_change`         | `Option<EventHandler<AmountFieldChange>>` | `None`    | `draft` and complete `value` after accepted edits.                 |
| `name`, `form`            | `Option<String>`                          | `None`    | `name` goes on the hidden input only.                              |
| `disabled`                | `bool`                                    | `false`   | A disabled amount is not submitted.                                |
| `class`                   | `Option<String>`                          | `None`    | Classes for the visible input.                                     |
| `attributes`              | `<input>` attributes                      |           | For the visible input; `required` is mirrored on the hidden input. |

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

| Prop       | Type                      | Default    | Description                                                           |
| ---------- | ------------------------- | ---------- | --------------------------------------------------------------------- |
| `list`     | `String`                  | required   | Id of the `<datalist>` with the suggestions                           |
| `options`  | `Vec<SelectOption>`       | `[]`       | Renders that datalist after the input; leave empty to supply your own |
| `r#type`   | `String`                  | `"search"` | The native input type                                                 |
| `oninput`  | `EventHandler<FormEvent>` |            | Fires on every edit                                                   |
| `onchange` | `EventHandler<FormEvent>` |            | Fires when the value is committed                                     |
| `class`    | `Option<String>`          |            | Extra classes after `ui-input ui-autocomplete`                        |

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

## CharacterCount

Shows the characters left for an input or textarea and announces politely only when typing crosses
a threshold or the limit. It never truncates input.

```rust
let mut bio = use_signal(String::new);

rsx! {
    Field { control_id: "bio",
        Label { r#for: "bio", "Bio" }
        Textarea {
            aria_describedby: "bio-count",
            id: "bio",
            oninput: move |event: FormEvent| bio.set(event.value()),
            value: "{bio}",
        }
        CharacterCount { max: 160, value: bio(), value_id: "bio-count" }
    }
}
```

| Prop              | Type                     | Default                             | Notes                                                             |
| ----------------- | ------------------------ | ----------------------------------- | ----------------------------------------------------------------- |
| `max`             | `u32`                    | required                            | 1 to one billion; other values render no text.                    |
| `value`           | `String`                 | `""`                                | The paired control's current value.                               |
| `announce_at`     | `Option<Vec<u32>>`       | 20, 10, 0                           | Remaining counts that announce. At most 12 are kept.              |
| `remaining_label` | `CharacterCountTemplate` | `{count} characters left`           | Singular form via `.one(...)`.                                    |
| `over_label`      | `CharacterCountTemplate` | `{count} characters over the limit` | Singular form via `.one(...)`.                                    |
| `composing`       | `bool`                   | `false`                             | Holds announcements while an input method composes text.          |
| `value_id`        | `Option<String>`         | generated                           | Id of the count text; add it to the control's `aria-describedby`. |

The root carries `data-state` (`within`, `near`, or `over`, also `CharacterCountState`). Counts are
user-perceived characters (extended grapheme clusters), so an emoji with modifiers, a flag, or a
letter with combining marks counts once, exactly like lumen-core with `Intl.Segmenter`.
`CharacterCountSnapshot::new(value, max)` gives the same count, remaining characters, and state for
validation.

Deviations from lumen-react:

- The counter cannot read or change other elements, so it takes the control's value as a prop
  instead of listening to the DOM, and the app adds `value_id` to the control's `aria-describedby`
  (and `data-ui-character-count-over` when it wants that hook). There is no `control_id` prop.
- There is no `locale` prop: counts use English digit grouping (`1,999`) and English plural rules,
  which pick `one` for a count of 1 and `other` otherwise. The `zero`, `two`, `few`, and `many`
  categories are not ported because the crate has no locale plural data; for other languages, use one
  template phrased for every count.
- `{count}` inside an rsx string literal is a format placeholder, so write `"{{count}} left"` or pass
  `CharacterCountTemplate::new("{count} left")`.
- Form resets reach the counter through the value signal the app resets.

## CheckboxCard

A descriptive checkbox choice drawn as a card: label, optional description, icon, and metadata.

| Prop                                                  | Type                         | Default          | Notes                                                                            |
| ----------------------------------------------------- | ---------------------------- | ---------------- | -------------------------------------------------------------------------------- |
| `label`                                               | `String`                     | required         | Visible label; names the control unless `aria_label` or `aria_labelledby` is set |
| `description`                                         | `Option<String>`             | `None`           | Added to the control's `aria-describedby`                                        |
| `icon`                                                | `Option<Element>`            | `None`           | Decorative, rendered with `aria-hidden="true"`                                   |
| `children`                                            | `Element`                    | empty            | Non-interactive metadata below the description                                   |
| `variant`                                             | `CheckboxCardVariant`        | `Outline`        | `Outline`, `Soft`, `Tile`, or `Chip`                                             |
| `checked` / `default_checked`                         | `Option<bool>` / `bool`      | `None` / `false` | Controlled or uncontrolled state                                                 |
| `onchange`                                            | `Option<EventHandler<bool>>` | `None`           | Receives the new state                                                           |
| `name` / `value`                                      | `Option<String>` / `String`  | `None` / `"on"`  | A named, checked, enabled card renders a hidden input                            |
| `disabled` / `invalid`                                | `bool`                       | `false`          | `invalid` sets `aria-invalid="true"`                                             |
| `id`                                                  | `Option<String>`             | generated        | The label and description ids derive from it                                     |
| `aria_label` / `aria_labelledby` / `aria_describedby` | `Option<String>`             | `None`           | Merged like lumen-react; external descriptions come first                        |

```rust
let mut updates = use_signal(|| true);

rsx! {
    CheckboxGroup { legend: "Stay informed",
        CheckboxCard {
            checked: updates(),
            description: "A monthly summary of new features.",
            label: "Product updates",
            name: "notifications",
            onchange: move |next| updates.set(next),
            value: "product",
            "Delivered monthly"
        }
    }
}
```

`class` goes on the card root; every other attribute goes on the control. A click anywhere on the
card toggles it, and so does Space, on every renderer.

`Tile` stacks the icon over the text and puts the control in the top corner, for a grid of choices.
`Chip` is a compact pill for a label and an icon, without a description or metadata. Its fill shows
the selection, and its control stays focusable and exposed to assistive technology.

Deviations from lumen-react: the control is a `<button role="checkbox" class="ui-checkbox">` with
`aria-checked` instead of a native `<input type="checkbox">`, because Blitz ignores
`appearance: none` on native inputs. The hidden form input sits after the `<label>`, inside the card
root. The root also carries `data-state="checked|unchecked"`, `data-disabled`, and `data-invalid`,
because Blitz cannot parse the `:has()` selectors that style a checked, disabled, or invalid web
card. There is no native constraint validation (`required`) and `form.reset()` does not reset the
card; use `aria_required` and app state instead. Put the card in a `CheckboxGroup` and set the
group's `disabled` prop (not a raw `disabled` attribute) to disable it with the group.

## CheckboxGroup

A fieldset without a frame that groups related checkboxes under one legend.

| Prop          | Type             | Default    | Notes                                                          |
| ------------- | ---------------- | ---------- | -------------------------------------------------------------- |
| `legend`      | `Option<String>` | `None`     | Rendered as `<legend>`; empty strings are skipped              |
| `orientation` | `Orientation`    | `Vertical` | Adds `ui-checkbox-group--{orientation}` and `data-orientation` |
| `invalid`     | `bool`           | `false`    | Sets `aria-invalid` and `data-invalid`                         |
| `disabled`    | `bool`           | `false`    | Disables the fieldset and the items and cards inside it        |

`CheckboxGroupItem` is a labelled checkbox row for the group:

| Prop                          | Type                         | Default          | Notes                                                 |
| ----------------------------- | ---------------------------- | ---------------- | ----------------------------------------------------- |
| `children`                    | `Element`                    | empty            | The visible label                                     |
| `checked` / `default_checked` | `Option<bool>` / `bool`      | `None` / `false` | Controlled or uncontrolled state                      |
| `indeterminate`               | `bool`                       | `false`          | `aria-checked="mixed"`; activating it reports `true`  |
| `onchange`                    | `Option<EventHandler<bool>>` | `None`           | Receives the new state                                |
| `name` / `value`              | `Option<String>` / `String`  | `None` / `"on"`  | A named, checked, enabled item renders a hidden input |
| `disabled`                    | `bool`                       | `false`          | Also disabled by a disabled group                     |

```rust
let mut product = use_signal(|| true);

rsx! {
    CheckboxGroup { legend: "Notifications",
        CheckboxGroupItem {
            checked: product(),
            name: "alerts",
            onchange: move |next| product.set(next),
            value: "product",
            "Product alerts"
        }
        CheckboxGroupItem { name: "alerts", value: "billing", "Billing updates" }
    }
}
```

The fieldset markup matches lumen-react. Like native checkboxes that share a `name`, every item
keeps its own state and submits its own value; the group has no selection state. Build a "select
all" row from a controlled item with `indeterminate`. `CheckboxGroupItem` renders
`<label class="ui-label">` around the same `<button role="checkbox" class="ui-checkbox">` as
`Checkbox`, then the label text; `class` goes on the label and other attributes on the control. A
click anywhere on the row and Space toggle it on every renderer, which a `Checkbox` inside a plain
`Label` does not do on Dioxus Native.

## ChoiceList

Shows `CheckboxCard` or `RadioCard` choices as rows in one frame, with the control at the end of
each row.

| Prop       | Type             | Default | Notes                                                          |
| ---------- | ---------------- | ------- | -------------------------------------------------------------- |
| `legend`   | `Option<String>` | `None`  | The question or name of the choices; empty strings are skipped |
| `disabled` | `bool`           | `false` | Disables the fieldset and the cards inside it                  |
| `class`    | `Option<String>` | `None`  | Extra classes after `ui-choice-list`                           |
| `children` | `Element`        | empty   | The cards                                                      |

```rust
let mut delivery = use_signal(|| "standard".to_string());

rsx! {
    RadioGroup {
        name: "delivery",
        on_value_change: move |next| delivery.set(next),
        value: delivery(),
        ChoiceList { legend: "Delivery",
            RadioCard { description: "4 to 6 business days", label: "Standard", value: "standard" }
            RadioCard { description: "Next business day", label: "Express", value: "express" }
        }
    }
}
```

`CheckboxCard`s go straight into the list. `RadioCard`s need a `RadioGroup` around the list, not
inside it: the group owns the value, and the rows must be direct children of the list. Without a
`legend`, name the list with `aria_label` or `aria_labelledby`. Other `<fieldset>` attributes pass
through.

Deviations from lumen-react: `disabled` is a prop, because cards handle clicks on the whole row and
a raw `disabled` attribute would not stop them. To disable radio choices, set `disabled` on the
`RadioGroup`, so it doesn't submit its value either. The legend is text, where lumen-react accepts
any node.

## Combobox

A text input with a list of suggestions that filters as you type. Lumen's default for searchable
choices.

| Prop                | Type                          | Default        | Description                                                   |
| ------------------- | ----------------------------- | -------------- | ------------------------------------------------------------- |
| `list`              | `String`                      | required       | Id of the list; options get `{list}-option-{index}`           |
| `label`             | `Option<String>`              |                | Visible label; it also names the list                         |
| `options`           | `Vec<SelectOption>`           | `[]`           | Suggestions, matched by label or value                        |
| `mode`              | `ComboboxMode`                | `Text`         | `Text` keeps free text; `Select` chooses an option            |
| `value`             | `Option<String>`              |                | Controlled text, or the chosen value in select mode           |
| `default_value`     | `String`                      | `""`           | Initial value when uncontrolled                               |
| `on_value_change`   | `EventHandler<String>`        |                | New text after an edit or a choice; the new choice in select  |
| `name`              | `Option<String>`              |                | Form name: on the input, or on the hidden input in select     |
| `clear_label`       | `Option<String>`              |                | Names an in-field clear button, shown while there is a value  |
| `empty_message`     | `Option<String>`              |                | Status shown in place of the list when no option matches      |
| `id`                | `Option<String>`              | `{list}-input` | Id of the input                                               |
| `r#type`            | `String`                      | `"text"`       | The native input type                                         |
| `disabled`          | `bool`                        | `false`        | Disables the input and keeps the list closed                  |
| `readonly`          | `bool`                        | `false`        | Makes the input read-only and keeps the list closed           |
| `aria_label`        | `Option<String>`              |                | Names the input and the list without a visible label          |
| `aria_labelledby`   | `Option<String>`              |                | Names the input and the list from another element             |
| `onkeydown`         | `EventHandler<KeyboardEvent>` |                | Runs first; `prevent_default` skips the combobox's handling   |
| `onfocus`, `onblur` | `EventHandler<FocusEvent>`    |                | Focus handlers for the input                                  |
| `class`             | `Option<String>`              |                | Extra classes on the input (lumen-react `className`)          |
| `wrapper_class`     | `Option<String>`              |                | Extra classes on the wrapper (lumen-react `wrapperClassName`) |

Other `<input>` attributes, such as `placeholder` and `form`, pass through to the input, as in
lumen-react. With `name`, the input submits its text with the form.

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

### Select mode

`mode: ComboboxMode::Select` turns the field into a searchable choice. The input shows the chosen
option's label and a hidden input submits its value under `name`. Opening the list shows every
option, typing filters them, and closing the list without a choice puts the label back; emptying
the text and leaving clears the choice. `value`, `default_value`, and `on_value_change` hold the
option value, and `on_value_change` runs only when the choice changes.

```rust
let mut country = use_signal(|| "co".to_string());

rsx! {
    Combobox {
        label: "Country",
        list: "countries",
        mode: ComboboxMode::Select,
        name: "country",
        options: vec![
            SelectOption::new("co", "Colombia"),
            SelectOption::new("jp", "Japan"),
            SelectOption::new("pe", "Peru"),
        ],
        value: country(),
        on_value_change: move |value: String| country.set(value),
    }
}
```

### Clear button and no-match message

`clear_label` adds an in-field clear button, named by the label, while an editable field has a
value. It empties the text, or the choice in select mode, and returns focus to the input.
`empty_message` replaces the list with a polite status while a typed query matches no option.

```rust
rsx! {
    Combobox {
        clear_label: "Clear country",
        empty_message: "No countries match",
        label: "Country",
        list: "countries",
        mode: ComboboxMode::Select,
        name: "country",
        options: vec![SelectOption::new("co", "Colombia"), SelectOption::new("jp", "Japan")],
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
- In select mode, `form` and other passed-through attributes stay on the visible input; the hidden
  input that submits the value takes only `name` and `disabled`.

## ErrorSummary

Lists a form's errors under a heading, each field message linked to its control, so keyboard users
can jump straight to the field.

```rust
let errors = FormErrors::from(vec![
    FormFieldError::new("email", "Enter an email address.").control_id("email"),
]);

rsx! {
    ErrorSummary { errors, id: "sign-up-errors" }
}
```

| Prop      | Type             | Default              | Notes                                                         |
| --------- | ---------------- | -------------------- | ------------------------------------------------------------- |
| `errors`  | `FormErrors`     | empty                | Form messages first, then field messages. Hidden while empty. |
| `heading` | `String`         | `There is a problem` | Rendered in an `h2` named `{id}-heading`.                     |
| `id`      | `Option<String>` | `ui-error-summary`   | Give each summary on a page its own id.                       |

`FormErrors` converts from `Vec<FormFieldError>` and from `(name, message)` pairs, where the names
`form` and `root` hold form-level messages and pairs never link to a control, like lumen-core's
record input. Messages are trimmed and blank ones dropped, like `normalizeLumenFormErrors`.
`FormErrors::field(name)` returns one field's messages for its `FieldError`.

The summary has `tabindex="-1"`: move focus to it after a failed submission with `onmounted` and
`set_focus` on web and desktop. Inside a `DialogForm`, the form does this when no error control
can take focus. Dioxus Native never fires `onmounted`, so focus does not move there.
The heading is text, where lumen-react accepts any node.

## FieldGroup

Joins related fields in one frame, such as a card number, its expiry, and its code.

| Prop       | Type             | Default | Notes                                            |
| ---------- | ---------------- | ------- | ------------------------------------------------ |
| `legend`   | `Option<String>` | `None`  | The name of the group; empty strings are skipped |
| `class`    | `Option<String>` | `None`  | Extra classes after `ui-field-group`             |
| `children` | `Element`        | empty   | The `Field`s to join                             |

```rust
rsx! {
    FieldGroup { legend: "Card details",
        Field { control_id: "card-number",
            Label { r#for: "card-number", "Card number" }
            Input { id: "card-number", inputmode: "numeric", name: "number" }
        }
        Field { control_id: "card-expiry", span: FieldSpan::Half,
            Label { r#for: "card-expiry", "Expiry" }
            Input { id: "card-expiry", name: "expiry", placeholder: "MM/YY" }
        }
        Field { control_id: "card-code", span: FieldSpan::Half,
            Label { r#for: "card-code", "Security code" }
            Input { id: "card-code", inputmode: "numeric", name: "code" }
        }
    }
}
```

Fields take the whole row unless their `span` is `FieldSpan::Half` or `FieldSpan::Third`. Without a
`legend`, name the group with `aria_label` or `aria_labelledby`. Other `<fieldset>` attributes,
such as `disabled`, pass through. The legend is text, where lumen-react accepts any node.

Renderer notes: the group rings the whole cell of the focused control through `:has()`, which Dioxus
Native (Blitz 0.2) drops, so only the text caret shows focus there.

## Form

A form with Lumen's vertical rhythm and a `data-status` hook for submission states.

```rust
let mut status = use_signal(|| FormStatus::Idle);

rsx! {
    Form {
        onsubmit: move |event: FormEvent| {
            event.prevent_default();
            status.set(FormStatus::Success);
        },
        status: status(),
        PasswordField { name: "password" }
        Button { r#type: "submit", "Save" }
    }
}
```

| Prop                                         | Type                                       | Default                            | Notes                                                           |
| -------------------------------------------- | ------------------------------------------ | ---------------------------------- | --------------------------------------------------------------- |
| `status`                                     | `FormStatus`                               | `Idle`                             | `data-status`; `Submitting` also sets `aria-busy="true"`.       |
| `field_variant`                              | `Option<FieldVariant>`                     | `None`                             | Look of the fields. See [field looks](#field-looks).            |
| `label_placement`                            | `Option<LabelPlacement>`                   | `None`                             | Label position: `Top`, `Inside`, or `Start`.                    |
| `enhance`                                    | `bool`                                     | `false`                            | Adds `data-ui-form` for Lumen's web runtime.                    |
| `aria_busy`                                  | `Option<bool>`                             | from `status`                      | Overrides the implied `aria-busy`.                              |
| `onsubmit`, `onreset`, `oninput`, `onchange` | `EventHandler<FormEvent>`                  | none                               | Call `prevent_default` in `onsubmit` to handle it in the app.   |
| `submit`                                     | `Option<Callback<FormValues, FormFuture>>` | none                               | Starts the request; makes the form run itself                   |
| `validate`                                   | `Option<Callback<FormValues, FormErrors>>` | none                               | Rules across fields; makes the form run itself                  |
| `errors`                                     | `Option<FormErrors>`                       | none                               | Errors the page received; makes the form run itself             |
| `failure_message`                            | `String`                                   | `Something went wrong. Try again.` | Form error when the request fails                               |
| `required_message`                           | `String`                                   | `This field is required.`          | Message of an empty required field                              |
| `on_success`                                 | `Option<EventHandler<FormState>>`          | none                               | Called after a request resolves without errors                  |
| `render`                                     | `Option<Callback<FormState, Element>>`     | none                               | Renders the content with the errors, pending state, and handles |

Other `<form>` attributes, such as `action`, `method`, and `novalidate`, pass through. A
`PasswordField` inside the form hides its text again when the form is reset or its status changes
to `Success`; lumen-react observes the DOM for this, lumen-dioxus shares the events through context,
so it only applies inside this `Form`.

### Run the whole form

Give `Form` a `submit` request and it runs validation, errors, focus and the pending state, like
lumen-react's managed `Form`. Give `Field` a `label` and it renders the label, the required mark, the
`hint` and the error, and wires them to its control.

```rust
rsx! {
    Form {
        failure_message: "We could not send the invite. Try again.",
        on_success: move |form: FormState| form.reset.call(()),
        submit: move |values: FormValues| -> FormFuture {
            let email = values.get("email").unwrap_or_default().to_string();

            Box::pin(async move {
                if email.ends_with("@example.com") {
                    Ok(FormErrors::from(vec![("email", "That email is taken.")]))
                } else {
                    Ok(FormErrors::default())
                }
            })
        },
        render: move |form: FormState| rsx! {
            ErrorSummary {}
            Field { hint: "We send the invite here.", label: "Email", name: "email", required: true,
                Input { r#type: "email" }
            }
            Button { loading: form.pending, r#type: "submit", "Send invite" }
        },
    }
}
```

- A managed form keeps browser constraint validation, like `DialogForm`: native constraints such as
  `type="email"`, `pattern`, or `min` run before the submit, then the Rust rules. Add
  `novalidate: true` to validate only in Rust, and put checks such as email format and minimum length
  in `Field validate` or `Form validate`.
- A control validates when it loses focus. Once its error shows, it validates on every edit.
- An invalid submit shows every error, fills the `ErrorSummary` and focuses it. Without a summary,
  focus goes to the first invalid control. Inside the form, `ErrorSummary` lists the form's errors by
  itself while its own `errors` is empty, and its links move focus to their control.
- `submit` receives the `FormValues` and resolves to field or form errors to show them, or to no
  errors for success. Each returned field error stays until its value changes. A `FormFailure`, which
  any `std::error::Error` converts into, shows `failure_message` and keeps every value.
- The form ignores duplicate submits while saving. Editing or resetting the draft discards a late
  response, so it cannot restore old errors.
- `validate` checks the values as a whole. Its field errors show with the field checks, and its form
  messages leave once an edit settles them.
- `errors` shows errors the page received, such as a server function's result, like returned ones.
  Give them a `control_id` to link them during server rendering.
- An `onsubmit` that calls `prevent_default` handles the form itself, and a valid form without
  `submit` submits natively. Without `submit`, `validate` and `errors`, the form behaves as before.

`Field` takes `required` and `validate`, its own rule, which receives the value and returns a message
or `None`. `Input`, `Textarea`, `NativeSelect`, `PasswordField`, `Checkbox` and `Switch` report their
values to the form under their `name`, or the name of their `Field`. For a control that doesn't, such
as `Select`, `Combobox` or a date picker, pass its controlled value to `Field value`:

```rust
let mut plan = use_signal(|| None::<String>);

rsx! {
    Field {
        label: "Username",
        name: "username",
        required: true,
        validate: move |value: String| {
            (value.chars().count() < 3).then(|| "Use at least 3 characters.".to_string())
        },
        Input {}
    }
    Field { control_id: "plan", label: "Plan", name: "plan", required: true, value: plan(),
        Select {
            id: "plan",
            name: "plan",
            on_value_change: move |value: String| plan.set(Some(value)),
            options: vec![SelectOption::new("free", "Free"), SelectOption::new("team", "Team")],
            value: plan(),
        }
    }
}
```

A control that renders its own id, such as `Select`, takes the field's `control_id`, so the label
names it.

`FormState` holds `errors`, `pending`, `status`, `submit` and `reset`. `reset` clears the errors, drops
a pending response and remounts the form's content, so uncontrolled controls start over; reset your
own controlled values with it. An accepted `type="reset"` resets a managed form too.

Renderer notes: Dioxus Native (Blitz) reports no submit or reset events, so call `form.submit` from
the submit button's `onclick` after `prevent_default()`, and `form.reset` for a reset button. It has
no blur events either, so a field first validates on submit there, then on every edit. It doesn't fire
`onmounted`, so focus doesn't move after a failed submit; the summary and the marked fields still
show every error. lumen-react's `useLumenFormWorkflow` and related hooks are not ported; for steps or
repeatable rows, validate the values in Rust and pass the result to `errors`.

### Field looks

`field_variant` and `label_placement` set one look for every field in the form.

```rust
rsx! {
    Form {
        field_variant: FieldVariant::Filled,
        label_placement: LabelPlacement::Inside,
        Field { control_id: "city",
            Label { r#for: "city", "City" }
            Input { id: "city", name: "city" }
        }
    }
}
```

| `FieldVariant` | Look                                         | Use it for                              |
| -------------- | -------------------------------------------- | --------------------------------------- |
| `Outline`      | The box, whatever the preset's default       | Most forms, and resetting a nested part |
| `Filled`       | A tinted field with a strong bottom line     | Short public forms and phone layouts    |
| `Underline`    | A bottom line without a box                  | Editorial pages and large type          |
| `Quiet`        | A frame that shows on hover, focus and error | Editing content that's already there    |
| `Soft`         | Tinted and rounded, framed on focus or error | Friendly sign-up and onboarding forms   |
| `Inset`        | A recessed surface with an inner shadow      | Dense tools and settings panels         |

Leave both out to inherit the look of the nearest container. Without any setting, fields use the
theme's default look, which a style preset may change. Any other container can set one with the
attributes the form renders, such as
`section { "data-ui-field-variant": FieldVariant::Underline.as_str() }`, and the nearest container
wins. `Outline` always draws the box and `Top` puts labels back on top. Use `Quiet` to edit content
that is already there, not for a new form, because its frame only shows on hover, focus, and error.

On Dioxus Native set these props on `Form`. Blitz uses dedicated selectors for text inputs,
text areas and native selects. A start label stacks above its field in narrow windows.

## FormActions

The form's closing row: an optional status, then its buttons.

| Prop       | Type             | Default | Notes                                                    |
| ---------- | ---------------- | ------- | -------------------------------------------------------- |
| `status`   | `Option<String>` | `None`  | Text in a `role="status"` live region before the buttons |
| `sticky`   | `bool`           | `false` | Keeps the row at the bottom of the viewport              |
| `class`    | `Option<String>` | `None`  | Extra classes after `ui-form-actions`                    |
| `children` | `Element`        | empty   | The buttons, with the primary one last                   |

```rust
let mut dirty = use_signal(|| false);

rsx! {
    Form { oninput: move |_| dirty.set(true),
        Field { control_id: "nickname",
            Label { r#for: "nickname", "Nickname" }
            Input { id: "nickname", name: "nickname" }
        }
        FormActions { status: if dirty() { "Unsaved changes" } else { "" }, sticky: true,
            Button { r#type: "reset", variant: ButtonVariant::Ghost, "Discard" }
            Button { r#type: "submit", "Save changes" }
        }
    }
}
```

Pass an empty `status` while there is nothing to say: screen readers announce a change only in a
live region that already exists. Other `<div>` attributes pass through. The status is text, where
lumen-react accepts any node.

## FormSection

A titled part of a form. Its text sits beside the fields in wide containers and above them in
narrow ones.

| Prop            | Type             | Default   | Notes                                          |
| --------------- | ---------------- | --------- | ---------------------------------------------- |
| `title`         | `String`         | required  | Names the section through `aria-labelledby`    |
| `description`   | `Option<String>` | `None`    | Supporting sentence; empty strings are skipped |
| `heading_level` | `Option<i64>`    | `2`       | Clamps to 1-6                                  |
| `id`            | `Option<String>` | generated | Section id; the title id is `{id}-title`       |
| `class`         | `Option<String>` | `None`    | Extra classes after `ui-form-section`          |
| `children`      | `Element`        | empty     | The fields                                     |

```rust
rsx! {
    FormSection {
        description: "People see this on your public page.",
        title: "Profile",
        Field { control_id: "display-name",
            Label { r#for: "display-name", "Display name" }
            Input { id: "display-name", name: "display_name" }
        }
    }
}
```

Other `<section>` attributes pass through. The title and description are text, where lumen-react
accepts any node.

Renderer notes: the side-by-side layout uses a CSS container query, so Dioxus Native keeps the text
above the fields.

## InlineEdit

One value shown as text, with an Edit button that swaps in a labelled field with Save and Cancel.

```rust
let mut title = use_signal(|| "Atlas".to_string());

rsx! {
    InlineEdit {
        label: "Project name",
        max_length: 80,
        name: "project_name",
        on_value_change: move |change: InlineEditChangeDetail| title.set(change.value),
        required: true,
        value: title(),
    }
}
```

| Prop              | Type                                   | Default   | Notes                                                         |
| ----------------- | -------------------------------------- | --------- | ------------------------------------------------------------- |
| `label`           | `String`                               | required  | Names the field, its Edit button, and the saved announcement  |
| `value`           | `Option<String>`                       | none      | Controlled committed value                                    |
| `default_value`   | `String`                               | `""`      | Initial committed value when uncontrolled                     |
| `on_value_change` | `EventHandler<InlineEditChangeDetail>` | none      | A saved change: `value`, `name`, and `previous_value`         |
| `name`            | `Option<String>`                       | none      | Form name of the field, also passed as `name`                 |
| `required`        | `bool`                                 | `false`   | Rejects an empty value after trimming                         |
| `max_length`      | `Option<u32>`                          | none      | Most UTF-16 code units, like `maxlength`                      |
| `pattern`         | `Option<String>`                       | none      | Regular expression the whole single-line value must match     |
| `placeholder`     | `Option<String>`                       | none      | Field hint, also shown muted while the value is empty         |
| `multiline`       | `bool`                                 | `false`   | Uses a textarea; Control or Command with Enter saves          |
| `heading_level`   | `Option<i64>`                          | none      | Shows the value as `h1` to `h6` (clamped) instead of a `span` |
| `labels`          | `InlineEditLabels`                     | English   | `edit`, `save`, `cancel`, and `saved`; `{label}` is replaced  |
| `id`              | `Option<String>`                       | generated | Root id; the field is `{id}-control`, the error `{id}-error`  |
| `class`           | `Option<String>`                       | none      | Extra classes after `ui-inline-edit`                          |

Other `<div>` attributes pass through to the root. Edit opens the field with the committed value,
focused and selected. Enter in a single-line field, or Save, trims the text and checks `required`,
`max_length`, and `pattern`; a failed check shows the message under the field and keeps focus there.
A changed value calls `on_value_change`. Call `prevent_default()` on the detail inside the handler
to keep the editor open; otherwise the editor closes, focus returns to Edit, and the `saved` label
is announced politely. An unchanged value closes without an event. Escape or Cancel restores the
committed value, and Escape does not propagate past the editor. The application stores the value.

Renderer notes and deviations:

- Validation runs in Rust with English messages, where lumen-react shows the browser's localized
  message. `data-error-required`, `data-error-pattern`, and `data-error-too-long` on the component
  replace them, as in lumen-react. Like the browser, `max_length` is only checked after an edit.
- `pattern` is checked with a JavaScript `RegExp` through `document::eval` on web and desktop.
  Dioxus Native runs no JavaScript, so `pattern` is not checked there; validate the value in
  `on_value_change` and call `prevent_default()` instead.
- On Dioxus Native, focus does not move and the text is not selected when the editor opens.
- Closing always returns focus to Edit. lumen-react leaves focus alone when the change handler
  moved it outside the component.
- Edit stays hidden in server-rendered markup until the component mounts, like lumen-react before
  hydration. Dioxus SSR writes a multiline value as the textarea's `value` attribute instead of its
  content.

## InputGroup

Wraps an input with inline prefixes or suffixes, such as a currency sign, a unit, or an icon, inside
one bordered control.

```rust
rsx! {
    InputGroup {
        span { "$" }
        Input { aria_label: "Amount", inputmode: "decimal" }
        span { "USD" }
    }
}
```

| Prop       | Type             | Default | Notes                                                 |
| ---------- | ---------------- | ------- | ----------------------------------------------------- |
| `class`    | `Option<String>` | none    | Appended after `ui-input-group`.                      |
| `children` | `Element`        | none    | The control plus `span`, `strong`, icons, or buttons. |

The read-only, invalid, and focus-visible styles use `:has()`, and the focus ring uses
`:focus-within`; Dioxus Native supports neither yet, so the group keeps its resting border there.

## InputOTP

A one-time code field: one real `<input autocomplete="one-time-code">` holds the code, and segment
buttons show its characters.

<!-- cspell:words usize -->

| Prop              | Type                           | Default    | Notes                                                                         |
| ----------------- | ------------------------------ | ---------- | ----------------------------------------------------------------------------- |
| `length`          | `usize`                        | `6`        | Segments and code length; 0 also means 6.                                     |
| `max_length`      | `Option<usize>`                | `length`   | The real input's `maxlength`.                                                 |
| `value`           | `Option<String>`               | `None`     | Controlled code.                                                              |
| `default_value`   | `Option<String>`               | `None`     | Initial code when uncontrolled.                                               |
| `on_value_change` | `Option<EventHandler<String>>` | `None`     | The sanitized code after every edit or paste.                                 |
| `disabled`        | `bool`                         | `false`    | Disables the input and segments.                                              |
| `input_mode`      | `InputOTPInputMode`            | `Numeric`  | Numeric codes keep ASCII digits only.                                         |
| `pattern`         | `String`                       | `"[0-9]*"` | The default pattern also keeps digits only.                                   |
| `input_class`     | `Option<String>`               | `None`     | Classes for the real input.                                                   |
| `class`           | `Option<String>`               | `None`     | Classes for the root element.                                                 |
| `attributes`      | `<input>` attributes           |            | For the real input: `name`, `aria_label`, `aria_invalid: "true"`, and others. |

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

| Prop                                                                                     | Type                        | Default          | Description                                                        |
| ---------------------------------------------------------------------------------------- | --------------------------- | ---------------- | ------------------------------------------------------------------ |
| `options`                                                                                | `Vec<SelectOption>`         | `[]`             | Options without a section heading, shown first                     |
| `groups`                                                                                 | `Vec<ListBoxGroup>`         | `[]`             | Options under section headings, shown after `options`              |
| `value`                                                                                  | `Option<Vec<String>>`       | `None`           | Controlled selection; leave unset for an uncontrolled list         |
| `default_value`                                                                          | `Vec<String>`               | `[]`             | Initial selection when uncontrolled                                |
| `on_value_change`                                                                        | `EventHandler<Vec<String>>` |                  | Called with the whole selection after every change                 |
| `multiple`                                                                               | `bool`                      | `false`          | Activating an option toggles it instead of replacing the selection |
| `selection_follows_focus`                                                                | `bool`                      | `false`          | Arrow keys, Home, End, and typeahead also select                   |
| `label`                                                                                  | `Option<String>`            | `None`           | Visible label that names the list                                  |
| `disabled` / `loading` / `required`                                                      | `bool`                      | `false`          | Block selection, show `loading_message`, or require a value        |
| `empty_message` / `loading_message`                                                      | `Option<String>`            | English defaults | Text for an empty or loading list                                  |
| `name` / `form`                                                                          | `Option<String>`            | `None`           | Form field name and owner form                                     |
| `aria_label`, `aria_labelledby`, `aria_describedby`, `aria_invalid`, `aria_errormessage` | `Option<String>`            | `None`           | Naming and error semantics of the list                             |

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

| Prop              | Type                   | Default      | Description                                              |
| ----------------- | ---------------------- | ------------ | -------------------------------------------------------- |
| `options`         | `Vec<SelectOption>`    | `[]`         | Suggestions; a value that starts with the query is shown |
| `trigger`         | `String`               | `"@"`        | The text that starts a mention                           |
| `value`           | `Option<String>`       |              | Controlled text                                          |
| `default_value`   | `String`               | `""`         | Initial text when uncontrolled                           |
| `on_value_change` | `EventHandler<String>` |              | New text after an edit or an insertion                   |
| `label`           | `String`               | `"Mentions"` | Accessible name of the textarea                          |
| `name`            | `Option<String>`       |              | Form field name of the textarea                          |
| `placeholder`     | `Option<String>`       |              | Placeholder of the textarea                              |
| `class`           | `Option<String>`       |              | Extra classes after `ui-mentions`                        |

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

Typing the trigger followed by letters, digits, underscores, or hyphens in any script lists the
options whose value starts with that text, ignoring case. An `@` inside an email address opens
nothing. `ArrowDown` and `ArrowUp` move through them (wrapping),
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

| Prop                   | Type                      | Default   | Description                                                    |
| ---------------------- | ------------------------- | --------- | -------------------------------------------------------------- |
| `options`              | `Vec<SelectOption>`       | `[]`      | Generated options, rendered after `children`                   |
| `placeholder`          | `Option<String>`          | `None`    | A first, disabled empty option; selected while no value is set |
| `value`                | `Option<String>`          | `None`    | Controlled value                                               |
| `default_value`        | `Option<String>`          | `None`    | Initial value when uncontrolled                                |
| `visual_size`          | `ControlSize`             | `Default` | `Default`, `Sm`, or `Lg`                                       |
| `onchange` / `oninput` | `EventHandler<FormEvent>` |           | Change handlers; `event.value()` is the new value              |
| `children`             | `Element`                 |           | Extra `option` or `optgroup` elements                          |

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

| Prop                  | Type                              | Default    | Notes                                                           |
| --------------------- | --------------------------------- | ---------- | --------------------------------------------------------------- |
| `value`               | `Option<String>`                  | `None`     | Controlled value.                                               |
| `default_value`       | `Option<String>`                  | `None`     | Initial value when uncontrolled.                                |
| `min`, `max`          | `Option<String>`                  | `None`     | Inclusive bounds as ASCII decimals such as `"0.5"`.             |
| `step`                | `Option<String>`                  | `None` (1) | Arrow-key step size.                                            |
| `r#type`              | `String`                          | `"number"` | The native input type.                                          |
| `on_value_change`     | `Option<EventHandler<String>>`    | `None`     | The input's text after every edit or step.                      |
| `oninput`, `onchange` | `Option<EventHandler<FormEvent>>` | `None`     | Raw form events.                                                |
| `class`               | `Option<String>`                  | `None`     | Appended after the Lumen classes.                               |
| `attributes`          | `<input>` attributes              |            | `id`, `name`, `aria_label`, `readonly`, `disabled`, and others. |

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

## PasswordField

A labelled password input with an icon toggle that shows or hides the text.

```rust
let mut password = use_signal(String::new);

rsx! {
    PasswordField {
        autocomplete: "current-password",
        hint: "Use 12 or more characters.",
        name: "password",
        oninput: move |event: FormEvent| password.set(event.value()),
        value: "{password}",
    }
}
```

| Prop                       | Type                      | Default                            | Notes                                        |
| -------------------------- | ------------------------- | ---------------------------------- | -------------------------------------------- |
| `label`                    | `String`                  | `Password`                         | Visible label.                               |
| `hint`                     | `Option<String>`          | none                               | `{id}-hint`, linked with `aria-describedby`. |
| `error`                    | `Option<String>`          | none                               | Marks the field invalid; `{id}-error`.       |
| `show_label`, `hide_label` | `String`                  | `Show password`, `Hide password`   | Accessible names of the toggle.              |
| `id`                       | `Option<String>`          | `ui-password-` plus a generated id | Id of the input.                             |
| `name`                     | `Option<String>`          | none                               | Form field name.                             |
| `aria_describedby`         | `Option<String>`          | none                               | Listed before the hint and error.            |
| `oninput`, `onchange`      | `EventHandler<FormEvent>` | none                               | Input events.                                |

`class` goes on the `ui-field ui-password-field` wrapper and every other attribute (`value`,
`autocomplete`, `required`) goes on the input, like lumen-react. `disabled` also disables the toggle, and
automatic capitalization, correction, and spell checking are off unless you set them. The toggle switches the input
between `type="password"` and `type="text"` in Rust, so it works on every renderer, and keeps
`aria-label` and `aria-pressed` in step. On web and desktop the click moves focus back to the input;
on Dioxus Native, which never fires `onmounted`, the click keeps focus where it was. Label, hint,
and error are text, where lumen-react accepts any node.

## RadioCard

A descriptive radio choice drawn as a card. It takes the same props as `CheckboxCard`
(`RadioCardProps` and `RadioCardVariant` are aliases), including the `Tile` and `Chip` variants.

```rust
let mut workspace = use_signal(|| "team".to_string());

rsx! {
    RadioGroup {
        name: "workspace",
        on_value_change: move |next| workspace.set(next),
        value: workspace(),
        legend { "Choose a workspace" }
        RadioCard { label: "Personal", value: "personal", "One member" }
        RadioCard { label: "Team", value: "team", variant: RadioCardVariant::Soft }
        RadioCard { disabled: true, label: "Organization", value: "organization" }
    }
}
```

Inside a `RadioGroup`, the group owns the selection: each card selects its `value`, the group's
hidden input submits it, and arrow keys move between the group's cards and items. The card's
`checked`, `default_checked`, `name`, and `onchange` are ignored there. Outside a group, a radio
card keeps its own state: a click or Space selects it, selecting it again does nothing, and
`onchange` only reports `true`, so exclusive standalone cards need `checked` from app state.

Deviations from lumen-react: the control is a `<button role="radio" class="ui-dioxus-radio">`
instead of a native `<input type="radio">`, styled by adapter CSS, and the root carries the same
state attributes as `CheckboxCard`. Native radios with a shared `name` are exclusive in a browser
without any group; these cards need a `RadioGroup` (or app state) for that.

## RadioGroup

A fieldset without a frame for one choice among several, with native-safe radios.

| Prop                      | Type                           | Default | Notes                                       |
| ------------------------- | ------------------------------ | ------- | ------------------------------------------- |
| `value` / `default_value` | `Option<String>`               | `None`  | Controlled or uncontrolled selection        |
| `on_value_change`         | `Option<EventHandler<String>>` | `None`  | Receives the value the user selects         |
| `name`                    | `Option<String>`               | `None`  | A hidden input submits the selected value   |
| `disabled`                | `bool`                         | `false` | Disables the fieldset and every radio in it |

`RadioGroupItem` is one labelled radio:

| Prop       | Type      | Default  | Notes                          |
| ---------- | --------- | -------- | ------------------------------ |
| `value`    | `String`  | required | The value this radio selects   |
| `disabled` | `bool`    | `false`  | Skipped by keyboard navigation |
| `children` | `Element` | empty    | The visible label              |

```rust
rsx! {
    RadioGroup { default_value: "dark", name: "theme",
        legend { "Theme" }
        RadioGroupItem { value: "light", "Light" }
        RadioGroupItem { value: "dark", "Dark" }
        RadioGroupItem { disabled: true, value: "contrast", "High contrast" }
    }
}
```

The group has one Tab stop: the selected radio, or the first enabled one. Arrow keys move the
selection to the next or previous enabled radio and wrap; Space selects the current radio; a click
anywhere on a row selects it. `RadioCard`s inside the group take part in the same selection.

Deviations from lumen-react: lumen-react's `RadioGroup` is only the fieldset (its markup matches)
around consumer-rendered native radios. Blitz draws native radios itself, ignores
`appearance: none`, has no arrow-key navigation, and cannot keep a controlled radio unchecked, so
`RadioGroupItem` renders `<label class="ui-label">` around a
`<button role="radio" class="ui-dioxus-radio">` (styled by adapter CSS), and the group adds a
hidden input after its children. Native radio children still work on the web. Dioxus Native cannot
move focus, so arrow keys continue from the last selected radio instead; `form.reset()` does not
reset the selection.

## SearchField

A text input for search queries.

```rust
let mut query = use_signal(String::new);

rsx! {
    SearchField {
        aria_label: "Search the docs",
        oninput: move |event: FormEvent| query.set(event.value()),
        placeholder: "Search",
        value: "{query}",
    }
}
```

| Prop                  | Type                          | Default  | Notes                                   |
| --------------------- | ----------------------------- | -------- | --------------------------------------- |
| `r#type`              | `String`                      | `search` | The native input type.                  |
| `oninput`, `onchange` | `EventHandler<FormEvent>`     | none     | Input events.                           |
| `onkeydown`           | `EventHandler<KeyboardEvent>` | none     | For example, clear the query on Escape. |

Name it with a `Label`, `aria_label`, or `aria_labelledby`. Wrap it in an element with
`role: "search"` or a `Form` when it filters or submits a whole page.

## SeatMap

A plan of seats to choose from: straight rows, an arc around a stage, a cabin with aisles, or round
tables. With `read_only` or `capacity` it is a picture of how full a place is.

```rust
let mut seats = use_signal(Vec::<String>::new);
let rows = create_seat_rows(
    &SeatRowsOptions::new("ABC DEF", 12)
        .with_note(6, "Exit")
        .with_space_before([6])
        .with_taken(["1A", "4C", "4D"])
        .with_tier("legroom", 6..=6),
);

rsx! {
    SeatMap {
        label: "Choose up to 2 seats",
        layout: SeatMapLayout::Cabin,
        max: 2,
        name: "seats",
        on_value_change: move |change: SeatMapChange| seats.set(change.value),
        rows,
        tiers: vec![
            SeatTier::new("legroom", "Extra legroom").with_price("$24").with_tone(SeatTierTone::Accent),
        ],
        value: seats(),
    }
    SeatMap { label: "Screen 2", layout: SeatMapLayout::Arc, plan: "ooooo\nooxxooo\nooooooooo" }
    SeatMap { capacity: SeatCapacity::new(80).with_taken(52), label: "Main hall" }
}
```

| Prop                       | Type                                  | Default  | Notes                                                                               |
| -------------------------- | ------------------------------------- | -------- | ----------------------------------------------------------------------------------- |
| `label`                    | `String`                              | required | Names the map and its scrolling plan.                                               |
| `sections`                 | `Option<Vec<SeatSection>>`            | `None`   | Seats in sections, such as cabin classes or tables.                                 |
| `rows`                     | `Option<Vec<SeatRow>>`                | `None`   | Seats of a map with one section.                                                    |
| `plan`                     | `Option<String>`                      | `None`   | Seats drawn as text, one line per row.                                              |
| `capacity`                 | `Option<SeatCapacity>`                | `None`   | A count without individual seats. Always read-only.                                 |
| `layout`                   | `SeatMapLayout`                       | `Rows`   | `Rows`, `Arc`, `Cabin`, or `Tables`, with one table per section.                    |
| `tiers`                    | `Vec<SeatTier>`                       | empty    | Kinds of seats with a name, a price and a tone.                                     |
| `value` / `default_value`  | `Option<Vec<String>>` / `Vec<String>` | none     | Selected seat ids, controlled or uncontrolled.                                      |
| `on_value_change`          | `Option<EventHandler<SeatMapChange>>` | `None`   | `value` in map order and `result` after every press, refused ones included.         |
| `max`                      | `Option<usize>`                       | `None`   | The most seats to choose. With `1`, a new seat replaces the old one.                |
| `name`, `form`             | `Option<String>`                      | `None`   | Each selected seat submits its id under `name`.                                     |
| `required`                 | `bool`                                | `false`  | Asks for at least one seat before the form submits.                                 |
| `disabled`, `read_only`    | `bool`                                | `false`  | Disables every seat, or shows the map without inputs.                               |
| `stage`                    | `Option<String>`                      | `None`   | Text of the stage. `None` draws one in an arc only, and an empty string never does. |
| `show_key`, `show_summary` | `Option<bool>`                        | shown    | A hidden summary is still announced.                                                |
| `labels`                   | `SeatMapLabels`                       | English  | Localized copy. Keep the placeholders, such as `{count}`, `{seats}` and `{max}`.    |
| `size`                     | `SeatMapSize`                         | `Md`     | `Sm`, `Md`, or `Lg`. The `--ui-seat-size` custom property overrides it.             |

When several of `sections`, `rows`, `plan` and `capacity` are set, the first one in that order wins.
A map draws at most 2,000 seats, with 80 places in a row and 100 tiers, and leaves out the rest.

In a plan, `o` is a free seat, `x` a taken one, `h` a held one, `#` a blocked one and `W` a wheelchair
place. Anything else is a gap, an empty line is a walkway, and `VIP: ooo` names its row. Rows without
a name get letters, and an id is the row and the number of the seat, such as `B3`. A row whose name
ends in a digit adds a hyphen, such as `12-3`. `SeatPlanOptions` adds a prefix or tiers for
`parse_seat_plan`, and `suggest_seats` finds neighboring free seats for a group.

Each seat is a native checkbox, so a server-rendered map submits with its form without script. The map
is one tab stop. The arrow keys follow the drawn plan across aisles and past seats that aren't free,
Home and End go to the ends of the row, and Space chooses the seat. When the focused seat becomes
taken, the closest free seat gets the focus, or the plan when none is left. A form reset returns to
`default_value` without calling `on_value_change`.

Deviations on Dioxus Native: Blitz can't uncheck a native checkbox, move the focus or report it. There
each seat is an ARIA checkbox button with a hidden input for its form, the focus stays on the first
free seat, and the arrow keys move a drawn ring to the seat that Space or Enter chooses. `required`
isn't checked before a form submits, a form reset keeps the selection, and a wide plan starts at its
left edge and doesn't scroll to the ring. A read-only plan scrolls instead of shrinking to fit, and
the neutral tone is a thin solid ring instead of a dashed one.

## Segmented

A compact single-choice control drawn as a segmented button.

| Prop                      | Type                           | Default       | Notes                                               |
| ------------------------- | ------------------------------ | ------------- | --------------------------------------------------- |
| `options`                 | `Vec<SelectOption>`            | empty         | Disabled options are skipped                        |
| `value` / `default_value` | `Option<String>`               | `None`        | Controlled or uncontrolled selection                |
| `on_value_change`         | `Option<EventHandler<String>>` | `None`        | Receives the value the user selects                 |
| `name`                    | `String`                       | `"segmented"` | Name of the hidden input that submits the selection |
| `visual_size`             | `ControlSize`                  | `Default`     | `Sm` and `Lg` add the size classes                  |
| `children`                | `Element`                      | empty         | Extra content after the options                     |

```rust
let mut range = use_signal(|| "Week".to_string());

rsx! {
    Segmented {
        aria_label: "Date range",
        on_value_change: move |next| range.set(next),
        options: vec!["Day".into(), "Week".into(), SelectOption::new("year", "Year").disabled(true)],
        value: range(),
    }
}
```

Click an option to select it; arrow keys move the selection (wrapping and skipping disabled
options) and Space selects the focused option, on every renderer.

Deviations from lumen-react: each option is a `<button role="radio" class="ui-segmented__input">`
with `aria-checked` inside the same `<label class="ui-segmented__option">`, instead of a native
radio, and the container has `role="radiogroup"` instead of `role="group"`, because ARIA radios
need a radio group for their semantics. Blitz paints native radios itself, has no arrow-key
navigation, and cannot keep a controlled radio unchecked. A hidden input after the options submits
the selection. The shared CSS styles the checked option through an adapter twin of its `:checked`
rule. Dioxus Native cannot move focus, so arrow keys continue from the last selected option.

## Select

Lumen's default option list: a `combobox` trigger that opens a `listbox` of options, with a hidden
native `<select>` for labels and validation.

| Prop                                                                                     | Type                   | Default   | Description                                                                        |
| ---------------------------------------------------------------------------------------- | ---------------------- | --------- | ---------------------------------------------------------------------------------- |
| `options`                                                                                | `Vec<SelectOption>`    | `[]`      | The choices; a first option with an empty value is a selectable placeholder choice |
| `value`                                                                                  | `Option<String>`       | `None`    | Controlled value                                                                   |
| `default_value`                                                                          | `String`               | `""`      | Initial value when uncontrolled                                                    |
| `on_value_change`                                                                        | `EventHandler<String>` |           | Called with the value each time the person picks an option                         |
| `placeholder`                                                                            | `Option<String>`       | `None`    | Trigger text while nothing is selected (default "Select an option")                |
| `empty_message`                                                                          | `Option<String>`       | `None`    | Listbox text without options (default "No options available")                      |
| `disabled` / `required`                                                                  | `bool`                 | `false`   | Disable the select or require a value                                              |
| `id`                                                                                     | `Option<String>`       | generated | Native control id; the trigger is `{id}-trigger`, the list `{id}-listbox`          |
| `name` / `form`                                                                          | `Option<String>`       | `None`    | Form field name and owner form                                                     |
| `visual_size`                                                                            | `ControlSize`          | `Default` | `Default`, `Sm`, or `Lg`                                                           |
| `glass`                                                                                  | `Glass`                | `Off`     | `On`, `Subtle`, or `Strong`; also accepts `true`                                   |
| `aria_label`, `aria_labelledby`, `aria_describedby`, `aria_invalid`, `aria_errormessage` | `Option<String>`       | `None`    | Naming and error semantics of the trigger                                          |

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

## SettingsRow

A label and description on the start side with a control on the end side. It stacks in narrow
containers.

```rust
let mut dark = use_signal(|| false);

rsx! {
    SettingsRow {
        control: move |control: SettingsRowControlProps| rsx! {
            Switch {
                aria_describedby: control.aria_describedby,
                aria_labelledby: control.aria_labelledby,
                checked: dark(),
                id: control.id,
                onchange: move |next: bool| dark.set(next),
            }
        },
        description: "Use dark colors everywhere.",
        label: "Dark mode",
    }
}
```

| Prop          | Type                                         | Default  | Notes                                                                          |
| ------------- | -------------------------------------------- | -------- | ------------------------------------------------------------------------------ |
| `label`       | `String`                                     | required | Visible label and accessible name of the control.                              |
| `description` | `Option<String>`                             | none     | `{prefix}-description`; blank text renders nothing.                            |
| `control_id`  | `Option<String>`                             | none     | The label points at it; ids derive from it.                                    |
| `id`          | `Option<String>`                             | none     | Row id and the id prefix without a `control_id`.                               |
| `leading`     | `Option<Element>`                            | none     | Icon or graphic before the text.                                               |
| `control`     | `Callback<SettingsRowControlProps, Element>` | none     | Render function that receives `id`, `aria_labelledby`, and `aria_describedby`. |
| `children`    | `Element`                                    | none     | The control when `control` is not used.                                        |

Without `control` or `control_id`, the label is a `span`. With `control` and no `control_id`, the
control id is `{id}-control` (or a generated prefix). Ids are normalized like lumen-core: trimmed,
at most 256 characters, and without whitespace. lumen-react takes a function child; lumen-dioxus
takes the `control` callback instead, and label and description are text. The wide layout uses a
container query, which Dioxus Native does not evaluate yet, so rows stay stacked there.

## Slider

A range slider, `<input type="range" class="ui-slider">`, like lumen-react.

| Prop                 | Type                        | Default            | Notes                                               |
| -------------------- | --------------------------- | ------------------ | --------------------------------------------------- |
| `value`              | `Option<f64>`               | `None`             | Controlled value.                                   |
| `default_value`      | `Option<f64>`               | `None`             | Initial value; the browser default is the midpoint. |
| `min`, `max`, `step` | `Option<f64>`               | `None` (0, 100, 1) | Rendered only when set.                             |
| `disabled`           | `bool`                      | `false`            | Disables the slider.                                |
| `name`               | `Option<String>`            | `None`             | Form field name.                                    |
| `on_value_change`    | `Option<EventHandler<f64>>` | `None`             | Called while the user drags or presses keys.        |
| `class`              | `Option<String>`            | `None`             | Appended after the Lumen class.                     |
| `attributes`         | `<input>` attributes        |                    | `id`, `aria_label`, `aria_valuetext`, and others.   |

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

## TagGroup

A wrapping list of tags, such as selected filters, with optional remove buttons.

| Prop        | Type                           | Default  | Notes                                                                  |
| ----------- | ------------------------------ | -------- | ---------------------------------------------------------------------- |
| `role`      | `String`                       | `"list"` | Override for non-list groupings                                        |
| `on_remove` | `Option<EventHandler<String>>` | `None`   | Receives a removed tag's value, like the web runtime's `ui:tag-remove` |

`TagGroupItem` is one `role="listitem"` tag:

| Prop           | Type                           | Default          | Notes                                                                |
| -------------- | ------------------------------ | ---------------- | -------------------------------------------------------------------- |
| `value`        | `Option<String>`               | `None`           | Rendered as `data-value` and reported on removal (empty without one) |
| `removable`    | `bool`                         | `false`          | Shows the remove button for group-level handling                     |
| `on_remove`    | `Option<EventHandler<String>>` | `None`           | Shows the remove button and receives the value                       |
| `remove_label` | `Option<String>`               | `Remove {value}` | The remove button's accessible name                                  |
| `children`     | `Element`                      | empty            | The tag text                                                         |

```rust
let mut tags = use_signal(|| vec!["Design".to_string(), "Rust".to_string()]);

rsx! {
    TagGroup { aria_label: "Filters", on_remove: move |value: String| tags.retain(|tag| *tag != value),
        for tag in tags() {
            TagGroupItem { key: "{tag}", remove_label: format!("Remove {tag}"), removable: true, value: tag.clone(), "{tag}" }
        }
    }
}
```

The remove button calls the item's and the group's `on_remove` once for a click, Enter or Space
on every renderer. The application decides whether to drop the tag. Give each item a stable
`key` and a unique `value`. When a tag leaves the list, the remaining tags glide into place on
web and webviews. Reduced motion and Dioxus Native show the updated list immediately.
