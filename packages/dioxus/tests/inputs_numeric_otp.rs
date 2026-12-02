//! `InputOTP` sanitizing, strict numeric normalization, and rendered states.

// cspell:words FEFF

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

#[test]
fn numeric_codes_keep_ascii_digits_and_cut_to_length() {
    let numeric = |value: &str, length: usize| {
        input_otp_sanitize(value, length, InputOTPInputMode::Numeric, "[0-9]*")
    };

    assert_eq!(numeric("65 43-21 99", 6), "654321");
    assert_eq!(numeric("12a3", 4), "123");
    assert_eq!(numeric("\u{661}\u{662}34", 6), "34");
    assert_eq!(numeric("9876 55", 4), "9876");
    assert_eq!(numeric("", 6), "");
    // The default pattern alone also keeps digits, whatever the input mode.
    assert_eq!(
        input_otp_sanitize("a1 b2", 6, InputOTPInputMode::Text, "[0-9]*"),
        "12"
    );
}

#[test]
fn text_codes_drop_javascript_white_space() {
    let text = |value: &str| input_otp_sanitize(value, 8, InputOTPInputMode::Text, "[A-Z0-9]*");

    assert_eq!(text("AB 12 cd"), "AB12cd");
    assert_eq!(text("A\u{a0}B\u{FEFF}C\u{3000}D\tE\nF"), "ABCDEF");
    assert_eq!(text("ABCDEFGHIJ"), "ABCDEFGH");
}

#[test]
fn sanitizing_adversarial_input_stays_linear() {
    let long = "1a ".repeat(100_000);

    assert_eq!(
        input_otp_sanitize(&long, 6, InputOTPInputMode::Numeric, "[0-9]*"),
        "111111"
    );
}

#[test]
fn strict_numeric_normalization_matches_lumen_core() {
    assert_eq!(
        input_otp_normalize_numeric("\u{661}\u{662}\u{663}-\u{ff14}\u{ff15}\u{ff16}", 6),
        Ok(Some("123456".to_string()))
    );
    assert_eq!(
        input_otp_normalize_numeric("123 456", 6),
        Ok(Some("123456".to_string()))
    );
    assert_eq!(input_otp_normalize_numeric("1234567", 6), Ok(None));
    assert_eq!(input_otp_normalize_numeric("code 123456", 6), Ok(None));
    assert_eq!(
        input_otp_normalize_numeric(&"1".repeat(100_000), 6),
        Ok(None)
    );
    assert_eq!(
        input_otp_normalize_numeric("\u{4e00}\u{4e8c}\u{4e09}", 6),
        Ok(None)
    );
    assert_eq!(
        input_otp_normalize_numeric("1", 13),
        Err(InputOTPLengthError::OutOfRange)
    );
    assert_eq!(
        input_otp_normalize_numeric("1", 0),
        Err(InputOTPLengthError::OutOfRange)
    );
}

fn render(element: Element) -> String {
    dioxus_ssr::render_element(element)
}

#[test]
fn zero_length_falls_back_to_six_segments() {
    let html = render(rsx! { InputOTP { aria_label: "Code", length: 0 } });

    assert!(html.contains("data-ui-input-otp-length=\"6\""), "{html}");
    assert_eq!(opening_tags(&html, "button").len(), 6);
    assert_eq!(
        attribute(&opening_tags(&html, "input")[0], "maxlength").as_deref(),
        Some("6")
    );
}

#[test]
fn controlled_codes_are_sanitized_before_rendering() {
    let html = render(rsx! { InputOTP { aria_label: "Code", length: 4, value: "1-2-3-4-5" } });
    let input = &opening_tags(&html, "input")[0];

    assert_eq!(attribute(input, "value").as_deref(), Some("1234"));
    assert!(html.contains(">4</span>"), "{html}");
}

#[test]
fn only_a_true_aria_invalid_marks_the_segments_invalid() {
    let invalid = render(rsx! { InputOTP { aria_label: "Code", aria_invalid: "true" } });
    let valid = render(rsx! { InputOTP { aria_label: "Code", aria_invalid: "false" } });

    assert!(invalid.contains("data-invalid=\"true\""), "{invalid}");
    assert!(valid.contains("data-invalid=\"false\""), "{valid}");
    assert!(valid.contains("aria-invalid=\"false\""), "{valid}");
}

#[test]
fn the_real_input_owns_name_form_and_one_time_code_autofill() {
    let html = render(rsx! { InputOTP { aria_label: "Code", name: "otp", form: "login" } });
    let input = &opening_tags(&html, "input")[0];

    assert_eq!(attribute(input, "name").as_deref(), Some("otp"));
    assert_eq!(attribute(input, "form").as_deref(), Some("login"));
    assert_eq!(
        attribute(input, "autocomplete").as_deref(),
        Some("one-time-code")
    );
    assert_eq!(attribute(input, "inputmode").as_deref(), Some("numeric"));
    assert!(opening_tags(&html, "button").iter().all(|button| {
        attribute(button, "aria-hidden").as_deref() == Some("true")
            && attribute(button, "tabindex").as_deref() == Some("-1")
    }));
}
