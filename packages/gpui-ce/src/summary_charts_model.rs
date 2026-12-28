//! Data, validation and geometry for the summary charts, ported from Lumen's Astro summary charts.
//!
//! `lumen-gpui` and `lumen-gpui-ce` keep this file identical. It draws nothing: the elements in
//! `summary_charts_view.rs` turn these models into pixels.

use std::f64::consts::{FRAC_PI_2, PI, TAU};

use gpui::SharedString;

/// Cells in a waffle chart: a ten by ten grid where each cell is one percent.
pub(crate) const WAFFLE_CELLS: usize = 100;

const DEFAULT_RADAR_MAX: f64 = 100.;
const RADAR_CENTER: f64 = 0.5;
const RADAR_RADIUS: f64 = 0.34;
const RADAR_LABEL_RADIUS: f64 = 0.42;
const RADAR_RINGS: [f64; 4] = [0.25, 0.5, 0.75, 1.];
/// Values past this size are formatted without fraction digits, so scaling can't overflow.
const GROUPED_EXACT_LIMIT: f64 = 1e15;

/// Color of a chart mark: a categorical series or a semantic tone, like Lumen's `LumenChartTone`.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ChartTone {
    /// First categorical series color, which follows the brand.
    Series1,
    /// Second categorical series color.
    Series2,
    /// Third categorical series color.
    Series3,
    /// Fourth categorical series color.
    Series4,
    /// Fifth categorical series color.
    Series5,
    /// Sixth categorical series color.
    Series6,
    /// Seventh categorical series color.
    Series7,
    /// Eighth categorical series color.
    Series8,
    /// Brand color.
    Brand,
    /// Informational accent.
    Accent,
    /// Positive status.
    Success,
    /// Status that needs attention.
    Warning,
    /// Negative status.
    Danger,
    /// Soft text color.
    Neutral,
}

impl ChartTone {
    /// The eight categorical series colors in order.
    pub const SERIES: [Self; 8] = [
        Self::Series1,
        Self::Series2,
        Self::Series3,
        Self::Series4,
        Self::Series5,
        Self::Series6,
        Self::Series7,
        Self::Series8,
    ];

    /// The series color for the mark at `index`, repeating after eight.
    pub const fn series(index: usize) -> Self {
        Self::SERIES[index % Self::SERIES.len()]
    }
}

/// `tone`, or the series color of position `index` when none was chosen.
pub(crate) const fn resolve_tone(tone: Option<ChartTone>, index: usize) -> ChartTone {
    match tone {
        Some(tone) => tone,
        None => ChartTone::series(index),
    }
}

/// A labeled amount, drawn by [`WaffleChart`](crate::WaffleChart), [`Treemap`](crate::Treemap)
/// and [`RadarChart`](crate::RadarChart).
#[derive(Clone, Debug, PartialEq)]
pub struct SummaryDatum {
    /// Visible label.
    pub label: SharedString,
    /// The amount.
    pub value: f64,
    /// Mark color. Defaults to the series color of the datum's position.
    pub tone: Option<ChartTone>,
}

impl SummaryDatum {
    /// `value` named `label`.
    pub fn new(label: impl Into<SharedString>, value: f64) -> Self {
        Self {
            label: label.into(),
            value,
            tone: None,
        }
    }

    /// Colors the datum's mark.
    #[must_use]
    pub const fn tone(mut self, tone: ChartTone) -> Self {
        self.tone = Some(tone);
        self
    }
}

/// One category of a [`SlopeChart`](crate::SlopeChart): its value before and after. `None` marks a
/// missing value, which is different from zero.
#[derive(Clone, Debug, PartialEq)]
pub struct SlopeDatum {
    /// Visible label.
    pub label: SharedString,
    /// Value in the first column.
    pub before: Option<f64>,
    /// Value in the second column.
    pub after: Option<f64>,
    /// Line color. Defaults to the series color of the datum's position.
    pub tone: Option<ChartTone>,
}

impl SlopeDatum {
    /// `label` going from `before` to `after`. Pass `None` for a missing value.
    pub fn new(
        label: impl Into<SharedString>,
        before: impl Into<Option<f64>>,
        after: impl Into<Option<f64>>,
    ) -> Self {
        Self {
            label: label.into(),
            before: before.into(),
            after: after.into(),
            tone: None,
        }
    }

    /// Colors the category's line.
    #[must_use]
    pub const fn tone(mut self, tone: ChartTone) -> Self {
        self.tone = Some(tone);
        self
    }
}

/// The value of a [`LegendItem`]: a number formatted by the legend, text shown as given, or
/// missing.
#[derive(Clone, Debug, PartialEq)]
pub enum LegendValue {
    /// A number. Non-finite numbers show as not available.
    Number(f64),
    /// Text shown as given. Blank text shows as not available.
    Text(SharedString),
    /// No value.
    Missing,
}

