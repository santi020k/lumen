//! Living Icons: an opt-in, layered state for [`Icon`](super::Icon), mirroring
//! `packages/core/src/living-icon.ts`.
//!
//! Pass `living` to `Icon` with a [`LivingIconPreset`] or an ordered list of two to four icons,
//! then switch `state`. Without `living`, `Icon` renders exactly as before.
//!
//! On the web and in desktop webviews, `Icon` renders one `ui-icon__layer` span per layer and the
//! canonical CSS animates between them from the root's `data-ui-living-state`. Dioxus Native
//! draws no CSS transitions on SVG, so there `Icon` paints the current state as one static SVG:
//! the filled, inset, track and meter variants become literal SVG attributes, and loops stop.
//!
//! The data here is static and holds icon constants, so it works without the `icon-names`
//! feature and links only the artwork of the presets you render.

use dioxus::prelude::*;

use super::{
    IconData, IconNode, IconStyle, icon_svg, icon_svg_class, lucide, native_foreground, render_node,
};
use crate::inputs::number_field_host::use_scripting;

/// The class `Icon` adds to its root when it is living.
pub const LIVING_ICON_CLASS: &str = "ui-icon--living";

/// The class of each layer `<span>`.
pub const LIVING_ICON_LAYER_CLASS: &str = "ui-icon__layer";

/// An icon list holds at most this many layers; extra icons are ignored.
pub const LIVING_ICON_MAX_LAYERS: usize = 4;

/// The states of an icon list: the index of each layer.
static INDEX_STATES: [&str; LIVING_ICON_MAX_LAYERS] = ["0", "1", "2", "3"];

/// A purpose-designed living icon.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LivingIconPreset {
    /// Copy sheets that turn into a drawn check mark. States: `idle`, `copied`.
    Copy,
    /// A tray arrow that drops into a progress ring, then a check. States: `idle`, `progress`,
    /// `complete`.
    Download,
    /// Play and pause that turn while they swap. States: `paused`, `playing`.
    Play,
    /// An outline that fills when saved. States: `idle`, `saved`.
    Bookmark,
    /// A microphone that listens, then processes. States: `idle`, `listening`, `processing`.
    Microphone,
}

impl LivingIconPreset {
    /// Every preset, in the order of `lumenLivingIconPresets`.
    pub const ALL: [Self; 5] = [
        Self::Copy,
        Self::Download,
        Self::Play,
        Self::Bookmark,
        Self::Microphone,
    ];

    /// The preset name used in `data-ui-living`, such as `copy`.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Copy => "copy",
            Self::Download => "download",
            Self::Play => "play",
            Self::Bookmark => "bookmark",
            Self::Microphone => "microphone",
        }
    }

    /// Reads a preset name, ignoring surrounding whitespace.
    pub fn parse(value: &str) -> Option<Self> {
        let value = value.trim();
        Self::ALL
            .into_iter()
            .find(|preset| preset.as_str() == value)
    }

    /// The preset's states in their natural order. The first is the default.
    pub fn states(self) -> &'static [&'static str] {
        match self {
            Self::Bookmark => &["idle", "saved"],
            Self::Copy => &["idle", "copied"],
            Self::Download => &["idle", "progress", "complete"],
            Self::Microphone => &["idle", "listening", "processing"],
            Self::Play => &["paused", "playing"],
        }
    }

    /// The preset's layers, bottom to top.
    pub fn layers(self) -> &'static [LivingIconLayer] {
        match self {
            Self::Bookmark => &BOOKMARK_LAYERS,
            Self::Copy => &COPY_LAYERS,
            Self::Download => &DOWNLOAD_LAYERS,
            Self::Microphone => &MICROPHONE_LAYERS,
            Self::Play => &PLAY_LAYERS,
        }
    }
}

/// How a layer arrives and leaves. Presets carry their own; icon lists default to `Scale`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LivingIconTransition {
    /// Cross-fade.
    Fade,
    /// Shrink out and grow in.
    #[default]
    Scale,
    /// Turn while swapping.
    Rotate,
    /// Slide vertically.
    Slide,
    /// Drop into place from above.
    Drop,
    /// Draw the strokes in.
    Draw,
    /// Pop in with a slight overshoot.
    Pop,
}

impl LivingIconTransition {
    /// The value of `data-ui-living-enter`, such as `scale`.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Fade => "fade",
            Self::Scale => "scale",
            Self::Rotate => "rotate",
            Self::Slide => "slide",
            Self::Drop => "drop",
            Self::Draw => "draw",
            Self::Pop => "pop",
        }
    }
}

