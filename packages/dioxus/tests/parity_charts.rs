//! Markup parity with `@santi020k/lumen-react` for the charts group. See `tests/support/mod.rs`
//! for the normalization rules.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const FIXTURES: &str = include_str!("fixtures/charts.json");

/// Cases with `on_datum_activate`. lumen-react marks their root `data-ui-chart-adapter="react"`;
/// lumen-dioxus handles activation in Rust and writes `"dioxus"`. That one attribute value is the
/// only accepted difference, and the test checks that it is present.
const ADAPTER_CASES: &[&str] = &[
    "bar-chart-activation",
    "combo-chart-activation",
    "line-chart-activation",
    "pie-chart-activation",
    "range-chart-activation",
    "scatter-chart-activation",
];

#[test]
fn dioxus_markup_matches_lumen_react() {
    let fixtures = support::fixtures(FIXTURES);
    let cases = cases();
    let names: Vec<&str> = cases.iter().map(|(name, _)| *name).collect();

    for fixture in fixtures.keys() {
        assert!(
            names.contains(&fixture.as_str()),
            "fixture {fixture} has no Dioxus case"
        );
    }

    let mut failures = Vec::new();

    for (name, element) in cases {
        let react = fixtures.get(name).unwrap_or_else(|| {
            panic!("missing fixture {name}; run pnpm run generate:dioxus-fixtures")
        });
        // Dioxus SSR escapes `"` in attribute values as `&#34;`, which the shared harness does
        // not decode yet; it is the same character as React's `&quot;`.
        let mut dioxus = support::render(element).replace("&#34;", "&quot;");

        if ADAPTER_CASES.contains(&name) {
            let marker = r#"data-ui-chart-adapter="dioxus""#;

            if !dioxus.contains(marker) {
                failures.push(format!("{name}: missing {marker}"));
            }

            dioxus = dioxus.replace(marker, r#"data-ui-chart-adapter="react""#);
        }

        let expected = support::tokenize(&support::normalize_generated_ids(react));
        let actual = support::tokenize(&support::normalize_generated_ids(&dioxus));

        if expected != actual {
            let index = expected
                .iter()
                .zip(&actual)
                .position(|(left, right)| left != right)
                .unwrap_or_else(|| expected.len().min(actual.len()));
            failures.push(format!(
                "{name}: first difference at token {index}\n  react: {:?}\n dioxus: {:?}\n",
                expected.get(index.saturating_sub(1)..(index + 2).min(expected.len())),
                actual.get(index.saturating_sub(1)..(index + 2).min(actual.len())),
            ));
        }
    }

    assert!(
        failures.is_empty(),
        "{} parity failures:\n{}",
        failures.len(),
        failures.join("\n")
    );
}

fn cases() -> Vec<(&'static str, Element)> {
    let mut cases = core_cases();
    cases.extend(line_cases());
    cases.extend(series_cases());
    cases.extend(extended_cases());
    cases.extend(sizing_cases());
    cases
}

fn months() -> [&'static str; 6] {
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
}

fn revenue() -> ChartSeries {
    let values = [42.0, 58.0, 51.0, 73.0, 66.0, 88.0];

    ChartSeries::new(
        "revenue",
        "Revenue",
        months()
            .into_iter()
            .zip(values)
            .map(|(x, y)| ChartDatum::new(x, y)),
    )
}

fn costs() -> ChartSeries {
    ChartSeries::new(
        "costs",
        "Costs",
        [
            ChartDatum::new("Jan", 30.0),
            ChartDatum::missing("Feb"),
            ChartDatum::new("Mar", 44.0),
            ChartDatum::new("Apr", 39.0).with_id("apr-costs"),
            ChartDatum::new("Jul", 12.0),
        ],
    )
}

#[component]
fn BarChartActivation() -> Element {
    rsx! { BarChart { on_datum_activate: move |_| {}, series: vec![revenue(), costs()] } }
}

#[component]
fn BarChartFormat() -> Element {
    let format_value = use_callback(currency);
    let format_category = use_callback(|category: ChartX| format!("Month {}", category.display()));

    rsx! {
        BarChart {
            format_category,
            format_value,
            series: vec![revenue()],
            show_table: true,
        }
    }
}

fn share() -> ChartSeries {
    ChartSeries::new(
        "traffic",
        "Traffic",
        [
            ChartDatum::new("direct", 48.0).with_x_label("Direct"),
            ChartDatum::new("search", 31.0).with_label("Search (organic)"),
            ChartDatum::new("social", 0.4).with_tone(ChartTone::Accent),
            ChartDatum::new("email", 0.0),
            ChartDatum::missing("other"),
        ],
    )
}

fn bubbles() -> Vec<ChartSeries> {
    vec![
        ChartSeries::new(
            "north",
            "North",
            [
                ChartDatum::new(1, 4.0).with_size(12.0),
                ChartDatum::new(3, 9.0).with_size(40.0),
                ChartDatum::new(6, 7.5)
                    .with_id("big")
                    .with_label("7.5k")
                    .with_size(90.0)
                    .with_x_label("Six"),
                ChartDatum::new("oops", 3.0),
                ChartDatum::missing(8),
            ],
        ),
        ChartSeries::new(
            "south",
            "South",
            [ChartDatum::new(2, 2.0), ChartDatum::new(5, 11.0)],
        )
        .with_tone(ChartTone::Warning),
    ]
}

fn heat() -> Vec<HeatmapDatum> {
    vec![
        HeatmapDatum::new("Mon", "AM", 3.0),
        HeatmapDatum::new("Tue", "AM", 8.0),
        HeatmapDatum::new("Wed", "AM", None),
        HeatmapDatum::new("Mon", "PM", 12.0)
            .with_id("mon-pm")
            .with_label("Peak"),
        HeatmapDatum::new("Tue", "PM", -4.0).with_axis_labels("Tuesday", "Afternoon"),
        HeatmapDatum::new("Mon", "AM", 99.0),
    ]
}

fn ranges() -> Vec<RangeChartDatum> {
    vec![
        RangeChartDatum::new("Mon", 9.0, 18.0),
        RangeChartDatum::new("Tue", 11.0, 21.0).with_id("tue"),
        RangeChartDatum::new("Wed", 8.0, None),
        RangeChartDatum::new("Thu", 10.0, 17.0)
            .with_label("Mild")
            .with_x_label("Thursday"),
        RangeChartDatum::new("Fri", 12.0, 19.0),
    ]
}

fn combo() -> Vec<ComboChartSeries> {
    let margin = [12.0, 20.0, 7.0, 34.0, 27.0, 41.0];

    vec![
        ComboChartSeries::bar(revenue()),
        ComboChartSeries::bar(costs()),
        ComboChartSeries::line(ChartSeries::new(
            "margin",
            "Margin",
            months()
                .into_iter()
                .zip(margin)
                .map(|(x, y)| ChartDatum::new(x, y)),
        )),
    ]
}

#[component]
fn ComboChartActivation() -> Element {
    rsx! { ComboChart { on_datum_activate: move |_| {}, series: combo() } }
}

#[component]
fn PieChartActivation() -> Element {
    rsx! { PieChart { on_datum_activate: move |_| {}, series: share() } }
}

#[component]
fn RangeChartActivation() -> Element {
    rsx! { RangeChart { data: ranges(), on_datum_activate: move |_| {}, tone: ChartTone::Warning } }
}

#[component]
fn ScatterChartActivation() -> Element {
    rsx! { ScatterChart { on_datum_activate: move |_| {}, series: bubbles() } }
}

#[allow(clippy::too_many_lines)]
fn series_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "chart",
            rsx! {
                Chart {
                    description: "Last 30 days",
                    heading: "Active users",
                    id: "users",
                    summary: "Up 12 percent.",
                    value: "4,210",
                    Sparkline { values: vec![2.0, 4.0, 3.0, 6.0] }
                }
            },
        ),
        (
            "chart-bare-glass",
            rsx! {
                Chart {
                    class: "extra",
                    glass: Glass::Subtle,
                    presentation: ChartPresentation::Bare,
                    "Body"
                }
            },
        ),
        (
            "chart-empty-heading",
            rsx! { Chart { description: "Only a description", heading: "", "Body" } },
        ),
        (
            "combo-chart",
            rsx! { ComboChart { heading: "Revenue and margin", series: combo() } },
        ),
        ("combo-chart-activation", rsx! { ComboChartActivation {} }),
        ("combo-chart-empty", rsx! { ComboChart {} }),
        (
            "combo-chart-lines",
            rsx! {
                ComboChart {
                    series: vec![
                        ComboChartSeries::area(revenue().with_tone(ChartTone::Success)),
                        ComboChartSeries::line(costs()),
                    ],
                    show_legend: false,
                    show_table: false,
                }
            },
        ),
        ("heatmap-empty", rsx! { Heatmap { show_legend: false } }),
        (
            "heatmap-missing",
            rsx! {
                Heatmap {
                    data: heat()
                        .into_iter()
                        .map(|cell| HeatmapDatum { value: None, ..cell })
                        .collect::<Vec<_>>(),
                    heading: "Load by shift",
                }
            },
        ),
        (
            "pie-chart",
            rsx! {
                PieChart {
                    center_label: "Visits",
                    center_value: "79.4k",
                    heading: "Traffic",
                    series: share(),
                }
            },
        ),
        ("pie-chart-activation", rsx! { PieChartActivation {} }),
        ("pie-chart-empty", rsx! { PieChart {} }),
        (
            "pie-chart-pie",
            rsx! {
                PieChart {
                    center_label: "Ignored",
                    series: ChartSeries::new("single", "Single", [ChartDatum::new("only", 5.0)]),
                    show_legend: false,
                    variant: PieChartVariant::Pie,
                }
            },
        ),
        (
            "range-chart",
            rsx! { RangeChart { data: ranges(), heading: "Temperature" } },
        ),
        ("range-chart-activation", rsx! { RangeChartActivation {} }),
        (
            "range-chart-empty",
            rsx! { RangeChart { show_table: false } },
        ),
        (
            "scatter-chart",
            rsx! {
                ScatterChart {
                    heading: "Deals",
                    references: vec![
                        ScatterChartReference {
                            id: "target".into(),
                            label: "Target".into(),
                            y: Some(8.0),
                            ..ScatterChartReference::default()
                        },
                        ScatterChartReference {
                            id: "focus".into(),
                            label: "Focus area".into(),
                            x: Some(2.0),
                            x_end: Some(5.0),
                            y: Some(3.0),
                            y_end: Some(10.0),
                        },
                        ScatterChartReference {
                            id: "cut".into(),
                            label: "Cutoff".into(),
                            x: Some(4.0),
                            ..ScatterChartReference::default()
                        },
                    ],
                    series: bubbles(),
                }
            },
        ),
        (
            "scatter-chart-activation",
            rsx! { ScatterChartActivation {} },
        ),
        ("scatter-chart-empty", rsx! { ScatterChart {} }),
        (
            "scatter-chart-log",
            rsx! {
                ScatterChart {
                    domain: ChartBounds::new(0.0, 20.0),
                    series: vec![
                        ChartSeries::new(
                            "log",
                            "Log",
                            [
                                ChartDatum::new(1, 3.0),
                                ChartDatum::new(10, 5.0),
                                ChartDatum::new(1000, 15.0),
                                ChartDatum::new(-5, 1.0),
                            ],
                        ),
                    ],
                    show_table: false,
                    x_scale: ScatterChartScale::Log,
                }
            },
        ),
    ]
}

