//! Brand and decoration surfaces: `Backdrop`, `Graphic`, `AnimatedLogo`, `AnimatedPortrait`,
//! and `Illustration`.

use dioxus::prelude::*;

use super::illustration_data::{IllustrationShape, IllustrationVariant};
use super::shared::js_number;
use crate::class::compose;

/// Whether an optional label names the element, like a truthy `label` in lumen-react.
fn has_label(label: Option<&str>) -> bool {
    label.is_some_and(|text| !text.is_empty())
}

/// Pattern drawn by a [`Backdrop`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum BackdropVariant {
    /// Soft aurora gradients.
    #[default]
    Aurora,
    /// A dot grid.
    Dots,
    /// A line grid.
    Grid,
    /// Light rays.
    Rays,
}

impl BackdropVariant {
    /// The class suffix.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Aurora => "aurora",
            Self::Dots => "dots",
            Self::Grid => "grid",
            Self::Rays => "rays",
        }
    }
}

/// Color of a [`Backdrop`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum BackdropTone {
    /// The accent color.
    Accent,
    /// The brand color.
    #[default]
    Brand,
    /// Neutral ink.
    Neutral,
}

impl BackdropTone {
    /// The class suffix.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Accent => "accent",
            Self::Brand => "brand",
            Self::Neutral => "neutral",
        }
    }
}

/// Strength of a [`Backdrop`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum BackdropIntensity {
    /// A faint pattern.
    Subtle,
    /// The default strength.
    #[default]
    Medium,
    /// A pronounced pattern.
    Strong,
}

impl BackdropIntensity {
    /// The class suffix.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Subtle => "subtle",
            Self::Medium => "medium",
            Self::Strong => "strong",
        }
    }
}

/// Props for [`Backdrop`].
#[derive(Props, Clone, PartialEq)]
pub struct BackdropProps {
    /// Strength of the pattern.
    #[props(default)]
    pub intensity: BackdropIntensity,
    /// Color of the pattern.
    #[props(default)]
    pub tone: BackdropTone,
    /// The pattern.
    #[props(default)]
    pub variant: BackdropVariant,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// Content placed over the pattern.
    pub children: Element,
}

/// A decorative pattern behind a section's content.
#[component]
pub fn Backdrop(props: BackdropProps) -> Element {
    let variant = format!("ui-backdrop--{}", props.variant.as_str());
    let tone = format!("ui-backdrop--{}", props.tone.as_str());
    let intensity = format!("ui-backdrop--{}", props.intensity.as_str());
    let class = compose([
        Some("ui-backdrop"),
        Some(variant.as_str()),
        Some(tone.as_str()),
        Some(intensity.as_str()),
        props.class.as_deref(),
    ]);

    rsx! {
        div { class, ..props.attributes,
            div { class: "ui-backdrop__content", {props.children} }
        }
    }
}

/// Size of a [`Graphic`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum GraphicSize {
    /// Small.
    Sm,
    /// Medium.
    #[default]
    Md,
    /// Large.
    Lg,
}

impl GraphicSize {
    /// The class suffix.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Sm => "sm",
            Self::Md => "md",
            Self::Lg => "lg",
        }
    }
}

/// Color of a [`Graphic`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum GraphicTone {
    /// The accent color.
    Accent,
    /// The brand color.
    #[default]
    Brand,
    /// Neutral ink.
    Neutral,
}

impl GraphicTone {
    /// The class suffix.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Accent => "accent",
            Self::Brand => "brand",
            Self::Neutral => "neutral",
        }
    }
}

/// Frame drawn by a [`Graphic`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum GraphicVariant {
    /// A soft glow.
    Glow,
    /// A grid frame.
    Grid,
    /// Orbit rings.
    #[default]
    Orbit,
}

impl GraphicVariant {
    /// The class suffix.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Glow => "glow",
            Self::Grid => "grid",
            Self::Orbit => "orbit",
        }
    }
}

/// Props for [`Graphic`].
#[derive(Props, Clone, PartialEq)]
pub struct GraphicProps {
    /// Accessible name. With a label the graphic is an image; without one it is hidden.
    #[props(into)]
    pub label: Option<String>,
    /// Frame size.
    #[props(default)]
    pub size: GraphicSize,
    /// Frame color.
    #[props(default)]
    pub tone: GraphicTone,
    /// Frame style.
    #[props(default)]
    pub variant: GraphicVariant,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The icon or mark framed by the graphic.
    pub children: Element,
}

/// A decorative frame around an icon or mark.
#[component]
pub fn Graphic(props: GraphicProps) -> Element {
    let labelled = has_label(props.label.as_deref());
    let variant = format!("ui-graphic--{}", props.variant.as_str());
    let tone = format!("ui-graphic--{}", props.tone.as_str());
    let size = format!("ui-graphic--{}", props.size.as_str());
    let class = compose([
        Some("ui-graphic"),
        Some(variant.as_str()),
        Some(tone.as_str()),
        Some(size.as_str()),
        props.class.as_deref(),
    ]);

    rsx! {
        div {
            aria_hidden: (!labelled).then_some("true"),
            aria_label: props.label,
            class,
            role: labelled.then_some("img"),
            ..props.attributes,
            div { class: "ui-graphic__content", {props.children} }
        }
    }
}

/// Entrance of an [`AnimatedLogo`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum AnimatedLogoAnimation {
    /// The whole mark reveals at once.
    #[default]
    Reveal,
    /// The mark's parts draw in order.
    Sequence,
}

impl AnimatedLogoAnimation {
    /// The `data-animation` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Reveal => "reveal",
            Self::Sequence => "sequence",
        }
    }
}

