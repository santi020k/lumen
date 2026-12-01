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