impl From<f64> for LegendValue {
    fn from(value: f64) -> Self {
        Self::Number(value)
    }
}

impl From<Option<f64>> for LegendValue {
    fn from(value: Option<f64>) -> Self {
        value.map_or(Self::Missing, Self::Number)
    }
}

impl From<&'static str> for LegendValue {
    fn from(value: &'static str) -> Self {
        Self::Text(value.into())
    }
}

impl From<String> for LegendValue {
    fn from(value: String) -> Self {
        Self::Text(value.into())
    }
}

impl From<SharedString> for LegendValue {
    fn from(value: SharedString) -> Self {
        Self::Text(value)
    }
}

/// An entry of a [`DataLegend`](crate::DataLegend): a swatch, a visible label and a value.
#[derive(Clone, Debug, PartialEq)]
pub struct LegendItem {
    /// Visible label. Entries with a blank label are left out.
    pub label: SharedString,
    /// The value.
    pub value: LegendValue,
    /// Swatch color. Defaults to the series color of the entry's position.
    pub tone: Option<ChartTone>,
    /// Draws an outlined swatch for a remainder or baseline instead of a color.
    pub muted: bool,
}

impl LegendItem {
    /// `label` showing `value`.
    pub fn new(label: impl Into<SharedString>, value: impl Into<LegendValue>) -> Self {
        Self {
            label: label.into(),
            value: value.into(),
            tone: None,
            muted: false,
        }
    }

    /// Colors the swatch.
    #[must_use]
    pub const fn tone(mut self, tone: ChartTone) -> Self {
        self.tone = Some(tone);
        self
    }

    /// Draws an outlined swatch, as for a remainder.
    #[must_use]
    pub const fn muted(mut self, muted: bool) -> Self {
        self.muted = muted;
        self
    }
}

/// Which way a [`MetricComparisonCard`](crate::MetricComparisonCard)'s change is good.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum MetricBetter {
    /// An increase is good.
    Higher,
    /// A decrease is good.
    Lower,
    /// The change isn't judged.
    #[default]
    Neutral,
}

/// What a chart can draw from its input.
#[derive(Clone, Debug, PartialEq)]
pub(crate) enum Chart<T> {
    /// The input breaks the chart's contract.
    Invalid,
    /// The input is valid but has nothing to draw.
    Empty,
    /// The model to draw.
    Ready(T),
}

fn is_blank(text: &str) -> bool {
    text.trim().is_empty()
}

/// `count` as a float. Counts above `u32::MAX` saturate, far past anything a chart draws.
pub(crate) fn as_f64(count: usize) -> f64 {
    f64::from(u32::try_from(count).unwrap_or(u32::MAX))
}

/// The whole units in a finite, non-negative `value`.
#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "the value is finite, non-negative and at most the unit count"
)]
pub(crate) fn whole(value: f64) -> usize {
    if value.is_finite() && value > 0. {
        value.floor() as usize
    } else {
        0
    }
}

/// Splits `count` whole units between `weights` with the largest remainder (Hamilton) method.
/// Ties go to the earlier weight. Weights must be finite and non-negative; when they sum to zero,
/// every share is zero.
pub(crate) fn allocate_largest_remainder(weights: &[f64], count: usize) -> Vec<usize> {
    let sum: f64 = weights.iter().sum();
    if !(sum.is_finite() && sum > 0.) || count == 0 {
        return vec![0; weights.len()];
    }

    let units = as_f64(count);
    let exact: Vec<f64> = weights.iter().map(|weight| weight / sum * units).collect();
    let mut shares: Vec<usize> = exact.iter().map(|value| whole(*value)).collect();
    let mut remaining = count.saturating_sub(shares.iter().sum());
    let mut order: Vec<(usize, f64)> = exact
        .iter()
        .enumerate()
        .filter(|(index, _)| weights[*index] > 0.)
        .map(|(index, value)| (index, value - value.floor()))
        .collect();
    order.sort_by(|left, right| right.1.total_cmp(&left.1).then(left.0.cmp(&right.0)));

    for (index, _) in order {
        if remaining == 0 {
            break;
        }
        shares[index] += 1;
        remaining -= 1;
    }

    shares
}

/// A waffle row: the datum at the same position, its exact share and its whole cells.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct WaffleRow {
    pub share: f64,
    pub cells: usize,
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Waffle {
    pub total: f64,
    pub rows: Vec<WaffleRow>,
    /// Cells not assigned to a row because the total exceeds the sum of the values.
    pub unfilled: usize,
    /// `total` minus the sum of the values.
    pub remainder: f64,
}

