//! Chart contracts that do not depend on a generated React fixture.

mod support;

use dioxus::dioxus_core::{AttributeValue, ElementId, Mutation, Mutations};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::Token;

fn series() -> ChartSeries {
    ChartSeries::new(
        "revenue",
        "Revenue",
        [ChartDatum::new("Jan", 0.0), ChartDatum::new("Feb", 100.0)],
    )
}

fn tags(html: &str, name: &str) -> Vec<Vec<(String, String)>> {
    support::tokenize(html)
        .into_iter()
        .filter_map(|token| match token {
            Token::Open(tag, attributes) if tag == name => Some(attributes),
            _ => None,
        })
        .collect()
}

fn attribute<'a>(attributes: &'a [(String, String)], name: &str) -> Option<&'a str> {
    attributes
        .iter()
        .find(|(key, _)| key == name)
        .map(|(_, value)| value.as_str())
}

fn first_attribute(html: &str, tag: &str, name: &str) -> String {
    let elements = tags(html, tag);
    let first = elements
        .first()
        .unwrap_or_else(|| panic!("missing {tag}: {html}"));
    attribute(first, name)
        .unwrap_or_else(|| panic!("missing {name}: {html}"))
        .to_string()
}

fn visibility_charts() -> Element {
    let populated = use_context::<Signal<bool>>();
    let data = if populated() {
        series()
    } else {
        ChartSeries::new("revenue", "Revenue", [])
    };
    rsx! {
        BarChart { series: vec![data.clone()], show_table: false }
        PieChart { series: data, show_table: false }
    }
}

fn plot_visibility_writes(mutations: Mutations) -> Vec<(ElementId, bool)> {
    mutations
        .edits
        .into_iter()
        .filter_map(|mutation| match mutation {
            Mutation::SetAttribute {
                name: "hidden",
                value,
                id,
                ..
            } => {
                let hidden = match value {
                    AttributeValue::None => false,
                    AttributeValue::Bool(true) => true,
                    other => {
                        panic!("plot visibility must remove the attribute or set true: {other:?}")
                    }
                };
                Some((id, hidden))
            }
            _ => None,
        })
        .collect()
}

fn assert_plot_markup(html: &str, hidden: bool) {
    let plots: Vec<_> = tags(html, "div")
        .into_iter()
        .filter(|attributes| {
            attribute(attributes, "class").is_some_and(|class| {
                class
                    .split_whitespace()
                    .any(|name| name == "ui-chart__plot")
            })
        })
        .collect();
    assert_eq!(plots.len(), 2, "{html}");
    assert!(
        plots
            .iter()
            .all(|attributes| attribute(attributes, "hidden").is_some() == hidden),
        "{html}"
    );
    let empty_states: Vec<_> = tags(html, "p")
        .into_iter()
        .filter(|attributes| attribute(attributes, "class") == Some("ui-chart__empty"))
        .collect();
    assert_eq!(empty_states.len(), if hidden { 2 } else { 0 }, "{html}");
    assert!(
        empty_states
            .iter()
            .all(|attributes| attribute(attributes, "role") == Some("status"))
    );
}

#[test]
fn bar_and_pie_remove_hidden_attributes_when_data_returns() {
    let mut dom = VirtualDom::new(visibility_charts);
    let mut populated = dom.in_scope(ScopeId::ROOT, || Signal::new(true));
    dom.provide_root_context(populated);
    let initial = plot_visibility_writes(dom.rebuild_to_vec());
    assert_eq!(initial.len(), 2);
    assert!(initial.iter().all(|(_, hidden)| !hidden));
    assert_plot_markup(&dioxus_ssr::render(&dom), false);

    // Native 0.7.10 retains Bool(false) as hidden="false", unlike web/SSR. Inspect writes,
    // not only serialized markup, so a visible plot must actually remove the attribute.
    for hidden in [true, false] {
        dom.in_scope(ScopeId::ROOT, || populated.set(!hidden));
        let writes = plot_visibility_writes(dom.render_immediate_to_vec());
        assert_eq!(writes.len(), 2);
        for (id, value) in writes {
            assert!(initial.iter().any(|(plot, _)| *plot == id));
            assert_eq!(value, hidden);
        }
        assert_plot_markup(&dioxus_ssr::render(&dom), hidden);
    }
}

