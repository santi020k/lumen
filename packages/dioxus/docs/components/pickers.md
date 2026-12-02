# Pickers and structured editors

<!-- cspell:words autofocus contenteditable execCommand ondrop queryCommandState -->

Date, color, time, file, list, tree, phone, and rich text controls. The components render the
same markup as `@santi020k/lumen-react` (checked by `tests/parity_pickers.rs`), so Lumen's
stylesheet styles them, and their interactions run in Rust. Every first example below compiles as
a test and appears on the Lumen documentation site.

Dioxus Native (Blitz) delivers click, keyboard, and input events but no mounted, drag-and-drop, or
JavaScript `eval`. Where a picker moves focus with the keyboard (calendar days, cascader columns,
tree items) it does so through `onmounted`, so on Native the roving state still updates but
focus stays on the element the user last clicked. Panels render in the tree without the `popover`
attribute and close on Escape or on a click outside, through the shared dismiss layer.

Dates are ISO `YYYY-MM-DD` strings. JavaScript `Intl` is not available on every renderer, so
month and weekday names and the date formats are English (en-US) unless `CalendarLabels`
provides other names, and `locale` only selects the navigation labels (`en`, `es`, `fr`, `pt`,
`ar`). Today's date comes from the browser or webview through `eval` (local time) and otherwise
from the system clock in UTC; pass `today` to pin it.

## Calendar

A month grid for one date, following the WAI-ARIA date grid pattern.

| Prop                    | Type                     | Default                    | Description                                                       |
| ----------------------- | ------------------------ | -------------------------- | ----------------------------------------------------------------- |
| `value`                 | `Option<String>`         | `None`                     | Selected date; makes the calendar controlled                      |
| `default_value`         | `Option<String>`         | `None`                     | Initial date when uncontrolled                                    |
| `on_value_change`       | `EventHandler<String>`   |                            | Called with the picked date                                       |
| `min`, `max`            | `Option<String>`         | `0001-01-01`, `9999-12-31` | Selectable range; reversed or invalid bounds disable the calendar |
| `month`                 | `Option<String>`         |                            | Pins the visible month (`YYYY-MM`)                                |
| `disabled`, `read_only` | `bool`                   | `false`                    | Disable everything, or keep navigation but block picking          |
| `name`                  | `Option<String>`         |                            | Submits the value through a hidden input                          |
| `labels`                | `Option<CalendarLabels>` |                            | Navigation labels and month and weekday names                     |
| `locale`                | `Option<String>`         | `en`                       | Language of the built-in navigation labels                        |
| `today`                 | `Option<String>`         | platform date              | Overrides today's date                                            |
| `autofocus`             | `bool`                   | `false`                    | Focuses the roving day on mount                                   |
| `glass`                 | `Glass`                  | `Off`                      | Glass treatment                                                   |

```rust
let mut due = use_signal(|| "2024-03-12".to_string());

rsx! {
    Calendar {
        value: due(),
        min: "2024-03-01",
        max: "2024-04-30",
        on_value_change: move |date| due.set(date),
    }
}
```

Arrow keys move by day and week, Home and End jump within the week, Page Up and Page Down change
the month, and Enter or Space picks. Keys act on the roving day, so navigation keeps working on
Dioxus Native even though focus cannot follow there. Right-to-left arrow flipping is not applied.
Form reset is not observed, because a child cannot listen to its form's `reset` event without
document listeners. Deviation: the root has `data-ui-owner="dioxus"`.

## ColorPicker

A native color input for swatches and color tokens.

| Prop                  | Type                      | Default | Description                                                        |
| --------------------- | ------------------------- | ------- | ------------------------------------------------------------------ |
| `value`               | `Option<String>`          |         | `#rgb`, `#rrggbb`, `rgb()`, and `hsl()` become lowercase `#rrggbb` |
| `on_value_change`     | `EventHandler<String>`    |         | Called with the picked color as `#rrggbb`                          |
| `oninput`, `onchange` | `EventHandler<FormEvent>` |         | Raw input events                                                   |
| `r#type`              | `String`                  | `color` | Native input type                                                  |

```rust
let mut brand = use_signal(|| "#3366ff".to_string());

rsx! {
    ColorPicker {
        aria_label: "Brand color",
        value: brand(),
        on_value_change: move |color| brand.set(color),
    }
}
```

Renderer notes: browsers and desktop webviews show their color dialog. Blitz has no color dialog,
so on Dioxus Native pair it with swatch buttons or a text field. Color parsing is a linear scan
that rejects malformed or overlong input.

## DatePicker

A trigger that shows the date and opens a `Calendar` dialog, plus a hidden native
`<input type="date">` that submits the value.