#[component]
fn LineChartActivation() -> Element {
    rsx! { LineChart { on_datum_activate: move |_| {}, series: vec![costs()] } }
}

#[component]
fn LineChartFormat() -> Element {
    let format_value = use_callback(currency);
    let format_category = use_callback(|category: ChartX| format!("Month {}", category.display()));

    rsx! {
        LineChart {
            format_category,
            format_value,
            markers: false,
            series: vec![revenue()],
        }
    }
}

#[allow(clippy::too_many_lines)]
fn line_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "line-chart",
            rsx! { LineChart { heading: "Revenue and costs", series: vec![revenue(), costs()] } },
        ),
        ("line-chart-activation", rsx! { LineChartActivation {} }),
        (
            "line-chart-annotations",
            rsx! {
                LineChart {
                    annotations: vec![
                        LineChartAnnotation::y("goal", "Goal", 70.0).with_tone(ChartTone::Success),
                        LineChartAnnotation::x("launch", "Launch", "Mar"),
                        LineChartAnnotation::y("goal", "Duplicate", 10.0),
                        LineChartAnnotation::y("outside", "Outside", 500.0),
                    ],
                    area: true,
                    markers: LineChartMarkers::All,
                    reference_value: 60.0,
                    series: vec![revenue()],
                }
            },
        ),
        (
            "line-chart-empty",
            rsx! { LineChart { empty_label: "No trend yet" } },
        ),
        ("line-chart-format", rsx! { LineChartFormat {} }),
        (
            "line-chart-interactive",
            rsx! {
                LineChart {
                    aria_label: "Sales trend",
                    interactive: true,
                    series: vec![revenue(), costs()],
                    sync_group: "sales",
                }
            },
        ),
        (
            "line-chart-linear",
            rsx! {
                LineChart {
                    domain: ChartBounds::new(0.0, 100.0),
                    markers: false,
                    series: vec![
                        ChartSeries::new(
                            "linear",
                            "Linear",
                            [
                                ChartDatum::new(10, 20.0),
                                ChartDatum::new("2.5", 40.0),
                                ChartDatum::missing(40),
                                ChartDatum::new("bad", 5.0),
                                ChartDatum::new(30, 80.0),
                            ],
                        ),
                    ],
                    x_scale: LineChartScale::Linear,
                }
            },
        ),
        (
            "line-chart-many",
            rsx! {
                LineChart {
                    series: vec![
                        ChartSeries::new(
                            "days",
                            "Days",
                            (0..30).map(|index| ChartDatum::new(index + 1, f64::from((index * 7) % 11))),
                        ),
                    ],
                    show_table: false,
                }
            },
        ),
        (
            "line-chart-time",
            rsx! {
                LineChart {
                    height: 300.0,
                    markers: LineChartMarkers::Every(3),
                    series: vec![
                        ChartSeries::new(
                            "time",
                            "Sign-ups",
                            [
                                ChartDatum::new("2024-01-01", 3.0),
                                ChartDatum::new("2024-01-15", 9.0),
                                ChartDatum::new("2024-02-01", -2.0),
                                ChartDatum::new("2024-03-01", 6.0),
                            ],
                        ),
                    ],
                    width: 800.0,
                    x_scale: LineChartScale::Time,
                }
            },
        ),
    ]
}