#[test]
fn explicit_dashes_only_style_line_strokes() {
    for dash in [
        None,
        Some(ChartSeriesDash::Solid),
        Some(ChartSeriesDash::Dashed),
        Some(ChartSeriesDash::Dotted),
    ] {
        let mut data = series();
        if let Some(dash) = dash {
            data = data.with_dash(dash);
        }
        assert_eq!(data.dash, dash);
        for html in [
            support::render(rsx! { LineChart { area: true, series: vec![data.clone()] } }),
            support::render(
                rsx! { ComboChart { series: vec![ComboChartSeries::area(data.clone())] } },
            ),
        ] {
            let paths = tags(&html, "path");
            let lines: Vec<_> = paths
                .iter()
                .filter(|attributes| attribute(attributes, "class") == Some("ui-line-chart__line"))
                .collect();
            assert_eq!(lines.len(), 1);
            assert_eq!(
                attribute(lines[0], "data-ui-chart-dash"),
                dash.map(ChartSeriesDash::as_str)
            );
            let areas: Vec<_> = paths
                .iter()
                .filter(|attributes| attribute(attributes, "class") == Some("ui-line-chart__area"))
                .collect();
            assert_eq!(areas.len(), 1);
            assert!(
                areas
                    .iter()
                    .all(|attributes| attribute(attributes, "data-ui-chart-dash").is_none())
            );
            assert!(html.contains("<table"));
            assert!(html.contains("Jan"));
            assert!(html.contains("Revenue"));
        }
    }
}

#[derive(Clone, Copy, PartialEq)]
enum Family {
    Bar,
    Combo,
    Line,
    Range,
    Scatter,
}

#[component]
fn LocalizedChart(family: Family, width: f64, long: bool) -> Element {
    let formatter = move |value: f64| {
        if long {
            "Long label ".repeat(40)
        } else {
            format!("$ {value:.0},00")
        }
    };
    match family {
        Family::Bar => rsx! { BarChart { series: vec![series()], width, format_value: formatter } },
        Family::Combo => {
            rsx! { ComboChart { series: vec![ComboChartSeries::line(series())], width, format_value: formatter } }
        }
        Family::Line => {
            rsx! { LineChart { series: vec![series()], width, format_value: formatter } }
        }
        Family::Range => rsx! { RangeChart {
            data: vec![RangeChartDatum::new("Jan", 5.0, 25.0), RangeChartDatum::new("Feb", 10.0, 20.0)],
            width,
            format_value: formatter,
        } },
        Family::Scatter => rsx! { ScatterChart {
            series: vec![ChartSeries::new("points", "Points", [ChartDatum::new(0, 0.0), ChartDatum::new(100, 100.0)])],
            domain: ChartBounds::new(0.0, 100.0),
            x_domain: ChartBounds::new(0.0, 100.0),
            format_value: |_value: f64| "ignored y formatter".to_string(),
            format_y: formatter,
        } },
    }
}

#[test]
fn localized_callbacks_determine_the_same_gutters_as_visible_values() {
    for (family, left) in [
        (Family::Bar, "128"),
        (Family::Combo, "128"),
        (Family::Line, "128"),
        (Family::Range, "114"),
    ] {
        let html = support::render(rsx! { LocalizedChart { family, width: 640.0, long: false } });
        assert_eq!(first_attribute(&html, "line", "x1"), left);
        assert!(html.contains(if family == Family::Range {
            "$ 25,00"
        } else {
            "$ 100,00"
        }));
    }
    let html = support::render(
        rsx! { LocalizedChart { family: Family::Scatter, width: 640.0, long: false } },
    );
    assert_eq!(first_attribute(&html, "rect", "x"), "128");
    assert_eq!(first_attribute(&html, "rect", "width"), "488");
    assert!(html.contains("$ 100,00"));
}

