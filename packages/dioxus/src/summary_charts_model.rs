//! Pure models behind the summary charts: input types, validation, and geometry. They port the
//! shared helpers in `packages/core/src/{summary-chart-model,radar-treemap,radial}.ts`.

use crate::ChartTone;

/// Cells in a [`WaffleChart`](super::WaffleChart): a ten by ten grid where each cell is one percent.
pub const WAFFLE_CELL_COUNT: usize = 100;

/// Default outer value of a [`RadarChart`](super::RadarChart).
pub const DEFAULT_RADAR_MAX: f64 = 100.0;

/// Longest color expression a [`ColorScale`](super::ColorScale) accepts.
pub const MAX_SCALE_COLOR_LENGTH: usize = 200;

const RADAR_CENTER: f64 = 100.0;
const RADAR_RADIUS: f64 = 68.0;
const RADAR_LABEL_RADIUS: f64 = 84.0;
const RADAR_RINGS: [f64; 4] = [0.25, 0.5, 0.75, 1.0];
const TREEMAP_ASPECT: f64 = 1.6;

/// One labeled amount, used by [`WaffleChart`](super::WaffleChart), [`Treemap`](super::Treemap),
/// and [`RadarChart`](super::RadarChart).
#[derive(Clone, Debug, PartialEq)]
pub struct SummaryDatum {
    /// Visible label.
    pub label: String,
    /// The amount.
    pub value: f64,
    /// Explicit tone; defaults to the series color for the position.
    pub tone: Option<ChartTone>,
}

impl SummaryDatum {
    /// A datum with the series tone for its position.
    pub fn new(label: impl Into<String>, value: f64) -> Self {
        Self {
            label: label.into(),
            value,
            tone: None,
        }
    }

    /// Sets an explicit tone.
    #[must_use]
    pub fn with_tone(mut self, tone: ChartTone) -> Self {
        self.tone = Some(tone);
        self
    }
}

/// One row of a [`SlopeChart`](super::SlopeChart). `None` marks an unavailable endpoint.
#[derive(Clone, Debug, PartialEq)]
pub struct SlopeDatum {
    /// Visible label.
    pub label: String,
    /// Value in the first column.
    pub before: Option<f64>,
    /// Value in the second column.
    pub after: Option<f64>,
    /// Explicit tone; defaults to the series color for the position.
    pub tone: Option<ChartTone>,
}

impl SlopeDatum {
    /// A row with both endpoints; pass `None` for a missing one.
    pub fn new(
        label: impl Into<String>,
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

    /// Sets an explicit tone.
    #[must_use]
    pub fn with_tone(mut self, tone: ChartTone) -> Self {
        self.tone = Some(tone);
        self
    }
}

/// A fixed shared domain for a [`SlopeChart`](super::SlopeChart). Unset bounds come from the data.
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct SlopeDomain {
    /// Lower bound.
    pub min: Option<f64>,
    /// Upper bound.
    pub max: Option<f64>,
}

/// The value of a [`DataLegendItem`].
#[derive(Clone, Debug, PartialEq)]
pub enum DataLegendValue {
    /// A number, shown with the legend's formatter. Non-finite numbers show "not available".
    Number(f64),
    /// Text shown as given. Blank text shows "not available".
    Text(String),
    /// No value; shows "not available".
    Missing,
}

impl From<f64> for DataLegendValue {
    fn from(value: f64) -> Self {
        Self::Number(value)
    }
}

impl From<Option<f64>> for DataLegendValue {
    fn from(value: Option<f64>) -> Self {
        value.map_or(Self::Missing, Self::Number)
    }
}

impl From<&str> for DataLegendValue {
    fn from(value: &str) -> Self {
        Self::Text(value.to_string())
    }
}

impl From<String> for DataLegendValue {
    fn from(value: String) -> Self {
        Self::Text(value)
    }
}

/// One entry of a [`DataLegend`](super::DataLegend).
#[derive(Clone, Debug, PartialEq)]
pub struct DataLegendItem {
    /// Visible label. Entries with a blank label are skipped.
    pub label: String,
    /// Visible value.
    pub value: DataLegendValue,
    /// Explicit tone; defaults to the series color for the position.
    pub tone: Option<ChartTone>,
    /// Draws an outlined swatch, for a remainder or baseline entry.
    pub muted: bool,
}

impl DataLegendItem {
    /// An entry with the series tone for its position.
    pub fn new(label: impl Into<String>, value: impl Into<DataLegendValue>) -> Self {
        Self {
            label: label.into(),
            value: value.into(),
            tone: None,
            muted: false,
        }
    }