| Prop                             | Type                       | Default           | Description                                           |
| -------------------------------- | -------------------------- | ----------------- | ----------------------------------------------------- |
| `value`, `default_value`         | `Option<String>`           |                   | Controlled or initial date                            |
| `on_value_change`                | `EventHandler<String>`     |                   | Called with the picked date                           |
| `format_date`                    | `Callback<String, String>` | en-US medium date | Text of the trigger, such as `Mar 12, 2024`           |
| `placeholder`                    | `Option<String>`           | `Choose date`     | Trigger text without a value                          |
| `labels`, `locale`               |                            |                   | Shared with the calendar                              |
| `id`                             | `Option<String>`           | generated         | Trigger id; the native input and dialog derive theirs |
| `name`, `min`, `max`, `required` |                            |                   | Native input constraints                              |
| `disabled`, `read_only`          | `bool`                     | `false`           | Block opening and picking                             |
| `onchange`                       | `EventHandler<FormEvent>`  |                   | Changes of the hidden native input                    |
| `glass`                          | `Glass`                    | `Off`             | Glass treatment                                       |

Other attributes land on the hidden native input, like lumen-react; `aria_label`,
`aria_labelledby`, `aria_describedby`, `aria_errormessage`, and `aria_invalid` are copied to the
trigger.

```rust
let mut due = use_signal(String::new);

rsx! {
    DatePicker {
        aria_label: "Due date",
        name: "due",
        value: due(),
        on_value_change: move |date| due.set(date),
    }
}
```

Click or Arrow Down opens the dialog, Escape closes it and returns focus to the trigger, and a
pick closes it. Deviations: `onchange` fires only for direct native input changes (use
`on_value_change` for calendar picks); invalid-state syncing after a failed native submission is
not reproduced; the root has `data-ui-owner="dioxus"`.

## DateRangePicker

Groups a start and an end `DatePicker`.

| Prop              | Type                                 | Default | Description                              |
| ----------------- | ------------------------------------ | ------- | ---------------------------------------- |
| `on_range_change` | `EventHandler<DateRangePickerValue>` |         | Called when the user changes either date |

`DateRangePickerValue` has `start` and `end` (`Option<String>`) and `state()` (`empty`,
`selecting-end`, or `complete`).

```rust
rsx! {
    DateRangePicker {
        on_range_change: move |range: DateRangePickerValue| {
            let _ = range.state();
        },
        DatePicker { aria_label: "Start date", default_value: "2024-03-01" }
        DatePicker { aria_label: "End date", default_value: "2024-03-09" }
    }
}
```

After mounting, like lumen-react's effect, the first picker gets `data-range-part="start"`, the
last `data-range-part="end"`, the root reports `data-range-state`, and each picker's calendar and
native input are bounded by the other date (lumen-react bounds only the native inputs).

## TimeField

A native time input with Lumen's input styles.

| Prop                  | Type                      | Default | Description       |
| --------------------- | ------------------------- | ------- | ----------------- |
| `r#type`              | `String`                  | `time`  | Native input type |
| `oninput`, `onchange` | `EventHandler<FormEvent>` |         | Input events      |

```rust
let mut start = use_signal(|| "09:30".to_string());

rsx! {
    TimeField {
        aria_label: "Start time",
        min: "08:00",
        max: "18:00",
        value: start(),
        oninput: move |event: FormEvent| start.set(event.value()),
    }
}
```

Renderer notes: browsers and desktop webviews show their time picker; Blitz edits it as text, so
validate the `HH:MM` value on Dioxus Native.

## FileUpload

A drop zone around a native file input.

| Prop                   | Type                        | Default                         | Description                                     |
| ---------------------- | --------------------------- | ------------------------------- | ----------------------------------------------- |
| `label`                | `String`                    | `Choose a file or drag it here` | Prompt without children                         |
| `hint`                 | `Option<String>`            |                                 | Secondary text                                  |
| `selected_files_label` | `String`                    | `{count} files selected`        | Text for several files                          |
| `input_class`          | `Option<String>`            |                                 | Classes of the input                            |
| `on_files_change`      | `EventHandler<Vec<String>>` |                                 | Names of the selected or dropped files          |
| `onchange`             | `EventHandler<FormEvent>`   |                                 | Read files with `event.files()`                 |
| `ondrop`               | `EventHandler<DragEvent>`   |                                 | Read files with `event.data_transfer().files()` |

Other attributes (`accept`, `multiple`, `name`, `disabled`) land on the input, like lumen-react.

```rust
let mut names = use_signal(Vec::<String>::new);

rsx! {
    FileUpload {
        accept: "image/*",
        hint: "PNG or JPG up to 5 MB",
        multiple: true,
        on_files_change: move |files| names.set(files),
    }
}
```

