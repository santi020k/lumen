//! `AmountField` formatting, parsing, and range rules, ported from lumen-core's
//! `amount-field.test.ts`, plus locale vectors generated from `Intl.NumberFormat` (ICU 76).

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

fn options(locale: &str, allow_negative: bool) -> AmountFieldOptions {
    AmountFieldOptions {
        locale: locale.to_string(),
        allow_negative,
        ..AmountFieldOptions::default()
    }
}

#[test]
fn formats_large_values_without_floating_point_rounding() {
    let draft = "9007199254740993123456789.05";
    let options = AmountFieldOptions::default();
    let formatted = options.format_draft(draft).expect("valid draft");

    assert_eq!(formatted, "9,007,199,254,740,993,123,456,789.05");
    assert_eq!(
        options.parse_draft(&formatted, true).as_deref(),
        Some(draft)
    );
    assert_eq!(amount_field_value(draft), Some(draft));
}

/// `formatLumenAmountDraft('-1234567.50', { locale, allowNegative: true })` in Node 22.
const LOCALE_VECTORS: &[(&str, &str)] = &[
    ("en-US", "-1,234,567.50"),
    ("en-IN", "-12,34,567.50"),
    ("es-CO", "-1.234.567,50"),
    ("es-MX", "-1,234,567.50"),
    ("es-419", "-1,234,567.50"),
    ("pt-BR", "-1.234.567,50"),
    ("pt-PT", "-1\u{a0}234\u{a0}567,50"),
    ("fr-FR", "-1\u{202f}234\u{202f}567,50"),
    ("fr-CA", "-1\u{a0}234\u{a0}567,50"),
    ("fr-CH", "-1'234'567,50"),
    ("de-DE", "-1.234.567,50"),
    ("de-AT", "-1\u{a0}234\u{a0}567,50"),
    ("de-CH", "-1'234'567.50"),
    ("it-IT", "-1.234.567,50"),
    ("it-CH", "-1'234'567.50"),
    ("nl-NL", "-1.234.567,50"),
    ("sv-SE", "\u{2212}1\u{a0}234\u{a0}567,50"),
    ("nb-NO", "\u{2212}1\u{a0}234\u{a0}567,50"),
    ("fi-FI", "\u{2212}1\u{a0}234\u{a0}567,50"),
    ("da-DK", "-1.234.567,50"),
    ("pl-PL", "-1\u{a0}234\u{a0}567,50"),
    ("cs-CZ", "-1\u{a0}234\u{a0}567,50"),
    ("ru-RU", "-1\u{a0}234\u{a0}567,50"),
    ("uk-UA", "-1\u{a0}234\u{a0}567,50"),
    ("tr-TR", "-1.234.567,50"),
    ("el-GR", "-1.234.567,50"),
    ("hu-HU", "-1\u{a0}234\u{a0}567,50"),
    ("ro-RO", "-1.234.567,50"),
    ("hr-HR", "\u{2212}1.234.567,50"),
    ("sl-SI", "\u{2212}1.234.567,50"),
    ("ja-JP", "-1,234,567.50"),
    ("zh-CN", "-1,234,567.50"),
    ("zh-Hant-TW", "-1,234,567.50"),
    ("ko-KR", "-1,234,567.50"),
    ("hi-IN", "-12,34,567.50"),
    (
        "bn-BD",
        "-\u{9e7}\u{9e8},\u{9e9}\u{9ea},\u{9eb}\u{9ec}\u{9ed}.\u{9eb}\u{9e6}",
    ),
    ("ar", "-1,234,567.50"),
    (
        "ar-EG",
        "-\u{661}\u{66c}\u{662}\u{663}\u{664}\u{66c}\u{665}\u{666}\u{667}\u{66b}\u{665}\u{660}",
    ),
    (
        "ar-SA",
        "-\u{661}\u{66c}\u{662}\u{663}\u{664}\u{66c}\u{665}\u{666}\u{667}\u{66b}\u{665}\u{660}",
    ),
    ("ar-AE", "-1,234,567.50"),
    ("ar-MA", "-1.234.567,50"),
    (
        "fa-IR",
        "\u{2212}\u{6f1}\u{66c}\u{6f2}\u{6f3}\u{6f4}\u{66c}\u{6f5}\u{6f6}\u{6f7}\u{66b}\u{6f5}\u{6f0}",
    ),
    ("he-IL", "-1,234,567.50"),
    ("id-ID", "-1.234.567,50"),
    ("th-TH", "-1,234,567.50"),
    ("vi-VN", "-1.234.567,50"),
    ("ca-ES", "-1.234.567,50"),
    ("et-EE", "\u{2212}1\u{a0}234\u{a0}567,50"),
    ("lt-LT", "\u{2212}1\u{a0}234\u{a0}567,50"),
    ("lv-LV", "-1\u{a0}234\u{a0}567,50"),
    ("sr-Latn-RS", "-1.234.567,50"),
    ("bg-BG", "-1\u{a0}234\u{a0}567,50"),
    ("sk-SK", "-1\u{a0}234\u{a0}567,50"),
    ("ms-MY", "-1,234,567.50"),
    ("ur-PK", "-1,234,567.50"),
];

