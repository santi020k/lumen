// cspell:words fract figcaption
//! Number and JSON formatting that reproduces the JavaScript output lumen-react writes into
//! markup, so SVG coordinates, labels, and data attributes match character for character.

use std::fmt::Write as _;

/// The shortest round-trip decimal digits of a finite, non-zero magnitude and its exponent `n`,
/// where the value is `0.d1d2d3… × 10^n` (ECMAScript `Number::toString` notation).
fn shortest_digits(magnitude: f64) -> (String, i32) {
    // `{:e}` prints the shortest digits that round-trip, like ECMAScript, in scientific notation.
    let scientific = format!("{magnitude:e}");
    let (mantissa, exponent) = scientific
        .split_once('e')
        .unwrap_or((scientific.as_str(), "0"));
    let digits: String = mantissa.chars().filter(char::is_ascii_digit).collect();
    let exponent = exponent.parse::<i32>().unwrap_or(0);

    (digits, exponent + 1)
}

/// `a === b` for JavaScript numbers: exact equality, where `-0 === 0` and `NaN !== NaN`.
pub(crate) fn js_equals(a: f64, b: f64) -> bool {
    a.partial_cmp(&b) == Some(std::cmp::Ordering::Equal)
}

/// `String(value)` in JavaScript.
pub(crate) fn js_number(value: f64) -> String {
    if value.is_nan() {
        return "NaN".to_string();
    }

    if value.is_infinite() {
        return if value > 0.0 { "Infinity" } else { "-Infinity" }.to_string();
    }

    if value == 0.0 {
        return "0".to_string();
    }

    let sign = if value < 0.0 { "-" } else { "" };
    let (digits, n) = shortest_digits(value.abs());
    let k = i32::try_from(digits.len()).unwrap_or(i32::MAX);
    let mut out = String::from(sign);

    if k <= n && n <= 21 {
        out.push_str(&digits);
        out.extend(std::iter::repeat_n(
            '0',
            usize::try_from(n - k).unwrap_or(0),
        ));
    } else if 0 < n && n <= 21 {
        let split = usize::try_from(n).unwrap_or(0);
        out.push_str(&digits[..split]);
        out.push('.');
        out.push_str(&digits[split..]);
    } else if -6 < n && n <= 0 {
        out.push_str("0.");
        out.extend(std::iter::repeat_n('0', usize::try_from(-n).unwrap_or(0)));
        out.push_str(&digits);
    } else {
        out.push_str(&digits[..1]);

        if digits.len() > 1 {
            out.push('.');
            out.push_str(&digits[1..]);
        }

        let exponent = n - 1;
        let _ = write!(
            out,
            "e{}{}",
            if exponent >= 0 { "+" } else { "-" },
            exponent.abs()
        );
    }

    out
}

/// `value.toFixed(digits)` in JavaScript: exact rounding with ties away from zero.
pub(crate) fn js_to_fixed(value: f64, digits: usize) -> String {
    if value.is_nan() {
        return "NaN".to_string();
    }

    if value.abs() >= 1e21 || value.is_infinite() {
        return js_number(value);
    }

    // `-0` and tiny negatives that round to zero keep JavaScript's sign rules: `x < 0` decides.
    let sign = if value < 0.0 { "-" } else { "" };
    let magnitude = value.abs();
    let digits_i32 = i32::try_from(digits).unwrap_or(i32::MAX);

    // A tie (the exact value is halfway between two outputs) happens only when the value is an odd
    // multiple of 2^-(digits + 1). Rust rounds ties to even; JavaScript picks the larger magnitude.
    let doubled = magnitude * 2f64.powi(digits_i32 + 1);
    let is_tie =
        doubled.fract() == 0.0 && doubled < 9.0e15 && js_equals(doubled.rem_euclid(2.0), 1.0);

    if is_tie {
        let scaled = magnitude * 10f64.powi(digits_i32);

        if scaled < 9.0e15 {
            // `scaled` is exactly `integer + 0.5`, so `ceil` picks the larger neighbor.
            #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
            let rounded = scaled.ceil() as u64;
            let text = format!("{rounded:0width$}", width = digits + 1);
            let split = text.len() - digits;
            let mut out = String::from(sign);
            out.push_str(&text[..split]);

            if digits > 0 {
                out.push('.');
                out.push_str(&text[split..]);
            }

            return out;
        }
    }

    format!("{sign}{magnitude:.digits$}")
}