/// A drawing tweak for one layer.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LivingIconVariant {
    /// A filled shape.
    Filled,
    /// A smaller, centered glyph.
    Inset,
    /// The filled part of a progress ring.
    Meter,
    /// The faint background of a progress ring.
    Track,
}

impl LivingIconVariant {
    /// The value of `data-ui-living-variant`, such as `meter`.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Filled => "filled",
            Self::Inset => "inset",
            Self::Meter => "meter",
            Self::Track => "track",
        }
    }
}

/// Motion that repeats while a layer shows. `paused`, reduced motion and Dioxus Native stop it.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LivingIconLoop {
    /// Breathes in and out.
    Pulse,
    /// Turns continuously.
    Spin,
}

impl LivingIconLoop {
    /// The value of `data-ui-living-loop`, such as `spin`.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Pulse => "pulse",
            Self::Spin => "spin",
        }
    }
}

/// One layer of a living icon.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LivingIconLayer {
    /// The artwork.
    pub icon: &'static IconData,
    /// The states in which this layer shows.
    pub states: &'static [&'static str],
    /// How the layer arrives and leaves.
    pub enter: LivingIconTransition,
    /// An optional drawing tweak.
    pub variant: Option<LivingIconVariant>,
    /// An optional repeating motion.
    pub looping: Option<LivingIconLoop>,
}

impl LivingIconLayer {
    const fn new(
        icon: &'static IconData,
        states: &'static [&'static str],
        enter: LivingIconTransition,
    ) -> Self {
        Self {
            icon,
            states,
            enter,
            variant: None,
            looping: None,
        }
    }

    const fn variant(mut self, variant: LivingIconVariant) -> Self {
        self.variant = Some(variant);
        self
    }

    const fn looping(mut self, looping: LivingIconLoop) -> Self {
        self.looping = Some(looping);
        self
    }

    /// The value of `data-ui-living-layer`: the layer's states, separated by spaces.
    pub fn states_attribute(&self) -> String {
        self.states.join(" ")
    }

    /// Whether the layer shows in `state`.
    pub fn shows_in(&self, state: &str) -> bool {
        self.states.contains(&state)
    }
}

use LivingIconTransition as T;
use LivingIconVariant as V;

// The outline stays put while a filled copy pops into it, so saving reads as filling the mark.
static BOOKMARK_LAYERS: [LivingIconLayer; 2] = [
    LivingIconLayer::new(&lucide::BOOKMARK, &["idle", "saved"], T::Fade),
    LivingIconLayer::new(&lucide::BOOKMARK, &["saved"], T::Pop).variant(V::Filled),
];

// The sheets shrink and turn away while the check mark draws itself.
static COPY_LAYERS: [LivingIconLayer; 2] = [
    LivingIconLayer::new(&lucide::COPY, &["idle"], T::Scale),
    LivingIconLayer::new(&lucide::CHECK, &["copied"], T::Draw),
];

// The tray arrow drops into a ring that fills with progress, and the full ring becomes a check.
static DOWNLOAD_LAYERS: [LivingIconLayer; 5] = [
    LivingIconLayer::new(&lucide::DOWNLOAD, &["idle"], T::Slide),
    LivingIconLayer::new(&lucide::ARROW_DOWN, &["progress"], T::Drop).variant(V::Inset),
    LivingIconLayer::new(&lucide::CIRCLE, &["progress"], T::Fade).variant(V::Track),
    LivingIconLayer::new(&lucide::CIRCLE, &["progress"], T::Fade).variant(V::Meter),
    LivingIconLayer::new(&lucide::CIRCLE_CHECK, &["complete"], T::Draw),
];

// The microphone starts hearing, its audio lines breathe, then a spinner takes over.
static MICROPHONE_LAYERS: [LivingIconLayer; 3] = [
    LivingIconLayer::new(&lucide::MIC, &["idle"], T::Scale),
    LivingIconLayer::new(&lucide::MIC_AUDIO_LINES, &["listening"], T::Scale)
        .looping(LivingIconLoop::Pulse),
    LivingIconLayer::new(&lucide::LOADER_CIRCLE, &["processing"], T::Fade)
        .looping(LivingIconLoop::Spin),
];

// The glyph turns a quarter while it swaps, so play and pause read as one control.
static PLAY_LAYERS: [LivingIconLayer; 2] = [
    LivingIconLayer::new(&lucide::PLAY, &["paused"], T::Rotate),
    LivingIconLayer::new(&lucide::PAUSE, &["playing"], T::Rotate),
];

