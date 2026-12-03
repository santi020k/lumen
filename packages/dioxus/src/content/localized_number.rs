//! Locale-dependent rendering. Keep experimental ICU APIs inside this module; the public props
//! and the decimal rounding contract do not depend on ICU types.

use std::fmt;

use fixed_decimal::Decimal as IcuDecimal;
use icu_decimal::options::GroupingStrategy;
use icu_decimal::{CompactDecimalFormatter, DecimalFormatter};
use icu_experimental::dimension::currency::formatter::{CurrencyFormatter, CurrencyFormatterPreferences};
use icu_experimental::dimension::provider::currency::{
    essentials::CurrencyEssentialsV1, extended::CurrencyExtendedDataV1,
    fractions::{CurrencyFractions, CurrencyFractionsV1, FractionInfo},
    no_currency::CurrencyPatternsNoCurrencyV1, patterns::CurrencyPatternsDataV1,
    symbols::{CurrencyDecimalSymbolsV1, CurrencySymbolsV1},
};
use icu_locale::{Locale, LocaleCanonicalizer};
use icu_plurals::{PluralCategory, PluralOperands, PluralRules};
use icu_plurals::provider::{PluralRulesData, PluralsCardinalV1};
use icu_plurals::provider::rules::{reference::ast, runtime::ast::Rule};
use icu_provider::prelude::*;
use icu_provider::marker::DataMarkerExt;
use writeable::{Part, PartsWrite, Writeable};

use super::super::unit_locales_data::{self as data, Table, Unit};
use super::{
    CurrencyStyle, Decimal, FormattedNumberCurrencyDisplay as Display,
    FormattedNumberNotation as Notation, FormattedNumberUnitDisplay as UnitDisplay,
    Precision, Rounded, Spec, Style, UnitStyle, sign_text,
};

/// Keep the English compatibility implementation for the default locale. Locale aliases are
/// canonicalized by ICU; extensions (including numbering systems) are retained. Unknown locale
/// languages and malformed or oversized tags fall back to the documented English default.
pub(super) fn resolve_locale(requested: Option<&str>) -> Option<Locale> {
    let requested = requested?.trim();
    if requested.len() > 256 || requested.is_empty() {
        return None;
    }
    let mut locale: Locale = requested.parse().ok()?;
    LocaleCanonicalizer::new_extended().canonicalize(&mut locale);
    let tag = locale.to_string();
    if tag == "en" || tag == "en-US" || locale_data(&locale).is_none() {
        None
    } else {
        Some(locale)
    }
}

fn locale_data(locale: &Locale) -> Option<&'static data::Locale> {
    let mut id = locale.id.to_string();
    loop {
        if let Ok(index) = data::LOCALES.binary_search_by(|entry| entry.id.cmp(&id)) {
            return data::LOCALES.get(index);
        }
        let index = id.rfind('-')?;
        id.truncate(index);
    }
}

fn string(index: usize) -> Option<&'static str> {
    data::STRINGS.get(index).copied()
}

fn symbols(locale: &Locale) -> Option<&'static data::Symbols> {
    let data = locale_data(locale)?;
    let system = locale.extensions.unicode.keywords
        .get(&icu_locale::extensions::unicode::key!("nu")).map(ToString::to_string);
    let index = system.and_then(|system| data.systems.iter().find(|(id, _)| *id == system).map(|(_, index)| *index))
        .unwrap_or(data.symbols);
    data::SYMBOLS.get(index)
}

fn fixed(decimal: &Decimal, minimum: u8, sign: &str) -> Option<IcuDecimal> {
    let mut text = String::from(sign);
    decimal.write(&mut text, minimum, i32::MAX);
    text.parse().ok()
}

fn compact_formatter(locale: &Locale, spec: &Spec) -> Option<CompactDecimalFormatter> {
    let long = spec.compact_long && !matches!(
        &spec.style, Style::Currency(currency) if currency.display != Display::Name
    );
    if long {
        CompactDecimalFormatter::try_new_long(locale.into(), Default::default()).ok()
    } else {
        CompactDecimalFormatter::try_new_short(locale.into(), Default::default()).ok()
    }
}

