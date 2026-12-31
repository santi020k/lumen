//! Summary charts: proportional geometry, visible values, and invalid, empty, missing, and
//! overflowing input.

use dioxus::prelude::*;
use lumen_dioxus::ChartTone;
use lumen_dioxus::summary_charts::*;

// Formatter callbacks need a runtime when Dioxus builds the props.
fn render_with_callbacks(build: fn() -> Element) -> String {
    let mut dom = VirtualDom::new(build);
    dom.rebuild_in_place();
    dioxus_ssr::render(&dom)
}

fn channels() -> Vec<SummaryDatum> {
    vec![
        SummaryDatum::new("Search", 48.0),
        SummaryDatum::new("Direct", 32.0),
        SummaryDatum::new("Referral", 20.0),
    ]
}

fn count(html: &str, needle: &str) -> usize {
    html.matches(needle).count()
}

fn close(left: f64, right: f64) -> bool {
    (left - right).abs() < 1e-9
}

#[test]
fn largest_remainder_is_exact_and_deterministic() {
    assert_eq!(
        allocate_largest_remainder(&[1.0, 1.0, 1.0], 100),
        vec![34, 33, 33]
    );
    assert_eq!(allocate_largest_remainder(&[0.0, 0.0], 100), vec![0, 0]);
    assert_eq!(
        allocate_largest_remainder(&[2.0, 0.0, 1.0], 0),
        vec![0, 0, 0]
    );
    // Zero weights never receive a remainder cell.
    assert_eq!(
        allocate_largest_remainder(&[1.0, 0.0, 2.0], 100),
        vec![33, 0, 67]
    );
    let many = vec![1.0; 1_000];
    assert_eq!(
        allocate_largest_remainder(&many, 100).iter().sum::<usize>(),
        100
    );
}

#[test]
fn waffle_cells_follow_shares_and_leave_an_unfilled_remainder() {
    let model = waffle_model(&channels(), None);
    assert!(model.valid && !model.empty);
    assert_eq!(
        model.rows.iter().map(|row| row.cells).collect::<Vec<_>>(),
        vec![48, 32, 20]
    );
    assert_eq!(model.unfilled, 0);

    let half = waffle_model(&channels(), Some(200.0));
    assert_eq!(
        half.rows.iter().map(|row| row.cells).collect::<Vec<_>>(),
        vec![24, 16, 10]
    );
    assert_eq!(half.unfilled, 50);
    assert!((half.remainder() - 100.0).abs() < 1e-9);

    let html = dioxus_ssr::render_element(rsx! {
        WaffleChart { label: "Visits", data: channels(), total: 200.0, remainder_label: "Unused" }
    });
    assert_eq!(
        count(&html, "ui-waffle-chart__cell--unfilled"),
        50,
        "{html}"
    );
    assert_eq!(
        count(&html, "class=\"ui-waffle-chart__cell\""),
        50,
        "{html}"
    );
    assert!(html.contains("role=\"img\""));
    assert!(
        html.contains(
            "Visits. Search: 48 (24%); Direct: 32 (16%); Referral: 20 (10%); Unused: 100 (50%)"
        ),
        "{html}"
    );
    assert!(html.contains("hsl(var(--chart-series-1))"));
    assert!(html.contains("aria-labelledby="));
}

#[test]
fn waffle_rejects_invalid_values_and_reports_empty_data() {
    let invalid = [
        waffle_model(&[SummaryDatum::new("A", -1.0)], None),
        waffle_model(&[SummaryDatum::new("A", f64::NAN)], None),
        waffle_model(&[SummaryDatum::new("  ", 1.0)], None),
        waffle_model(&channels(), Some(50.0)),
        waffle_model(&channels(), Some(f64::INFINITY)),
        waffle_model(
            &[
                SummaryDatum::new("A", f64::MAX),
                SummaryDatum::new("B", f64::MAX),
            ],
            None,
        ),
    ];
    for model in invalid {
        assert!(!model.valid, "{model:?}");
        assert_eq!(model.rows, [] as [WaffleRow; 0]);
    }

    assert!(waffle_model(&[], None).empty);
    assert!(waffle_model(&[SummaryDatum::new("A", 0.0)], None).empty);

    let html = dioxus_ssr::render_element(rsx! {
        WaffleChart { label: "Visits", data: vec![SummaryDatum::new("A", -5.0)] }
    });
    assert!(html.contains("role=\"status\""));
    assert!(html.contains("Chart data is invalid."));
    assert!(!html.contains("ui-waffle-chart__cell"));

    let html = dioxus_ssr::render_element(rsx! { WaffleChart { label: "Visits", data: vec![] } });
    assert!(html.contains("No chart data available."));
}

