//! Gallery section for the pickers group: dates, color and time fields, file upload, transfer,
//! cascader, tree select, phone input, and the rich text editor, wired to signals so the
//! interactions show.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

/// Every pickers component in its common states.
#[component]
pub fn PickersSection() -> Element {
    rsx! {
        section { style: "display: flex; flex-direction: column; gap: 24px;",
            h2 { class: "ui-label", "Pickers" }
            DatesDemo {}
            FieldsDemo {}
            SelectionDemo {}
            PhoneDemo {}
            EditorDemo {}
        }
    }
}

#[component]
fn DatesDemo() -> Element {
    let mut day = use_signal(|| "2026-12-14".to_string());
    let mut due = use_signal(String::new);
    let mut range = use_signal(DateRangePickerValue::default);

    rsx! {
        div { style: "display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start;",
            Calendar {
                value: day(),
                min: "2026-11-01",
                max: "2027-02-28",
                on_value_change: move |date| day.set(date),
            }
            div { style: "display: flex; flex-direction: column; gap: 12px; min-width: 260px;",
                p { "Calendar value: {day}" }
                DatePicker {
                    aria_label: "Due date",
                    name: "due",
                    value: due(),
                    on_value_change: move |date| due.set(date),
                }
                p { "Due: {due}" }
                DateRangePicker { on_range_change: move |next| range.set(next),
                    DatePicker { aria_label: "Check-in", default_value: "2026-12-18" }
                    DatePicker { aria_label: "Check-out" }
                }
                p { "Range state: {range.read().state()}" }
            }
        }
    }
}

#[component]
fn FieldsDemo() -> Element {
    let mut brand = use_signal(|| "#3366ff".to_string());
    let mut start = use_signal(|| "09:30".to_string());
    let mut files = use_signal(Vec::<String>::new);

    rsx! {
        div { style: "display: flex; flex-wrap: wrap; gap: 24px; align-items: center;",
            ColorPicker {
                aria_label: "Brand color",
                value: brand(),
                on_value_change: move |color| brand.set(color),
            }
            span { "Brand: {brand}" }
            TimeField {
                aria_label: "Start time",
                min: "08:00",
                max: "18:00",
                value: start(),
                oninput: move |event: FormEvent| start.set(event.value()),
            }
            span { "Starts at {start}" }
        }
        FileUpload {
            accept: "image/*",
            hint: "PNG or JPG up to 5 MB",
            multiple: true,
            on_files_change: move |names| files.set(names),
        }
        p { "{files.read().len()} file(s) chosen" }
    }
}

#[component]
fn SelectionDemo() -> Element {
    let mut members = use_signal(|| vec!["cy".to_string()]);
    let mut region = use_signal(String::new);
    let mut team = use_signal(|| "tokens".to_string());
    let team_list = members.read().join(", ");

    rsx! {
        Transfer {
            items: vec![
                TransferItem::new("ana", "Ana"),
                TransferItem::new("bo", "Bo"),
                TransferItem::new("dee", "Dee").disabled(),
            ],
            target_items: vec![TransferItem::new("cy", "Cy")],
            source_title: "People",
            target_title: "Team",
            value: members(),
            on_value_change: move |keys| members.set(keys),
        }
        p { "Team: {team_list}" }
        div { style: "display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start;",
            Cascader {
                name: "region",
                options: vec![
                    CascaderOption::new("co", "Colombia").with_children(vec![
                        CascaderOption::new("bog", "Bogotá"),
                        CascaderOption::new("med", "Medellín"),
                    ]),
                    CascaderOption::new("pt", "Portugal")
                        .with_children(vec![CascaderOption::new("lis", "Lisbon")]),
                    CascaderOption::new("remote", "Remote"),
                ],
                on_value_change: move |value| region.set(value),
            }
            span { "Region: {region}" }
            TreeSelect {
                aria_label: "Owner",
                value: team(),
                on_value_change: move |value| team.set(value),
                tree_data: vec![
                    TreeSelectNode::new("design", "Design").with_children(vec![
                        TreeSelectNode::new("tokens", "Tokens"),
                        TreeSelectNode::new("icons", "Icons").disabled(),
                    ]),
                    TreeSelectNode::new("eng", "Engineering").with_children(vec![
                        TreeSelectNode::new("web", "Web"),
                        TreeSelectNode::new("native", "Native"),
                    ]),
                ],
            }
            span { "Owner: {team}" }
        }
    }
}

#[component]
fn PhoneDemo() -> Element {
    let mut phone = use_signal(|| None::<PhoneInputNumber>);
    let offered: Vec<PhoneInputCountry> = ["CO", "US", "GB", "PT", "ES"]
        .into_iter()
        .filter_map(PhoneInputCountry::find)
        .collect();

    rsx! {
        div { style: "display: flex; flex-direction: column; gap: 8px; max-width: 420px;",
            PhoneInput {
                country_options: offered,
                default_country_value: "CO",
                on_value_change: move |number| phone.set(Some(number)),
            }
            if let Some(number) = phone() {
                PhoneNumber { link: true, value: number.clone() }
                span { "E.164: {number.e164.clone().unwrap_or_default()}" }
            }
        }
    }
}

#[component]
fn EditorDemo() -> Element {
    let mut text = use_signal(String::new);

    rsx! {
        RichTextEditor { on_change: move |change: RichTextEditorChange| text.set(change.text),
            RichTextEditorToolbar { aria_label: "Formatting",
                RichTextEditorCommand { aria_label: "Bold", command: "bold", Icon { name: "letter-b" } }
                RichTextEditorCommand { aria_label: "Italic", command: "italic", Icon { name: "italic" } }
                RichTextEditorCommand { aria_label: "Underline", command: "underline", Icon { name: "underline" } }
                RichTextEditorCommand {
                    aria_label: "Bullet list",
                    command: "insertUnorderedList",
                    Icon { name: "list" }
                }
                RichTextEditorCommand { aria_label: "Undo", command: "undo", Icon { name: "undo-2" } }
            }
            RichTextEditorContent { aria_label: "Release notes", default_text: "Draft release notes",
                h2 { "v2.0 release notes" }
                p { "Draft release notes…" }
            }
        }
        p { "{text.read().chars().count()} characters" }
    }
}
