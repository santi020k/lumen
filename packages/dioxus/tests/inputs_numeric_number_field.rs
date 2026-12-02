//! `NumberField` decimal drafts and stepping, ported from lumen-core's `native-input.test.ts`.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

fn coefficient(value: &str, locale: Option<&str>) -> (String, usize) {
    match number_field_parse_draft(value, locale) {
        NumberFieldDraft::Valid(decimal) => (decimal.coefficient(), decimal.scale()),
        other => panic!("{value} parsed as {other:?}"),
    }
}

fn options(min: Option<&str>, max: Option<&str>, step: Option<&str>) -> NumberFieldOptions {
    NumberFieldOptions {
        locale: None,
        min: min.map(str::to_string),
        max: max.map(str::to_string),
        step: step.map(str::to_string),
    }
}

fn step(
    value: &str,
    direction: NumberFieldStepDirection,
    options: &NumberFieldOptions,
) -> Option<String> {
    number_field_step_draft(value, direction, options).expect("valid configuration")
}

const UP: NumberFieldStepDirection = NumberFieldStepDirection::Up;
const DOWN: NumberFieldStepDirection = NumberFieldStepDirection::Down;

#[test]
fn preserves_empty_and_intermediate_localized_drafts() {
    assert_eq!(number_field_parse_draft("", None), NumberFieldDraft::Empty);

    for draft in ["-", ".", "-.", "12."] {
        assert_eq!(
            number_field_parse_draft(draft, None),
            NumberFieldDraft::Incomplete,
            "{draft}"
        );
    }

    assert_eq!(
        coefficient("\u{661}\u{662}\u{66b}\u{663}", Some("ar-EG")),
        ("123".to_string(), 1)
    );
    assert_eq!(coefficient("-12,3", Some("es-CO")), ("-123".to_string(), 1));
    assert_eq!(coefficient("-0.0", None), ("0".to_string(), 1));
}

#[test]
fn rejects_grouping_exponents_whitespace_malformed_and_adversarial_drafts() {
    let long = "9".repeat(100_000);

    for draft in ["1,234", "1e3", " 2", "--2", "1.2.3", long.as_str()] {
        assert_eq!(
            number_field_parse_draft(draft, None),
            NumberFieldDraft::Invalid,
            "{draft}"
        );
    }

    assert_eq!(step("12.", UP, &NumberFieldOptions::default()), None);
    assert_eq!(step(&long, UP, &NumberFieldOptions::default()), None);
}

#[test]
fn steps_exactly_beyond_floating_point_precision_and_clamps_inclusive_bounds() {
    assert_eq!(
        step("9007199254740993.1", UP, &options(None, None, Some("0.2"))).as_deref(),
        Some("9007199254740993.3")
    );
    assert_eq!(
        step(
            "0,1",
            UP,
            &NumberFieldOptions {
                locale: Some("es-CO".to_string()),
                ..options(None, None, Some("0.2"))
            }
        )
        .as_deref(),
        Some("0,3")
    );
    assert_eq!(
        step("9.9", UP, &options(None, Some("10"), Some("0.2"))).as_deref(),
        Some("10")
    );
    assert_eq!(
        step("-0.1", DOWN, &options(Some("-0.2"), None, Some("0.2"))).as_deref(),
        Some("-0.2")
    );
    assert_eq!(
        step("", UP, &options(Some("5"), None, None)).as_deref(),
        Some("6")
    );
    assert_eq!(
        step("", DOWN, &options(None, Some("-3"), None)).as_deref(),
        Some("-4")
    );
    assert_eq!(
        step("", UP, &NumberFieldOptions::default()).as_deref(),
        Some("1")
    );
    assert_eq!(
        step("0.5", DOWN, &options(None, None, Some("0.5"))).as_deref(),
        Some("0")
    );
    assert_eq!(
        step("1.25", UP, &options(None, None, Some("0.25"))).as_deref(),
        Some("1.5")
    );

    assert_eq!(
        number_field_in_bounds("10", &options(None, Some("10"), None)),
        Ok(true)
    );
    assert_eq!(
        number_field_in_bounds("10.01", &options(None, Some("10"), None)),
        Ok(false)
    );
    assert_eq!(
        number_field_in_bounds("12.", &NumberFieldOptions::default()),
        Ok(false)
    );
}

