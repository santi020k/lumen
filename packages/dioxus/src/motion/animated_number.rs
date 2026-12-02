//! A number that counts up when it scrolls into view.
// cspell:words onvisible subtags

use std::time::Duration;

use dioxus::core::Task;
use dioxus::prelude::*;

use super::shared::{MotionDuration, use_motion_support};
use crate::class::compose;
use crate::time::sleep;

/// Separators and grouping of one locale, a small table in place of `Intl.NumberFormat`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct NumberSymbols {
    group: &'static str,
    decimal: &'static str,
    minus: &'static str,
    /// Digits the integer part needs before it is grouped at all, beyond the first group.
    min_grouping: usize,
    /// Indian grouping: the last three digits, then pairs.
    indian: bool,
}

const EN: NumberSymbols = NumberSymbols {
    group: ",",
    decimal: ".",
    minus: "-",
    min_grouping: 1,
    indian: false,
};

const fn symbols(group: &'static str, decimal: &'static str) -> NumberSymbols {
    NumberSymbols {
        group,
        decimal,
        minus: "-",
        min_grouping: 1,
        indian: false,
    }
}

const NBSP: &str = "\u{a0}";

/// Picks the separators for a BCP 47 locale. Unknown or missing locales use en-US, the default
/// of lumen-react's server rendering.
fn number_symbols(locale: Option<&str>) -> NumberSymbols {
    let Some(locale) = locale else {
        return EN;
    };
    let lower = locale.trim().to_ascii_lowercase();
    let mut subtags = lower.split(['-', '_']);
    let language = subtags.next().unwrap_or_default();
    let region = subtags
        .find(|tag| tag.len() == 2 || (tag.len() == 3 && tag.chars().all(|c| c.is_ascii_digit())))
        .unwrap_or_default();
    let american_spanish = language == "es" && matches!(region, "mx" | "us");

    match (language, region) {
        ("en", "in") | ("hi", _) => NumberSymbols { indian: true, ..EN },
        ("de", "at") | ("fr", "ca") | ("ru" | "uk" | "cs" | "sk", _) => symbols(NBSP, ","),
        ("de", "ch" | "li") => symbols("'", "."),
        ("pt", "pt") | ("pl" | "hu" | "bg", _) => NumberSymbols {
            min_grouping: 2,
            ..symbols(NBSP, ",")
        },
        // Spanish in Mexico and the United States groups like en-US.
        ("es" | "it", _) if !american_spanish => NumberSymbols {
            min_grouping: 2,
            ..symbols(".", ",")
        },
        ("de" | "nl" | "pt" | "id" | "da" | "tr" | "el" | "ro" | "vi", _) => symbols(".", ","),
        ("fr", "ch") => symbols("'", ","),
        ("fr", _) => symbols("\u{202f}", ","),
        ("sv" | "fi" | "nb" | "no", _) => NumberSymbols {
            minus: "\u{2212}",
            ..symbols(NBSP, ",")
        },
        ("he" | "ar", _) => NumberSymbols {
            minus: "\u{200e}-",
            ..EN
        },
        _ => EN,
    }
}

/// Rounds a plain decimal string half away from zero, the way `Intl.NumberFormat` rounds the
/// shortest decimal form of a number. Returns integer and fraction digits.
fn round_decimal(digits: &str, decimals: usize) -> (Vec<u8>, Vec<u8>) {
    let (integer, fraction) = digits.split_once('.').unwrap_or((digits, ""));
    let mut integer: Vec<u8> = integer.bytes().map(|byte| byte - b'0').collect();
    let mut fraction: Vec<u8> = fraction.bytes().map(|byte| byte - b'0').collect();
    let round_up = fraction.get(decimals).is_some_and(|digit| *digit >= 5);

    fraction.resize(decimals, 0);

    if round_up {
        let mut carry = true;

        for digit in fraction.iter_mut().rev().chain(integer.iter_mut().rev()) {
            if *digit == 9 {
                *digit = 0;
            } else {
                *digit += 1;
                carry = false;
                break;
            }
        }

        if carry {
            integer.insert(0, 1);
        }
    }

    (integer, fraction)
}

fn group_integer(digits: &[u8], symbols: NumberSymbols) -> String {
    let text: String = digits
        .iter()
        .map(|digit| char::from(b'0' + digit))
        .collect();
    let length = digits.len();

    if length < 4 + symbols.min_grouping - 1 {
        return text;
    }

    let mut groups = Vec::new();
    let mut end = length;
    let mut size = 3;

    while end > size {
        groups.push(&text[end - size..end]);
        end -= size;

        if symbols.indian {
            size = 2;
        }
    }

    groups.push(&text[..end]);
    groups.reverse();
    groups.join(symbols.group)
}

