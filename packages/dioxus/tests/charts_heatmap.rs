// cspell:words srgb
//! Heatmap markup parity for cells with values. Their `color-mix(in srgb, …)` fills cannot live
//! in `fixtures/charts.json` (the spell checker rejects the color space name there and JSON has no
//! comments), so the lumen-react markup below was rendered with `renderToStaticMarkup` from the
//! same `@santi020k/lumen-react` build as the generated fixtures. Regenerate it with the same data
//! if the Heatmap markup changes in lumen-react.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const HEATMAP: &str = r#"<figure class="ui-chart ui-heatmap"><header><div class="ui-chart__heading"><h3>Load by shift</h3></div></header><p class="ui-sr-only" data-ui-chart-summary="true">4 available heatmap cells.</p><div aria-label="Load by shift" class="ui-chart__plot" role="region" tabindex="0"><svg aria-hidden="true" style="--ui-chart-viewbox-width:640" viewBox="0 0 640 320"><g class="ui-chart__axis-labels"><text text-anchor="middle" x="202.66666666666669" y="298">Mon</text><text text-anchor="middle" x="368" y="298">Tue</text><text text-anchor="middle" x="533.3333333333333" y="298">Wed</text><text class="ui-heatmap__row-label" text-anchor="end" dominant-baseline="middle" x="108" y="86">AM</text><text class="ui-heatmap__row-label" text-anchor="end" dominant-baseline="middle" x="108" y="210">PM</text></g><g class="ui-heatmap__cells"><g><rect height="122" width="163.33333333333334" x="121" y="25" style="fill:color-mix(in srgb, hsl(var(--chart-sequential-high)) 43.75%, hsl(var(--chart-sequential-low)))"><title>Mon · AM: 3</title></rect></g><g><rect height="122" width="163.33333333333334" x="286.33333333333337" y="25" style="fill:color-mix(in srgb, hsl(var(--chart-sequential-high)) 75%, hsl(var(--chart-sequential-low)))"><title>Tue · AM: 8</title></rect></g><g><rect height="122" width="163.33333333333334" x="451.6666666666667" y="25" style="fill:hsl(var(--surface-muted))"><title>Wed · AM: Not available</title></rect><text class="ui-heatmap__missing" text-anchor="middle" dominant-baseline="middle" x="533.3333333333334" y="86">×</text></g><g><rect height="122" width="163.33333333333334" x="121" y="149" style="fill:color-mix(in srgb, hsl(var(--chart-sequential-high)) 100%, hsl(var(--chart-sequential-low)))"><title>Mon · PM: Peak</title></rect></g><g><rect height="122" width="163.33333333333334" x="286.33333333333337" y="149" style="fill:color-mix(in srgb, hsl(var(--chart-sequential-high)) 0%, hsl(var(--chart-sequential-low)))"><title>Tuesday · Afternoon: -4</title></rect></g></g></svg></div><div class="ui-heatmap__legend" aria-label="Chart legend" role="group"><span>-4</span><span style="background:linear-gradient(to right, hsl(var(--chart-sequential-low)), hsl(var(--chart-sequential-high)))" class="ui-heatmap__scale"></span><span>12</span><span><span aria-hidden="true">×</span> Not available</span></div><details class="ui-chart__data"><summary>View chart data</summary><div aria-label="Chart data" role="group" tabindex="0"><table><thead><tr><th scope="col">Column</th><th scope="col">Row</th><th scope="col">Value</th></tr></thead><tbody><tr><th scope="row">Mon</th><td>AM</td><td>3</td></tr><tr><th scope="row">Tue</th><td>AM</td><td>8</td></tr><tr><th scope="row">Wed</th><td>AM</td><td>Not available</td></tr><tr><th scope="row">Mon</th><td>PM</td><td>Peak</td></tr><tr><th scope="row">Tuesday</th><td>Afternoon</td><td>-4</td></tr></tbody></table></div></details></figure>"#;