#[allow(clippy::too_many_lines)]
fn core_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "bar-chart",
            rsx! {
                BarChart {
                    description: "Monthly, in thousands",
                    heading: "Revenue",
                    series: vec![revenue()],
                }
            },
        ),
        ("bar-chart-activation", rsx! { BarChartActivation {} }),
        (
            "bar-chart-empty",
            rsx! { BarChart { empty_label: "Nothing to show", series: vec![] } },
        ),
        ("bar-chart-format", rsx! { BarChartFormat {} }),
        (
            "bar-chart-grouped",
            rsx! { BarChart { series: vec![revenue(), costs()], value: "$420k" } },
        ),
        (
            "bar-chart-horizontal",
            rsx! {
                BarChart {
                    orientation: BarChartOrientation::Horizontal,
                    series: vec![
                        ChartSeries::new(
                            "headcount",
                            "Headcount",
                            [
                                ChartDatum::new("ops", 12.0).with_x_label("Customer success and onboarding"),
                                ChartDatum::new("eng", 31.0).with_x_label("Engineering"),
                                ChartDatum::new("mkt", -4.0).with_x_label("Marketing"),
                            ],
                        ),
                    ],
                    show_legend: true,
                }
            },
        ),
        (
            "bar-chart-stacked",
            rsx! {
                BarChart {
                    layout: BarChartLayout::Stacked,
                    series: vec![
                        ChartSeries::new(
                            "a",
                            "A",
                            [ChartDatum::new(1, 5.0), ChartDatum::new(2, -3.0), ChartDatum::new(3, 8.0)],
                        )
                        .with_tone(ChartTone::Success),
                        ChartSeries::new(
                            "b",
                            "B",
                            [ChartDatum::new(1, 2.0), ChartDatum::new(2, -6.0), ChartDatum::new(3, 1.5)],
                        )
                        .with_tone(ChartTone::Danger),
                    ],
                    show_table: false,
                }
            },
        ),
        (
            "sparkline",
            rsx! { Sparkline { values: vec![3.0, 7.0, 4.0, 9.0, 6.0] } },
        ),
        (
            "sparkline-area-tone",
            rsx! {
                Sparkline {
                    area: true,
                    label: "Revenue",
                    tone: ChartTone::Success,
                    values: vec![1.0, f64::NAN, 4.0, 2.0, 8.0],
                }
            },
        ),
        ("sparkline-empty", rsx! { Sparkline {} }),
        (
            "sparkline-no-endpoint",
            rsx! { Sparkline { class: "extra", show_endpoint: false, values: vec![-2.0, -5.0, -1.0] } },
        ),
    ]
}