The zone sets `data-state="drag-over"` while files hover it. Renderer notes: on the web a drop
also reaches the covering input, so dropped files submit with the form; desktop webviews deliver
drops to `ondrop`. Blitz opens a file dialog only when built with its `file_input` feature and
has no drag-and-drop.

## Transfer

Two checkable lists with buttons that move the checked items.

| Prop                           | Type                        | Default                 | Description                              |
| ------------------------------ | --------------------------- | ----------------------- | ---------------------------------------- |
| `items`                        | `Vec<TransferItem>`         | `[]`                    | Items that start in the source list      |
| `target_items`                 | `Vec<TransferItem>`         | `[]`                    | Items that start in the target list      |
| `value`, `default_value`       | `Option<Vec<String>>`       | target item keys        | Target keys                              |
| `on_value_change`              | `EventHandler<Vec<String>>` |                         | Called with the new target keys          |
| `disabled`                     | `bool`                      | `false`                 | Disables everything                      |
| `name`                         | `Option<String>`            |                         | Submits each target key                  |
| `source_title`, `target_title` | `String`                    | `Available`, `Selected` | List headings, which also name the lists |
| `empty_label`                  | `String`                    | `No items`              | Message shown in a list with no items    |

```rust
rsx! {
    Transfer {
        items: vec![TransferItem::new("ana", "Ana"), TransferItem::new("bo", "Bo")],
        target_items: vec![TransferItem::new("cy", "Cy")],
        name: "members",
    }
}
```

A check survives only while its item stays on the same side. Moving focuses the first moved item
when the move button had focus. Each list takes its accessible name from its heading, and an empty
list shows `empty_label` as text; pass translated headings and `empty_label` for other locales.
Deviation: the checkboxes are `button[role="checkbox"]` with `aria-checked` (the crate's
native-safe `Checkbox` markup) where lumen-react renders `input[type="checkbox"]`, so only empty
transfers are in the parity fixtures.

## Cascader

A select whose options open further columns.

| Prop              | Type                   | Default   | Description                                  |
| ----------------- | ---------------------- | --------- | -------------------------------------------- |
| `options`         | `Vec<CascaderOption>`  | `[]`      | The option tree                              |
| `on_value_change` | `EventHandler<String>` |           | Called with the final option's value         |
| `name`            | `Option<String>`       |           | Submits the final value                      |
| `placeholder`     | `String`               | `Select…` | Trigger text before a pick                   |
| `id`              | `Option<String>`       | generated | Root id; column and panel ids derive from it |

```rust
rsx! {
    Cascader {
        name: "region",
        options: vec![
            CascaderOption::new("co", "Colombia").with_children(vec![
                CascaderOption::new("bog", "Bogotá"),
                CascaderOption::new("med", "Medellín"),
            ]),
            CascaderOption::new("pt", "Portugal"),
        ],
    }
}
```

Picking an option with children opens its column; picking a final option shows its label, sets
the value, closes the panel, and returns focus to the trigger. Arrow Up and Down, Home, and End
move within a column, Arrow Right opens the next column, Arrow Left closes it. lumen-react renders
this markup and leaves behavior to Lumen's web runtime; here it runs in Rust. Arrow Left also
clears the selected state of the option that opened the column.

## TreeSelect

A select backed by a collapsible tree.

| Prop                     | Type                   | Default   | Description                                |
| ------------------------ | ---------------------- | --------- | ------------------------------------------ |
| `tree_data`              | `Vec<TreeSelectNode>`  | `[]`      | The tree; duplicate values are skipped     |
| `value`, `default_value` | `Option<String>`       |           | Selected value                             |
| `on_value_change`        | `EventHandler<String>` |           | Called with the picked value               |
| `disabled`               | `bool`                 | `false`   | Disables the trigger and nodes             |
| `name`                   | `Option<String>`       |           | Submits the value                          |
| `placeholder`            | `String`               | `Select…` | Trigger text and tree name without a value |

```rust
rsx! {
    TreeSelect {
        aria_label: "Team",
        tree_data: vec![
            TreeSelectNode::new("design", "Design").with_children(vec![
                TreeSelectNode::new("tokens", "Tokens"),
                TreeSelectNode::new("icons", "Icons").disabled(),
            ]),
            TreeSelectNode::new("eng", "Engineering"),
        ],
    }
}
```

Opening expands every branch and focuses the selected node. Arrow Up and Down move, Home and End
jump, Arrow Right expands or enters a branch, Arrow Left collapses or returns to the parent, and
Escape closes. Disabled nodes disable their descendants. Deviation: the root has
`data-ui-owner="dioxus"`.

## PhoneInput