/// What a living icon draws: a preset, or an ordered list of icons to swap between.
///
/// ```
/// use lumen_dioxus::icons::{LivingIcon, LivingIconPreset, lucide};
///
/// let copy: LivingIcon = LivingIconPreset::Copy.into();
/// let theme = LivingIcon::icons([&lucide::SUN, &lucide::MOON]);
/// assert_eq!(theme.layers(None).len(), 2);
/// assert_eq!(copy.layers(None).len(), 2);
/// ```
#[derive(Clone, Debug, PartialEq)]
pub enum LivingIcon {
    /// A purpose-designed preset.
    Preset(LivingIconPreset),
    /// Up to four icons; the state is the index or name of the one to show.
    Icons(Vec<&'static IconData>),
}

impl LivingIcon {
    /// An icon list. Only the first [`LIVING_ICON_MAX_LAYERS`] icons are used.
    pub fn icons(icons: impl IntoIterator<Item = &'static IconData>) -> Self {
        Self::Icons(icons.into_iter().take(LIVING_ICON_MAX_LAYERS).collect())
    }

    /// An icon list from runtime names, such as `["sun", "moon"]`. Reads the first
    /// [`LIVING_ICON_MAX_LAYERS`] names and rejects the list if a name cannot resolve. Needs the default
    /// `icon-names` feature.
    #[cfg(feature = "icon-names")]
    pub fn names<S: AsRef<str>>(names: impl IntoIterator<Item = S>) -> Self {
        Self::Icons(
            names
                .into_iter()
                .filter(|name| !name.as_ref().is_empty())
                .take(LIVING_ICON_MAX_LAYERS)
                .map(|name| super::icon(name.as_ref()))
                .collect::<Option<Vec<_>>>()
                .unwrap_or_default(),
        )
    }

    /// Reads an attribute-style value like `parseLumenLivingIconSource`: a preset name such as
    /// `copy`, or icon names separated by spaces or commas, such as `sun moon`. Returns `None`
    /// for an empty list or an unknown name. Icon names require the default `icon-names` feature.
    pub fn parse(value: &str) -> Option<Self> {
        if let Some(preset) = LivingIconPreset::parse(value) {
            return Some(Self::Preset(preset));
        }
        Self::parse_names(value)
    }

    #[cfg(feature = "icon-names")]
    fn parse_names(value: &str) -> Option<Self> {
        let names = value
            .split([',', ' ', '\t', '\n', '\r'])
            .filter(|name| !name.is_empty());
        let living = Self::names(names);
        (!living.is_empty()).then_some(living)
    }

    #[cfg(not(feature = "icon-names"))]
    fn parse_names(_value: &str) -> Option<Self> {
        None
    }

    /// Whether there is nothing to draw: an empty icon list.
    pub fn is_empty(&self) -> bool {
        matches!(self, Self::Icons(icons) if icons.is_empty())
    }

    /// The value of `data-ui-living`: the preset name, or `custom` for an icon list.
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Preset(preset) => preset.as_str(),
            Self::Icons(_) => "custom",
        }
    }

    /// The states, in order. An icon list's states are the layer indexes: `0`, `1`, …
    pub fn states(&self) -> &'static [&'static str] {
        match self {
            Self::Preset(preset) => preset.states(),
            Self::Icons(icons) => &INDEX_STATES[..icons.len().min(LIVING_ICON_MAX_LAYERS)],
        }
    }

    /// The layers to render. `transition` applies to icon lists only; presets keep their own.
    pub fn layers(&self, transition: Option<LivingIconTransition>) -> Vec<LivingIconLayer> {
        match self {
            Self::Preset(preset) => preset.layers().to_vec(),
            Self::Icons(icons) => icons
                .iter()
                .copied()
                .zip(INDEX_STATES.chunks(1))
                .map(|(icon, states)| {
                    LivingIconLayer::new(icon, states, transition.unwrap_or_default())
                })
                .collect(),
        }
    }

    /// Every distinct artwork the icon draws, for preloading or listing.
    pub fn artwork(&self) -> Vec<&'static IconData> {
        let mut artwork: Vec<&'static IconData> = Vec::new();
        for layer in self.layers(None) {
            // Compare by identity, not address: each use of a constant may be its own copy.
            if !artwork
                .iter()
                .any(|known| known.source == layer.icon.source && known.name == layer.icon.name)
            {
                artwork.push(layer.icon);
            }
        }
        artwork
    }

    /// Resolves a requested state like `resolveLumenLivingIcon`: a known state stays, an icon list
    /// also takes the name of the icon to show, and anything else falls back to the first state.
    pub fn resolve_state(&self, state: Option<&str>) -> &'static str {
        let states = self.states();
        let fallback = states.first().copied().unwrap_or(INDEX_STATES[0]);
        let Some(value) = state.map(str::trim) else {
            return fallback;
        };

        if let Some(known) = states.iter().copied().find(|known| *known == value) {
            return known;
        }

        match self {
            Self::Preset(_) => fallback,
            Self::Icons(icons) => icons
                .iter()
                .take(LIVING_ICON_MAX_LAYERS)
                .position(|icon| matches_icon_name(icon, value))
                .map_or(fallback, |index| INDEX_STATES[index]),
        }
    }
}

