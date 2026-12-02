//! Markup and state checks for the pickers that have no lumen-react parity case: the parts that
//! deviate by design (the native-safe ARIA checkboxes of `Transfer`, the rich text editor parts)
//! and states that depend on today's date or on every supported country.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

fn render(build: fn() -> Element) -> String {
    fn root(build: fn() -> Element) -> Element {
        build()
    }

    let mut dom = VirtualDom::new_with_props(root, build);
    dom.rebuild_in_place();
    dioxus_ssr::render(&dom)
}

#[test]
fn transfer_lists_items_with_aria_checkboxes_and_submits_target_keys() {
    let html = render(|| {
        rsx! {
            Transfer {
                items: vec![
                    TransferItem::new("ana", "Ana"),
                    TransferItem::new("bo", "Bo").disabled(),
                ],
                name: "members",
                target_items: vec![TransferItem::new("cy", "Cy")],
            }
        }
    });

    let checkboxes = opening_tags(&html, "button")
        .into_iter()
        .filter(|tag| attribute(tag, "role").as_deref() == Some("checkbox"))
        .collect::<Vec<_>>();
    assert_eq!(checkboxes.len(), 3, "{html}");
    assert!(checkboxes.iter().all(|tag| {
        attribute(tag, "aria-checked").as_deref() == Some("false")
            && attribute(tag, "class").as_deref() == Some("ui-checkbox")
            && attribute(tag, "data-ui-transfer-item").is_some()
    }));
    assert_eq!(attribute(&checkboxes[1], "value").as_deref(), Some("bo"));
    assert!(attribute(&checkboxes[1], "disabled").is_some());

    let lists = opening_tags(&html, "ul");
    assert_eq!(attribute(&lists[0], "data-side").as_deref(), Some("source"));
    assert_eq!(attribute(&lists[1], "data-side").as_deref(), Some("target"));

    // Each list is named by its heading, and both lists have items, so both empty messages hide.
    let paragraphs = opening_tags(&html, "p");
    let titles = paragraphs
        .iter()
        .filter(|tag| attribute(tag, "class").as_deref() == Some("ui-transfer__title"))
        .collect::<Vec<_>>();
    assert_eq!(titles.len(), 2, "{html}");
    for (list, title) in lists.iter().zip(&titles) {
        let name = attribute(list, "aria-labelledby");
        assert!(name.is_some(), "{html}");
        assert_eq!(name, attribute(title, "id"));
    }
    let empty = paragraphs
        .iter()
        .filter(|tag| attribute(tag, "data-ui-transfer-empty").is_some())
        .collect::<Vec<_>>();
    assert_eq!(empty.len(), 2, "{html}");
    assert!(empty.iter().all(|tag| attribute(tag, "hidden").is_some()
        && attribute(tag, "class").as_deref() == Some("ui-transfer__empty")));

    let hidden = opening_tags(&html, "input");
    assert_eq!(hidden.len(), 1, "{html}");
    assert_eq!(attribute(&hidden[0], "value").as_deref(), Some("cy"));
    assert_eq!(attribute(&hidden[0], "name").as_deref(), Some("members"));

    // Nothing is checked yet, so both move buttons start disabled.
    let moves = opening_tags(&html, "button")
        .into_iter()
        .filter(|tag| attribute(tag, "data-ui-transfer-move").is_some())
        .collect::<Vec<_>>();
    assert_eq!(moves.len(), 2);
    assert!(moves.iter().all(|tag| attribute(tag, "disabled").is_some()));
}

#[test]
fn transfer_shows_the_translated_empty_label_in_lists_without_items() {
    let html = render(|| {
        rsx! {
            Transfer {
                items: vec![TransferItem::new("ana", "Ana")],
                empty_label: "Nothing to show",
            }
        }
    });

    let empty = opening_tags(&html, "p")
        .into_iter()
        .filter(|tag| attribute(tag, "data-ui-transfer-empty").is_some())
        .collect::<Vec<_>>();
    assert_eq!(empty.len(), 2, "{html}");
    assert_eq!(
        attribute(&empty[0], "data-ui-transfer-empty").as_deref(),
        Some("source")
    );
    assert!(attribute(&empty[0], "hidden").is_some(), "{html}");
    assert_eq!(
        attribute(&empty[1], "data-ui-transfer-empty").as_deref(),
        Some("target")
    );
    assert_eq!(attribute(&empty[1], "hidden"), None, "{html}");
    assert_eq!(html.matches("Nothing to show").count(), 2, "{html}");
    assert!(!html.contains("No items"), "{html}");
}

