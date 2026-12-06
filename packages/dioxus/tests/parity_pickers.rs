//! Markup parity with `@santi020k/lumen-react` for the pickers: dates, color and time fields, file
//! upload, transfer, cascader, tree select, phone input, and the rich text editor frame. See
//! `tests/support/mod.rs` for the normalization rules.
//!
//! Documented deviations normalized here:
//! - Components that own their behavior mark their root with `data-ui-owner="dioxus"` where
//!   lumen-react writes `data-ui-owner="react"`; the value only tells Lumen's web runtime to leave
//!   the element alone.
//! - lumen-dioxus does not bundle flag artwork, so the phone cases pass lumen-react's own flag
//!   image (read from the fixture) through `flag_source`.
//!
//! Cases that cannot match by design (a `Transfer` with items, whose checkboxes are the
//! native-safe ARIA buttons, and the rich text editor parts that lumen-react leaves to app markup)
//! are covered in `tests/pickers_behavior.rs`.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{fixtures, normalize_generated_ids, tokenize};

const FIXTURES: &str = include_str!("fixtures/pickers.json");

type Case = (&'static str, fn() -> Element);

fn build_case(build: fn() -> Element) -> Element {
    build()
}

fn dioxus_markup(build: fn() -> Element) -> String {
    let mut dom = VirtualDom::new_with_props(build_case, build);
    dom.rebuild_in_place();

    dioxus_ssr::render(&dom)
        .replace(r#"data-ui-owner="dioxus""#, r#"data-ui-owner="react""#)
        .replace("&#38;", "&amp;")
}

#[test]
fn dioxus_markup_matches_lumen_react() {
    let fixtures = fixtures(FIXTURES);
    let cases = cases();
    let names: Vec<&str> = cases.iter().map(|(name, _)| *name).collect();

    for fixture in fixtures.keys() {
        assert!(
            names.contains(&fixture.as_str()),
            "fixture {fixture} has no Dioxus case"
        );
    }

    let mut failures = Vec::new();

    for (name, element) in cases {
        let react = fixtures.get(name).unwrap_or_else(|| {
            panic!("missing fixture {name}; run pnpm run generate:dioxus-fixtures")
        });
        let dioxus = dioxus_markup(element);

        if tokenize(&normalize_generated_ids(&dioxus)) != tokenize(&normalize_generated_ids(react))
        {
            failures.push(format!("{name}\n dioxus: {dioxus}\n  react: {react}"));
        }
    }

    assert!(
        failures.is_empty(),
        "{} parity failures:\n{}",
        failures.len(),
        failures.join("\n")
    );
}

/// The flag image lumen-react rendered for a case, so the Dioxus case can show the same artwork.
fn fixture_flag(case: &str) -> Option<String> {
    let fixtures = fixtures(FIXTURES);
    let markup = fixtures.get(case)?;
    let image = markup.find("<img")?;
    let source = markup[image..].find("src=\"")? + image + 5;
    let end = markup[source..].find('"')? + source;

    Some(markup[source..end].to_string())
}

fn flag_from(case: &'static str) -> Callback<String, Option<String>> {
    Callback::new(move |_region: String| fixture_flag(case))
}

fn countries() -> Vec<PhoneInputCountry> {
    ["US", "CO", "GB"]
        .into_iter()
        .filter_map(PhoneInputCountry::find)
        .collect()
}

fn cascader_options() -> Vec<CascaderOption> {
    vec![
        CascaderOption::new("co", "Colombia").with_children(vec![
            CascaderOption::new("bog", "Bogotá"),
            CascaderOption::new("and", "Andes")
                .with_children(vec![CascaderOption::new("med", "Medellín")]),
        ]),
        CascaderOption::new("pt", "Portugal")
            .with_children(vec![CascaderOption::new("lis", "Lisbon")]),
        CascaderOption::new("other", "Other"),
    ]
}

fn tree_data() -> Vec<TreeSelectNode> {
    vec![
        TreeSelectNode::new("design", "Design").with_children(vec![
            TreeSelectNode::new("tokens", "Tokens"),
            TreeSelectNode::new("icons", "Icons").disabled(),
        ]),
        TreeSelectNode::new("eng", "Engineering")
            .disabled()
            .with_children(vec![TreeSelectNode::new("web", "Web")]),
    ]
}

fn us_number(valid: bool) -> PhoneInputNumber {
    let us = PhoneInputCountry::find("US").expect("US is supported");

    if valid {
        PhoneInputNumber::resolve(us, "2015550123")
    } else {
        PhoneInputNumber::empty(us)
    }
}

#[allow(clippy::too_many_lines)]
fn cases() -> Vec<Case> {
    vec![
        ("calendar-bounds", || {
            rsx! { Calendar { max: "2024-03-20", min: "2024-03-05", month: "2024-03" } }
        }),
        ("calendar-default", || {
            rsx! { Calendar { default_value: "2024-03-12", name: "due" } }
        }),
        ("calendar-disabled-glass", || {
            rsx! { Calendar { class: "extra", disabled: true, glass: Glass::Subtle, month: "2024-02" } }
        }),
        ("calendar-invalid-bounds", || {
            rsx! { Calendar { max: "2024-01-01", min: "2024-02-01", month: "2024-01" } }
        }),
        ("calendar-readonly-labels", || {
            rsx! {
                Calendar {
                    labels: CalendarLabels {
                        next_month: Some("Forward".into()),
                        previous_month: Some("Back".into()),
                        ..CalendarLabels::default()
                    },
                    read_only: true,
                    value: "2024-01-31",
                }
            }
        }),
        ("cascader-default", || {
            rsx! { Cascader { name: "region", options: cascader_options() } }
        }),
        ("cascader-empty", || rsx! { Cascader {} }),
        ("cascader-id-placeholder", || {
            rsx! {
                Cascader {
                    class: "extra",
                    id: "place",
                    options: vec![CascaderOption::new("other", "Other")],
                    placeholder: "Choose",
                }
            }
        }),
        ("color-picker-class", || {
            rsx! { ColorPicker { class: "extra", name: "accent" } }
        }),
        ("color-picker-value", || {
            rsx! { ColorPicker { aria_label: "Brand", value: "#3366FF" } }
        }),
        (
            "country-flag",
            || rsx! { CountryFlag { region_code: "zz" } },
        ),
        ("country-flag-decorative", || {
            rsx! { CountryFlag { class: "extra", decorative: true, region_code: "zz" } }
        }),
        ("date-picker-disabled-format", || {
            rsx! {
                DatePicker {
                    disabled: true,
                    format_date: move |value: String| format!("Day {value}"),
                    value: "2024-05-01",
                }
            }
        }),
        ("date-picker-readonly-glass", || {
            rsx! { DatePicker { glass: Glass::Strong, id: "due", read_only: true, value: "2024-09-15" } }
        }),
        ("date-picker-value", || {
            rsx! {
                DatePicker {
                    aria_label: "Due date",
                    default_value: "2024-03-12",
                    max: "2024-03-31",
                    min: "2024-03-01",
                    name: "due",
                    required: true,
                }
            }
        }),
        ("date-range-picker", || {
            rsx! {
                DateRangePicker { class: "extra",
                    DatePicker { aria_label: "Start", default_value: "2024-03-01" }
                    DatePicker { aria_label: "End", default_value: "2024-03-09" }
                }
            }
        }),
        ("file-upload-default", || rsx! { FileUpload {} }),
        ("file-upload-hint", || {
            rsx! {
                FileUpload {
                    accept: "image/*",
                    class: "extra",
                    hint: "PNG or JPG up to 5 MB",
                    id: "avatar",
                    input_class: "custom",
                    multiple: true,
                    name: "avatar",
                    "Drop an avatar"
                }
            }
        }),
        ("phone-input-default", || {
            rsx! { PhoneInput { country_options: countries(), flag_source: flag_from("phone-input-default") } }
        }),
        ("phone-input-error-disabled", || {
            rsx! {
                PhoneInput {
                    country_options: countries(),
                    disabled: true,
                    error_message: "Required",
                    flag_source: flag_from("phone-input-error-disabled"),
                    input_aria_describedby: "hint",
                }
            }
        }),
        ("phone-input-invalid-readonly", || {
            rsx! {
                PhoneInput {
                    country_options: countries(),
                    default_value: "20155",
                    flag_source: flag_from("phone-input-invalid-readonly"),
                    read_only: true,
                    visual_size: ControlSize::Lg,
                }
            }
        }),
        ("phone-input-valid", || {
            rsx! {
                PhoneInput {
                    country_options: countries(),
                    default_country_value: "CO",
                    default_value: "3001234567",
                    flag_source: flag_from("phone-input-valid"),
                    id: "mobile",
                    name: "mobile",
                    visual_size: ControlSize::Sm,
                }
            }
        }),
        ("phone-number-empty", || {
            rsx! { PhoneNumber { flag_source: fixture_flag("phone-number-empty"), value: us_number(false) } }
        }),
        ("phone-number-link", || {
            rsx! {
                PhoneNumber {
                    flag_source: fixture_flag("phone-number-link"),
                    link: true,
                    value: us_number(true),
                }
            }
        }),
        ("rich-text-editor", || {
            rsx! { RichTextEditor { aria_label: "Notes", p { "Body" } } }
        }),
        ("rich-text-editor-glass", || {
            rsx! { RichTextEditor { class: "extra", glass: Glass::Strong } }
        }),
        ("time-field-default", || {
            rsx! { TimeField { aria_label: "Start", value: "09:30" } }
        }),
        ("time-field-step", || {
            rsx! { TimeField { class: "extra", max: "18:00", min: "08:00", step: "60" } }
        }),
        ("transfer-disabled-named", || {
            rsx! { Transfer { class: "extra", disabled: true, name: "members" } }
        }),
        ("transfer-empty", || {
            rsx! { Transfer { source_title: "People", target_title: "Team" } }
        }),
        ("transfer-empty-label", || {
            rsx! { Transfer { empty_label: "Nothing to show" } }
        }),
        ("tree-select-default", || {
            rsx! { TreeSelect { aria_label: "Team", name: "team", tree_data: tree_data() } }
        }),
        ("tree-select-disabled", || {
            rsx! { TreeSelect { disabled: true, tree_data: vec![TreeSelectNode::new("solo", "Solo")] } }
        }),
        ("tree-select-value", || {
            rsx! { TreeSelect { default_value: "tokens", placeholder: "Pick a team", tree_data: tree_data() } }
        }),
    ]
}