/// The short month names `Intl.DateTimeFormat('es', { month: 'short' })` gives lumen-react.
const SPANISH_MONTHS: [&str; 12] = [
    "ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic",
];

/// The `currency` formatter of the fixture module: a dollar sign before the number.
fn currency(value: f64) -> String {
    format!("${value}")
}

fn calendar_data() -> Vec<CalendarHeatmapDatum> {
    vec![
        CalendarHeatmapDatum::new("2024-02-26", 2.0),
        CalendarHeatmapDatum::new("2024-02-28", 7.0),
        CalendarHeatmapDatum::new("2024-02-29", None),
        CalendarHeatmapDatum::new("2024-03-02", 4.5),
        CalendarHeatmapDatum::new("2024-03-04", 0.0),
    ]
}

fn comparison_data() -> Vec<ChartComparisonDatum> {
    vec![
        ChartComparisonDatum::new("north", "North", 64.0).with_reference(40.0),
        ChartComparisonDatum::new("south", "South", 31.0)
            .with_reference(52.0)
            .with_tone(ChartTone::Danger),
        ChartComparisonDatum::new("west", "West", 12.0).with_reference(None),
        ChartComparisonDatum::new("east", "East", None).with_reference(18.0),
    ]
}

fn waterfall_data() -> Vec<WaterfallChartDatum> {
    vec![
        WaterfallChartDatum::total("start", "Opening", 120.0),
        WaterfallChartDatum::delta("sales", "Sales", 45.0),
        WaterfallChartDatum::delta("refunds", "Refunds", -18.0),
        WaterfallChartDatum::delta("fees", "Fees", -7.5).with_tone(ChartTone::Warning),
        WaterfallChartDatum::total("close", "Closing", 139.5),
    ]
}

