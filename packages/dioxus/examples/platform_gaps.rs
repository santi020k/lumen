//! Focused localization and SVG paint preview on Dioxus Native (Blitz).
//!
//! ```sh
//! cargo run --example platform_gaps --features native-example
//! ```

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const ROW: &str = "display: flex; flex-wrap: wrap; gap: 12px; align-items: center;";

fn main() {
    gallery_renderer::launch(App);
}

#[component]
fn App() -> Element {
    rsx! {
        LumenStyles {}
        LumenTheme {
            main { style: "display: flex; flex-direction: column; gap: 16px; max-width: 760px; padding: 20px;",
                Typography { h1 { "Platform gap preview" } }
                LocalizedValues {}
                ChartPaints {}
            }
        }
    }
}

#[component]
fn LocalizedValues() -> Element {
    let mut multiplied = use_signal(|| false);
    let amount = if multiplied() { 12_345.0 } else { 1_234.5 };
    let distance = if multiplied() { 20 } else { 2 };

    rsx! {
        Card {
            CardHeader { CardTitle { "Localized numbers" } }
            CardContent {
                div { style: "display: flex; flex-direction: column; gap: 8px;",
                    p { style: "margin: 0;",
                        "Colombia (COP): "
                        FormattedNumber {
                            value: amount,
                            locale: "es-CO",
                            lang: "es-CO",
                            format: FormattedNumberFormat::Currency,
                            currency: "COP",
                        }
                    }
                    p { style: "margin: 0;",
                        "Arabic digits: "
                        FormattedNumber {
                            value: amount,
                            locale: "ar-EG-u-nu-arab",
                            lang: "ar-EG",
                            dir: "rtl",
                        }
                    }
                    p { style: "margin: 0;",
                        "French distance: "
                        FormattedNumber {
                            value: distance,
                            locale: "fr-FR",
                            lang: "fr-FR",
                            format: FormattedNumberFormat::Unit,
                            unit: "meter",
                            unit_display: FormattedNumberUnitDisplay::Long,
                        }
                    }
                }
            }
            CardFooter {
                Button {
                    size: ButtonSize::Sm,
                    variant: ButtonVariant::Outline,
                    onclick: move |_| multiplied.toggle(),
                    if multiplied() { "Reset values" } else { "Multiply by 10" }
                }
            }
        }
    }
}

#[component]
fn ChartPaints() -> Element {
    let mut scheme = use_signal(|| LumenScheme::Light);
    let outer_scheme = scheme().as_str();
    let nested_scheme = scheme().toggled().as_str();
    let trend = vec![12.0, 18.0, 15.0, 22.0, 27.0];

    rsx! {
        Card {
            CardHeader {
                CardTitle { "Scoped chart paints" }
                CardDescription { "The two Paper trends stay alike; the nested Voltage trend uses its own colors." }
                Button {
                    size: ButtonSize::Sm,
                    variant: ButtonVariant::Outline,
                    onclick: move |_| scheme.set(scheme().toggled()),
                    "Switch chart schemes"
                }
            }
            CardContent {
                LumenTheme {
                    scheme: scheme(),
                    preset: LumenPreset::Paper,
                    style: "display: flex; flex-direction: column; gap: 12px; padding: 12px; min-height: 0;",
                    div { style: ROW,
                        p { style: "margin: 0;", "Paper before · {outer_scheme}" }
                        Sparkline { label: "Paper trend before nested theme", values: trend.clone(), area: true }
                    }
                    LumenTheme {
                        scheme: scheme().toggled(),
                        preset: LumenPreset::Voltage,
                        style: "display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 12px; min-height: 0;",
                        p { style: "margin: 0;", "Nested Voltage · {nested_scheme}" }
                        Sparkline { label: "Nested Voltage trend", values: trend.clone(), area: true }
                    }
                    div { style: ROW,
                        p { style: "margin: 0;", "Paper after · {outer_scheme}" }
                        Sparkline { label: "Paper trend after nested theme", values: trend, area: true }
                    }
                    div { style: "display: flex; flex-wrap: wrap; gap: 12px; align-items: flex-start;",
                        BarChart {
                            heading: "Revenue and costs",
                            width: 320.0,
                            height: 240.0,
                            show_legend: true,
                            show_table: false,
                            style: "flex: 1 1 280px; min-width: 0;",
                            series: vec![
                                ChartSeries::new("revenue", "Revenue", [
                                    ChartDatum::new("Jan", 42.0), ChartDatum::new("Feb", 58.0), ChartDatum::new("Mar", 51.0),
                                ]),
                                ChartSeries::new("costs", "Costs", [
                                    ChartDatum::new("Jan", 30.0), ChartDatum::new("Feb", 36.0), ChartDatum::new("Mar", 44.0),
                                ]),
                            ],
                        }
                        PieChart {
                            heading: "Traffic sources",
                            center_value: "100",
                            center_label: "Visits",
                            show_table: false,
                            style: "flex: 1 1 280px; min-width: 0; max-width: 320px;",
                            series: ChartSeries::new("traffic", "Traffic", [
                                ChartDatum::new("Direct", 48.0),
                                ChartDatum::new("Search", 31.0),
                                ChartDatum::new("Social", 21.0),
                            ]),
                        }
                    }
                }
            }
        }
    }
}