fn round(value: &Decimal, spec: &Spec, compact: Option<&CompactDecimalFormatter>) -> Rounded {
    // Current ECMA-402 applies currency minor-unit defaults only in standard notation.
    // Keep the legacy English renderer's existing precision separately for compatibility.
    let mut precision_spec = spec.clone();
    if matches!(spec.style, Style::Currency(_)) && spec.notation != Notation::Standard {
        precision_spec.style = Style::Decimal;
    }
    let spec = &precision_spec;
    let Some(compact) = compact else { return Rounded::new(value, spec); };
    let mut decimal = value.clone();
    if matches!(spec.style, Style::Percent) {
        decimal.shift(2);
    }
    let (minimum, multiplier) = Precision::of(spec).apply_with_multiplier(&mut decimal, |magnitude| {
        let magnitude = i16::try_from(magnitude).unwrap_or(i16::MAX);
        -i32::from(compact.compact_exponent_for_magnitude(magnitude))
    });
    Rounded { decimal, minimum, multiplier }
}

fn number_text(
    rounded: &Rounded, sign: &str, spec: &Spec, locale: &Locale,
    compact: Option<&CompactDecimalFormatter>,
) -> Option<String> {
    let value = fixed(&rounded.decimal, rounded.minimum, sign)?;
    if let Some(compact) = compact {
        let exponent = u8::try_from(-rounded.multiplier).ok()?;
        return Some(compact.format_with_exponent(&value, exponent).ok()?.to_string());
    }
    let grouping = if matches!(spec.notation, Notation::Scientific | Notation::Engineering) {
        GroupingStrategy::Never
    } else {
        GroupingStrategy::Auto
    };
    let formatter = DecimalFormatter::try_new(locale.into(), grouping.into()).ok()?;
    let mut text = formatter.format(&value).write_to_string().into_owned();
    if matches!(spec.notation, Notation::Scientific | Notation::Engineering) {
        let exponent = IcuDecimal::from(-rounded.multiplier);
        text.push_str(string(symbols(locale)?.exponent)?);
        text.push_str(&formatter.format(&exponent).write_to_string());
    }
    Some(text)
}

/// Formats already-validated options without changing rounding, numeric value attributes, or
/// the accessible long reading. Failures return `None`, so the caller renders its explicit
/// fallback instead of silently presenting an English translation under a requested locale.
pub(super) fn format(value: &Decimal, negative: bool, spec: &Spec, locale: &Locale) -> Option<String> {
    let compact = if spec.notation == Notation::Compact {
        Some(compact_formatter(locale, spec)?)
    } else { None };
    let rounded = round(value, spec, compact.as_ref());
    let sign = sign_text(spec.sign_display, negative, rounded.decimal.is_zero());
    match &spec.style {
        Style::Decimal => number_text(&rounded, sign, spec, locale, compact.as_ref()),
        Style::Currency(currency) => {
            if currency.display == Display::Name {
                let number = number_text(&rounded, sign, spec, locale, compact.as_ref())?;
                return currency_name(&rounded, spec.notation, currency, locale, &number);
            }
            let number = number_text(&rounded, "", spec, locale, compact.as_ref())?;
            format_currency(&rounded, sign, currency, locale,
                (spec.notation != Notation::Standard).then_some(number.as_str()))
        }
        Style::Percent => {
            let number = number_text(&rounded, "", spec, locale, compact.as_ref())?;
            let sign_index = match sign { "-" => 1, "+" => 2, _ => 0 };
            let pattern = string(*symbols(locale)?.percent.get(sign_index)?)?;
            Some(interpolate(pattern, &[&number]))
        }
        Style::Unit(unit) => {
            if unit.percent && unit.display != UnitDisplay::Long && spec.notation != Notation::Compact {
                let number = number_text(&rounded, "", spec, locale, compact.as_ref())?;
                let sign_index = match sign { "-" => 1, "+" => 2, _ => 0 };
                return Some(interpolate(string(*symbols(locale)?.percent.get(sign_index)?)?, &[&number]));
            }
            let number = number_text(&rounded, sign, spec, locale, compact.as_ref())?;
            format_unit(&rounded, spec.notation, unit, locale, &number)
        }
    }
}

/// ICU currency formatters normally impose currency minor units. Lumen has already resolved
/// and applied explicit fraction limits, so override only that data marker with the actual
/// visible precision. All locale grammar, symbols, names, bidirectional marks, and plural rules remain ICU's.
struct CurrencyData { digits: u8 }