/// `Math.round(value)` in JavaScript: halves round toward positive infinity, and values in
/// `-0.5..0` round to `-0`.
pub(crate) fn js_math_round(value: f64) -> f64 {
    if !value.is_finite() {
        return value;
    }

    let floor = value.floor();
    // `value - floor` is exact below 2^52, and zero above it, where every value is an integer.
    let rounded = if value - floor >= 0.5 {
        floor + 1.0
    } else {
        floor
    };

    if rounded == 0.0 && value.is_sign_negative() {
        -0.0
    } else {
        rounded
    }
}

/// The `precision` significant ASCII digits of `|value|` (`value.toPrecision(precision)` in
/// JavaScript: the exact binary value rounded with ties away from zero) and the decimal exponent
/// of the first digit. `value` must be finite and non-zero, and `precision` positive.
fn precision_digits(value: f64, precision: usize) -> (Vec<u8>, i32) {
    // Exact decimal expansion: an f64 never needs more than 767 significant digits.
    let exact = format!("{:.800e}", value.abs());
    let (mantissa, exponent) = exact.split_once('e').unwrap_or((exact.as_str(), "0"));
    let digits: Vec<u8> = mantissa.bytes().filter(u8::is_ascii_digit).collect();
    let mut exponent = exponent.parse::<i32>().unwrap_or(0);
    let mut kept: Vec<u8> = digits.iter().copied().take(precision).collect();

    kept.resize(precision, b'0');

    // Ties pick the larger magnitude, so any rest starting at 5 rounds up.
    if digits.get(precision).is_some_and(|digit| *digit >= b'5') {
        let mut index = kept.len();
        let mut carry = true;

        while carry && index > 0 {
            index -= 1;

            if kept[index] == b'9' {
                kept[index] = b'0';
            } else {
                kept[index] += 1;
                carry = false;
            }
        }

        if carry {
            kept.insert(0, b'1');
            kept.pop();
            exponent += 1;
        }
    }

    (kept, exponent)
}

/// `Number(value.toPrecision(precision))` in JavaScript: rounds to `precision` significant digits
/// with ties away from zero.
pub(crate) fn js_round_to_precision(value: f64, precision: usize) -> f64 {
    if !value.is_finite() || value == 0.0 || precision == 0 {
        return value;
    }

    let (kept, exponent) = precision_digits(value, precision);
    let text = format!(
        "{}{}.{}e{exponent}",
        if value < 0.0 { "-" } else { "" },
        char::from(kept[0]),
        String::from_utf8_lossy(&kept[1..])
    );

    text.parse::<f64>().unwrap_or(value)
}

/// `chartTickMantissa` in lumen-core: the whole and fraction digits of
/// `Math.abs(value).toPrecision(15)`, with trailing fraction zeros removed, and its exponent
/// (zero unless JavaScript switches to exponential notation).
fn tick_mantissa(value: f64) -> (String, String, i32) {
    const PRECISION: usize = 15;
    let (digits, exponent) = precision_digits(value, PRECISION);
    let text = |bytes: &[u8]| String::from_utf8_lossy(bytes).into_owned();
    let (whole, fraction, shown_exponent) =
        if exponent < -6 || exponent >= i32::try_from(PRECISION).unwrap_or(i32::MAX) {
            (text(&digits[..1]), text(&digits[1..]), exponent)
        } else if exponent >= 0 {
            let split = usize::try_from(exponent + 1).unwrap_or(1);

            (text(&digits[..split]), text(&digits[split..]), 0)
        } else {
            let zeros = usize::try_from(-(exponent + 1)).unwrap_or(0);
            let mut fraction = "0".repeat(zeros);
            fraction.push_str(&text(&digits));

            ("0".to_string(), fraction, 0)
        };

    (
        whole,
        fraction.trim_end_matches('0').to_string(),
        shown_exponent,
    )
}

/// `chartTickDecimals` in lumen-core: the fraction digits a tick needs, from 0 to 20.
pub(crate) fn tick_decimals(value: f64) -> usize {
    if !value.is_finite() || value == 0.0 {
        return 0;
    }

    let (_, fraction, exponent) = tick_mantissa(value);
    let length = i64::try_from(fraction.len()).unwrap_or(i64::MAX);

    usize::try_from((length - i64::from(exponent)).clamp(0, 20)).unwrap_or(0)
}

