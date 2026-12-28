//! Literal SVG presentation attributes for renderers without scripting. Paints come from
//! canonical chart CSS and theme tokens; no external selector or computed color is required.

use dioxus::prelude::*;

use super::model::{ChartSeriesDash, ChartTone};
use super::native_paints_data::{COLOR_ROLES, PAINTS, Paints};
use crate::inputs::number_field_host::use_scripting;
use crate::theme::ThemeContext;

#[derive(Clone, Copy)]
pub(crate) struct NativeChartPaints {
    palette: &'static Paints,
    custom: Option<ThemeContext>,
    tone: ChartTone,
}

/// Keep web/SSR SVG markup unchanged. On Native, react to the nearest `LumenTheme` just as the
/// outside CSS does. Custom CSS variables cannot be read from Blitz's computed style yet.
pub(crate) fn use_native_chart_paints(tone: ChartTone) -> Option<NativeChartPaints> {
    if use_scripting() != Some(false) {
        return None;
    }
    let context = try_consume_context::<ThemeContext>();
    let (scheme, preset, custom) = context.map_or_else(Default::default, |context| {
        let theme = context.0.read();
        (
            theme.scheme,
            theme.preset,
            (!theme.colors.is_empty()).then_some(context),
        )
    });
    let palette = PAINTS
        .iter()
        .find(|paints| paints.scheme == scheme.as_str() && paints.preset == preset.as_str())?;
    Some(NativeChartPaints {
        palette,
        custom,
        tone,
    })
}

/// Give the isolated image an intrinsic ratio while keeping the normal web plot sizing.
pub(super) fn plot_style(paints: Option<NativeChartPaints>, width: &str, height: &str) -> String {
    if paints.is_some() {
        format!(
            "--ui-chart-viewbox-width: {width};width:100%;height:auto;max-width:100%;min-width:0;aspect-ratio:{width}/{height}"
        )
    } else {
        format!("--ui-chart-viewbox-width: {width}")
    }
}

/// Explicit line patterns take precedence over the automatic series patterns.
pub(super) fn line_attributes(
    paints: Option<NativeChartPaints>,
    tone: ChartTone,
    dash: Option<ChartSeriesDash>,
) -> Vec<Attribute> {
    let mut attributes = paint_attributes(paints, "line", Some(tone));
    let pattern = match (dash, tone) {
        (Some(dash), _) => dash.as_str(),
        (_, ChartTone::Series2 | ChartTone::Series3 | ChartTone::Series4) => tone.as_str(),
        (_, ChartTone::Series5 | ChartTone::Series6 | ChartTone::Series7 | ChartTone::Series8) => {
            "series-5-8"
        }
        _ => return attributes,
    };
    attributes.extend(paint_attributes(paints, pattern, None));
    attributes
}

impl NativeChartPaints {
    fn color(self, role: &str) -> Option<[f64; 3]> {
        self.custom?.0.peek().colors.get(role).copied()
    }

    /// The literal color of a tone, with the nearest custom `LumenTheme` palette applied.
    pub(crate) fn tone_color(self, tone: ChartTone) -> Option<String> {
        let (_, color) = self
            .palette
            .tones
            .iter()
            .find(|(name, _)| *name == tone.as_str())?;
        let override_color = self.custom.and_then(|_| {
            let key = match tone {
                ChartTone::Neutral => "ink-soft".to_owned(),
                other if other.as_str().starts_with("series-") => {
                    format!("chart-{}", other.as_str())
                }
                other => other.as_str().to_owned(),
            };
            self.color(&key)
                .map(|[r, g, b]| format!("rgb({r},{g},{b})"))
        });
        Some(override_color.unwrap_or_else(|| (*color).to_owned()))
    }