/// Assigns the 100 cells by share. `total` defaults to the sum; a larger total leaves cells
/// unfilled, and a smaller or non-positive one is invalid.
pub(crate) fn waffle(data: &[SummaryDatum], total: Option<f64>) -> Chart<Waffle> {
    if data.is_empty() {
        return Chart::Empty;
    }
    if data
        .iter()
        .any(|datum| is_blank(&datum.label) || !datum.value.is_finite() || datum.value < 0.)
    {
        return Chart::Invalid;
    }

    let sum: f64 = data.iter().map(|datum| datum.value).sum();
    // Finite values can still overflow when added together.
    if !sum.is_finite() {
        return Chart::Invalid;
    }
    if let Some(requested) = total
        && (!requested.is_finite() || requested <= 0. || requested < sum)
    {
        return Chart::Invalid;
    }

    let total = total.unwrap_or(sum);
    if total <= 0. {
        return Chart::Empty;
    }

    let remainder = total - sum;
    let mut weights: Vec<f64> = data.iter().map(|datum| datum.value).collect();
    // The unfilled remainder takes part in the allocation, so the filled cells stay proportional.
    if remainder > 0. {
        weights.push(remainder);
    }
    let cells = allocate_largest_remainder(&weights, WAFFLE_CELLS);
    let rows: Vec<WaffleRow> = data
        .iter()
        .zip(&cells)
        .map(|(datum, cells)| WaffleRow {
            share: datum.value / total,
            cells: *cells,
        })
        .collect();
    let filled: usize = rows.iter().map(|row| row.cells).sum();

    Chart::Ready(Waffle {
        total,
        rows,
        unfilled: WAFFLE_CELLS - filled,
        remainder,
    })
}

/// A slope row: the datum at the same position, placed on the shared domain from 0 (top) to 1
/// (bottom).
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct SlopeRow {
    pub before: Option<f64>,
    pub after: Option<f64>,
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Slope {
    pub min: f64,
    pub max: f64,
    pub rows: Vec<SlopeRow>,
}

/// One domain for both columns, so the slopes compare honestly. A supplied bound that would clip a
/// value is invalid.
fn slope_domain(values: &[f64], min: Option<f64>, max: Option<f64>) -> Option<(f64, f64)> {
    if min.is_some_and(|min| !min.is_finite()) || max.is_some_and(|max| !max.is_finite()) {
        return None;
    }
    if let (Some(min), Some(max)) = (min, max)
        && min >= max
    {
        return None;
    }

    let (low, high) = if values.is_empty() {
        let low = min.unwrap_or_else(|| max.unwrap_or(0.).min(0.));
        (low, max.unwrap_or(low + 1.))
    } else {
        values
            .iter()
            .fold((f64::INFINITY, f64::NEG_INFINITY), |(low, high), value| {
                (low.min(*value), high.max(*value))
            })
    };

    let lower = min.unwrap_or_else(|| low.min(max.unwrap_or(low)));
    let mut upper = max.unwrap_or_else(|| high.max(lower));
    if !values.is_empty() && (low < lower || high > upper) {
        return None;
    }
    if upper <= lower {
        let step = lower.abs();
        upper = lower + if step > 0. { step } else { 1. };
    }
    if !(upper - lower).is_finite() || upper <= lower {
        return None;
    }

    Some((lower, upper))
}

/// Places every value on a shared domain. Non-finite values and blank labels are invalid; a chart
/// whose values are all missing is empty.
pub(crate) fn slope(data: &[SlopeDatum], min: Option<f64>, max: Option<f64>) -> Chart<Slope> {
    if data.is_empty() {
        return Chart::Empty;
    }
    let finite = |value: Option<f64>| value.is_none_or(f64::is_finite);
    if data
        .iter()
        .any(|datum| is_blank(&datum.label) || !finite(datum.before) || !finite(datum.after))
    {
        return Chart::Invalid;
    }

    let values: Vec<f64> = data
        .iter()
        .flat_map(|datum| [datum.before, datum.after])
        .flatten()
        .collect();
    let Some((min, max)) = slope_domain(&values, min, max) else {
        return Chart::Invalid;
    };
    if values.is_empty() {
        return Chart::Empty;
    }

    let position = |value: Option<f64>| value.map(|value| 1. - (value - min) / (max - min));
    let rows = data
        .iter()
        .map(|datum| SlopeRow {
            before: position(datum.before),
            after: position(datum.after),
        })
        .collect();

    Chart::Ready(Slope { min, max, rows })
}

/// Horizontal alignment of a radar spoke's number.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Anchor {
    Start,
    Middle,
    End,
}

/// A radar spoke in a unit square: the value's point, the spoke's tip and its number's position.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct RadarAxis {
    pub point: (f64, f64),
    pub tip: (f64, f64),
    pub label: (f64, f64),
    pub anchor: Anchor,
}

#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Radar {
    pub max: f64,
    pub axes: Vec<RadarAxis>,
    /// Grid rings at a quarter, half, three quarters and all of `max`.
    pub rings: Vec<Vec<(f64, f64)>>,
}