/// `chartTickSignificantDigits` in lumen-core: the significant digits a tick needs, from 1 to 21.
pub(crate) fn tick_significant_digits(value: f64) -> usize {
    if !value.is_finite() || value == 0.0 {
        return 1;
    }

    let (whole, fraction, _) = tick_mantissa(value);
    let digits = format!("{whole}{fraction}");

    digits
        .trim_start_matches('0')
        .trim_end_matches('0')
        .len()
        .clamp(1, 21)
}

/// Rounds the decimal `0.d₁d₂… × 10^point` half away from zero (ICU's `halfExpand`), keeping
/// `keep` digits after the decimal point; a negative `keep` rounds to tens, hundreds, and so on.
/// Returns the kept digits without trailing zeros (empty for zero) and the new `point`.
fn round_decimal(digits: &[u8], point: i32, keep: i32) -> (Vec<u8>, i32) {
    let Ok(length) = usize::try_from(point.saturating_add(keep)) else {
        return (Vec::new(), point);
    };

    if length >= digits.len() {
        let mut kept = digits.to_vec();

        while kept.last() == Some(&b'0') {
            kept.pop();
        }

        return (kept, point);
    }

    let mut kept = digits[..length].to_vec();
    let mut point = point;

    if digits[length] >= b'5' {
        let mut index = kept.len();
        let mut carry = true;

        while carry && index > 0 {
            index -= 1;

            if kept[index] == b'9' {
                kept[index] = b'0';
            } else {
                kept[index] += 1;
                carry = false;
            }
        }

        if carry {
            kept.insert(0, b'1');
            point += 1;
        }
    }

    while kept.last() == Some(&b'0') {
        kept.pop();
    }

    (kept, point)
}

/// The integer and fraction digits of `0.digits × 10^point`, without padding.
fn fixed_parts(digits: &[u8], point: i32) -> (String, String) {
    if digits.is_empty() {
        return ("0".to_string(), String::new());
    }

    let text = |bytes: &[u8]| String::from_utf8_lossy(bytes).into_owned();

    match usize::try_from(point) {
        Ok(0) | Err(_) => {
            let zeros = usize::try_from(-point).unwrap_or(0);
            let mut fraction = "0".repeat(zeros);
            fraction.push_str(&text(digits));

            ("0".to_string(), fraction)
        }
        Ok(split) if split >= digits.len() => {
            let mut integer = text(digits);
            integer.push_str(&"0".repeat(split - digits.len()));

            (integer, String::new())
        }
        Ok(split) => (text(&digits[..split]), text(&digits[split..])),
    }
}

/// Groups an integer's digits by thousands with `,` once it has at least `minimum` digits.
fn group_digits(integer: &str, minimum: usize) -> String {
    if integer.len() < minimum {
        return integer.to_string();
    }

    let mut grouped = String::with_capacity(integer.len() + integer.len() / 3);

    for (position, character) in integer.chars().enumerate() {
        if position > 0 && (integer.len() - position).is_multiple_of(3) {
            grouped.push(',');
        }

        grouped.push(character);
    }

    grouped
}

/// `Intl` text for values without digits, or `None` for a finite value. `-0` keeps its sign.
fn intl_special(value: f64) -> Option<String> {
    if value.is_nan() {
        return Some("NaN".to_string());
    }

    if value.is_infinite() {
        return Some(if value > 0.0 { "∞" } else { "-∞" }.to_string());
    }

    (value == 0.0).then(|| if value.is_sign_negative() { "-0" } else { "0" }.to_string())
}

/// `new Intl.NumberFormat('en-US', { maximumFractionDigits }).format(value)`: grouped standard
/// notation, rounding the shortest decimal representation half away from zero, as ICU does.
pub(crate) fn format_grouped_number(value: f64, maximum_fraction_digits: usize) -> String {
    if let Some(text) = intl_special(value) {
        return text;
    }

    let sign = if value.is_sign_negative() { "-" } else { "" };
    let (digits, point) = shortest_digits(value.abs());
    let keep = i32::try_from(maximum_fraction_digits).unwrap_or(i32::MAX);
    let (rounded, point) = round_decimal(digits.as_bytes(), point, keep);
    let (integer, fraction) = fixed_parts(&rounded, point);
    let integer = group_digits(&integer, 4);

    if fraction.is_empty() {
        format!("{sign}{integer}")
    } else {
        format!("{sign}{integer}.{fraction}")
    }
}

