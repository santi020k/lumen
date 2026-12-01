//! The charts gallery section compiles and renders without panicking (the gallery example itself
//! needs the slow `native-example` feature).

#[path = "../examples/shared/sections/charts.rs"]
mod charts;

use dioxus::prelude::*;

#[test]
fn charts_gallery_section_renders() {
    let mut dom = VirtualDom::new(charts::ChartsSection);
    dom.rebuild_in_place();
    dom.render_immediate_to_vec();

    let html = dioxus_ssr::render(&dom);

    for class in [
        "ui-bar-chart",
        "ui-line-chart",
        "ui-pie-chart",
        "ui-scatter-chart",
        "ui-heatmap",
        "ui-range-chart",
        "ui-combo-chart",
        "ui-sparkline",
        "ui-calendar-heatmap",
        "ui-funnel-chart",
        "ui-box-plot",
        "ui-bullet-chart",
        "ui-lollipop-chart",
        "ui-dumbbell-chart",
        "ui-histogram",
        "ui-waterfall-chart",
        "data-ui-chart-motion",
    ] {
        assert!(html.contains(class), "gallery is missing {class}");
    }
}
