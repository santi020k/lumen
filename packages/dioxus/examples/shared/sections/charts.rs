//! Gallery section: every chart component with sample data.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const MONTHS: [&str; 6] = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

fn monthly(id: &str, label: &str, values: [f64; 6]) -> ChartSeries {
    ChartSeries::new(
        id,
        label,
        MONTHS
            .into_iter()
            .zip(values)
            .map(|(x, y)| ChartDatum::new(x, y)),
    )
}

fn describe(detail: &ChartDatumActivation) -> String {
    match detail {
        ChartDatumActivation::Series {
            series_id, x, y, ..
        } => {
            format!("{series_id} at {}: {y}", x.display())
        }
        ChartDatumActivation::Heatmap { x, y, value, .. } => {
            format!("{} / {}: {value}", x.display(), y.display())
        }
        ChartDatumActivation::Range { x, low, high, .. } => {
            format!("{}: {low} to {high}", x.display())
        }
        // Activations are non-exhaustive, so later chart types can add their own variants.
        _ => "Chart point".to_string(),
    }
}

/// Every charts component in its common states.
#[component]
pub fn ChartsSection() -> Element {
    rsx! {
        section { style: "display: flex; flex-direction: column; gap: 24px;",
            h2 { class: "ui-label", "Charts" }
            ScopedChartThemes {}
            SeriesChartsDemo {}
            ExtendedChartsDemo {}
        }
    }
}

/// Identical trends before, inside, and after a nested theme expose paint scoping and updates.
#[component]
fn ScopedChartThemes() -> Element {
    let mut scheme = use_signal(|| LumenScheme::Light);
    let outer_scheme = scheme().as_str();
    let nested_scheme = scheme().toggled().as_str();
    let values = vec![12.0, 18.0, 15.0, 22.0, 27.0];

    rsx! {
        Chart {
            heading: "Scoped chart themes",
            description: "The two Paper trends share colors. The nested Voltage trend keeps its own theme.",
            Button {
                size: ButtonSize::Sm,
                variant: ButtonVariant::Outline,
                onclick: move |_| scheme.set(scheme().toggled()),
                "Switch chart schemes"
            }
            LumenTheme {
                scheme: scheme(),
                preset: LumenPreset::Paper,
                style: "display: flex; flex-direction: column; gap: 12px; padding: 16px; margin-top: 12px; min-height: 0;",
                div { style: "display: flex; flex-wrap: wrap; gap: 12px; align-items: center;",
                    p { "Paper · {outer_scheme}" }
                    Sparkline { label: "Paper trend before the nested theme", values: values.clone(), area: true }
                }
                LumenTheme {
                    scheme: scheme().toggled(),
                    preset: LumenPreset::Voltage,
                    style: "display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 12px; min-height: 0;",
                    p { "Nested Voltage · {nested_scheme}" }
                    Sparkline { label: "Nested Voltage trend", values: values.clone(), area: true }
                }
                div { style: "display: flex; flex-wrap: wrap; gap: 12px; align-items: center;",
                    p { "Paper after nested theme · {outer_scheme}" }
                    Sparkline { label: "Paper trend after the nested theme", values, area: true }
                }
            }
        }
    }
}

