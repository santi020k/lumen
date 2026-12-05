//! Locale-dependent rendering. Keep experimental ICU APIs inside this module; the public props
//! and the decimal rounding contract do not depend on ICU types.

use std::fmt;

use fixed_decimal::Decimal as IcuDecimal;
use icu_decimal::options::{CompactDecimalFormatterOptions, GroupingStrategy};
use icu_decimal::provider::{
    DecimalCompactLongV1, DecimalCompactShortV1, DecimalDigitsV1, DecimalSymbolStrsBuilder,
    DecimalSymbols, DecimalSymbolsV1,
};
use icu_decimal::{CompactDecimalFormatter, DecimalFormatter};
use icu_experimental::dimension::currency::formatter::{
    CurrencyFormatter, CurrencyFormatterPreferences,
};
use icu_experimental::dimension::currency::options::CurrencyFormatterOptions;
use icu_experimental::dimension::provider::currency::{
    essentials::CurrencyEssentialsV1,
    extended::CurrencyExtendedDataV1,
    fractions::{CurrencyFractions, CurrencyFractionsV1, FractionInfo},
    no_currency::CurrencyPatternsNoCurrencyV1,
    patterns::CurrencyPatternsDataV1,
    symbols::{CurrencyDecimalSymbolsV1, CurrencySymbolsV1},
};
use icu_locale::extensions::unicode::key;
use icu_locale::{Locale, LocaleCanonicalizer};
use icu_plurals::provider::rules::{reference::ast, runtime::ast::Rule};
use icu_plurals::provider::{PluralRulesData, PluralsCardinalV1};
use icu_plurals::{PluralCategory, PluralOperands, PluralRules};
use icu_provider::marker::DataMarkerExt;
use icu_provider::prelude::*;
use writeable::{Part, PartsWrite, Writeable};
use zerovec::{VarZeroCow, VarZeroVec, ZeroMap};

use super::super::unit_locales_data::{self as data, Table, Unit};
use super::{
    CurrencyStyle, Decimal, FormattedNumberCurrencyDisplay as Display,
    FormattedNumberNotation as Notation, FormattedNumberUnitDisplay as UnitDisplay, Precision,
    Rounded, Spec, Style, UnitStyle, sign_text,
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

/// The locale's explicit `-u-nu` system and its symbol record, when Intl's symbols for that system
/// differ from the locale default.
fn numbering_system(data: &data::Locale, locale: &Locale) -> Option<(&'static str, usize)> {
    let requested = locale.extensions.unicode.keywords.get(&key!("nu"))?;
    data.systems.iter().find(|(id, _)| requested == id).copied()
}

fn symbols(locale: &Locale) -> Option<&'static data::Symbols> {
    let data = locale_data(locale)?;
    let index = numbering_system(data, locale).map_or(data.symbols, |(_, index)| index);
    data::SYMBOLS.get(index)
}

/// Decimal data for an explicit `-u-nu` numbering system. ICU4X has no symbols for most
/// (locale, system) pairs, such as `en-u-nu-arab`, and then pairs that system's digits with the
/// locale's default separators and signs (`١,٢٣٤.٥`). ICU4C and Intl use the system's own symbols
/// (`١٬٢٣٤٫٥`), which the generated data records per locale, so serve those instead. Plain, unit,
/// scientific, compact, and currency formatters all load their decimal symbols here.
struct NumberingData {
    /// The requested system and its recorded symbols, when they differ from the locale default
    /// and ICU4X has that system's digits.
    system: Option<(&'static str, &'static data::Symbols)>,
}

impl NumberingData {
    fn new(locale: &Locale) -> Self {
        // Most tags have no `-u-nu`; skip the locale lookup for them.
        let requested = locale.extensions.unicode.keywords.contains_key(&key!("nu"));
        let system = requested
            .then(|| locale_data(locale))
            .flatten()
            .and_then(|data| {
                let (id, index) = numbering_system(data, locale)?;
                let digits = DataMarkerAttributes::try_from_str(id).ok()?;
                DataProvider::<DecimalDigitsV1>::load(
                    &icu_decimal::provider::Baked,
                    DataRequest {
                        id: DataIdentifierBorrowed::for_marker_attributes(digits),
                        ..Default::default()
                    },
                )
                .ok()?;
                Some((id, data::SYMBOLS.get(index)?))
            });
        Self { system }
    }

