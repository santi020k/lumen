//! [`LollipopChart`] and [`DumbbellChart`]: horizontal rankings and paired before/after values on
//! one zero-inclusive scale.

use crate::charts::frame::ChartDisclosure;
use std::collections::HashSet;

use dioxus::prelude::*;

use super::super::format::css_percent;
use super::super::frame::{ChartPresentation, render_frame};
use super::super::model::{ChartDomain, ChartLabels, ChartTone, format_with};
use super::super::scale::{chart_ticks, nice_domain, scale_value};
use super::{empty_status, is_blank, is_measurement, tick_style};
use crate::class::{Glass, compose};

/// One row of a [`LollipopChart`] or [`DumbbellChart`].
#[derive(Clone, Debug, PartialEq)]
pub struct ChartComparisonDatum {
    /// A unique, non-blank id.
    pub id: String,
    /// The non-blank row name.
    pub label: String,
    /// The value, or `None` when unknown.
    pub value: Option<f64>,
    /// The earlier value a [`DumbbellChart`] compares against. Lollipops ignore it.
    pub reference: Option<f64>,
    /// The row color; defaults to the series tone for the row position.
    pub tone: Option<ChartTone>,
}

impl ChartComparisonDatum {
    /// A row with an id, a name, and a value.
    pub fn new(
        id: impl Into<String>,
        label: impl Into<String>,
        value: impl Into<Option<f64>>,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            value: value.into(),
            reference: None,
            tone: None,
        }
    }

    /// Sets the reference value.
    #[must_use]
    pub fn with_reference(mut self, reference: impl Into<Option<f64>>) -> Self {
        self.reference = reference.into();
        self
    }

    /// Sets the row color.
    #[must_use]
    pub fn with_tone(mut self, tone: ChartTone) -> Self {
        self.tone = Some(tone);
        self
    }
}

/// Props for [`LollipopChart`].
#[derive(Props, Clone, PartialEq)]
pub struct LollipopChartProps {
    /// The rows. Any invalid row (blank id or label, non-finite value, duplicate id) marks the
    /// whole chart invalid.
    #[props(default)]
    pub data: Vec<ChartComparisonDatum>,
    /// The scale; defaults to zero through the data extent. It must enclose every value.
    pub domain: Option<ChartDomain>,
    /// The name of the value column. Defaults to the `value` label.
    #[props(into)]
    pub value_label: Option<String>,
    /// Formats values. Defaults to JavaScript's `String(value)`.
    pub format_value: Option<Callback<f64, String>>,
    /// Visible and assistive text.
    pub labels: Option<ChartLabels>,
    /// Shows the collapsible data table.
    #[props(default = true)]
    pub show_table: bool,
    /// The chart title.
    #[props(into)]
    pub heading: Option<String>,
    /// Supporting text under the heading.
    #[props(into)]
    pub description: Option<String>,
    /// A headline value beside the heading.
    #[props(into)]
    pub value: Option<String>,
    /// A screen reader summary.
    #[props(into)]
    pub summary: Option<String>,
    /// A visible caption.
    #[props(into)]
    pub caption: Option<String>,
    /// `Bare` removes the card chrome.
    #[props(default)]
    pub presentation: ChartPresentation,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<figure>` or global attribute.
    #[props(extends = GlobalAttributes, extends = figure)]
    pub attributes: Vec<Attribute>,
}

/// Props for [`DumbbellChart`].
#[derive(Props, Clone, PartialEq)]
pub struct DumbbellChartProps {
    /// The rows with their reference values. Any invalid row marks the whole chart invalid.
    #[props(default)]
    pub data: Vec<ChartComparisonDatum>,
    /// The scale; defaults to zero through the extent of values and references.
    pub domain: Option<ChartDomain>,
    /// The name of the value column. Defaults to the `value` label.
    #[props(into)]
    pub value_label: Option<String>,
    /// The name of the reference column.
    #[props(default = "Before".to_string(), into)]
    pub reference_label: String,
    /// Formats values. Defaults to JavaScript's `String(value)`.
    pub format_value: Option<Callback<f64, String>>,
    /// Visible and assistive text.
    pub labels: Option<ChartLabels>,
    /// Shows the collapsible data table.
    #[props(default = true)]
    pub show_table: bool,
    /// The chart title.
    #[props(into)]
    pub heading: Option<String>,
    /// Supporting text under the heading.
    #[props(into)]
    pub description: Option<String>,
    /// A headline value beside the heading.
    #[props(into)]
    pub value: Option<String>,
    /// A screen reader summary.
    #[props(into)]
    pub summary: Option<String>,
    /// A visible caption.
    #[props(into)]
    pub caption: Option<String>,
    /// `Bare` removes the card chrome.
    #[props(default)]
    pub presentation: ChartPresentation,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<figure>` or global attribute.
    #[props(extends = GlobalAttributes, extends = figure)]
    pub attributes: Vec<Attribute>,
}