/// The radar maximum: anything but a positive finite number falls back to 100.
pub(crate) fn radar_max(max: Option<f64>) -> f64 {
    max.filter(|max| max.is_finite() && *max > 0.)
        .unwrap_or(DEFAULT_RADAR_MAX)
}

fn spoke(index: usize, count: usize, radius: f64) -> (f64, f64) {
    let angle = -FRAC_PI_2 + as_f64(index) / as_f64(count) * TAU;
    (
        RADAR_CENTER + angle.cos() * radius,
        RADAR_CENTER + angle.sin() * radius,
    )
}

/// One spoke per datum in a unit square, starting at the top and going clockwise. Values are
/// clamped to zero through `max`. A radar needs three or more finite values.
pub(crate) fn radar(data: &[SummaryDatum], max: Option<f64>) -> Option<Radar> {
    let count = data.len();
    if count < 3 || data.iter().any(|datum| !datum.value.is_finite()) {
        return None;
    }

    let max = radar_max(max);
    let axes = data
        .iter()
        .enumerate()
        .map(|(index, datum)| {
            let ratio = (datum.value / max).clamp(0., 1.);
            let angle = -FRAC_PI_2 + as_f64(index) / as_f64(count) * TAU;
            let cos = angle.cos();
            let anchor = if cos > 0.2 {
                Anchor::Start
            } else if cos < -0.2 {
                Anchor::End
            } else {
                Anchor::Middle
            };
            RadarAxis {
                point: spoke(index, count, ratio * RADAR_RADIUS),
                tip: spoke(index, count, RADAR_RADIUS),
                label: spoke(index, count, RADAR_LABEL_RADIUS),
                anchor,
            }
        })
        .collect();
    let rings = RADAR_RINGS
        .iter()
        .map(|ring| {
            (0..count)
                .map(|index| spoke(index, count, ring * RADAR_RADIUS))
                .collect()
        })
        .collect();

    Some(Radar { max, axes, rings })
}

/// The radar's center in its unit square.
pub(crate) const fn radar_center() -> (f64, f64) {
    (RADAR_CENTER, RADAR_CENTER)
}

/// A treemap tile in fractions of the plot. `key` numbers tiles from largest to smallest, and
/// `index` is the datum's position.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Tile {
    pub key: usize,
    pub index: usize,
    pub value: f64,
    pub share: f64,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

/// The split index in `(start, end)` that best balances the two halves of a prefix-summed range.
fn balanced_split(prefix: &[f64], start: usize, end: usize) -> usize {
    let base = prefix[start];
    let half = (prefix[end] - base) / 2.;
    let (mut low, mut high) = (start + 1, end - 1);

    while low < high {
        let middle = low + (high - low) / 2;
        if prefix[middle] - base < half {
            low = middle + 1;
        } else {
            high = middle;
        }
    }

    let before = low - 1;
    if before > start && half - (prefix[before] - base) < prefix[low] - base - half {
        before
    } else {
        low
    }
}

/// Lays positive values out as a flat treemap whose tile areas match their shares. Items are
/// sorted by value, then split into two groups of near-equal sums along the longer side until each
/// group holds one item. An explicit stack and prefix sums keep it `O(n log n)` for any input.
///
/// Negative or non-finite values, or a total that overflows, are invalid; no positive value is
/// empty. `aspect` is the plot's width over its height.
pub(crate) fn treemap(data: &[SummaryDatum], aspect: f64) -> Chart<Vec<Tile>> {
    if data
        .iter()
        .any(|datum| !datum.value.is_finite() || datum.value < 0.)
    {
        return Chart::Invalid;
    }

    let mut items: Vec<(usize, f64)> = data
        .iter()
        .enumerate()
        .filter(|(_, datum)| datum.value > 0.)
        .map(|(index, datum)| (index, datum.value))
        .collect();
    if items.is_empty() {
        return Chart::Empty;
    }
    items.sort_by(|left, right| right.1.total_cmp(&left.1).then(left.0.cmp(&right.0)));

    let mut prefix = Vec::with_capacity(items.len() + 1);
    prefix.push(0.);
    for (_, value) in &items {
        prefix.push(prefix[prefix.len() - 1] + value);
    }
    let total = prefix[items.len()];
    if !total.is_finite() {
        return Chart::Invalid;
    }

    let ratio = if aspect.is_finite() && aspect > 0. {
        aspect
    } else {
        1.
    };
    let mut tiles = Vec::with_capacity(items.len());
    let mut stack = vec![(0, items.len(), 0., 0., 1., 1.)];

    while let Some((start, end, x, y, width, height)) = stack.pop() {
        if end - start == 1 {
            let (index, value) = items[start];
            tiles.push(Tile {
                key: start + 1,
                index,
                value,
                share: value / total,
                x,
                y,
                width,
                height,
            });
            continue;
        }

        let split = balanced_split(&prefix, start, end);
        let sum = prefix[end] - prefix[start];
        // Tiny values can vanish next to a large running sum; split those groups by count instead.
        let fraction = if sum > 0. {
            (prefix[split] - prefix[start]) / sum
        } else {
            as_f64(split - start) / as_f64(end - start)
        };

        if width * ratio >= height {
            let first = width * fraction;
            stack.push((split, end, x + first, y, width - first, height));
            stack.push((start, split, x, y, first, height));
        } else {
            let first = height * fraction;
            stack.push((split, end, x, y + first, width, height - first));
            stack.push((start, split, x, y, width, first));
        }
    }

    tiles.sort_by_key(|tile| tile.key);
    Chart::Ready(tiles)
}