    /// `symbols` for `system`, keeping the grouping sizes ICU4X has for the locale itself.
    fn recorded(
        system: &'static str,
        symbols: &data::Symbols,
        locale: &DataLocale,
    ) -> Option<DecimalSymbols<'static>> {
        let default = DataProvider::<DecimalSymbolsV1>::load(
            &icu_decimal::provider::Baked,
            DataRequest {
                id: DataIdentifierBorrowed::for_locale(locale),
                ..Default::default()
            },
        )
        .ok()?;
        let [minus_prefix, minus_suffix] = symbols.minus;
        let [plus_prefix, plus_suffix] = symbols.plus;
        let strings = DecimalSymbolStrsBuilder {
            minus_sign_prefix: VarZeroCow::new_borrowed(string(minus_prefix)?),
            minus_sign_suffix: VarZeroCow::new_borrowed(string(minus_suffix)?),
            plus_sign_prefix: VarZeroCow::new_borrowed(string(plus_prefix)?),
            plus_sign_suffix: VarZeroCow::new_borrowed(string(plus_suffix)?),
            decimal_separator: VarZeroCow::new_borrowed(string(symbols.decimal)?),
            grouping_separator: VarZeroCow::new_borrowed(string(symbols.group)?),
            numsys: VarZeroCow::new_borrowed(system),
        }
        .build();
        Some(DecimalSymbols {
            strings,
            grouping_sizes: default.payload.get().grouping_sizes,
        })
    }
}

impl DataProvider<DecimalSymbolsV1> for NumberingData {
    fn load(&self, request: DataRequest) -> Result<DataResponse<DecimalSymbolsV1>, DataError> {
        let baked = DataProvider::<DecimalSymbolsV1>::load(&icu_decimal::provider::Baked, request);
        let Some((system, symbols)) = self.system else {
            return baked;
        };
        if request.id.marker_attributes.as_str() != system {
            return baked;
        }
        match baked {
            Ok(response) if response.payload.get().numsys() == system => Ok(response),
            Err(error) if error.kind != DataErrorKind::IdentifierNotFound => Err(error),
            _ => Self::recorded(system, symbols, request.id.locale)
                .map(|symbols| DataResponse {
                    metadata: DataResponseMetadata::default(),
                    payload: DataPayload::from_owned(symbols),
                })
                .ok_or_else(|| {
                    DataErrorKind::IdentifierNotFound.with_req(DecimalSymbolsV1::INFO, request)
                }),
        }
    }
}

macro_rules! delegate_data {
    ($data:ty, $marker:ty, $provider:expr) => {
        impl DataProvider<$marker> for $data {
            fn load(&self, request: DataRequest) -> Result<DataResponse<$marker>, DataError> {
                DataProvider::<$marker>::load(&$provider, request)
            }
        }
    };
}
delegate_data!(NumberingData, DecimalDigitsV1, icu_decimal::provider::Baked);
delegate_data!(
    NumberingData,
    DecimalCompactShortV1,
    icu_decimal::provider::Baked
);
delegate_data!(
    NumberingData,
    DecimalCompactLongV1,
    icu_decimal::provider::Baked
);
delegate_data!(
    NumberingData,
    PluralsCardinalV1,
    icu_plurals::provider::Baked
);

fn fixed(decimal: &Decimal, minimum: u8, sign: &str) -> Option<IcuDecimal> {
    let mut text = String::from(sign);
    decimal.write(&mut text, minimum, i32::MAX);
    text.parse().ok()
}

