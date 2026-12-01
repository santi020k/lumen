//! Domains, linear scales, nice ticks, axis padding, and category tick selection, ported from
//! `charts.ts` in lumen-core with the same defaults and clamping rules.

use super::format::{js_equals, js_round_to_precision};
use super::model::{ChartBounds, ChartDomain, ChartSeries, ChartX};
use dioxus::prelude::*;

/// `getLumenChartDomain`: the finite extent of `values`, optionally including zero, widened by
/// 10% when every value is equal. Returns `0..1` without finite values.
pub(crate) fn chart_domain(
    values: impl IntoIterator<Item = Option<f64>>,
    include_zero: bool,
) -> ChartDomain {
    let mut min = f64::INFINITY;
    let mut max = f64::NEG_INFINITY;

    for value in values.into_iter().flatten() {
        if !value.is_finite() {
            continue;
        }

        min = min.min(value);
        max = max.max(value);
    }

    if !min.is_finite() || !max.is_finite() {
        return ChartDomain::new(0.0, 1.0);
    }

    if include_zero {
        min = min.min(0.0);
        max = max.max(0.0);
    }

    if js_equals(min, max) {
        let base = if min == 0.0 { 1.0 } else { min };
        let offset = f64::from_bits(1).max(base.abs() * 0.1);
        min = (-f64::MAX).max(min - offset);
        max = f64::MAX.min(max + offset);
    }

    ChartDomain::new(min, max)
}

/// `resolveLumenChartDomain`: requested bounds win over the calculated ones.
pub(crate) fn resolve_domain(
    values: impl IntoIterator<Item = Option<f64>>,
    requested: Option<ChartBounds>,
    include_zero: bool,
) -> ChartDomain {
    let calculated = chart_domain(values, include_zero);
    let requested = requested.unwrap_or_default();

    ChartDomain::new(
        requested.min.unwrap_or(calculated.min),
        requested.max.unwrap_or(calculated.max),
    )
}

/// `scaleLumenChartValue`: maps `value` from `domain` onto `range_start..range_end`.
pub(crate) fn scale_value(
    value: f64,
    domain: ChartDomain,
    range_start: f64,
    range_end: f64,
) -> f64 {
    let size = domain.max - domain.min;

    if !value.is_finite() || !domain.min.is_finite() || !domain.max.is_finite() || size == 0.0 {
        return range_start;
    }

    // A valid domain can span opposite finite extremes whose difference overflows.
    let ratio = if size.is_finite() {
        (value - domain.min) / size
    } else {
        (value / 2.0 - domain.min / 2.0) / (domain.max / 2.0 - domain.min / 2.0)
    };

    range_start + ratio * (range_end - range_start)
}

/// `getLumenChartValueRatio`: the clamped `0..1` position of `value`.
pub(crate) fn value_ratio(value: f64, domain: ChartDomain) -> f64 {
    scale_value(value, domain, 0.0, 1.0).clamp(0.0, 1.0)
}

const DEFAULT_TICK_COUNT: usize = 5;
const MAXIMUM_TICK_COUNT: usize = 4_096;

fn nice_tick_step(span: f64, count: usize) -> f64 {
    #[allow(clippy::cast_precision_loss)]
    let rough = span / (count as f64 - 1.0);

    if !rough.is_finite() || rough <= 0.0 {
        return f64::NAN;
    }

    let magnitude = 10f64.powf(rough.log10().floor());

    if !magnitude.is_finite() || magnitude <= 0.0 {
        return f64::NAN;
    }

    let residual = rough / magnitude;

    if residual >= 7.5 {
        10.0 * magnitude
    } else if residual >= 3.5 {
        5.0 * magnitude
    } else if residual >= 1.5 {
        2.0 * magnitude
    } else {
        magnitude
    }
}

fn tick_value(raw: f64, step: f64, precision: usize) -> f64 {
    let rounded = js_round_to_precision(raw, precision);

    if rounded.is_finite() && (rounded - raw).abs() <= step * 1e-3 {
        rounded
    } else {
        raw
    }
}

/// `getLumenChartTicks` with the default count of five.
pub(crate) fn chart_ticks(domain: ChartDomain) -> Vec<f64> {
    chart_ticks_with_count(domain, DEFAULT_TICK_COUNT)
}