/// The position, from 0 to 1, of stop `index` of `count` evenly spaced stops.
pub(crate) fn scale_position(index: usize, count: usize) -> f64 {
    if count < 2 {
        0.
    } else {
        as_f64(index) / as_f64(count - 1)
    }
}

/// A clamped reading on a range, for [`GaugeChart`](crate::GaugeChart) and
/// [`ProgressRing`](crate::ProgressRing).
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct Radial {
    /// The value clamped to the range.
    pub current: f64,
    /// Share of the range, from 0 to 1.
    pub fraction: f64,
}

impl Radial {
    /// The share of the range as a percentage with at most one decimal, such as `64%` or `62.5%`.
    pub fn percent_text(&self) -> String {
        let percent = (self.fraction * 1000.).round() / 10.;
        format!("{}%", format_plain(percent))
    }
}

/// Clamps `value` to `min..=max`. A non-finite value or an empty, reversed or overflowing range
/// has no reading.
pub(crate) fn radial(value: f64, min: f64, max: f64) -> Option<Radial> {
    let span = max - min;
    if !span.is_finite() || span <= 0. || !value.is_finite() {
        return None;
    }
    let current = value.clamp(min, max);
    Some(Radial {
        current,
        fraction: ((current - min) / span).clamp(0., 1.),
    })
}

/// How a [`MetricComparisonCard`](crate::MetricComparisonCard) colors its change.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum ChangeTone {
    Neutral,
    Success,
    Danger,
}

/// `value - previous`, when both are finite and the difference is too.
pub(crate) fn comparison_change(value: f64, previous: f64) -> Option<f64> {
    let change = value - previous;
    change.is_finite().then_some(change)
}

/// The tone of `change`: neutral for no change or a neutral judgment.
pub(crate) fn change_tone(change: f64, better: MetricBetter) -> ChangeTone {
    let good = match better {
        MetricBetter::Higher => change > 0.,
        MetricBetter::Lower => change < 0.,
        MetricBetter::Neutral => return ChangeTone::Neutral,
    };
    if change == 0. || change.is_nan() {
        ChangeTone::Neutral
    } else if good {
        ChangeTone::Success
    } else {
        ChangeTone::Danger
    }
}

/// `formatted` with a leading `+` when `change` is positive. Negative numbers carry their own sign.
pub(crate) fn signed(change: f64, formatted: &str) -> String {
    if change > 0. {
        format!("+{formatted}")
    } else {
        formatted.to_string()
    }
}

/// A number the way JavaScript's `String` writes it, such as `48`, `0.5` or `-3`.
pub(crate) fn format_plain(value: f64) -> String {
    if value == 0. {
        // Also covers negative zero, which JavaScript writes as `0`.
        "0".to_string()
    } else if value.is_nan() {
        "NaN".to_string()
    } else if value.is_infinite() {
        (if value > 0. { "∞" } else { "-∞" }).to_string()
    } else {
        format!("{value}")
    }
}

/// A number with thousands separators and at most three decimals, such as `1,234.5`, like
/// `Intl.NumberFormat('en-US')`.
pub(crate) fn format_grouped(value: f64) -> String {
    if !value.is_finite() {
        return format_plain(value);
    }
    let magnitude = value.abs();
    let digits = if magnitude >= GROUPED_EXACT_LIMIT {
        format!("{:.0}", magnitude.round())
    } else {
        format_plain((magnitude * 1000.).round() / 1000.)
    };
    let (integer, fraction) = digits.split_once('.').unwrap_or((digits.as_str(), ""));

    let mut out = String::with_capacity(digits.len() + digits.len() / 3 + 1);
    if value < 0.
        && digits
            .bytes()
            .any(|byte| byte.is_ascii_digit() && byte != b'0')
    {
        out.push('-');
    }
    for (position, digit) in integer.chars().enumerate() {
        if position > 0 && (integer.len() - position).is_multiple_of(3) {
            out.push(',');
        }
        out.push(digit);
    }
    if !fraction.is_empty() {
        out.push('.');
        out.push_str(fraction);
    }
    out
}

/// A share from 0 to 1 as a whole or one-decimal percentage, such as `48%` or `33.3%`.
pub(crate) fn format_percent(share: f64) -> String {
    if !share.is_finite() {
        return String::new();
    }
    let percent = (share * 1000.).round() / 10.;
    format!("{percent}%")
}