#[test]
fn slope_uses_one_domain_and_keeps_missing_endpoints() {
    let data = vec![
        SlopeDatum::new("Search", 38.0, 48.0),
        SlopeDatum::new("Direct", 42.0, None),
    ];
    let model = slope_model(&data, SlopeDomain::default());
    assert!(model.valid);
    assert!(close(model.domain.min, 38.0) && close(model.domain.max, 48.0));
    assert_eq!(model.rows[0].before_position, Some(1.0));
    assert_eq!(model.rows[0].after_position, Some(0.0));
    assert_eq!(model.rows[0].change, Some(10.0));
    assert_eq!(model.rows[1].after_position, None);
    assert_eq!(model.rows[1].change, None);

    let html = dioxus_ssr::render_element(rsx! { SlopeChart { label: "Weekly visits", data } });
    assert_eq!(count(&html, "ui-slope-chart__line\""), 1, "{html}");
    assert_eq!(count(&html, "ui-slope-chart__dot"), 3, "{html}");
    assert!(html.contains("38 → 48"));
    assert!(html.contains("42 → Not available"));
    assert!(html.contains("Direct: Before 42, After Not available"));
}

#[test]
fn slope_domain_rejects_clipping_and_widens_flat_data() {
    let data = [SlopeDatum::new("A", 5.0, 15.0)];
    let clipped = SlopeDomain {
        min: Some(0.0),
        max: Some(10.0),
    };
    assert!(!slope_model(&data, clipped).valid);
    assert!(
        !slope_model(
            &data,
            SlopeDomain {
                min: Some(f64::NAN),
                max: None
            }
        )
        .valid
    );
    assert!(
        !slope_model(
            &[SlopeDatum::new("A", f64::INFINITY, 1.0)],
            SlopeDomain::default()
        )
        .valid
    );

    let flat = slope_model(&[SlopeDatum::new("A", 0.0, 0.0)], SlopeDomain::default());
    assert!(close(flat.domain.min, 0.0) && close(flat.domain.max, 1.0));

    let missing = slope_model(&[SlopeDatum::new("A", None, None)], SlopeDomain::default());
    assert!(missing.valid && missing.empty);
}

#[test]
fn legend_formats_numbers_text_and_missing_values() {
    let html = render_with_callbacks(|| {
        rsx! {
            DataLegend {
                label: "Visits",
                orientation: lumen_dioxus::Orientation::Horizontal,
                data: vec![
                    DataLegendItem::new("Search", 1200.0),
                    DataLegendItem::new("Direct", "Twelve"),
                    DataLegendItem::new("Referral", None::<f64>),
                    DataLegendItem::new("Paid", f64::NAN),
                    DataLegendItem::new("Email", "  "),
                    DataLegendItem::new("   ", 5.0),
                    DataLegendItem::new("Other", 3.0).muted(),
                    DataLegendItem::new("Social", 2.0).with_tone(ChartTone::Danger),
                ],
                format_value: |value: f64| format!("{value} visits"),
            }
        }
    });
    assert!(html.contains("aria-label=\"Visits\""));
    assert!(html.contains("ui-data-legend--horizontal"));
    assert!(html.contains("1200 visits"));
    assert!(html.contains("Twelve"));
    assert_eq!(count(&html, "Not available"), 3, "{html}");
    assert_eq!(count(&html, "<li"), 7, "{html}");
    assert!(html.contains("ui-data-legend__item--muted"));
    assert!(html.contains("hsl(var(--danger))"));

    let empty = dioxus_ssr::render_element(rsx! { DataLegend { label: "None", data: vec![] } });
    assert!(!empty.contains("<ul"));
}

