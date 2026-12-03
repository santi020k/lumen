//! `FormattedDate` and `FormattedNumber`.
//!
//! Number formatting uses Unicode ICU/CLDR data on every renderer, including Dioxus Native,
//! without a JavaScript runtime. The default English contract retains its existing rounding.

use dioxus::prelude::*;

use super::number_format::{
    FORMATTED_NUMBER_FALLBACK, FormattedDateStyle, FormattedDateTimeStyle,
    FormattedNumberCurrencyDisplay, FormattedNumberCurrencyName, FormattedNumberFormat,
    FormattedNumberNotation, FormattedNumberSignDisplay, FormattedNumberUnitDisplay,
    FormattedNumberValue, NumberFormatOptions, format_lumen_date, format_lumen_number,
};
use crate::class::compose;

/// Props for [`FormattedDate`].
#[derive(Props, Clone, PartialEq)]
pub struct FormattedDateProps {
    /// Machine-readable date for the `datetime` attribute, such as `2026-12-01` or
    /// `2026-12-01T09:30:00Z`.
    #[props(into)]
    pub date_time: Option<String>,
    /// Formats `date_time` in English and renders it instead of `children`.
    pub date_style: Option<FormattedDateStyle>,
    /// Adds the time of day to the formatted text, in UTC.
    pub time_style: Option<FormattedDateTimeStyle>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<time>` or global attribute.
    #[props(extends = GlobalAttributes, extends = time)]
    pub attributes: Vec<Attribute>,
    /// The visible date text. Rendered when no style is set, or when `date_time` does not parse.
    pub children: Element,
}

/// A `<time>` element for display dates.
///
/// Pass the text as children, like lumen-react, or set `date_style` and `time_style` to format
/// `date_time` without `Intl`: the output matches
/// `Intl.DateTimeFormat('en-US', { dateStyle, timeStyle, timeZone: 'UTC' })`.
#[component]
pub fn FormattedDate(props: FormattedDateProps) -> Element {
    let class = compose([Some("ui-formatted-date"), props.class.as_deref()]);
    let formatted = (props.date_style.is_some() || props.time_style.is_some())
        .then(|| {
            props
                .date_time
                .as_deref()
                .and_then(|value| format_lumen_date(value, props.date_style, props.time_style))
        })
        .flatten();

    rsx! {
        time { class, datetime: props.date_time.clone(), ..props.attributes,
            if let Some(text) = formatted {
                {text}
            } else {
                {props.children}
            }
        }
    }
}

/// Props for [`FormattedNumber`].
#[derive(Props, Clone, PartialEq)]
pub struct FormattedNumberProps {
    /// The number, or a plain decimal string such as `"1234.5"` or `"2e3"`.
    #[props(into)]
    pub value: FormattedNumberValue,
    /// Number style.
    #[props(default)]
    pub format: FormattedNumberFormat,
    /// ISO 4217 code such as `USD`. Required by [`FormattedNumberFormat::Currency`].
    #[props(into)]
    pub currency: Option<String>,
    /// How the currency is shown.
    #[props(default)]
    pub currency_display: FormattedNumberCurrencyDisplay,
    /// When the full currency name is read to assistive technology.
    #[props(default)]
    pub currency_name: FormattedNumberCurrencyName,
    /// A sanctioned unit such as `kilobyte` or `kilometer-per-hour`. Required by
    /// [`FormattedNumberFormat::Unit`].
    #[props(into)]
    pub unit: Option<String>,
    /// How the unit is shown.
    #[props(default)]
    pub unit_display: FormattedNumberUnitDisplay,
    /// Standard, scientific, engineering, or compact notation.
    #[props(default)]
    pub notation: FormattedNumberNotation,
    /// When to show the sign.
    #[props(default)]
    pub sign_display: FormattedNumberSignDisplay,
    /// Minimum fraction digits, clamped to 0 through 20.
    pub minimum_fraction_digits: Option<f64>,
    /// Maximum fraction digits, clamped to 0 through 20 and never below the minimum.
    pub maximum_fraction_digits: Option<f64>,
    /// BCP 47 locale, including a Unicode numbering-system extension. Defaults to English;
    /// malformed or unsupported language tags also use English.
    #[props(into)]
    pub locale: Option<String>,
    /// Text shown when `value` is not a finite number.
    #[props(default = FORMATTED_NUMBER_FALLBACK.to_string(), into)]
    pub fallback: String,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other global attribute.
    #[props(extends = GlobalAttributes)]
    pub attributes: Vec<Attribute>,
}

/// A display-only number. Renders `<data value>` with the machine-readable number; compact
/// numbers, units, and ambiguous currency symbols add a screen-reader-only long reading, such as
/// "1.2 thousand US dollars" for a visible "$1.2K".
#[component]
pub fn FormattedNumber(props: FormattedNumberProps) -> Element {
    let options = NumberFormatOptions {
        format: props.format,
        notation: props.notation,
        sign_display: props.sign_display,
        currency: props.currency.clone(),
        currency_display: props.currency_display,
        currency_name: props.currency_name,
        unit: props.unit.clone(),
        unit_display: props.unit_display,
        locale: props.locale.clone(),
        minimum_fraction_digits: props.minimum_fraction_digits,
        maximum_fraction_digits: props.maximum_fraction_digits,
    };
    let formatted = format_lumen_number(&props.value, &options, &props.fallback);
    let class = compose([Some("ui-formatted-number"), props.class.as_deref()]);
    let content = match formatted.accessible_text {
        Some(accessible) => rsx! {
            span { aria_hidden: "true", "data-slot": "formatted-number-text", {formatted.text} }
            span { class: "ui-sr-only", {accessible} }
        },
        None => rsx! {
            {formatted.text}
        },
    };

    match formatted.value {
        Some(value) if formatted.valid => rsx! {
            data { class, "data-slot": "formatted-number", value, ..props.attributes, {content} }
        },
        _ => rsx! {
            span {
                class,
                "data-invalid": "",
                "data-slot": "formatted-number",
                ..props.attributes,
                {content}
            }
        },
    }
}
