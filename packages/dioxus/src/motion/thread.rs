//! A decorative line between two elements of a page. Browsers and webviews draw it as an SVG that
//! follows both elements; Dioxus Native, which runs no script, draws nothing.

use dioxus::prelude::*;

use super::dot_canvas::{DotCanvas, use_dot_canvas};
use crate::class::compose;

/// Stroke of a [`Thread`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ThreadVariant {
    /// A continuous line.
    #[default]
    Solid,
    /// A line of dots.
    Dotted,
    /// A line of dashes.
    Dashed,
    /// A continuous line with a soft glow.
    Glow,
}

impl ThreadVariant {
    /// The `data-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Solid => "solid",
            Self::Dotted => "dotted",
            Self::Dashed => "dashed",
            Self::Glow => "glow",
        }
    }
}

/// Movement along a [`Thread`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ThreadMotion {
    /// Sends one pulse from the source to the target when the source is clicked.
    #[default]
    Pulse,
    /// Moves along the line continuously.
    Flow,
    /// Keeps the line still.
    None,
}

impl ThreadMotion {
    /// The `data-motion` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Pulse => "pulse",
            Self::Flow => "flow",
            Self::None => "none",
        }
    }
}

/// Props for [`Thread`].
#[derive(Props, Clone, PartialEq)]
pub struct ThreadProps {
    /// Id of the element the line starts at.
    #[props(into)]
    pub from: String,
    /// Id of the element the line ends at.
    #[props(into)]
    pub to: String,
    /// Stroke of the line.
    #[props(default)]
    pub variant: ThreadVariant,
    /// Movement along the line.
    #[props(default)]
    pub motion: ThreadMotion,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Draws a decorative line between two elements of the same positioned container, such as an action
/// and its result. Actions and focus stay with the connected controls.
#[component]
pub fn Thread(props: ThreadProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Thread));
    let class = compose([Some("ui-thread"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "thread",
            "data-from": props.from,
            "data-to": props.to,
            "data-variant": props.variant.as_str(),
            "data-motion": props.motion.as_str(),
            aria_hidden: "true",
            "data-ui-dots-root": canvas,
            ..props.attributes,
        }
    }
}
