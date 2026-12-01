//! Markup that differs from lumen-react on purpose, plus prop routing that the parity fixtures do
//! not cover. Named `Select` and `ListBox` controls submit through hidden inputs instead of the
//! native `<select name>`, because Dioxus Native (Blitz) does not submit `<select>` values yet.

// cspell:words optgroup

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

fn render(element: Element) -> String {
    dioxus_ssr::render_element(element)
}

fn hidden_inputs(html: &str) -> Vec<(String, String, Option<String>)> {
    opening_tags(html, "input")
        .into_iter()
        .filter(|attrs| attribute(attrs, "type").as_deref() == Some("hidden"))
        .map(|attrs| {
            (
                attribute(&attrs, "name").unwrap_or_default(),
                attribute(&attrs, "value").unwrap_or_default(),
                attribute(&attrs, "form"),
            )
        })
        .collect()
}

fn no_inputs() -> Vec<(String, String, Option<String>)> {
    Vec::new()
}

fn select_attrs(html: &str) -> Vec<(String, String)> {
    opening_tags(html, "select")
        .into_iter()
        .next()
        .expect("a native select")
}

fn plans() -> Vec<SelectOption> {
    vec![
        "Free".into(),
        "Pro".into(),
        SelectOption::new("team", "Team").disabled(true),
    ]
}

#[test]
fn a_named_select_submits_its_value_through_a_hidden_input() {
    let html = render(rsx! {
        Select { aria_label: "Plan", default_value: "Pro", form: "billing", name: "plan", options: plans() }
    });
    let native = select_attrs(&html);

    assert_eq!(
        attribute(&native, "name"),
        None,
        "the native select never submits"
    );
    assert_eq!(attribute(&native, "form").as_deref(), Some("billing"));
    assert_eq!(
        hidden_inputs(&html),
        [(
            "plan".to_string(),
            "Pro".to_string(),
            Some("billing".to_string())
        )]
    );
}

#[test]
fn a_named_select_submits_nothing_the_person_did_not_choose() {
    let unselected = render(rsx! { Select { aria_label: "Plan", name: "plan", options: plans() } });
    let unmatched = render(rsx! {
        Select { aria_label: "Plan", name: "plan", options: plans(), value: "Enterprise" }
    });
    let disabled_option = render(rsx! {
        Select { aria_label: "Plan", default_value: "team", name: "plan", options: plans() }
    });
    let disabled = render(rsx! {
        Select { aria_label: "Plan", default_value: "Pro", disabled: true, name: "plan", options: plans() }
    });

    assert_eq!(hidden_inputs(&unselected), no_inputs());
    assert_eq!(hidden_inputs(&unmatched), no_inputs());
    assert_eq!(hidden_inputs(&disabled_option), no_inputs());
    assert_eq!(hidden_inputs(&disabled), no_inputs());
}