#[test]
fn scatter_default_gutters_measure_raw_values_without_compacting() {
    let html = support::render(rsx! { ScatterChart {
        series: vec![ChartSeries::new(
            "points",
            "Points",
            [ChartDatum::new(0, 0.0), ChartDatum::new(100, 3_000_000.0)],
        )],
        domain: ChartBounds::new(0.0, 3_000_000.0),
        x_domain: ChartBounds::new(0.0, 100.0),
    } });
    assert_eq!(first_attribute(&html, "rect", "x"), "114");
    assert_eq!(first_attribute(&html, "rect", "width"), "502");
    assert!(html.contains("3000000"));
}

#[test]
fn long_labels_preserve_plot_space_at_both_coordinate_sizes() {
    for width in [240.0, 640.0] {
        for (family, right) in [
            (Family::Bar, 16.0),
            (Family::Combo, 16.0),
            (Family::Line, 24.0),
            (Family::Range, 24.0),
        ] {
            let html = support::render(rsx! { LocalizedChart { family, width, long: true } });
            let left = first_attribute(&html, "line", "x1")
                .parse::<f64>()
                .expect("numeric gutter");
            assert!((left - 240.0_f64.min(width - right - 40.0)).abs() < 1e-9);
        }
    }
}

#[test]
fn line_only_combos_use_measured_frames_without_placeholder_bars() {
    let html =
        support::render(rsx! { ComboChart { series: vec![ComboChartSeries::line(series())] } });
    assert_eq!(first_attribute(&html, "line", "x1"), "58");
    assert_eq!(first_attribute(&html, "line", "x2"), "624");
    assert_eq!(first_attribute(&html, "line", "y1"), "268");
    assert_eq!(
        first_attribute(&html, "path", "d"),
        "M 58.000 268.000 L 624.000 16.000"
    );
    assert_eq!(tags(&html, "rect"), Vec::<Vec<(String, String)>>::new());
    let html =
        support::render(rsx! { RangeChart { data: vec![RangeChartDatum::new("Jan", 5.0, 25.0)] } });
    assert_eq!(first_attribute(&html, "line", "x1"), "44");
}

fn group_text_count(html: &str, class: &str) -> usize {
    let mut depth = 0;
    let mut count = 0;
    for token in support::tokenize(html) {
        match token {
            Token::Open(tag, attributes) if tag == "g" => {
                if depth > 0 || attribute(&attributes, "class") == Some(class) {
                    depth += 1;
                }
            }
            Token::Close(tag) if tag == "g" && depth > 0 => {
                depth -= 1;
                if depth == 0 {
                    return count;
                }
            }
            Token::Open(tag, _) if tag == "text" && depth > 0 => count += 1,
            _ => {}
        }
    }
    count
}

#[component]
fn HorizontalBar() -> Element {
    rsx! { BarChart {
        series: vec![series()],
        width: 400.0,
        orientation: BarChartOrientation::Horizontal,
        format_value: |value: f64| format!("${value:.0}"),
    } }
}

#[test]
fn compact_bar_categories_and_horizontal_values_cull_at_twenty_two_pixels() {
    let data = ChartSeries::new(
        "categories",
        "Categories",
        (0..8).map(|index| ChartDatum::new(format!("Cat {index}"), 100.0)),
    );
    let html = support::render(rsx! { BarChart { series: vec![data] } });
    assert_eq!(
        group_text_count(&html, "ui-chart__category-labels--regular"),
        8
    );
    assert_eq!(
        group_text_count(&html, "ui-chart__category-labels--compact"),
        4
    );
    let html = support::render(rsx! { HorizontalBar {} });
    let value_ticks = tags(&html, "text")
        .into_iter()
        .filter(|attributes| attribute(attributes, "y") == Some("234"))
        .count();
    assert_eq!(value_ticks, 3);
}