macro_rules! delegate_data {
    ($marker:ty, $provider:expr) => {
        impl DataProvider<$marker> for CurrencyData {
            fn load(&self, request: DataRequest) -> Result<DataResponse<$marker>, DataError> {
                DataProvider::<$marker>::load(&$provider, request)
            }
        }
    };
}
delegate_data!(CurrencyEssentialsV1, icu_experimental::provider::Baked);
delegate_data!(CurrencySymbolsV1, icu_experimental::provider::Baked);
delegate_data!(CurrencyPatternsNoCurrencyV1, icu_experimental::provider::Baked);
delegate_data!(CurrencyDecimalSymbolsV1, icu_experimental::provider::Baked);
delegate_data!(icu_decimal::provider::DecimalSymbolsV1, icu_decimal::provider::Baked);
delegate_data!(icu_decimal::provider::DecimalDigitsV1, icu_decimal::provider::Baked);

impl DataProvider<CurrencyFractionsV1> for CurrencyData {
    fn load(&self, _request: DataRequest) -> Result<DataResponse<CurrencyFractionsV1>, DataError> {
        Ok(DataResponse {
            metadata: Default::default(),
            payload: DataPayload::from_owned(CurrencyFractions {
                fractions: Default::default(),
                default: FractionInfo { digits: self.digits, ..Default::default() },
            }),
        })
    }
}

fn format_currency(
    rounded: &Rounded, sign: &str, currency: &CurrencyStyle, locale: &Locale, number: Option<&str>,
) -> Option<String> {
    let digits = u8::try_from(rounded.decimal.fraction_count(rounded.minimum)).ok()?;
    let value = fixed(&rounded.decimal, rounded.minimum, sign)?;
    let provider = CurrencyData { digits };
    let code = currency.code.parse().ok()?;
    let preferences = locale.into();
    let formatter = match currency.display {
        Display::Symbol => CurrencyFormatter::try_new_symbol_unstable(&provider, preferences, code, Default::default()),
        Display::NarrowSymbol => CurrencyFormatter::try_new_symbol_narrow_unstable(&provider, preferences, code, Default::default()),
        Display::Code => CurrencyFormatter::try_new_code_unstable(&provider, preferences, code, Default::default()),
        Display::Name => return None,
    }.ok()?;
    let formatted = formatter.format_fixed_decimal(&value);
    number.map_or_else(|| Some(formatted.to_string()), |number| replace_numeric_parts(&formatted, number))
}

/// The numeric quantity used for ICU's standard and compact grammar.
fn operands(rounded: &Rounded, notation: Notation) -> Option<PluralOperands> {
    if notation == Notation::Compact {
        let value = fixed(&rounded.decimal, rounded.minimum, "")?;
        return Some(PluralOperands::from_significand_and_exponent(
            &value.absolute, u8::try_from(-rounded.multiplier).ok()?,
        ));
    }
    let mut decimal = rounded.decimal.clone();
    decimal.shift(-rounded.multiplier);
    let minimum = if rounded.multiplier == 0 { rounded.minimum } else { 0 };
    Some((&fixed(&decimal, minimum, "")?.absolute).into())
}

/// ICU4X's compact operands cannot represent a negative scientific exponent and cap visible
/// fractions at 18. Evaluate its own CLDR rules for scientific/engineering quantities without
/// that narrowing. ICU4C (and Intl) reads categories in lexical order, which matters when a
/// negative exponent satisfies `many` as well as `one` in languages such as French.
/// See ICU's number_decimalquantity.cpp::getPluralOperand and plurrule.cpp::RuleChain::select.
fn scientific_category(rounded: &Rounded, locale: &Locale) -> Option<PluralCategory> {
    let preferences: icu_plurals::PluralRulesPreferences = locale.into();
    let locale = PluralsCardinalV1::make_locale(preferences.locale_preferences);
    let data = DataProvider::<PluralsCardinalV1>::load(&icu_plurals::provider::Baked,
        DataRequest { id: DataIdentifierBorrowed::for_locale(&locale), ..Default::default() },
    ).ok()?;
    let data = data.payload.get();
    let exponent = -rounded.multiplier;
    let mut decimal = rounded.decimal.clone();
    decimal.shift(exponent);
    let visible = (rounded.decimal.fraction_count(rounded.minimum) - exponent).max(0);
    for (rule, category) in [
        (&data.few, PluralCategory::Few), (&data.many, PluralCategory::Many),
        (&data.one, PluralCategory::One), (&data.two, PluralCategory::Two),
        (&data.zero, PluralCategory::Zero),
    ] {
        let Some(rule) = rule else { continue; };
        let rule = ast::Rule::from(rule);
        if rule.condition.0.iter().any(|condition| condition.0.iter().all(|relation| {
            scientific_relation(relation, &decimal, visible, exponent)
        })) {
            return Some(category);
        }
    }
    Some(PluralCategory::Other)
}