    /// One literal paint of a canonical chart part, such as the `surface` fill of `line-point`.
    /// `currentColor` resolves to the paints' own tone.
    pub(crate) fn part_paint(self, part: &str, attribute: &str) -> Option<String> {
        let (_, entries) = self.palette.parts.iter().find(|(name, _)| *name == part)?;
        let (_, value) = entries.iter().find(|(name, _)| *name == attribute)?;
        if let Some(paint) = self.part_color(part, attribute) {
            return Some(paint);
        }
        if value.contains("currentColor") {
            let color = self.tone_color(self.tone)?;
            return Some(value.replace("currentColor", &color));
        }
        Some((*value).to_owned())
    }

    fn part_color(self, part: &str, attribute: &str) -> Option<String> {
        self.custom?;
        let (_, _, role, alpha) = COLOR_ROLES
            .iter()
            .find(|(name, key, _, _)| *name == part && *key == attribute)?;
        let [r, g, b] = self.color(role)?;
        Some(if alpha.is_empty() {
            format!("rgb({r},{g},{b})")
        } else {
            format!("rgba({r},{g},{b},{alpha})")
        })
    }

    /// Interpolate opaque sRGB endpoints using the same weights as the CSS heatmap.
    pub(super) fn heatmap_fill(self, mix: Option<(&str, &str, f64)>) -> String {
        let channels = |role: &str| {
            if self.custom.is_some() {
                let key = if role == "surface-muted" {
                    role.to_owned()
                } else {
                    format!("chart-{role}")
                };
                if let Some(color) = self.color(&key) {
                    return color;
                }
            }
            self.palette
                .heatmap
                .iter()
                .find(|(name, _)| *name == role)
                .expect("generated heatmap endpoint")
                .1
                .map(f64::from)
        };
        let [r, g, b] = if let Some((overlay, base, amount)) = mix {
            let overlay = channels(overlay);
            let base = channels(base);
            std::array::from_fn(|i| (base[i] + (overlay[i] - base[i]) * amount).round())
        } else {
            channels("surface-muted")
        };
        format!("rgb({r},{g},{b})")
    }
}

