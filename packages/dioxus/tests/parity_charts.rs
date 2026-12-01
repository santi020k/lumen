//! Markup parity with `@santi020k/lumen-react` for the charts group. See `tests/support/mod.rs`
//! for the normalization rules.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const FIXTURES: &str = include_str!("fixtures/charts.json");

/// Cases with `on_datum_activate`. lumen-react marks their root `data-ui-chart-adapter="react"`;
/// lumen-dioxus handles activation in Rust and writes `"dioxus"`. That one attribute value is the
/// only accepted difference, and the test checks that it is present.
const ADAPTER_CASES: &[&str] = &["bar-chart-activation"];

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
    cases.extend(extended_cases());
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
