// cspell:words figcaption
//! Chart behavior beyond static markup: client enhancement, controlled inspection, datum
//! activation markup, captions, and hostile input.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

/// Renders `app`, runs its effects and the re-renders they cause, and returns the markup.
fn render_settled(app: fn() -> Element) -> String {
    let mut dom = VirtualDom::new(app);
    dom.rebuild_in_place();

    for _ in 0..4 {
        dom.render_immediate_to_vec();
    }

    // Dioxus SSR writes `"` in attributes as `&#34;`; the shared tokenizer decodes `&quot;`.
    dioxus_ssr::render(&dom).replace("&#34;", "&quot;")
}

fn sales() -> Vec<ChartSeries> {
    vec![
        ChartSeries::new(
            "revenue",
            "Revenue",
            [
                ChartDatum::new("Jan", 42.0),
                ChartDatum::new("Feb", 58.0),
                ChartDatum::new("Mar", 51.0),
            ],
        ),
        ChartSeries::new(
            "costs",
            "Costs",
            [
                ChartDatum::new("Jan", 30.0),
                ChartDatum::missing("Feb"),
                ChartDatum::new("Mar", 44.0),
            ],
        ),
    ]
}

fn interactive_chart() -> Element {
    rsx! { LineChart { interactive: true, series: sales() } }
}

fn controlled_chart() -> Element {
    rsx! {
        LineChart {
            cursor: LineChartCursor::At(ChartX::from("Feb")),
            interactive: true,
            series: sales(),
        }
    }
}

fn cleared_chart() -> Element {
    rsx! { LineChart { cursor: LineChartCursor::Cleared, interactive: true, series: sales() } }
}

fn activation_chart() -> Element {
    rsx! { PieChart { on_datum_activate: move |_| {}, series: sales()[0].clone() } }
}

#[test]
fn interactive_legends_enable_after_mount() {
    let server = support::render(interactive_chart());
    let buttons = opening_tags(&server, "button");

    assert_eq!(buttons.len(), 2);
    assert!(
        buttons
            .iter()
            .all(|button| attribute(button, "disabled").is_some())
    );

    let client = render_settled(interactive_chart);
    let buttons = opening_tags(&client, "button");

    assert!(
        buttons
            .iter()
            .all(|button| attribute(button, "disabled").is_none())
    );
    assert!(
        buttons
            .iter()
            .all(|button| attribute(button, "aria-pressed").as_deref() == Some("true"))
    );
    assert!(client.contains(r#"data-ui-chart-enhanced="true""#));
}

#[test]
fn a_controlled_cursor_shows_its_point() {
    let html = render_settled(controlled_chart);
    let panel = opening_tags(&html, "div")
        .into_iter()
        .find(|tag| attribute(tag, "data-ui-chart-inspection").is_some())
        .expect("inspection panel");

    assert!(attribute(&panel, "hidden").is_none());

    let points: Vec<_> = opening_tags(&html, "div")
        .into_iter()
        .filter(|tag| attribute(tag, "data-ui-chart-point").is_some())
        .collect();
    let visible: Vec<_> = points
        .iter()
        .filter(|tag| attribute(tag, "hidden").is_none())
        .collect();

    assert_eq!(points.len(), 3);
    assert_eq!(visible.len(), 1);
    assert_eq!(
        attribute(visible[0], "data-ui-chart-point").as_deref(),
        Some("\"Feb\"")
    );

    let crosshair = opening_tags(&html, "line")
        .into_iter()
        .find(|tag| attribute(tag, "data-ui-chart-crosshair").is_some())
        .expect("crosshair");

    assert_eq!(
        attribute(&crosshair, "x1"),
        attribute(visible[0], "data-ui-chart-position")
    );
}

#[test]
fn a_cleared_cursor_hides_the_panel() {
    let html = render_settled(cleared_chart);
    let panel = opening_tags(&html, "div")
        .into_iter()
        .find(|tag| attribute(tag, "data-ui-chart-inspection").is_some())
        .expect("inspection panel");

    assert!(attribute(&panel, "hidden").is_some());
}

#[test]
fn clickable_charts_mark_their_root_and_list_actions() {
    let html = render_settled(activation_chart);
    let figure = &opening_tags(&html, "figure")[0];

    assert_eq!(
        attribute(figure, "data-ui-chart-adapter").as_deref(),
        Some("dioxus")
    );
    assert_eq!(
        attribute(figure, "data-ui-chart-activation").as_deref(),
        Some("true")
    );

    let actions: Vec<_> = opening_tags(&html, "button")
        .into_iter()
        .filter_map(|tag| attribute(&tag, "data-ui-chart-datum"))
        .collect();

    assert_eq!(actions.len(), 3);
    assert!(actions[0].contains("\"seriesId\":\"revenue\""));
}

#[test]
fn chart_captions_render_as_figcaption() {
    let html = support::render(rsx! { Chart { caption: "Source: survey", "Body" } });

    assert!(html.ends_with("<figcaption>Source: survey</figcaption></figure>"));
}

#[test]
fn invalid_scatter_domains_report_invalid_data() {
    let html = support::render(rsx! {
        ScatterChart {
            domain: ChartBounds::new(10.0, 1.0),
            series: vec![ChartSeries::new("a", "A", [ChartDatum::new(1, 2.0)])],
        }
    });

    assert!(html.contains("Chart data is invalid. Check the supplied values."));
    assert!(!html.contains("<svg"));
}

#[test]
fn hostile_values_never_reach_the_markup() {
    let values = [
        f64::NAN,
        f64::INFINITY,
        -f64::MAX,
        f64::MAX,
        -3.5,
        f64::NEG_INFINITY,
        0.0,
    ];
    let html = support::render(rsx! {
        LineChart {
            series: vec![
                ChartSeries::new(
                    "x",
                    "X",
                    values.iter().enumerate().map(|(index, value)| {
                        ChartDatum::new(i32::try_from(index).unwrap_or(0), *value)
                    }),
                ),
            ],
        }
    });

    assert!(!html.contains("NaN"));
    assert!(!html.contains("Infinity"));
}

#[test]
fn long_series_render_in_linear_time() {
    let values: Vec<f64> = (0..50_000).map(|index| f64::from(index % 97)).collect();
    let html = support::render(rsx! { Sparkline { area: true, values } });

    assert!(html.starts_with("<span"));

    let label = "W".repeat(100_000);
    let html = support::render(rsx! {
        BarChart {
            series: vec![ChartSeries::new("a", "A", [ChartDatum::new(label.as_str(), 1.0)])],
        }
    });

    assert!(html.contains('…'));
}
