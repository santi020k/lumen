//! Chart plots take their accessible name from the chart's `aria-label`, then its heading, then
//! the `chart_data` label: the precedence of lumen-react's `getChartPlotLabel`.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

fn sales() -> Vec<ChartSeries> {
    vec![ChartSeries::new(
        "sales",
        "Sales",
        [ChartDatum::new("Jan", 10.0), ChartDatum::new("Feb", 20.0)],
    )]
}

fn points() -> Vec<ChartSeries> {
    vec![ChartSeries::new(
        "sales",
        "Sales",
        [ChartDatum::new(1, 10.0), ChartDatum::new(2, 20.0)],
    )]
}

fn bars() -> Vec<ComboChartSeries> {
    sales().into_iter().map(ComboChartSeries::bar).collect()
}

fn ranges() -> Vec<RangeChartDatum> {
    vec![
        RangeChartDatum::new("Jan", 5.0, 10.0),
        RangeChartDatum::new("Feb", 15.0, 20.0),
    ]
}

fn days() -> Vec<CalendarHeatmapDatum> {
    vec![
        CalendarHeatmapDatum::new("2026-01-05", 2.0),
        CalendarHeatmapDatum::new("2026-01-06", 4.0),
    ]
}

fn sales_labels() -> ChartLabels {
    ChartLabels {
        chart_data: "Sales data".into(),
        ..ChartLabels::default()
    }
}

/// The accessible names of the `role="region"` plots in `html`.
fn plot_names(html: &str) -> Vec<String> {
    opening_tags(html, "div")
        .into_iter()
        .filter(|tag| attribute(tag, "role").as_deref() == Some("region"))
        .filter_map(|tag| attribute(&tag, "aria-label"))
        .collect()
}

#[test]
fn bar_chart_plots_take_the_chart_name() {
    let labelled = support::render(rsx! {
        BarChart { aria_label: "Sales by month", heading: "Sales", series: sales() }
    });
    let headed = support::render(rsx! {
        BarChart { heading: "Sales", labels: sales_labels(), series: sales() }
    });
    let custom = support::render(rsx! { BarChart { labels: sales_labels(), series: sales() } });
    let unnamed = support::render(rsx! { BarChart { series: sales() } });

    assert_eq!(plot_names(&labelled), ["Sales by month"]);
    assert_eq!(plot_names(&headed), ["Sales"]);
    assert_eq!(plot_names(&custom), ["Sales data"]);
    assert_eq!(plot_names(&unnamed), ["Chart data"]);
}

#[test]
fn combo_chart_plots_take_the_chart_name() {
    let labelled = support::render(rsx! {
        ComboChart { aria_label: "Sales by month", heading: "Sales", series: bars() }
    });
    let headed = support::render(rsx! {
        ComboChart { heading: "Sales", labels: sales_labels(), series: bars() }
    });
    let unnamed = support::render(rsx! { ComboChart { series: bars() } });

    assert_eq!(plot_names(&labelled), ["Sales by month"]);
    assert_eq!(plot_names(&headed), ["Sales"]);
    assert_eq!(plot_names(&unnamed), ["Chart data"]);
}

#[test]
fn range_chart_plots_take_the_chart_name() {
    let labelled = support::render(rsx! {
        RangeChart { aria_label: "Sales range", data: ranges(), heading: "Sales" }
    });
    let headed = support::render(rsx! {
        RangeChart { data: ranges(), heading: "Sales", labels: sales_labels() }
    });
    let unnamed = support::render(rsx! { RangeChart { data: ranges() } });

    assert_eq!(plot_names(&labelled), ["Sales range"]);
    assert_eq!(plot_names(&headed), ["Sales"]);
    assert_eq!(plot_names(&unnamed), ["Chart data"]);
}

#[test]
fn scatter_chart_plots_take_the_chart_name() {
    let labelled = support::render(rsx! {
        ScatterChart { aria_label: "Sales by week", heading: "Sales", series: points() }
    });
    let headed = support::render(rsx! {
        ScatterChart { heading: "Sales", labels: sales_labels(), series: points() }
    });
    let unnamed = support::render(rsx! { ScatterChart { series: points() } });

    assert_eq!(plot_names(&labelled), ["Sales by week"]);
    assert_eq!(plot_names(&headed), ["Sales"]);
    assert_eq!(plot_names(&unnamed), ["Chart data"]);
}

/// The accessible names of the scrollable calendar heatmap plot groups in `html`.
fn calendar_plot_names(html: &str) -> Vec<String> {
    opening_tags(html, "div")
        .into_iter()
        .filter(|tag| attribute(tag, "class").as_deref() == Some("ui-calendar-heatmap__plot"))
        .filter_map(|tag| attribute(&tag, "aria-label"))
        .collect()
}

#[test]
fn calendar_heatmap_plots_take_the_chart_name() {
    let labelled = support::render(rsx! {
        CalendarHeatmap {
            aria_label: "Sales by day",
            data: days(),
            end_date: "2026-01-11",
            heading: "Sales",
            start_date: "2026-01-05",
        }
    });
    let headed = support::render(rsx! {
        CalendarHeatmap {
            data: days(),
            end_date: "2026-01-11",
            heading: "Sales",
            labels: sales_labels(),
            start_date: "2026-01-05",
        }
    });
    let custom = support::render(rsx! {
        CalendarHeatmap {
            data: days(),
            end_date: "2026-01-11",
            labels: sales_labels(),
            start_date: "2026-01-05",
        }
    });
    let unnamed = support::render(rsx! {
        CalendarHeatmap { data: days(), end_date: "2026-01-11", start_date: "2026-01-05" }
    });

    assert_eq!(calendar_plot_names(&labelled), ["Sales by day"]);
    assert_eq!(calendar_plot_names(&headed), ["Sales"]);
    assert_eq!(calendar_plot_names(&custom), ["Sales data"]);
    assert_eq!(calendar_plot_names(&unnamed), ["Chart data"]);
}

#[test]
fn chart_data_tables_keep_the_generic_data_label() {
    let html = support::render(rsx! {
        BarChart { aria_label: "Sales by month", heading: "Sales", series: sales() }
    });
    let groups: Vec<String> = opening_tags(&html, "div")
        .into_iter()
        .filter(|tag| attribute(tag, "role").as_deref() == Some("group"))
        .filter_map(|tag| attribute(&tag, "aria-label"))
        .collect();

    assert_eq!(groups, ["Chart data"]);
}