    /// Sets an explicit tone.
    #[must_use]
    pub fn with_tone(mut self, tone: ChartTone) -> Self {
        self.tone = Some(tone);
        self
    }

    /// Draws an outlined swatch instead of a tone color.
    #[must_use]
    pub fn muted(mut self) -> Self {
        self.muted = true;
        self
    }
}

/// One stop of a [`ColorScale`](super::ColorScale).
#[derive(Clone, Debug, PartialEq)]
pub struct ColorScaleStop {
    /// Visible label.
    pub label: String,
    /// A CSS color, such as `hsl(var(--success))` or `#16a34a`.
    pub color: String,
}

impl ColorScaleStop {
    /// A stop with a label and a CSS color.
    pub fn new(label: impl Into<String>, color: impl Into<String>) -> Self {
        Self {
            label: label.into(),
            color: color.into(),
        }
    }
}

/// Which direction of change a [`MetricComparisonCard`](super::MetricComparisonCard) treats as good.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum MetricBetter {
    /// An increase is positive.
    Higher,
    /// A decrease is positive.
    Lower,
    /// No judgement; the difference stays neutral.
    #[default]
    Neutral,
}

/// Tone of a metric difference.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MetricChangeTone {
    /// No change or no judgement.
    Neutral,
    /// The change goes in the better direction.
    Success,
    /// The change goes in the worse direction.
    Danger,
}

fn has_label(label: &str) -> bool {
    !label.trim().is_empty()
}

fn round3(value: f64) -> f64 {
    (value * 1000.0).round() / 1000.0
}

/// A count as a float; counts past `u32::MAX` saturate, far beyond any drawable chart.
fn count_f64(value: usize) -> f64 {
    u32::try_from(value).map_or(f64::from(u32::MAX), f64::from)
}

/// The floor of a non-negative share that is at most the allocated unit count.
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn floor_units(value: f64) -> usize {
    value.floor().max(0.0) as usize
}

/// CSS color for a chart tone, read from the shared chart and status tokens.
pub fn summary_tone_color(tone: Option<ChartTone>, index: usize) -> String {
    let resolved = ChartTone::resolve(tone, index);
    let name = resolved.as_str();

    if name.starts_with("series-") {
        format!("hsl(var(--chart-{name}))")
    } else if name == "neutral" {
        "hsl(var(--ink-soft))".to_string()
    } else {
        format!("hsl(var(--{name}))")
    }
}

/// Writes a number like JavaScript's `String(value)` for the ranges charts use.
pub fn format_summary_number(value: f64) -> String {
    if value.is_nan() {
        return "NaN".to_string();
    }

    if value.is_infinite() {
        return if value > 0.0 { "Infinity" } else { "-Infinity" }.to_string();
    }

    if value == 0.0 {
        return "0".to_string();
    }

    format!("{value}")
}