#[test]
fn locale_table_matches_intl_and_round_trips_exact_fraction_zeroes() {
    for (locale, expected) in LOCALE_VECTORS {
        let options = options(locale, true);
        let formatted = options.format_draft("-1234567.50").expect("valid draft");

        assert_eq!(&formatted, expected, "{locale}");
        assert_eq!(
            options.parse_draft(&formatted, true).as_deref(),
            Some("-1234567.50"),
            "{locale}"
        );
    }
}

#[test]
fn preserves_clearing_and_intermediate_drafts_without_a_submittable_amount() {
    let options = options("en-US", true);

    for draft in ["", "-", "1.", "-0."] {
        assert_eq!(options.format_draft(draft).as_deref(), Ok(draft));
        assert_eq!(amount_field_value(draft), None);
    }

    assert_eq!(
        AmountFieldOptions::default()
            .parse_draft(".5", true)
            .as_deref(),
        Some("0.5")
    );
}

#[test]
fn rejects_unsupported_or_ambiguous_pastes() {
    let options = AmountFieldOptions::default();
    let long = "9".repeat(10_000);

    for source in [
        "1,23",
        "1e3",
        "$ 12",
        "12abc",
        "1.234",
        "--12",
        "-12",
        long.as_str(),
    ] {
        assert_eq!(options.parse_draft(source, true), None, "{source}");
    }

    for (locale, source) in [
        ("en-US", "1.2,3"),
        ("en-US", "1.2,,3"),
        ("es-CO", "1,2.3"),
        ("es-CO", "1,2..3"),
    ] {
        assert_eq!(
            AmountFieldOptions {
                locale: locale.to_string(),
                ..AmountFieldOptions::default()
            }
            .parse_draft(source, true),
            None,
            "{locale} {source}"
        );
    }
}

#[test]
fn permits_temporary_group_disruption_and_never_truncates_precision() {
    let options = AmountFieldOptions::default();

    assert_eq!(options.parse_draft("1,23", false).as_deref(), Some("123"));
    assert_eq!(
        AmountFieldOptions {
            fraction_digits: 0,
            ..AmountFieldOptions::default()
        }
        .parse_draft("1.2", true),
        None
    );
    assert_eq!(
        AmountFieldOptions {
            fraction_digits: 21,
            ..AmountFieldOptions::default()
        }
        .format_draft("1"),
        Err(AmountFieldError::FractionDigits)
    );
    assert_eq!(options.format_draft("1.234"), Err(AmountFieldError::Draft));
}

#[test]
fn invalid_locale_tags_use_english_presentation() {
    let options = options("en_US", false);

    assert_eq!(options.format_draft("1234.50").as_deref(), Ok("1,234.50"));
    assert_eq!(
        options.parse_draft("1,234.50", true).as_deref(),
        Some("1234.50")
    );
}

#[test]
fn parses_native_negative_amounts_in_rtl_locales_and_ascii_minus_in_swedish() {
    // `new Intl.NumberFormat(locale).format(-1234.45)` in Node 22.
    for (locale, formatted) in [
        (
            "ar-EG",
            "\u{61c}-\u{661}\u{66c}\u{662}\u{663}\u{664}\u{66b}\u{664}\u{665}",
        ),
        (
            "ar-SA",
            "\u{61c}-\u{661}\u{66c}\u{662}\u{663}\u{664}\u{66b}\u{664}\u{665}",
        ),
        (
            "fa-IR",
            "\u{200e}\u{2212}\u{6f1}\u{66c}\u{6f2}\u{6f3}\u{6f4}\u{66b}\u{6f4}\u{6f5}",
        ),
        ("he-IL", "\u{200e}-1,234.45"),
    ] {
        assert_eq!(
            options(locale, true)
                .parse_draft(formatted, true)
                .as_deref(),
            Some("-1234.45"),
            "{locale}"
        );
    }

    let swedish = options("sv-SE", true);

    assert_eq!(
        swedish.parse_draft("-1\u{a0}234", true).as_deref(),
        Some("-1234")
    );
    assert_eq!(
        swedish.parse_draft("-1\u{a0}234,50", true).as_deref(),
        Some("-1234.50")
    );
    assert_eq!(
        options("ar-EG", false).parse_draft(
            "\u{61c}-\u{661}\u{66c}\u{662}\u{663}\u{664}\u{66b}\u{664}\u{665}",
            true
        ),
        None
    );
    assert_eq!(
        options("ar-EG", true).parse_draft("\u{61c}-\u{661}\u{66c}\u{662}\u{663}", true),
        None
    );
    assert_eq!(
        options("ar-EG", true).parse_draft(
            "\u{61c}-\u{661}\u{66c}\u{662}\u{663}\u{664}\u{66b}\u{664}\u{66c}\u{665}",
            true
        ),
        None
    );
}

