//! Feedback and identity: `Progress`, `Spinner`, `Avatar`, and `Separator`.

use dioxus::prelude::*;

use crate::class::{Orientation, compose};
use crate::motion::transition_attributes;

const DEFAULT_PROGRESS_MAX: f64 = 100.0;

/// The clamped values a [`Progress`] renders, matching `normalizeLumenProgress` in `lumen-core`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ProgressState {
    /// A finite maximum above zero; falls back to 100.
    pub max: f64,
    /// The value clamped to `0..=max`; non-finite values become 0.
    pub value: f64,
    /// `value / max * 100`.
    pub percentage: f64,
}

/// Clamp a progress value and maximum the same way every Lumen adapter does.
pub fn normalize_progress(max: f64, value: f64) -> ProgressState {
    let max = if max.is_finite() && max > 0.0 {
        max
    } else {
        DEFAULT_PROGRESS_MAX
    };
    let value = if value.is_finite() {
        value.clamp(0.0, max)
    } else {
        0.0
    };

    ProgressState {
        max,
        value,
        percentage: value / max * 100.0,
    }
}

/// Props for [`Progress`].
#[derive(Props, Clone, PartialEq)]
pub struct ProgressProps {
    /// Current value.
    #[props(default)]
    pub value: f64,
    /// Maximum value. Defaults to 100.
    #[props(default = DEFAULT_PROGRESS_MAX)]
    pub max: f64,
    /// Shows the value beside the bar. The root keeps its `progressbar` role and values.
    #[props(default)]
    pub show_value: bool,
    /// With `show_value`, the visible value text, also set as `aria-valuetext`. Defaults to the
    /// rounded percentage, such as `62%`.
    #[props(into)]
    pub value_label: Option<String>,
    /// Opts into the liquid bar style and sets `data-ui-liquid="true"`. Styled by CSS alone, so it
    /// looks the same on every renderer that supports the effect.
    #[props(default)]
    pub liquid: bool,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute. Give the bar an `aria_label`.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// The visible value of a [`Progress`] with `show_value`: the label when given, otherwise the
/// percentage rounded like JavaScript's `Math.round`, such as `62%`.
fn progress_value_text(state: ProgressState, label: Option<&str>) -> String {
    label.map_or_else(
        // `percentage` is finite and within 0..=100, so `floor(x + 0.5)` is `Math.round`.
        || format!("{}%", (state.percentage + 0.5).floor()),
        str::to_string,
    )
}

/// A determinate progress bar with `progressbar` semantics.
///
/// With `show_value`, the bar sits in a track beside a visible, `aria-hidden` value; assistive
/// technology reads the root's values, or `value_label` as `aria-valuetext`.
#[component]
pub fn Progress(props: ProgressProps) -> Element {
    let state = normalize_progress(props.max, props.value);
    let show_value = props.show_value;
    let class = compose([
        Some("ui-progress"),
        show_value.then_some("ui-progress--with-value"),
        props.class.as_deref(),
    ]);
    // An empty label falls back to the percentage, as in Elements, instead of an empty
    // aria-valuetext.
    let value_label = props
        .value_label
        .filter(|label| show_value && !label.is_empty());
    let value_text = show_value.then(|| progress_value_text(state, value_label.as_deref()));

    rsx! {
        div {
            aria_valuemax: "{state.max}",
            aria_valuemin: "0",
            aria_valuenow: "{state.value}",
            aria_valuetext: value_label,
            class,
            "data-ui-liquid": props.liquid.then_some("true"),
            role: "progressbar",
            ..props.attributes,
            if let Some(text) = value_text {
                span { class: "ui-progress__track",
                    span {
                        class: "ui-progress__bar",
                        "data-slot": "progress-indicator",
                        style: "width: {state.percentage}%",
                    }
                }
                span { aria_hidden: "true", class: "ui-progress__value", "{text}" }
            } else {
                span {
                    class: "ui-progress__bar",
                    "data-slot": "progress-indicator",
                    style: "width: {state.percentage}%",
                }
            }
        }
    }
}

fn has_name(value: Option<&str>) -> bool {
    value.is_some_and(|text| !text.trim().is_empty())
}

/// Props for [`Spinner`].
#[derive(Props, Clone, PartialEq)]
pub struct SpinnerProps {
    /// Accessible name. A named spinner gets `role="status"`; an unnamed one is hidden.
    #[props(into)]
    pub aria_label: Option<String>,
    /// Id of the element that names the spinner.
    #[props(into)]
    pub aria_labelledby: Option<String>,
    /// Overrides the computed role.
    #[props(into)]
    pub role: Option<String>,
    /// Overrides the computed `aria-hidden`.
    pub aria_hidden: Option<bool>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// An indeterminate loading indicator.
///
/// Follows `resolveLumenLoadingSemantics`: named spinners announce as `status`,
/// unnamed ones are decorative and hidden from assistive technology.
#[component]
pub fn Spinner(props: SpinnerProps) -> Element {
    let named = has_name(props.aria_label.as_deref()) || has_name(props.aria_labelledby.as_deref());
    let aria_hidden = match props.aria_hidden {
        Some(hidden) => Some(hidden.to_string()),
        None if named => None,
        None => Some("true".to_string()),
    };
    let role = match props.role {
        Some(role) => Some(role),
        None if named => Some("status".to_string()),
        None => None,
    };
    let class = compose([Some("ui-spinner"), props.class.as_deref()]);

    rsx! {
        span {
            aria_hidden,
            aria_label: props.aria_label,
            aria_labelledby: props.aria_labelledby,
            class,
            role,
            ..props.attributes,
        }
    }
}

/// Size of an [`Avatar`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum AvatarSize {
    /// Smaller than the default, for dense rows.
    Sm,
    /// The default size. Inside a `Table` or `DataTable`, the stylesheet shrinks an avatar that
    /// keeps this size.
    #[default]
    Md,
    /// Larger than the default.
    Lg,
}

impl AvatarSize {
    /// The `ui-avatar--*` class; `Md` adds none.
    pub fn class(self) -> Option<&'static str> {
        match self {
            Self::Sm => Some("ui-avatar--sm"),
            Self::Md => None,
            Self::Lg => Some("ui-avatar--lg"),
        }
    }
}