/// Props for [`AnimatedLogo`].
#[derive(Props, Clone, PartialEq)]
pub struct AnimatedLogoProps {
    /// Entrance style.
    #[props(default)]
    pub animation: AnimatedLogoAnimation,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
    /// The logo mark, usually an inline SVG.
    pub children: Element,
}

/// A wrapper that animates a logo mark in with CSS.
///
/// lumen-react renders the same static wrapper; the Rive runtime is a separate, opt-in
/// `lumen-core/rive` entry that this component does not use, so nothing differs on Dioxus.
#[component]
pub fn AnimatedLogo(props: AnimatedLogoProps) -> Element {
    let class = compose([Some("ui-animated-logo"), props.class.as_deref()]);

    rsx! {
        span {
            class,
            "data-animation": props.animation.as_str(),
            "data-ui-animated-logo": "true",
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`AnimatedPortrait`].
#[derive(Props, Clone, PartialEq)]
pub struct AnimatedPortraitProps {
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The portrait parts: glow, orbits, card, and image.
    pub children: Element,
}

/// The animated portrait frame used on profile and hero sections.
///
/// Like lumen-react, it is a wrapper whose entrance is a CSS animation that stops under reduced
/// motion; compose the image and decorative parts as children.
#[deprecated(since = "7.1.0", note = "compose `Image` with `Badge`")]
#[component]
pub fn AnimatedPortrait(props: AnimatedPortraitProps) -> Element {
    let class = compose([
        Some(
            "ui-animated-portrait relative isolate w-full animate-reveal-lcp motion-reduce:animate-none",
        ),
        props.class.as_deref(),
    ]);

    rsx! {
        div { class, ..props.attributes, {props.children} }
    }
}

/// Size of an [`Illustration`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum IllustrationSize {
    /// Small.
    Sm,
    /// Medium.
    #[default]
    Md,
    /// Large.
    Lg,
}

impl IllustrationSize {
    /// The class suffix.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Sm => "sm",
            Self::Md => "md",
            Self::Lg => "lg",
        }
    }
}

/// Color of an [`Illustration`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum IllustrationTone {
    /// The accent color.
    Accent,
    /// The artwork's own semantic tone.
    #[default]
    Auto,
    /// The brand color.
    Brand,
    /// Neutral ink.
    Neutral,
}

impl IllustrationTone {
    /// The class suffix.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Accent => "accent",
            Self::Auto => "auto",
            Self::Brand => "brand",
            Self::Neutral => "neutral",
        }
    }
}

fn point_list(values: &[f64]) -> String {
    let (pairs, _) = values.as_chunks::<2>();

    pairs
        .iter()
        .map(|[x, y]| format!("{},{}", js_number(*x), js_number(*y)))
        .collect::<Vec<_>>()
        .join(" ")
}

fn render_shape(shape: IllustrationShape) -> Element {
    match shape {
        IllustrationShape::Circle { cx, cy, r } => rsx! {
            circle { cx: js_number(cx), cy: js_number(cy), r: js_number(r) }
        },
        IllustrationShape::RoundedRect {
            x,
            y,
            width,
            height,
            radius,
        } => rsx! {
            rect {
                height: js_number(height),
                rx: js_number(radius),
                width: js_number(width),
                x: js_number(x),
                y: js_number(y),
            }
        },
        IllustrationShape::Line(points) => {
            let coordinate = |index: usize| points.get(index).copied().map(js_number);

            rsx! {
                line { x1: coordinate(0), x2: coordinate(2), y1: coordinate(1), y2: coordinate(3) }
            }
        }
        IllustrationShape::Polygon(points) => rsx! {
            polygon { points: point_list(points) }
        },
        IllustrationShape::Polyline(points) => rsx! {
            polyline { points: point_list(points) }
        },
    }
}

/// Props for [`Illustration`].
#[derive(Props, Clone, PartialEq)]
pub struct IllustrationProps {
    /// Accessible name. With a label the artwork is an image; without one it is hidden.
    #[props(into)]
    pub label: Option<String>,
    /// Artwork size.
    #[props(default)]
    pub size: IllustrationSize,
    /// Artwork color.
    #[props(default)]
    pub tone: IllustrationTone,
    /// The artwork.
    #[props(default)]
    pub variant: IllustrationVariant,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// Line artwork for empty, success, error, and offline states, drawn from Lumen's graphics
/// catalog.
#[component]
pub fn Illustration(props: IllustrationProps) -> Element {
    let labelled = has_label(props.label.as_deref());
    let variant = format!("ui-illustration--{}", props.variant.as_str());
    let tone = format!("ui-illustration--{}", props.tone.as_str());
    let size = format!("ui-illustration--{}", props.size.as_str());
    let class = compose([
        Some("ui-illustration"),
        Some(variant.as_str()),
        Some(tone.as_str()),
        Some(size.as_str()),
        props.class.as_deref(),
    ]);

    rsx! {
        span {
            aria_hidden: (!labelled).then_some("true"),
            aria_label: props.label,
            class,
            role: labelled.then_some("img"),
            ..props.attributes,
            svg { "aria-hidden": "true", fill: "none", view_box: "0 0 120 120",
                circle { class: "ui-illustration__wash", cx: "60", cy: "60", r: "48" }
                for shape in props.variant.shapes() {
                    {render_shape(*shape)}
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::point_list;

    #[test]
    fn point_lists_pair_coordinates() {
        assert_eq!(point_list(&[1.0, 2.0, 3.5, 4.0]), "1,2 3.5,4");
        assert_eq!(point_list(&[1.0, 2.0, 3.0]), "1,2");
        assert_eq!(point_list(&[]), "");
    }
}