/// A row with its positions on the `0..1` scale.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct ComparisonRow {
    pub(crate) datum: ChartComparisonDatum,
    pub(crate) reference: Option<f64>,
    pub(crate) value_position: Option<f64>,
    pub(crate) reference_position: Option<f64>,
    pub(crate) start: f64,
    pub(crate) width: f64,
}

/// `createLumenComparisonGeometry`.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct ComparisonModel {
    pub(crate) valid: bool,
    pub(crate) domain: ChartDomain,
    pub(crate) ticks: Vec<f64>,
    pub(crate) rows: Vec<ComparisonRow>,
}

fn valid_row(datum: &ChartComparisonDatum) -> bool {
    !is_blank(&datum.id)
        && !is_blank(&datum.label)
        && is_measurement(datum.value)
        && is_measurement(datum.reference)
}

pub(crate) fn comparison_geometry(
    data: &[ChartComparisonDatum],
    domain: Option<ChartDomain>,
    paired: bool,
) -> ComparisonModel {
    let mut ids = HashSet::new();
    let (mut min, mut max) = (0.0_f64, 0.0_f64);
    let valid_data = data.iter().all(|datum| {
        if !valid_row(datum) || !ids.insert(datum.id.as_str()) {
            return false;
        }

        let reference = if paired { datum.reference } else { None };

        for value in [datum.value, reference].into_iter().flatten() {
            min = min.min(value);
            max = max.max(value);
        }

        true
    });
    let requested = domain.unwrap_or_else(|| {
        nice_domain(ChartDomain::new(
            min,
            if max - min == 0.0 { max + 1.0 } else { max },
        ))
    });
    let valid = valid_data
        && requested.min.is_finite()
        && requested.max.is_finite()
        && requested.min < requested.max
        && requested.min <= min
        && requested.max >= max;
    let domain = if valid {
        requested
    } else {
        ChartDomain::new(0.0, 1.0)
    };
    let position = |value: f64| scale_value(value, domain, 0.0, 1.0);
    let rows = if valid {
        data.iter()
            .map(|datum| {
                let reference = if paired { datum.reference } else { Some(0.0) };
                let value_position = datum.value.map(position);
                let reference_position = reference.map(position);

                ComparisonRow {
                    reference,
                    value_position,
                    reference_position,
                    start: value_position
                        .unwrap_or(0.0)
                        .min(reference_position.unwrap_or(0.0)),
                    width: match (value_position, reference_position) {
                        (Some(value), Some(reference)) => (value - reference).abs(),
                        _ => 0.0,
                    },
                    datum: datum.clone(),
                }
            })
            .collect()
    } else {
        Vec::new()
    };

    ComparisonModel {
        valid,
        domain,
        ticks: chart_ticks(domain),
        rows,
    }
}

/// The shared props of both comparison charts.
struct ComparisonOptions<'a> {
    data: &'a [ChartComparisonDatum],
    domain: Option<ChartDomain>,
    paired: bool,
    value_label: Option<&'a String>,
    reference_label: &'a str,
    format_value: Option<Callback<f64, String>>,
    labels: ChartLabels,
    show_table: bool,
}

/// A prepared comparison row.
#[derive(Clone, PartialEq)]
struct RowView {
    id: String,
    label: String,
    tone: &'static str,
    reference: String,
    value: String,
    connector: Option<String>,
    reference_left: Option<String>,
    dot_left: Option<String>,
}