/// Props for [`Avatar`].
#[derive(Props, Clone, PartialEq)]
pub struct AvatarProps {
    /// Shared-element name for a browser view transition. Keep it unique on the page.
    #[props(into)]
    pub transition_name: Option<String>,
    /// Image URL. Without it, the fallback renders.
    #[props(into)]
    pub src: Option<String>,
    /// Alternative text for the image.
    #[props(default, into)]
    pub alt: String,
    /// Text shown when there is no image, usually initials.
    #[props(default, into)]
    pub fallback: String,
    /// Size. Defaults to `Md`.
    #[props(default)]
    pub size: AvatarSize,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
    /// Extra content such as a status badge.
    pub children: Element,
}

/// A user or entity image with a text fallback. Without a fallback, text children such as initials
/// render as the avatar's only, centered content. Without `src`, a non-empty `alt` names the avatar as
/// an image.
#[component]
pub fn Avatar(props: AvatarProps) -> Element {
    let attributes = transition_attributes(props.attributes, props.transition_name.as_deref());
    let class = compose([
        Some("ui-avatar"),
        props.size.class(),
        props.class.as_deref(),
    ]);
    let named = props.src.is_none() && !props.alt.is_empty();
    let role = named.then_some("img");
    let aria_label = named.then(|| props.alt.clone());

    rsx! {
        span { aria_label, class, role, ..attributes,
            if let Some(src) = props.src {
                img { alt: props.alt, src }
            } else if !props.fallback.is_empty() {
                span { {props.fallback} }
            }
            {props.children}
        }
    }
}

/// Props for [`Separator`].
#[derive(Props, Clone, PartialEq)]
pub struct SeparatorProps {
    /// Direction of the line.
    #[props(default)]
    pub orientation: Orientation,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<hr>` or global attribute.
    #[props(extends = GlobalAttributes, extends = hr)]
    pub attributes: Vec<Attribute>,
}

/// A thematic break between groups of content.
#[component]
pub fn Separator(props: SeparatorProps) -> Element {
    let orientation = props.orientation.as_str();
    let modifier = format!("ui-separator--{orientation}");
    let class = compose([
        Some("ui-separator"),
        Some(modifier.as_str()),
        props.class.as_deref(),
    ]);

    rsx! {
        hr {
            aria_orientation: orientation,
            class,
            "data-orientation": orientation,
            ..props.attributes,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{AvatarSize, normalize_progress, progress_value_text};

    #[test]
    fn progress_value_text_rounds_like_math_round() {
        assert_eq!(
            progress_value_text(normalize_progress(100.0, 62.0), None),
            "62%"
        );
        assert_eq!(
            progress_value_text(normalize_progress(100.0, 62.5), None),
            "63%"
        );
        assert_eq!(
            progress_value_text(normalize_progress(100.0, 62.49), None),
            "62%"
        );
        assert_eq!(
            progress_value_text(normalize_progress(3.0, 1.0), None),
            "33%"
        );
        assert_eq!(
            progress_value_text(normalize_progress(f64::NAN, f64::NAN), None),
            "0%"
        );
        assert_eq!(
            progress_value_text(normalize_progress(50.0, 80.0), None),
            "100%"
        );
        assert_eq!(
            progress_value_text(normalize_progress(100.0, 62.0), Some("3 of 5 files")),
            "3 of 5 files"
        );
        assert_eq!(
            progress_value_text(normalize_progress(100.0, 62.0), Some("")),
            ""
        );
    }

    #[test]
    fn avatar_sizes_map_to_classes() {
        assert_eq!(AvatarSize::default(), AvatarSize::Md);
        assert_eq!(AvatarSize::Sm.class(), Some("ui-avatar--sm"));
        assert_eq!(AvatarSize::Md.class(), None);
        assert_eq!(AvatarSize::Lg.class(), Some("ui-avatar--lg"));
    }

    #[test]
    fn progress_clamps_like_lumen_core() {
        let state = normalize_progress(100.0, 62.0);
        assert!((state.percentage - 62.0).abs() < f64::EPSILON);

        let over = normalize_progress(50.0, 80.0);
        assert!((over.value - 50.0).abs() < f64::EPSILON);
        assert!((over.percentage - 100.0).abs() < f64::EPSILON);

        let invalid = normalize_progress(f64::NAN, f64::INFINITY);
        assert!((invalid.max - 100.0).abs() < f64::EPSILON);
        assert!(invalid.value.abs() < f64::EPSILON);

        let negative = normalize_progress(-5.0, -10.0);
        assert!((negative.max - 100.0).abs() < f64::EPSILON);
        assert!(negative.value.abs() < f64::EPSILON);
    }
}