/// `new Intl.NumberFormat('en-US', { maximumSignificantDigits, notation: 'compact' })
/// .format(value)`: the value rounded to significant digits, then shown in thousands (`K`),
/// millions (`M`), billions (`B`), or trillions (`T`), with grouping from five integer digits.
pub(crate) fn format_compact_number(value: f64, maximum_significant_digits: usize) -> String {
    if let Some(text) = intl_special(value) {
        return text;
    }

    let sign = if value.is_sign_negative() { "-" } else { "" };
    let (digits, point) = shortest_digits(value.abs());
    let significant = i32::try_from(maximum_significant_digits.max(1)).unwrap_or(i32::MAX);
    let (rounded, point) =
        round_decimal(digits.as_bytes(), point, significant.saturating_sub(point));
    // The magnitude comes from the rounded value, so 999,950 at three digits becomes `1M`.
    let (power, suffix) = match point - 1 {
        ..3 => (0, ""),
        3..6 => (3, "K"),
        6..9 => (6, "M"),
        9..12 => (9, "B"),
        _ => (12, "T"),
    };
    let (integer, fraction) = fixed_parts(&rounded, point - power);
    let integer = group_digits(&integer, 5);

    if fraction.is_empty() {
        format!("{sign}{integer}{suffix}")
    } else {
        format!("{sign}{integer}.{fraction}{suffix}")
    }
}

/// `JSON.stringify(text)` in JavaScript.
pub(crate) fn json_string(text: &str) -> String {
    let mut out = String::with_capacity(text.len() + 2);
    out.push('"');

    for character in text.chars() {
        match character {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\u{8}' => out.push_str("\\b"),
            '\u{c}' => out.push_str("\\f"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            control if u32::from(control) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", u32::from(control));
            }
            other => out.push(other),
        }
    }

    out.push('"');
    out
}

/// `JSON.stringify(value)` for a number: non-finite numbers become `null`.
pub(crate) fn json_number(value: f64) -> String {
    if value.is_finite() {
        js_number(value)
    } else {
        "null".to_string()
    }
}

/// `new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits }).format(ratio)`,
/// with `maximumFractionDigits` set to 1 below 1% and 0 otherwise, like lumen-react's pie shares.
pub(crate) fn format_chart_percentage(ratio: f64) -> String {
    if ratio.is_nan() {
        return "NaN%".to_string();
    }

    if ratio.is_infinite() {
        return if ratio > 0.0 { "∞%" } else { "-∞%" }.to_string();
    }

    if ratio == 0.0 {
        return "0%".to_string();
    }

    let fraction_len = usize::from(ratio < 0.01);
    // Intl rounds the shortest decimal representation, scaled by 100, half away from zero.
    let (digits, n) = shortest_digits(ratio.abs());
    let point = n + 2;
    let mut all: Vec<u8> = Vec::new();
    let mut integer_len = usize::try_from(point).unwrap_or(0);

    if point <= 0 {
        all.extend(std::iter::repeat_n(
            b'0',
            usize::try_from(-point).unwrap_or(0),
        ));
    }

    all.extend(digits.bytes());

    while all.len() < integer_len {
        all.push(b'0');
    }

    let keep = integer_len + fraction_len;
    let next = all.get(keep).copied();
    all.truncate(keep);

    while all.len() < keep {
        all.push(b'0');
    }

    if next.is_some_and(|digit| digit >= b'5') {
        let mut position = all.len();
        let mut carry = true;

        while carry && position > 0 {
            position -= 1;

            if all[position] == b'9' {
                all[position] = b'0';
            } else {
                all[position] += 1;
                carry = false;
            }
        }

        if carry {
            all.insert(0, b'1');
            integer_len += 1;
        }
    }

    let integer: String = all[..integer_len]
        .iter()
        .map(|byte| char::from(*byte))
        .collect();
    let fraction: String = all[integer_len..]
        .iter()
        .map(|byte| char::from(*byte))
        .collect();
    let integer = integer.trim_start_matches('0');
    let integer = if integer.is_empty() { "0" } else { integer };
    let fraction = fraction.trim_end_matches('0');
    let mut grouped = String::new();

    for (position, character) in integer.chars().enumerate() {
        if position > 0 && (integer.len() - position).is_multiple_of(3) {
            grouped.push(',');
        }

        grouped.push(character);
    }

    let body = if fraction.is_empty() {
        grouped
    } else {
        format!("{grouped}.{fraction}")
    };
    let is_zero = body
        .chars()
        .all(|character| matches!(character, '0' | '.' | ','));

    format!("{}{body}%", if ratio < 0.0 && !is_zero { "-" } else { "" })
}