/// Writes a number like `Intl.NumberFormat("en-US")`: comma grouping and up to three fraction
/// digits.
pub fn format_grouped_summary_number(value: f64) -> String {
    if !value.is_finite() {
        return format_summary_number(value);
    }

    let fixed = format!("{:.3}", value.abs());
    let (integer, fraction) = fixed.split_once('.').unwrap_or((fixed.as_str(), ""));
    let fraction = fraction.trim_end_matches('0');
    let mut out = String::with_capacity(fixed.len() + integer.len() / 3 + 1);
    let negative = value < 0.0 && (integer != "0" || !fraction.is_empty());

    if negative {
        out.push('-');
    }

    for (index, digit) in integer.chars().enumerate() {
        if index > 0 && (integer.len() - index).is_multiple_of(3) {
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

/// Formats a share from 0 to 1 as a whole or one-decimal percentage, such as `48%` or `33.3%`.
pub fn format_summary_percent(share: f64) -> String {
    if !share.is_finite() {
        return String::new();
    }

    let percent = (share * 1000.0).round() / 10.0;

    format!("{percent}%")
}

/// Splits `count` whole units between `weights` with the largest remainder (Hamilton) method.
/// Ties go to the earlier weight. Weights must be finite and non-negative; when they sum to zero
/// every share is zero.
pub fn allocate_largest_remainder(weights: &[f64], count: usize) -> Vec<usize> {
    let sum: f64 = weights.iter().sum();

    if sum <= 0.0 || !sum.is_finite() || count == 0 {
        return vec![0; weights.len()];
    }

    let units = count_f64(count);
    let exact: Vec<f64> = weights.iter().map(|weight| weight / sum * units).collect();
    let mut shares: Vec<usize> = exact.iter().map(|value| floor_units(*value)).collect();
    let assigned: usize = shares.iter().sum();
    let mut remaining = count.saturating_sub(assigned);
    let mut order: Vec<(usize, f64)> = exact
        .iter()
        .enumerate()
        .filter(|(index, _)| weights[*index] > 0.0)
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

/// One part of a [`WaffleModel`].
#[derive(Clone, Debug, PartialEq)]
pub struct WaffleRow {
    /// Visible label.
    pub label: String,
    /// The amount.
    pub value: f64,
    /// Resolved tone.
    pub tone: ChartTone,
    /// Exact share of the total, from 0 to 1.
    pub share: f64,
    /// Whole cells assigned with the largest remainder method.
    pub cells: usize,
}

/// The validated cells of a waffle chart.
#[derive(Clone, Debug, PartialEq)]
pub struct WaffleModel {
    /// False when a value, label, or total is unusable.
    pub valid: bool,
    /// True for valid input with nothing to draw.
    pub empty: bool,
    /// The whole the values belong to.
    pub total: f64,
    /// Parts in input order.
    pub rows: Vec<WaffleRow>,
    /// Cells left for the remainder when `total` exceeds the sum.
    pub unfilled: usize,
}

impl WaffleModel {
    fn blank(valid: bool) -> Self {
        Self {
            valid,
            empty: valid,
            total: 0.0,
            rows: Vec::new(),
            unfilled: WAFFLE_CELL_COUNT,
        }
    }

    /// The amount left over when `total` exceeds the sum of the values.
    pub fn remainder(&self) -> f64 {
        self.total - self.rows.iter().map(|row| row.value).sum::<f64>()
    }
}

/// Assigns 100 cells to finite, non-negative parts. A `total` below the sum, or a non-positive
/// or non-finite total, makes the data invalid.
pub fn waffle_model(data: &[SummaryDatum], total: Option<f64>) -> WaffleModel {
    if data.is_empty() {
        return WaffleModel::blank(true);
    }

    if data
        .iter()
        .any(|datum| !has_label(&datum.label) || !datum.value.is_finite() || datum.value < 0.0)
    {
        return WaffleModel::blank(false);
    }

    let sum: f64 = data.iter().map(|datum| datum.value).sum();

    // Finite values can still overflow when added together.
    if !sum.is_finite() {
        return WaffleModel::blank(false);
    }

    if let Some(requested) = total
        && (!requested.is_finite() || requested <= 0.0 || requested < sum)
    {
        return WaffleModel::blank(false);
    }

    let total = total.unwrap_or(sum);

    if total <= 0.0 {
        return WaffleModel::blank(true);
    }

    let mut weights: Vec<f64> = data.iter().map(|datum| datum.value).collect();
    let rest = total - sum;

    // The unfilled remainder takes part in the allocation so filled cells stay proportional.
    if rest > 0.0 {
        weights.push(rest);
    }

    let cells = allocate_largest_remainder(&weights, WAFFLE_CELL_COUNT);
    let rows: Vec<WaffleRow> = data
        .iter()
        .enumerate()
        .map(|(index, datum)| WaffleRow {
            label: datum.label.clone(),
            value: datum.value,
            tone: ChartTone::resolve(datum.tone, index),
            share: datum.value / total,
            cells: cells[index],
        })
        .collect();
    let filled: usize = rows.iter().map(|row| row.cells).sum();

    WaffleModel {
        valid: true,
        empty: false,
        total,
        rows,
        unfilled: WAFFLE_CELL_COUNT.saturating_sub(filled),
    }
}

/// A resolved shared domain of a slope chart.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ResolvedSlopeDomain {
    /// Lower bound, at the bottom.
    pub min: f64,
    /// Upper bound, at the top.
    pub max: f64,
}

/// One row of a [`SlopeModel`].
#[derive(Clone, Debug, PartialEq)]
pub struct SlopeRow {
    /// Visible label.
    pub label: String,
    /// First value.
    pub before: Option<f64>,
    /// Second value.
    pub after: Option<f64>,
    /// Resolved tone.
    pub tone: ChartTone,
    /// Vertical position from 0 (top) to 1 (bottom), or `None` without a value.
    pub before_position: Option<f64>,
    /// Vertical position from 0 (top) to 1 (bottom), or `None` without a value.
    pub after_position: Option<f64>,
    /// `after - before`, or `None` when either is missing.
    pub change: Option<f64>,
}

/// The validated rows of a slope chart.
#[derive(Clone, Debug, PartialEq)]
pub struct SlopeModel {
    /// False when a label, value, or domain is unusable.
    pub valid: bool,
    /// True for valid input without any value.
    pub empty: bool,
    /// Shared domain of both columns.
    pub domain: ResolvedSlopeDomain,
    /// Rows in input order.
    pub rows: Vec<SlopeRow>,
}

impl SlopeModel {
    fn blank(valid: bool) -> Self {
        Self {
            valid,
            empty: valid,
            domain: ResolvedSlopeDomain { min: 0.0, max: 1.0 },
            rows: Vec::new(),
        }
    }
}

fn resolve_slope_domain(values: &[f64], domain: SlopeDomain) -> Option<ResolvedSlopeDomain> {
    let requested_min = domain.min;
    let requested_max = domain.max;

    if requested_min.is_some_and(|min| !min.is_finite())
        || requested_max.is_some_and(|max| !max.is_finite())
    {
        return None;
    }

    let mut low = f64::INFINITY;
    let mut high = f64::NEG_INFINITY;

    for &value in values {
        low = low.min(value);
        high = high.max(value);
    }

    let has_values = !values.is_empty();

    if !has_values {
        low = requested_min.unwrap_or_else(|| requested_max.unwrap_or(0.0).min(0.0));
        high = requested_max.unwrap_or(low + 1.0);
    }

    let min = requested_min.unwrap_or_else(|| low.min(requested_max.unwrap_or(low)));
    let mut max = requested_max.unwrap_or_else(|| high.max(min));

    if let (Some(requested_min), Some(requested_max)) = (requested_min, requested_max)
        && requested_min >= requested_max
    {
        return None;
    }

    // A supplied domain must contain every value; clipping would misstate the comparison.
    if has_values && (low < min || high > max) {
        return None;
    }

    if max - min == 0.0 {
        max = min + if min == 0.0 { 1.0 } else { min.abs() };
    }

    if !(max - min).is_finite() || max <= min {
        return None;
    }

    Some(ResolvedSlopeDomain { min, max })
}

/// Places before and after values on one shared domain. Non-finite values, blank labels, and a
/// domain that clips a value make the data invalid.
pub fn slope_model(data: &[SlopeDatum], domain: SlopeDomain) -> SlopeModel {
    if data.is_empty() {
        return SlopeModel::blank(true);
    }

    let mut values = Vec::with_capacity(data.len() * 2);

    for datum in data {
        if !has_label(&datum.label) {
            return SlopeModel::blank(false);
        }

        for value in [datum.before, datum.after].into_iter().flatten() {
            if !value.is_finite() {
                return SlopeModel::blank(false);
            }

            values.push(value);
        }
    }

    let Some(domain) = resolve_slope_domain(&values, domain) else {
        return SlopeModel::blank(false);
    };
    let position = |value: Option<f64>| {
        value.map(|value| 1.0 - (value - domain.min) / (domain.max - domain.min))
    };
    let rows = data
        .iter()
        .enumerate()
        .map(|(index, datum)| SlopeRow {
            label: datum.label.clone(),
            before: datum.before,
            after: datum.after,
            tone: ChartTone::resolve(datum.tone, index),
            before_position: position(datum.before),
            after_position: position(datum.after),
            change: datum.before.zip(datum.after).map(|(b, a)| a - b),
        })
        .collect();

    SlopeModel {
        valid: true,
        empty: values.is_empty(),
        domain,
        rows,
    }
}

/// Text anchor of a radar spoke label.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum RadarAnchor {
    /// Left-aligned, on the right side.
    Start,
    /// Centered, at the top or bottom.
    Middle,
    /// Right-aligned, on the left side.
    End,
}

impl RadarAnchor {
    /// The SVG `text-anchor` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Start => "start",
            Self::Middle => "middle",
            Self::End => "end",
        }
    }
}

