//! Markup of the choice components that deviate from lumen-react: `CheckboxCard`, `RadioCard`,
//! `Segmented`, `RadioGroupItem`, `CheckboxGroupItem`, and `TagGroupItem` defaults. These render
//! ARIA buttons instead of native inputs, so they are asserted here rather than in `parity_inputs`.

// cspell:words fieldset

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, normalize_generated_ids, opening_tags, render};

fn html(element: Element) -> String {
    normalize_generated_ids(&render(element))
}

fn tag_with<'a>(
    tags: &'a [Vec<(String, String)>],
    key: &str,
    value: &str,
) -> &'a Vec<(String, String)> {
    tags.iter()
        .find(|attributes| attribute(attributes, key).as_deref() == Some(value))
        .unwrap_or_else(|| panic!("no tag with {key}={value}"))
}

#[test]
fn checkbox_card_renders_an_aria_checkbox_named_and_described_by_the_card() {
    let markup = html(rsx! {
        CheckboxCard {
            aria_describedby: "external-error",
            default_checked: true,
            description: "Monthly release notes",
            icon: rsx! { span { "*" } },
            invalid: true,
            label: "Product updates",
            name: "updates",
            value: "product",
            "Monthly"
        }
    });

    assert!(markup.starts_with(
        "<span class=\"ui-selection-card ui-checkbox-card ui-selection-card--outline\" data-invalid=\"true\" data-slot=\"checkbox-card\" data-state=\"checked\"><label>"
    ), "{markup}");

    let buttons = opening_tags(&markup, "button");
    let control = &buttons[0];
    assert_eq!(attribute(control, "role").as_deref(), Some("checkbox"));
    assert_eq!(attribute(control, "class").as_deref(), Some("ui-checkbox"));
    assert_eq!(attribute(control, "aria-checked").as_deref(), Some("true"));
    assert_eq!(attribute(control, "aria-invalid").as_deref(), Some("true"));
    assert_eq!(
        attribute(control, "aria-labelledby").as_deref(),
        Some("{id0}-label")
    );
    assert_eq!(
        attribute(control, "aria-describedby").as_deref(),
        Some("external-error {id0}-description")
    );
    assert_eq!(attribute(control, "id").as_deref(), Some("{id0}"));
    assert_eq!(attribute(control, "type").as_deref(), Some("button"));

    assert!(markup.contains(
        "<span aria-hidden=\"true\" data-slot=\"selection-card-icon\"><span>*</span></span>"
    ));
    assert!(markup.contains(
        "<span data-slot=\"selection-card-label\" id=\"{id0}-label\">Product updates</span>"
    ));
    assert!(markup.contains(
        "<span data-slot=\"selection-card-description\" id=\"{id0}-description\">Monthly release notes</span>"
    ));
    assert!(markup.contains("<span data-slot=\"selection-card-addon\">Monthly</span>"));
    // The hidden input sits outside the label, after it.
    assert!(
        markup.ends_with(
            "</label><input type=\"hidden\" name=\"updates\" value=\"product\"/></span>"
        )
    );
}

#[test]
fn selection_cards_omit_optional_parts_and_unchecked_form_values() {
    let markup = html(rsx! {
        CheckboxCard { label: "Terms", name: "terms", value: "accepted" }
    });

    assert!(!markup.contains("selection-card-icon"));
    assert!(!markup.contains("selection-card-description"));
    assert!(!markup.contains("selection-card-addon"));
    assert!(!markup.contains("<input"));
    assert!(markup.contains("data-state=\"unchecked\""));
    assert!(!markup.contains("aria-describedby"));
}

#[test]
fn explicit_accessible_names_replace_the_visible_label() {
    let labelled = html(rsx! {
        CheckboxCard { aria_label: "Custom name", label: "Visible label" }
    });
    let control = &opening_tags(&labelled, "button")[0];
    assert_eq!(
        attribute(control, "aria-label").as_deref(),
        Some("Custom name")
    );
    assert_eq!(attribute(control, "aria-labelledby"), None);

    let external = html(rsx! {
        RadioCard { aria_labelledby: "external-title", id: "named", label: "Visible radio" }
    });
    let control = &opening_tags(&external, "button")[0];
    assert_eq!(
        attribute(control, "aria-labelledby").as_deref(),
        Some("external-title")
    );
    assert_eq!(attribute(control, "id").as_deref(), Some("named"));
    assert!(external.contains("id=\"named-label\""));
}