impl From<LivingIconPreset> for LivingIcon {
    fn from(preset: LivingIconPreset) -> Self {
        Self::Preset(preset)
    }
}

// The Dioxus props builder converts directly to the optional field type.
impl From<LivingIconPreset> for Option<LivingIcon> {
    fn from(preset: LivingIconPreset) -> Self {
        Some(LivingIcon::from(preset))
    }
}

impl From<Vec<&'static IconData>> for LivingIcon {
    fn from(icons: Vec<&'static IconData>) -> Self {
        Self::icons(icons)
    }
}

impl<const N: usize> From<[&'static IconData; N]> for LivingIcon {
    fn from(icons: [&'static IconData; N]) -> Self {
        Self::icons(icons)
    }
}

/// Matches `sun`, or `brand:github` for a brand icon.
fn matches_icon_name(icon: &IconData, value: &str) -> bool {
    value == icon.name
        || value
            .split_once(':')
            .is_some_and(|(prefix, name)| prefix == icon.source.as_str() && name == icon.name)
}

/// Clamps progress to `0`–`100`; `None` for a non-finite value, like
/// `resolveLumenLivingIconProgress`.
pub fn living_icon_progress(value: Option<f64>) -> Option<f64> {
    let value = value.filter(|value| value.is_finite())?.clamp(0.0, 100.0);
    // After clamping only `-0` is negative. Rust prints it as `-0`; JavaScript prints `0`.
    Some(if value.is_sign_negative() { 0.0 } else { value })
}

/// The attributes `Icon` adds to a living root, after its own.
pub(super) fn root_attributes(
    living: &LivingIcon,
    state: &'static str,
    progress: Option<f64>,
    paused: bool,
) -> Vec<Attribute> {
    let mut attributes = vec![
        Attribute::new("data-ui-living", living.as_str(), None, false),
        Attribute::new("data-ui-living-state", state, None, false),
    ];
    if let Some(progress) = progress {
        attributes.push(Attribute::new(
            "data-ui-living-progress",
            "determinate",
            None,
            false,
        ));
        attributes.push(Attribute::new(
            "--ui-living-progress",
            progress.to_string(),
            Some("style"),
            false,
        ));
    }
    if paused {
        attributes.push(Attribute::new("data-ui-living-paused", "", None, false));
    }
    attributes
}

/// The layers of a living `Icon`: one span per layer for CSS, or one static SVG on Dioxus Native.
#[component]
pub(super) fn LivingIconLayers(
    layers: Vec<LivingIconLayer>,
    state: &'static str,
    progress: Option<f64>,
) -> Element {
    if use_scripting() == Some(false) {
        let active: Vec<LivingIconLayer> = layers
            .into_iter()
            .filter(|layer| layer.shows_in(state))
            .collect();
        return rsx! { LivingIconStatic { layers: active, progress } };
    }

    let layers = layers
        .into_iter()
        .enumerate()
        .map(|(index, layer)| (format!("{index}-{}", layer.icon.name), layer));

    rsx! {
        for (key, layer) in layers {
            span {
                key: "{key}",
                class: LIVING_ICON_LAYER_CLASS,
                "data-ui-living-enter": layer.enter.as_str(),
                "data-ui-living-layer": layer.states_attribute(),
                "data-ui-living-name": layer.icon.name,
                "data-ui-living-variant": layer.variant.map(LivingIconVariant::as_str),
                "data-ui-living-loop": layer.looping.map(LivingIconLoop::as_str),
                {icon_svg(layer.icon, &icon_svg_class(layer.icon))}
            }
        }
    }
}

/// The circumference of Lucide's `circle` (radius 10), which the meter draws along.
const RING_LENGTH: f64 = 62.832;

/// How much of the ring an indeterminate meter shows on Dioxus Native, where it cannot spin.
const INDETERMINATE_PROGRESS: f64 = 25.0;

/// Presentation attributes that draw one layer's variant without CSS.
fn static_paint(layer: &LivingIconLayer, color: &str, progress: Option<f64>) -> Vec<Attribute> {
    let mut paint = Vec::new();
    let mut set = |name: &'static str, value: String| {
        paint.push(Attribute::new(name, value, None, false));
    };

    if layer.icon.style == IconStyle::Fill || layer.variant == Some(LivingIconVariant::Filled) {
        set("fill", color.to_owned());
    }
    if layer.icon.style == IconStyle::Fill {
        set("stroke", "none".to_owned());
        set("stroke-width", "0".to_owned());
    }

    match layer.variant {
        Some(LivingIconVariant::Inset) => {
            let (width, height) = (f64::from(layer.icon.width), f64::from(layer.icon.height));
            set(
                "transform",
                format!("translate({} {}) scale(0.5)", width / 4.0, height / 4.0),
            );
            // Keeps the stroke as heavy as the full-size layers after scaling.
            set("stroke-width", "3".to_owned());
        }
        Some(LivingIconVariant::Track) => set("stroke-opacity", "0.28".to_owned()),
        Some(LivingIconVariant::Meter) => {
            let filled = progress.unwrap_or(INDETERMINATE_PROGRESS) / 100.0 * RING_LENGTH;
            let (width, height) = (f64::from(layer.icon.width), f64::from(layer.icon.height));
            set(
                "transform",
                format!("rotate(-90 {} {})", width / 2.0, height / 2.0),
            );
            set("stroke-dasharray", format!("{filled:.3} {RING_LENGTH}"));
        }
        Some(LivingIconVariant::Filled) | None => {}
    }

    paint
}