/// One spoke of a [`RadarGeometry`], in a 200 × 200 view box.
#[derive(Clone, Debug, PartialEq)]
pub struct RadarAxis {
    /// Visible label.
    pub label: String,
    /// The original value.
    pub value: f64,
    /// The value as a share of the maximum, clamped to 0..=1.
    pub ratio: f64,
    /// Plotted point.
    pub x: f64,
    /// Plotted point.
    pub y: f64,
    /// Spoke end.
    pub axis_x: f64,
    /// Spoke end.
    pub axis_y: f64,
    /// Number label position.
    pub label_x: f64,
    /// Number label position.
    pub label_y: f64,
    /// Number label alignment.
    pub anchor: RadarAnchor,
}

/// The validated geometry of a radar chart.
#[derive(Clone, Debug, PartialEq)]
pub struct RadarGeometry {
    /// False with fewer than three spokes or a non-finite value.
    pub valid: bool,
    /// Value at the outer ring.
    pub max: f64,
    /// Spokes in input order.
    pub axes: Vec<RadarAxis>,
    /// SVG polygon points of the plotted area.
    pub points: String,
    /// SVG polygon points of the four guide rings.
    pub rings: Vec<String>,
    /// View box center.
    pub center: f64,
}

/// The outer value: a positive finite `max`, or 100.
pub fn resolve_radar_max(max: Option<f64>) -> f64 {
    max.filter(|max| max.is_finite() && *max > 0.0)
        .unwrap_or(DEFAULT_RADAR_MAX)
}