fn scientific_relation(relation: &ast::Relation, decimal: &Decimal, visible: i32, exponent: i32) -> bool {
    let modulus = relation.expression.modulus.as_ref().map(|value| i128::from(value.0));
    let fractional = if decimal.is_zero() { 0 } else { (-decimal.scale).max(0) };
    let value = match relation.expression.operand {
        ast::Operand::N if fractional > 0 => None,
        ast::Operand::N | ast::Operand::I => Some(integer_digits(decimal, decimal.magnitude().max(0), 0, modulus)),
        ast::Operand::F => Some(integer_digits(decimal, -1, -visible, modulus)),
        ast::Operand::T => Some(integer_digits(decimal, -1, -fractional, modulus)),
        ast::Operand::V => Some(i128::from(visible)),
        ast::Operand::W => Some(i128::from(fractional)),
        ast::Operand::E | ast::Operand::C => Some(i128::from(exponent)),
    };
    let value = value.and_then(|value| match modulus {
        Some(modulus) => value.checked_rem(modulus), None => Some(value),
    });
    let matches = value.is_some_and(|value| relation.range_list.0.iter().any(|range| match range {
        ast::RangeListItem::Value(expected) => value == i128::from(expected.0),
        ast::RangeListItem::Range(range) => value >= i128::from(range.start().0) && value <= i128::from(range.end().0),
    }));
    match relation.operator { ast::Operator::Eq => matches, ast::Operator::NotEq => !matches }
}

/// Reduce before overflow when a rule has a modulus. Without one, saturation stays greater
/// than every rule endpoint (u64), preserving comparisons for arbitrarily large f64 integers.
fn integer_digits(decimal: &Decimal, upper: i32, lower: i32, modulus: Option<i128>) -> i128 {
    let mut value = 0_i128;
    for magnitude in (lower..=upper).rev() {
        value = value.saturating_mul(10).saturating_add(i128::from(decimal.digit_at(magnitude)));
        if let Some(modulus) = modulus {
            value = value.checked_rem(modulus).unwrap_or(0);
        }
    }
    value
}

/// Currency data accepts PluralRules rather than a category. Feed it the already selected
/// category without replacing or translating its locale patterns and display names.
struct SelectedCategory(PluralCategory);

impl DataProvider<PluralsCardinalV1> for SelectedCategory {
    fn load(&self, _request: DataRequest) -> Result<DataResponse<PluralsCardinalV1>, DataError> {
        let mut data = PluralRulesData::default();
        let always = Some(Rule(Default::default()));
        match self.0 {
            PluralCategory::Zero => data.zero = always,
            PluralCategory::One => data.one = always,
            PluralCategory::Two => data.two = always,
            PluralCategory::Few => data.few = always,
            PluralCategory::Many => data.many = always,
            PluralCategory::Other => {},
        }
        Ok(DataResponse { metadata: Default::default(), payload: DataPayload::from_owned(data) })
    }
}

fn grammar(rounded: &Rounded, notation: Notation, locale: &Locale) -> Option<(PluralOperands, PluralRules)> {
    let operands = operands(rounded, notation)?;
    let rules = if matches!(notation, Notation::Scientific | Notation::Engineering) {
        let category = scientific_category(rounded, locale)?;
        PluralRules::try_new_cardinal_unstable(&SelectedCategory(category), locale.into()).ok()?
    } else {
        PluralRules::try_new_cardinal(locale.into()).ok()?
    };
    Some((operands, rules))
}

fn currency_name(
    rounded: &Rounded, notation: Notation, currency: &CurrencyStyle, locale: &Locale, number: &str,
) -> Option<String> {
    let (operands, rules) = grammar(rounded, notation, locale)?;
    let preferences: CurrencyFormatterPreferences = locale.into();
    let data_locale = CurrencyExtendedDataV1::make_locale(preferences.locale_preferences);
    let attributes = DataMarkerAttributes::try_from_str(&currency.code).ok()?;
    let extended = DataProvider::<CurrencyExtendedDataV1>::load(&icu_experimental::provider::Baked,
        DataRequest {
            id: DataIdentifierBorrowed::for_marker_attributes_and_locale(attributes, &data_locale),
            ..Default::default()
        }).ok();
    let name = extended.as_ref().map_or(currency.code.as_str(), |data| data.payload.get().get(operands, &rules));
    let patterns = DataProvider::<CurrencyPatternsDataV1>::load(
        &icu_experimental::provider::Baked, Default::default(),
    ).ok()?;
    Some(patterns.payload.get().get(operands, &rules).interpolate((number, name)).to_string())
}