#[component]
fn BoxPlotCustom() -> Element {
    let format = use_callback(currency);

    rsx! {
        BoxPlot {
            data: vec![BoxPlotDatum::new("a", "Batch", [-2.0, 3.0, 5.0, 7.0, 9.0])],
            domain: ChartDomain::new(-5.0, 10.0),
            format_value: format,
            show_table: false,
            statistic_labels: BoxPlotStatisticLabels {
                median: "Middle".into(),
                outliers: "Extremes".into(),
                ..BoxPlotStatisticLabels::default()
            },
        }
    }
}

#[component]
fn BulletChartCustom() -> Element {
    let format = use_callback(currency);

    rsx! {
        BulletChart {
            format_value: format,
            show_table: false,
            target: 10.0,
            target_label: "Goal",
            tone: ChartTone::Brand,
            value: -20.0,
            value_label: "Margin",
        }
    }
}

#[component]
fn CalendarHeatmapMonday() -> Element {
    let format = use_callback(currency);

    rsx! {
        CalendarHeatmap {
            data: calendar_data(),
            domain: ChartDomain::new(0.0, 10.0),
            end_date: "2024-03-05",
            format_value: format,
            show_table: false,
            start_date: "2024-02-26",
            week_starts_on: CalendarHeatmapWeekStart::Monday,
            weekday_labels: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(String::from).to_vec(),
        }
    }
}

#[component]
fn DumbbellChartCustom() -> Element {
    let format = use_callback(currency);

    rsx! {
        DumbbellChart {
            data: comparison_data()[..2].to_vec(),
            domain: ChartDomain::new(0.0, 100.0),
            format_value: format,
            reference_label: "Q1",
            show_table: false,
        }
    }
}

#[component]
fn FunnelChartZero() -> Element {
    let format = use_callback(currency);

    rsx! {
        FunnelChart {
            data: vec![FunnelChartDatum::new("a", "A", 0.0), FunnelChartDatum::new("b", "B", 0.0)],
            format_value: format,
            show_table: false,
        }
    }
}