fn radar_angle(index: usize, count: usize) -> f64 {
    -std::f64::consts::FRAC_PI_2 + (count_f64(index) / count_f64(count)) * std::f64::consts::TAU
}

fn radar_point(angle: f64, radius: f64) -> (f64, f64) {
    (
        round3(RADAR_CENTER + angle.cos() * radius),
        round3(RADAR_CENTER + angle.sin() * radius),
    )
}

/// Places each datum on its own spoke. Values are clamped to `0..=max`; three or more finite
/// values are required.
pub fn radar_geometry(data: &[SummaryDatum], max: Option<f64>) -> RadarGeometry {
    let max = resolve_radar_max(max);
    let count = data.len();

    if count < 3 || data.iter().any(|datum| !datum.value.is_finite()) {
        return RadarGeometry {
            valid: false,
            max,
            axes: Vec::new(),
            points: String::new(),
            rings: Vec::new(),
            center: RADAR_CENTER,
        };
    }

    let axes: Vec<RadarAxis> = data
        .iter()
        .enumerate()
        .map(|(index, datum)| {
            let angle = radar_angle(index, count);
            let ratio = (datum.value / max).clamp(0.0, 1.0);
            let (x, y) = radar_point(angle, ratio * RADAR_RADIUS);
            let (axis_x, axis_y) = radar_point(angle, RADAR_RADIUS);
            let (label_x, label_y) = radar_point(angle, RADAR_LABEL_RADIUS);
            let cos = angle.cos();
            let anchor = if cos > 0.2 {
                RadarAnchor::Start
            } else if cos < -0.2 {
                RadarAnchor::End
            } else {
                RadarAnchor::Middle
            };

            RadarAxis {
                label: datum.label.clone(),
                value: datum.value,
                ratio: round3(ratio),
                x,
                y,
                axis_x,
                axis_y,
                label_x,
                label_y,
                anchor,
            }
        })
        .collect();
    let rings = RADAR_RINGS
        .iter()
        .map(|ring| {
            (0..count)
                .map(|index| {
                    let (x, y) = radar_point(radar_angle(index, count), ring * RADAR_RADIUS);
                    format!("{},{}", format_summary_number(x), format_summary_number(y))
                })
                .collect::<Vec<_>>()
                .join(" ")
        })
        .collect();
    let points = axes
        .iter()
        .map(|axis| {
            format!(
                "{},{}",
                format_summary_number(axis.x),
                format_summary_number(axis.y)
            )
        })
        .collect::<Vec<_>>()
        .join(" ");

    RadarGeometry {
        valid: true,
        max,
        axes,
        points,
        rings,
        center: RADAR_CENTER,
    }
}

