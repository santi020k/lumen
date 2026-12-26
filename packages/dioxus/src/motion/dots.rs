//! Dot-lattice components: `DotField`, `DotSurface`, and `DotShape`. Browsers and webviews draw
//! them on a canvas; the markup under it is the complete fallback everywhere else.

use dioxus::prelude::*;

use super::dot_canvas::{DotCanvas, use_dot_canvas};
use crate::class::compose;

/// Color of the dots in every dot component except [`DotStatus`](super::DotStatus).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotTone {
    /// The brand color.
    #[default]
    Brand,
    /// The accent color.
    Accent,
    /// The soft ink color.
    Neutral,
}

impl DotTone {
    /// The `data-tone` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Brand => "brand",
            Self::Accent => "accent",
            Self::Neutral => "neutral",
        }
    }
}

/// How close together the dots of a [`DotField`] sit.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotDensity {
    /// 22 pixels apart.
    Low,
    /// 16 pixels apart.
    #[default]
    Medium,
    /// 12 pixels apart.
    High,
}

impl DotDensity {
    /// The `data-density` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Low => "low",
            Self::Medium => "medium",
            Self::High => "high",
        }
    }
}

/// What a [`DotSurface`] shows.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotSurfaceStatus {
    /// Scatters the surface into dots and hides its content.
    #[default]
    Pending,
    /// Settles the dots into the content.
    Ready,
    /// Settles the dots in the danger color and keeps the content hidden.
    Error,
}

impl DotSurfaceStatus {
    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Pending => "pending",
            Self::Ready => "ready",
            Self::Error => "error",
        }
    }
}

/// Props for [`DotField`].
#[derive(Props, Clone, PartialEq)]
pub struct DotFieldProps {
    /// Fills the parent and stays behind its content instead of wrapping content of its own.
    #[props(default)]
    pub backdrop: bool,
    /// Keeps dots away from text and pictures.
    #[props(default = true)]
    pub calm: bool,
    /// Distance between the dots.
    #[props(default)]
    pub density: DotDensity,
    /// Lets the pointer push dots and clicks send ripples.
    #[props(default = true)]
    pub interactive: bool,
    /// Color of the lit dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// Content placed over the dots.
    pub children: Element,
}

/// A lattice of dots with a slow wave through it, for heroes and empty areas.
///
/// The dots are decorative and hidden from assistive technology. Reduced motion shows one still
/// frame, and Dioxus Native shows the CSS lattice.
#[component]
pub fn DotField(props: DotFieldProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Field));
    let class = compose([Some("ui-dot-field"), props.class.as_deref()]);

    rsx! {
        div {
            class,
            "data-backdrop": props.backdrop.then_some(""),
            "data-calm": "{props.calm}",
            "data-density": props.density.as_str(),
            "data-interactive": "{props.interactive}",
            "data-slot": "dot-field",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            span {
                aria_hidden: "true",
                class: "ui-dot-field__dots",
                "data-slot": "dot-field-dots",
            }
            {props.children}
        }
    }
}

/// Props for [`DotSurface`].
#[derive(Props, Clone, PartialEq)]
pub struct DotSurfaceProps {
    /// Text for assistive technology that says what the surface is doing, such as "Adding card".
    #[props(into)]
    pub label: Option<String>,
    /// Whether the surface is scattered, settled into its children, or failed.
    #[props(default)]
    pub status: DotSurfaceStatus,
    /// Color of the loose dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The finished content. It keeps its size while it is hidden.
    pub children: Element,
}

/// A surface that comes apart into dots while it is pending and settles into its content.
///
/// The content takes up its space from the start, but it can't be seen, focused, or read until
/// `status` is [`DotSurfaceStatus::Ready`]. Changes to `label` are announced politely.
#[component]
pub fn DotSurface(props: DotSurfaceProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Surface));
    let class = compose([Some("ui-dot-surface"), props.class.as_deref()]);

    rsx! {
        div {
            class,
            "data-slot": "dot-surface",
            "data-status": props.status.as_str(),
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            div { class: "ui-dot-surface__content", "data-slot": "dot-surface-content", {props.children} }
            span { class: "ui-sr-only", "data-slot": "dot-surface-status", role: "status", {props.label} }
        }
    }
}

/// The dots a [`DotShape`] or a [`DotProgress`](super::DotProgress) draws for a requested `count`,
/// like `normalizeLumenDotCount`: 0 lets the size decide, and other values stay between 40 and
/// 5000.
pub(super) fn normalize_dot_count(count: Option<u32>) -> Option<u32> {
    count
        .filter(|count| *count > 0)
        .map(|count| count.clamp(40, 5000))
}

/// Props for [`DotShape`].
#[derive(Props, Clone, PartialEq)]
pub struct DotShapeProps {
    /// Text to draw in dots. Omit it and pass one inline `svg` to draw a mark.
    #[props(into)]
    pub text: Option<String>,
    /// Names the shape. Needed for an SVG; text already names itself.
    #[props(into)]
    pub label: Option<String>,
    /// Exact number of dots, clamped to 40..=5000, for example to show a count of people. Unset or
    /// 0 uses what the size needs.
    pub count: Option<u32>,
    /// Lets the pointer push the dots apart.
    #[props(default = true)]
    pub interactive: bool,
    /// Color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
    /// One inline `svg`, used when `text` is unset.
    pub children: Element,
}

/// Text or an inline SVG drawn in dots. A new value sends the same dots to the new shape.
///
/// The text or SVG stays in the page for assistive technology, search, and copying, and shows as
/// it is where no canvas runs, as on Dioxus Native.
#[component]
pub fn DotShape(props: DotShapeProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Shape));
    let class = compose([Some("ui-dot-shape"), props.class.as_deref()]);
    let role = props.label.is_some().then_some("img");

    rsx! {
        span {
            aria_label: props.label,
            class,
            "data-count": normalize_dot_count(props.count).map(|count| count.to_string()),
            "data-interactive": props.interactive.then_some(""),
            "data-slot": "dot-shape",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            role,
            ..props.attributes,
            if let Some(text) = props.text {
                span { class: "ui-dot-shape__text", "data-slot": "dot-shape-text", "{text}" }
            } else {
                {props.children}
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::normalize_dot_count;

    #[test]
    fn counts_stay_inside_the_core_bounds() {
        assert_eq!(normalize_dot_count(None), None);
        assert_eq!(normalize_dot_count(Some(0)), None);
        assert_eq!(normalize_dot_count(Some(1)), Some(40));
        assert_eq!(normalize_dot_count(Some(248)), Some(248));
        assert_eq!(normalize_dot_count(Some(u32::MAX)), Some(5000));
    }
}