/// Formats a number with exactly `decimals` fraction digits (clamped to 0..=20), like
/// `Intl.NumberFormat(locale, { minimumFractionDigits, maximumFractionDigits })`.
pub(crate) fn format_number(value: f64, decimals: u32, locale: Option<&str>) -> String {
    let symbols = number_symbols(locale);
    let sign = if value.is_sign_negative() && !value.is_nan() {
        symbols.minus
    } else {
        ""
    };

    if value.is_nan() {
        return "NaN".to_string();
    }

    if value.is_infinite() {
        return format!("{sign}\u{221e}");
    }

    let decimals = usize::try_from(decimals.min(20)).unwrap_or(20);
    let (integer, fraction) = round_decimal(&format!("{}", value.abs()), decimals);
    let mut out = format!("{sign}{}", group_integer(&integer, symbols));

    if decimals > 0 {
        out.push_str(symbols.decimal);
        out.extend(fraction.iter().map(|digit| char::from(b'0' + digit)));
    }

    out
}

/// Ease-out cubic, like lumen-react's counter.
fn ease_out(progress: f64) -> f64 {
    1.0 - (1.0 - progress).powi(3)
}

const FRAME: Duration = Duration::from_millis(16);

/// The bits of `number` with every `NaN` alike, so a dependency check sees an unchanged `NaN` as
/// unchanged, like React's `Object.is`. The number itself still shows as given (`NaN`, `∞`), as
/// `Intl.NumberFormat` shows it in lumen-react.
fn dependency_bits(number: f64) -> u64 {
    if number.is_nan() {
        f64::NAN.to_bits()
    } else {
        number.to_bits()
    }
}

/// Counts from `from` to `to` over `duration`, one step per frame, then settles on the exact value.
fn count_up(
    mut display: Signal<Option<f64>>,
    mut task: CopyValue<Option<Task>>,
    mut pending: CopyValue<bool>,
    (from, to): (f64, f64),
    duration: MotionDuration,
) {
    pending.set(false);

    if let Some(previous) = task.write().take() {
        previous.cancel();
    }

    let frames = u32::try_from(duration.milliseconds() / 16)
        .unwrap_or(1)
        .max(1);
    let handle = spawn(async move {
        for frame in 1..=frames {
            sleep(FRAME).await;
            let eased = ease_out(f64::from(frame) / f64::from(frames));
            display.set(Some(from + (to - from) * eased));
        }

        display.set(None);
    });

    task.set(Some(handle));
}