/// A CSS percentage from a ratio, like `${ratio * 100}%` in JavaScript.
pub(crate) fn css_percent(ratio: f64) -> String {
    format!("{}%", js_number(ratio * 100.0))
}

#[cfg(test)]
mod tests {
    use super::{
        css_percent, format_chart_percentage, format_compact_number, format_grouped_number,
        js_math_round, js_number, js_round_to_precision, js_to_fixed, json_number, json_string,
        tick_decimals, tick_significant_digits,
    };

    #[test]
    fn numbers_print_like_javascript() {
        assert_eq!(js_number(0.0), "0");
        assert_eq!(js_number(-0.0), "0");
        assert_eq!(js_number(1.0), "1");
        assert_eq!(js_number(-12.5), "-12.5");
        assert_eq!(js_number(0.1 + 0.2), "0.30000000000000004");
        assert_eq!(js_number(123_456.0), "123456");
        assert_eq!(js_number(1e21), "1e+21");
        assert_eq!(js_number(1.5e21), "1.5e+21");
        assert_eq!(js_number(1e20), "100000000000000000000");
        assert_eq!(js_number(1e-6), "0.000001");
        assert_eq!(js_number(1e-7), "1e-7");
        assert_eq!(js_number(-2.5e-8), "-2.5e-8");
        assert_eq!(js_number(5e-324), "5e-324");
        assert_eq!(js_number(f64::MAX), "1.7976931348623157e+308");
        assert_eq!(js_number(f64::NAN), "NaN");
        assert_eq!(js_number(f64::INFINITY), "Infinity");
        assert_eq!(js_number(f64::NEG_INFINITY), "-Infinity");
    }

    #[test]
    fn to_fixed_rounds_ties_away_from_zero() {
        assert_eq!(js_to_fixed(0.0625, 3), "0.063");
        assert_eq!(js_to_fixed(12.0625, 3), "12.063");
        assert_eq!(js_to_fixed(-0.0625, 3), "-0.063");
        assert_eq!(js_to_fixed(0.1875, 3), "0.188");
        assert_eq!(js_to_fixed(1.0005, 3), "1.000");
        assert_eq!(js_to_fixed(2.5, 0), "3");
        assert_eq!(js_to_fixed(0.25, 1), "0.3");
        assert_eq!(js_to_fixed(-0.0, 3), "0.000");
        assert_eq!(js_to_fixed(-0.0001, 3), "-0.000");
        assert_eq!(js_to_fixed(123.4567, 3), "123.457");
        assert_eq!(js_to_fixed(1e21, 3), "1e+21");
        assert_eq!(js_to_fixed(f64::NAN, 3), "NaN");
        assert_eq!(js_to_fixed(f64::INFINITY, 3), "Infinity");
    }

    #[test]
    fn precision_rounding_matches_to_precision() {
        assert!((js_round_to_precision(0.300_000_000_000_000_04, 12) - 0.3).abs() < f64::EPSILON);
        assert!((js_round_to_precision(19.999_999_999_999_996, 12) - 20.0).abs() < f64::EPSILON);
        assert!((js_round_to_precision(1_234_567_890_123.5, 13) - 1_234_567_890_124.0).abs() < 0.5);
        assert!(js_round_to_precision(f64::NAN, 12).is_nan());
        assert!((js_round_to_precision(-0.1, 12) + 0.1).abs() < f64::EPSILON);
    }

    #[test]
    fn math_round_rounds_halves_up_and_keeps_negative_zero() {
        assert!((js_math_round(2.5) - 3.0).abs() < f64::EPSILON);
        assert!((js_math_round(-2.5) + 2.0).abs() < f64::EPSILON);
        assert!(js_math_round(0.499_999_999_999_999_94).abs() < f64::EPSILON);
        assert!(js_math_round(-0.3).is_sign_negative() && js_math_round(-0.3) == 0.0);
        assert!(js_math_round(-0.5).is_sign_negative() && js_math_round(-0.5) == 0.0);
        assert!((js_math_round(4_503_599_627_370_495.5) - 4_503_599_627_370_496.0).abs() < 1.0);
        assert!(js_math_round(f64::NAN).is_nan());
    }