/// A closed polygon approximating a circle of `radius` around `center`.
pub(crate) fn circle(center: (f64, f64), radius: f64) -> Vec<(f64, f64)> {
    const SEGMENTS: usize = 24;
    (0..SEGMENTS)
        .map(|step| {
            let angle = as_f64(step) / as_f64(SEGMENTS) * TAU;
            (
                center.0 + angle.cos() * radius,
                center.1 + angle.sin() * radius,
            )
        })
        .collect()
}

/// The four corners of a line from `from` to `to` drawn `width` wide.
pub(crate) fn segment(from: (f64, f64), to: (f64, f64), width: f64) -> [(f64, f64); 4] {
    let (dx, dy) = (to.0 - from.0, to.1 - from.1);
    let length = dx.hypot(dy);
    let (nx, ny) = if length > 0. {
        (-dy / length * width / 2., dx / length * width / 2.)
    } else {
        (0., 0.)
    };
    [
        (from.0 + nx, from.1 + ny),
        (to.0 + nx, to.1 + ny),
        (to.0 - nx, to.1 - ny),
        (from.0 - nx, from.1 - ny),
    ]
}

/// The point at `angle` on a circle of `radius` around `center`. Angles grow clockwise on screen,
/// with zero pointing right.
pub(crate) fn on_circle(center: (f64, f64), radius: f64, angle: f64) -> (f64, f64) {
    (
        center.0 + angle.cos() * radius,
        center.1 + angle.sin() * radius,
    )
}

/// A band `thickness` wide along an arc of `radius` from `start` sweeping `sweep` radians
/// clockwise: the outer edge forward, then the inner edge back. A full turn draws a ring.
pub(crate) fn arc_band(
    center: (f64, f64),
    radius: f64,
    thickness: f64,
    start: f64,
    sweep: f64,
) -> Vec<(f64, f64)> {
    let sweep = sweep.clamp(0., TAU);
    let steps = whole((sweep / TAU * 96.).ceil()).max(2);
    let (outer, inner) = (radius + thickness / 2., radius - thickness / 2.);
    let angle = |step: usize| start + sweep * as_f64(step) / as_f64(steps);
    let mut points: Vec<(f64, f64)> = (0..=steps)
        .map(|step| on_circle(center, outer, angle(step)))
        .collect();
    points.extend(
        (0..=steps)
            .rev()
            .map(|step| on_circle(center, inner, angle(step))),
    );
    points
}

/// Gauge arcs start at the left and sweep over the top.
pub(crate) const GAUGE_START: f64 = PI;
/// Gauge arcs cover half a turn.
pub(crate) const GAUGE_SWEEP: f64 = PI;
/// Ring arcs start at the top and sweep clockwise.
pub(crate) const RING_START: f64 = -FRAC_PI_2;
/// Ring arcs cover a full turn.
pub(crate) const RING_SWEEP: f64 = TAU;

#[cfg(test)]
mod tests {
    use super::*;

    fn datum(label: &str, value: f64) -> SummaryDatum {
        SummaryDatum::new(label.to_string(), value)
    }

    fn close(left: f64, right: f64) -> bool {
        (left - right).abs() < 1e-9
    }

    #[test]
    fn largest_remainder_fills_every_unit_deterministically() {
        assert_eq!(allocate_largest_remainder(&[1., 1., 1.], 100), [34, 33, 33]);
        assert_eq!(
            allocate_largest_remainder(&[48., 32., 20.], 100),
            [48, 32, 20]
        );
        assert_eq!(allocate_largest_remainder(&[0., 0.], 100), [0, 0]);
        assert_eq!(allocate_largest_remainder(&[0., 5.], 100), [0, 100]);
        assert_eq!(allocate_largest_remainder(&[1., 2.], 0), [0, 0]);
        assert_eq!(
            allocate_largest_remainder(&[f64::MAX, f64::MAX], 100),
            [0, 0]
        );
    }

    #[test]
    fn waffle_assigns_one_hundred_cells_by_share() {
        let data = [
            datum("Search", 48.),
            datum("Direct", 32.),
            datum("Referral", 20.),
        ];
        let Chart::Ready(model) = waffle(&data, None) else {
            panic!("valid waffle");
        };
        let cells: Vec<usize> = model.rows.iter().map(|row| row.cells).collect();
        assert_eq!(cells, [48, 32, 20]);
        assert_eq!(model.unfilled, 0);
        assert!(close(model.rows[0].share, 0.48));

        let Chart::Ready(partial) = waffle(&[datum("Done", 1.), datum("Doing", 2.)], Some(12.))
        else {
            panic!("valid waffle with total");
        };
        let filled: usize = partial.rows.iter().map(|row| row.cells).sum();
        assert_eq!(filled + partial.unfilled, WAFFLE_CELLS);
        assert_eq!(partial.unfilled, 75);
        assert!(close(partial.remainder, 9.));
    }

