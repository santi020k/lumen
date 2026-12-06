// cspell:words fract figcaption
//! Number and JSON formatting that reproduces the JavaScript output lumen-react writes into
//! markup, so SVG coordinates, labels, and data attributes match character for character.

use std::fmt::Write as _;

/// The shortest round-trip decimal digits of a finite, non-zero magnitude and its exponent `n`,
/// where the value is `0.d1d2d3… × 10^n` (ECMAScript `Number::toString` notation).
///
/// Like ECMAScript (and the shortest representation ICU rounds for `Intl.NumberFormat`), two
/// equally near candidates resolve to the one with an even last digit, so
/// `1000000000000000.25` prints as `1000000000000000.2`.
fn shortest_digits(magnitude: f64) -> (String, i32) {
    // `{:e}` prints the shortest digits that round-trip in scientific notation, but breaks exact
    // ties toward the larger candidate.
    let scientific = format!("{magnitude:e}");
    let (mantissa, exponent) = scientific
        .split_once('e')
        .unwrap_or((scientific.as_str(), "0"));
    let digits: String = mantissa.chars().filter(char::is_ascii_digit).collect();
    let point = exponent.parse::<i32>().unwrap_or(0) + 1;

    match even_tie_neighbor(magnitude, &digits, point) {
        Some(even) => (even, point),
        None => (digits, point),
    }
}

/// The candidate one unit away in the last digit of `digits` when the value sits exactly halfway
/// between it and `digits`, has an even last digit, and also round-trips. Rust keeps the odd
/// candidate of such a tie; ECMAScript `Number::toString` picks the even one.
fn even_tie_neighbor(magnitude: f64, digits: &str, point: i32) -> Option<String> {
    let bytes = digits.as_bytes();
    let last = *bytes.last()?;

    if (last - b'0').is_multiple_of(2) {
        return None;
    }

    // The odd last digit's neighbors are even; `9 + 1` would carry into a shorter candidate,
    // which the shortest representation already ruled out.
    let neighbors = [Some(last - 1), (last < b'9').then_some(last + 1)];

    neighbors.into_iter().flatten().find_map(|neighbor| {
        let lower = last.min(neighbor);
        let mut midpoint = bytes.to_vec();

        *midpoint.last_mut()? = lower;
        midpoint.push(b'5');

        if !is_exact_decimal(magnitude, &midpoint, point) {
            return None;
        }

        let mut candidate = bytes.to_vec();
        *candidate.last_mut()? = neighbor;
        let candidate = String::from_utf8(candidate).ok()?;
        let round_trips = format!("0.{candidate}e{point}")
            .parse::<f64>()
            .is_ok_and(|parsed| parsed.to_bits() == magnitude.to_bits());

        round_trips.then(|| candidate.trim_end_matches('0').to_string())
    })
}

