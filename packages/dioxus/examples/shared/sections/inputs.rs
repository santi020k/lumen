//! Gallery section: form inputs and choices, one demo per component, wired to signals.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

/// Every inputs component in its common states.
#[component]
pub fn InputsSection() -> Element {
    rsx! {
        section { style: "display: flex; flex-direction: column; gap: 16px;",
            h3 { class: "ui-label", "ListBox" }
            ListBoxDemo {}
            h3 { class: "ui-label", "NativeSelect" }
            NativeSelectDemo {}
            h3 { class: "ui-label", "Select" }
            SelectDemo {}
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