#[component]
fn HistogramDensity() -> Element {
    let boundary = use_callback(|value: f64| format!("{value}ms"));

    rsx! {
        Histogram {
            bins: vec![HistogramBin::new(0.0, 5.0, 10.0), HistogramBin::new(5.0, 20.0, 6.0)],
            format_boundary: boundary,
            frequency: HistogramFrequency::Density,
            tone: ChartTone::Accent,
        }
    }
}

#[component]
fn WaterfallChartCurrency() -> Element {
    let format = use_callback(currency);

    rsx! {
        WaterfallChart {
            data: waterfall_data()[..3].to_vec(),
            format_value: format,
            show_table: false,
        }
    }
}

#[allow(clippy::too_many_lines)]
fn extended_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "box-plot",
            rsx! {
                BoxPlot {
                    data: vec![
                        BoxPlotDatum::new("api", "API", [40.0, 120.0, 180.0, 260.0, 410.0])
                            .with_outliers([520.0, 520.0, 610.0]),
                        BoxPlotDatum::new("web", "Web", [90.0, 110.0, 150.0, 210.0, 300.0])
                            .with_tone(ChartTone::Accent),
                        BoxPlotDatum::missing("jobs", "Jobs"),
                    ],
                    heading: "Latency",
                }
            },
        ),
        ("box-plot-custom", rsx! { BoxPlotCustom {} }),
        ("box-plot-empty", rsx! { BoxPlot { data: vec![] } }),
        (
            "box-plot-invalid",
            rsx! {
                BoxPlot {
                    data: vec![BoxPlotDatum::new("a", "Bad", [1.0, 2.0, 5.0, 4.0, 3.0])],
                    summary: "Custom summary",
                }
            },
        ),
        (
            "bullet-chart",
            rsx! {
                BulletChart {
                    heading: "Quarterly revenue",
                    ranges: vec![
                        BulletChartRange::new(100.0, "Good").with_tone(ChartTone::Success),
                        BulletChartRange::new(50.0, "Poor"),
                        BulletChartRange::new(75.0, "Fair"),
                    ],
                    target: 80.0,
                    value: 72.0,
                }
            },
        ),
        ("bullet-chart-custom", rsx! { BulletChartCustom {} }),
        (
            "bullet-chart-invalid",
            rsx! {
                BulletChart { domain: ChartDomain::new(10.0, 100.0), target: 50.0, value: 30.0 }
            },
        ),
        (
            "bullet-chart-missing",
            rsx! {
                BulletChart {
                    ranges: vec![BulletChartRange::new(40.0, "Low")],
                    target: 30.0,
                    value: None,
                }
            },
        ),
        (
            "calendar-heatmap",
            rsx! {
                CalendarHeatmap {
                    data: calendar_data(),
                    end_date: "2024-03-05",
                    heading: "Deployments",
                    start_date: "2024-01-29",
                }
            },
        ),
        (
            "calendar-heatmap-empty",
            rsx! { CalendarHeatmap { end_date: "2024-01-03", start_date: "2024-01-01" } },
        ),
        (
            "calendar-heatmap-invalid",
            rsx! {
                CalendarHeatmap {
                    data: vec![CalendarHeatmapDatum::new("2024-04-01", 3.0)],
                    end_date: "2024-03-05",
                    start_date: "2024-03-01",
                }
            },
        ),
        (
            "calendar-heatmap-localized",
            rsx! {
                CalendarHeatmap {
                    data: calendar_data(),
                    end_date: "2024-03-05",
                    lang: "es",
                    month_labels: SPANISH_MONTHS.map(String::from).to_vec(),
                    start_date: "2024-01-29",
                }
            },
        ),
        ("calendar-heatmap-monday", rsx! { CalendarHeatmapMonday {} }),
        (
            "chart-motion",
            rsx! {
                ChartMotion {
                    FunnelChart { data: vec![FunnelChartDatum::new("a", "Visits", 10.0)] }
                }
            },
        ),
        (
            "chart-motion-class",
            rsx! {
                ChartMotion { class: "extra", duration: ChartMotionDuration::Fast, id: "motion", "Content" }
            },
        ),
        (
            "dumbbell-chart",
            rsx! {
                DumbbellChart { data: comparison_data(), heading: "Regional change", value_label: "After" }
            },
        ),
        ("dumbbell-chart-custom", rsx! { DumbbellChartCustom {} }),
        (
            "dumbbell-chart-invalid",
            rsx! { DumbbellChart { data: comparison_data(), domain: ChartDomain::new(0.0, 50.0) } },
        ),
        (
            "funnel-chart",
            rsx! {
                FunnelChart {
                    data: vec![
                        FunnelChartDatum::new("visits", "Visits", 1200.0),
                        FunnelChartDatum::new("leads", "Sign-ups", 300.0),
                        FunnelChartDatum::new("trials", "Trials", None),
                        FunnelChartDatum::new("paid", "Paid", 45.0).with_tone(ChartTone::Success),
                    ],
                    heading: "Conversion",
                }
            },
        ),
        ("funnel-chart-empty", rsx! { FunnelChart { data: vec![] } }),
        (
            "funnel-chart-invalid",
            rsx! { FunnelChart { data: vec![FunnelChartDatum::new("a", "A", -1.0)] } },
        ),
        ("funnel-chart-zero", rsx! { FunnelChartZero {} }),
        (
            "histogram",
            rsx! {
                Histogram {
                    bins: vec![
                        HistogramBin::new(10.0, 20.0, 4.0),
                        HistogramBin::new(20.0, 30.0, 9.0),
                        HistogramBin::new(0.0, 10.0, 2.0),
                        HistogramBin::new(30.0, 40.0, 0.0).with_label("Long tail"),
                    ],
                    heading: "Response times",
                }
            },
        ),
        ("histogram-density", rsx! { HistogramDensity {} }),
        ("histogram-empty", rsx! { Histogram { bins: vec![] } }),
        (
            "histogram-invalid",
            rsx! {
                Histogram {
                    bins: vec![HistogramBin::new(0.0, 5.0, 10.0), HistogramBin::new(5.0, 20.0, 6.0)],
                    value_label: "Requests",
                }
            },
        ),
        (
            "lollipop-chart",
            rsx! { LollipopChart { data: comparison_data(), heading: "Scores" } },
        ),
        (
            "lollipop-chart-empty",
            rsx! { LollipopChart { data: vec![] } },
        ),
        (
            "lollipop-chart-invalid",
            rsx! {
                LollipopChart {
                    data: vec![
                        ChartComparisonDatum::new("a", "A", 1.0),
                        ChartComparisonDatum::new("a", "B", 2.0),
                    ],
                }
            },
        ),
        (
            "lollipop-chart-negative",
            rsx! {
                LollipopChart {
                    aria_label: "Change",
                    data: vec![
                        ChartComparisonDatum::new("a", "Alpha", -12.5),
                        ChartComparisonDatum::new("b", "Beta", 30.0),
                    ],
                    show_table: false,
                }
            },
        ),
        (
            "waterfall-chart",
            rsx! { WaterfallChart { data: waterfall_data(), heading: "Cash flow" } },
        ),
        (
            "waterfall-chart-currency",
            rsx! { WaterfallChartCurrency {} },
        ),
        (
            "waterfall-chart-empty",
            rsx! { WaterfallChart { data: vec![] } },
        ),
        (
            "waterfall-chart-invalid",
            rsx! {
                WaterfallChart {
                    data: vec![
                        WaterfallChartDatum::delta("a", "A", 1.0),
                        WaterfallChartDatum::delta("a", "B", 2.0),
                    ],
                }
            },
        ),
    ]
}

fn sizing_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "bar-chart-size",
            rsx! { BarChart { width: 800.0, height: 360.0, series: vec![revenue()] } },
        ),
        (
            "bar-chart-size-invalid",
            rsx! { BarChart { width: f64::INFINITY, height: 0.0, series: vec![revenue()] } },
        ),
        (
            "line-chart-size",
            rsx! { LineChart { width: 800.0, height: 360.0, series: vec![revenue()] } },
        ),
        (
            "range-chart-size",
            rsx! { RangeChart { width: 800.0, height: 360.0, data: ranges() } },
        ),
        (
            "combo-chart-size",
            rsx! { ComboChart { width: 800.0, height: 360.0, series: combo() } },
        ),
    ]
}