/// Attach each part's canonical paints directly to the SVG node. Resolving currentColor here
/// also prevents Blitz's serializer from replacing it with an unrelated outer computed color.
pub(super) fn paint_attributes(
    paints: Option<NativeChartPaints>,
    part: &str,
    tone: Option<ChartTone>,
) -> Vec<Attribute> {
    let Some(paints) = paints else {
        return Vec::new();
    };
    let tone = tone.unwrap_or(paints.tone);
    let Some(color) = paints.tone_color(tone) else {
        return Vec::new();
    };
    let Some((_, entries)) = paints.palette.parts.iter().find(|(name, _)| *name == part) else {
        return Vec::new();
    };
    entries
        .iter()
        .map(|(name, value)| {
            let paint = paints
                .part_color(part, name)
                .unwrap_or_else(|| value.replace("currentColor", &color));
            Attribute::new(name, paint, None, false)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::super::native_paints_data::PAINTS;
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use crate::{
        BarChart, CalendarHeatmap, CalendarHeatmapDatum, ChartBounds, ChartDatum, ChartSeries,
        ChartSeriesDash, ChartTone, ComboChart, ComboChartSeries, Heatmap, HeatmapColorScale,
        HeatmapDatum, Histogram, HistogramBin, LineChart, LineChartAnnotation, LumenPreset,
        LumenScheme, LumenTheme, PieChart, RangeChart, RangeChartDatum, ScatterChart, Sparkline,
        WaterfallChart, WaterfallChartDatum,
    };
    use dioxus::prelude::*;

    #[component]
    fn Charts() -> Element {
        let series = ChartSeries::new(
            "values",
            "Values",
            [ChartDatum::new("A", 1.0), ChartDatum::new("B", 2.0)],
        );
        rsx! {
            BarChart { series: vec![series.clone()], on_datum_activate: |_| {} }
            PieChart { series }
            Sparkline { values: vec![1.0, 2.0], tone: ChartTone::Danger, area: true }
        }
    }

    fn tags<'a>(html: &'a str, class: &str) -> Vec<&'a str> {
        let class = format!("class=\"{class}\"");
        html.split('<')
            .filter_map(|fragment| {
                let end = fragment.find('>')?;
                let tag = &fragment[..end];
                tag.contains(&class).then_some(tag)
            })
            .collect()
    }

    #[component]
    fn AdditionalCharts() -> Element {
        let series =
            |id: &str| ChartSeries::new(id, id, [ChartDatum::new(1, 1.0), ChartDatum::new(2, 2.0)]);
        rsx! {
            LineChart {
                series: vec![series("line").with_tone(ChartTone::Series2)],
                annotations: vec![LineChartAnnotation::y("goal", "Goal", 1.5)],
                reference_value: 1.5,
                area: true,
                interactive: true,
                on_datum_activate: |_| {},
            }
            ComboChart {
                series: vec![
                    ComboChartSeries::bar(series("bars")),
                    ComboChartSeries::area(series("area").with_dash(ChartSeriesDash::Dotted)),
                ],
            }
            RangeChart {
                tone: ChartTone::Success,
                data: vec![RangeChartDatum::new("A", 1.0, 3.0), RangeChartDatum::new("B", 2.0, 5.0)],
            }
            ScatterChart { series: vec![series("scatter").with_tone(ChartTone::Warning)] }
            Histogram { bins: vec![HistogramBin::new(0.0, 1.0, 4.0)], tone: ChartTone::Danger }
            WaterfallChart {
                data: vec![
                    WaterfallChartDatum::total("a", "Start", 3.0),
                    WaterfallChartDatum::delta("b", "Loss", -1.0),
                ],
            }
            Heatmap {
                data: vec![
                    HeatmapDatum::new("negative", "a", -1.0),
                    HeatmapDatum::new("zero", "a", 0.0),
                    HeatmapDatum::new("positive", "a", 1.0),
                    HeatmapDatum::new("missing", "a", None),
                ],
                color_scale: HeatmapColorScale::Diverging,
                domain: ChartBounds::new(-1.0, 1.0),
            }
            CalendarHeatmap {
                start_date: "2025-01-01",
                end_date: "2025-01-02",
                data: vec![CalendarHeatmapDatum::new("2025-01-01", 1.0)],
            }
        }
    }

    #[test]
    fn native_marks_labels_and_missing_cells_have_literal_paints() {
        set_scripting_for_tests(Some(false));
        let html = dioxus_ssr::render_element(rsx! { AdditionalCharts {} });
        set_scripting_for_tests(None);
        let lines = tags(&html, "ui-line-chart__line");
        assert_eq!(lines.len(), 2);
        assert!(lines[0].contains("stroke-dasharray=\"8 5\""));
        assert!(lines[1].contains("stroke-dasharray=\"1 4\""));
        for class in [
            "ui-line-chart__line",
            "ui-line-chart__point",
            "ui-chart__reference",
            "ui-chart__crosshair",
            "ui-range-chart__interval",
            "ui-waterfall-chart__connector",
            "ui-chart-tone--warning",
        ] {
            let marks = tags(&html, class);
            assert!(
                marks.iter().any(|tag| tag.contains("stroke=\"rgb(")),
                "{class}: {marks:?}"
            );
        }
        for class in [
            "ui-line-chart__area",
            "ui-range-chart__area",
            "ui-chart-tone--danger",
            "ui-chart-tone--series-5",
            "ui-heatmap__missing",
            "ui-calendar-heatmap__missing",
            "ui-calendar-heatmap__month",
            "ui-calendar-heatmap__weekday",
        ] {
            let marks = tags(&html, class);
            assert!(
                marks.iter().any(|tag| tag.contains("fill=\"rgb(")),
                "{class}: {marks:?}"
            );
        }
        let palette = PAINTS
            .iter()
            .find(|p| p.scheme == "light" && p.preset == "default")
            .unwrap();
        for (name, [r, g, b]) in palette.heatmap {
            if name.starts_with("diverging-") || *name == "surface-muted" {
                assert!(
                    html.contains(&format!("fill=\"rgb({r},{g},{b})\"")),
                    "{name}"
                );
            }
        }
        assert!(!html.contains("currentColor"));
        assert!(!html.contains("color-mix("));
        assert!(html.contains("Explore chart data"));
    }

    #[test]
    fn heatmap_interpolates_equal_weights_for_a_flat_scale() {
        let palette = PAINTS
            .iter()
            .find(|p| p.scheme == "light" && p.preset == "default")
            .unwrap();
        let native = super::NativeChartPaints {
            palette,
            custom: None,
            tone: ChartTone::Series1,
        };
        let mix = crate::charts::geometry::heatmap_mix(
            Some(2.0),
            crate::ChartDomain::new(2.0, 2.0),
            HeatmapColorScale::Sequential,
            0.0,
        );
        assert_eq!(native.heatmap_fill(mix), "rgb(157,141,237)");
    }

    #[test]
    fn native_palette_replaces_series_axes_and_heatmap_endpoints_only_on_native() {
        let mut tokens = crate::ThemeBuilderTokens::new();
        tokens.set("chart-series-2", "120 100% 50%");
        tokens.set("chart-axis", "240 100% 50%");
        tokens.set("chart-grid", "180 100% 50%");
        tokens.set("chart-diverging-positive", "300 100% 50%");
        tokens.set("chart-diverging-mid", "invalid");
        for scripting in [None, Some(true), Some(false)] {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! {
                LumenTheme { native_svg_palette: tokens.clone(), AdditionalCharts {} }
            });
            set_scripting_for_tests(None);
            for paint in [
                r#"stroke="rgb(0,255,0)""#,
                r#"fill="rgb(0,0,255)""#,
                r#"stroke="rgba(0,255,255,0.32)""#,
                r#"fill="rgb(255,0,255)""#,
            ] {
                assert_eq!(html.contains(paint), scripting == Some(false), "{paint}");
            }
            assert!(!html.contains("invalid"), "{html}");
        }
    }

    #[test]
    fn native_svg_paints_follow_nested_themes_and_leave_accessible_data() {
        set_scripting_for_tests(Some(false));
        let html = dioxus_ssr::render_element(rsx! {
            LumenTheme { scheme: LumenScheme::Dark, preset: LumenPreset::Classic,
                Charts {}
                LumenTheme { scheme: LumenScheme::Light, Charts {} }
            }
        });
        set_scripting_for_tests(None);
        assert!(!html.contains("<style"), "{html}");
        assert!(!html.contains("currentColor"), "{html}");
        for (scheme, preset) in [("dark", "classic"), ("light", "default")] {
            let paints = PAINTS
                .iter()
                .find(|entry| entry.scheme == scheme && entry.preset == preset)
                .unwrap();
            let danger = paints
                .tones
                .iter()
                .find(|(tone, _)| *tone == "danger")
                .unwrap()
                .1;
            assert!(html.contains(&format!("stroke=\"{danger}\"")), "{html}");
        }
        assert!(html.contains("View chart data"));
        let lines = tags(&html, "ui-sparkline__line");
        assert_eq!(lines.len(), 2);
        assert!(
            lines
                .iter()
                .all(|tag| tag.contains("fill=\"none\"") && tag.contains("stroke-width=\"2.5\""))
        );
        let areas = tags(&html, "ui-sparkline__area");
        assert_eq!(areas.len(), 2);
        assert!(
            areas
                .iter()
                .all(|tag| tag.contains("fill-opacity=\"0.24\"") && tag.contains("stroke=\"none\""))
        );
        let hits = tags(&html, "ui-chart__datum-hit");
        assert_eq!(hits.len(), 4);
        assert!(
            hits.iter()
                .all(|tag| tag.contains("fill=\"transparent\"") && tag.contains("stroke=\"none\""))
        );
        let svg_tags: Vec<&str> = html
            .split('<')
            .filter_map(|fragment| {
                fragment
                    .strip_prefix("svg ")
                    .and_then(|svg| svg.split('>').next())
            })
            .collect();
        for (width, height) in [("640", "240"), ("320", "320"), ("120", "40")] {
            assert!(
                svg_tags
                    .iter()
                    .any(|tag| tag.contains(&format!("width=\"{width}\""))
                        && tag.contains(&format!("height=\"{height}\""))),
                "{html}"
            );
        }
        let pie_tags: Vec<_> = svg_tags
            .iter()
            .filter(|tag| tag.contains("viewBox=\"0 0 320 320\""))
            .collect();
        assert_eq!(pie_tags.len(), 2);
        assert!(pie_tags.iter().all(|tag| !tag.contains("style=")), "{html}");
    }

    #[test]
    fn every_preset_has_native_paints_in_both_schemes() {
        let presets = [
            LumenPreset::Default,
            LumenPreset::Classic,
            LumenPreset::Paper,
            LumenPreset::Luminous,
            LumenPreset::Voltage,
            LumenPreset::Signal,
            LumenPreset::Studio,
            LumenPreset::Mono,
            LumenPreset::Aura,
            LumenPreset::Dots,
        ];

        for preset in presets {
            for scheme in [LumenScheme::Light, LumenScheme::Dark] {
                let (preset, scheme) = (preset.as_str(), scheme.as_str());
                let found = PAINTS
                    .iter()
                    .any(|entry| entry.preset == preset && entry.scheme == scheme);
                assert!(found, "missing Native chart paints for {preset} {scheme}");
            }
        }
    }

    #[test]
    fn web_and_ssr_before_capability_detection_keep_the_css_cascade() {
        for scripting in [None, Some(true)] {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! { Charts {} AdditionalCharts {} });
            assert!(html.contains("color-mix("));
            assert!(!html.contains("stroke-dasharray="));
            assert!(!html.contains("<style"), "{html}");
            assert!(
                tags(&html, "ui-sparkline__line")
                    .iter()
                    .all(|tag| !tag.contains("stroke="))
            );
            assert!(
                tags(&html, "ui-sparkline__area")
                    .iter()
                    .all(|tag| !tag.contains("fill="))
            );
            assert!(!html.contains("aspect-ratio:"), "{html}");
        }
        set_scripting_for_tests(None);
    }

    fn reactive_chart() -> Element {
        let scheme = use_context::<Signal<LumenScheme>>();
        rsx! { LumenTheme { scheme: scheme(), Sparkline { values: vec![1.0, 2.0] } } }
    }

    #[test]
    fn native_paints_update_when_the_theme_changes_after_mount() {
        set_scripting_for_tests(Some(false));
        let mut dom = VirtualDom::new(reactive_chart);
        let mut scheme = dom.in_scope(ScopeId::ROOT, || Signal::new(LumenScheme::Light));
        dom.provide_root_context(scheme);
        dom.rebuild_in_place();
        let before = dioxus_ssr::render(&dom);
        dom.in_scope(ScopeId::ROOT, || scheme.set(LumenScheme::Dark));
        // LumenTheme publishes the new theme while it renders. Dioxus queues the chart's rerender
        // for the next pass, which a renderer's poll loop runs, so settle like one.
        for _ in 0..4 {
            dom.render_immediate_to_vec();
        }
        let after = dioxus_ssr::render(&dom);
        set_scripting_for_tests(None);
        let stroke = |scheme| {
            let paints = PAINTS
                .iter()
                .find(|entry| entry.scheme == scheme && entry.preset == "default")
                .unwrap();
            format!(
                "stroke=\"{}\"",
                paints
                    .tones
                    .iter()
                    .find(|(tone, _)| *tone == "series-1")
                    .unwrap()
                    .1
            )
        };
        assert!(before.contains(&stroke("light")));
        assert!(after.contains(&stroke("dark")));
        assert!(!after.contains(&stroke("light")));
    }
}