    #[test]
    fn waffle_rejects_bad_input_and_reports_empty_data() {
        assert_eq!(waffle(&[], None), Chart::Empty);
        assert_eq!(
            waffle(&[datum("A", 0.), datum("B", 0.)], None),
            Chart::Empty
        );
        assert_eq!(waffle(&[datum("A", -1.)], None), Chart::Invalid);
        assert_eq!(waffle(&[datum("A", f64::NAN)], None), Chart::Invalid);
        assert_eq!(waffle(&[datum("  ", 1.)], None), Chart::Invalid);
        assert_eq!(waffle(&[datum("A", 5.)], Some(4.)), Chart::Invalid);
        assert_eq!(waffle(&[datum("A", 5.)], Some(0.)), Chart::Invalid);
        assert_eq!(
            waffle(&[datum("A", 5.)], Some(f64::INFINITY)),
            Chart::Invalid
        );
        assert_eq!(
            waffle(&[datum("A", f64::MAX), datum("B", f64::MAX)], None),
            Chart::Invalid
        );
    }

    #[test]
    fn slope_shares_one_domain_and_keeps_missing_values() {
        let data = [
            SlopeDatum::new("Search", 38., 48.),
            SlopeDatum::new("Direct", 42., None),
        ];
        let Chart::Ready(model) = slope(&data, None, None) else {
            panic!("valid slope");
        };
        assert!(close(model.min, 38.) && close(model.max, 48.));
        assert_eq!(model.rows[0].before, Some(1.));
        assert_eq!(model.rows[0].after, Some(0.));
        assert!(
            model.rows[1]
                .before
                .is_some_and(|before| close(before, 0.6))
        );
        assert_eq!(model.rows[1].after, None);

        let Chart::Ready(flat) = slope(&[SlopeDatum::new("A", 5., 5.)], None, None) else {
            panic!("flat slope");
        };
        assert!(close(flat.min, 5.) && close(flat.max, 10.));

        let Chart::Ready(fixed) = slope(&data, Some(0.), Some(100.)) else {
            panic!("fixed domain");
        };
        assert!(fixed.rows[0].after.is_some_and(|after| close(after, 0.52)));
    }

    #[test]
    fn slope_rejects_bad_input_and_reports_empty_data() {
        assert_eq!(slope(&[], None, None), Chart::Empty);
        assert_eq!(
            slope(&[SlopeDatum::new("A", None, None)], None, None),
            Chart::Empty
        );
        assert_eq!(
            slope(&[SlopeDatum::new("A", f64::NAN, 1.)], None, None),
            Chart::Invalid
        );
        assert_eq!(
            slope(&[SlopeDatum::new("", 1., 2.)], None, None),
            Chart::Invalid
        );
        // A domain that clips a value would misstate the comparison.
        assert_eq!(
            slope(&[SlopeDatum::new("A", 1., 20.)], Some(0.), Some(10.)),
            Chart::Invalid
        );
        assert_eq!(
            slope(&[SlopeDatum::new("A", 1., 2.)], Some(5.), Some(5.)),
            Chart::Invalid
        );
        assert_eq!(
            slope(&[SlopeDatum::new("A", -f64::MAX, f64::MAX)], None, None),
            Chart::Invalid
        );
    }

    #[test]
    fn radar_needs_three_finite_axes_and_clamps_values() {
        assert!(radar(&[datum("A", 1.), datum("B", 2.)], None).is_none());
        assert!(
            radar(
                &[datum("A", 1.), datum("B", 2.), datum("C", f64::NAN)],
                None
            )
            .is_none()
        );

        let data = [datum("Speed", 4.), datum("Quality", 9.), datum("Cost", -2.)];
        let model = radar(&data, Some(5.)).expect("valid radar");
        assert!(close(model.max, 5.));
        let ratios: Vec<f64> = model
            .axes
            .iter()
            .map(|axis| {
                let (x, y) = (axis.point.0 - RADAR_CENTER, axis.point.1 - RADAR_CENTER);
                x.hypot(y) / RADAR_RADIUS
            })
            .collect();
        assert!(close(ratios[0], 0.8) && close(ratios[1], 1.) && close(ratios[2], 0.));
        assert_eq!(model.rings.len(), 4);
        // The first spoke points straight up.
        assert!(close(model.axes[0].tip.0, 0.5) && close(model.axes[0].tip.1, 0.16));
        assert_eq!(model.axes[0].anchor, Anchor::Middle);
        assert_eq!(model.axes[1].anchor, Anchor::Start);
        assert_eq!(model.axes[2].anchor, Anchor::End);
        assert!(close(radar_max(Some(f64::NAN)), 100.));
        assert!(close(radar_max(Some(-3.)), 100.));
    }