/// Determine ambiguity from the symbol actually rendered in the requested locale, not the
/// English currency table (COP is `$` in es-CO; CAD is `$` in en-CA).
pub(super) fn currency_is_ambiguous(currency: &CurrencyStyle, locale: &Locale) -> Option<bool> {
    let rounded = Rounded { decimal: Decimal::from_f64(1.0), minimum: 0, multiplier: 0 };
    let symbol = format_currency(&rounded, "", currency, locale, Some(""))?;
    let symbol: String = symbol.chars().filter(|character| !matches!(character,
        '\u{61c}' | '\u{200e}' | '\u{200f}' | '\u{2066}'..='\u{2069}'
    )).collect();
    Some(super::AMBIGUOUS_CURRENCY_SYMBOLS.contains(&symbol.trim()))
}

#[cfg(test)]
mod tests {
    use super::super::{
        FormattedNumberCurrencyDisplay as Display, FormattedNumberFormat as Format,
        FormattedNumberNotation as Notation, FormattedNumberSignDisplay as SignDisplay,
        FormattedNumberUnitDisplay as UnitDisplay, NumberFormatOptions, format_lumen_number,
    };
    use super::{interpolate, resolve_locale};

    struct Case {
        locale: &'static str, value: f64, expected: &'static str, accessible: Option<&'static str>, format: Format,
        notation: Notation, sign: SignDisplay, currency: &'static str,
        currency_display: Display, unit: &'static str, unit_display: UnitDisplay,
        minimum: Option<f64>, maximum: Option<f64>,
    }

    include!("localized_number_fixtures.rs");

    #[test]
    fn matches_intl_locale_reference_cases() {
        for case in CASES {
            let actual = format_lumen_number(&case.value.into(), &NumberFormatOptions {
                locale: Some(case.locale.to_owned()), format: case.format,
                notation: case.notation, sign_display: case.sign,
                currency: (!case.currency.is_empty()).then(|| case.currency.to_owned()),
                currency_display: case.currency_display,
                unit: (!case.unit.is_empty()).then(|| case.unit.to_owned()),
                unit_display: case.unit_display,
                minimum_fraction_digits: case.minimum, maximum_fraction_digits: case.maximum,
                ..Default::default()
            }, "Invalid");
            assert!(actual.valid, "{} {}", case.locale, case.expected);
            assert_eq!(actual.text, case.expected, "{} {}", case.locale, case.value);
            assert_eq!(actual.accessible_text.as_deref(), case.accessible, "{} {} accessible", case.locale, case.value);
        }
    }

    #[test]
    fn locale_fallback_is_bounded_and_preserves_numbering_extensions() {
        for locale in ["", "not_a_locale", "zz-ZZ", "en", "en-US"] {
            assert!(resolve_locale(Some(locale)).is_none());
        }
        assert!(resolve_locale(Some(&"a".repeat(100_000))).is_none());
        assert_eq!(resolve_locale(Some("iw-IL")).map(|locale| locale.to_string()), Some("he-IL".to_owned()));
        assert!(resolve_locale(Some("en-u-nu-arab")).is_some());
    }

    #[test]
    fn invalid_values_keep_the_callers_fallback() {
        let value = format_lumen_number(&f64::INFINITY.into(), &NumberFormatOptions {
            locale: Some("fr".to_owned()), ..Default::default()
        }, "Unavailable");
        assert_eq!(value.text, "Unavailable");
        assert!(!value.valid);
        assert!(value.accessible_text.is_none());
    }

    #[test]
    fn long_readings_are_localized() {
        let value = format_lumen_number(&2.0.into(), &NumberFormatOptions {
            locale: Some("es".to_owned()), format: Format::Unit,
            unit: Some("kilometer".to_owned()), ..Default::default()
        }, "Invalid");
        assert_eq!(value.text, "2 km");
        assert_eq!(value.accessible_text.as_deref(), Some("2 kilómetros"));
    }