/// Whether a positive, finite `magnitude` equals the decimal `0.digits × 10^point` exactly.
///
/// The decimal is `M × 10^e` for an integer `M` of at most 18 digits, and the double is
/// `X × 2^q` with `X < 2^53`. Both sides are compared as an odd integer times a power of two in
/// `u128`, which holds every case that can be equal: a larger power of five than the guards below
/// would make one odd part exceed the other.
fn is_exact_decimal(magnitude: f64, digits: &[u8], point: i32) -> bool {
    const MANTISSA_BITS: u64 = (1 << 52) - 1;

    if digits.len() > 18 || !magnitude.is_finite() || magnitude <= 0.0 {
        return false;
    }

    let decimal = digits
        .iter()
        .fold(0_u128, |total, digit| total * 10 + u128::from(digit - b'0'));
    let Ok(length) = i32::try_from(digits.len()) else {
        return false;
    };
    let decimal_exponent = point - length;
    let bits = magnitude.to_bits();
    let biased = i32::try_from((bits >> 52) & 0x7ff).unwrap_or(0);
    let (binary, binary_exponent) = if biased == 0 {
        (u128::from(bits & MANTISSA_BITS), -1074)
    } else {
        (
            u128::from((bits & MANTISSA_BITS) | (1 << 52)),
            biased - 1075,
        )
    };
    let normalize = |value: u128, exponent: i32| {
        let zeros = value.trailing_zeros();

        (value >> zeros, exponent + i32::try_from(zeros).unwrap_or(0))
    };

    if decimal == 0 || binary == 0 {
        return false;
    }

    // `5^23 > 2^53 > X` and `5^26 > 10^18 > M` bound the powers of five that can still match.
    if let Ok(power) = u32::try_from(decimal_exponent) {
        power <= 22
            && normalize(decimal * 5_u128.pow(power), decimal_exponent)
                == normalize(binary, binary_exponent)
    } else {
        let power = decimal_exponent.unsigned_abs();

        power <= 25
            && normalize(binary * 5_u128.pow(power), binary_exponent)
                == normalize(decimal, decimal_exponent)
    }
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

/// The first `fraction_digits + 1` significant ASCII digits of `magnitude`, correctly rounded, and
/// the decimal exponent of the first digit.
fn scientific_digits(magnitude: f64, fraction_digits: usize) -> (Vec<u8>, i32) {
    let text = format!("{magnitude:.fraction_digits$e}");
    let (mantissa, exponent) = text.split_once('e').unwrap_or((text.as_str(), "0"));

    (
        mantissa.bytes().filter(u8::is_ascii_digit).collect(),
        exponent.parse::<i32>().unwrap_or(0),
    )
}

/// The `precision` significant ASCII digits of `|value|` (`value.toPrecision(precision)` in
/// JavaScript: the exact binary value rounded with ties away from zero) and the decimal exponent
/// of the first digit. `value` must be finite and non-zero, and `precision` positive.
fn precision_digits(value: f64, precision: usize) -> (Vec<u8>, i32) {
    let magnitude = value.abs();
    // Rounded to three more digits, the result is within half a unit of its last digit, so the
    // digit after `precision` decides the rounding exactly unless those three digits are `500`:
    // then the exact rest may sit just below, at, or just above the halfway point.
    let (mut digits, mut exponent) = scientific_digits(magnitude, precision + 2);

    if digits.get(precision..) == Some(b"500".as_slice()) {
        // The exact decimal expansion: an f64 never needs more than 767 significant digits.
        (digits, exponent) = scientific_digits(magnitude, 800);
    }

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
/// with ties away from zero. Zero, including `-0`, becomes `+0`, like the `"0"` text JavaScript
/// parses back.
pub(crate) fn js_round_to_precision(value: f64, precision: usize) -> f64 {
    if value == 0.0 {
        return 0.0;
    }

    if !value.is_finite() || precision == 0 {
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

/// The digits a value-axis tick needs, read from one `toPrecision(15)` expansion.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct TickDigits {
    /// `chartTickDecimals` in lumen-core: fraction digits, from 0 to 20.
    pub(crate) decimals: usize,
    /// `chartTickSignificantDigits` in lumen-core: significant digits, from 1 to 21.
    pub(crate) significant: usize,
}

/// The fraction and significant digits a tick needs; zero and non-finite values need none.
pub(crate) fn tick_digits(value: f64) -> TickDigits {
    if !value.is_finite() || value == 0.0 {
        return TickDigits {
            decimals: 0,
            significant: 1,
        };
    }

    let (whole, fraction, exponent) = tick_mantissa(value);
    let length = i64::try_from(fraction.len()).unwrap_or(i64::MAX);
    let digits = format!("{whole}{fraction}");

    TickDigits {
        decimals: usize::try_from((length - i64::from(exponent)).clamp(0, 20)).unwrap_or(0),
        significant: digits
            .trim_start_matches('0')
            .trim_end_matches('0')
            .len()
            .clamp(1, 21),
    }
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
        tick_digits,
    };

    /// Bit-exact equality, so `-0` and `+0` (and every last ulp) are told apart.
    fn same(actual: f64, expected: f64) -> bool {
        actual.to_bits() == expected.to_bits()
    }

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
        // Expected values are `Number(x.toPrecision(p))` in Node.
        assert!(same(
            js_round_to_precision(0.300_000_000_000_000_04, 12),
            0.3
        ));
        assert!(same(
            js_round_to_precision(19.999_999_999_999_996, 12),
            20.0
        ));
        assert!(same(
            js_round_to_precision(1_234_567_890_123.5, 13),
            1_234_567_890_124.0
        ));
        assert!(js_round_to_precision(f64::NAN, 12).is_nan());
        assert!(same(js_round_to_precision(-0.1, 12), -0.1));
    }

    #[test]
    fn precision_rounding_breaks_exact_ties_away_from_zero() {
        // `10000000000000.25` is exactly halfway at 15 digits, so its three guard digits read
        // `500` and the exact expansion decides: JavaScript rounds the tie away from zero.
        assert!(same(
            js_round_to_precision(10_000_000_000_000.25, 15),
            10_000_000_000_000.3
        ));
        assert!(same(
            js_round_to_precision(-10_000_000_000_000.25, 15),
            -10_000_000_000_000.3
        ));
        assert!(same(
            js_round_to_precision(100_000_000_000_000.5, 15),
            100_000_000_000_001.0
        ));
        // Guard digits that round to `500` from either side of the halfway point.
        assert!(same(
            js_round_to_precision(100_000_000_000.021_5, 15),
            100_000_000_000.021
        ));
        assert!(same(
            js_round_to_precision(1_000_000_000_000.005, 15),
            1_000_000_000_000.01
        ));
    }

    #[test]
    fn precision_rounding_turns_negative_zero_into_zero() {
        // `Number((-0).toPrecision(12))` reads back the text `"0.00000000000"`, which is `+0`.
        assert!(same(js_round_to_precision(-0.0, 12), 0.0));
        assert!(same(js_round_to_precision(0.0, 15), 0.0));
    }

    #[test]
    fn math_round_rounds_halves_up_and_keeps_negative_zero() {
        assert!(same(js_math_round(2.5), 3.0));
        assert!(same(js_math_round(-2.5), -2.0));
        assert!(same(js_math_round(0.499_999_999_999_999_94), 0.0));
        assert!(same(js_math_round(-0.3), -0.0));
        assert!(same(js_math_round(-0.5), -0.0));
        assert!(same(
            js_math_round(4_503_599_627_370_495.5),
            4_503_599_627_370_496.0
        ));
        assert!(same(js_math_round(-4.5), -4.0));
        assert!(js_math_round(f64::NAN).is_nan());
    }

    #[test]
    fn tick_digits_follow_to_precision() {
        let digits = |value: f64| {
            let digits = tick_digits(value);

            (digits.decimals, digits.significant)
        };

        assert_eq!(digits(0.25), (2, 2));
        assert_eq!(digits(1_500.0), (0, 2));
        assert_eq!(digits(1e-7), (7, 1));
        assert_eq!(digits(1.5e-7), (8, 2));
        assert_eq!(digits(0.1 + 0.2), (1, 1));
        assert_eq!(digits(-12_500.5), (1, 6));
        assert_eq!(digits(0.05), (2, 1));
        assert_eq!(digits(1_250_000.0), (0, 3));
        assert_eq!(digits(1e20), (0, 1));
        assert_eq!(digits(123_456_789_012_345_680.0), (0, 15));
        assert_eq!(digits(f64::NAN), (0, 1));
        assert_eq!(digits(0.0), (0, 1));
    }

    #[test]
    fn exact_ties_print_the_even_shortest_digits() {
        // Expected strings are `String(x)` and `Intl.NumberFormat('en-US', …)` in Node. Each value
        // sits exactly halfway between two shortest candidates, and JavaScript keeps the even one.
        // The values are built as sums because the spacing near 1e15 is 1/8, so every sum is
        // exact, while a literal such as `1000000000000000.25` reads as its shortest form.
        let quarter_past = 1e15 + 0.25;

        assert_eq!(js_number(quarter_past), "1000000000000000.2");
        assert_eq!(js_number(-quarter_past), "-1000000000000000.2");
        assert_eq!(js_number(1e15 + 1.25), "1000000000000001.2");
        assert_eq!(js_number(1e15 + 0.75), "1000000000000000.8");
        assert_eq!(js_number(1e15 + 3.75), "1000000000000003.8");
        // Not a tie: the shortest digits are exact.
        assert_eq!(js_number(2_251_799_813_685_248.5), "2251799813685248.5");
        assert_eq!(
            format_grouped_number(quarter_past, 20),
            "1,000,000,000,000,000.2"
        );
        assert_eq!(
            format_grouped_number(1e15 + 1.25, 1),
            "1,000,000,000,000,001.2"
        );
        assert_eq!(
            format_compact_number(quarter_past, 17),
            "1000.0000000000002T"
        );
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