#[test]
fn adversarial_lengths_are_rejected_in_linear_time() {
    let options = options("en-US", true);
    let grouped = "1,".repeat(50_000);
    let digits = "9".repeat(100_000);
    let mixed = format!("-{}.{}", "0".repeat(60_000), "5".repeat(60_000));

    for source in [grouped.as_str(), digits.as_str(), mixed.as_str()] {
        assert_eq!(options.parse_draft(source, true), None);
        assert_eq!(options.parse_draft(source, false), None);
        assert_eq!(options.format_draft(source), Err(AmountFieldError::Draft));
        assert_eq!(amount_field_value(source), None);
    }

    let at_limit = "9".repeat(1024);

    assert_eq!(amount_field_value(&at_limit), Some(at_limit.as_str()));
    assert!(options.parse_draft(&at_limit, false).is_some());
}

#[test]
fn compares_exact_decimal_strings_for_range_state() {
    use AmountFieldRangeState::{RangeOverflow, RangeUnderflow};

    assert_eq!(
        amount_field_range_state(Some("10"), Some("10"), Some("10.00")),
        Ok(None)
    );
    assert_eq!(
        amount_field_range_state(Some("9.99"), Some("10"), None),
        Ok(Some(RangeUnderflow))
    );
    assert_eq!(
        amount_field_range_state(Some("-0"), Some("0"), None),
        Ok(None)
    );
    assert_eq!(
        amount_field_range_state(Some("-2"), Some("-1.5"), None),
        Ok(Some(RangeUnderflow))
    );
    assert_eq!(
        amount_field_range_state(Some("-1"), Some("-1.5"), Some("-0.5")),
        Ok(None)
    );
    assert_eq!(
        amount_field_range_state(Some("9007199254740993"), None, Some("9007199254740992")),
        Ok(Some(RangeOverflow))
    );
    assert_eq!(
        amount_field_range_state(Some("00012.10"), None, Some("12.1")),
        Ok(None)
    );
    assert_eq!(amount_field_range_state(None, Some("1"), None), Ok(None));
    assert_eq!(
        amount_field_range_state(Some("1."), Some("5"), None),
        Ok(None)
    );
    assert_eq!(
        amount_field_range_state(Some("1"), Some(""), None),
        Ok(None)
    );

    for bound in ["abc", "1e3", "1.", ".5", "1,000"] {
        assert_eq!(
            amount_field_range_state(Some("1"), Some(bound), None),
            Err(AmountFieldError::Bound),
            "{bound}"
        );
        assert_eq!(
            amount_field_range_state(Some("1"), None, Some(bound)),
            Err(AmountFieldError::Bound),
            "{bound}"
        );
    }
}

#[test]
fn change_details_carry_the_complete_value_only() {
    assert_eq!(
        AmountFieldChange::new("12.5"),
        AmountFieldChange {
            draft: "12.5".to_string(),
            value: Some("12.5".to_string())
        }
    );
    assert_eq!(AmountFieldChange::new("12.").value, None);
}

#[test]
fn invalid_controlled_drafts_render_unformatted_without_a_submitted_value() {
    let html = dioxus_ssr::render_element(rsx! {
        AmountField { aria_label: "Amount", name: "amount", value: "12,5" }
    });
    let inputs = opening_tags(&html, "input");

    assert_eq!(attribute(&inputs[0], "value").as_deref(), Some("12,5"));
    assert_eq!(attribute(&inputs[1], "name").as_deref(), Some("amount"));
    assert_eq!(attribute(&inputs[1], "value").as_deref(), Some(""));
}

#[test]
fn excess_fraction_digits_count_as_twenty() {
    let html = dioxus_ssr::render_element(rsx! {
        AmountField { aria_label: "Rate", default_value: "1234.123456789012345678901", fraction_digits: 40 }
    });
    let inputs = opening_tags(&html, "input");

    // 21 fraction digits exceed the 20-digit maximum, so the draft renders unformatted and is
    // still submitted, because it is a complete decimal.
    assert!(html.contains("fraction-digits=\"40\""), "{html}");
    assert_eq!(
        attribute(&inputs[0], "value").as_deref(),
        Some("1234.123456789012345678901")
    );

    let html = dioxus_ssr::render_element(rsx! {
        AmountField { aria_label: "Rate", default_value: "1234.5", fraction_digits: 40 }
    });

    assert_eq!(
        attribute(&opening_tags(&html, "input")[0], "value").as_deref(),
        Some("1,234.5")
    );
}