const HEATMAP_ACTIVATION: &str = r#"<figure class="ui-chart ui-heatmap" data-ui-chart-activation="true" data-ui-chart-adapter="react"><p class="ui-sr-only" data-ui-chart-summary="true">4 available heatmap cells.</p><div aria-label="Chart data" class="ui-chart__plot" role="region" tabindex="0"><svg aria-hidden="true" style="--ui-chart-viewbox-width:640" viewBox="0 0 640 320"><g class="ui-chart__axis-labels"><text text-anchor="middle" x="202.66666666666669" y="298">Mon</text><text text-anchor="middle" x="368" y="298">Tue</text><text text-anchor="middle" x="533.3333333333333" y="298">Wed</text><text class="ui-heatmap__row-label" text-anchor="end" dominant-baseline="middle" x="108" y="86">AM</text><text class="ui-heatmap__row-label" text-anchor="end" dominant-baseline="middle" x="108" y="210">PM</text></g><g class="ui-heatmap__cells"><g><rect data-ui-chart-datum="{&quot;kind&quot;:&quot;heatmap&quot;,&quot;value&quot;:3,&quot;x&quot;:&quot;Mon&quot;,&quot;y&quot;:&quot;AM&quot;}" height="122" width="163.33333333333334" x="121" y="25" style="fill:color-mix(in srgb, hsl(var(--chart-sequential-high)) 43.75%, hsl(var(--chart-sequential-low)))"><title>Mon · AM: 3</title></rect></g><g><rect data-ui-chart-datum="{&quot;kind&quot;:&quot;heatmap&quot;,&quot;value&quot;:8,&quot;x&quot;:&quot;Tue&quot;,&quot;y&quot;:&quot;AM&quot;}" height="122" width="163.33333333333334" x="286.33333333333337" y="25" style="fill:color-mix(in srgb, hsl(var(--chart-sequential-high)) 75%, hsl(var(--chart-sequential-low)))"><title>Tue · AM: 8</title></rect></g><g><rect height="122" width="163.33333333333334" x="451.6666666666667" y="25" style="fill:hsl(var(--surface-muted))"><title>Wed · AM: Not available</title></rect><text class="ui-heatmap__missing" text-anchor="middle" dominant-baseline="middle" x="533.3333333333334" y="86">×</text></g><g><rect data-ui-chart-datum="{&quot;kind&quot;:&quot;heatmap&quot;,&quot;value&quot;:12,&quot;x&quot;:&quot;Mon&quot;,&quot;y&quot;:&quot;PM&quot;,&quot;datumId&quot;:&quot;mon-pm&quot;}" height="122" width="163.33333333333334" x="121" y="149" style="fill:color-mix(in srgb, hsl(var(--chart-sequential-high)) 100%, hsl(var(--chart-sequential-low)))"><title>Mon · PM: Peak</title></rect></g><g><rect data-ui-chart-datum="{&quot;kind&quot;:&quot;heatmap&quot;,&quot;value&quot;:-4,&quot;x&quot;:&quot;Tue&quot;,&quot;y&quot;:&quot;PM&quot;}" height="122" width="163.33333333333334" x="286.33333333333337" y="149" style="fill:color-mix(in srgb, hsl(var(--chart-sequential-high)) 0%, hsl(var(--chart-sequential-low)))"><title>Tuesday · Afternoon: -4</title></rect></g></g></svg></div><div class="ui-heatmap__legend" aria-label="Chart legend" role="group"><span>-4</span><span style="background:linear-gradient(to right, hsl(var(--chart-sequential-low)), hsl(var(--chart-sequential-high)))" class="ui-heatmap__scale"></span><span>12</span><span><span aria-hidden="true">×</span> Not available</span></div><details class="ui-chart__data"><summary>View chart data</summary><div aria-label="Chart data" role="group" tabindex="0"><table><thead><tr><th scope="col">Column</th><th scope="col">Row</th><th scope="col">Value</th></tr></thead><tbody><tr><th scope="row">Mon</th><td>AM</td><td>3</td></tr><tr><th scope="row">Tue</th><td>AM</td><td>8</td></tr><tr><th scope="row">Wed</th><td>AM</td><td>Not available</td></tr><tr><th scope="row">Mon</th><td>PM</td><td>Peak</td></tr><tr><th scope="row">Tuesday</th><td>Afternoon</td><td>-4</td></tr></tbody></table></div></details><details class="ui-chart__actions" data-ui-chart-actions="true"><summary>Explore chart data</summary><ul><li><button class="ui-button ui-button--ghost ui-button--default-size" data-slot="button" type="button" data-ui-chart-datum="{&quot;kind&quot;:&quot;heatmap&quot;,&quot;value&quot;:3,&quot;x&quot;:&quot;Mon&quot;,&quot;y&quot;:&quot;AM&quot;}"><span class="ui-button__content">Open details: Mon · AM: 3</span></button></li><li><button class="ui-button ui-button--ghost ui-button--default-size" data-slot="button" type="button" data-ui-chart-datum="{&quot;kind&quot;:&quot;heatmap&quot;,&quot;value&quot;:8,&quot;x&quot;:&quot;Tue&quot;,&quot;y&quot;:&quot;AM&quot;}"><span class="ui-button__content">Open details: Tue · AM: 8</span></button></li><li><button class="ui-button ui-button--ghost ui-button--default-size" data-slot="button" type="button" data-ui-chart-datum="{&quot;kind&quot;:&quot;heatmap&quot;,&quot;value&quot;:12,&quot;x&quot;:&quot;Mon&quot;,&quot;y&quot;:&quot;PM&quot;,&quot;datumId&quot;:&quot;mon-pm&quot;}"><span class="ui-button__content">Open details: Mon · PM: Peak</span></button></li><li><button class="ui-button ui-button--ghost ui-button--default-size" data-slot="button" type="button" data-ui-chart-datum="{&quot;kind&quot;:&quot;heatmap&quot;,&quot;value&quot;:-4,&quot;x&quot;:&quot;Tue&quot;,&quot;y&quot;:&quot;PM&quot;}"><span class="ui-button__content">Open details: Tuesday · Afternoon: -4</span></button></li></ul></details></figure>"#;