#[test]
fn radio_card_renders_an_aria_radio_with_state_on_the_root() {
    let markup = html(rsx! {
        RadioCard {
            disabled: true,
            label: "Organization",
            name: "plan",
            value: "organization",
            variant: CheckboxCardVariant::Soft,
        }
    });

    assert!(markup.starts_with(
        "<span class=\"ui-selection-card ui-radio-card ui-selection-card--soft\" data-disabled=\"true\" data-slot=\"radio-card\" data-state=\"unchecked\">"
    ), "{markup}");

    let control = &opening_tags(&markup, "button")[0];
    assert_eq!(attribute(control, "role").as_deref(), Some("radio"));
    assert_eq!(
        attribute(control, "class").as_deref(),
        Some("ui-dioxus-radio")
    );
    assert_eq!(attribute(control, "value").as_deref(), Some("organization"));
    assert!(attribute(control, "disabled").is_some());
    // Standalone radio cards are focusable buttons without a roving tabindex.
    assert_eq!(attribute(control, "tabindex"), None);

    let checked = html(rsx! {
        RadioCard { default_checked: true, disabled: true, label: "Personal", name: "plan" }
    });
    // Disabled choices are not submitted, like native inputs.
    assert!(!checked.contains("<input"));
}

#[test]
fn segmented_renders_aria_radios_in_a_radiogroup() {
    let markup = html(rsx! {
        Segmented {
            aria_label: "Range",
            class: "extra",
            default_value: "week",
            options: vec![
                "Day".into(),
                SelectOption::new("week", "Week"),
                SelectOption::new("month", "Month").disabled(true),
            ],
            visual_size: ControlSize::Lg,
        }
    });

    let root = &opening_tags(&markup, "div")[0];
    assert_eq!(
        attribute(root, "class").as_deref(),
        Some("ui-segmented ui-segmented--lg extra")
    );
    assert_eq!(attribute(root, "role").as_deref(), Some("radiogroup"));
    assert_eq!(attribute(root, "aria-label").as_deref(), Some("Range"));

    let labels = opening_tags(&markup, "label");
    assert_eq!(labels.len(), 3);
    assert!(
        labels
            .iter()
            .all(|label| attribute(label, "class").as_deref() == Some("ui-segmented__option"))
    );

    let buttons = opening_tags(&markup, "button");
    let day = tag_with(&buttons, "value", "Day");
    let week = tag_with(&buttons, "value", "week");
    let month = tag_with(&buttons, "value", "month");

    for button in [day, week, month] {
        assert_eq!(
            attribute(button, "class").as_deref(),
            Some("ui-segmented__input")
        );
        assert_eq!(attribute(button, "role").as_deref(), Some("radio"));
        assert_eq!(attribute(button, "type").as_deref(), Some("button"));
    }

    assert_eq!(attribute(week, "aria-checked").as_deref(), Some("true"));
    assert_eq!(attribute(week, "tabindex").as_deref(), Some("0"));
    assert_eq!(attribute(day, "aria-checked").as_deref(), Some("false"));
    assert_eq!(attribute(day, "tabindex").as_deref(), Some("-1"));
    assert!(attribute(month, "disabled").is_some());
    assert!(markup.contains("<span class=\"ui-segmented__label\">Week</span>"));
    assert!(markup.ends_with("<input type=\"hidden\" name=\"segmented\" value=\"week\"/></div>"));
}

#[test]
fn segmented_without_a_selection_submits_nothing_and_tabs_to_the_first_enabled_option() {
    let markup = html(rsx! {
        Segmented {
            name: "view",
            options: vec![SelectOption::new("grid", "Grid").disabled(true), "List".into()],
            visual_size: ControlSize::Sm,
            span { class: "hint", "Pick one" }
        }
    });

    assert!(markup.contains("class=\"ui-segmented ui-segmented--sm\""));
    assert!(!markup.contains("<input"));
    assert!(markup.contains("<span class=\"hint\">Pick one</span>"));

    let buttons = opening_tags(&markup, "button");
    assert_eq!(
        attribute(tag_with(&buttons, "value", "grid"), "tabindex").as_deref(),
        Some("-1")
    );
    assert_eq!(
        attribute(tag_with(&buttons, "value", "List"), "tabindex").as_deref(),
        Some("0")
    );

    let controlled = html(rsx! {
        Segmented { name: "view", options: vec!["Grid".into(), "List".into()], value: "List" }
    });
    assert!(controlled.contains("<input type=\"hidden\" name=\"view\" value=\"List\"/>"));
}