/// Props for [`AnimatedNumber`].
#[derive(Props, Clone, PartialEq)]
pub struct AnimatedNumberProps {
    /// The final value.
    #[props(into)]
    pub value: f64,
    /// Fraction digits, clamped to 0..=20.
    #[props(default)]
    pub decimals: u32,
    /// Count length; uses the token's default milliseconds.
    #[props(default)]
    pub duration: MotionDuration,
    /// The value the count starts from.
    #[props(default, into)]
    pub from: f64,
    /// BCP 47 locale for separators, such as `de-DE`. Defaults to en-US.
    #[props(into)]
    pub locale: Option<String>,
    /// Text before the number, such as a currency symbol.
    #[props(default, into)]
    pub prefix: String,
    /// Text after the number, such as a unit.
    #[props(default, into)]
    pub suffix: String,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// A number that counts from `from` to `value` when it scrolls into view. Assistive technology
/// reads the final value once.
///
/// The first render shows the final value. On the web and desktop it resets to `from` after mount
/// and counts up on its first `onvisible` event; under reduced motion, and on Dioxus Native, which
/// has no visibility events, it keeps the final value, like lumen-react without
/// `IntersectionObserver`.
#[component]
pub fn AnimatedNumber(props: AnimatedNumberProps) -> Element {
    let support = use_motion_support();
    let mut display = use_signal(|| None::<f64>);
    let mut in_view = use_hook(|| CopyValue::new(false));
    let mut pending = use_hook(|| CopyValue::new(false));
    let mut task = use_hook(|| CopyValue::new(None::<Task>));
    let animates = support().observes();
    let value = props.value;
    let from = props.from;
    let duration = props.duration;
    let value_bits = dependency_bits(value);
    let from_bits = dependency_bits(from);

    // The numbers go in as bits: `use_reactive!` compares with `!=`, and `NaN != NaN` would re-run
    // the effect, and so re-render, forever.
    use_effect(use_reactive!(|value_bits,
                              from_bits,
                              duration,
                              animates| {
        let value = f64::from_bits(value_bits);
        let from = f64::from_bits(from_bits);

        if let Some(previous) = task.write().take() {
            previous.cancel();
        }

        if !animates {
            pending.set(false);
            display.set(None);
            return;
        }

        display.set(Some(from));
        pending.set(true);

        if *in_view.peek() {
            count_up(display, task, pending, (from, value), duration);
        }
    }));

    let format = |number: f64| {
        format!(
            "{}{}{}",
            props.prefix,
            format_number(number, props.decimals, props.locale.as_deref()),
            props.suffix
        )
    };
    let final_text = format(value);
    let shown = display().map_or_else(|| final_text.clone(), format);
    let duration_class = duration.class();
    let class = compose([
        Some("ui-animated-number"),
        Some(duration_class.as_str()),
        props.class.as_deref(),
    ]);

    rsx! {
        span {
            class,
            "data-ui-animated-number": "true",
            onvisible: move |event| {
                let visible = event.is_intersecting().unwrap_or(false);
                in_view.set(visible);

                if visible && *pending.peek() {
                    count_up(display, task, pending, (from, value), duration);
                }
            },
            ..props.attributes,
            span { aria_hidden: "true", "data-ui-animated-number-output": "true", {shown} }
            span { class: "ui-sr-only", {final_text} }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{dependency_bits, ease_out, format_number};

    #[test]
    fn dependency_bits_treat_every_nan_as_unchanged() {
        assert_eq!(dependency_bits(f64::NAN), dependency_bits(-f64::NAN));
        assert_eq!(
            dependency_bits(f64::NAN),
            dependency_bits(f64::from_bits(0x7ff8_0000_0000_0001))
        );
        assert!(f64::from_bits(dependency_bits(f64::NAN)).is_nan());
        assert_eq!(
            f64::from_bits(dependency_bits(12.5)).to_bits(),
            12.5_f64.to_bits()
        );
        // Like `Object.is`, the two zeros differ.
        assert_ne!(dependency_bits(0.0), dependency_bits(-0.0));
    }

    #[test]
    fn default_locale_matches_intl_en_us() {
        assert_eq!(format_number(1_234_567.125, 2, None), "1,234,567.13");
        assert_eq!(format_number(2.5, 0, None), "3");
        assert_eq!(format_number(-2.5, 0, None), "-3");
        assert_eq!(format_number(1.005, 2, None), "1.01");
        assert_eq!(format_number(999.999, 2, None), "1,000.00");
        assert_eq!(format_number(0.1, 20, None), "0.10000000000000000000");
        assert_eq!(format_number(42.0, 0, None), "42");
        assert_eq!(format_number(7.0, 3, None), "7.000");
    }

    #[test]
    fn signs_and_special_values_match_intl() {
        assert_eq!(format_number(-0.0, 0, None), "-0");
        assert_eq!(format_number(-0.4, 0, None), "-0");
        assert_eq!(format_number(f64::NAN, 2, None), "NaN");
        assert_eq!(format_number(f64::INFINITY, 0, None), "\u{221e}");
        assert_eq!(format_number(f64::NEG_INFINITY, 0, None), "-\u{221e}");
        assert_eq!(
            format_number(1e21, 0, None),
            "1,000,000,000,000,000,000,000"
        );
    }

    #[test]
    fn locales_use_their_separators() {
        assert_eq!(format_number(1_234_567.5, 2, Some("de-DE")), "1.234.567,50");
        assert_eq!(
            format_number(1_234_567.5, 2, Some("fr-FR")),
            "1\u{202f}234\u{202f}567,50"
        );
        assert_eq!(format_number(1234.0, 0, Some("es-ES")), "1234");
        assert_eq!(format_number(12345.0, 0, Some("es")), "12.345");
        assert_eq!(format_number(12_345_678.0, 0, Some("en-IN")), "1,23,45,678");
        assert_eq!(format_number(1_234_567.5, 2, Some("de-CH")), "1'234'567.50");
        assert_eq!(format_number(-1.0, 0, Some("sv")), "\u{2212}1");
        assert_eq!(format_number(1234.0, 0, Some("EN_us")), "1,234");
        assert_eq!(format_number(1234.0, 0, Some("not a locale")), "1,234");
    }

    #[test]
    fn decimals_clamp_to_twenty() {
        assert_eq!(format_number(1.0, 99, None).len(), "1.".len() + 20);
    }

    #[test]
    fn easing_reaches_both_ends() {
        assert!(ease_out(0.0).abs() < f64::EPSILON);
        assert!((ease_out(1.0) - 1.0).abs() < f64::EPSILON);
        assert!(ease_out(0.5) > 0.5);
    }

    #[test]
    fn long_locales_parse_linearly() {
        let locale = "-".repeat(100_000);
        assert_eq!(format_number(1234.0, 0, Some(&locale)), "1,234");
    }
}
