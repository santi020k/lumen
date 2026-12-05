//! Literal SVG presentation attributes for renderers without scripting. Paints come from
//! canonical chart CSS and theme tokens; no external selector or computed color is required.

use dioxus::prelude::*;

use super::model::ChartTone;
use super::native_paints_data::{PAINTS, Paints};
use crate::inputs::number_field_host::use_scripting;
use crate::theme::ThemeContext;

#[derive(Clone, Copy)]
pub(super) struct NativeChartPaints {
    palette: &'static Paints,
    tone: ChartTone,
}

/// Keep web/SSR SVG markup unchanged. On Native, react to the nearest `LumenTheme` just as the
/// outside CSS does. Custom CSS variables cannot be read from Blitz's computed style yet.
pub(super) fn use_native_chart_paints(tone: ChartTone) -> Option<NativeChartPaints> {
    let scripting = use_scripting();
    let (scheme, preset) = try_consume_context::<ThemeContext>()
        .map(|context| *context.0.read())
        .unwrap_or_default();
    if scripting != Some(false) {
        return None;
    }
    let palette = PAINTS
        .iter()
        .find(|paints| paints.scheme == scheme.as_str() && paints.preset == preset.as_str())?;
    Some(NativeChartPaints { palette, tone })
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
    let Some((_, color)) = paints
        .palette
        .tones
        .iter()
        .find(|(name, _)| *name == tone.as_str())
    else {
        return Vec::new();
    };
    let Some((_, entries)) = paints.palette.parts.iter().find(|(name, _)| *name == part) else {
        return Vec::new();
    };
    entries
        .iter()
        .map(|(name, value)| {
            Attribute::new(name, value.replace("currentColor", color), None, false)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::super::native_paints_data::PAINTS;
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use crate::{
        BarChart, ChartDatum, ChartSeries, ChartTone, LumenPreset, LumenScheme, LumenTheme,
        PieChart, Sparkline,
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
                .all(|tag| tag.contains("fill-opacity=\"0.2\"") && tag.contains("stroke=\"none\""))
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
            LumenPreset::Aura,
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
            let html = dioxus_ssr::render_element(rsx! { Charts {} });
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