#[test]
fn radio_group_items_render_aria_radios_with_one_tab_stop() {
    let markup = html(rsx! {
        RadioGroup { default_value: "team", name: "plan",
            legend { "Plan" }
            RadioGroupItem { value: "personal", "Personal" }
            RadioGroupItem { class: "extra", value: "team", "Team" }
            RadioGroupItem { disabled: true, value: "org", "Organization" }
            RadioCard { label: "Enterprise", value: "enterprise" }
        }
    });

    assert!(markup.starts_with(
        "<fieldset class=\"ui-radio-group\" data-ui-radio-group=\"true\"><legend>Plan</legend>"
    ));
    assert!(markup.contains("<label class=\"ui-label extra\">"));

    let buttons = opening_tags(&markup, "button");
    let personal = tag_with(&buttons, "value", "personal");
    let team = tag_with(&buttons, "value", "team");
    let org = tag_with(&buttons, "value", "org");
    let enterprise = tag_with(&buttons, "value", "enterprise");

    assert_eq!(
        attribute(personal, "class").as_deref(),
        Some("ui-dioxus-radio")
    );
    assert_eq!(attribute(personal, "role").as_deref(), Some("radio"));
    assert_eq!(
        attribute(personal, "aria-checked").as_deref(),
        Some("false")
    );
    assert_eq!(attribute(team, "aria-checked").as_deref(), Some("true"));
    assert!(attribute(org, "disabled").is_some());

    let tab_stops: Vec<_> = [personal, team, org, enterprise]
        .iter()
        .map(|button| attribute(button, "tabindex"))
        .collect();
    assert_eq!(
        tab_stops,
        ["-1", "0", "-1", "-1"]
            .map(|index| Some(index.to_string()))
            .to_vec()
    );

    // Radio cards in a group are submitted by the group's single hidden input.
    assert_eq!(markup.matches("<input").count(), 1);
    assert!(markup.ends_with("<input type=\"hidden\" name=\"plan\" value=\"team\"/></fieldset>"));
}

#[test]
fn radio_group_without_a_selection_tabs_to_the_first_enabled_radio() {
    let markup = html(rsx! {
        RadioGroup { name: "size",
            RadioGroupItem { disabled: true, value: "s", "Small" }
            RadioGroupItem { value: "m", "Medium" }
            RadioGroupItem { value: "l", "Large" }
        }
    });

    let buttons = opening_tags(&markup, "button");
    assert_eq!(
        attribute(tag_with(&buttons, "value", "s"), "tabindex").as_deref(),
        Some("-1")
    );
    assert_eq!(
        attribute(tag_with(&buttons, "value", "m"), "tabindex").as_deref(),
        Some("0")
    );
    assert_eq!(
        attribute(tag_with(&buttons, "value", "l"), "tabindex").as_deref(),
        Some("-1")
    );
    assert!(!markup.contains("<input"));
}

#[test]
fn a_disabled_radio_group_disables_its_radios_and_submits_nothing() {
    let markup = html(rsx! {
        RadioGroup { default_value: "m", disabled: true, name: "size",
            RadioGroupItem { value: "m", "Medium" }
            RadioCard { label: "Large", value: "l" }
        }
    });

    let buttons = opening_tags(&markup, "button");
    assert!(
        buttons
            .iter()
            .all(|button| attribute(button, "disabled").is_some())
    );
    assert!(
        buttons
            .iter()
            .all(|button| attribute(button, "tabindex").as_deref() == Some("-1"))
    );
    assert!(!markup.contains("<input"));
    assert!(markup.contains("data-disabled=\"true\""));
}

#[test]
fn checkbox_group_items_render_labelled_aria_checkboxes() {
    let markup = html(rsx! {
        CheckboxGroup { legend: "Notifications",
            CheckboxGroupItem { default_checked: true, name: "alerts", value: "product", "Product alerts" }
            CheckboxGroupItem { class: "extra", name: "alerts", value: "billing", "Billing updates" }
            CheckboxGroupItem { indeterminate: true, "Select all" }
        }
    });

    assert!(markup.contains(
        "<label class=\"ui-label\"><button aria-checked=\"true\" class=\"ui-checkbox\" role=\"checkbox\" type=\"button\" value=\"product\"></button> Product alerts</label><input type=\"hidden\" name=\"alerts\" value=\"product\"/>"
    ), "{markup}");
    assert!(markup.contains(
        "<label class=\"ui-label extra\"><button aria-checked=\"false\" class=\"ui-checkbox\" role=\"checkbox\" type=\"button\" value=\"billing\"></button> Billing updates</label>"
    ));
    assert!(markup.contains("aria-checked=\"mixed\""));
    assert_eq!(markup.matches("<input").count(), 1);
}

#[test]
fn a_disabled_checkbox_group_disables_its_items_and_cards() {
    let markup = html(rsx! {
        CheckboxGroup { disabled: true, legend: "Locked",
            CheckboxGroupItem { default_checked: true, name: "alerts", value: "product", "Product alerts" }
            CheckboxCard { default_checked: true, label: "Security notices", name: "alerts", value: "security" }
        }
    });

    let buttons = opening_tags(&markup, "button");
    assert_eq!(buttons.len(), 2);
    assert!(
        buttons
            .iter()
            .all(|button| attribute(button, "disabled").is_some())
    );
    assert!(!markup.contains("<input"));
}

