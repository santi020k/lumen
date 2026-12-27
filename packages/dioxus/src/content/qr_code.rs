//! `QRCode`: a QR code encoded in Rust, with no JavaScript or network request.
// cspell:words figcaption

use dioxus::prelude::*;

use super::qr_design::{
    QRCodeCorners, QRCodeCorrection, QRCodeGradient, QRCodeShape, QrDesign, QrDrawing, draw_qr_code,
};
use super::qr_encoder::encode_uri_component;
use crate::class::compose;

/// The SVG as a `data:` URL, byte for byte what lumen-react renders.
fn data_url(drawing: &QrDrawing) -> String {
    format!(
        "data:image/svg+xml;utf8,{}",
        encode_uri_component(&drawing.svg)
    )
}

/// The `data:` URL of the QR code for `value` in the default design, byte for byte what lumen-react
/// renders. Returns `None` when the value is empty or does not fit in a QR code.
pub fn qr_code_data_url(value: &str) -> Option<String> {
    if value.is_empty() {
        return None;
    }

    let design = QrDesign {
        quiet_zone: 1,
        ..QrDesign::default()
    };

    draw_qr_code(value, &design).as_ref().map(data_url)
}

/// Props for [`QRCode`].
#[derive(Props, Clone, PartialEq)]
pub struct QRCodeProps {
    /// Text or URL to encode. It is also shown as the caption.
    #[props(into)]
    pub value: Option<String>,
    /// A prebuilt QR code image to show instead of encoding `value`.
    #[props(into)]
    pub src: Option<String>,
    /// Rendered size in pixels. Defaults to 160.
    #[props(default = 160)]
    pub size: u32,
    /// Accessible name. Say what the code does, such as "Join the guest Wi-Fi".
    #[props(into)]
    pub label: Option<String>,
    /// Text under the code. It replaces the encoded value.
    #[props(into)]
    pub caption: Option<String>,
    /// Whether the encoded value shows under the code.
    #[props(default = true)]
    pub show_value: bool,
    /// Shown in the frame when the value is too long for a QR code. Children replace it.
    #[props(into, default = "Unable to generate QR code".to_string())]
    pub error_label: String,
    /// Weakest error correction to accept. The code uses a stronger level when that adds no modules.
    #[props(default)]
    pub correction: QRCodeCorrection,
    /// Light margin in modules, from 0 to 32. The frame adds its own padding.
    #[props(default = 1)]
    pub quiet_zone: u32,
    /// Drawing of the data modules.
    #[props(default)]
    pub shape: QRCodeShape,
    /// Drawing of the position markers. Defaults to the match for `shape`.
    pub corners: Option<QRCodeCorners>,
    /// Module color as `#rgb` or `#rrggbb`. Colors too close to the background fall back to black.
    #[props(into)]
    pub color: Option<String>,
    /// Second color. The code blends from `color` to it.
    #[props(into)]
    pub gradient_color: Option<String>,
    /// Direction of the blend.
    #[props(default)]
    pub gradient: QRCodeGradient,
    /// Color of the position markers. Defaults to the module color.
    #[props(into)]
    pub corner_color: Option<String>,
    /// Light color behind the code as `#rgb` or `#rrggbb`.
    #[props(into)]
    pub background: Option<String>,
    /// Image URL shown in the center. It raises the error correction to the highest level.
    #[props(into)]
    pub logo: Option<String>,
    /// Logo width as a share of the code, from 0.1 to 0.22. Defaults to 0.2.
    pub logo_size: Option<f64>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<figure>` or global attribute.
    #[props(extends = GlobalAttributes, extends = figure)]
    pub attributes: Vec<Attribute>,
    /// Shown in the frame when there is no image, for example a custom placeholder.
    pub children: Element,
}

/// A QR code for a URL or text, with the value as its caption.
///
/// The code is encoded and drawn in Rust and embedded as an SVG `data:` URL, the same image
/// lumen-react produces.
#[component]
pub fn QRCode(props: QRCodeProps) -> Element {
    let value = props.value.clone().filter(|value| !value.is_empty());
    let src = props.src.clone().filter(|src| !src.is_empty());
    let logo = props.logo.clone().filter(|logo| !logo.is_empty());
    let encodes = src.is_none() && value.is_some();
    let has_children = props.children != VNode::empty();
    let drawing = value.as_ref().filter(|_| encodes).and_then(|value| {
        draw_qr_code(
            value,
            &QrDesign {
                correction: props.correction,
                quiet_zone: props.quiet_zone,
                shape: props.shape,
                corners: props.corners,
                color: props.color.as_deref(),
                gradient_color: props.gradient_color.as_deref(),
                gradient: props.gradient,
                corner_color: props.corner_color.as_deref(),
                background: props.background.as_deref(),
                logo: logo.is_some(),
                logo_size: props.logo_size,
            },
        )
    });
    let alt = props.label.clone().unwrap_or_else(|| {
        value.as_ref().map_or_else(
            || "QR code".to_string(),
            |value| format!("QR code for {value}"),
        )
    });
    let class = compose([Some("ui-qr-code"), props.class.as_deref()]);
    let size = props.size;
    let background = drawing
        .as_ref()
        .filter(|_| props.background.is_some())
        .map(|drawing| format!("; --ui-qr-code-background: {}", drawing.background))
        .unwrap_or_default();
    let logo = drawing
        .as_ref()
        .and_then(|drawing| drawing.logo_width)
        .zip(logo);
    let image = drawing.as_ref().map(data_url).or(src);
    let text = props
        .caption
        .clone()
        .or(value.filter(|_| props.show_value))
        .filter(|text| !text.is_empty());

    rsx! {
        figure {
            class,
            "data-ui-qr-code": "true",
            style: "--ui-qr-code-size: {size}px{background}",
            ..props.attributes,
            div { class: "ui-qr-code__frame",
                if let Some(src) = image {
                    img {
                        alt,
                        class: "ui-qr-code__image",
                        height: "{size}",
                        src,
                        width: "{size}",
                    }
                    if let Some((width, src)) = logo {
                        img {
                            alt: "",
                            class: "ui-qr-code__logo",
                            src,
                            style: "width: {width}%",
                        }
                    }
                } else if encodes && !has_children {
                    span { class: "ui-qr-code__error", {props.error_label} }
                } else {
                    {props.children}
                }
            }
            if let Some(text) = text {
                figcaption { class: "ui-qr-code__value", {text} }
            }
        }
    }
}