/// `getLumenChartTicks`: evenly spaced "nice" ticks inside `domain`, or its bounds when no nice
/// sequence fits.
pub(crate) fn chart_ticks_with_count(domain: ChartDomain, count: usize) -> Vec<f64> {
    let safe_count = count.clamp(2, MAXIMUM_TICK_COUNT);
    let span = domain.max - domain.min;
    let bounds = vec![domain.min, domain.max];

    if !domain.min.is_finite() || !domain.max.is_finite() || !span.is_finite() || span <= 0.0 {
        return bounds;
    }

    let step = nice_tick_step(span, safe_count);
    let first = (domain.min / step).ceil() * step;
    let last = (domain.max / step).floor() * step;
    let step_count = ((last - first) / step).round();

    #[allow(clippy::cast_precision_loss)]
    let valid = first.is_finite()
        && last.is_finite()
        && step_count.is_finite()
        && step_count >= 1.0
        && step_count <= safe_count as f64 * 4.0;

    if !valid {
        return bounds;
    }

    let max_abs = first.abs().max(last.abs()).max(step);
    let precision_estimate = (max_abs / step).log10().ceil() + 2.0;
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let precision = if precision_estimate.is_nan() {
        12
    } else {
        precision_estimate.clamp(12.0, 15.0) as usize
    };
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let step_count = step_count as u64;
    let mut ticks: Vec<f64> = Vec::new();

    for index in 0..=step_count {
        #[allow(clippy::cast_precision_loss)]
        let tick = tick_value(first + index as f64 * step, step, precision);

        if !tick.is_finite() || ticks.last().is_some_and(|previous| tick <= *previous) {
            return bounds;
        }

        ticks.push(tick);
    }

    if ticks.len() >= 2 { ticks } else { bounds }
}

const LABEL_CHARACTER_WIDTH: f64 = 7.0;
const LABEL_NARROW_CHARACTER_WIDTH: f64 = 4.0;
const LABEL_WIDE_CHARACTER_WIDTH: f64 = 11.0;
const LABEL_GAP: f64 = 16.0;
const MAXIMUM_AXIS_PADDING: f64 = 240.0;

const COMBINING_RANGES: [(u32, u32); 7] = [
    (0x0300, 0x036F),
    (0x1AB0, 0x1AFF),
    (0x1DC0, 0x1DFF),
    (0x20D0, 0x20FF),
    (0xFE00, 0xFE0F),
    (0xFE20, 0xFE2F),
    (0x1F3FB, 0x1F3FF),
];

const WIDE_RANGES: [(u32, u32); 11] = [
    (0x1100, 0x115F),
    (0x2329, 0x232A),
    (0x2E80, 0xA4CF),
    (0xAC00, 0xD7A3),
    (0xF900, 0xFAFF),
    (0xFE10, 0xFE19),
    (0xFE30, 0xFE6F),
    (0xFF00, 0xFF60),
    (0xFFE0, 0xFFE6),
    (0x1F300, 0x1FAFF),
    (0x20000, 0x3FFFD),
];

fn in_ranges(code_point: u32, ranges: &[(u32, u32)]) -> bool {
    ranges
        .iter()
        .any(|(start, end)| code_point >= *start && code_point <= *end)
}

fn character_width(character: char) -> f64 {
    let code_point = u32::from(character);

    if code_point == 0x200D || in_ranges(code_point, &COMBINING_RANGES) {
        return 0.0;
    }

    if in_ranges(code_point, &WIDE_RANGES) {
        return LABEL_WIDE_CHARACTER_WIDTH;
    }

    if matches!(character, 'M' | 'W' | '@' | '%' | '&' | '#') {
        return 10.0;
    }

    if matches!(
        character,
        ' ' | '.' | ',' | ':' | ';' | '!' | '|' | '\'' | 'i' | 'j' | 'l' | 'I'
    ) {
        return LABEL_NARROW_CHARACTER_WIDTH;
    }

    LABEL_CHARACTER_WIDTH
}

/// `label.length` in JavaScript: UTF-16 code units.
fn utf16_length(label: &str) -> f64 {
    #[allow(clippy::cast_precision_loss)]
    let length = label.encode_utf16().count() as f64;

    length
}

/// `estimateLumenChartAxisLabelWidth`: a server-safe width estimate for 11px chart labels.
pub(crate) fn estimate_label_width(label: &str) -> f64 {
    let width: f64 = label.chars().map(character_width).sum();

    (utf16_length(label) * LABEL_CHARACTER_WIDTH).max(width)
}

/// `getLumenChartAxisPadding`: room for the widest formatted value label, bounded to 240.
pub(crate) fn axis_padding<S: AsRef<str>>(labels: &[S], minimum: f64) -> f64 {
    let safe_minimum = minimum.max(0.0);
    let widest = labels
        .iter()
        .map(|label| estimate_label_width(label.as_ref()))
        .fold(0.0, f64::max);

    MAXIMUM_AXIS_PADDING.min(safe_minimum.max(widest + LABEL_GAP))
}