fn comparison_body(options: &ComparisonOptions<'_>) -> Result<Element, String> {
    let labels = &options.labels;
    let model = comparison_geometry(options.data, options.domain, options.paired);
    let paired = options.paired;

    if !model.valid || model.rows.is_empty() {
        return Err(if model.valid {
            labels.empty.clone()
        } else {
            labels.invalid_data.clone()
        });
    }

    let format_value = options.format_value;
    let format = |value: Option<f64>| match value {
        Some(value) => format_with(format_value.as_ref(), value),
        None => labels.not_available.clone(),
    };
    let title = options
        .value_label
        .cloned()
        .unwrap_or_else(|| labels.value.clone());
    let rows: Vec<RowView> = model
        .rows
        .iter()
        .enumerate()
        .map(|(index, row)| RowView {
            id: row.datum.id.clone(),
            label: row.datum.label.clone(),
            tone: ChartTone::resolve(row.datum.tone, index).class_name(),
            reference: format(row.reference),
            value: format(row.datum.value),
            connector: row.value_position.zip(row.reference_position).map(|_| {
                format!(
                    "left:{};width:{}",
                    css_percent(row.start),
                    css_percent(row.width)
                )
            }),
            reference_left: row.reference_position.filter(|_| paired).map(css_percent),
            dot_left: row.value_position.map(css_percent),
        })
        .collect();
    let ticks: Vec<(String, String)> = model
        .ticks
        .iter()
        .map(|tick| {
            (
                tick_style(scale_value(*tick, model.domain, 0.0, 1.0)),
                format_with(format_value.as_ref(), *tick),
            )
        })
        .collect();
    let reference_label = options.reference_label.to_string();

    Ok(rsx! {
        div { class: "ui-comparison-chart__legend",
            span { "{labels.category}" }
            span {
                if paired {
                    "{reference_label} "
                    span { aria_hidden: "true", "→" }
                    " "
                }
                "{title}"
            }
        }
        ul { class: "ui-comparison-chart__rows",
            for row in rows.iter() {
                li { key: "{row.id}", class: row.tone,
                    div { class: "ui-comparison-chart__label",
                        span { "{row.label}" }
                        span {
                            if paired {
                                "{row.reference} "
                                span { aria_hidden: "true", "→" }
                                " "
                            }
                            strong { "{row.value}" }
                        }
                    }
                    div { class: "ui-comparison-chart__track", aria_hidden: "true",
                        if let Some(style) = &row.connector {
                            span { class: "ui-comparison-chart__connector", style: "{style}" }
                        }
                        if let Some(left) = &row.reference_left {
                            span { class: "ui-comparison-chart__reference", style: "left:{left}" }
                        }
                        if let Some(left) = &row.dot_left {
                            span { class: "ui-comparison-chart__dot", style: "left:{left}" }
                        }
                    }
                }
            }
        }
        div { class: "ui-bullet-chart__ticks", aria_hidden: "true",
            for (key, text) in ticks {
                span { key: "{key}", style: "{key}", "{text}" }
            }
        }
        if options.show_table {
            {comparison_table(labels, paired, &reference_label, &title, &rows)}
        }
    })
}

/// The comparison data table.
fn comparison_table(
    labels: &ChartLabels,
    paired: bool,
    reference_label: &str,
    title: &str,
    rows: &[RowView],
) -> Element {
    rsx! {
        ChartDisclosure { label: labels.view_data.clone(),
            div { role: "group", tabindex: "0", aria_label: "{labels.chart_data}",
                table {
                    thead {
                        tr {
                            th { scope: "col", "{labels.category}" }
                            if paired {
                                th { scope: "col", "{reference_label}" }
                            }
                            th { scope: "col", "{title}" }
                        }
                    }
                    tbody {
                        for row in rows.iter() {
                            tr { key: "{row.id}",
                                th { scope: "row", "{row.label}" }
                                if paired {
                                    td { "{row.reference}" }
                                }
                                td { "{row.value}" }
                            }
                        }
                    }
                }
            }
        }
    }
}

/// A ranking of single values: each row draws a stem from zero to a dot.
#[component]
pub fn LollipopChart(props: LollipopChartProps) -> Element {
    let options = ComparisonOptions {
        data: &props.data,
        domain: props.domain,
        paired: false,
        value_label: props.value_label.as_ref(),
        reference_label: "Before",
        format_value: props.format_value,
        labels: props.labels.clone().unwrap_or_default(),
        show_table: props.show_table,
    };
    let body = comparison_body(&options);
    let class = compose([
        Some("ui-comparison-chart"),
        Some("ui-lollipop-chart"),
        props.class.as_deref(),
    ]);
    let frame = super::super::frame::chart_frame!(props, class, props.summary.clone());

    render_frame(frame, body.unwrap_or_else(|message| empty_status(&message)))
}

