//! `DotImage`: a picture that arrives as loose dots and settles into the photo.
// cspell:words crossorigin fetchpriority srcset

use dioxus::prelude::*;

use super::DotTone;
use super::dot_canvas::{DotCanvas, use_dot_canvas};
use crate::class::compose;
use crate::content::ImageLoading;

/// What the dots of a [`DotImage`] become.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotImageVariant {
    /// The dots settle into the picture.
    #[default]
    Photo,
    /// The picture stays in dots, in its own colors.
    Dots,
    /// The picture stays in dots, in one theme color.
    Theme,
}

impl DotImageVariant {
    /// The `data-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Photo => "photo",
            Self::Dots => "dots",
            Self::Theme => "theme",
        }
    }
}

/// Props for [`DotImage`].
#[derive(Props, Clone, PartialEq)]
pub struct DotImageProps {
    /// Image URL.
    #[props(into)]
    pub src: String,
    /// Describes the picture. Use an empty string when it is decoration.
    #[props(into)]
    pub alt: String,
    /// The settled picture, its colors as dots, or one theme color as dots.
    #[props(default)]
    pub variant: DotImageVariant,
    /// Color of the [`DotImageVariant::Theme`] dots.
    #[props(default)]
    pub tone: DotTone,
    /// Lets the pointer pull the dots apart around it.
    #[props(default = true)]
    pub interactive: bool,
    /// Intrinsic width in pixels, for the `width` attribute.
    #[props(into)]
    pub width: Option<String>,
    /// Intrinsic height in pixels, for the `height` attribute.
    #[props(into)]
    pub height: Option<String>,
    /// Loading strategy. Lazy by default.
    #[props(default)]
    pub loading: ImageLoading,
    /// The `decoding` attribute of the picture.
    #[props(default = "async".to_string(), into)]
    pub decoding: String,
    /// The `fetchpriority` attribute of the picture, such as `high`.
    #[props(into)]
    pub fetchpriority: Option<String>,
    /// The `srcset` attribute of the picture.
    #[props(into)]
    pub srcset: Option<String>,
    /// The `sizes` attribute of the picture.
    #[props(into)]
    pub sizes: Option<String>,
    /// Needed to read the colors of a picture from another origin, which must also allow it.
    #[props(into)]
    pub crossorigin: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// A picture that arrives as loose dots and settles into the photo.
///
/// The `<img>` stays in the page for assistive technology and shows as it is where no canvas runs,
/// as on Dioxus Native, or when the browser can't read the picture's colors.
#[component]
pub fn DotImage(props: DotImageProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Image));
    let class = compose([Some("ui-dot-image"), props.class.as_deref()]);

    rsx! {
        div {
            class,
            "data-interactive": props.interactive.then_some(""),
            "data-slot": "dot-image",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            "data-variant": props.variant.as_str(),
            ..props.attributes,
            img {
                alt: props.alt,
                class: "ui-dot-image__image",
                crossorigin: props.crossorigin,
                "data-slot": "dot-image-image",
                decoding: props.decoding,
                fetchpriority: props.fetchpriority,
                height: props.height,
                loading: props.loading.as_str(),
                sizes: props.sizes,
                src: props.src,
                srcset: props.srcset,
                width: props.width,
            }
        }
    }
}
