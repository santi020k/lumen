//! Markup parity with `@santi020k/lumen-react` for the inputs group. See `tests/support/mod.rs` for
//! the normalization rules.

// cspell:words Asiento asientos Escenario libres Queda Quedan

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const FIXTURES: &str = include_str!("fixtures/inputs.json");

#[test]
fn dioxus_markup_matches_lumen_react() {
    support::assert_group(FIXTURES, cases());
}

fn list_box_fruit() -> Vec<SelectOption> {
    vec![
        "Apple".into(),
        SelectOption::new("banana", "Banana").disabled(true),
        "Cherry".into(),
    ]
}

fn list_box_reviewers() -> Vec<SelectOption> {
    vec![
        SelectOption::new("amina", "Amina").disabled(true),
        SelectOption::new("bruno", "Bruno"),
        SelectOption::new("chen", "Chen"),
    ]
}

fn native_select_status() -> Vec<SelectOption> {
    vec![
        "Draft".into(),
        SelectOption::new("published", "Published"),
        SelectOption::new("archived", "Archived").disabled(true),
    ]
}

fn select_plans() -> Vec<SelectOption> {
    vec![
        "Free".into(),
        "Pro".into(),
        SelectOption::new("team", "Team").disabled(true),
    ]
}

fn frameworks() -> Vec<SelectOption> {
    vec!["Astro".into(), "React".into(), "Web Components".into()]
}

fn seat_map_cabin() -> Vec<SeatRow> {
    create_seat_rows(
        &SeatRowsOptions::new("AB DE", 3)
            .with_start(12)
            .with_accessible(["14E"])
            .with_blocked(["14D"])
            .with_held(["12D"])
            .with_note(13, "Exit")
            .with_space_before([13])
            .with_taken(["12A", "14B"])
            .with_tier("legroom", 12..=13),
    )
}

fn seat_map_legroom() -> SeatTier {
    SeatTier::new("legroom", "Extra legroom")
        .with_price("$24")
        .with_tone(SeatTierTone::Accent)
}

fn seat_map_tables() -> Vec<SeatSection> {
    ["Aurora", ""]
        .into_iter()
        .enumerate()
        .map(|(table, label)| {
            let seats = (0..4 + table).map(|seat| {
                Some(
                    Seat::new(format!("{table}-{}", seat + 1))
                        .with_label((seat + 1).to_string())
                        .with_status(if seat == 1 {
                            SeatStatus::Taken
                        } else {
                            SeatStatus::Available
                        }),
                )
            });

            SeatSection::new(format!("table-{table}"), vec![SeatRow::new("", seats)])
                .with_label(label)
        })
        .collect()
}

/// Event handlers need the Dioxus runtime, so this case renders inside a component.
#[component]
fn RemovableTags() -> Element {
    rsx! {
        TagGroup { aria_label: "Filters", on_remove: move |_| {},
            TagGroupItem { removable: true, remove_label: "Remove Astro", value: "astro", "Astro" }
            TagGroupItem { on_remove: move |_| {}, remove_label: "Remove Rust", value: "rust", "Rust" }
        }
    }
}

fn settings_row_checkbox(control: SettingsRowControlProps) -> Element {
    rsx! {
        input {
            aria_describedby: control.aria_describedby,
            aria_labelledby: control.aria_labelledby,
            id: control.id,
            r#type: "checkbox",
        }
    }
}

/// Render functions become `Callback`s, which need a Dioxus runtime, so these rows render inside
/// a component.
#[component]
fn SettingsRowRenderControl() -> Element {
    rsx! {
        SettingsRow {
            control: settings_row_checkbox,
            description: "A weekly summary of activity.",
            id: "digest",
            label: "Weekly digest",
            leading: rsx! { span { aria_hidden: "true", "*" } },
        }
    }
}

#[component]
fn SettingsRowRenderGenerated() -> Element {
    rsx! { SettingsRow { control: settings_row_checkbox, label: "Sounds" } }
}