#[test]
fn an_enabled_empty_choice_submits_its_empty_value() {
    let html = render(rsx! {
        Select {
            aria_label: "City",
            name: "city",
            options: vec![SelectOption::new("", "Any city"), "Lima".into()],
        }
    });

    assert!(html.contains(r#"<span data-ui-select-value="true">Any city</span>"#));
    assert!(html.contains(r#"data-placeholder="true""#));
    assert_eq!(
        hidden_inputs(&html),
        [("city".to_string(), String::new(), None)]
    );
    assert!(!html.contains("data-ui-select-placeholder"));
}

#[test]
fn select_rest_attributes_reach_the_native_control() {
    let html = render(rsx! {
        Select { aria_label: "Plan", autocomplete: "off", "data-testid": "plan", options: plans() }
    });
    let native = select_attrs(&html);

    assert_eq!(attribute(&native, "autocomplete").as_deref(), Some("off"));
    assert_eq!(attribute(&native, "data-testid").as_deref(), Some("plan"));
    assert!(!html.contains("<div data-testid"));
}

#[test]
fn select_ids_derive_from_the_id_prop() {
    let html = render(rsx! { Select { aria_label: "Plan", id: "plan", options: plans() } });

    assert!(html.contains(r#"id="plan""#));
    assert!(html.contains(r#"id="plan-trigger""#));
    assert!(html.contains(r#"id="plan-listbox""#));
    assert!(html.contains(r#"aria-controls="plan-listbox""#));
}

#[test]
fn a_closed_select_renders_no_active_option_or_dismiss_layer() {
    let html =
        render(rsx! { Select { aria_label: "Plan", default_value: "Pro", options: plans() } });

    assert!(!html.contains("data-active"));
    assert!(!html.contains("ui-dioxus-dismiss-layer"));
    assert!(!html.contains("popover"));
}

#[test]
fn a_named_list_box_submits_through_hidden_inputs() {
    let single = render(rsx! {
        ListBox {
            aria_label: "Reviewer",
            default_value: vec!["chen".to_string()],
            name: "reviewer",
            options: vec!["amina".into(), "chen".into()],
        }
    });
    let multiple = render(rsx! {
        ListBox {
            aria_label: "Reviewers",
            default_value: vec!["chen".to_string(), "amina".to_string()],
            form: "review",
            multiple: true,
            name: "reviewers",
            options: vec!["amina".into(), "chen".into()],
        }
    });
    let empty_single = render(rsx! {
        ListBox { aria_label: "Reviewer", name: "reviewer", options: vec!["amina".into()] }
    });
    let disabled = render(rsx! {
        ListBox {
            aria_label: "Reviewer",
            default_value: vec!["amina".to_string()],
            disabled: true,
            name: "reviewer",
            options: vec!["amina".into()],
        }
    });

    assert_eq!(attribute(&select_attrs(&single), "name"), None);
    assert_eq!(
        hidden_inputs(&single),
        [("reviewer".to_string(), "chen".to_string(), None)]
    );
    // Values follow option order, like a native multiple select.
    assert_eq!(
        hidden_inputs(&multiple),
        [
            (
                "reviewers".to_string(),
                "amina".to_string(),
                Some("review".to_string())
            ),
            (
                "reviewers".to_string(),
                "chen".to_string(),
                Some("review".to_string())
            ),
        ]
    );
    // A single list with no selection submits its empty choice, like the native control.
    assert_eq!(
        hidden_inputs(&empty_single),
        [("reviewer".to_string(), String::new(), None)]
    );
    assert_eq!(hidden_inputs(&disabled), no_inputs());
}

#[test]
fn list_box_names_follow_lumen_react_precedence() {
    let list_attrs = |html: &str| {
        opening_tags(html, "div")
            .into_iter()
            .find(|attrs| attribute(attrs, "role").as_deref() == Some("listbox"))
            .expect("a listbox")
    };

    let labelled = render(rsx! {
        ListBox { aria_label: "Name", aria_labelledby: "heading", id: "people", label: "People" }
    });
    let named = render(rsx! { ListBox { aria_label: "Name", id: "people", label: "People" } });
    let label_only = render(rsx! { ListBox { id: "people", label: "People" } });

    assert_eq!(
        attribute(&list_attrs(&labelled), "aria-labelledby").as_deref(),
        Some("heading")
    );
    assert_eq!(attribute(&list_attrs(&named), "aria-labelledby"), None);
    assert_eq!(
        attribute(&list_attrs(&named), "aria-label").as_deref(),
        Some("Name")
    );
    assert_eq!(
        attribute(&list_attrs(&label_only), "aria-labelledby").as_deref(),
        Some("people-label")
    );
    assert!(
        label_only
            .contains(r#"<label class="ui-label" for="people" id="people-label">People</label>"#)
    );
}

#[test]
fn list_box_options_render_before_groups() {
    let html = render(rsx! {
        ListBox {
            aria_label: "Food",
            id: "food",
            groups: vec![ListBoxGroup::new("Fruit", ["Apple"])],
            options: vec!["Bread".into()],
        }
    });

    let bread = html
        .find(r#"id="food-option-0""#)
        .expect("the loose option first");
    let apple = html
        .find(r#"id="food-option-1""#)
        .expect("the grouped option second");

    assert!(bread < apple);
    assert!(html.contains(r#"<optgroup label="Fruit">"#));
    assert!(html.contains(r#"aria-labelledby="food-group-Fruit-Apple""#));
}

#[test]
fn list_boxes_receive_distinct_option_ids() {
    let html = render(rsx! {
        ListBox { aria_label: "First", options: vec!["a".into(), "b".into()] }
        ListBox { aria_label: "Second", options: vec!["a".into(), "b".into()] }
    });

    let ids: Vec<String> = opening_tags(&html, "div")
        .into_iter()
        .filter(|attrs| attribute(attrs, "role").as_deref() == Some("option"))
        .filter_map(|attrs| attribute(&attrs, "id"))
        .collect();
    let mut unique = ids.clone();
    unique.sort();
    unique.dedup();

    assert_eq!(ids.len(), 4);
    assert_eq!(unique.len(), 4);
}

#[test]
fn native_select_keeps_its_name_and_rest_attributes() {
    let html = render(rsx! {
        NativeSelect { aria_label: "Status", name: "status", options: vec!["Draft".into()] }
    });
    let native = select_attrs(&html);

    assert_eq!(attribute(&native, "name").as_deref(), Some("status"));
    assert_eq!(attribute(&native, "aria-label").as_deref(), Some("Status"));
    assert_eq!(hidden_inputs(&html), no_inputs());
}

#[test]
fn long_and_numerous_options_render_linearly() {
    let options: Vec<SelectOption> = (0..2_000)
        .map(|index| SelectOption::new(format!("v{index}"), format!("{} {index}", "x".repeat(20))))
        .chain(std::iter::once(SelectOption::new(
            "long",
            "x".repeat(50_000),
        )))
        .collect();
    let html = render(rsx! { Select { aria_label: "Many", default_value: "long", options } });

    assert!(html.contains(&"x".repeat(50_000)));
    assert_eq!(
        opening_tags(&html, "button")
            .iter()
            .filter(|attrs| attribute(attrs, "role").as_deref() == Some("option"))
            .count(),
        2_001
    );
}
