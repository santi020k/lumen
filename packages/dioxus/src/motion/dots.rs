//! Dot fields, surfaces, veils, text, marks and pointer trails. Browsers and
//! webviews draw them on a canvas; the markup under it is the complete fallback everywhere else.

use dioxus::prelude::*;

use super::dot_canvas::{DotCanvas, use_dot_canvas};
use crate::class::compose;
use crate::hooks::{use_controllable, use_id_or};
use crate::navigation::util::format_template;
use crate::{Button, ButtonSize, ButtonVariant};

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

/// Arrangement of a [`DotField`] in a browser or webview.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotFieldPattern {
    /// A flat grid.
    #[default]
    Lattice,
    /// A trefoil knot.
    Knot,
    /// A tilted ring.
    Orbit,
    /// A wave spanning the available width.
    Wave,
}

impl DotFieldPattern {
    /// The optional `data-pattern` value. The default needs no attribute.
    pub fn as_str(self) -> Option<&'static str> {
        match self {
            Self::Lattice => None,
            Self::Knot => Some("knot"),
            Self::Orbit => Some("orbit"),
            Self::Wave => Some("wave"),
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
    /// Shape of the dot field in a browser or webview.
    #[props(default)]
    pub pattern: DotFieldPattern,
    /// Playback rate in browsers and webviews, clamped to 0.25–2.
    pub speed: Option<f64>,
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
            "data-pattern": props.pattern.as_str(),
            "data-slot": "dot-field",
            "data-speed": props.speed.map(|value| value.to_string()),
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

/// Button text of a [`DotVeil`]. `{label}` stands for the label of the veil. Unset or blank fields
/// keep the English default.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct DotVeilLabels {
    /// Text while the content shows. Default: "Hide {label}".
    pub hide: Option<String>,
    /// Text while the dots cover the content. Default: "Show {label}".
    pub show: Option<String>,
}

impl DotVeilLabels {
    /// The button text for one state, like `resolveLumenDotVeilLabels`.
    fn text(&self, open: bool, label: &str) -> String {
        let (custom, fallback) = if open {
            (&self.hide, "Hide {label}")
        } else {
            (&self.show, "Show {label}")
        };
        let template = custom
            .as_deref()
            .filter(|text| !text.trim().is_empty())
            .unwrap_or(fallback);

        format_template(template, &[("label", label)])
            .trim()
            .to_string()
    }
}

/// Props for [`DotVeil`].
#[derive(Props, Clone, PartialEq)]
pub struct DotVeilProps {
    /// Names what the veil covers, such as "the ending". The button text adds "Show" or "Hide".
    #[props(into)]
    pub label: String,
    /// Replaces the button text, for example to translate it.
    #[props(default)]
    pub labels: DotVeilLabels,
    /// Controls the veil. Update it from `on_open_change`.
    pub open: Option<bool>,
    /// Shows the content from the start when `open` is not set.
    #[props(default)]
    pub default_open: bool,
    /// Called with the requested state when someone presses the button or the dots.
    pub on_open_change: Option<EventHandler<bool>>,
    /// Color of the loose dots. They stand for text, so they start with the soft ink color.
    #[props(default = DotTone::Neutral)]
    pub tone: DotTone,
    /// Id of the veil. The id of its content, which the button controls, starts with it.
    #[props(into)]
    pub id: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The covered content. It keeps its size while the dots cover it.
    pub children: Element,
}

/// Loose dots over a spoiler, a code, or an answer until someone asks for it.
///
/// This hides content from view and does not protect it: the page still contains the content, so
/// anyone can read it in the page source. Use [`SecretValue`](crate::SecretValue) with
/// `load_value` for a value that must not be in the page.
///
/// While the veil is closed, the content can't be seen or read by assistive technology, and the
/// button below it says what it shows. Pressing the dots does the same as pressing the button.
#[component]
pub fn DotVeil(props: DotVeilProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Veil));
    let content_id = format!("{}-content", use_id_or(props.id.as_deref()));
    let state = use_controllable(props.open, || props.default_open, props.on_open_change);
    let open = state.get();
    let text = props.labels.text(open, &props.label);
    let class = compose([Some("ui-dot-veil"), props.class.as_deref()]);
    // The canvas script presses the button for a press on the dots. Without it, the frame opens.
    let has_script = canvas.is_some();

    rsx! {
        div {
            class,
            "data-slot": "dot-veil",
            "data-state": if open { "open" } else { "closed" },
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            id: props.id,
            ..props.attributes,
            div {
                class: "ui-dot-veil__frame",
                "data-slot": "dot-veil-frame",
                onclick: move |_| {
                    if !has_script {
                        state.set(true);
                    }
                },
                div {
                    class: "ui-dot-veil__content",
                    "data-slot": "dot-veil-content",
                    id: content_id,
                    {props.children}
                }
            }
            Button {
                aria_controls: content_id.clone(),
                aria_expanded: if open { "true" } else { "false" },
                class: "ui-dot-veil__toggle",
                onclick: move |_| state.set(!state.peek()),
                size: ButtonSize::Sm,
                variant: ButtonVariant::Outline,
                span { "data-slot": "dot-veil-toggle-label", {text} }
            }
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

/// Props for [`DotBorder`].
#[derive(Props, Clone, PartialEq)]
pub struct DotBorderProps {
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Lights a dotted perimeter around content on hover and keyboard focus.
#[component]
pub fn DotBorder(props: DotBorderProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-border"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-border",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DotBurst`].
#[derive(Props, Clone, PartialEq)]
pub struct DotBurstProps {
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Sends a brief spray of dots from an action when activated.
#[component]
pub fn DotBurst(props: DotBurstProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-burst"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-burst",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DotConstellation`].
#[derive(Props, Clone, PartialEq)]
pub struct DotConstellationProps {
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Groups links or buttons into an interactive map of connected dots.
#[component]
pub fn DotConstellation(props: DotConstellationProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-constellation"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-constellation",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DotDrawing`].
#[derive(Props, Clone, PartialEq)]
pub struct DotDrawingProps {
    /// Name the drawing area and provide keyboard instructions.
    #[props(into)]
    pub label: String,
    /// Pairs of base-36 column and row digits. Listen for ui:dot-drawing-change for the new value and SVG path.
    #[props(into)]
    pub value: Option<String>,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Turns a pointer or keyboard sketch into dots and exportable SVG path data.
#[component]
pub fn DotDrawing(props: DotDrawingProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-drawing"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-drawing",
            aria_label: props.label,
            "data-value": props.value,
            "data-tone": props.tone.as_str(),
            role: "application",
            tabindex: "0",
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotScroll`].
#[derive(Props, Clone, PartialEq)]
pub struct DotScrollProps {
    /// SVG outlines in a 100 by 100 view box, separated by a vertical bar.
    #[props(into)]
    pub paths: String,
    /// Set a position from 0 to 1, or omit it to follow the viewport.
    pub progress: Option<f64>,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Moves dots between SVG outlines as the page scrolls.
#[component]
pub fn DotScroll(props: DotScrollProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-scroll"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-scroll",
            "data-paths": props.paths,
            "data-progress": props.progress.map(|value| value.to_string()),
            "data-tone": props.tone.as_str(),
            aria_hidden: "true",
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotCounter`].
#[derive(Props, Clone, PartialEq)]
pub struct DotCounterProps {
    /// Number to display.
    pub value: u32,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// Displays a number that reforms from dots when its value changes.
#[component]
pub fn DotCounter(props: DotCounterProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-counter"), props.class.as_deref()]);
    rsx! {
        span {
            class,
            "data-slot": "dot-counter",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            span { "data-dot-word": "", {props.value.to_string()} }
        }
    }
}

/// Props for [`DotDissolve`].
#[derive(Props, Clone, PartialEq)]
pub struct DotDissolveProps {
    /// Change the key to replay the effect.
    #[props(into)]
    pub phase: Option<String>,
    /// Visible content.
    pub children: Element,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Scatters a surface into dots on hover or focus and restores it on exit.
#[component]
pub fn DotDissolve(props: DotDissolveProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-dissolve"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-dissolve",
            "data-phase": props.phase,
            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DotMagnet`].
#[derive(Props, Clone, PartialEq)]
pub struct DotMagnetProps {
    /// Short text to draw.
    #[props(into)]
    pub text: String,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// Pulls dotted lettering toward the pointer and scatters it on press.
#[component]
pub fn DotMagnet(props: DotMagnetProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-magnet"), props.class.as_deref()]);
    rsx! {
        span {
            class,
            "data-slot": "dot-magnet",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            span { "data-dot-word": "", {props.text} }
        }
    }
}

/// Props for [`DotPageTransition`].
#[derive(Props, Clone, PartialEq)]
pub struct DotPageTransitionProps {
    /// Short text to draw.
    #[props(into)]
    pub text: String,
    /// Title shown before the new word assembles.
    #[props(into)]
    pub from: Option<String>,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// Moves dots between the outgoing and incoming page titles.
#[component]
pub fn DotPageTransition(props: DotPageTransitionProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-page-transition"), props.class.as_deref()]);
    rsx! {
        span {
            class,
            "data-slot": "dot-page-transition",
            "data-from": props.from,
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            span { "data-dot-word": "", {props.text} }
        }
    }
}

/// Props for [`DotPoster`].
#[derive(Props, Clone, PartialEq)]
pub struct DotPosterProps {
    /// Stable key for the composition.
    #[props(into)]
    pub seed: String,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Draws a repeatable composition of flowing dot ribbons from a seed.
#[component]
pub fn DotPoster(props: DotPosterProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-poster"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-poster",
            "data-seed": props.seed,
            "data-tone": props.tone.as_str(),
            aria_hidden: "true",
            "data-ui-dots-root": canvas,
            ..props.attributes,
        }
    }
}

/// Props for [`DotReadingProgress`].
#[derive(Props, Clone, PartialEq)]
pub struct DotReadingProgressProps {
    /// ID of the article to track.
    #[props(into)]
    pub target: Option<String>,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Lights up a row of dots as the reader moves through a document.
#[component]
pub fn DotReadingProgress(props: DotReadingProgressProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-reading-progress"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-reading-progress",
            "data-target": props.target,
            "data-tone": props.tone.as_str(),
            aria_hidden: "true",
            "data-ui-dots-root": canvas,
            ..props.attributes,
        }
    }
}

/// Props for [`DotReveal`].
#[derive(Props, Clone, PartialEq)]
pub struct DotRevealProps {
    /// Change the key to replay the effect.
    #[props(into)]
    pub phase: Option<String>,
    /// Visible content.
    pub children: Element,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Assembles visible content through a field of expanding dots.
#[component]
pub fn DotReveal(props: DotRevealProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-reveal"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-reveal",
            "data-phase": props.phase,
            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DotScramble`].
#[derive(Props, Clone, PartialEq)]
pub struct DotScrambleProps {
    /// Short text to draw.
    #[props(into)]
    pub text: String,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// Resolves a shuffled grid of dotted letters into a readable word.
#[component]
pub fn DotScramble(props: DotScrambleProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-scramble"), props.class.as_deref()]);
    rsx! {
        span {
            class,
            "data-slot": "dot-scramble",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            span { "data-dot-word": "", {props.text} }
        }
    }
}

/// Props for [`DotTicker`].
#[derive(Props, Clone, PartialEq)]
pub struct DotTickerProps {
    /// Short text to draw.
    #[props(into)]
    pub text: String,
    /// Motion multiplier from 0.25 to 2.
    pub speed: Option<f64>,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// Loops a dotted line of text across the available width.
#[component]
pub fn DotTicker(props: DotTickerProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-ticker"), props.class.as_deref()]);
    rsx! {
        span {
            class,
            "data-slot": "dot-ticker",
            "data-speed": props.speed.map(|value| value.to_string()),
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            span { "data-dot-word": "", {props.text} }
        }
    }
}

/// Props for [`DotTypography`].
#[derive(Props, Clone, PartialEq)]
pub struct DotTypographyProps {
    /// Short text to draw.
    #[props(into)]
    pub text: String,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes.
    #[props(into)]
    pub class: Option<String>,
    /// Additional attributes.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// Draws responsive multiline headings in dots using the surrounding font.
#[component]
pub fn DotTypography(props: DotTypographyProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-typography"), props.class.as_deref()]);
    rsx! {
        span {
            class,
            "data-slot": "dot-typography",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            span { "data-dot-word": "", {props.text} }
        }
    }
}

/// Props for [`DotScene`].
#[derive(Props, Clone, PartialEq)]
pub struct DotSceneProps {
    /// JSON scene or project settings.
    #[props(into)]
    pub config: Option<String>,
    /// Freeze playback at the current frame.
    #[props(default)]
    pub paused: bool,
    /// Hold the project at a fraction from zero to one.
    pub position: Option<f64>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Combines multiple particle layers on one responsive canvas.
#[component]
pub fn DotScene(props: DotSceneProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-scene"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-scene",
            aria_hidden: "true",
            "data-config": props.config,
            "data-paused": props.paused.then_some(""),
            "data-position": props.position.map(|value| value.to_string()),
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotSequence`].
#[derive(Props, Clone, PartialEq)]
pub struct DotSequenceProps {
    /// JSON scene or project settings.
    #[props(into)]
    pub config: Option<String>,
    /// Freeze playback at the current frame.
    #[props(default)]
    pub paused: bool,
    /// Hold the project at a fraction from zero to one.
    pub position: Option<f64>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Moves particles between a sequence of shapes, words and images.
#[component]
pub fn DotSequence(props: DotSequenceProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-sequence"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-sequence",
            aria_hidden: "true",
            "data-config": props.config,
            "data-paused": props.paused.then_some(""),
            "data-position": props.position.map(|value| value.to_string()),
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotGeometry`].
#[derive(Props, Clone, PartialEq)]
pub struct DotGeometryProps {
    /// JSON scene or project settings.
    #[props(into)]
    pub config: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Projects rotating three-dimensional shapes into dots.
#[component]
pub fn DotGeometry(props: DotGeometryProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-geometry"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-geometry",
            aria_hidden: "true",
            "data-config": props.config,
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotAudio`].
#[derive(Props, Clone, PartialEq)]
pub struct DotAudioProps {
    /// JSON scene or project settings.
    #[props(into)]
    pub config: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Paints a particle wave from audio levels.
#[component]
pub fn DotAudio(props: DotAudioProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-audio"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-audio",
            aria_hidden: "true",
            "data-config": props.config,
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotPhysics`].
#[derive(Props, Clone, PartialEq)]
pub struct DotPhysicsProps {
    /// JSON scene or project settings.
    #[props(into)]
    pub config: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Moves particles in response to pointer forces.
#[component]
pub fn DotPhysics(props: DotPhysicsProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-physics"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-physics",
            aria_hidden: "true",
            "data-config": props.config,
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotIllustration`].
#[derive(Props, Clone, PartialEq)]
pub struct DotIllustrationProps {
    /// JSON scene or project settings.
    #[props(into)]
    pub config: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Draws a reusable dotted illustration.
#[component]
pub fn DotIllustration(props: DotIllustrationProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-illustration"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-illustration",
            aria_hidden: "true",
            "data-config": props.config,
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotGradient`].
#[derive(Props, Clone, PartialEq)]
pub struct DotGradientProps {
    /// JSON scene or project settings.
    #[props(into)]
    pub config: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Blends color stops through a moving dot field.
#[component]
pub fn DotGradient(props: DotGradientProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-gradient"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-gradient",
            aria_hidden: "true",
            "data-config": props.config,
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotSignature`].
#[derive(Props, Clone, PartialEq)]
pub struct DotSignatureProps {
    /// JSON scene or project settings.
    #[props(into)]
    pub config: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Captures handwriting as a dotted trace.
#[component]
pub fn DotSignature(props: DotSignatureProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-signature"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-signature",
            role: "application", tabindex: "0", aria_label: "Signature",
            "data-config": props.config,
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`AnimationTimeline`].
#[derive(Props, Clone, PartialEq)]
pub struct AnimationTimelineProps {
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Arranges draggable scenes along a playback range.
#[component]
pub fn AnimationTimeline(props: AnimationTimelineProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-animation-timeline"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "animation-timeline",


            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`KeyframeEditor`].
#[derive(Props, Clone, PartialEq)]
pub struct KeyframeEditorProps {
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Positions the playback position among property keyframes.
#[component]
pub fn KeyframeEditor(props: KeyframeEditorProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-keyframe-editor"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "keyframe-editor",


            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`GradientEditor`].
#[derive(Props, Clone, PartialEq)]
pub struct GradientEditorProps {
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Previews a gradient from editable color stops.
#[component]
pub fn GradientEditor(props: GradientEditorProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-gradient-editor"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "gradient-editor",


            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`CanvasToolbar`].
#[derive(Props, Clone, PartialEq)]
pub struct CanvasToolbarProps {
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Groups canvas actions with arrow key navigation.
#[component]
pub fn CanvasToolbar(props: CanvasToolbarProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-canvas-toolbar"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "canvas-toolbar",


            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`PresetGallery`].
#[derive(Props, Clone, PartialEq)]
pub struct PresetGalleryProps {
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Additional HTML attributes.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Filters a collection of selectable visual presets.
#[component]
pub fn PresetGallery(props: PresetGalleryProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-preset-gallery"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "preset-gallery",


            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DotSpectrum`].
#[derive(Props, Clone, PartialEq)]
pub struct DotSpectrumProps {
    /// Motion multiplier, from 0.25 to 2.
    pub speed: Option<f64>,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Draws a flowing ribbon of dots in a gradient of theme colors.
#[component]
pub fn DotSpectrum(props: DotSpectrumProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-spectrum"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-spectrum",
            "data-speed": props.speed.map(|value| value.to_string()),
            "data-tone": props.tone.as_str(),
            aria_hidden: "true",
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotTrail`].
#[derive(Props, Clone, PartialEq)]
pub struct DotTrailProps {
    /// SVG path in a 100 by 100 view box.
    #[props(into)]
    pub path: String,
    /// Theme color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Traces an SVG path with a stream of fading dots.
#[component]
pub fn DotTrail(props: DotTrailProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-trail"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-trail",
            "data-path": props.path,
            "data-tone": props.tone.as_str(),
            aria_hidden: "true",
            "data-ui-dots-root": canvas,
            ..props.attributes,

        }
    }
}

/// Props for [`DotTransition`].
#[derive(Props, Clone, PartialEq)]
pub struct DotTransitionProps {
    /// Change this key to reveal the current content. Text and child changes also trigger a reveal.
    #[props(into)]
    pub phase: Option<String>,
    /// Reveals through the liquid effect instead of the dot pattern and sets
    /// `data-ui-liquid="true"`. The same canvas runs both; Dioxus Native shows the content as it is.
    #[props(default)]
    pub liquid: bool,
    /// Content of the region.
    pub children: Element,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Reveals updated content through an expanding pattern of dots, or the liquid effect with `liquid`.
#[component]
pub fn DotTransition(props: DotTransitionProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Effect));
    let class = compose([Some("ui-dot-transition"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-transition",
            "data-phase": props.phase,
            "data-ui-liquid": props.liquid.then_some("true"),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`DotCursor`].
#[derive(Props, Clone, PartialEq)]
pub struct DotCursorProps {
    /// Color of the lit dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// Region in which to trace mouse or pen movements.
    pub children: Element,
}

/// A short pointer trail that leaves the system cursor and hit testing intact.
#[component]
pub fn DotCursor(props: DotCursorProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Cursor));
    let class = compose([Some("ui-dot-cursor"), props.class.as_deref()]);
    rsx! {
        div {
            class,
            "data-slot": "dot-cursor",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Order in which [`DotText`] reveals the letters.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum DotTextReveal {
    /// Travel from left to right.
    #[default]
    Sweep,
    /// Start at the baseline.
    Rise,
}

/// Props for [`DotText`].
#[derive(Props, Clone, PartialEq)]
pub struct DotTextProps {
    /// Short display text.
    #[props(into)]
    pub text: String,
    /// Order in which dots appear.
    #[props(default)]
    pub reveal: DotTextReveal,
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
}

/// Selectable text with an ordered dot entrance in browsers and webviews.
#[component]
pub fn DotText(props: DotTextProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Shape));
    let class = compose([Some("ui-dot-text ui-dot-shape"), props.class.as_deref()]);
    let reveal = match props.reveal {
        DotTextReveal::Sweep => "sweep",
        DotTextReveal::Rise => "rise",
    };
    rsx! {
        span {
            class,
            "data-count": normalize_dot_count(props.count).map(|count| count.to_string()),
            "data-dot-reveal": reveal,
            "data-interactive": props.interactive.then_some(""),
            "data-slot": "dot-text",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            ..props.attributes,
            span { class: "ui-dot-shape__text", "data-slot": "dot-text-value", "{props.text}" }
        }
    }
}

/// Props for [`DotMorph`].
#[derive(Props, Clone, PartialEq)]
pub struct DotMorphProps {
    /// Accessible name for the current mark.
    #[props(into)]
    pub label: String,
    /// Filled SVG path data.
    #[props(into)]
    pub path: String,
    /// Coordinate system of the path.
    #[props(default = "0 0 24 24".to_string(), into)]
    pub view_box: String,
    /// Exact number of dots, clamped to 40..=5000, for example to show a count of people. Defaults to 640. Set to 0 for automatic sizing.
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
}

/// An accessible SVG mark. Changing the path moves the dots to the new outline.
#[component]
pub fn DotMorph(props: DotMorphProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Shape));
    let class = compose([Some("ui-dot-morph ui-dot-shape"), props.class.as_deref()]);
    let count = normalize_dot_count(props.count.or(Some(640)));
    rsx! {
        span {
            aria_label: props.label,
            class,
            "data-count": count.map(|count| count.to_string()),
            "data-interactive": props.interactive.then_some(""),
            "data-slot": "dot-morph",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            role: "img",
            ..props.attributes,
            svg {
                "aria-hidden": "true",
                "data-slot": "dot-morph-mark",
                fill: "currentColor",
                view_box: props.view_box,
                path { d: props.path, fill_rule: "evenodd" }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{DotVeilLabels, normalize_dot_count};

    #[test]
    fn counts_stay_inside_the_core_bounds() {
        assert_eq!(normalize_dot_count(None), None);
        assert_eq!(normalize_dot_count(Some(0)), None);
        assert_eq!(normalize_dot_count(Some(1)), Some(40));
        assert_eq!(normalize_dot_count(Some(248)), Some(248));
        assert_eq!(normalize_dot_count(Some(u32::MAX)), Some(5000));
    }

    #[test]
    fn veil_labels_name_the_content_once() {
        let labels = DotVeilLabels {
            hide: Some("  ".into()),
            show: Some(" {label}: reveal {label} {other} ".into()),
        };

        assert_eq!(
            DotVeilLabels::default().text(false, "the ending"),
            "Show the ending"
        );
        assert_eq!(labels.text(true, "the ending"), "Hide the ending");
        // The label is text, so a placeholder inside it stays as written.
        assert_eq!(
            labels.text(false, "{label}"),
            "{label}: reveal {label} {other}"
        );
    }
}