fn compact_formatter(
    locale: &Locale,
    spec: &Spec,
    numbering: &NumberingData,
) -> Option<CompactDecimalFormatter> {
    let long = spec.compact_long
        && !matches!(
            &spec.style, Style::Currency(currency) if currency.display != Display::Name
        );
    let options = CompactDecimalFormatterOptions::default();
    if long {
        CompactDecimalFormatter::try_new_long_unstable(numbering, locale.into(), options).ok()
    } else {
        CompactDecimalFormatter::try_new_short_unstable(numbering, locale.into(), options).ok()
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
    let Some(compact) = compact else {
        return Rounded::new(value, spec);
    };
    let mut decimal = value.clone();
    if matches!(spec.style, Style::Percent) {
        decimal.shift(2);
    }
    let (minimum, multiplier) =
        Precision::of(spec).apply_with_multiplier(&mut decimal, |magnitude| {
            let magnitude = i16::try_from(magnitude).unwrap_or(i16::MAX);
            -i32::from(compact.compact_exponent_for_magnitude(magnitude))
        });
    Rounded {
        decimal,
        minimum,
        multiplier,
    }
}

fn number_text(
    rounded: &Rounded,
    sign: &str,
    spec: &Spec,
    locale: &Locale,
    numbering: &NumberingData,
    compact: Option<&CompactDecimalFormatter>,
) -> Option<String> {
    let value = fixed(&rounded.decimal, rounded.minimum, sign)?;
    if let Some(compact) = compact {
        let exponent = u8::try_from(-rounded.multiplier).ok()?;
        return Some(
            compact
                .format_with_exponent(&value, exponent)
                .ok()?
                .to_string(),
        );
    }
    let grouping = if matches!(spec.notation, Notation::Scientific | Notation::Engineering) {
        GroupingStrategy::Never
    } else {
        GroupingStrategy::Auto
    };
    let formatter =
        DecimalFormatter::try_new_unstable(numbering, locale.into(), grouping.into()).ok()?;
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
pub(super) fn format(
    value: &Decimal,
    negative: bool,
    spec: &Spec,
    locale: &Locale,
) -> Option<String> {
    let numbering = NumberingData::new(locale);
    let compact = if spec.notation == Notation::Compact {
        Some(compact_formatter(locale, spec, &numbering)?)
    } else {
        None
    };
    let compact = compact.as_ref();
    let rounded = round(value, spec, compact);
    let sign = sign_text(spec.sign_display, negative, rounded.decimal.is_zero());
    match &spec.style {
        Style::Decimal => number_text(&rounded, sign, spec, locale, &numbering, compact),
        Style::Currency(currency) => {
            if currency.display == Display::Name {
                let number = number_text(&rounded, sign, spec, locale, &numbering, compact)?;
                return currency_name(&rounded, spec.notation, currency, locale, &number);
            }
            let number = number_text(&rounded, "", spec, locale, &numbering, compact)?;
            format_currency(
                &rounded,
                sign,
                currency,
                locale,
                numbering,
                (spec.notation != Notation::Standard).then_some(number.as_str()),
            )
        }
        Style::Percent => {
            let number = number_text(&rounded, "", spec, locale, &numbering, compact)?;
            let sign_index = match sign {
                "-" => 1,
                "+" => 2,
                _ => 0,
            };
            let pattern = string(*symbols(locale)?.percent.get(sign_index)?)?;
            Some(interpolate(pattern, &[&number]))
        }
        Style::Unit(unit) => {
            if unit.percent
                && unit.display != UnitDisplay::Long
                && spec.notation != Notation::Compact
            {
                let number = number_text(&rounded, "", spec, locale, &numbering, compact)?;
                let sign_index = match sign {
                    "-" => 1,
                    "+" => 2,
                    _ => 0,
                };
                return Some(interpolate(
                    string(*symbols(locale)?.percent.get(sign_index)?)?,
                    &[&number],
                ));
            }
            let number = number_text(&rounded, sign, spec, locale, &numbering, compact)?;
            format_unit(&rounded, spec.notation, unit, locale, &number)
        }
    }
}

/// ICU currency formatters normally impose currency minor units. Lumen has already resolved
/// and applied explicit fraction limits, so override only that data marker with the actual
/// visible precision. All locale grammar, symbols, names, bidirectional marks, and plural rules
/// remain ICU's, except the decimal symbols of an explicit numbering system (see [`NumberingData`]).
struct CurrencyData {
    digits: u8,
    numbering: NumberingData,
}

delegate_data!(
    CurrencyData,
    CurrencyEssentialsV1,
    icu_experimental::provider::Baked
);
delegate_data!(
    CurrencyData,
    CurrencySymbolsV1,
    icu_experimental::provider::Baked
);
delegate_data!(
    CurrencyData,
    CurrencyPatternsNoCurrencyV1,
    icu_experimental::provider::Baked
);
delegate_data!(
    CurrencyData,
    CurrencyDecimalSymbolsV1,
    icu_experimental::provider::Baked
);
delegate_data!(CurrencyData, DecimalDigitsV1, icu_decimal::provider::Baked);

impl DataProvider<DecimalSymbolsV1> for CurrencyData {
    fn load(&self, request: DataRequest) -> Result<DataResponse<DecimalSymbolsV1>, DataError> {
        DataProvider::<DecimalSymbolsV1>::load(&self.numbering, request)
    }
}

impl DataProvider<CurrencyFractionsV1> for CurrencyData {
    fn load(&self, _request: DataRequest) -> Result<DataResponse<CurrencyFractionsV1>, DataError> {
        Ok(DataResponse {
            metadata: DataResponseMetadata::default(),
            payload: DataPayload::from_owned(CurrencyFractions {
                fractions: ZeroMap::new(),
                default: FractionInfo {
                    digits: self.digits,
                    ..FractionInfo::default()
                },
            }),
        })
    }
}

fn format_currency(
    rounded: &Rounded,
    sign: &str,
    currency: &CurrencyStyle,
    locale: &Locale,
    numbering: NumberingData,
    number: Option<&str>,
) -> Option<String> {
    let digits = u8::try_from(rounded.decimal.fraction_count(rounded.minimum)).ok()?;
    let value = fixed(&rounded.decimal, rounded.minimum, sign)?;
    let provider = CurrencyData { digits, numbering };
    let code = currency.code.parse().ok()?;
    let preferences = locale.into();
    let options = CurrencyFormatterOptions::default();
    let formatter = match currency.display {
        Display::Symbol => {
            CurrencyFormatter::try_new_symbol_unstable(&provider, preferences, code, options)
        }
        Display::NarrowSymbol => {
            CurrencyFormatter::try_new_symbol_narrow_unstable(&provider, preferences, code, options)
        }
        Display::Code => {
            CurrencyFormatter::try_new_code_unstable(&provider, preferences, code, options)
        }
        Display::Name => return None,
    }
    .ok()?;
    let output = formatter.format_fixed_decimal(&value);
    number.map_or_else(
        || Some(output.to_string()),
        |number| replace_numeric_parts(&output, number),
    )
}

/// The numeric quantity used for ICU's standard and compact grammar.
fn operands(rounded: &Rounded, notation: Notation) -> Option<PluralOperands> {
    if notation == Notation::Compact {
        let value = fixed(&rounded.decimal, rounded.minimum, "")?;
        return Some(PluralOperands::from_significand_and_exponent(
            &value.absolute,
            u8::try_from(-rounded.multiplier).ok()?,
        ));
    }
    let mut decimal = rounded.decimal.clone();
    decimal.shift(-rounded.multiplier);
    let minimum = if rounded.multiplier == 0 {
        rounded.minimum
    } else {
        0
    };
    Some((&fixed(&decimal, minimum, "")?.absolute).into())
}

/// ICU4X's compact operands cannot represent a negative scientific exponent and cap visible
/// fractions at 18. Evaluate its own CLDR rules for scientific/engineering quantities without
/// that narrowing. ICU4C (and Intl) reads categories in lexical order, which matters when a
/// negative exponent satisfies `many` as well as `one` in languages such as French.
/// See ICU's `number_decimalquantity.cpp::getPluralOperand` and `plurrule.cpp::RuleChain::select`.
fn scientific_category(rounded: &Rounded, locale: &Locale) -> Option<PluralCategory> {
    let preferences: icu_plurals::PluralRulesPreferences = locale.into();
    let locale = PluralsCardinalV1::make_locale(preferences.locale_preferences);
    let data = DataProvider::<PluralsCardinalV1>::load(
        &icu_plurals::provider::Baked,
        DataRequest {
            id: DataIdentifierBorrowed::for_locale(&locale),
            ..Default::default()
        },
    )
    .ok()?;
    let data = data.payload.get();
    let exponent = -rounded.multiplier;
    let mut decimal = rounded.decimal.clone();
    decimal.shift(exponent);
    let visible = (rounded.decimal.fraction_count(rounded.minimum) - exponent).max(0);
    for (rule, category) in [
        (&data.few, PluralCategory::Few),
        (&data.many, PluralCategory::Many),
        (&data.one, PluralCategory::One),
        (&data.two, PluralCategory::Two),
        (&data.zero, PluralCategory::Zero),
    ] {
        let Some(rule) = rule else {
            continue;
        };
        let rule = ast::Rule::from(rule);
        if rule.condition.0.iter().any(|condition| {
            condition
                .0
                .iter()
                .all(|relation| scientific_relation(relation, &decimal, visible, exponent))
        }) {
            return Some(category);
        }
    }
    Some(PluralCategory::Other)
}

fn scientific_relation(
    relation: &ast::Relation,
    decimal: &Decimal,
    visible: i32,
    exponent: i32,
) -> bool {
    let modulus = relation
        .expression
        .modulus
        .as_ref()
        .map(|value| i128::from(value.0));
    let fractional = if decimal.is_zero() {
        0
    } else {
        (-decimal.scale).max(0)
    };
    let value = match relation.expression.operand {
        ast::Operand::N if fractional > 0 => None,
        ast::Operand::N | ast::Operand::I => Some(integer_digits(
            decimal,
            decimal.magnitude().max(0),
            0,
            modulus,
        )),
        ast::Operand::F => Some(integer_digits(decimal, -1, -visible, modulus)),
        ast::Operand::T => Some(integer_digits(decimal, -1, -fractional, modulus)),
        ast::Operand::V => Some(i128::from(visible)),
        ast::Operand::W => Some(i128::from(fractional)),
        ast::Operand::E | ast::Operand::C => Some(i128::from(exponent)),
    };
    let value = value.and_then(|value| match modulus {
        Some(modulus) => value.checked_rem(modulus),
        None => Some(value),
    });
    let matches = value.is_some_and(|value| {
        relation.range_list.0.iter().any(|range| match range {
            ast::RangeListItem::Value(expected) => value == i128::from(expected.0),
            ast::RangeListItem::Range(range) => {
                value >= i128::from(range.start().0) && value <= i128::from(range.end().0)
            }
        })
    });
    match relation.operator {
        ast::Operator::Eq => matches,
        ast::Operator::NotEq => !matches,
    }
}

/// Reduce before overflow when a rule has a modulus. Without one, saturation stays greater
/// than every rule endpoint (u64), preserving comparisons for arbitrarily large f64 integers.
fn integer_digits(decimal: &Decimal, upper: i32, lower: i32, modulus: Option<i128>) -> i128 {
    let mut value = 0_i128;
    for magnitude in (lower..=upper).rev() {
        value = value
            .saturating_mul(10)
            .saturating_add(i128::from(decimal.digit_at(magnitude)));
        if let Some(modulus) = modulus {
            value = value.checked_rem(modulus).unwrap_or(0);
        }
    }
    value
}

/// Currency data accepts `PluralRules` rather than a category. Feed it the already selected
/// category without replacing or translating its locale patterns and display names.
struct SelectedCategory(PluralCategory);

impl DataProvider<PluralsCardinalV1> for SelectedCategory {
    fn load(&self, _request: DataRequest) -> Result<DataResponse<PluralsCardinalV1>, DataError> {
        let mut data = PluralRulesData::default();
        let always = Some(Rule(VarZeroVec::new()));
        match self.0 {
            PluralCategory::Zero => data.zero = always,
            PluralCategory::One => data.one = always,
            PluralCategory::Two => data.two = always,
            PluralCategory::Few => data.few = always,
            PluralCategory::Many => data.many = always,
            PluralCategory::Other => {}
        }
        Ok(DataResponse {
            metadata: DataResponseMetadata::default(),
            payload: DataPayload::from_owned(data),
        })
    }
}

fn grammar(
    rounded: &Rounded,
    notation: Notation,
    locale: &Locale,
) -> Option<(PluralOperands, PluralRules)> {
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
    rounded: &Rounded,
    notation: Notation,
    currency: &CurrencyStyle,
    locale: &Locale,
    number: &str,
) -> Option<String> {
    let (operands, rules) = grammar(rounded, notation, locale)?;
    let preferences: CurrencyFormatterPreferences = locale.into();
    let data_locale = CurrencyExtendedDataV1::make_locale(preferences.locale_preferences);
    let attributes = DataMarkerAttributes::try_from_str(&currency.code).ok()?;
    let extended = DataProvider::<CurrencyExtendedDataV1>::load(
        &icu_experimental::provider::Baked,
        DataRequest {
            id: DataIdentifierBorrowed::for_marker_attributes_and_locale(attributes, &data_locale),
            ..Default::default()
        },
    )
    .ok();
    let name = extended.as_ref().map_or(currency.code.as_str(), |data| {
        data.payload.get().get(operands, &rules)
    });
    // Key the patterns by locale: Japanese and Chinese join the number and name without a space.
    // ICU4X's own name formatter requests the root pattern for every locale.
    let patterns_locale = CurrencyPatternsDataV1::make_locale(preferences.locale_preferences);
    let patterns = DataProvider::<CurrencyPatternsDataV1>::load(
        &icu_experimental::provider::Baked,
        DataRequest {
            id: DataIdentifierBorrowed::for_locale(&patterns_locale),
            ..Default::default()
        },
    )
    .ok()?;
    Some(
        patterns
            .payload
            .get()
            .get(operands, &rules)
            .interpolate((number, name))
            .to_string(),
    )
}

/// Determine ambiguity from the symbol actually rendered in the requested locale, not the
/// English currency table (COP is `$` in es-CO; CAD is `$` in en-CA).
pub(super) fn currency_is_ambiguous(currency: &CurrencyStyle, locale: &Locale) -> Option<bool> {
    let rounded = Rounded {
        decimal: Decimal::from_f64(1.0),
        minimum: 0,
        multiplier: 0,
    };
    let symbol = format_currency(
        &rounded,
        "",
        currency,
        locale,
        NumberingData::new(locale),
        Some(""),
    )?;
    let symbol: String = symbol
        .chars()
        .filter(|character| {
            !matches!(
                character,
                '\u{61c}' | '\u{200e}' | '\u{200f}' | '\u{2066}'..='\u{2069}'
            )
        })
        .collect();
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

    /// The independent Intl reference cases and the test that replays them.
    #[allow(
        clippy::unreadable_literal,
        reason = "generated Intl reference inputs keep the JavaScript spelling of each number"
    )]
    mod intl_reference {
        use super::{
            Display, Format, Notation, NumberFormatOptions, SignDisplay, UnitDisplay,
            format_lumen_number,
        };

        struct Case {
            locale: &'static str,
            value: f64,
            expected: &'static str,
            accessible: Option<&'static str>,
            format: Format,
            notation: Notation,
            sign: SignDisplay,
            currency: &'static str,
            currency_display: Display,
            unit: &'static str,
            unit_display: UnitDisplay,
            minimum: Option<f64>,
            maximum: Option<f64>,
        }

        include!("localized_number_fixtures.rs");

        /// Reports every mismatching case at once, so one failure can't hide the next.
        #[test]
        fn matches_intl_locale_reference_cases() {
            let mut mismatches = Vec::new();
            for case in CASES {
                let actual = format_lumen_number(
                    &case.value.into(),
                    &NumberFormatOptions {
                        locale: Some(case.locale.to_owned()),
                        format: case.format,
                        notation: case.notation,
                        sign_display: case.sign,
                        currency: (!case.currency.is_empty()).then(|| case.currency.to_owned()),
                        currency_display: case.currency_display,
                        unit: (!case.unit.is_empty()).then(|| case.unit.to_owned()),
                        unit_display: case.unit_display,
                        minimum_fraction_digits: case.minimum,
                        maximum_fraction_digits: case.maximum,
                        ..Default::default()
                    },
                    "Invalid",
                );
                let accessible = actual.accessible_text.as_deref();
                if !actual.valid || actual.text != case.expected || accessible != case.accessible {
                    mismatches.push(format!(
                        "{} {}: got {:?} / {accessible:?}, expected {:?} / {:?}",
                        case.locale, case.value, actual.text, case.expected, case.accessible
                    ));
                }
            }
            assert!(mismatches.is_empty(), "{}", mismatches.join("\n"));
        }
    }

    fn localized(locale: &str, value: f64, options: NumberFormatOptions) -> String {
        let options = NumberFormatOptions {
            locale: Some(locale.to_owned()),
            ..options
        };
        let value = format_lumen_number(&value.into(), &options, "Invalid");
        assert!(value.valid, "{locale} {}", value.text);
        value.text
    }

    /// ICU4X has no symbols for most explicit numbering systems and would pair their digits with
    /// the locale's latn separators and signs. Expected text is Intl's (Node 24.21.0, ICU 78.3).
    #[test]
    fn explicit_numbering_systems_use_their_own_symbols() {
        let always = || NumberFormatOptions {
            sign_display: SignDisplay::Always,
            ..Default::default()
        };
        let percent = |sign_display| NumberFormatOptions {
            format: Format::Percent,
            sign_display,
            maximum_fraction_digits: Some(1.0),
            ..Default::default()
        };
        let notation = |notation| NumberFormatOptions {
            notation,
            ..Default::default()
        };

        assert_eq!(
            localized("en-US-u-nu-arab", 1234.5, NumberFormatOptions::default()),
            "١٬٢٣٤٫٥"
        );
        assert_eq!(
            localized("en-US-u-nu-arab", -1234.5, NumberFormatOptions::default()),
            "\u{61c}-١٬٢٣٤٫٥"
        );
        assert_eq!(
            localized("en-US-u-nu-arab", 1234.5, always()),
            "\u{61c}+١٬٢٣٤٫٥"
        );
        assert_eq!(
            localized("en-u-nu-arabext", -1234.5, NumberFormatOptions::default()),
            "\u{200e}-\u{200e}۱٬۲۳۴٫۵"
        );
        // Grouping sizes stay the locale's own: Spanish groups only from five digits.
        assert_eq!(
            localized("es-u-nu-arab", 1234.5, NumberFormatOptions::default()),
            "١٢٣٤٫٥"
        );
        assert_eq!(
            localized("es-u-nu-arab", 12345.5, NumberFormatOptions::default()),
            "١٢٬٣٤٥٫٥"
        );
        assert_eq!(
            localized("en-US-u-nu-arab", -0.125, percent(SignDisplay::Auto)),
            "\u{61c}-١٢٫٥٪\u{61c}"
        );
        assert_eq!(
            localized("en-US-u-nu-arab", -12345.0, notation(Notation::Compact)),
            "\u{61c}-١٢K"
        );
        assert_eq!(
            localized("en-US-u-nu-arab", 0.00123, notation(Notation::Scientific)),
            "١٫٢٣اس\u{61c}-٣"
        );
        assert_eq!(
            localized(
                "en-US-u-nu-arab",
                -1234.5,
                NumberFormatOptions {
                    format: Format::Unit,
                    unit: Some("kilometer".to_owned()),
                    ..Default::default()
                }
            ),
            "\u{61c}-١٬٢٣٤٫٥ km"
        );
        assert_eq!(
            localized(
                "en-US-u-nu-arab",
                1234.5,
                NumberFormatOptions {
                    format: Format::Currency,
                    currency: Some("USD".to_owned()),
                    currency_display: Display::Name,
                    ..Default::default()
                }
            ),
            "١٬٢٣٤٫٥٠ US dollars"
        );
        // Intl also takes root's arab currency pattern (`١٬٢٣٤٫٥٠ $`); ICU4X keeps the locale's
        // own pattern, so check only the number and its sign here.
        let currency = localized(
            "en-US-u-nu-arab",
            -1234.5,
            NumberFormatOptions {
                format: Format::Currency,
                currency: Some("USD".to_owned()),
                ..Default::default()
            },
        );
        assert!(currency.contains("\u{61c}-"), "{currency}");
        assert!(currency.contains("١٬٢٣٤٫٥٠"), "{currency}");
    }

    /// A locale can override a numbering system's symbols: French writes arab plus signs with a
    /// right-to-left mark where root uses an Arabic letter mark.
    #[test]
    fn numbering_system_symbols_follow_locale_overrides() {
        let always = || NumberFormatOptions {
            sign_display: SignDisplay::Always,
            ..Default::default()
        };
        assert_eq!(
            localized("fr-u-nu-arab", 1234.5, always()),
            "\u{200f}+١٬٢٣٤٫٥"
        );
        assert_eq!(
            localized("fr-u-nu-arab", -1234.5, always()),
            "\u{61c}-١٬٢٣٤٫٥"
        );
        assert_eq!(
            localized(
                "fr-u-nu-arab",
                0.125,
                NumberFormatOptions {
                    format: Format::Percent,
                    sign_display: SignDisplay::Always,
                    maximum_fraction_digits: Some(1.0),
                    ..Default::default()
                }
            ),
            "\u{200f}+١٢٫٥٪\u{61c}"
        );
    }

    /// Systems ICU4X has symbols for, systems whose symbols match the locale default, and unknown
    /// systems keep ICU4X's own data.
    #[test]
    fn numbering_systems_without_missing_symbols_keep_icu_data() {
        assert_eq!(
            localized("ar-EG-u-nu-latn", -1234.5, NumberFormatOptions::default()),
            "\u{200e}-1,234.5"
        );
        assert_eq!(
            localized("ar-EG-u-nu-arab", -1234.5, NumberFormatOptions::default()),
            "\u{61c}-١٬٢٣٤٫٥"
        );
        assert_eq!(
            localized("en-u-nu-thai", -1234.5, NumberFormatOptions::default()),
            "-๑,๒๓๔.๕"
        );
        assert_eq!(
            localized("en-u-nu-wxyz", 1234.5, NumberFormatOptions::default()),
            "1,234.5"
        );
    }

    #[test]
    fn locale_fallback_is_bounded_and_preserves_numbering_extensions() {
        for locale in ["", "not_a_locale", "zz-ZZ", "en", "en-US"] {
            assert!(resolve_locale(Some(locale)).is_none());
        }
        assert!(resolve_locale(Some(&"a".repeat(100_000))).is_none());
        assert_eq!(
            resolve_locale(Some("iw-IL")).map(|locale| locale.to_string()),
            Some("he-IL".to_owned())
        );
        assert!(resolve_locale(Some("en-u-nu-arab")).is_some());
    }

    #[test]
    fn invalid_values_keep_the_callers_fallback() {
        let value = format_lumen_number(
            &f64::INFINITY.into(),
            &NumberFormatOptions {
                locale: Some("fr".to_owned()),
                ..Default::default()
            },
            "Unavailable",
        );
        assert_eq!(value.text, "Unavailable");
        assert!(!value.valid);
        assert!(value.accessible_text.is_none());
    }

    #[test]
    fn long_readings_are_localized() {
        let value = format_lumen_number(
            &2.0.into(),
            &NumberFormatOptions {
                locale: Some("es".to_owned()),
                format: Format::Unit,
                unit: Some("kilometer".to_owned()),
                ..Default::default()
            },
            "Invalid",
        );
        assert_eq!(value.text, "2 km");
        assert_eq!(value.accessible_text.as_deref(), Some("2 kilómetros"));
    }

    #[test]
    fn pattern_interpolation_never_reinterprets_inserted_text() {
        assert_eq!(
            interpolate("{0} / {1} / {0}", &["{1}", "x"]),
            "{1} / x / {1}"
        );
        assert_eq!(interpolate("{{0}", &["1"]), "{1");
        assert_eq!(
            interpolate(&"{".repeat(100_000), &["x"]),
            "{".repeat(100_000)
        );
    }
}