    #[test]
    fn pattern_interpolation_never_reinterprets_inserted_text() {
        assert_eq!(interpolate("{0} / {1} / {0}", &["{1}", "x"]), "{1} / x / {1}");
        assert_eq!(interpolate("{{0}", &["1"]), "{1");
        assert_eq!(interpolate(&"{".repeat(100_000), &["x"]), "{".repeat(100_000));
    }
}

/// Record ICU's structured numeric span, including nested grouping parts, while preserving
/// surrounding text. This avoids guessing where digits, signs, currencies, or bidirectional marks occur.
#[derive(Default)]
struct NumericParts { text: String, start: Option<usize>, end: usize }

impl fmt::Write for NumericParts {
    fn write_str(&mut self, text: &str) -> fmt::Result {
        self.text.push_str(text);
        Ok(())
    }
}

impl PartsWrite for NumericParts {
    type SubPartsWrite = Self;
    fn with_part(&mut self, part: Part, mut write: impl FnMut(&mut Self) -> fmt::Result) -> fmt::Result {
        let start = self.text.len();
        write(self)?;
        if part.category == "decimal" && matches!(part.value, "integer" | "fraction" | "group" | "decimal") {
            self.start = Some(self.start.map_or(start, |previous| previous.min(start)));
            self.end = self.end.max(self.text.len());
        }
        Ok(())
    }
}

fn replace_numeric_parts(formatted: &impl Writeable, number: &str) -> Option<String> {
    let mut parts = NumericParts::default();
    formatted.write_to_parts(&mut parts).ok()?;
    let start = parts.start?;
    Some(format!("{}{}{}", parts.text.get(..start)?, number, parts.text.get(parts.end..)?))
}

fn width(display: UnitDisplay) -> usize {
    match display { UnitDisplay::Short => 0, UnitDisplay::Narrow => 1, UnitDisplay::Long => 2 }
}

fn category(rounded: &Rounded, notation: Notation, locale: &Locale) -> Option<usize> {
    let (operands, rules) = grammar(rounded, notation, locale)?;
    Some(match rules.category_for(operands) {
        PluralCategory::Zero => 0, PluralCategory::One => 1, PluralCategory::Two => 2,
        PluralCategory::Few => 3, PluralCategory::Many => 4, PluralCategory::Other => 5,
    })
}

fn unit(table: &Table, id: &str) -> Option<&'static Unit> {
    table.units.iter().find(|entry| entry.id == id)
}

fn pattern(unit: &Unit, width: usize, plural: usize) -> Option<&'static str> {
    string(*unit.patterns.get(width)?.get(plural)?)
}

/// CLDR patterns have numbered placeholders, not executable interpolation. Scan every occurrence
/// without interpreting values inserted by the application or assuming the number is a prefix.
fn interpolate(pattern: &str, values: &[&str]) -> String {
    let mut out = String::new();
    let mut remaining = pattern;
    while let Some(index) = remaining.find('{') {
        out.push_str(&remaining[..index]);
        remaining = &remaining[index..];
        let placeholder = remaining.get(..3);
        let value = match placeholder {
            Some("{0}") => values.first(), Some("{1}") => values.get(1), _ => None,
        };
        if let Some(value) = value {
            out.push_str(value);
            remaining = &remaining[3..];
        } else {
            out.push('{');
            remaining = &remaining[1..];
        }
    }
    out.push_str(remaining);
    out
}

fn format_unit(rounded: &Rounded, notation: Notation, style: &UnitStyle, locale: &Locale, number: &str) -> Option<String> {
    let table = data::TABLES.get(locale_data(locale)?.table)?;
    let width = width(style.display);
    let plural = category(rounded, notation, locale)?;
    if let Some(unit) = unit(table, &style.id) {
        return Some(interpolate(pattern(unit, width, plural)?, &[number]));
    }
    let (numerator, denominator) = style.id.split_once("-per-")?;
    let numerator = unit(table, numerator)?;
    let denominator = unit(table, denominator)?;
    let number = interpolate(pattern(numerator, width, plural)?, &[number]);
    let per = string(*denominator.per.get(width)?)?;
    if !per.is_empty() {
        return Some(interpolate(per, &[&number]));
    }
    let denominator = interpolate(pattern(denominator, width, 1)?, &[""]);
    Some(interpolate(string(*table.per.get(width)?)?, &[&number, denominator.trim()]))
}
