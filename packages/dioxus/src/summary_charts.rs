//! Summary charts for static dashboards: [`WaffleChart`], [`SlopeChart`], [`DataLegend`],
//! [`RadarChart`], [`Treemap`], [`ColorScale`], [`GaugeChart`], [`ProgressRing`], and
//! [`MetricComparisonCard`].
//!
//! They port the summary charts and the shared models in
//! `packages/core/src/{summary-chart-model,radar-treemap,radial}.ts`. Each one carries its own
//! inline styles built from the shared theme tokens, so it needs no extra stylesheet beyond
//! [`LumenStyles`](crate::LumenStyles). On Dioxus Native, SVG marks get literal paints for the
//! nearest [`LumenTheme`](crate::LumenTheme) instead of CSS variables. Every chart shows its values as visible text next to the
//! drawing, and invalid, empty, or missing data renders a status message instead of a misleading
//! shape.
//!
//! ```
//! use dioxus::prelude::*;
//! use lumen_dioxus::summary_charts::*;
//!
//! #[component]
//! fn Traffic() -> Element {
//!     let channels = vec![
//!         SummaryDatum::new("Search", 48.0),
//!         SummaryDatum::new("Direct", 32.0),
//!         SummaryDatum::new("Referral", 20.0),
//!     ];
//!
//!     rsx! {
//!         WaffleChart { label: "Visits per 100", data: channels.clone() }
//!         Treemap { label: "Traffic sources", data: channels }
//!         GaugeChart { label: "Storage used", value: 64.0 }
//!         ProgressRing { label: "Completed", value: 18.0, max: 24.0 }
//!         MetricComparisonCard {
//!             label: "Reviews",
//!             value: 18.0,
//!             previous: 14.0,
//!             previous_label: "Last week",
//!             better: MetricBetter::Higher,
//!         }
//!     }
//! }
//! ```

#[path = "summary_charts_model.rs"]
mod model;

use dioxus::prelude::*;

use crate::charts::{NativeChartPaints, use_native_chart_paints};
use crate::class::compose;
use crate::hooks::use_id_or;
use crate::{ChartLabels, ChartTone, Orientation, Stat, StatDescription, StatTrend, StatTrendTone};

pub use model::{
    ColorScaleModel, ColorScaleStop, DEFAULT_RADAR_MAX, DataLegendItem, DataLegendValue,
    MAX_SCALE_COLOR_LENGTH, MetricBetter, MetricChangeTone, RadarAnchor, RadarAxis, RadarGeometry,
    RadialReading, ResolvedColorStop, ResolvedSlopeDomain, SlopeDatum, SlopeDomain, SlopeModel,
    SlopeRow, SummaryDatum, TreemapLayout, TreemapTile, WAFFLE_CELL_COUNT, WaffleModel, WaffleRow,
    allocate_largest_remainder, color_scale_model, format_grouped_summary_number,
    format_summary_number, format_summary_percent, metric_change, radar_geometry, radial_reading,
    resolve_radar_max, sanitize_scale_color, slope_model, summary_tone_color, treemap_layout,
    waffle_model,
};

const FIGURE_STYLE: &str = "display:grid;gap:0.75rem;min-width:0;margin:0;color:hsl(var(--ink));font-family:var(--ui-font, inherit)";
const HEADER_STYLE: &str = "display:grid;gap:0.25rem";
const TITLE_STYLE: &str = "font-weight:600";
const DESCRIPTION_STYLE: &str = "color:hsl(var(--ink-muted));font-size:0.875rem";
const EMPTY_STYLE: &str = "margin:0;padding:1rem;border:1px dashed hsl(var(--line));border-radius:0.5rem;color:hsl(var(--ink-muted));font-size:0.875rem;text-align:center";
const MUTED_FILL: &str =
    "background:hsl(var(--surface-muted));box-shadow:inset 0 0 0 1px hsl(var(--line))";

/// Radius of the arcs the radial readings draw, in view box units.
const RADIAL_RADIUS: f64 = 46.0;

/// A theme color painted on an SVG mark.
#[derive(Clone, Copy)]
enum SvgColor {
    Tone(ChartTone),
    Line,
    Surface,
    /// The unfilled arc of a gauge or ring.
    Track,
    InkSoft,
}

impl SvgColor {
    fn tone(tone: Option<ChartTone>, index: usize) -> Self {
        Self::Tone(ChartTone::resolve(tone, index))
    }

    fn css(self) -> String {
        match self {
            Self::Tone(tone) => summary_tone_color(Some(tone), 0),
            Self::Line => "hsl(var(--line))".into(),
            Self::Surface => "hsl(var(--surface))".into(),
            Self::Track => "hsl(var(--surface-strong))".into(),
            Self::InkSoft => "hsl(var(--ink-soft))".into(),
        }
    }

    /// The literal paint from the generated chart paints, which carry these roles on canonical
    /// chart parts.
    fn native(self, paints: NativeChartPaints) -> Option<String> {
        match self {
            Self::Tone(tone) => paints.tone_color(tone),
            Self::Line => paints.part_paint("calendar-empty", "stroke"),
            Self::Surface => paints.part_paint("line-point", "fill"),
            Self::Track => paints.part_paint("summary-track", "stroke"),
            Self::InkSoft => paints.part_paint("scatter-line", "stroke"),
        }
    }
}