A country select with calling codes and flags, and a number field that formats as you type,
validates, and reports an E.164 value. Its sub-parts are `CountryFlag` and `PhoneNumber`.

| Prop                                | Type                               | Default            | Description                                         |
| ----------------------------------- | ---------------------------------- | ------------------ | --------------------------------------------------- |
| `value`                             | `Option<PhoneInputNumber>`         |                    | Controlled value                                    |
| `default_value`                     | `Option<String>`                   |                    | Initial number text; `+` numbers pick their country |
| `on_value_change`                   | `EventHandler<PhoneInputNumber>`   |                    | Called with every parsed value                      |
| `country_options`                   | `Option<Vec<PhoneInputCountry>>`   | all 245            | Offered countries                                   |
| `default_country_value`             | `String`                           | `US`               | Region or calling code                              |
| `name`, `country_name`              | `String`                           | `phone`, `country` | Field names                                         |
| `placeholder`                       | `String`                           | `Phone number`     | Placeholder and fallback name                       |
| `error_message`                     | `Option<String>`                   |                    | App error that replaces validation                  |
| `show_validation_error`             | `bool`                             | `true`             | Shows `invalid_number_message` for invalid input    |
| `visual_size`                       | `ControlSize`                      | `Default`          | Control height                                      |
| `disabled`, `read_only`, `required` |                                    |                    | Field state                                         |
| `flag_source`                       | `Callback<String, Option<String>>` |                    | Flag artwork per region code                        |

`PhoneInputNumber` has `country`, `e164`, `is_valid`, and `national_number`, plus
`PhoneInputNumber::resolve(country, text)` and `display()`. `PhoneInputCountry::all()` and
`PhoneInputCountry::find("co")` list and look up countries.

```rust
let mut phone = use_signal(|| None::<PhoneInputNumber>);

rsx! {
    PhoneInput {
        default_country_value: "CO",
        on_value_change: move |number| phone.set(Some(number)),
    }
    if let Some(number) = phone() {
        PhoneNumber { link: true, value: number }
    }
}
```

The engine is dependency-free Rust over libphonenumber metadata generated by
`scripts/generate-dioxus-pickers-phone.mjs` (about 170 KB of data, including the number-type
patterns that decide validity). It matches lumen-react's `libphonenumber-js` results, including
as-you-type formatting, and its patterns run without backtracking. Country names are English and
sorted in English order. Deviation: lumen-dioxus does not bundle the roughly 300 KB of flag
artwork; without `flag_source` a flag shows its region code, as lumen-react does for regions
without artwork. On Dioxus Native the country picker depends on Blitz's `select` support.

## RichTextEditor

A rich text frame composed from `RichTextEditorToolbar`, `RichTextEditorCommand`, and
`RichTextEditorContent`.

| Prop              | Type                                          | Default | Description                                       |
| ----------------- | --------------------------------------------- | ------- | ------------------------------------------------- |
| `mode`            | `RichTextEditorMode`                          | `Auto`  | `Auto`, `Rich`, or `Plain`                        |
| `on_change`       | `EventHandler<RichTextEditorChange>`          |         | Content after edits and commands (`html`, `text`) |
| `on_command`      | `EventHandler<RichTextEditorCommandDetail>`   |         | Each command and whether it ran                   |
| `command_handler` | `Callback<RichTextEditorCommandDetail, bool>` |         | Runs commands with your own engine                |
| `glass`           | `Glass`                                       | `Off`   | Glass treatment                                   |

`RichTextEditorCommand` takes `command` (an `execCommand` name) and an optional `value`.
`RichTextEditorContent` takes initial rich children and `default_text` for plain mode.

```rust
rsx! {
    RichTextEditor {
        RichTextEditorToolbar { aria_label: "Formatting",
            RichTextEditorCommand { aria_label: "Bold", command: "bold", Icon { name: "letter-b" } }
            RichTextEditorCommand { aria_label: "Italic", command: "italic", Icon { name: "italic" } }
            RichTextEditorCommand { aria_label: "Bullet list", command: "insertUnorderedList", Icon { name: "list" } }
        }
        RichTextEditorContent { aria_label: "Release notes",
            p { "Draft release notes…" }
        }
    }
}
```

On the web and desktop the content is `contenteditable`, commands run through
`document.execCommand` with `eval`, and the toolbar's `aria-pressed` and `data-state` come from
`queryCommandState`, kept in Rust. Ctrl or Cmd with B, I, U, Z, and Shift with X, Z, 7, or 8 run
the matching commands. Dioxus Native has no `contenteditable` or JavaScript, so `Auto` mode probes
`eval` after mounting and falls back to a plain-text `textarea` with disabled commands. lumen-react
exports only the `section` frame (plus the `useRichTextEditor` hook); the part components are
Dioxus additions.