#[test]
fn tile_and_chip_cards_keep_an_exposed_control() {
    let markup = html(rsx! {
        CheckboxCard {
            default_checked: true,
            icon: rsx! { span { "*" } },
            label: "Analytics",
            name: "tools",
            value: "analytics",
            variant: CheckboxCardVariant::Tile,
        }
        RadioCard { label: "Design", value: "design", variant: RadioCardVariant::Chip }
    });

    let cards = opening_tags(&markup, "span");
    let tile = tag_with(&cards, "data-slot", "checkbox-card");
    let chip = tag_with(&cards, "data-slot", "radio-card");
    assert_eq!(
        attribute(tile, "class").as_deref(),
        Some("ui-selection-card ui-checkbox-card ui-selection-card--tile")
    );
    assert_eq!(attribute(tile, "data-state").as_deref(), Some("checked"));
    assert_eq!(
        attribute(chip, "class").as_deref(),
        Some("ui-selection-card ui-radio-card ui-selection-card--chip")
    );
    assert_eq!(attribute(chip, "data-state").as_deref(), Some("unchecked"));

    // The chip draws no control, so its state must still come from the button.
    let buttons = opening_tags(&markup, "button");
    let checkbox = tag_with(&buttons, "role", "checkbox");
    let radio = tag_with(&buttons, "role", "radio");
    assert_eq!(attribute(checkbox, "aria-checked").as_deref(), Some("true"));
    assert_eq!(attribute(radio, "aria-checked").as_deref(), Some("false"));
    assert!(attribute(radio, "aria-hidden").is_none());
    assert!(attribute(radio, "aria-labelledby").is_some());
}

#[test]
fn a_choice_list_in_a_radio_group_keeps_its_cards_as_rows() {
    let markup = html(rsx! {
        RadioGroup { default_value: "express", name: "delivery",
            ChoiceList { legend: "Delivery",
                RadioCard { label: "Standard", value: "standard" }
                RadioCard { label: "Express", value: "express" }
            }
        }
    });

    assert!(
        markup.contains("<legend data-slot=\"choice-list-legend\">Delivery</legend>"),
        "{markup}"
    );
    // The rows are styled as direct children of the items, so nothing may come between them.
    assert!(
        markup.contains("<div data-slot=\"choice-list-items\"><span class=\"ui-selection-card"),
        "{markup}"
    );

    let buttons = opening_tags(&markup, "button");
    let standard = tag_with(&buttons, "value", "standard");
    let express = tag_with(&buttons, "value", "express");
    assert_eq!(
        attribute(standard, "aria-checked").as_deref(),
        Some("false")
    );
    assert_eq!(attribute(express, "aria-checked").as_deref(), Some("true"));

    // The group submits the choice from outside the list.
    assert_eq!(markup.matches("<input").count(), 1);
    assert!(
        markup.ends_with(
            "</fieldset><input type=\"hidden\" name=\"delivery\" value=\"express\"/></fieldset>"
        ),
        "{markup}"
    );
}

#[test]
fn a_disabled_choice_list_disables_its_cards_and_submits_nothing() {
    let card = || {
        rsx! {
            CheckboxCard { default_checked: true, label: "Design", name: "topics", value: "design" }
        }
    };
    let own = html(rsx! {
        ChoiceList { disabled: true, legend: "Topics", {card()} }
    });
    let inherited = html(rsx! {
        CheckboxGroup { disabled: true,
            ChoiceList { legend: "Topics", {card()} }
        }
    });

    for markup in [own, inherited] {
        let buttons = opening_tags(&markup, "button");
        assert_eq!(buttons.len(), 1);
        assert!(attribute(&buttons[0], "disabled").is_some(), "{markup}");
        assert!(markup.contains("data-disabled=\"true\""));
        assert!(!markup.contains("<input"));
    }
}

#[test]
fn tag_items_name_their_remove_button_and_hide_it_unless_removable() {
    let markup = html(rsx! {
        TagGroup {
            TagGroupItem { removable: true, value: "rust", "Rust" }
            TagGroupItem { removable: true, "Unnamed" }
            TagGroupItem { value: "fixed", "Fixed" }
        }
    });

    assert!(markup.contains("<button aria-label=\"Remove rust\" data-ui-tag-remove=\"true\" type=\"button\">Remove</button>"));
    assert!(markup.contains(
        "<button aria-label=\"Remove\" data-ui-tag-remove=\"true\" type=\"button\">Remove</button>"
    ));
    assert!(markup.contains(
        "<span data-ui-tag=\"true\" data-value=\"fixed\" role=\"listitem\">Fixed</span>"
    ));
    assert_eq!(markup.matches("<button").count(), 2);
}