/// Paints for one SVG mark. The web keeps token paints in `style`. Dioxus Native can't resolve
/// CSS variables inside SVG, so it gets literal presentation attributes instead.
fn svg_paint(
    native: Option<NativeChartPaints>,
    colors: &[(&'static str, SvgColor)],
    rest: &[(&'static str, &'static str)],
) -> Vec<Attribute> {
    if let Some(paints) = native {
        return colors
            .iter()
            .filter_map(|(name, color)| {
                color
                    .native(paints)
                    .map(|paint| Attribute::new(*name, paint, None, false))
            })
            .chain(
                rest.iter()
                    .map(|(name, value)| Attribute::new(*name, *value, None, false)),
            )
            .collect();
    }

    let style = colors
        .iter()
        .map(|(name, color)| format!("{name}:{}", color.css()))
        .chain(rest.iter().map(|(name, value)| format!("{name}:{value}")))
        .collect::<Vec<_>>()
        .join(";");

    vec![Attribute::new("style", style, None, false)]
}

fn format_with(
    formatter: Option<&Callback<f64, String>>,
    value: f64,
    fallback: fn(f64) -> String,
) -> String {
    formatter.map_or_else(|| fallback(value), |format| format.call(value))
}

fn non_blank(value: Option<&String>) -> Option<String> {
    value.filter(|text| !text.trim().is_empty()).cloned()
}

fn empty_state(class: &str, message: &str) -> Element {
    let class = format!("{class}__empty");

    rsx! {
        p { class, role: "status", style: EMPTY_STYLE, "{message}" }
    }
}

/// A formatted legend row shared by [`DataLegend`] and the charts that embed one.
struct LegendEntry {
    label: String,
    value: String,
    /// `None` draws the outlined remainder swatch.
    color: Option<String>,
}

fn legend_markup(
    label: &str,
    entries: &[LegendEntry],
    orientation: Orientation,
    class: Option<&str>,
) -> Element {
    if entries.is_empty() {
        return rsx! {};
    }

    let horizontal = orientation == Orientation::Horizontal;
    let modifier = if horizontal {
        "ui-data-legend--horizontal"
    } else {
        "ui-data-legend--vertical"
    };
    let class = compose([Some("ui-data-legend"), Some(modifier), class]);
    let list_style = if horizontal {
        "display:flex;flex-wrap:wrap;column-gap:1rem;row-gap:0.375rem;margin:0;padding:0;list-style:none;color:hsl(var(--ink));font-size:0.875rem;line-height:1.35"
    } else {
        "display:grid;gap:0.375rem;margin:0;padding:0;list-style:none;color:hsl(var(--ink));font-size:0.875rem;line-height:1.35"
    };
    let label_flex = if horizontal { "" } else { "flex:1 1 auto;" };

    rsx! {
        ul { class, "aria-label": "{label}", style: list_style,
            for (index, entry) in entries.iter().enumerate() {
                li {
                    key: "{index}",
                    class: if entry.color.is_none() { "ui-data-legend__item ui-data-legend__item--muted" } else { "ui-data-legend__item" },
                    style: "display:flex;align-items:baseline;gap:0.5rem;min-width:0",
                    span {
                        class: "ui-data-legend__swatch",
                        "aria-hidden": "true",
                        style: match &entry.color {
                            Some(color) => format!("flex:none;align-self:center;width:0.75rem;height:0.75rem;border-radius:0.1875rem;outline:1px solid transparent;background:{color}"),
                            None => format!("flex:none;align-self:center;width:0.75rem;height:0.75rem;border-radius:0.1875rem;outline:1px solid transparent;{MUTED_FILL}"),
                        },
                    }
                    span {
                        class: "ui-data-legend__label",
                        style: "{label_flex}min-width:0;color:hsl(var(--ink-soft));overflow-wrap:anywhere",
                        "{entry.label}"
                    }
                    span {
                        class: "ui-data-legend__value",
                        style: "flex:none;font-variant-numeric:tabular-nums;font-weight:600",
                        "{entry.value}"
                    }
                }
            }
        }
    }
}

fn figure_header(
    block: &str,
    label: &str,
    title_id: &str,
    description: Option<&str>,
    description_id: &str,
) -> Element {
    rsx! {
        figcaption { class: "{block}__header", style: HEADER_STYLE,
            span { class: "{block}__title", id: "{title_id}", style: TITLE_STYLE, "{label}" }
            if let Some(description) = description {
                span { class: "{block}__description", id: "{description_id}", style: DESCRIPTION_STYLE, "{description}" }
            }
        }
    }
}

/// Props for [`DataLegend`].
#[derive(Props, Clone, PartialEq)]
pub struct DataLegendProps {
    /// Accessible name of the list, such as "Traffic sources".
    #[props(into)]
    pub label: String,
    /// Entries in display order. Entries with a blank label are skipped.
    pub data: Vec<DataLegendItem>,
    /// Formats numeric values. Defaults to JavaScript-style `String(value)`.
    pub format_value: Option<Callback<f64, String>>,
    /// A wrapping row, or a stacked list (the default).
    #[props(default = Orientation::Vertical)]
    pub orientation: Orientation,
    /// Text for missing values.
    pub labels: Option<ChartLabels>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
}

/// A list of color swatches with visible labels and values. Renders nothing without entries.
#[component]
pub fn DataLegend(props: DataLegendProps) -> Element {
    let text = props.labels.clone().unwrap_or_default();
    let format = props.format_value.as_ref();
    let entries: Vec<LegendEntry> = props
        .data
        .iter()
        .filter(|item| !item.label.trim().is_empty())
        .enumerate()
        .map(|(index, item)| LegendEntry {
            label: item.label.clone(),
            value: match &item.value {
                DataLegendValue::Text(value) if !value.trim().is_empty() => value.clone(),
                DataLegendValue::Number(value) if value.is_finite() => {
                    format_with(format, *value, format_summary_number)
                }
                _ => text.not_available.clone(),
            },
            color: (!item.muted).then(|| summary_tone_color(item.tone, index)),
        })
        .collect();

    legend_markup(
        &props.label,
        &entries,
        props.orientation,
        props.class.as_deref(),
    )
}

/// Props for [`WaffleChart`].
#[derive(Props, Clone, PartialEq)]
pub struct WaffleChartProps {
    /// Visible title and accessible name of the figure.
    #[props(into)]
    pub label: String,
    /// Parts of the whole: finite, non-negative values with visible labels.
    pub data: Vec<SummaryDatum>,
    /// The whole. Defaults to the sum; a larger total leaves cells unfilled, a smaller one is invalid.
    pub total: Option<f64>,
    /// Text under the title, linked as the figure description.
    #[props(into)]
    pub description: Option<String>,
    /// Formats each legend value. The share follows in parentheses.
    pub format_value: Option<Callback<f64, String>>,
    /// Name of the unfilled share. Defaults to "Remaining".
    #[props(into)]
    pub remainder_label: Option<String>,
    /// Shows the legend with labels, values, and shares. Defaults to true.
    #[props(default = true)]
    pub show_legend: bool,
    /// Empty, invalid, and legend text.
    pub labels: Option<ChartLabels>,
    /// Root id; generated when unset.
    #[props(into)]
    pub id: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
}

/// A ten by ten grid where each cell is one percent of the whole.
#[component]
#[allow(clippy::too_many_lines)]
pub fn WaffleChart(props: WaffleChartProps) -> Element {
    let base_id = use_id_or(props.id.as_deref());
    let title_id = format!("{base_id}-title");
    let description_id = format!("{base_id}-description");
    let description = non_blank(props.description.as_ref());
    let text = props.labels.clone().unwrap_or_default();
    let model = waffle_model(&props.data, props.total);
    let format = props.format_value.as_ref();
    let describe = |value: f64, share: f64| {
        format!(
            "{} ({})",
            format_with(format, value, format_summary_number),
            format_summary_percent(share)
        )
    };
    let mut legend: Vec<LegendEntry> = model
        .rows
        .iter()
        .enumerate()
        .map(|(index, row)| LegendEntry {
            label: row.label.clone(),
            value: describe(row.value, row.share),
            color: Some(summary_tone_color(Some(row.tone), index)),
        })
        .collect();
    let remainder = model.remainder();

    if model.unfilled > 0 && remainder > 0.0 {
        legend.push(LegendEntry {
            label: non_blank(props.remainder_label.as_ref()).unwrap_or_else(|| "Remaining".into()),
            value: describe(remainder, remainder / model.total),
            color: None,
        });
    }

    let summary = legend
        .iter()
        .map(|entry| format!("{}: {}", entry.label, entry.value))
        .collect::<Vec<_>>()
        .join("; ");
    let mut cells: Vec<Option<String>> = Vec::with_capacity(WAFFLE_CELL_COUNT);

    for (index, row) in model.rows.iter().enumerate() {
        cells.extend(std::iter::repeat_n(
            Some(summary_tone_color(Some(row.tone), index)),
            row.cells,
        ));
    }

    cells.extend(std::iter::repeat_n(None, model.unfilled));

    let class = compose([Some("ui-waffle-chart"), props.class.as_deref()]);
    let legend_label = format!("{}: {}", props.label, text.chart_legend);
    let status = (!model.valid || model.empty).then(|| {
        if model.valid {
            text.empty.clone()
        } else {
            text.invalid_data.clone()
        }
    });

    rsx! {
        figure {
            id: "{base_id}",
            class,
            "aria-labelledby": "{title_id}",
            "aria-describedby": description.as_ref().map(|_| description_id.clone()),
            style: FIGURE_STYLE,
            {figure_header("ui-waffle-chart", &props.label, &title_id, description.as_deref(), &description_id)}
            if let Some(message) = status {
                {empty_state("ui-waffle-chart", &message)}
            } else {
                div {
                    class: "ui-waffle-chart__body",
                    style: "display:flex;flex-wrap:wrap;gap:1rem;align-items:center",
                    div {
                        class: "ui-waffle-chart__grid",
                        role: "img",
                        "aria-label": "{props.label}. {summary}",
                        style: "display:grid;grid-template-columns:repeat(10, minmax(0, 1fr));gap:0.1875rem;flex:1 1 10rem;width:100%;max-width:16rem",
                        for (index, cell) in cells.iter().enumerate() {
                            span {
                                key: "{index}",
                                class: if cell.is_some() { "ui-waffle-chart__cell" } else { "ui-waffle-chart__cell ui-waffle-chart__cell--unfilled" },
                                style: match cell {
                                    Some(color) => format!("display:block;aspect-ratio:1;border-radius:0.125rem;background:{color}"),
                                    None => format!("display:block;aspect-ratio:1;border-radius:0.125rem;{MUTED_FILL}"),
                                },
                            }
                        }
                    }
                    if props.show_legend {
                        div { style: "flex:1 1 12rem;min-width:0",
                            {legend_markup(&legend_label, &legend, Orientation::Vertical, Some("ui-waffle-chart__legend"))}
                        }
                    }
                }
            }
        }
    }
}

/// Props for [`SlopeChart`].
#[derive(Props, Clone, PartialEq)]
pub struct SlopeChartProps {
    /// Visible title and accessible name of the figure.
    #[props(into)]
    pub label: String,
    /// One row per category. Both columns share one domain; `None` marks a missing endpoint.
    pub data: Vec<SlopeDatum>,
    /// Fixed shared domain. A domain that clips a value is invalid.
    #[props(default)]
    pub domain: SlopeDomain,
    /// Text under the title, linked as the figure description.
    #[props(into)]
    pub description: Option<String>,
    /// Heading of the first column. Defaults to "Before".
    #[props(into)]
    pub before_label: Option<String>,
    /// Heading of the second column. Defaults to "After".
    #[props(into)]
    pub after_label: Option<String>,
    /// Formats values, ticks, and the legend.
    pub format_value: Option<Callback<f64, String>>,
    /// Shows the legend with before and after values. Defaults to true.
    #[props(default = true)]
    pub show_legend: bool,
    /// Empty, invalid, missing, and legend text.
    pub labels: Option<ChartLabels>,
    /// Root id; generated when unset.
    #[props(into)]
    pub id: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
}

/// Before and after values joined by lines on one shared scale.
#[component]
#[allow(clippy::too_many_lines)]
pub fn SlopeChart(props: SlopeChartProps) -> Element {
    let native = use_native_chart_paints(ChartTone::Series1);
    let base_id = use_id_or(props.id.as_deref());
    let title_id = format!("{base_id}-title");
    let description_id = format!("{base_id}-description");
    let description = non_blank(props.description.as_ref());
    let text = props.labels.clone().unwrap_or_default();
    let before_label = non_blank(props.before_label.as_ref()).unwrap_or_else(|| "Before".into());
    let after_label = non_blank(props.after_label.as_ref()).unwrap_or_else(|| "After".into());
    let model = slope_model(&props.data, props.domain);
    let format = props.format_value.as_ref();
    let show = |value: Option<f64>| {
        value.map_or_else(
            || text.not_available.clone(),
            |value| format_with(format, value, format_summary_number),
        )
    };
    let legend: Vec<LegendEntry> = model
        .rows
        .iter()
        .enumerate()
        .map(|(index, row)| LegendEntry {
            label: row.label.clone(),
            value: format!("{} → {}", show(row.before), show(row.after)),
            color: Some(summary_tone_color(Some(row.tone), index)),
        })
        .collect();
    let summary = model
        .rows
        .iter()
        .map(|row| {
            format!(
                "{}: {before_label} {}, {after_label} {}",
                row.label,
                show(row.before),
                show(row.after)
            )
        })
        .collect::<Vec<_>>()
        .join("; ");
    let percent = |position: f64| format!("{}%", format_summary_number(position * 100.0));
    let top_tick = format_with(format, model.domain.max, format_summary_number);
    let bottom_tick = format_with(format, model.domain.min, format_summary_number);
    let class = compose([Some("ui-slope-chart"), props.class.as_deref()]);
    let legend_label = format!("{}: {}", props.label, text.chart_legend);
    let status = (!model.valid || model.empty).then(|| {
        if model.valid {
            text.empty.clone()
        } else {
            text.invalid_data.clone()
        }
    });

    rsx! {
        figure {
            id: "{base_id}",
            class,
            "aria-labelledby": "{title_id}",
            "aria-describedby": description.as_ref().map(|_| description_id.clone()),
            style: FIGURE_STYLE,
            {figure_header("ui-slope-chart", &props.label, &title_id, description.as_deref(), &description_id)}
            if let Some(message) = status {
                {empty_state("ui-slope-chart", &message)}
            } else {
                div {
                    class: "ui-slope-chart__body",
                    style: "display:flex;flex-wrap:wrap;gap:1rem;align-items:flex-start",
                    div {
                        class: "ui-slope-chart__frame",
                        style: "display:grid;gap:0.5rem;flex:1 1 12rem;width:100%;max-width:20rem",
                        div {
                            class: "ui-slope-chart__columns",
                            "aria-hidden": "true",
                            style: "display:flex;justify-content:space-between;padding-left:3rem;color:hsl(var(--ink-soft));font-size:0.75rem;font-weight:600",
                            span { "{before_label}" }
                            span { "{after_label}" }
                        }
                        div {
                            class: "ui-slope-chart__area",
                            style: "display:grid;grid-template-columns:3rem minmax(0, 1fr);height:12rem",
                            div {
                                class: "ui-slope-chart__ticks",
                                "aria-hidden": "true",
                                style: "display:flex;flex-direction:column;justify-content:space-between;padding-right:0.5rem;color:hsl(var(--ink-muted));font-size:0.75rem;font-variant-numeric:tabular-nums;line-height:1;text-align:right;overflow-wrap:anywhere",
                                span { "{top_tick}" }
                                span { "{bottom_tick}" }
                            }
                            div {
                                class: "ui-slope-chart__plot",
                                role: "img",
                                "aria-label": "{props.label}. {summary}",
                                style: "position:relative;margin:0.5rem",
                                svg {
                                    class: "ui-slope-chart__lines",
                                    "viewBox": "0 0 100 100",
                                    "preserveAspectRatio": "none",
                                    "aria-hidden": "true",
                                    "focusable": "false",
                                    style: "position:absolute;inset:0;width:100%;height:100%;overflow:visible",
                                    for x in ["0", "100"] {
                                        line {
                                            key: "axis-{x}",
                                            "x1": x,
                                            "y1": "0",
                                            "x2": x,
                                            "y2": "100",
                                            ..svg_paint(native, &[("stroke", SvgColor::Line)], &[("stroke-width", "1px"), ("vector-effect", "non-scaling-stroke")]),
                                        }
                                    }
                                    for (index, row) in model.rows.iter().enumerate() {
                                        if let (Some(before), Some(after)) = (row.before_position, row.after_position) {
                                            line {
                                                key: "{index}",
                                                class: "ui-slope-chart__line",
                                                "x1": "0",
                                                "y1": format_summary_number(before * 100.0),
                                                "x2": "100",
                                                "y2": format_summary_number(after * 100.0),
                                                ..svg_paint(
                                                    native,
                                                    &[("stroke", SvgColor::tone(Some(row.tone), index))],
                                                    &[("stroke-width", "2px"), ("stroke-linecap", "round"), ("vector-effect", "non-scaling-stroke")],
                                                ),
                                            }
                                        }
                                    }
                                }
                                for (index, row) in model.rows.iter().enumerate() {
                                    for (side, position) in [("0%", row.before_position), ("100%", row.after_position)] {
                                        if let Some(position) = position {
                                            span {
                                                key: "{index}-{side}",
                                                class: "ui-slope-chart__dot",
                                                "aria-hidden": "true",
                                                style: "position:absolute;left:{side};top:{percent(position)};width:0.625rem;height:0.625rem;box-sizing:border-box;border:2px solid hsl(var(--surface));border-radius:50%;background:{summary_tone_color(Some(row.tone), index)};transform:translate(-50%, -50%)",
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    if props.show_legend {
                        div { style: "flex:1 1 12rem;min-width:0",
                            {legend_markup(&legend_label, &legend, Orientation::Vertical, Some("ui-slope-chart__legend"))}
                        }
                    }
                }
            }
        }
    }
}

/// Props for [`RadarChart`].
#[derive(Props, Clone, PartialEq)]
pub struct RadarChartProps {
    /// Visible title.
    #[props(into)]
    pub label: String,
    /// One spoke per datum. Needs three or more finite values.
    pub data: Vec<SummaryDatum>,
    /// Value at the outer ring. Defaults to 100; values are clamped to `0..=max` in the drawing.
    pub max: Option<f64>,
    /// Formats the visible values. Defaults to grouped `en-US` numbers.
    pub format_value: Option<Callback<f64, String>>,
    /// Shown when the data can't be drawn.
    #[props(into)]
    pub empty_label: Option<String>,
    /// Color of the plotted area. Defaults to `series-1`.
    pub tone: Option<ChartTone>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
}

/// Scores on three or more spokes, with a numbered value list.
#[component]
#[allow(clippy::too_many_lines)]
pub fn RadarChart(props: RadarChartProps) -> Element {
    let native = use_native_chart_paints(ChartTone::Series1);
    let model = radar_geometry(&props.data, props.max);
    let format = props.format_value.as_ref();
    let color = SvgColor::tone(props.tone, 0);
    let max_text = format_with(format, model.max, format_grouped_summary_number);
    let empty = non_blank(props.empty_label.as_ref())
        .unwrap_or_else(|| "Not enough data to draw this chart.".into());
    let class = compose([Some("lumen-radar"), props.class.as_deref()]);
    let center = format_summary_number(model.center);

    rsx! {
        figure { class, style: FIGURE_STYLE,
            figcaption { class: "lumen-radar__label", style: TITLE_STYLE, "{props.label}" }
            if model.valid {
                div {
                    class: "lumen-radar__body",
                    style: "display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center",
                    svg {
                        class: "lumen-radar__plot",
                        "viewBox": "0 0 200 200",
                        "aria-hidden": "true",
                        "focusable": "false",
                        style: "flex:3 1 14rem;width:100%;max-width:24rem;height:auto;overflow:visible",
                        for (index, ring) in model.rings.iter().enumerate() {
                            polygon {
                                key: "ring-{index}",
                                class: "lumen-radar__ring",
                                "points": "{ring}",
                                ..svg_paint(native, &[("stroke", SvgColor::Line)], &[("fill", "none"), ("stroke-width", "0.75")]),
                            }
                        }
                        for (index, axis) in model.axes.iter().enumerate() {
                            line {
                                key: "axis-{index}",
                                class: "lumen-radar__axis",
                                "x1": "{center}",
                                "y1": "{center}",
                                "x2": format_summary_number(axis.axis_x),
                                "y2": format_summary_number(axis.axis_y),
                                ..svg_paint(native, &[("stroke", SvgColor::Line)], &[("stroke-width", "0.75")]),
                            }
                        }
                        polygon {
                            class: "lumen-radar__area",
                            "points": "{model.points}",
                            ..svg_paint(
                                native,
                                &[("fill", color), ("stroke", color)],
                                &[("fill-opacity", "0.22"), ("stroke-width", "1.5"), ("stroke-linejoin", "round")],
                            ),
                        }
                        for (index, axis) in model.axes.iter().enumerate() {
                            circle {
                                key: "point-{index}",
                                class: "lumen-radar__point",
                                cx: format_summary_number(axis.x),
                                cy: format_summary_number(axis.y),
                                r: "2.5",
                                ..svg_paint(native, &[("fill", color), ("stroke", SvgColor::Surface)], &[("stroke-width", "1")]),
                            }
                        }
                        for (index, axis) in model.axes.iter().enumerate() {
                            text {
                                key: "tick-{index}",
                                class: "lumen-radar__tick",
                                "x": format_summary_number(axis.label_x),
                                "y": format_summary_number(axis.label_y),
                                "text-anchor": axis.anchor.as_str(),
                                "dominant-baseline": "middle",
                                ..svg_paint(native, &[("fill", SvgColor::InkSoft)], &[("font-size", "7px")]),
                                "{index + 1}"
                            }
                        }
                    }
                    dl {
                        class: "lumen-radar__values",
                        style: "flex:2 1 10rem;display:grid;gap:0.25rem;margin:0;min-width:0",
                        for (index, axis) in model.axes.iter().enumerate() {
                            div {
                                key: "{index}",
                                class: "lumen-radar__value",
                                style: "display:flex;justify-content:space-between;gap:0.5rem;padding-top:0.25rem;padding-bottom:0.25rem;border-bottom:1px solid hsl(var(--line));font-size:0.875rem",
                                dt { style: "color:hsl(var(--ink-soft));overflow-wrap:anywhere", "{index + 1}. {axis.label}" }
                                dd { style: "margin:0;font-variant-numeric:tabular-nums;white-space:nowrap",
                                    strong { {format_with(format, axis.value, format_grouped_summary_number)} }
                                    " "
                                    span { class: "lumen-radar__max", style: "color:hsl(var(--ink-muted))", "/ {max_text}" }
                                }
                            }
                        }
                    }
                }
            } else {
                p { class: "lumen-radar__empty", role: "status", style: "margin:0;color:hsl(var(--ink-muted));font-size:0.875rem", "{empty}" }
            }
        }
    }
}

/// Props for [`Treemap`].
#[derive(Props, Clone, PartialEq)]
pub struct TreemapProps {
    /// Visible title.
    #[props(into)]
    pub label: String,
    /// Non-negative values. Each positive value gets a tile whose area matches its share.
    pub data: Vec<SummaryDatum>,
    /// Formats the visible values. Defaults to grouped `en-US` numbers.
    pub format_value: Option<Callback<f64, String>>,
    /// Shown when there is nothing to draw. Defaults to "No data to show.".
    #[props(into)]
    pub empty_label: Option<String>,
    /// Shown when a value is negative or not finite. Defaults to [`ChartLabels::invalid_data`].
    #[props(into)]
    pub invalid_label: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
}

/// Rectangles sized by share, with a ranked legend of values and percentages.
#[component]
#[allow(clippy::too_many_lines)]
pub fn Treemap(props: TreemapProps) -> Element {
    let layout = treemap_layout(&props.data);
    let format = props.format_value.as_ref();
    let class = compose([Some("lumen-treemap"), props.class.as_deref()]);
    let status = if !layout.valid {
        Some(
            non_blank(props.invalid_label.as_ref())
                .unwrap_or_else(|| ChartLabels::default().invalid_data),
        )
    } else if layout.tiles.is_empty() {
        Some(non_blank(props.empty_label.as_ref()).unwrap_or_else(|| "No data to show.".into()))
    } else {
        None
    };
    let tone = |tile: &TreemapTile| summary_tone_color(tile.tone, tile.key - 1);

    rsx! {
        figure { class, style: FIGURE_STYLE,
            figcaption { class: "lumen-treemap__label", style: TITLE_STYLE, "{props.label}" }
            if let Some(message) = status {
                p { class: "lumen-treemap__empty", role: "status", style: "margin:0;color:hsl(var(--ink-muted));font-size:0.875rem", "{message}" }
            } else {
                div {
                    class: "lumen-treemap__plot",
                    "aria-hidden": "true",
                    style: "position:relative;width:100%;aspect-ratio:16 / 10;overflow:hidden;border-radius:var(--ui-radius, 0.5rem);background:hsl(var(--surface-muted))",
                    for tile in &layout.tiles {
                        div {
                            key: "{tile.key}",
                            class: "lumen-treemap__tile",
                            style: "position:absolute;left:{format_summary_number(tile.x)}%;top:{format_summary_number(tile.y)}%;width:{format_summary_number(tile.width)}%;height:{format_summary_number(tile.height)}%;box-sizing:border-box;overflow:hidden;border:1px solid hsl(var(--surface));background:color-mix(in srgb, {tone(tile)} 24%, hsl(var(--surface)));box-shadow:inset 0 3px 0 {tone(tile)}",
                            // Size thresholds stand in for the Astro container queries.
                            if tile.width >= 5.0 && tile.height >= 6.0 {
                                span {
                                    class: "lumen-treemap__tile-text",
                                    style: "display:grid;gap:0.125rem;justify-items:start;padding:0.25rem 0.5rem;font-size:0.75rem;line-height:1.3",
                                    span { class: "lumen-treemap__key", style: key_style(&tone(tile)), "{tile.key}" }
                                    if tile.width >= 18.0 && tile.height >= 22.0 {
                                        span { class: "lumen-treemap__tile-detail", style: "display:grid;min-width:0;max-width:100%",
                                            span { style: "overflow:hidden;text-overflow:ellipsis;white-space:nowrap", "{tile.label}" }
                                            strong { style: "font-variant-numeric:tabular-nums", {format_with(format, tile.value, format_grouped_summary_number)} }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                ol {
                    class: "lumen-treemap__legend",
                    style: "display:grid;grid-template-columns:repeat(auto-fill, minmax(12rem, 1fr));gap:0.25rem 0.75rem;margin:0;padding:0;list-style:none",
                    for tile in &layout.tiles {
                        li {
                            key: "{tile.key}",
                            class: "lumen-treemap__entry",
                            style: "display:grid;grid-template-columns:auto minmax(0, 1fr) auto;gap:0.5rem;align-items:center;padding-top:0.25rem;padding-bottom:0.25rem;border-bottom:1px solid hsl(var(--line));font-size:0.875rem",
                            span { class: "lumen-treemap__key", "aria-hidden": "true", style: key_style(&tone(tile)), "{tile.key}" }
                            span { class: "lumen-treemap__entry-name", style: "color:hsl(var(--ink-soft));overflow-wrap:anywhere", "{tile.label}" }
                            span { class: "lumen-treemap__entry-value", style: "font-variant-numeric:tabular-nums;white-space:nowrap",
                                strong { {format_with(format, tile.value, format_grouped_summary_number)} }
                                " "
                                span { class: "lumen-treemap__share", style: "color:hsl(var(--ink-muted))", "({format_summary_percent(tile.share)})" }
                            }
                        }
                    }
                }
            }
        }
    }
}

fn key_style(tone: &str) -> String {
    format!(
        "display:inline-grid;place-items:center;min-width:1.25rem;height:1.25rem;padding:0 0.25rem;box-sizing:border-box;border-radius:var(--ui-radius-sm, 0.25rem);background:hsl(var(--surface));color:hsl(var(--ink));box-shadow:inset 0 0 0 1.5px {tone};font-size:0.6875rem;font-weight:600;font-variant-numeric:tabular-nums"
    )
}

/// Props for [`ColorScale`].
#[derive(Props, Clone, PartialEq)]
pub struct ColorScaleProps {
    /// Visible title.
    #[props(into)]
    pub label: String,
    /// Two or more stops, spread evenly from left to right.
    pub stops: Vec<ColorScaleStop>,
    /// Shown when the stops can't be drawn.
    #[props(into)]
    pub empty_label: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
}

/// A gradient key with labeled, evenly spaced stops. Colors with characters outside CSS color
/// syntax, or that mention `url`, `image`, or `expression`, make the scale invalid.
#[component]
pub fn ColorScale(props: ColorScaleProps) -> Element {
    let scale = color_scale_model(&props.stops);
    let empty = non_blank(props.empty_label.as_ref())
        .unwrap_or_else(|| "This scale needs two or more valid colors.".into());
    let class = compose([Some("lumen-color-scale"), props.class.as_deref()]);
    let last = scale.stops.len().saturating_sub(1);

    rsx! {
        figure { class, style: "display:grid;gap:0.5rem;min-width:0;margin:0;color:hsl(var(--ink));font-family:var(--ui-font, inherit)",
            figcaption { class: "lumen-color-scale__label", style: "font-size:0.875rem;font-weight:600", "{props.label}" }
            if scale.valid {
                div {
                    class: "lumen-color-scale__bar",
                    "aria-hidden": "true",
                    style: "height:0.75rem;border-radius:var(--ui-radius-sm, 0.25rem);box-shadow:inset 0 0 0 1px hsl(var(--line));background-image:{scale.gradient}",
                }
                ol {
                    class: "lumen-color-scale__stops",
                    style: "display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.5rem;margin:0;padding:0;list-style:none;color:hsl(var(--ink-soft));font-size:0.75rem;line-height:1.3",
                    for (index, stop) in scale.stops.iter().enumerate() {
                        li {
                            key: "{index}",
                            class: "lumen-color-scale__stop",
                            style: format!(
                                "display:inline-flex;flex:1 1 0;gap:0.25rem;align-items:center;min-width:4rem;overflow-wrap:anywhere;{}",
                                if index == 0 {
                                    "justify-content:flex-start;text-align:left"
                                } else if index == last {
                                    "justify-content:flex-end;text-align:right"
                                } else {
                                    "justify-content:center;text-align:center"
                                }
                            ),
                            span {
                                class: "lumen-color-scale__swatch",
                                "aria-hidden": "true",
                                style: "flex:none;width:0.625rem;height:0.625rem;border-radius:999px;box-shadow:inset 0 0 0 1px hsl(var(--line));background:{stop.color}",
                            }
                            span { "{stop.label}" }
                        }
                    }
                }
            } else {
                p { class: "lumen-color-scale__empty", role: "status", style: "margin:0;color:hsl(var(--ink-muted));font-size:0.875rem", "{empty}" }
            }
        }
    }
}

/// Props for [`GaugeChart`] and [`ProgressRing`].
#[derive(Props, Clone, PartialEq)]
pub struct RadialChartProps {
    /// Visible label and accessible name.
    #[props(into)]
    pub label: String,
    /// Current value, clamped into `min..=max`.
    pub value: f64,
    /// Lower bound. Defaults to 0.
    #[props(default = 0.0)]
    pub min: f64,
    /// Upper bound. Defaults to 100.
    #[props(default = 100.0)]
    pub max: f64,
    /// Color of the filled arc. Defaults to `series-1`.
    pub tone: Option<ChartTone>,
    /// Formats the clamped value for a short reading in the original units. Defaults to the
    /// percentage of the range.
    pub format_value: Option<Callback<f64, String>>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
}

#[allow(clippy::too_many_lines)]
fn radial(props: &RadialChartProps, gauge: bool) -> Element {
    let native = use_native_chart_paints(ChartTone::Series1);
    let reading = radial_reading(props.value, props.min, props.max);
    let text = reading.map(|reading| {
        props.format_value.as_ref().map_or_else(
            || reading.percent_text(),
            |format| format.call(reading.current),
        )
    });
    let (arc, length, view_box) = if gauge {
        (
            "M 8 54 A 46 46 0 0 1 100 54",
            std::f64::consts::PI * RADIAL_RADIUS,
            "0 0 108 60",
        )
    } else {
        (
            "M 54 8 a 46 46 0 1 1 0 92 a 46 46 0 1 1 0 -92",
            std::f64::consts::TAU * RADIAL_RADIUS,
            "0 0 108 108",
        )
    };
    let filled = reading
        .filter(|reading| reading.percent > 0.0)
        .map(|reading| {
            format_summary_number(((reading.percent / 100.0 * length) * 1000.0).round() / 1000.0)
        });
    let dash_gap = format_summary_number((length * 1000.0).round() / 1000.0);
    let role = match (reading.is_some(), gauge) {
        (false, _) => "img",
        (true, true) => "meter",
        (true, false) => "progressbar",
    };
    let aria_label = if reading.is_some() {
        props.label.clone()
    } else {
        format!("{} —", props.label)
    };
    let block = if gauge {
        "ui-gauge-chart"
    } else {
        "ui-progress-ring"
    };
    let class = compose([
        Some("reading"),
        Some(block),
        gauge.then_some("gauge"),
        props.class.as_deref(),
    ]);
    let dial_width = if gauge { "15rem" } else { "9rem" };
    let value_style = if gauge {
        "position:absolute;top:40%;right:20%;bottom:0;left:20%;display:grid;place-content:center;font-size:1.5rem;font-variant-numeric:tabular-nums;color:hsl(var(--ink));line-height:1.1"
    } else {
        "position:absolute;top:16%;right:16%;bottom:16%;left:16%;display:grid;place-content:center;font-size:1.375rem;font-variant-numeric:tabular-nums;color:hsl(var(--ink));line-height:1.1"
    };
    let color = SvgColor::tone(props.tone, 0);
    let visible = text.clone().unwrap_or_else(|| "—".into());

    rsx! {
        div {
            class,
            style: "display:grid;grid-template-columns:minmax(0, 1fr);justify-items:center;gap:0.6rem;text-align:center;overflow-wrap:anywhere;font-family:var(--ui-font, inherit);font-size:0.875rem;color:hsl(var(--ink-soft))",
            div {
                class: "dial",
                role,
                "aria-label": "{aria_label}",
                "aria-valuemin": reading.map(|reading| format_summary_number(reading.min)),
                "aria-valuemax": reading.map(|reading| format_summary_number(reading.max)),
                "aria-valuenow": reading.map(|reading| format_summary_number(reading.current)),
                "aria-valuetext": text,
                style: "position:relative;width:min(100%, {dial_width})",
                svg {
                    "aria-hidden": "true",
                    "viewBox": view_box,
                    "fill": "none",
                    "stroke-width": "9",
                    "stroke-linecap": "round",
                    style: "display:block;width:100%;height:auto",
                    path { d: arc, ..svg_paint(native, &[("stroke", SvgColor::Track)], &[]) }
                    if let Some(filled) = filled {
                        path {
                            class: "{block}__value",
                            d: arc,
                            "stroke-dasharray": "{filled} {dash_gap}",
                            ..svg_paint(native, &[("stroke", color)], &[]),
                        }
                    }
                }
                strong { "aria-hidden": "true", style: value_style, "{visible}" }
            }
            span { "aria-hidden": "true", "{props.label}" }
        }
    }
}

/// A half-circle `meter` for a reading in a known range, such as storage used.
#[component]
pub fn GaugeChart(props: RadialChartProps) -> Element {
    radial(&props, true)
}

/// A full-circle `progressbar` for progress toward a goal, such as tasks completed.
#[component]
pub fn ProgressRing(props: RadialChartProps) -> Element {
    radial(&props, false)
}

/// Props for [`MetricComparisonCard`].
#[derive(Props, Clone, PartialEq)]
pub struct MetricComparisonCardProps {
    /// Metric name.
    #[props(into)]
    pub label: String,
    /// Current value. A non-finite value shows `—`.
    pub value: f64,
    /// Value to compare against. A non-finite value shows `—`.
    pub previous: f64,
    /// Visible name of the previous value, such as "Last week".
    #[props(into)]
    pub previous_label: String,
    /// Formats the value, the difference, and the previous value. Defaults to `String(value)`.
    pub format_value: Option<Callback<f64, String>>,
    /// Which direction of change is good. Neutral (the default) leaves the difference uncolored.
    #[props(default)]
    pub better: MetricBetter,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Extra content after the description.
    pub children: Element,
}

/// A [`Stat`] with the signed difference from a previous value.
#[component]
pub fn MetricComparisonCard(props: MetricComparisonCardProps) -> Element {
    let format = props.format_value.as_ref();
    let show = |value: f64| {
        if value.is_finite() {
            format_with(format, value, format_summary_number)
        } else {
            "—".to_string()
        }
    };
    let value = show(props.value);
    let previous = show(props.previous);
    let change = metric_change(props.value, props.previous, props.better).map(|(change, tone)| {
        let sign = if change > 0.0 { "+" } else { "" };
        let tone = match tone {
            MetricChangeTone::Neutral => StatTrendTone::Neutral,
            MetricChangeTone::Success => StatTrendTone::Success,
            MetricChangeTone::Danger => StatTrendTone::Danger,
        };

        (
            format!(
                "{sign}{}",
                format_with(format, change, format_summary_number)
            ),
            tone,
        )
    });

    rsx! {
        Stat { class: props.class.clone(), label: props.label.clone(), value,
            if let Some((text, tone)) = change {
                StatTrend { tone, "{text}" }
            }
            StatDescription { "{props.previous_label} {previous}" }
            {props.children}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::inputs::number_field_host::set_scripting_for_tests;

    #[component]
    fn SvgCharts() -> Element {
        rsx! {
            SlopeChart {
                label: "Scores",
                data: vec![SlopeDatum::new("A", Some(1.0), Some(3.0))],
            }
            RadarChart {
                label: "Skills",
                data: vec![
                    SummaryDatum::new("A", 40.0),
                    SummaryDatum::new("B", 60.0),
                    SummaryDatum::new("C", 80.0),
                ],
            }
            GaugeChart { label: "Storage", value: 64.0, tone: ChartTone::Danger }
            ProgressRing { label: "Tasks", value: 18.0, max: 24.0 }
        }
    }

    fn svg_markup(html: &str) -> String {
        html.split("<svg")
            .skip(1)
            .filter_map(|part| part.split("</svg>").next())
            .collect()
    }

    #[test]
    fn native_svg_marks_use_literal_paints() {
        set_scripting_for_tests(Some(false));
        let html = dioxus_ssr::render_element(rsx! { SvgCharts {} });
        set_scripting_for_tests(None);
        let svg = svg_markup(&html);

        assert!(!svg.contains("var(--"), "{svg}");
        assert!(svg.contains("stroke=\"rgb("), "{svg}");
        assert!(svg.contains("fill=\"rgb("), "{svg}");
        assert!(svg.contains("stroke-width=\"0.75\""), "{svg}");
    }

    #[test]
    fn web_svg_marks_keep_token_paints() {
        for scripting in [None, Some(true)] {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! { SvgCharts {} });
            set_scripting_for_tests(None);
            let svg = svg_markup(&html);

            assert!(svg.contains("stroke:hsl(var(--line))"), "{svg}");
            assert!(svg.contains("stroke:hsl(var(--surface-strong))"), "{svg}");
            assert!(svg.contains("stroke:hsl(var(--danger))"), "{svg}");
            assert!(!svg.contains("stroke=\"rgb("), "{svg}");
        }
    }
}