    #[test]
    fn treemap_areas_match_shares_and_cover_the_plot() {
        let data = [
            datum("A", 6.),
            datum("B", 0.),
            datum("C", 3.),
            datum("D", 1.),
        ];
        let Chart::Ready(tiles) = treemap(&data, 1.6) else {
            panic!("valid treemap");
        };
        assert_eq!(tiles.len(), 3);
        assert_eq!(tiles[0].index, 0);
        assert_eq!(tiles[1].index, 2);
        let mut area = 0.;
        for tile in &tiles {
            assert!(close(tile.width * tile.height, tile.share));
            area += tile.width * tile.height;
        }
        assert!(close(area, 1.));
    }

    #[test]
    fn treemap_rejects_bad_input_and_handles_large_data() {
        assert_eq!(treemap(&[], 1.6), Chart::Empty);
        assert_eq!(treemap(&[datum("A", 0.)], 1.6), Chart::Empty);
        assert_eq!(treemap(&[datum("A", -1.)], 1.6), Chart::Invalid);
        assert_eq!(treemap(&[datum("A", f64::INFINITY)], 1.6), Chart::Invalid);
        assert_eq!(
            treemap(&[datum("A", f64::MAX), datum("B", f64::MAX)], 1.6),
            Chart::Invalid
        );

        let many: Vec<SummaryDatum> = (0..20_000)
            .map(|index| datum("x", as_f64(index % 97 + 1)))
            .collect();
        let Chart::Ready(tiles) = treemap(&many, f64::NAN) else {
            panic!("large treemap");
        };
        assert_eq!(tiles.len(), many.len());
    }

    #[test]
    fn radial_clamps_and_rejects_empty_ranges() {
        let reading = radial(64., 0., 100.).expect("reading");
        assert_eq!(reading.percent_text(), "64%");
        let over = radial(140., 0., 100.).expect("clamped");
        assert!(close(over.current, 100.) && close(over.fraction, 1.));
        assert_eq!(radial(18., 0., 24.).expect("ring").percent_text(), "75%");
        assert_eq!(radial(1., 0., 3.).expect("third").percent_text(), "33.3%");
        assert!(radial(f64::NAN, 0., 100.).is_none());
        assert!(radial(1., 5., 5.).is_none());
        assert!(radial(1., 10., 0.).is_none());
        assert!(radial(1., -f64::MAX, f64::MAX).is_none());
    }

    #[test]
    fn comparisons_judge_the_change_by_direction() {
        assert_eq!(comparison_change(18., 14.), Some(4.));
        assert_eq!(comparison_change(f64::NAN, 14.), None);
        assert_eq!(change_tone(4., MetricBetter::Higher), ChangeTone::Success);
        assert_eq!(change_tone(4., MetricBetter::Lower), ChangeTone::Danger);
        assert_eq!(change_tone(-4., MetricBetter::Lower), ChangeTone::Success);
        assert_eq!(change_tone(0., MetricBetter::Higher), ChangeTone::Neutral);
        assert_eq!(change_tone(4., MetricBetter::Neutral), ChangeTone::Neutral);
        assert_eq!(signed(4., "4"), "+4");
        assert_eq!(signed(-4., "-4"), "-4");
    }

    #[test]
    fn numbers_format_like_the_web() {
        assert_eq!(format_plain(48.), "48");
        assert_eq!(format_plain(-0.), "0");
        assert_eq!(format_plain(0.5), "0.5");
        assert_eq!(format_grouped(1_234_567.891_2), "1,234,567.891");
        assert_eq!(format_grouped(-1_000.), "-1,000");
        assert_eq!(format_grouped(-0.000_1), "0");
        assert_eq!(format_grouped(999.), "999");
        assert_eq!(format_grouped(1e20), "100,000,000,000,000,000,000");
        assert_eq!(format_percent(0.48), "48%");
        assert_eq!(format_percent(1. / 3.), "33.3%");
        assert_eq!(format_percent(f64::NAN), "");
    }

    #[test]
    fn geometry_helpers_stay_on_their_shapes() {
        assert!(close(scale_position(0, 3), 0.) && close(scale_position(2, 3), 1.));
        assert!(close(scale_position(0, 1), 0.));
        let band = arc_band((0., 0.), 10., 2., GAUGE_START, GAUGE_SWEEP);
        for point in &band {
            let distance = point.0.hypot(point.1);
            assert!((9. - 1e-9..=11. + 1e-9).contains(&distance));
            assert!(point.1 <= 1e-9, "gauge arcs stay above the center");
        }
        let line = segment((0., 0.), (10., 0.), 2.);
        assert!(close(line[0].1, 1.) && close(line[2].1, -1.));
        assert_eq!(circle((0., 0.), 1.).len(), 24);
        assert_eq!(resolve_tone(None, 9), ChartTone::Series2);
        assert_eq!(resolve_tone(Some(ChartTone::Danger), 0), ChartTone::Danger);
    }
}