/// Where an axis label anchors its text.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum TextAnchor {
    Start,
    Middle,
    End,
}

impl TextAnchor {
    pub(crate) fn as_str(self) -> &'static str {
        match self {
            Self::Start => "start",
            Self::Middle => "middle",
            Self::End => "end",
        }
    }
}

/// One selected axis label.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct CategoryTick {
    pub(crate) index: usize,
    pub(crate) label: String,
    pub(crate) position: f64,
    pub(crate) anchor: TextAnchor,
}

/// Options for [`category_ticks`].
#[derive(Clone, Copy, Debug)]
pub(crate) struct CategoryTickOptions<'a> {
    pub(crate) start: f64,
    pub(crate) end: f64,
    pub(crate) font_size: Option<f64>,
    pub(crate) minimum_gap: Option<f64>,
    pub(crate) positions: Option<&'a [f64]>,
}

impl<'a> CategoryTickOptions<'a> {
    pub(crate) fn new(start: f64, end: f64) -> Self {
        Self {
            start,
            end,
            font_size: None,
            minimum_gap: None,
            positions: None,
        }
    }

    pub(crate) fn positions(mut self, positions: &'a [f64]) -> Self {
        self.positions = Some(positions);
        self
    }

    pub(crate) fn font_size(mut self, font_size: f64) -> Self {
        self.font_size = Some(font_size);
        self
    }

    pub(crate) fn minimum_gap(mut self, gap: f64) -> Self {
        self.minimum_gap = Some(gap);
        self
    }
}

/// `fitLumenChartLabel`: truncates with an ellipsis to fit `maximum_width`.
fn fit_label(label: &str, maximum_width: f64) -> String {
    if estimate_label_width(label) <= maximum_width {
        return label.to_string();
    }

    let suffix = '…';
    let mut result = String::new();
    let mut width = estimate_label_width("…");

    for character in label.chars() {
        width += LABEL_CHARACTER_WIDTH.max(character_width(character));

        if width > maximum_width {
            break;
        }

        result.push(character);
    }

    result.push(suffix);
    result
}

fn tick_anchor(index: usize, count: usize) -> TextAnchor {
    if count == 1 {
        TextAnchor::Middle
    } else if index == 0 {
        TextAnchor::Start
    } else if index == count - 1 {
        TextAnchor::End
    } else {
        TextAnchor::Middle
    }
}

fn select_ticks(candidates: Vec<CategoryTick>, gap: f64, font_scale: f64) -> Vec<CategoryTick> {
    let (Some(first), Some(last)) = (candidates.first(), candidates.last()) else {
        return Vec::new();
    };

    if candidates.len() == 1 {
        return candidates;
    }

    let last_start = last.position - estimate_label_width(&last.label) * font_scale;
    let mut previous_end = first.position + estimate_label_width(&first.label) * font_scale;
    let mut ticks = vec![first.clone()];
    let last = last.clone();

    for candidate in &candidates[1..candidates.len() - 1] {
        let half_width = estimate_label_width(&candidate.label) * font_scale / 2.0;
        let label_start = candidate.position - half_width;
        let label_end = candidate.position + half_width;

        if label_start < previous_end + gap || label_end + gap > last_start {
            continue;
        }

        ticks.push(candidate.clone());
        previous_end = label_end;
    }

    if last_start >= previous_end + gap {
        ticks.push(last);
    }

    ticks
}

fn tick_positions(count: usize, end: f64, positions: Option<&[f64]>, start: f64) -> Vec<f64> {
    if let Some(positions) = positions {
        let valid = positions.len() == count
            && positions.iter().enumerate().all(|(index, position)| {
                let previous = if index == 0 {
                    start
                } else {
                    positions[index - 1]
                };

                position.is_finite()
                    && *position >= start
                    && *position <= end
                    && *position >= previous
            });

        if valid {
            return positions.to_vec();
        }
    }

    (0..count)
        .map(|index| {
            #[allow(clippy::cast_precision_loss)]
            let ratio = if count == 1 {
                0.5
            } else {
                index as f64 / (count - 1) as f64
            };

            start + ratio * (end - start)
        })
        .collect()
}