#[test]
fn radar_clamps_spokes_and_lists_every_value() {
    let data = vec![
        SummaryDatum::new("Speed", 4.0),
        SummaryDatum::new("Quality", 9.0),
        SummaryDatum::new("Cost", -2.0),
    ];
    let model = radar_geometry(&data, Some(5.0));
    assert!(model.valid);
    assert_eq!(model.rings.len(), 4);
    assert!(close(model.axes[0].ratio, 0.8));
    assert!(close(model.axes[1].ratio, 1.0));
    assert!(close(model.axes[2].ratio, 0.0));
    // The first spoke points straight up from the center.
    assert!(close(model.axes[0].axis_x, 100.0) && close(model.axes[0].axis_y, 32.0));
    assert!(close(resolve_radar_max(Some(-1.0)), 100.0));
    assert!(close(resolve_radar_max(Some(f64::NAN)), 100.0));

    let html = dioxus_ssr::render_element(rsx! { RadarChart { label: "Scores", max: 5.0, data } });
    assert!(html.contains("1. Speed"));
    assert!(html.contains("<strong>9</strong>"), "{html}");
    assert!(html.contains("/ 5"));

    let few = dioxus_ssr::render_element(rsx! {
        RadarChart { label: "Scores", data: vec![SummaryDatum::new("A", 1.0), SummaryDatum::new("B", 2.0)] }
    });
    assert!(few.contains("role=\"status\""));
    assert!(few.contains("Not enough data to draw this chart."));
    assert!(
        !radar_geometry(
            &[
                SummaryDatum::new("A", f64::NAN),
                SummaryDatum::new("B", 1.0),
                SummaryDatum::new("C", 1.0)
            ],
            None
        )
        .valid
    );
}

#[test]
fn treemap_tile_areas_match_shares() {
    let layout = treemap_layout(&channels());
    assert!(layout.valid);
    assert_eq!(layout.tiles.len(), 3);
    for tile in &layout.tiles {
        let area = tile.width * tile.height / 10_000.0;
        assert!((area - tile.share).abs() < 1e-3, "{tile:?}");
        assert!(tile.x >= 0.0 && tile.y >= 0.0);
        assert!(tile.x + tile.width <= 100.001 && tile.y + tile.height <= 100.001);
    }
    assert_eq!(layout.tiles[0].label, "Search");

    let html = dioxus_ssr::render_element(rsx! { Treemap { label: "Traffic", data: channels() } });
    assert!(html.contains("(48%)"));
    assert!(html.contains("<strong>32</strong>"));
    assert!(html.contains("<ol"));
}

#[test]
fn treemap_handles_invalid_zero_and_adversarial_input() {
    assert!(!treemap_layout(&[SummaryDatum::new("A", -1.0)]).valid);
    assert!(
        !treemap_layout(&[
            SummaryDatum::new("A", f64::MAX),
            SummaryDatum::new("B", f64::MAX)
        ])
        .valid
    );

    let zeros = treemap_layout(&[SummaryDatum::new("A", 0.0)]);
    assert!(zeros.valid && zeros.tiles.is_empty());

    let html = dioxus_ssr::render_element(rsx! { Treemap { label: "Traffic", data: vec![] } });
    assert!(html.contains("No data to show."));
    let html = dioxus_ssr::render_element(rsx! {
        Treemap { label: "Traffic", data: vec![SummaryDatum::new("A", f64::NAN)] }
    });
    assert!(html.contains("Chart data is invalid."));

    let many: Vec<SummaryDatum> = (0..20_000)
        .map(|index| SummaryDatum::new(format!("Item {index}"), f64::from(index % 7)))
        .collect();
    let layout = treemap_layout(&many);
    let area: f64 = layout
        .tiles
        .iter()
        .map(|tile| tile.width * tile.height)
        .sum();
    assert!(layout.tiles.len() > 17_000);
    assert!((area - 10_000.0).abs() < 10.0);
}

#[test]
fn color_scale_spaces_safe_stops_evenly() {
    let model = color_scale_model(&[
        ColorScaleStop::new("Low", "hsl(var(--success))"),
        ColorScaleStop::new("Mid", "#f59e0b"),
        ColorScaleStop::new("High", "hsl(var(--danger))"),
    ]);
    assert!(model.valid);
    assert_eq!(
        model.gradient,
        "linear-gradient(to right, hsl(var(--success)) 0%, #f59e0b 50%, hsl(var(--danger)) 100%)"
    );

    let long = "a".repeat(201);
    for color in [
        "red;background:blue",
        "url(x)",
        "image-set(a)",
        "",
        long.as_str(),
    ] {
        assert_eq!(sanitize_scale_color(color), None, "{color}");
    }
    assert!(!color_scale_model(&[ColorScaleStop::new("Only", "red")]).valid);

    let html = dioxus_ssr::render_element(rsx! {
        ColorScale { label: "Load", stops: vec![ColorScaleStop::new("Low", "red"), ColorScaleStop::new("High", "x}") ] }
    });
    assert!(html.contains("This scale needs two or more valid colors."));
}

