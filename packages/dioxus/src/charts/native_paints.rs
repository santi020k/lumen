//! Explicit paints inside isolated SVG images on renderers without scripting. The stylesheet
//! is generated from Lumen's canonical tokens and paint rules, not a second chart palette.

use dioxus::prelude::*;

use super::model::ChartTone;
use super::native_paints_data::PAINTS;
use crate::inputs::number_field_host::use_scripting;
use crate::theme::ThemeContext;

pub(super) struct NativeChartPaints {
    pub id: String,
    pub css: String,
}

/// Keep web/SSR SVG markup unchanged. On Native, react to the nearest LumenTheme just as the
/// outside CSS does. Custom CSS variables cannot be read from Blitz's computed style yet.
pub(super) fn use_native_chart_paints(tone: ChartTone) -> Option<NativeChartPaints> {
    let id = crate::hooks::use_unique_id();
    let scripting = use_scripting();
    let (scheme, preset) = try_consume_context::<ThemeContext>()
        .map(|context| *context.0.read())
        .unwrap_or_default();
    if scripting != Some(false) {
        return None;
    }
    let paints = PAINTS.iter().find(|paints| paints.scheme == scheme.as_str() && paints.preset == preset.as_str())?;
    let color = paints.tones.iter().find(|(name, _)| *name == tone.as_str())?.1;
    // Blitz also registers <style> elements in the document stylesheet. Scope every rule to
    // this SVG's stable id so a nested theme cannot repaint neighboring charts or icons.
    let mut css = format!("#{id}{{color:{color}}}");
    for rule in paints.css.lines() {
        css.push_str(&format!("\n#{id} {rule}"));
    }
    Some(NativeChartPaints { id, css })
}

#[cfg(test)]
mod tests {
    use dioxus::prelude::*;
    use crate::{BarChart, ChartDatum, ChartSeries, ChartTone, LumenPreset, LumenScheme, LumenTheme, PieChart, Sparkline};
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use super::super::native_paints_data::PAINTS;

    fn charts() -> Element {
        let series = ChartSeries::new("values", "Values", [ChartDatum::new("A", 1.0), ChartDatum::new("B", 2.0)]);
        rsx! {
            BarChart { series: vec![series.clone()] }
            PieChart { series }
            Sparkline { values: vec![1.0, 2.0], tone: ChartTone::Danger }
        }
    }

    #[test]
    fn native_svg_paints_follow_nested_themes_and_leave_accessible_data() {
        set_scripting_for_tests(Some(false));
        let html = dioxus_ssr::render_element(rsx! {
            LumenTheme { scheme: LumenScheme::Dark, preset: LumenPreset::Classic,
                {charts()}
                LumenTheme { scheme: LumenScheme::Light, {charts()} }
            }
        });
        set_scripting_for_tests(None);
        assert_eq!(html.matches("<style").count(), 6, "{html}");
        for (scheme, preset) in [("dark", "classic"), ("light", "default")] {
            let paints = PAINTS.iter().find(|entry| entry.scheme == scheme && entry.preset == preset).unwrap();
            assert!(html.contains(paints.tones.iter().find(|(tone, _)| *tone == "danger").unwrap().1));
        }
        assert!(html.contains("View chart data"));
        assert!(html.contains("rect.ui-chart__datum-hit{fill:transparent;stroke:none}"));
        assert!(!html.contains("var(--ui-chart-color)"));
        for style in html.split("<style>").skip(1) {
            let css = style.split("</style>").next().unwrap();
            assert!(css.lines().all(|rule| rule.starts_with("#lumen-uid-")), "{css}");
        }
    }

    #[test]
    fn web_and_ssr_before_capability_detection_keep_the_css_cascade() {
        for scripting in [None, Some(true)] {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! { {charts()} });
            assert!(!html.contains("<style"), "{html}");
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
        dom.render_immediate_to_vec();
        let after = dioxus_ssr::render(&dom);
        set_scripting_for_tests(None);
        let root_color = |scheme| {
            let paints = PAINTS.iter().find(|entry| entry.scheme == scheme && entry.preset == "default").unwrap();
            format!("{{color:{}}}", paints.tones.iter().find(|(tone, _)| *tone == "series-1").unwrap().1)
        };
        assert!(before.contains(&root_color("light")));
        assert!(after.contains(&root_color("dark")));
        assert!(!after.contains(&root_color("light")));
    }
}