#[test]
fn rejects_invalid_configuration() {
    assert_eq!(
        number_field_step_draft("1", UP, &options(None, None, Some("0"))),
        Err(NumberFieldError::NonPositiveStep)
    );
    assert_eq!(
        number_field_step_draft("1", UP, &options(None, None, Some("-1"))),
        Err(NumberFieldError::NonPositiveStep)
    );
    assert_eq!(
        number_field_step_draft("1", UP, &options(None, None, Some("\u{661}"))),
        Err(NumberFieldError::InvalidConfiguration)
    );
    assert_eq!(
        number_field_step_draft("1", UP, &options(None, None, Some("any"))),
        Err(NumberFieldError::InvalidConfiguration)
    );
    assert_eq!(
        number_field_step_draft("1", UP, &options(Some("2"), Some("1"), None)),
        Err(NumberFieldError::MinAboveMax)
    );
    assert_eq!(
        number_field_in_bounds("1", &options(Some("1e3"), None, None)),
        Err(NumberFieldError::InvalidConfiguration)
    );
}

#[test]
fn malformed_locales_use_english_decimal_symbols() {
    for locale in ["invalid_tag", "en--US", "\u{1f4a5}"] {
        assert_eq!(
            coefficient("-12.3", Some(locale)),
            ("-123".to_string(), 1),
            "{locale}"
        );
        assert_eq!(
            number_field_parse_draft("12,3", Some(locale)),
            NumberFieldDraft::Invalid
        );
        assert_eq!(
            number_field_in_bounds(
                "1.5",
                &NumberFieldOptions {
                    locale: Some(locale.to_string()),
                    ..options(Some("1"), Some("2"), None)
                }
            ),
            Ok(true)
        );
        assert_eq!(
            step(
                "1.5",
                UP,
                &NumberFieldOptions {
                    locale: Some(locale.to_string()),
                    ..options(None, None, Some("0.2"))
                }
            )
            .as_deref(),
            Some("1.7")
        );
    }
}

#[test]
fn parses_bounds_checks_and_steps_native_negative_output_in_rtl_locales() {
    // `new Intl.NumberFormat(locale, { useGrouping: false }).format(-12.3)` in Node 22.
    for (locale, formatted) in [
        ("ar-EG", "\u{61c}-\u{661}\u{662}\u{66b}\u{663}"),
        ("ar-SA", "\u{61c}-\u{661}\u{662}\u{66b}\u{663}"),
        ("fa-IR", "\u{200e}\u{2212}\u{6f1}\u{6f2}\u{66b}\u{6f3}"),
        ("he-IL", "\u{200e}-12.3"),
    ] {
        let localized =
            |min: Option<&str>, max: Option<&str>, step: Option<&str>| NumberFieldOptions {
                locale: Some(locale.to_string()),
                ..options(min, max, step)
            };

        assert_eq!(
            coefficient(formatted, Some(locale)),
            ("-123".to_string(), 1),
            "{locale}"
        );
        assert_eq!(
            number_field_in_bounds(formatted, &localized(Some("-13"), Some("-12"), None)),
            Ok(true)
        );

        let stepped = step(formatted, UP, &localized(None, None, Some("0.2"))).expect("stepped");

        assert_eq!(
            coefficient(&stepped, Some(locale)),
            ("-121".to_string(), 1),
            "{locale}"
        );
    }
}

#[test]
fn enforces_the_raw_length_limit_including_direction_marks() {
    assert_eq!(
        number_field_parse_draft("\u{61c}", Some("ar-EG")),
        NumberFieldDraft::Invalid
    );
    assert_eq!(
        coefficient(&format!("\u{61c}{}", "1".repeat(127)), Some("ar-EG")),
        ("1".repeat(127), 0)
    );
    assert_eq!(
        number_field_parse_draft(&format!("\u{61c}{}", "1".repeat(128)), Some("ar-EG")),
        NumberFieldDraft::Invalid
    );
}

#[test]
fn decimals_display_in_plain_ascii() {
    let NumberFieldDraft::Valid(decimal) = number_field_parse_draft("-0012.50", None) else {
        panic!("expected a valid decimal");
    };

    assert_eq!(decimal.to_string(), "-12.50");
    assert!(decimal.is_negative());
}

#[test]
fn number_fields_render_lumen_react_markup_with_controlled_values() {
    let html = dioxus_ssr::render_element(rsx! {
        NumberField { aria_label: "Guests", value: "4", default_value: "1", step: "1" }
    });
    let input = &opening_tags(&html, "input")[0];

    assert_eq!(attribute(input, "type").as_deref(), Some("number"));
    assert_eq!(
        attribute(input, "class").as_deref(),
        Some("ui-input ui-number-field")
    );
    assert_eq!(attribute(input, "value").as_deref(), Some("4"));

    let html =
        dioxus_ssr::render_element(rsx! { NumberField { r#type: "text", inputmode: "decimal" } });
    let input = &opening_tags(&html, "input")[0];

    assert_eq!(attribute(input, "type").as_deref(), Some("text"));
    assert_eq!(attribute(input, "inputmode").as_deref(), Some("decimal"));
}