/// Bar, line, pie, scatter, heatmap, range, and combo charts with live controls.
#[component]
#[allow(clippy::too_many_lines)]
fn SeriesChartsDemo() -> Element {
    let mut stacked = use_signal(|| false);
    let mut horizontal = use_signal(|| false);
    let mut area = use_signal(|| false);
    let mut diverging = use_signal(|| false);
    let mut boost = use_signal(|| 0.0);
    let mut activated = use_signal(|| "Activate a bar, slice, cell, or interval.".to_string());
    let mut cursor = use_signal(|| None::<ChartX>);
    let revenue = monthly(
        "revenue",
        "Revenue",
        [42.0, 58.0, 51.0, 73.0, 66.0, 88.0 + boost()],
    );
    let costs = monthly("costs", "Costs", [30.0, 36.0, 44.0, 39.0, 41.0, 47.0]);
    let margin = monthly(
        "margin",
        "Margin",
        [12.0, 22.0, 7.0, 34.0, 25.0, 41.0 + boost()],
    );
    let on_activate = move |detail: ChartDatumActivation| activated.set(describe(&detail));
    let cursor_text = cursor.read().as_ref().map_or_else(
        || "No point inspected".to_string(),
        |x| format!("Inspecting {}", x.display()),
    );
    let heat: Vec<HeatmapDatum> = ["Mon", "Tue", "Wed", "Thu", "Fri"]
        .into_iter()
        .enumerate()
        .flat_map(|(day, name)| {
            ["Morning", "Afternoon", "Evening"]
                .into_iter()
                .enumerate()
                .map(move |(shift, label)| {
                    let raw = i32::try_from((day * 7 + shift * 5) % 13).unwrap_or(0) - 4;
                    let value = (day != 2 || shift != 1).then_some(f64::from(raw));

                    HeatmapDatum::new(name, label, value)
                })
        })
        .collect();

    rsx! {
        div { style: "display: flex; flex-wrap: wrap; gap: 8px;",
            Button { variant: ButtonVariant::Secondary, onclick: move |_| stacked.toggle(),
                if stacked() { "Group bars" } else { "Stack bars" }
            }
            Button { variant: ButtonVariant::Secondary, onclick: move |_| horizontal.toggle(),
                if horizontal() { "Vertical bars" } else { "Horizontal bars" }
            }
            Button { variant: ButtonVariant::Secondary, onclick: move |_| area.toggle(),
                if area() { "Lines only" } else { "Fill areas" }
            }
            Button { variant: ButtonVariant::Secondary, onclick: move |_| diverging.toggle(),
                if diverging() { "Sequential heatmap" } else { "Diverging heatmap" }
            }
            Button { variant: ButtonVariant::Secondary, onclick: move |_| boost += 12.0, "Grow June" }
        }
        p { class: "ui-label", role: "status", "{activated}" }
        Chart {
            heading: "Active users",
            description: "Last 30 days",
            value: "4,210",
            caption: "Sparkline inside a chart frame.",
            div { style: "display: flex; gap: 16px; align-items: center;",
                Sparkline { label: "Active users trend", values: vec![12.0, 18.0, 15.0, 22.0, 27.0, 25.0, 31.0] }
                Sparkline { area: true, tone: ChartTone::Success, values: vec![3.0, 2.0, 4.0, 6.0, 5.0, 8.0] }
                Sparkline { show_endpoint: false, tone: ChartTone::Danger, values: vec![9.0, 7.0, 8.0, 4.0, 3.0] }
            }
        }
        BarChart {
            heading: "Revenue and costs",
            description: "Thousands of dollars",
            layout: if stacked() { BarChartLayout::Stacked } else { BarChartLayout::Grouped },
            orientation: if horizontal() { BarChartOrientation::Horizontal } else { BarChartOrientation::Vertical },
            series: vec![revenue.clone(), costs.clone()],
            on_datum_activate: on_activate,
        }
        LineChart {
            heading: "Revenue trend",
            description: "Use the arrow keys, Home, End, or the pointer to inspect points.",
            area: area(),
            interactive: true,
            sync_group: "gallery-sales",
            reference_value: 60.0,
            annotations: vec![LineChartAnnotation::x("launch", "Launch", "Apr").with_tone(ChartTone::Accent)],
            on_cursor_change: move |x| cursor.set(x),
            series: vec![revenue.clone(), costs.clone()],
        }
        p { class: "ui-label", "{cursor_text}" }
        LineChart {
            heading: "Margin (synchronized)",
            interactive: true,
            sync_group: "gallery-sales",
            series: vec![margin.clone()],
            show_table: false,
        }
        PieChart {
            heading: "Traffic sources",
            center_value: "79.4k",
            center_label: "Visits",
            on_datum_activate: on_activate,
            series: ChartSeries::new(
                "traffic",
                "Traffic",
                [
                    ChartDatum::new("direct", 48.0).with_x_label("Direct"),
                    ChartDatum::new("search", 31.0).with_x_label("Search"),
                    ChartDatum::new("social", 12.0).with_x_label("Social"),
                    ChartDatum::new("email", 6.0).with_x_label("Email"),
                ],
            ),
        }
        ScatterChart {
            heading: "Deal size and cycle length",
            references: vec![ScatterChartReference {
                id: "target".into(),
                label: "Target cycle".into(),
                y: Some(30.0),
                ..ScatterChartReference::default()
            }],
            on_datum_activate: on_activate,
            series: vec![
                ChartSeries::new(
                    "enterprise",
                    "Enterprise",
                    [
                        ChartDatum::new(120, 45.0).with_size(80.0),
                        ChartDatum::new(240, 60.0).with_size(140.0),
                        ChartDatum::new(90, 38.0).with_size(40.0),
                    ],
                ),
                ChartSeries::new(
                    "startup",
                    "Startup",
                    [
                        ChartDatum::new(20, 14.0).with_size(10.0),
                        ChartDatum::new(45, 21.0).with_size(25.0),
                        ChartDatum::new(60, 28.0).with_size(30.0),
                    ],
                ),
            ],
        }
        Heatmap {
            heading: "Incidents by shift",
            color_scale: if diverging() { HeatmapColorScale::Diverging } else { HeatmapColorScale::Sequential },
            data: heat,
            on_datum_activate: on_activate,
        }
        RangeChart {
            heading: "Daily temperature",
            tone: ChartTone::Warning,
            format_value: |value: f64| format!("{value}°"),
            on_datum_activate: on_activate,
            data: vec![
                RangeChartDatum::new("Mon", 9.0, 18.0),
                RangeChartDatum::new("Tue", 11.0, 21.0),
                RangeChartDatum::new("Wed", None, 19.0),
                RangeChartDatum::new("Thu", 10.0, 17.0),
                RangeChartDatum::new("Fri", 12.0, 22.0),
            ],
        }
        ComboChart {
            heading: "Revenue and margin",
            on_datum_activate: on_activate,
            series: vec![
                ComboChartSeries::bar(revenue),
                ComboChartSeries::bar(costs),
                ComboChartSeries::line(margin),
            ],
        }
    }
}
/// Calendar heatmap, funnel, box plot, bullet, lollipop, dumbbell, histogram, and waterfall demos,
/// wired to signals so data updates, week starts, and frequency modes are visible.
#[component]
fn ExtendedChartsDemo() -> Element {
    let mut monday = use_signal(|| false);
    let mut revenue = use_signal(|| 72.0);
    let mut visits = use_signal(|| 1200.0);
    let mut density = use_signal(|| false);
    let week_start = if monday() {
        CalendarHeatmapWeekStart::Monday
    } else {
        CalendarHeatmapWeekStart::Sunday
    };
    let frequency = if density() {
        HistogramFrequency::Density
    } else {
        HistogramFrequency::Count
    };
    let deployments: Vec<CalendarHeatmapDatum> = (1..=28)
        .map(|day| {
            let value = if day % 9 == 0 {
                None
            } else {
                Some(f64::from((day * 7) % 11))
            };

            CalendarHeatmapDatum::new(format!("2024-02-{day:02}"), value)
        })
        .collect();
    let bins = if density() {
        vec![
            HistogramBin::new(0.0, 50.0, 18.0),
            HistogramBin::new(50.0, 100.0, 26.0),
            HistogramBin::new(100.0, 250.0, 21.0),
            HistogramBin::new(250.0, 500.0, 6.0).with_label("Slow tail"),
        ]
    } else {
        vec![
            HistogramBin::new(0.0, 50.0, 18.0),
            HistogramBin::new(50.0, 100.0, 26.0),
            HistogramBin::new(100.0, 150.0, 14.0),
            HistogramBin::new(150.0, 200.0, 7.0),
        ]
    };

    rsx! {
        div { style: "display:grid;gap:1.5rem",
            div { style: "display:flex;flex-wrap:wrap;gap:0.5rem",
                Button {
                    variant: ButtonVariant::Secondary,
                    onclick: move |_| monday.toggle(),
                    if monday() { "Weeks start on Sunday" } else { "Weeks start on Monday" }
                }
                Button {
                    variant: ButtonVariant::Secondary,
                    onclick: move |_| visits += 150.0,
                    "Add 150 visits"
                }
                Button {
                    variant: ButtonVariant::Secondary,
                    onclick: move |_| revenue.set(if revenue() >= 95.0 { 40.0 } else { revenue() + 11.0 }),
                    "Advance revenue"
                }
                Button {
                    variant: ButtonVariant::Secondary,
                    onclick: move |_| density.toggle(),
                    if density() { "Show counts" } else { "Show densities" }
                }
            }
            CalendarHeatmap {
                heading: "Deployments",
                description: "February 2024",
                start_date: "2024-02-01",
                end_date: "2024-02-29",
                week_starts_on: week_start,
                data: deployments,
            }
            ChartMotion {
                FunnelChart {
                    heading: "Checkout funnel",
                    data: vec![
                        FunnelChartDatum::new("visits", "Visits", visits()),
                        FunnelChartDatum::new("carts", "Carts", 410.0),
                        FunnelChartDatum::new("checkout", "Checkout", None),
                        FunnelChartDatum::new("paid", "Paid", 96.0).with_tone(ChartTone::Success),
                    ],
                }
            }
            BulletChart {
                heading: "Quarterly revenue",
                description: "Thousands of dollars",
                value: revenue(),
                target: 80.0,
                format_value: move |value: f64| format!("${value}k"),
                ranges: vec![
                    BulletChartRange::new(50.0, "Behind"),
                    BulletChartRange::new(75.0, "On track"),
                    BulletChartRange::new(100.0, "Ahead").with_tone(ChartTone::Success),
                ],
            }
            BoxPlot {
                heading: "Request latency",
                description: "Milliseconds, last 24 hours",
                data: vec![
                    BoxPlotDatum::new("api", "API", [40.0, 120.0, 180.0, 260.0, 410.0])
                        .with_outliers([520.0, 610.0]),
                    BoxPlotDatum::new("web", "Web", [90.0, 110.0, 150.0, 210.0, 300.0]),
                    BoxPlotDatum::missing("jobs", "Jobs"),
                ],
            }
            LollipopChart {
                heading: "Net promoter score",
                data: vec![
                    ChartComparisonDatum::new("north", "North", 42.0),
                    ChartComparisonDatum::new("south", "South", -8.0),
                    ChartComparisonDatum::new("east", "East", 17.0),
                    ChartComparisonDatum::new("west", "West", None),
                ],
            }
            DumbbellChart {
                heading: "Adoption before and after onboarding",
                value_label: "After",
                data: vec![
                    ChartComparisonDatum::new("search", "Search", 64.0).with_reference(40.0),
                    ChartComparisonDatum::new("export", "Export", 31.0).with_reference(52.0),
                    ChartComparisonDatum::new("share", "Sharing", 47.0).with_reference(None),
                ],
            }
            Histogram {
                heading: "Response times",
                frequency,
                tone: ChartTone::Accent,
                format_boundary: |value: f64| format!("{value}ms"),
                bins,
            }
            WaterfallChart {
                heading: "Cash flow",
                format_value: |value: f64| format!("${value}"),
                data: vec![
                    WaterfallChartDatum::total("open", "Opening", 120.0),
                    WaterfallChartDatum::delta("sales", "Sales", 45.0),
                    WaterfallChartDatum::delta("refunds", "Refunds", -18.0),
                    WaterfallChartDatum::delta("fees", "Fees", -7.5).with_tone(ChartTone::Warning),
                    WaterfallChartDatum::total("close", "Closing", 139.5),
                ],
            }
        }
    }
}