/// Before-and-after pairs: each row connects a reference dot to the current value.
#[component]
pub fn DumbbellChart(props: DumbbellChartProps) -> Element {
    let options = ComparisonOptions {
        data: &props.data,
        domain: props.domain,
        paired: true,
        value_label: props.value_label.as_ref(),
        reference_label: &props.reference_label,
        format_value: props.format_value,
        labels: props.labels.clone().unwrap_or_default(),
        show_table: props.show_table,
    };
    let body = comparison_body(&options);
    let class = compose([
        Some("ui-comparison-chart"),
        Some("ui-dumbbell-chart"),
        props.class.as_deref(),
    ]);
    let frame = super::super::frame::chart_frame!(props, class, props.summary.clone());

    render_frame(frame, body.unwrap_or_else(|message| empty_status(&message)))
}

#[cfg(test)]
mod tests {
    use super::{ChartComparisonDatum, comparison_geometry};
    use crate::charts::model::ChartDomain;

    fn data() -> Vec<ChartComparisonDatum> {
        vec![
            ChartComparisonDatum::new("a", "A", 64.0).with_reference(40.0),
            ChartComparisonDatum::new("b", "B", -12.0).with_reference(None),
            ChartComparisonDatum::new("c", "C", None).with_reference(80.0),
        ]
    }

    #[test]
    fn lollipops_measure_from_zero() {
        let model = comparison_geometry(&data(), None, false);
        assert!(model.valid);
        assert_eq!(model.domain, ChartDomain::new(-25.0, 75.0));
        assert_eq!(model.ticks, vec![-25.0, 0.0, 25.0, 50.0, 75.0]);
        let first = &model.rows[0];
        assert_eq!(first.reference, Some(0.0));
        assert!((first.width - 0.64).abs() < 1e-12);
        assert_eq!(model.rows[2].value_position, None);
        assert!(model.rows[2].width.abs() < f64::EPSILON);
    }

    #[test]
    fn dumbbells_include_references_in_the_domain() {
        let model = comparison_geometry(&data(), None, true);
        assert_eq!(model.domain, ChartDomain::new(-20.0, 80.0));
        assert_eq!(model.ticks, vec![-20.0, 0.0, 20.0, 40.0, 60.0, 80.0]);
        assert_eq!(model.rows[1].reference_position, None);
        assert!(model.rows[1].width.abs() < f64::EPSILON);
    }

    #[test]
    fn explicit_bounds_and_observations_stay_exact() {
        let domain = ChartDomain::new(-13.0, 83.0);
        let model = comparison_geometry(&data(), Some(domain), true);
        assert!(model.valid);
        assert_eq!(model.domain, domain);
        assert_eq!(model.rows[0].datum.value, Some(64.0));
        assert_eq!(model.rows[0].reference, Some(40.0));
        assert_eq!(model.rows[0].value_position, Some(77.0 / 96.0));
        assert_eq!(model.ticks, vec![0.0, 20.0, 40.0, 60.0, 80.0]);
    }

    #[test]
    fn flat_and_empty_data_get_a_unit_domain() {
        let zero = comparison_geometry(&[ChartComparisonDatum::new("a", "A", 0.0)], None, false);
        assert_eq!(zero.domain, ChartDomain::new(0.0, 1.0));
        let empty = comparison_geometry(&[], None, true);
        assert!(empty.valid && empty.rows.is_empty());
    }

    #[test]
    fn invalid_rows_and_domains_fail_closed() {
        let duplicate = vec![
            ChartComparisonDatum::new("a", "A", 1.0),
            ChartComparisonDatum::new("a", "B", 2.0),
        ];
        assert!(!comparison_geometry(&duplicate, None, false).valid);
        let nan = vec![ChartComparisonDatum::new("a", "A", f64::NAN)];
        assert!(!comparison_geometry(&nan, None, false).valid);
        let bad_reference =
            vec![ChartComparisonDatum::new("a", "A", 1.0).with_reference(f64::INFINITY)];
        assert!(!comparison_geometry(&bad_reference, None, false).valid);
        let blank = vec![ChartComparisonDatum::new("\t", "A", 1.0)];
        assert!(!comparison_geometry(&blank, None, false).valid);
        let narrow = Some(ChartDomain::new(0.0, 50.0));
        let model = comparison_geometry(&data(), narrow, true);
        assert!(!model.valid && model.rows.is_empty());
        assert_eq!(model.domain, ChartDomain::new(0.0, 1.0));
    }
}
