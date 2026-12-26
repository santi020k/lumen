//! `DotProgress`: a goal that fills with dots.

use dioxus::prelude::*;

use super::DotTone;
use super::dot_canvas::{DotCanvas, use_dot_canvas};
use super::dots::normalize_dot_count;
use super::shared::{js_number, merge_style};
use crate::class::compose;
use crate::data::has_content;
use crate::feedback::{ProgressState, normalize_progress};
use crate::hooks::use_unique_id;
use crate::icons::native_role_color;
use crate::inputs::number_field_host::use_scripting;

/// The outline that fills when no SVG is given, in a 24 by 24 view box.
const DEFAULT_PATH: &str = "M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22z";

/// The amounts of a [`DotProgress`], like `createLumenDotProgressModel` in `lumen-core`.
#[derive(Clone, Copy, Debug, PartialEq)]
struct DotProgressModel {
    progress: ProgressState,
    /// Never more than what is left.
    pending: f64,
    /// Pending share of the maximum, from 0 to 100.
    pending_percentage: f64,
}

/// Bounds the three amounts, so a pending amount can't pass the maximum.
fn dot_progress_model(max: f64, pending: f64, value: f64) -> DotProgressModel {
    let progress = normalize_progress(max, value);
    let pending = normalize_progress(progress.max, pending)
        .value
        .min(progress.max - progress.value);

    DotProgressModel {
        progress,
        pending,
        pending_percentage: pending / progress.max * 100.0,
    }
}

/// Props for [`DotProgress`].
#[derive(Props, Clone, PartialEq)]
pub struct DotProgressProps {
    /// Names what is filling up, such as "Trip savings".
    #[props(into)]
    pub label: Option<String>,
    /// Current amount.
    #[props(default)]
    pub value: f64,
    /// Maximum amount. Defaults to 100.
    #[props(default = 100.0)]
    pub max: f64,
    /// Amount on its way that hasn't arrived. Its dots stay loose above the level.
    #[props(default)]
    pub pending: f64,
    /// Spoken value, such as "€620 of €1,000, €80 on the way". Defaults to the percentage.
    #[props(into)]
    pub value_label: Option<String>,
    /// Exact number of dots, clamped to 40..=5000, for example one for each seat. Unset or 0 uses
    /// what the size needs.
    pub count: Option<u32>,
    /// Color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Inline style; the level properties are appended.
    #[props(into)]
    pub style: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// One inline `svg` to fill instead of the default circle.
    pub children: Element,
}

/// A goal that fills with dots. Pass one inline `svg` to fill a shape of your own.
///
/// It has `progressbar` semantics. Without a canvas the shape fills with a CSS mask, and Dioxus
/// Native fills the default circle.
#[component]
pub fn DotProgress(props: DotProgressProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Progress));
    let native = use_scripting() == Some(false);
    let model = dot_progress_model(props.max, props.pending, props.value);
    let level = js_number(model.progress.percentage);
    let waiting = js_number(model.progress.percentage + model.pending_percentage);
    let class = compose([Some("ui-dot-progress"), props.class.as_deref()]);
    let style = merge_style(
        props.style.as_deref(),
        &format!("--ui-dot-progress-value: {level}%; --ui-dot-progress-waiting: {waiting}%"),
    );

    rsx! {
        div {
            aria_label: props.label,
            aria_valuemax: js_number(model.progress.max),
            aria_valuemin: "0",
            aria_valuenow: js_number(model.progress.value),
            aria_valuetext: props.value_label,
            class,
            "data-count": normalize_dot_count(props.count).map(|count| count.to_string()),
            "data-pending": js_number(model.pending),
            "data-slot": "dot-progress",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            role: "progressbar",
            style,
            ..props.attributes,
            if has_content(&props.children) {
                {props.children}
            } else if native {
                NativeLevel { level, tone: props.tone, waiting }
            } else {
                svg { "aria-hidden": "true", "focusable": "false", "viewBox": "0 0 24 24",
                    path { d: DEFAULT_PATH }
                }
            }
        }
    }
}

/// The default circle for Dioxus Native, which draws no CSS masks and paints an SVG without the
/// page's CSS. A gradient with hard stops carries the same three levels.
#[component]
fn NativeLevel(level: String, tone: DotTone, waiting: String) -> Element {
    let id = use_unique_id();
    let color = native_role_color(match tone {
        DotTone::Brand => "brand",
        DotTone::Accent => "accent",
        DotTone::Neutral => "ink-soft",
    })
    .unwrap_or_else(|| "currentColor".to_string());
    let stops = [
        (level.clone(), "1"),
        (level, "0.45"),
        (waiting.clone(), "0.45"),
        (waiting, "0.14"),
    ];

    rsx! {
        svg { "aria-hidden": "true", "focusable": "false", "viewBox": "0 0 24 24",
            defs {
                linearGradient { id: "{id}", x1: "0", x2: "0", y1: "1", y2: "0",
                    for (index, (offset, opacity)) in stops.into_iter().enumerate() {
                        stop {
                            key: "{index}",
                            offset: "{offset}%",
                            stop_color: "{color}",
                            stop_opacity: opacity,
                        }
                    }
                }
            }
            path { d: DEFAULT_PATH, fill: "url(#{id})" }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{DotProgress, dot_progress_model};
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use dioxus::prelude::*;

    #[test]
    fn a_pending_amount_never_passes_what_is_left() {
        let model = dot_progress_model(1000.0, 80.0, 620.0);
        assert_eq!(
            (
                model.pending,
                model.progress.percentage,
                model.pending_percentage
            ),
            (80.0, 62.0, 8.0)
        );

        let crowded = dot_progress_model(100.0, 90.0, 60.0);
        assert_eq!((crowded.pending, crowded.pending_percentage), (40.0, 40.0));

        let full = dot_progress_model(100.0, 10.0, 250.0);
        assert_eq!((full.progress.value, full.pending), (100.0, 0.0));
    }

    #[test]
    fn broken_amounts_fall_back_like_progress() {
        let model = dot_progress_model(f64::NAN, f64::INFINITY, -5.0);

        assert_eq!(
            (model.progress.max, model.progress.value, model.pending),
            (100.0, 0.0, 0.0)
        );
    }

    #[test]
    fn native_draws_the_level_without_a_mask() {
        let render = |scripting| {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! {
                DotProgress { label: "Savings", pending: 8.0, value: 62.0 }
            });
            set_scripting_for_tests(None);
            html
        };

        for scripting in [None, Some(true)] {
            assert!(!render(scripting).contains("linearGradient"));
        }

        let html = render(Some(false));
        assert_eq!(html.matches(r#"offset="62%""#).count(), 2, "{html}");
        assert_eq!(html.matches(r#"offset="70%""#).count(), 2, "{html}");
        assert!(html.contains(r#"aria-valuenow="62""#), "{html}");
    }
}