/// One rectangle of a [`TreemapLayout`], in percentages of the plot.
#[derive(Clone, Debug, PartialEq)]
pub struct TreemapTile {
    /// Rank by value, from 1; shown on the tile and in the legend.
    pub key: usize,
    /// Position in the input.
    pub index: usize,
    /// Visible label.
    pub label: String,
    /// The amount.
    pub value: f64,
    /// Share of the total, from 0 to 1.
    pub share: f64,
    /// Left edge.
    pub x: f64,
    /// Top edge.
    pub y: f64,
    /// Width.
    pub width: f64,
    /// Height.
    pub height: f64,
    /// Explicit tone of the datum.
    pub tone: Option<ChartTone>,
}

/// The validated tiles of a treemap.
#[derive(Clone, Debug, PartialEq)]
pub struct TreemapLayout {
    /// False when a value is negative, non-finite, or the sum overflows.
    pub valid: bool,
    /// Sum of the positive values.
    pub total: f64,
    /// Tiles ordered by key.
    pub tiles: Vec<TreemapTile>,
}

fn balanced_split(prefix: &[f64], start: usize, end: usize) -> usize {
    let base = prefix[start];
    let half = (prefix[end] - base) / 2.0;
    let mut low = start + 1;
    let mut high = end - 1;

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

/// Lays out positive values as a flat treemap. Items are sorted by value, then split into two
/// groups of near-equal sums along the longer side. The work uses an explicit stack and prefix
/// sums, so it stays `O(n log n)` for any input.
pub fn treemap_layout(data: &[SummaryDatum]) -> TreemapLayout {
    if data
        .iter()
        .any(|datum| !datum.value.is_finite() || datum.value < 0.0)
    {
        return TreemapLayout {
            valid: false,
            total: 0.0,
            tiles: Vec::new(),
        };
    }

    let mut items: Vec<(usize, &SummaryDatum)> = data
        .iter()
        .enumerate()
        .filter(|(_, datum)| datum.value > 0.0)
        .collect();

    items.sort_by(|left, right| {
        right
            .1
            .value
            .total_cmp(&left.1.value)
            .then(left.0.cmp(&right.0))
    });

    let mut prefix = Vec::with_capacity(items.len() + 1);
    let mut running = 0.0;

    prefix.push(running);

    for (_, item) in &items {
        running += item.value;
        prefix.push(running);
    }

    let total = running;

    if !total.is_finite() {
        return TreemapLayout {
            valid: false,
            total: 0.0,
            tiles: Vec::new(),
        };
    }

    if items.is_empty() || total <= 0.0 {
        return TreemapLayout {
            valid: true,
            total: 0.0,
            tiles: Vec::new(),
        };
    }

    let mut tiles = Vec::with_capacity(items.len());
    let mut stack = vec![(0usize, items.len(), 0.0f64, 0.0f64, 100.0f64, 100.0f64)];

    while let Some((start, end, x, y, width, height)) = stack.pop() {
        if end - start == 1 {
            let (index, item) = items[start];

            tiles.push(TreemapTile {
                key: start + 1,
                index,
                label: item.label.clone(),
                value: item.value,
                share: item.value / total,
                x: round3(x),
                y: round3(y),
                width: round3(width),
                height: round3(height),
                tone: item.tone,
            });

            continue;
        }

        let split = balanced_split(&prefix, start, end);
        let sum = prefix[end] - prefix[start];
        // Tiny values can vanish next to a large running sum; split those groups by count.
        let fraction = if sum > 0.0 {
            (prefix[split] - prefix[start]) / sum
        } else {
            count_f64(split - start) / count_f64(end - start)
        };

        if width * TREEMAP_ASPECT >= height {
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

    TreemapLayout {
        valid: true,
        total,
        tiles,
    }
}

fn is_safe_color_character(character: char) -> bool {
    character.is_ascii_alphanumeric()
        || matches!(
            character,
            ' ' | '#' | '%' | '(' | ')' | ',' | '-' | '.' | '/'
        )
}

/// Accepts a CSS color expression only when it uses color syntax characters, so a stop can't
/// close the gradient declaration or load a resource.
pub fn sanitize_scale_color(color: &str) -> Option<String> {
    let trimmed = color.trim();

    if trimmed.is_empty()
        || trimmed.len() > MAX_SCALE_COLOR_LENGTH
        || !trimmed.chars().all(is_safe_color_character)
    {
        return None;
    }

    let lower = trimmed.to_ascii_lowercase();

    if lower.contains("url") || lower.contains("image") || lower.contains("expression") {
        return None;
    }

    Some(trimmed.to_string())
}

/// A resolved stop of a [`ColorScaleModel`].
#[derive(Clone, Debug, PartialEq)]
pub struct ResolvedColorStop {
    /// Visible label.
    pub label: String,
    /// The sanitized color.
    pub color: String,
    /// Position from 0 to 100.
    pub position: f64,
}

/// The validated gradient of a color scale.
#[derive(Clone, Debug, PartialEq)]
pub struct ColorScaleModel {
    /// False with fewer than two stops or an unsafe color.
    pub valid: bool,
    /// The CSS `linear-gradient`.
    pub gradient: String,
    /// Evenly spaced stops.
    pub stops: Vec<ResolvedColorStop>,
}

/// Spreads the stops evenly across a left-to-right gradient. Needs two or more safe colors.
pub fn color_scale_model(stops: &[ColorScaleStop]) -> ColorScaleModel {
    let colors: Option<Vec<String>> = stops
        .iter()
        .map(|stop| sanitize_scale_color(&stop.color))
        .collect();

    let Some(colors) = colors.filter(|_| stops.len() >= 2) else {
        return ColorScaleModel {
            valid: false,
            gradient: String::new(),
            stops: Vec::new(),
        };
    };
    let last = count_f64(stops.len() - 1);
    let resolved: Vec<ResolvedColorStop> = stops
        .iter()
        .zip(colors)
        .enumerate()
        .map(|(index, (stop, color))| ResolvedColorStop {
            label: stop.label.clone(),
            color,
            position: round3(count_f64(index) / last * 100.0),
        })
        .collect();
    let gradient = format!(
        "linear-gradient(to right, {})",
        resolved
            .iter()
            .map(|stop| format!("{} {}%", stop.color, format_summary_number(stop.position)))
            .collect::<Vec<_>>()
            .join(", ")
    );

    ColorScaleModel {
        valid: true,
        gradient,
        stops: resolved,
    }
}

/// A clamped reading of a [`GaugeChart`](super::GaugeChart) or
/// [`ProgressRing`](super::ProgressRing).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RadialReading {
    /// The value clamped into `min..=max`.
    pub current: f64,
    /// Lower bound.
    pub min: f64,
    /// Upper bound.
    pub max: f64,
    /// Share of the range, from 0 to 100.
    pub percent: f64,
}

impl RadialReading {
    /// The default visible text: the percentage of the range with up to one decimal.
    pub fn percent_text(self) -> String {
        format!(
            "{}%",
            format_summary_number((self.percent * 10.0).round() / 10.0)
        )
    }
}

/// Clamps `value` into `min..=max`, or `None` when the range is empty or a number is not finite.
pub fn radial_reading(value: f64, min: f64, max: f64) -> Option<RadialReading> {
    let span = max - min;

    if !span.is_finite() || span <= 0.0 || !value.is_finite() {
        return None;
    }

    let current = value.clamp(min, max);

    Some(RadialReading {
        current,
        min,
        max,
        percent: (current - min) / span * 100.0,
    })
}

/// The signed difference `value - previous` and its tone, or `None` when it is not finite.
pub fn metric_change(
    value: f64,
    previous: f64,
    better: MetricBetter,
) -> Option<(f64, MetricChangeTone)> {
    let change = value - previous;

    if !change.is_finite() {
        return None;
    }

    let tone = if change == 0.0 || better == MetricBetter::Neutral {
        MetricChangeTone::Neutral
    } else if (change > 0.0) == (better == MetricBetter::Higher) {
        MetricChangeTone::Success
    } else {
        MetricChangeTone::Danger
    };

    Some((change, tone))
}