const HEATMAP_DIVERGING: &str = r#"<figure class="ui-chart ui-heatmap" aria-label="Change"><p class="ui-sr-only" data-ui-chart-summary="true">4 available heatmap cells.</p><div aria-label="Change" class="ui-chart__plot" role="region" tabindex="0"><svg aria-hidden="true" style="--ui-chart-viewbox-width:640" viewBox="0 0 640 320"><g class="ui-chart__axis-labels"><text text-anchor="middle" x="202.66666666666669" y="298">Mon</text><text text-anchor="middle" x="368" y="298">Tue</text><text text-anchor="middle" x="533.3333333333333" y="298">Wed</text><text class="ui-heatmap__row-label" text-anchor="end" dominant-baseline="middle" x="108" y="86">AM</text><text class="ui-heatmap__row-label" text-anchor="end" dominant-baseline="middle" x="108" y="210">PM</text></g><g class="ui-heatmap__cells"><g><rect height="122" width="163.33333333333334" x="121" y="25" style="fill:color-mix(in srgb, hsl(var(--chart-diverging-positive)) 5.555555555555555%, hsl(var(--chart-diverging-mid)))"><title>Mon · AM: 3</title></rect></g><g><rect height="122" width="163.33333333333334" x="286.33333333333337" y="25" style="fill:color-mix(in srgb, hsl(var(--chart-diverging-positive)) 33.33333333333333%, hsl(var(--chart-diverging-mid)))"><title>Tue · AM: 8</title></rect></g><g><rect height="122" width="163.33333333333334" x="451.6666666666667" y="25" style="fill:hsl(var(--surface-muted))"><title>Wed · AM: Not available</title></rect><text class="ui-heatmap__missing" text-anchor="middle" dominant-baseline="middle" x="533.3333333333334" y="86">×</text></g><g><rect height="122" width="163.33333333333334" x="121" y="149" style="fill:color-mix(in srgb, hsl(var(--chart-diverging-positive)) 55.55555555555556%, hsl(var(--chart-diverging-mid)))"><title>Mon · PM: Peak</title></rect></g><g><rect height="122" width="163.33333333333334" x="286.33333333333337" y="149" style="fill:color-mix(in srgb, hsl(var(--chart-diverging-negative)) 60%, hsl(var(--chart-diverging-mid)))"><title>Tuesday · Afternoon: -4</title></rect></g></g></svg></div><div class="ui-heatmap__legend" aria-label="Chart legend" role="group"><span>-8</span><span style="background:linear-gradient(to right, hsl(var(--chart-diverging-negative)), hsl(var(--chart-diverging-mid)) 35.714285714285715%, hsl(var(--chart-diverging-positive)))" class="ui-heatmap__scale"><span style="left:35.714285714285715%">2</span></span><span>20</span><span><span aria-hidden="true">×</span> Not available</span></div></figure>"#;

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

#[component]
fn HeatmapActivation() -> Element {
    rsx! { Heatmap { data: heat(), on_datum_activate: move |_| {} } }
}

fn assert_matches(name: &str, react: &str, element: Element) {
    let dioxus = support::render(element).replace("&#34;", "&quot;").replace(
        r#"data-ui-chart-adapter="dioxus""#,
        r#"data-ui-chart-adapter="react""#,
    );

    assert_eq!(
        support::tokenize(&support::normalize_generated_ids(&dioxus)),
        support::tokenize(&support::normalize_generated_ids(react)),
        "\n{name} differs from lumen-react\n dioxus: {dioxus}\n  react: {react}\n"
    );
}

#[test]
fn sequential_cells_match_lumen_react() {
    assert_matches(
        "heatmap",
        HEATMAP,
        rsx! { Heatmap { data: heat(), heading: "Load by shift" } },
    );
}

#[test]
fn clickable_cells_match_lumen_react() {
    assert_matches(
        "heatmap-activation",
        HEATMAP_ACTIVATION,
        rsx! { HeatmapActivation {} },
    );
}

#[test]
fn diverging_cells_match_lumen_react() {
    assert_matches(
        "heatmap-diverging",
        HEATMAP_DIVERGING,
        rsx! {
            Heatmap {
                aria_label: "Change",
                color_scale: HeatmapColorScale::Diverging,
                data: heat(),
                domain: ChartBounds::max(20.0),
                midpoint: 2.0,
                show_table: false,
            }
        },
    );
}