#[allow(clippy::too_many_lines)]
fn cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "list-box-aria",
            rsx! {
                ListBox {
                    aria_describedby: "fruit-hint",
                    aria_errormessage: "fruit-error",
                    aria_invalid: "true",
                    aria_labelledby: "fruit-heading",
                    options: list_box_fruit(),
                    required: true,
                }
            },
        ),
        (
            "list-box-controlled",
            rsx! { ListBox { aria_label: "Fruit", options: list_box_fruit(), value: vec!["Cherry".to_string()] } },
        ),
        (
            "list-box-controlled-multiple",
            rsx! {
                ListBox {
                    aria_label: "Fruit",
                    multiple: true,
                    options: list_box_fruit(),
                    value: vec!["Cherry".to_string(), "missing".to_string()],
                }
            },
        ),
        (
            "list-box-default",
            rsx! { ListBox { aria_label: "Fruit", options: list_box_fruit() } },
        ),
        (
            "list-box-disabled-selection",
            rsx! {
                ListBox {
                    aria_label: "Reviewer",
                    default_value: vec!["chen".to_string()],
                    options: list_box_reviewers(),
                }
            },
        ),
        (
            "list-box-empty",
            rsx! { ListBox { aria_label: "Fruit", empty_message: "Nothing to pick" } },
        ),
        (
            "list-box-empty-disabled-required",
            rsx! { ListBox { aria_label: "Fruit", disabled: true, required: true } },
        ),
        (
            "list-box-groups",
            rsx! {
                ListBox {
                    aria_label: "Food",
                    id: "food",
                    groups: vec![
                        ListBoxGroup::new(
                            "Fruit",
                            [SelectOption::new("apple", "Apple"), SelectOption::new("pear", "Pear")],
                        ),
                        ListBoxGroup::new("Leafy greens", [SelectOption::new("kale", "Kale")]),
                        ListBoxGroup::ungrouped([SelectOption::new("water", "Water")]),
                    ],
                }
            },
        ),
        (
            "list-box-groups-unicode",
            rsx! {
                ListBox {
                    aria_label: "Snacks",
                    id: "snacks",
                    groups: vec![
                        ListBoxGroup::new("Café drinks", [SelectOption::new("latte with milk", "Latte")]),
                        ListBoxGroup::new("Food 🌮", [SelectOption::new("taco|bean wrap", "Taco")]),
                    ],
                }
            },
        ),
        (
            "list-box-label-multiple",
            rsx! {
                ListBox {
                    default_value: vec!["Cherry".to_string(), "Apple".to_string()],
                    label: "Fruit",
                    multiple: true,
                    options: list_box_fruit(),
                }
            },
        ),
        (
            "list-box-loading",
            rsx! { ListBox { aria_label: "Fruit", loading: true, options: list_box_fruit() } },
        ),
        (
            "list-box-loading-message-class",
            rsx! {
                ListBox {
                    aria_label: "Fruit",
                    class: "extra",
                    loading: true,
                    loading_message: "Fetching fruit",
                }
            },
        ),
        (
            "native-select-children",
            rsx! {
                NativeSelect { options: vec!["Beta".into()],
                    option { value: "alpha", "Alpha" }
                }
            },
        ),
        (
            "native-select-default",
            rsx! { NativeSelect { options: native_select_status() } },
        ),
        (
            "native-select-default-value-lg",
            rsx! {
                NativeSelect {
                    class: "extra",
                    default_value: "published",
                    options: native_select_status(),
                    visual_size: ControlSize::Lg,
                }
            },
        ),
        (
            "native-select-disabled-required",
            rsx! {
                NativeSelect {
                    disabled: true,
                    id: "status",
                    name: "status",
                    options: native_select_status(),
                    required: true,
                }
            },
        ),
        (
            "native-select-placeholder",
            rsx! {
                NativeSelect {
                    name: "status",
                    options: native_select_status(),
                    placeholder: "Choose a status",
                }
            },
        ),
        (
            "native-select-placeholder-value",
            rsx! {
                NativeSelect {
                    options: native_select_status(),
                    placeholder: "Choose a status",
                    value: "Draft",
                }
            },
        ),
        (
            "native-select-value-sm",
            rsx! {
                NativeSelect {
                    options: native_select_status(),
                    value: "published",
                    visual_size: ControlSize::Sm,
                }
            },
        ),
        (
            "select-aria",
            rsx! {
                Select {
                    aria_describedby: "plan-hint",
                    aria_errormessage: "plan-error",
                    aria_invalid: "true",
                    aria_labelledby: "plan-label",
                    options: select_plans(),
                }
            },
        ),
        (
            "select-controlled-unmatched",
            rsx! {
                Select {
                    aria_label: "City",
                    options: vec!["Lima".into()],
                    placeholder: "Pick a city",
                    required: true,
                    value: "Paris",
                }
            },
        ),
        (
            "select-default",
            rsx! { Select { aria_label: "Plan", options: select_plans() } },
        ),
        (
            "select-default-value",
            rsx! { Select { aria_label: "Plan", default_value: "Pro", options: select_plans() } },
        ),
        (
            "select-disabled-option-value",
            rsx! { Select { aria_label: "Plan", default_value: "team", options: select_plans() } },
        ),
        ("select-empty", rsx! { Select { aria_label: "Plan" } }),
        (
            "select-empty-message",
            rsx! {
                Select {
                    aria_label: "Plan",
                    empty_message: "No plans yet",
                    placeholder: "Pick a plan",
                }
            },
        ),
        (
            "select-glass-sm-disabled",
            rsx! {
                Select {
                    aria_label: "Plan",
                    class: "extra",
                    disabled: true,
                    glass: true,
                    id: "plan",
                    options: select_plans(),
                    required: true,
                    visual_size: ControlSize::Sm,
                }
            },
        ),
        (
            "select-glass-strong-lg",
            rsx! {
                Select {
                    aria_label: "Plan",
                    default_value: "Free",
                    glass: Glass::Strong,
                    options: select_plans(),
                    visual_size: ControlSize::Lg,
                }
            },
        ),
        (
            "select-placeholder",
            rsx! {
                Select {
                    aria_label: "Plan",
                    options: select_plans(),
                    placeholder: "Choose a plan",
                }
            },
        ),
        (
            "select-placeholder-choice",
            rsx! {
                Select {
                    aria_label: "City",
                    options: vec![SelectOption::new("", ""), "Lima".into()],
                    placeholder: "Pick a city",
                }
            },
        ),
        (
            "select-placeholder-empty",
            rsx! { Select { aria_label: "Plan", options: select_plans(), placeholder: "" } },
        ),
        (
            "autocomplete-default",
            rsx! { Autocomplete { list: "fruit-list" } },
        ),
        (
            "autocomplete-placeholder-class",
            rsx! {
                Autocomplete {
                    class: "extra",
                    list: "city-list",
                    name: "city",
                    placeholder: "Search cities",
                    r#type: "text",
                }
            },
        ),
        (
            "autocomplete-readonly-value",
            rsx! {
                Autocomplete {
                    aria_label: "Fruit",
                    disabled: true,
                    list: "fruit-list",
                    readonly: true,
                    value: "Mango",
                }
            },
        ),
        (
            "combobox-aria-label",
            rsx! { Combobox { aria_label: "Framework", list: "framework-aria", options: frameworks() } },
        ),
        (
            "combobox-aria-labelledby",
            rsx! {
                Combobox {
                    aria_labelledby: "framework-heading",
                    label: "Framework",
                    list: "framework-labelledby",
                    options: frameworks(),
                }
            },
        ),
        (
            "combobox-clear-blank",
            rsx! {
                Combobox {
                    clear_label: "  ",
                    default_value: "Astro",
                    empty_message: "",
                    label: "Framework",
                    list: "framework-clear-blank",
                    options: frameworks(),
                }
            },
        ),
        (
            "combobox-clear-empty",
            rsx! {
                Combobox {
                    clear_label: "Clear framework",
                    default_value: "Astro",
                    empty_message: "No frameworks match",
                    label: "Framework",
                    list: "framework-clear",
                    options: frameworks(),
                }
            },
        ),
        (
            "combobox-default",
            rsx! { Combobox { label: "Framework", list: "framework-options", options: frameworks() } },
        ),
        (
            "combobox-disabled",
            rsx! {
                Combobox {
                    default_value: "Astro",
                    disabled: true,
                    label: "Framework",
                    list: "framework-disabled",
                    options: frameworks(),
                }
            },
        ),
        (
            "combobox-filtered-class",
            rsx! {
                Combobox {
                    class: "extra",
                    default_value: " RE ",
                    id: "framework",
                    label: "Framework",
                    list: "framework-filtered",
                    name: "framework",
                    options: frameworks(),
                    placeholder: "Pick a framework",
                    wrapper_class: "wrap",
                }
            },
        ),
        (
            "combobox-no-options",
            rsx! { Combobox { label: "Empty", list: "framework-empty" } },
        ),
        (
            "combobox-readonly-search",
            rsx! {
                Combobox {
                    label: "Framework",
                    list: "framework-readonly",
                    options: frameworks(),
                    readonly: true,
                    r#type: "search",
                    value: "web",
                }
            },
        ),
        (
            "combobox-select",
            rsx! {
                Combobox {
                    default_value: "react",
                    label: "Framework",
                    list: "framework-select",
                    mode: ComboboxMode::Select,
                    name: "framework",
                    options: vec![SelectOption::new("astro", "Astro"), SelectOption::new("react", "React")],
                }
            },
        ),
        (
            "combobox-select-clear",
            rsx! {
                Combobox {
                    clear_label: "Clear framework",
                    default_value: "react",
                    label: "Framework",
                    list: "framework-select-clear",
                    mode: ComboboxMode::Select,
                    name: "framework",
                    options: vec![SelectOption::new("astro", "Astro"), SelectOption::new("react", "React")],
                }
            },
        ),
        (
            "combobox-select-clear-disabled",
            rsx! {
                Combobox {
                    clear_label: "Clear framework",
                    default_value: "react",
                    disabled: true,
                    label: "Framework",
                    list: "framework-select-clear-disabled",
                    mode: ComboboxMode::Select,
                    name: "framework",
                    options: vec![SelectOption::new("astro", "Astro"), SelectOption::new("react", "React")],
                }
            },
        ),
        (
            "combobox-select-empty-disabled",
            rsx! {
                Combobox {
                    disabled: true,
                    label: "Framework",
                    list: "framework-select-disabled",
                    mode: ComboboxMode::Select,
                    name: "framework",
                    options: frameworks(),
                }
            },
        ),
        (
            "mentions-custom",
            rsx! {
                Mentions {
                    class: "extra",
                    id: "comment-mentions",
                    label: "Comment",
                    name: "comment",
                    options: vec![SelectOption::new("alice", "Alice Doe"), "bob".into()],
                    placeholder: "Write a comment",
                    trigger: "#",
                }
            },
        ),
        (
            "mentions-default",
            rsx! { Mentions { options: vec!["alice".into(), "bob".into(), "carol".into()] } },
        ),
        ("mentions-no-options", rsx! { Mentions {} }),
        (
            "amount-field-default",
            rsx! { AmountField { aria_label: "Amount", default_value: "1234.5", name: "amount" } },
        ),
        (
            "amount-field-disabled-readonly",
            rsx! {
                AmountField {
                    aria_label: "Units",
                    default_value: "1234567",
                    disabled: true,
                    form: "order",
                    fraction_digits: 0,
                    name: "units",
                    readonly: true,
                }
            },
        ),
        ("amount-field-empty", rsx! { AmountField {} }),
        (
            "amount-field-es-co-controlled",
            rsx! {
                AmountField {
                    aria_label: "Monto",
                    allow_negative: true,
                    class: "extra",
                    invalid_message: "Revise el monto.",
                    locale: "es-CO",
                    max: "5000",
                    min: "-5000",
                    range_overflow_message: "Máximo {{max}}.",
                    range_underflow_message: "Mínimo {{min}}.",
                    required: true,
                    value: "-1234.50",
                }
            },
        ),
        (
            "input-otp-default",
            rsx! { InputOTP { aria_label: "Verification code" } },
        ),
        (
            "input-otp-four-digits",
            rsx! { InputOTP { aria_label: "Code", default_value: "12a3", length: 4, name: "otp" } },
        ),
        (
            "input-otp-invalid-disabled",
            rsx! {
                InputOTP {
                    aria_invalid: true,
                    aria_label: "Code",
                    class: "extra",
                    default_value: "123456",
                    disabled: true,
                    input_class: "code-input",
                }
            },
        ),
        (
            "input-otp-text-mode",
            rsx! {
                InputOTP {
                    aria_label: "Recovery code",
                    autocomplete: "off",
                    default_value: "AB 12 cd",
                    input_mode: InputOTPInputMode::Text,
                    length: 8,
                    max_length: 10,
                    pattern: "[A-Za-z0-9]*",
                }
            },
        ),
        (
            "number-field-bounds",
            rsx! { NumberField { default_value: "3", max: "10", min: "0", name: "qty", step: "0.5" } },
        ),
        ("number-field-default", rsx! { NumberField {} }),
        (
            "number-field-readonly-class",
            rsx! {
                NumberField {
                    aria_label: "Seats",
                    class: "extra",
                    id: "seats",
                    readonly: true,
                    value: "7",
                }
            },
        ),
        (
            "slider-bounds",
            rsx! {
                Slider {
                    aria_label: "Volume",
                    default_value: 40.0,
                    max: 100.0,
                    min: 0.0,
                    name: "volume",
                    step: 5.0,
                }
            },
        ),
        ("slider-default", rsx! { Slider {} }),
        (
            "slider-disabled-class",
            rsx! {
                Slider {
                    aria_label: "Opacity",
                    class: "extra",
                    default_value: 0.5,
                    disabled: true,
                    max: 1.0,
                    min: 0.0,
                    step: 0.1,
                }
            },
        ),
        (
            "checkbox-group-default",
            rsx! {
                CheckboxGroup { legend: "Notifications",
                    label {
                        input { name: "alerts", r#type: "checkbox", value: "product" }
                        " Product alerts"
                    }
                    label {
                        input { name: "alerts", r#type: "checkbox", value: "billing" }
                        " Billing updates"
                    }
                }
            },
        ),
        (
            "checkbox-group-disabled",
            rsx! {
                CheckboxGroup { disabled: true, legend: "Locked",
                    span { "Managed by an admin" }
                }
            },
        ),
        (
            "checkbox-group-horizontal-invalid",
            rsx! {
                CheckboxGroup {
                    aria_label: "Days",
                    class: "extra",
                    invalid: true,
                    orientation: Orientation::Horizontal,
                    span { "Monday" }
                }
            },
        ),
        (
            "checkbox-group-no-legend",
            rsx! {
                CheckboxGroup { legend: "", "Choices" }
            },
        ),
        (
            "choice-list-default",
            rsx! {
                ChoiceList { legend: "Delivery",
                    span { "Standard" }
                    span { "Express" }
                }
            },
        ),
        (
            "choice-list-disabled-class",
            rsx! {
                ChoiceList { aria_label: "Topics", class: "extra", disabled: true,
                    span { "Design" }
                }
            },
        ),
        (
            "choice-list-no-legend",
            rsx! { ChoiceList { legend: "", "Choices" } },
        ),
        (
            "radio-group-class-disabled",
            rsx! {
                RadioGroup { aria_label: "Plan", class: "extra", disabled: true,
                    label {
                        input { name: "plan", r#type: "radio", value: "team" }
                        " Team"
                    }
                }
            },
        ),
        (
            "radio-group-default",
            rsx! {
                RadioGroup {
                    legend { "Theme" }
                    label {
                        input { name: "theme", r#type: "radio", value: "light" }
                        " Light"
                    }
                    label {
                        input { checked: true, name: "theme", r#type: "radio", value: "dark" }
                        " Dark"
                    }
                }
            },
        ),
        (
            "tag-group-default",
            rsx! {
                TagGroup { aria_label: "Selected tags",
                    TagGroupItem { "Astro" }
                    TagGroupItem { "Accessible" }
                }
            },
        ),
        ("tag-group-removable", rsx! { RemovableTags {} }),
        (
            "tag-group-role-class",
            rsx! {
                TagGroup { class: "extra", role: "group",
                    TagGroupItem { class: "tag-pinned", "Pinned" }
                }
            },
        ),
        (
            "character-count-custom-labels-class",
            rsx! {
                CharacterCount {
                    class: "extra",
                    max: 5,
                    over_label: "{{count}} de más",
                    remaining_label: CharacterCountTemplate::new("Quedan {count}").one("Queda {count}"),
                    title: "Bio length",
                    value: "abcd",
                }
            },
        ),
        (
            "character-count-invalid-max",
            rsx! { CharacterCount { max: 0, value: "abc" } },
        ),
        (
            "character-count-near",
            rsx! { CharacterCount { max: 30, value: "a".repeat(12) } },
        ),
        (
            "character-count-over-graphemes",
            rsx! { CharacterCount { max: 3, value: "👍🏽é👨‍👩‍👧!" } },
        ),
        (
            "character-count-thousands",
            rsx! { CharacterCount { max: 2000, value: "a" } },
        ),
        (
            "character-count-within",
            rsx! { CharacterCount { max: 10, value: "hello" } },
        ),
        ("error-summary-empty", rsx! { ErrorSummary {} }),
        (
            "error-summary-field-errors",
            rsx! {
                ErrorSummary {
                    errors: vec![
                        FormFieldError::new("email", "Enter an email address.").control_id("email"),
                        FormFieldError::new("name", "Enter your name."),
                        FormFieldError::new("age", "  ").control_id("age"),
                    ],
                }
            },
        ),
        (
            "error-summary-form-errors-heading",
            rsx! {
                ErrorSummary {
                    class: "extra",
                    errors: FormErrors {
                        fields: vec![
                            FormFieldError::new("username", " That name is taken. ")
                                .control_id("username")
                                .code("taken"),
                        ],
                        form: vec!["The server rejected the request.".to_string(), " ".to_string()],
                    },
                    heading: "Fix 2 problems",
                    id: "signup-errors",
                }
            },
        ),
        (
            "error-summary-record",
            rsx! {
                ErrorSummary {
                    errors: vec![
                        ("email", "Enter an email address."),
                        ("form", "Try again later."),
                        ("name", "  "),
                        ("root", "Session expired."),
                    ],
                }
            },
        ),
        (
            "field-group-class-disabled",
            rsx! {
                FieldGroup {
                    aria_label: "Address",
                    class: "extra",
                    disabled: true,
                    id: "address",
                    Field { "Street" }
                }
            },
        ),
        (
            "field-group-default",
            rsx! {
                FieldGroup { legend: "Card details",
                    Field { control_id: "card-number",
                        Label { r#for: "card-number", "Card number" }
                        Input { id: "card-number" }
                    }
                    Field { control_id: "card-expiry", span: FieldSpan::Half,
                        Label { r#for: "card-expiry", "Expiry" }
                        Input { id: "card-expiry" }
                    }
                    Field { control_id: "card-code", span: FieldSpan::Half,
                        Label { r#for: "card-code", "Code" }
                        Input { id: "card-code" }
                    }
                }
            },
        ),
        (
            "field-group-no-legend",
            rsx! { FieldGroup { legend: "", "Fields" } },
        ),
        (
            "form-actions-default",
            rsx! {
                FormActions {
                    Button { r#type: "submit", "Save" }
                }
            },
        ),
        (
            "form-actions-empty-status",
            rsx! { FormActions { status: "", "Save" } },
        ),
        (
            "form-actions-sticky-status-class",
            rsx! {
                FormActions {
                    class: "extra",
                    id: "actions",
                    status: "Unsaved changes",
                    sticky: true,
                    Button { r#type: "reset", variant: ButtonVariant::Ghost, "Discard" }
                    Button { r#type: "submit", "Save changes" }
                }
            },
        ),
        (
            "form-busy-override",
            rsx! { Form { aria_busy: false, status: FormStatus::Submitting, "Saving" } },
        ),
        (
            "form-default",
            rsx! { Form { Button { r#type: "submit", "Save" } } },
        ),
        (
            "form-enhanced-success-class",
            rsx! {
                Form {
                    action: "/signup",
                    class: "extra",
                    enhance: true,
                    method: "post",
                    status: FormStatus::Success,
                    "Saved"
                }
            },
        ),
        (
            "form-error",
            rsx! { Form { status: FormStatus::Error, "Failed" } },
        ),
        (
            "form-field-variant-filled",
            rsx! { Form { field_variant: FieldVariant::Filled, "Fields" } },
        ),
        (
            "form-field-variant-outline",
            rsx! { Form { field_variant: FieldVariant::Outline, "Fields" } },
        ),
        (
            "form-field-variant-quiet",
            rsx! { Form { field_variant: FieldVariant::Quiet, "Fields" } },
        ),
        (
            "form-field-variant-underline",
            rsx! { Form { field_variant: FieldVariant::Underline, "Fields" } },
        ),
        (
            "form-filled-inside",
            rsx! {
                Form {
                    class: "extra",
                    enhance: true,
                    field_variant: FieldVariant::Filled,
                    label_placement: LabelPlacement::Inside,
                    "Fields"
                }
            },
        ),
        (
            "form-label-placement-inside",
            rsx! { Form { label_placement: LabelPlacement::Inside, "Fields" } },
        ),
        (
            "form-label-placement-start",
            rsx! { Form { label_placement: LabelPlacement::Start, "Fields" } },
        ),
        (
            "form-label-placement-top",
            rsx! { Form { label_placement: LabelPlacement::Top, "Fields" } },
        ),
        (
            "form-section-default",
            rsx! {
                FormSection { title: "Profile",
                    Field { "Name" }
                }
            },
        ),
        (
            "form-section-empty-description",
            rsx! { FormSection { description: "", heading_level: 9, title: "Contact", "Fields" } },
        ),
        (
            "form-section-options",
            rsx! {
                FormSection {
                    class: "extra",
                    description: "People see this on your public page.",
                    heading_level: 3,
                    id: "profile",
                    title: "Profile",
                    Field { "Name" }
                }
            },
        ),
        (
            "form-submitting",
            rsx! { Form { status: FormStatus::Submitting, "Saving" } },
        ),
        (
            "inline-edit-constraints",
            rsx! {
                InlineEdit {
                    label: "Code",
                    max_length: 8,
                    name: "code",
                    pattern: "[A-Z]+",
                    placeholder: "ABC",
                    required: true,
                    value: "XYZ",
                }
            },
        ),
        (
            "inline-edit-default",
            rsx! { InlineEdit { default_value: "Quarterly report", id: "title", label: "Title" } },
        ),
        (
            "inline-edit-empty-heading",
            rsx! {
                InlineEdit {
                    class: "extra",
                    "data-error-required": "Write a summary.",
                    heading_level: 9,
                    label: "Summary",
                    labels: InlineEditLabels {
                        cancel: Some("Discard".to_string()),
                        edit: Some("Change {label}".to_string()),
                        save: Some("Keep".to_string()),
                        saved: Some(" ".to_string()),
                    },
                    placeholder: "Add a summary",
                }
            },
        ),
        (
            "inline-edit-multiline",
            rsx! {
                InlineEdit {
                    heading_level: 3,
                    label: "Notes",
                    max_length: 200,
                    multiline: true,
                    name: "notes",
                    pattern: "[a-z]+",
                    placeholder: "Add notes",
                    required: true,
                }
            },
        ),
        (
            "input-group-class",
            rsx! {
                InputGroup { aria_label: "Search the docs", class: "extra", role: "group",
                    SearchField { aria_label: "Query" }
                }
            },
        ),
        (
            "input-group-default",
            rsx! {
                InputGroup {
                    span { "$" }
                    Input { aria_label: "Amount", id: "amount" }
                    span { "USD" }
                }
            },
        ),
        (
            "password-field-default",
            rsx! { PasswordField { id: "password", name: "password" } },
        ),
        (
            "password-field-disabled",
            rsx! { PasswordField { disabled: true, id: "password" } },
        ),
        ("password-field-generated-id", rsx! { PasswordField {} }),
        (
            "password-field-hint-error",
            rsx! {
                PasswordField {
                    aria_describedby: "pw-policy",
                    autocomplete: "new-password",
                    class: "extra",
                    error: "Use at least 12 characters.",
                    hint: "Use 12 or more characters.",
                    id: "new-password",
                    label: "New password",
                    name: "password",
                    required: true,
                }
            },
        ),
        (
            "password-field-localized",
            rsx! {
                PasswordField {
                    hide_label: "Ocultar contraseña",
                    hint: "",
                    id: "clave",
                    label: "Contraseña",
                    show_label: "Mostrar contraseña",
                }
            },
        ),
        (
            "search-field-class-type",
            rsx! {
                SearchField { class: "extra", name: "q", placeholder: "Search docs", r#type: "text" }
            },
        ),
        (
            "search-field-default",
            rsx! { SearchField { aria_label: "Search" } },
        ),
        (
            "seat-map-arc-localized",
            rsx! {
                SeatMap {
                    default_value: vec!["A2".to_string()],
                    label: "Elige tus asientos",
                    labels: SeatMapLabels {
                        none: Some("Ningún asiento".to_string()),
                        row_summary: Some("Fila {row}: {available} de {total} libres".to_string()),
                        seat: Some("Asiento {seat}".to_string()),
                        stage: Some("Escenario".to_string()),
                        ..SeatMapLabels::default()
                    },
                    layout: SeatMapLayout::Arc,
                    plan: "oooo\nooxxoo\n\noooWoooo",
                    show_key: false,
                    show_summary: false,
                }
            },
        ),
        (
            "seat-map-cabin",
            rsx! {
                SeatMap {
                    class: "extra",
                    default_value: vec!["13A".to_string(), "12B".to_string(), "12A".to_string()],
                    id: "flight",
                    label: "Choose your seats",
                    layout: SeatMapLayout::Cabin,
                    max: 3,
                    name: "seats",
                    required: true,
                    rows: seat_map_cabin(),
                    tiers: vec![
                        seat_map_legroom(),
                        SeatTier::new("club", "Club").with_tone(SeatTierTone::Neutral),
                    ],
                }
            },
        ),
        (
            "seat-map-cabin-read-only",
            rsx! {
                SeatMap {
                    label: "Flight 12",
                    layout: SeatMapLayout::Cabin,
                    read_only: true,
                    rows: seat_map_cabin(),
                    size: SeatMapSize::Lg,
                    stage: "Front",
                    tiers: vec![seat_map_legroom()],
                }
            },
        ),
        (
            "seat-map-capacity",
            rsx! {
                SeatMap {
                    capacity: SeatCapacity::new(80).with_held(8).with_taken(52),
                    class: "extra",
                    label: "Main hall",
                    size: SeatMapSize::Sm,
                }
            },
        ),
        (
            "seat-map-capacity-arc",
            rsx! {
                SeatMap {
                    capacity: SeatCapacity::new(360).with_blocked(12).with_rows(9).with_taken(210),
                    label: "Arena",
                    layout: SeatMapLayout::Arc,
                    stage: "",
                }
            },
        ),
        (
            "seat-map-empty",
            rsx! { SeatMap { label: "Seats", rows: Vec::new() } },
        ),
        (
            "seat-map-plan",
            rsx! {
                SeatMap {
                    disabled: true,
                    form: "booking",
                    label: "Theater seats",
                    name: "seat",
                    plan: "oox_oo\noo__ho\n\nVIP: o#Wo\n12: oo",
                    stage: "Screen",
                    value: vec!["VIP1".to_string()],
                }
            },
        ),
        (
            "seat-map-tables",
            rsx! {
                SeatMap {
                    default_value: vec!["1-3".to_string()],
                    label: "Choose a place at a table",
                    layout: SeatMapLayout::Tables,
                    sections: seat_map_tables(),
                }
            },
        ),
        (
            "settings-row-blank-description-class",
            rsx! {
                SettingsRow { class: "extra", control_id: "bad id", description: "  ", label: "Language",
                    span { "English" }
                }
            },
        ),
        (
            "settings-row-control-id",
            rsx! {
                SettingsRow { control_id: "email", description: "Receipts go here.", label: "Email",
                    Input { id: "email" }
                }
            },
        ),
        (
            "settings-row-label-only",
            rsx! { SettingsRow { label: "Theme" } },
        ),
        (
            "settings-row-render-control",
            rsx! { SettingsRowRenderControl {} },
        ),
        (
            "settings-row-render-generated",
            rsx! { SettingsRowRenderGenerated {} },
        ),
    ]
}