    #[test]
    fn tick_digits_follow_to_precision() {
        assert_eq!(tick_decimals(0.25), 2);
        assert_eq!(tick_decimals(1_500.0), 0);
        assert_eq!(tick_decimals(1e-7), 7);
        assert_eq!(tick_decimals(1.5e-7), 8);
        assert_eq!(tick_decimals(0.1 + 0.2), 1);
        assert_eq!(tick_decimals(-12_500.5), 1);
        assert_eq!(tick_decimals(1e20), 0);
        assert_eq!(tick_decimals(f64::NAN), 0);
        assert_eq!(tick_significant_digits(1_500.0), 2);
        assert_eq!(tick_significant_digits(0.25), 2);
        assert_eq!(tick_significant_digits(0.05), 1);
        assert_eq!(tick_significant_digits(1_250_000.0), 3);
        assert_eq!(tick_significant_digits(1e20), 1);
        assert_eq!(tick_significant_digits(123_456_789_012_345_680.0), 15);
        assert_eq!(tick_significant_digits(0.0), 1);
    }

    #[test]
    fn grouped_numbers_follow_intl_en_us() {
        assert_eq!(format_grouped_number(1.005, 2), "1.01");
        assert_eq!(format_grouped_number(2.5, 0), "3");
        assert_eq!(format_grouped_number(-2.5, 0), "-3");
        assert_eq!(format_grouped_number(-0.4, 0), "-0");
        assert_eq!(format_grouped_number(-0.0, 0), "-0");
        assert_eq!(format_grouped_number(1_234_567.891, 2), "1,234,567.89");
        assert_eq!(format_grouped_number(0.0006, 2), "0");
        assert_eq!(format_grouped_number(0.006, 2), "0.01");
        assert_eq!(format_grouped_number(999.995, 2), "1,000");
        assert_eq!(format_grouped_number(12_500.5, 1), "12,500.5");
        assert_eq!(
            format_grouped_number(1e21, 0),
            "1,000,000,000,000,000,000,000"
        );
        assert_eq!(format_grouped_number(f64::NAN, 0), "NaN");
        assert_eq!(format_grouped_number(f64::NEG_INFINITY, 0), "-∞");
    }

    #[test]
    fn compact_numbers_follow_intl_en_us() {
        assert_eq!(format_compact_number(1_500.0, 2), "1.5K");
        assert_eq!(format_compact_number(1_050.0, 2), "1.1K");
        assert_eq!(format_compact_number(-1_500.0, 2), "-1.5K");
        assert_eq!(format_compact_number(999.5, 3), "1K");
        assert_eq!(format_compact_number(0.25, 2), "0.25");
        assert_eq!(format_compact_number(1e15, 1), "1000T");
        assert_eq!(format_compact_number(1e21, 1), "1,000,000,000T");
        assert_eq!(format_compact_number(12_345_678.0, 8), "12.345678M");
        assert_eq!(format_compact_number(99_999.0, 1), "100K");
        assert_eq!(format_compact_number(950.0, 1), "1K");
        assert_eq!(format_compact_number(2.5e9, 2), "2.5B");
        assert_eq!(format_compact_number(7.5e12, 2), "7.5T");
        assert_eq!(format_compact_number(123.0, 3), "123");
        assert_eq!(format_compact_number(0.0, 1), "0");
        assert_eq!(format_compact_number(f64::INFINITY, 1), "∞");
    }

    #[test]
    fn json_matches_javascript() {
        assert_eq!(json_string("a\"b\\c\n\u{1}"), "\"a\\\"b\\\\c\\n\\u0001\"");
        assert_eq!(json_string("Café ✓"), "\"Café ✓\"");
        assert_eq!(json_number(f64::NAN), "null");
        assert_eq!(json_number(2.5), "2.5");
    }

    #[test]
    fn percentages_follow_intl_en_us() {
        assert_eq!(format_chart_percentage(0.0), "0%");
        assert_eq!(format_chart_percentage(0.5), "50%");
        assert_eq!(format_chart_percentage(0.125), "13%");
        assert_eq!(format_chart_percentage(0.285), "29%");
        assert_eq!(format_chart_percentage(1.0 / 3.0), "33%");
        assert_eq!(format_chart_percentage(0.005), "0.5%");
        assert_eq!(format_chart_percentage(0.0001), "0%");
        assert_eq!(format_chart_percentage(0.000_99), "0.1%");
        assert_eq!(format_chart_percentage(1.0), "100%");
        assert_eq!(format_chart_percentage(12.345), "1,235%");
    }

    #[test]
    fn css_percent_uses_javascript_numbers() {
        assert_eq!(css_percent(0.5), "50%");
        assert_eq!(css_percent(0.07), "7.000000000000001%");
    }
}
