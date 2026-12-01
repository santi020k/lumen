//! Gallery section: form inputs and choices, one demo per component, wired to signals.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

/// Every inputs component in its common states.
#[component]
pub fn InputsSection() -> Element {
    rsx! {
        section { style: "display: flex; flex-direction: column; gap: 16px;",
            h3 { class: "ui-label", "AmountField" }
            AmountFieldDemo {}
            h3 { class: "ui-label", "Autocomplete" }
            AutocompleteDemo {}
            h3 { class: "ui-label", "Combobox" }
            ComboboxDemo {}
            h3 { class: "ui-label", "InputOTP" }
            InputOTPDemo {}
            h3 { class: "ui-label", "ListBox" }
            ListBoxDemo {}
            h3 { class: "ui-label", "Mentions" }
            MentionsDemo {}
            h3 { class: "ui-label", "NativeSelect" }
            NativeSelectDemo {}
            h3 { class: "ui-label", "NumberField" }
            NumberFieldDemo {}
            h3 { class: "ui-label", "Select" }
            SelectDemo {}
            h3 { class: "ui-label", "Slider" }
            SliderDemo {}
        }
    }
}

/// A single-choice list with a visible label and a grouped multiple-choice list.
#[component]
fn ListBoxDemo() -> Element {
    let mut reviewer = use_signal(|| vec!["bruno".to_string()]);
    let mut labels = use_signal(|| vec!["design".to_string()]);
    let reviewer_text = reviewer.read().join(", ");
    let label_text = labels.read().join(", ");

    rsx! {
        div { style: "display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));",
            div { style: "display: grid; gap: 8px;",
                ListBox {
                    label: "Reviewer",
                    name: "reviewer",
                    options: vec![
                        SelectOption::new("amina", "Amina"),
                        SelectOption::new("bruno", "Bruno"),
                        SelectOption::new("chen", "Chen").disabled(true),
                        SelectOption::new("dana", "Dana"),
                    ],
                    value: reviewer(),
                    on_value_change: move |values| reviewer.set(values),
                }
                p { class: "ui-label", "Reviewer: {reviewer_text}" }
            }
            div { style: "display: grid; gap: 8px;",
                ListBox {
                    aria_label: "Labels",
                    groups: vec![
                        ListBoxGroup::new(
                            "Area",
                            [SelectOption::new("design", "Design"), SelectOption::new("docs", "Docs")],
                        ),
                        ListBoxGroup::new(
                            "Priority",
                            [SelectOption::new("urgent", "Urgent"), SelectOption::new("later", "Later")],
                        ),
                    ],
                    multiple: true,
                    value: labels(),
                    on_value_change: move |values| labels.set(values),
                }
                p { class: "ui-label", "Labels: {label_text}" }
            }
            ListBox { aria_label: "Loading reviewers", loading: true }
        }
    }
}

/// The platform picker, controlled by a signal.
#[component]
fn NativeSelectDemo() -> Element {
    let mut status = use_signal(|| "draft".to_string());

    rsx! {
        div { style: "display: grid; gap: 8px; max-width: 320px;",
            NativeSelect {
                aria_label: "Status",
                options: vec![
                    SelectOption::new("draft", "Draft"),
                    SelectOption::new("review", "In review"),
                    SelectOption::new("published", "Published"),
                    SelectOption::new("archived", "Archived").disabled(true),
                ],
                value: status(),
                onchange: move |event: FormEvent| status.set(event.value()),
            }
            p { class: "ui-label", "Status: {status}" }
            NativeSelect {
                aria_label: "Region",
                options: vec!["Europe".into(), "Americas".into(), "Asia Pacific".into()],
                placeholder: "Choose a region",
                visual_size: ControlSize::Sm,
            }
        }
    }
}

/// Lumen's default option list: a labelled, controlled select and a compact one with a placeholder.
#[component]
fn SelectDemo() -> Element {
    let mut plan = use_signal(|| "pro".to_string());

    rsx! {
        div { style: "display: grid; gap: 8px; max-width: 320px;",
            Label { id: "gallery-select-plan-label", "Plan" }
            Select {
                aria_labelledby: "gallery-select-plan-label",
                name: "plan",
                options: vec![
                    SelectOption::new("free", "Free"),
                    SelectOption::new("pro", "Pro"),
                    SelectOption::new("team", "Team"),
                    SelectOption::new("enterprise", "Enterprise").disabled(true),
                ],
                value: plan(),
                on_value_change: move |value| plan.set(value),
            }
            p { class: "ui-label", "Selected plan: {plan}" }
            Select {
                aria_label: "Billing cycle",
                options: vec!["Monthly".into(), "Quarterly".into(), "Yearly".into()],
                placeholder: "Choose a billing cycle",
                visual_size: ControlSize::Sm,
            }
            Select { aria_label: "Seats", disabled: true, default_value: "10", options: vec!["10".into()] }
        }
    }
}

/// Muted helper text under each demo.
const NOTE_STYLE: &str = "margin: 0; color: hsl(var(--ink-soft)); font-size: 0.875rem;";