/// One layer's artwork in a `<g>` that carries its paint.
fn static_group(paint: Vec<Attribute>, nodes: &'static [IconNode]) -> Element {
    rsx! {
        g { ..paint,
            for node in nodes {
                {render_node(node)}
            }
        }
    }
}

/// The current state as one static SVG, for Dioxus Native.
#[component]
fn LivingIconStatic(layers: Vec<LivingIconLayer>, progress: Option<f64>) -> Element {
    let foreground = native_foreground();
    let color = foreground.as_deref().unwrap_or("currentColor");
    let Some(first) = layers.first().map(|layer| layer.icon) else {
        return rsx! {};
    };
    let class = icon_svg_class(first);
    let view_box = format!("0 0 {} {}", first.width, first.height);
    // An empty meter would still draw a dot from its round cap.
    let groups = layers
        .into_iter()
        .filter(|layer| {
            layer.variant != Some(LivingIconVariant::Meter)
                || progress.is_none_or(|value| value > 0.0)
        })
        .map(|layer| {
            // Artwork drawn on another grid keeps its own view box inside the shared one.
            let nested = (layer.icon.width != first.width || layer.icon.height != first.height)
                .then(|| format!("0 0 {} {}", layer.icon.width, layer.icon.height));
            (
                static_paint(&layer, color, progress),
                layer.icon.nodes,
                nested,
            )
        })
        .collect::<Vec<_>>();

    rsx! {
        svg {
            "aria-hidden": "true",
            class,
            fill: "none",
            "focusable": "false",
            height: "1em",
            stroke: color,
            stroke_linecap: "round",
            stroke_linejoin: "round",
            stroke_width: "2",
            view_box,
            width: "1em",
            xmlns: "http://www.w3.org/2000/svg",
            for (paint, nodes, nested) in groups {
                if let Some(nested) = nested {
                    svg { height: "100%", view_box: nested, width: "100%",
                        {static_group(paint, nodes)}
                    }
                } else {
                    {static_group(paint, nodes)}
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn presets_match_lumen_core() {
        assert_eq!(
            LivingIconPreset::ALL.map(LivingIconPreset::as_str),
            ["copy", "download", "play", "bookmark", "microphone"]
        );

        for preset in LivingIconPreset::ALL {
            assert_eq!(
                LivingIconPreset::parse(&format!(" {} ", preset.as_str())),
                Some(preset)
            );
            // Every state shows at least one layer, and every layer belongs to a known state.
            for state in preset.states() {
                assert!(preset.layers().iter().any(|layer| layer.shows_in(state)));
            }
            for layer in preset.layers() {
                assert!(layer.states.iter().all(|s| preset.states().contains(s)));
            }
        }
        assert_eq!(LivingIconPreset::parse("custom"), None);
    }

    #[test]
    fn progress_clamps_like_lumen_core() {
        assert_eq!(living_icon_progress(None), None);
        assert_eq!(living_icon_progress(Some(f64::NAN)), None);
        assert_eq!(living_icon_progress(Some(f64::INFINITY)), None);
        assert_eq!(living_icon_progress(Some(-5.0)), Some(0.0));
        assert_eq!(living_icon_progress(Some(140.0)), Some(100.0));
        let printed = |value: f64| {
            living_icon_progress(Some(value))
                .as_ref()
                .map(ToString::to_string)
        };
        assert_eq!(printed(-0.0).as_deref(), Some("0"));
        assert_eq!(printed(12.5).as_deref(), Some("12.5"));
        assert_eq!(printed(50.0).as_deref(), Some("50"));
    }

    #[test]
    fn states_resolve_with_fallbacks() {
        let copy = LivingIcon::from(LivingIconPreset::Copy);
        assert_eq!(copy.resolve_state(None), "idle");
        assert_eq!(copy.resolve_state(Some(" copied ")), "copied");
        assert_eq!(copy.resolve_state(Some("0")), "idle");
        assert_eq!(copy.resolve_state(Some("check")), "idle");

        let theme = LivingIcon::icons([&lucide::SUN, &lucide::MOON]);
        assert_eq!(theme.states(), ["0", "1"]);
        assert_eq!(theme.resolve_state(None), "0");
        assert_eq!(theme.resolve_state(Some("1")), "1");
        assert_eq!(theme.resolve_state(Some("moon")), "1");
        assert_eq!(theme.resolve_state(Some("2")), "0");
        assert_eq!(theme.resolve_state(Some("lucide:moon")), "1");

        let empty = LivingIcon::icons([]);
        assert!(empty.is_empty());
        assert_eq!(empty.resolve_state(Some("1")), "0");
    }

    #[test]
    fn icon_lists_keep_four_layers_and_take_a_transition() {
        let list = LivingIcon::icons([
            &lucide::SUN,
            &lucide::MOON,
            &lucide::STAR,
            &lucide::HEART,
            &lucide::CHECK,
        ]);
        let layers = list.layers(Some(LivingIconTransition::Rotate));
        assert_eq!(layers.len(), LIVING_ICON_MAX_LAYERS);
        assert_eq!(
            layers
                .iter()
                .map(LivingIconLayer::states_attribute)
                .collect::<Vec<_>>(),
            ["0", "1", "2", "3"]
        );
        assert!(
            layers
                .iter()
                .all(|l| l.enter == LivingIconTransition::Rotate)
        );
        assert!(
            list.layers(None)
                .iter()
                .all(|l| l.enter == LivingIconTransition::Scale)
        );
        // Presets ignore the requested transition.
        let play = LivingIcon::from(LivingIconPreset::Play);
        assert!(
            play.layers(Some(LivingIconTransition::Fade))
                .iter()
                .all(|l| l.enter == LivingIconTransition::Rotate)
        );
    }

    #[test]
    fn artwork_lists_each_icon_once() {
        let download = LivingIcon::from(LivingIconPreset::Download);
        let names: Vec<&str> = download.artwork().iter().map(|icon| icon.name).collect();
        assert_eq!(names, ["download", "arrow-down", "circle", "circle-check"]);
    }

    #[cfg(feature = "icon-names")]
    #[test]
    fn parse_reads_presets_and_name_lists_linearly() {
        assert_eq!(
            LivingIcon::parse(" copy "),
            Some(LivingIconPreset::Copy.into())
        );
        assert_eq!(
            LivingIcon::parse("sun, moon"),
            Some(LivingIcon::icons([&lucide::SUN, &lucide::MOON]))
        );
        assert_eq!(LivingIcon::parse("sun not-an-icon moon"), None);
        assert_eq!(LivingIcon::parse(""), None);
        assert_eq!(LivingIcon::parse(" ,, "), None);
        // Only the first four names are read, however long the input.
        let long = "sun ".repeat(100_000);
        assert_eq!(LivingIcon::parse(&long).map(|l| l.states().len()), Some(4));
        let separators = ",".repeat(100_000);
        assert_eq!(LivingIcon::parse(&separators), None);
    }
}