/// Record ICU's structured numeric span, including nested grouping parts, while preserving
/// surrounding text. This avoids guessing where digits, signs, currencies, or bidirectional marks occur.
#[derive(Default)]
struct NumericParts {
    text: String,
    start: Option<usize>,
    end: usize,
}

impl fmt::Write for NumericParts {
    fn write_str(&mut self, text: &str) -> fmt::Result {
        self.text.push_str(text);
        Ok(())
    }
}

impl PartsWrite for NumericParts {
    type SubPartsWrite = Self;
    fn with_part(
        &mut self,
        part: Part,
        mut write: impl FnMut(&mut Self) -> fmt::Result,
    ) -> fmt::Result {
        let start = self.text.len();
        write(self)?;
        if part.category == "decimal"
            && matches!(part.value, "integer" | "fraction" | "group" | "decimal")
        {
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
    Some(format!(
        "{}{}{}",
        parts.text.get(..start)?,
        number,
        parts.text.get(parts.end..)?
    ))
}

fn width(display: UnitDisplay) -> usize {
    match display {
        UnitDisplay::Short => 0,
        UnitDisplay::Narrow => 1,
        UnitDisplay::Long => 2,
    }
}

fn category(rounded: &Rounded, notation: Notation, locale: &Locale) -> Option<usize> {
    let (operands, rules) = grammar(rounded, notation, locale)?;
    Some(match rules.category_for(operands) {
        PluralCategory::Zero => 0,
        PluralCategory::One => 1,
        PluralCategory::Two => 2,
        PluralCategory::Few => 3,
        PluralCategory::Many => 4,
        PluralCategory::Other => 5,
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
            Some("{0}") => values.first(),
            Some("{1}") => values.get(1),
            _ => None,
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

fn format_unit(
    rounded: &Rounded,
    notation: Notation,
    style: &UnitStyle,
    locale: &Locale,
    number: &str,
) -> Option<String> {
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
    Some(interpolate(
        string(*table.per.get(width)?)?,
        &[&number, denominator.trim()],
    ))
}