#[test]
fn gauge_and_ring_expose_clamped_readings() {
    let html =
        dioxus_ssr::render_element(rsx! { GaugeChart { label: "Storage used", value: 64.0 } });
    assert!(html.contains("role=\"meter\""));
    assert!(html.contains("aria-valuenow=\"64\""));
    assert!(html.contains("aria-valuetext=\"64%\""));
    assert!(html.contains(">64%</strong>"), "{html}");
    assert!(html.contains("ui-gauge-chart__value"));

    let html = render_with_callbacks(|| {
        rsx! {
            ProgressRing { label: "Completed", value: 30.0, max: 24.0, format_value: |value: f64| format!("{value} tasks") }
        }
    });
    assert!(html.contains("role=\"progressbar\""));
    assert!(html.contains("aria-valuenow=\"24\""));
    assert!(html.contains("24 tasks"));

    let zero = dioxus_ssr::render_element(rsx! { ProgressRing { label: "Completed", value: 0.0 } });
    assert!(zero.contains(">0%</strong>"));
    assert!(!zero.contains("ui-progress-ring__value"));

    let invalid = dioxus_ssr::render_element(
        rsx! { GaugeChart { label: "Load", value: 5.0, min: 10.0, max: 10.0 } },
    );
    assert!(invalid.contains("role=\"img\""));
    assert!(invalid.contains("aria-label=\"Load —\""));
    assert!(!invalid.contains("aria-valuenow"));

    let reading = radial_reading(1.0, 0.0, 3.0).expect("valid range");
    assert_eq!(reading.percent_text(), "33.3%");
    assert_eq!(radial_reading(f64::NAN, 0.0, 1.0), None);
}

#[test]
fn metric_comparison_signs_and_colors_the_difference() {
    assert_eq!(
        metric_change(18.0, 14.0, MetricBetter::Higher),
        Some((4.0, MetricChangeTone::Success))
    );
    assert_eq!(
        metric_change(18.0, 14.0, MetricBetter::Lower),
        Some((4.0, MetricChangeTone::Danger))
    );
    assert_eq!(
        metric_change(10.0, 14.0, MetricBetter::Lower),
        Some((-4.0, MetricChangeTone::Success))
    );
    assert_eq!(
        metric_change(18.0, 14.0, MetricBetter::Neutral),
        Some((4.0, MetricChangeTone::Neutral))
    );
    assert_eq!(
        metric_change(14.0, 14.0, MetricBetter::Higher),
        Some((0.0, MetricChangeTone::Neutral))
    );
    assert_eq!(metric_change(1.0, f64::NAN, MetricBetter::Higher), None);

    let html = dioxus_ssr::render_element(rsx! {
        MetricComparisonCard { label: "Reviews", value: 18.0, previous: 14.0, previous_label: "Last week", better: MetricBetter::Higher }
    });
    assert!(html.contains(">18<"), "{html}");
    assert!(html.contains("+4"));
    assert!(html.contains("ui-stat-trend--success"));
    assert!(html.contains("Last week 14"));

    let missing = dioxus_ssr::render_element(rsx! {
        MetricComparisonCard { label: "Reviews", value: 18.0, previous: f64::NAN, previous_label: "Last week" }
    });
    assert!(missing.contains("Last week —"));
    assert!(!missing.contains("ui-stat-trend"));
}

#[test]
fn shared_formatters_match_the_astro_output() {
    assert_eq!(format_summary_percent(0.48), "48%");
    assert_eq!(format_summary_percent(1.0 / 3.0), "33.3%");
    assert_eq!(format_summary_percent(f64::NAN), "");
    assert_eq!(
        format_grouped_summary_number(1_234_567.891_2),
        "1,234,567.891"
    );
    assert_eq!(format_grouped_summary_number(-1500.0), "-1,500");
    assert_eq!(format_summary_number(-0.0), "0");
    assert_eq!(format_summary_number(0.5), "0.5");
    assert_eq!(
        summary_tone_color(Some(ChartTone::Neutral), 0),
        "hsl(var(--ink-soft))"
    );
    assert_eq!(summary_tone_color(None, 9), "hsl(var(--chart-series-2))");
}