/// `getLumenChartCategoryTicks`: readable axis labels without changing the underlying data.
pub(crate) fn category_ticks<S: AsRef<str>>(
    labels: &[S],
    options: CategoryTickOptions<'_>,
) -> Vec<CategoryTick> {
    let CategoryTickOptions {
        start,
        end,
        font_size,
        minimum_gap,
        positions,
    } = options;

    if labels.is_empty() || !start.is_finite() || !end.is_finite() || end < start {
        return Vec::new();
    }

    let font_scale = match font_size {
        Some(size) if size.is_finite() && size > 0.0 => size / 11.0,
        _ => 1.0,
    };
    let gap = match minimum_gap {
        Some(gap) if gap.is_finite() => gap.max(0.0),
        _ => 16.0,
    };
    let resolved = tick_positions(labels.len(), end, positions, start);
    let span = resolved.last().copied().unwrap_or(end) - resolved.first().copied().unwrap_or(start);
    let maximum_width = if labels.len() == 1 {
        end - start
    } else {
        (span - gap) / 2.0
    }
    .max(0.0);

    let candidates = labels
        .iter()
        .enumerate()
        .map(|(index, label)| CategoryTick {
            index,
            label: fit_label(label.as_ref(), maximum_width / font_scale),
            position: resolved.get(index).copied().unwrap_or(start),
            anchor: tick_anchor(index, labels.len()),
        })
        .collect();

    select_ticks(candidates, gap, font_scale)
}

/// The fitted text of a single label in `0..end`, as used for horizontal bar and heatmap rows.
pub(crate) fn fitted_label(label: &str, end: f64) -> String {
    category_ticks(&[label], CategoryTickOptions::new(0.0, end))
        .into_iter()
        .next()
        .map_or_else(String::new, |tick| tick.label)
}

/// `getLumenChartCategories`: unique x values in first-seen order.
pub(crate) fn chart_categories(series: &[ChartSeries]) -> Vec<ChartX> {
    let mut seen = std::collections::HashSet::new();
    let mut categories = Vec::new();

    for item in series {
        for datum in &item.data {
            if seen.insert(datum.x.key()) {
                categories.push(datum.x.clone());
            }
        }
    }

    categories
}

/// `alignLumenChartSeries`: one point per category, missing where the series has none.
pub(crate) fn align_series(series: &ChartSeries, categories: &[ChartX]) -> ChartSeries {
    let mut indexed = std::collections::HashMap::new();

    // Later duplicates win, like a JavaScript `Map` built from the data.
    for datum in &series.data {
        indexed.insert(datum.x.key(), datum);
    }

    ChartSeries {
        id: series.id.clone(),
        label: series.label.clone(),
        tone: series.tone,
        data: categories
            .iter()
            .map(|category| {
                indexed.get(&category.key()).map_or_else(
                    || super::model::ChartDatum::missing(category.clone()),
                    |datum| (*datum).clone(),
                )
            })
            .collect(),
    }
}

/// Where a category label is shown.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum LabelContext {
    Axis,
    Detail,
}

/// `getLumenChartCategoryLabel`: axis labels prefer `x_label`; detail labels prefer an explicit
/// category formatter.
pub(crate) fn category_label(
    series: &[ChartSeries],
    category: &ChartX,
    format_category: Option<&Callback<ChartX, String>>,
    context: LabelContext,
) -> String {
    if context == LabelContext::Detail
        && let Some(format) = format_category
    {
        return format.call(category.clone());
    }

    for item in series {
        if let Some(label) = item
            .data
            .iter()
            .find(|datum| datum.x == *category)
            .and_then(|datum| datum.x_label.clone())
        {
            return label;
        }
    }

    match format_category {
        Some(format) => format.call(category.clone()),
        None => category.display(),
    }
}

/// Whether any series has a finite value.
pub(crate) fn has_chart_data(series: &[ChartSeries]) -> bool {
    series
        .iter()
        .any(|item| item.data.iter().any(|datum| datum.value().is_some()))
}

#[cfg(test)]
mod tests {
    use super::{
        CategoryTickOptions, ChartDomain, TextAnchor, axis_padding, category_ticks, chart_domain,
        chart_ticks, chart_ticks_with_count, estimate_label_width, fitted_label, scale_value,
        value_ratio,
    };

    #[test]
    fn domains_include_zero_and_widen_flat_data() {
        assert_eq!(
            chart_domain([Some(3.0), Some(8.0)], true),
            ChartDomain::new(0.0, 8.0)
        );
        assert_eq!(
            chart_domain([Some(3.0), Some(8.0)], false),
            ChartDomain::new(3.0, 8.0)
        );
        assert_eq!(
            chart_domain([Some(-4.0), Some(-1.0)], true),
            ChartDomain::new(-4.0, 0.0)
        );
        let flat = chart_domain([Some(5.0)], false);
        assert!((flat.min - 4.5).abs() < 1e-12 && (flat.max - 5.5).abs() < 1e-12);
        assert_eq!(
            chart_domain([Some(0.0)], false),
            ChartDomain::new(-0.1, 0.1)
        );
        assert_eq!(chart_domain([], true), ChartDomain::new(0.0, 1.0));
        assert_eq!(
            chart_domain([None, Some(f64::NAN), Some(f64::INFINITY)], true),
            ChartDomain::new(0.0, 1.0)
        );
    }