/// A city search whose suggestions come from a datalist (browsers and desktop webviews).
#[component]
fn AutocompleteDemo() -> Element {
    let mut city = use_signal(String::new);
    let summary = if city.read().trim().is_empty() {
        "Type a city name.".to_string()
    } else {
        format!("Searching for “{}”.", city.read().trim())
    };

    rsx! {
        div { style: "display: grid; gap: 8px; max-width: 34rem;",
            Autocomplete {
                aria_label: "City",
                list: "gallery-cities",
                oninput: move |event: FormEvent| city.set(event.value()),
                options: vec![
                    "Bogotá".into(),
                    "Buenos Aires".into(),
                    "Lima".into(),
                    "Madrid".into(),
                    "Mexico City".into(),
                ],
                placeholder: "Search cities",
                value: city(),
            }
            p { style: NOTE_STYLE, "{summary}" }
        }
    }
}

/// A searchable framework picker with a disabled choice and a live summary of the value.
#[component]
fn ComboboxDemo() -> Element {
    let mut framework = use_signal(String::new);
    let summary = if framework.read().is_empty() {
        "Nothing chosen yet.".to_string()
    } else {
        format!("Value: {}", framework.read())
    };

    rsx! {
        div { style: "display: grid; gap: 8px;",
            Combobox {
                label: "Framework",
                list: "gallery-frameworks",
                name: "framework",
                on_value_change: move |value: String| framework.set(value),
                options: vec![
                    "Astro".into(),
                    "Dioxus".into(),
                    "React".into(),
                    SelectOption::from("Svelte").disabled(true),
                    "Web Components".into(),
                ],
                placeholder: "Search frameworks",
                value: framework(),
            }
            p { style: NOTE_STYLE, "{summary}" }
        }
    }
}

/// A comment box that suggests teammates after `@`.
#[component]
fn MentionsDemo() -> Element {
    let mut comment = use_signal(|| "Thanks for the review, ".to_string());
    let mentions = comment
        .read()
        .split_whitespace()
        .filter(|word| word.len() > 1 && word.starts_with('@'))
        .count();

    rsx! {
        div { style: "display: grid; gap: 8px; max-width: 34rem;",
            Mentions {
                label: "Comment",
                name: "comment",
                on_value_change: move |value: String| comment.set(value),
                options: vec![
                    SelectOption::new("ana", "Ana Torres"),
                    SelectOption::new("bruno", "Bruno Costa"),
                    SelectOption::new("carla", "Carla Ruiz"),
                    SelectOption::new("diego", "Diego Rojas"),
                ],
                placeholder: "Type @ to mention a teammate",
                value: comment(),
            }
            p { style: NOTE_STYLE, "Mentions in this comment: {mentions}" }
        }
    }
}

#[component]
fn NumberFieldDemo() -> Element {
    let mut guests = use_signal(|| "2".to_string());

    rsx! {
        Field { control_id: "gallery-guests",
            Label { r#for: "gallery-guests", "Guests" }
            NumberField {
                default_value: "2",
                id: "gallery-guests",
                max: "12",
                min: "1",
                name: "guests",
                on_value_change: move |value: String| guests.set(value),
                step: "1",
            }
        }
        p { style: "margin: 0;", "Guests: {guests}" }
    }
}

#[component]
fn AmountFieldDemo() -> Element {
    let mut amount = use_signal(|| AmountFieldChange::new("1234.50"));
    let change = amount.read().clone();
    let submitted = change.value.unwrap_or_else(|| "incomplete".to_string());

    rsx! {
        Field { control_id: "gallery-amount",
            Label { r#for: "gallery-amount", "Monto (es-CO)" }
            AmountField {
                default_value: "1234.50",
                id: "gallery-amount",
                locale: "es-CO",
                max: "5000000",
                min: "1000",
                name: "amount",
                on_value_change: move |next: AmountFieldChange| amount.set(next),
                range_underflow_message: "Mínimo {{min}}.",
            }
        }
        p { style: "margin: 0;", "Draft {change.draft}, submitted {submitted}" }
    }
}

#[component]
fn SliderDemo() -> Element {
    let mut volume = use_signal(|| 40.0);

    rsx! {
        Label { r#for: "gallery-volume", "Volume" }
        Slider {
            id: "gallery-volume",
            max: 100.0,
            min: 0.0,
            name: "volume",
            on_value_change: move |next: f64| volume.set(next),
            step: 5.0,
            value: volume(),
        }
        p { style: "margin: 0;", "Volume: {volume}%" }
        Slider { aria_label: "Disabled slider", default_value: 0.3, disabled: true, max: 1.0, min: 0.0, step: 0.1 }
    }
}

#[component]
fn InputOTPDemo() -> Element {
    let mut code = use_signal(String::new);
    let complete = code.read().len() == 6;

    rsx! {
        Label { r#for: "gallery-otp", "Verification code" }
        InputOTP {
            id: "gallery-otp",
            name: "otp",
            on_value_change: move |next: String| code.set(next),
        }
        p { style: "margin: 0;",
            if complete {
                "Code {code} is ready to submit."
            } else {
                "Enter the 6-digit code; paste works too."
            }
        }
        InputOTP { aria_invalid: "true", aria_label: "Expired code", default_value: "4821", length: 4 }
    }
}