#[test]
fn rich_text_parts_render_toolbar_commands_and_an_editable_region() {
    let html = render(|| {
        rsx! {
            RichTextEditor {
                RichTextEditorToolbar { aria_label: "Formatting",
                    RichTextEditorCommand { aria_label: "Bold", command: "bold", Icon { name: "bold" } }
                    RichTextEditorCommand { aria_label: "Heading", command: "formatBlock", value: "h2", "H2" }
                }
                RichTextEditorContent { aria_label: "Release notes", p { "Draft" } }
            }
        }
    });

    let toolbar = opening_tags(&html, "div");
    assert!(
        toolbar
            .iter()
            .any(|tag| attribute(tag, "role").as_deref() == Some("toolbar"))
    );

    let commands = opening_tags(&html, "button");
    assert_eq!(
        attribute(&commands[0], "data-ui-editor-command").as_deref(),
        Some("bold")
    );
    assert_eq!(
        attribute(&commands[0], "aria-pressed").as_deref(),
        Some("false")
    );
    assert_eq!(
        attribute(&commands[0], "data-state").as_deref(),
        Some("off")
    );
    assert_eq!(
        attribute(&commands[1], "data-ui-editor-value").as_deref(),
        Some("h2")
    );
    assert_eq!(attribute(&commands[1], "aria-pressed"), None);

    let editable = opening_tags(&html, "div")
        .into_iter()
        .find(|tag| attribute(tag, "data-ui-rich-text-editable").is_some())
        .expect("editable region");
    assert_eq!(
        attribute(&editable, "contenteditable").as_deref(),
        Some("true")
    );
    assert_eq!(attribute(&editable, "role").as_deref(), Some("textbox"));
    assert_eq!(
        attribute(&editable, "aria-multiline").as_deref(),
        Some("true")
    );
    assert!(html.contains("<p>Draft</p>"), "{html}");
}

#[test]
fn rich_text_plain_mode_uses_a_textarea_and_disables_commands() {
    let html = render(|| {
        rsx! {
            RichTextEditor { mode: RichTextEditorMode::Plain,
                RichTextEditorToolbar {
                    RichTextEditorCommand { aria_label: "Bold", command: "bold", "B" }
                }
                RichTextEditorContent { aria_label: "Notes", default_text: "Hello" }
            }
        }
    });

    let textarea = opening_tags(&html, "textarea");
    assert_eq!(textarea.len(), 1, "{html}");
    assert_eq!(
        attribute(&textarea[0], "class").as_deref(),
        Some("ui-textarea")
    );
    assert!(attribute(&opening_tags(&html, "button")[0], "disabled").is_some());
    assert!(!html.contains("contenteditable"), "{html}");
}

#[test]
fn an_empty_date_picker_shows_its_placeholder() {
    let html = render(|| rsx! { DatePicker { aria_label: "Due", locale: "es" } });
    let root = &opening_tags(&html, "div")[0];
    assert_eq!(attribute(root, "data-placeholder").as_deref(), Some("true"));
    assert!(html.contains(">Elegir fecha</span>"), "{html}");
    assert!(html.contains(r#"aria-label="Mes anterior""#), "{html}");
}

#[test]
fn calendar_marks_and_focuses_today() {
    let html = render(|| rsx! { Calendar { today: "2024-03-14" } });
    let today = opening_tags(&html, "td")
        .into_iter()
        .find(|tag| attribute(tag, "data-today").is_some())
        .expect("today's cell");
    assert_eq!(
        attribute(&today, "data-date").as_deref(),
        Some("2024-03-14")
    );
    assert_eq!(attribute(&today, "tabindex").as_deref(), Some("0"));
    assert_eq!(
        attribute(&today, "aria-label").as_deref(),
        Some("Thursday, March 14, 2024")
    );
    assert!(html.contains(">March 2024</strong>"), "{html}");
}

#[test]
fn calendar_names_can_be_localized() {
    let html = render(|| {
        let months: [String; 12] = std::array::from_fn(|index| format!("Month {}", index + 1));
        let weekdays: [String; 7] = std::array::from_fn(|index| format!("D{}", index + 1));

        rsx! {
            Calendar {
                labels: CalendarLabels {
                    month_names: Some(months),
                    weekday_short_names: Some(weekdays),
                    ..CalendarLabels::default()
                },
                month: "2024-05",
            }
        }
    });

    assert!(html.contains(">Month 5 2024</strong>"), "{html}");
    assert!(html.contains(">D1</th>"), "{html}");
}

#[test]
fn phone_input_offers_every_country_and_falls_back_to_region_text() {
    let html = render(|| rsx! { PhoneInput { default_value: "+44 20 7946 0018" } });
    let options = opening_tags(&html, "option");
    assert_eq!(options.len(), PhoneInputCountry::all().len());
    let selected = options
        .iter()
        .find(|tag| attribute(tag, "selected").is_some())
        .expect("a selected country");
    assert_eq!(attribute(selected, "value").as_deref(), Some("GB"));
    assert!(html.contains(">+44</span>"), "{html}");
    // Without artwork the flag shows the region code, like lumen-react's fallback.
    assert!(
        html.contains(r#"data-slot="country-flag">GB</span>"#),
        "{html}"
    );
    let number = &opening_tags(&html, "input")[0];
    assert_eq!(attribute(number, "value").as_deref(), Some("020 7946 0018"));
}

#[test]
fn file_upload_uses_children_as_the_prompt() {
    let html = render(|| rsx! { FileUpload { label: "Unused", "Drop files" } });
    assert!(
        html.contains(r#"<span class="ui-file-upload__prompt">Drop files</span>"#),
        "{html}"
    );
    assert!(!html.contains("Unused"), "{html}");
}