    #[test]
    fn scales_guard_invalid_input_and_overflow() {
        let domain = ChartDomain::new(0.0, 10.0);
        assert!((scale_value(5.0, domain, 0.0, 100.0) - 50.0).abs() < 1e-12);
        assert!((scale_value(5.0, domain, 100.0, 0.0) - 50.0).abs() < 1e-12);
        assert!((scale_value(f64::NAN, domain, 7.0, 100.0) - 7.0).abs() < 1e-12);
        assert!((scale_value(1.0, ChartDomain::new(2.0, 2.0), 7.0, 100.0) - 7.0).abs() < 1e-12);
        let extreme = ChartDomain::new(-f64::MAX, f64::MAX);
        assert!((scale_value(0.0, extreme, 0.0, 1.0) - 0.5).abs() < 1e-12);
        assert!((value_ratio(20.0, domain) - 1.0).abs() < 1e-12);
        assert!(value_ratio(-5.0, domain).abs() < 1e-12);
    }

    #[test]
    fn ticks_are_nice_and_fall_back_to_bounds() {
        assert_eq!(
            chart_ticks(ChartDomain::new(0.0, 100.0)),
            vec![0.0, 20.0, 40.0, 60.0, 80.0, 100.0]
        );
        assert_eq!(
            chart_ticks(ChartDomain::new(0.0, 1.0)),
            vec![0.0, 0.2, 0.4, 0.6, 0.8, 1.0]
        );
        assert_eq!(
            chart_ticks(ChartDomain::new(-3.0, 7.0)),
            vec![-2.0, 0.0, 2.0, 4.0, 6.0]
        );
        assert_eq!(
            chart_ticks(ChartDomain::new(0.1, 0.7)),
            vec![0.1, 0.2, 0.3, 0.4, 0.5, 0.6]
        );
        assert_eq!(chart_ticks(ChartDomain::new(5.0, 5.0)), vec![5.0, 5.0]);
        assert_eq!(chart_ticks(ChartDomain::new(f64::NAN, 1.0)).len(), 2);
        assert_eq!(
            chart_ticks(ChartDomain::new(-f64::MAX, f64::MAX)),
            vec![-f64::MAX, f64::MAX]
        );
        assert_eq!(
            chart_ticks_with_count(ChartDomain::new(0.0, 10.0), 0),
            vec![0.0, 10.0]
        );
    }

    #[test]
    fn label_widths_and_padding_follow_lumen_core() {
        assert!((estimate_label_width("Jan") - 21.0).abs() < 1e-12);
        assert!((estimate_label_width("WWW") - 30.0).abs() < 1e-12);
        assert!((estimate_label_width("ill") - 21.0).abs() < 1e-12);
        assert!((estimate_label_width("😀") - 14.0).abs() < 1e-12);
        assert!((axis_padding(&["100"], 52.0) - 52.0).abs() < 1e-12);
        assert!((axis_padding(&["$1,000,000.00"], 44.0) - 107.0).abs() < 1e-12);
        let long = "x".repeat(100_000);
        assert!((axis_padding(&[long.as_str()], 44.0) - 240.0).abs() < 1e-12);
    }

    #[test]
    fn category_ticks_skip_crowded_labels_and_truncate() {
        let labels = ["January", "February", "March", "April", "May", "June"];
        let ticks = category_ticks(&labels, CategoryTickOptions::new(0.0, 200.0));
        assert_eq!(
            ticks.first().map(|tick| tick.anchor),
            Some(TextAnchor::Start)
        );
        assert!(ticks.len() < labels.len());
        let single = category_ticks(&["Only"], CategoryTickOptions::new(0.0, 100.0));
        assert_eq!(single[0].anchor, TextAnchor::Middle);
        assert!((single[0].position - 50.0).abs() < 1e-12);
        assert_eq!(fitted_label("A very long category label", 40.0), "A ve…");
        assert_eq!(
            category_ticks(&["a"], CategoryTickOptions::new(10.0, 0.0)),
            []
        );
        let empty: [&str; 0] = [];
        assert_eq!(
            category_ticks(&empty, CategoryTickOptions::new(0.0, 10.0)),
            []
        );
        let long = "y".repeat(50_000);
        assert!(fitted_label(&long, 100.0).chars().count() < 20);
    }
}
