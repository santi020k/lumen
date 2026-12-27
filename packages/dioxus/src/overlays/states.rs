//! Static feedback states: `Callout`, `Empty`, `ErrorState`, `StatusDot`, and `Skeleton`.

use dioxus::prelude::*;

use super::shared::has_content;
use crate::class::{Glass, compose};
use crate::icons::{icon_svg, icon_svg_class, lucide};
use crate::navigation::ButtonLink;
use crate::navigation::util::resolve_safe_href;

/// Props for [`Callout`].
#[derive(Props, Clone, PartialEq)]
pub struct CalloutProps {
    /// Optional emphasized label shown above the content.
    #[props(into)]
    pub label: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<aside>` or global attribute.
    #[props(extends = GlobalAttributes, extends = aside)]
    pub attributes: Vec<Attribute>,
    /// Callout content.
    pub children: Element,
}

/// A highlighted note set apart from the surrounding content.
#[component]
pub fn Callout(props: CalloutProps) -> Element {
    let class = compose([Some("ui-callout"), props.class.as_deref()]);
    let label = props.label.filter(|label| !label.is_empty());

    rsx! {
        aside { class, ..props.attributes,
            if let Some(label) = label {
                p { class: "ui-callout__label", {label} }
                div { class: "ui-callout__content", {props.children} }
            } else {
                {props.children}
            }
        }
    }
}

/// Spacing of an [`Empty`] state.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum EmptyVariant {
    /// Default spacing.
    #[default]
    Default,
    /// Tighter spacing for panels and table bodies.
    Compact,
}

impl EmptyVariant {
    /// The `data-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Compact => "compact",
        }
    }
}

/// Props for [`Empty`].
#[derive(Props, Clone, PartialEq)]
pub struct EmptyProps {
    /// Spacing.
    #[props(default)]
    pub variant: EmptyVariant,
    /// Glass intensity. Needs a renderer with `backdrop-filter` support.
    #[props(default, into)]
    pub glass: Glass,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<section>` or global attribute.
    #[props(extends = GlobalAttributes, extends = section)]
    pub attributes: Vec<Attribute>,
    /// Heading, description, and actions.
    pub children: Element,
}

/// An empty state for lists, searches, and panels with nothing to show yet.
#[component]
pub fn Empty(props: EmptyProps) -> Element {
    let glass = props.glass.class("ui-empty");
    let class = compose([
        Some("ui-empty"),
        (props.variant == EmptyVariant::Compact).then_some("ui-empty--compact"),
        glass.as_deref(),
        props.class.as_deref(),
    ]);

    rsx! {
        section {
            class,
            "data-variant": props.variant.as_str(),
            ..props.attributes,
            {props.children}
        }
    }
}

/// The kind of failure an [`ErrorState`] reports.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ErrorStateKind {
    /// A generic error.
    #[default]
    Error,
    /// The app or a service is offline.
    Offline,
    /// The requested page does not exist. Supplies a default title, description and icon.
    NotFound,
}

impl ErrorStateKind {
    /// The class suffix and `data-kind` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Error => "error",
            Self::Offline => "offline",
            Self::NotFound => "not-found",
        }
    }
}

/// Title of a [`ErrorStateKind::NotFound`] state without its own, as in the web adapters.
const ERROR_STATE_NOT_FOUND_TITLE: &str = "Page not found";
/// Description of a [`ErrorStateKind::NotFound`] state without its own.
const ERROR_STATE_NOT_FOUND_DESCRIPTION: &str = "This page does not exist or has moved.";
/// Text of the home link when `home_href` is set without `home_label`.
const ERROR_STATE_HOME_LABEL: &str = "Go to the home page";

/// Layout of an [`ErrorState`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ErrorStateLayout {
    /// Small inline layout with a small illustration.
    Compact,
    /// The default section layout.
    #[default]
    Default,
    /// A roomy whole-page layout.
    Page,
}

impl ErrorStateLayout {
    /// The class suffix and `data-layout` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Compact => "compact",
            Self::Default => "default",
            Self::Page => "page",
        }
    }
}

/// How an [`ErrorState`] is announced to assistive technology.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ErrorStateAnnounce {
    /// Not announced; the state is read in document order.
    #[default]
    Off,
    /// Announced politely as a `status`.
    Polite,
    /// Announced immediately as an `alert`.
    Assertive,
}

/// Props for [`ErrorState`].
#[derive(Props, Clone, PartialEq)]
pub struct ErrorStateProps {
    /// The heading, and the accessible name of the section. Required unless `kind` is
    /// [`ErrorStateKind::NotFound`], which defaults a blank title to "Page not found".
    #[props(default, into)]
    pub title: String,
    /// Supporting sentence under the title. A not-found state defaults to "This page does not
    /// exist or has moved."; pass `""` for none.
    #[props(into)]
    pub description: Option<String>,
    /// Kind of failure. Picks the default artwork; `NotFound` also supplies default copy.
    #[props(default)]
    pub kind: ErrorStateKind,
    /// Adds a link home before `actions`, for example on a not-found page. Unsafe URLs add
    /// nothing.
    #[props(into)]
    pub home_href: Option<String>,
    /// Text of the home link. Defaults to "Go to the home page".
    #[props(into)]
    pub home_label: Option<String>,
    /// Layout and illustration size.
    #[props(default)]
    pub layout: ErrorStateLayout,
    /// Live-region announcement.
    #[props(default)]
    pub announce: ErrorStateAnnounce,
    /// Heading level of the title, clamped to 1-6. Defaults to 2.
    #[props(default = 2)]
    pub heading_level: u8,
    /// Section id. When set, the title gets the id `{id}-title` and labels the section.
    #[props(into)]
    pub id: Option<String>,
    /// A support reference, such as a request id.
    #[props(into)]
    pub reference: Option<String>,
    /// Label before the reference.
    #[props(default = "Reference".to_string(), into)]
    pub reference_label: String,
    /// Actions, usually buttons, under the content.
    pub actions: Option<Element>,
    /// Custom artwork in place of the default illustration.
    pub graphic: Option<Element>,
    /// Hides the illustration.
    #[props(default)]
    pub hide_graphic: bool,
    /// Overrides the live-region politeness.
    #[props(into)]
    pub aria_live: Option<String>,
    /// Overrides the section role.
    #[props(into)]
    pub role: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<section>` or global attribute.
    #[props(extends = GlobalAttributes, extends = section)]
    pub attributes: Vec<Attribute>,
    /// Extra details under the description.
    pub children: Element,
}

fn error_state_announcement(
    announce: ErrorStateAnnounce,
    aria_live: Option<String>,
    role: Option<String>,
) -> (Option<String>, Option<String>) {
    match announce {
        ErrorStateAnnounce::Assertive => (
            Some(aria_live.unwrap_or_else(|| "assertive".to_string())),
            Some(role.unwrap_or_else(|| "alert".to_string())),
        ),
        ErrorStateAnnounce::Polite => (
            Some(aria_live.unwrap_or_else(|| "polite".to_string())),
            Some(role.unwrap_or_else(|| "status".to_string())),
        ),
        ErrorStateAnnounce::Off => (aria_live, role),
    }
}

/// The not-found artwork: a catalog icon on a wash, as lumen-react draws it.
fn error_icon() -> Element {
    rsx! {
        span { class: "ui-error-state__icon", "data-slot": "error-state-icon",
            {icon_svg(&lucide::FILE_QUESTION_MARK, &icon_svg_class(&lucide::FILE_QUESTION_MARK))}
        }
    }
}

/// An illustration from Lumen's shared artwork, as `Illustration` renders it in lumen-react.
fn error_illustration(kind: ErrorStateKind, small: bool) -> Element {
    let class = format!(
        "ui-illustration ui-illustration--{} ui-illustration--auto ui-illustration--{}",
        kind.as_str(),
        if small { "sm" } else { "md" }
    );

    let artwork = match kind {
        ErrorStateKind::Error => rsx! {
            circle { cx: "60", cy: "60", r: "28" }
            line { x1: "49", x2: "71", y1: "49", y2: "71" }
            line { x1: "71", x2: "49", y1: "49", y2: "71" }
        },
        ErrorStateKind::Offline => rsx! {
            rect { height: "35", rx: "18", width: "72", x: "24", y: "45" }
            line { x1: "30", x2: "90", y1: "30", y2: "90" }
        },
        ErrorStateKind::NotFound => return error_icon(),
    };

    rsx! {
        span { aria_hidden: "true", class,
            svg { "aria-hidden": "true", fill: "none", "viewBox": "0 0 120 120",
                circle { class: "ui-illustration__wash", cx: "60", cy: "60", r: "48" }
                {artwork}
            }
        }
    }
}

fn error_title(level: u8, id: Option<String>, title: String) -> Element {
    match level.clamp(1, 6) {
        1 => {
            rsx! { h1 { class: "ui-error-state__title", "data-slot": "error-state-title", id, {title} } }
        }
        2 => {
            rsx! { h2 { class: "ui-error-state__title", "data-slot": "error-state-title", id, {title} } }
        }
        3 => {
            rsx! { h3 { class: "ui-error-state__title", "data-slot": "error-state-title", id, {title} } }
        }
        4 => {
            rsx! { h4 { class: "ui-error-state__title", "data-slot": "error-state-title", id, {title} } }
        }
        5 => {
            rsx! { h5 { class: "ui-error-state__title", "data-slot": "error-state-title", id, {title} } }
        }
        _ => {
            rsx! { h6 { class: "ui-error-state__title", "data-slot": "error-state-title", id, {title} } }
        }
    }
}

/// A recoverable failure: an illustration, a titled explanation, an optional reference, and
/// recovery actions.
#[component]
pub fn ErrorState(props: ErrorStateProps) -> Element {
    let kind = props.kind.as_str();
    let layout = props.layout.as_str();
    let kind_class = format!("ui-error-state--{kind}");
    let layout_class = format!("ui-error-state--{layout}");
    let class = compose([
        Some("ui-error-state"),
        Some(kind_class.as_str()),
        Some(layout_class.as_str()),
        props.class.as_deref(),
    ]);
    let id = props.id.filter(|value| !value.is_empty());
    let title_id = id.as_ref().map(|value| format!("{value}-title"));
    let (aria_live, role) = error_state_announcement(props.announce, props.aria_live, props.role);
    let not_found = props.kind == ErrorStateKind::NotFound;
    let resolved_title = if not_found && props.title.trim().is_empty() {
        ERROR_STATE_NOT_FOUND_TITLE.to_string()
    } else {
        props.title.clone()
    };
    let description = match props.description {
        None if not_found => Some(ERROR_STATE_NOT_FOUND_DESCRIPTION.to_string()),
        Some(value) if not_found => Some(value).filter(|value| !value.trim().is_empty()),
        value => value.filter(|value| !value.is_empty()),
    };
    let home = props
        .home_href
        .as_deref()
        .and_then(resolve_safe_href)
        .map(|href| {
            let label = props
                .home_label
                .clone()
                .filter(|value| !value.trim().is_empty())
                .unwrap_or_else(|| ERROR_STATE_HOME_LABEL.to_string());

            (href, label)
        });
    let actions = props.actions.filter(has_content);
    let reference = props.reference.filter(|value| !value.is_empty());
    let graphic = if props.hide_graphic {
        None
    } else {
        Some(props.graphic.unwrap_or_else(|| {
            error_illustration(props.kind, props.layout == ErrorStateLayout::Compact)
        }))
    };
    let show_details = has_content(&props.children);
    let title = error_title(
        props.heading_level,
        title_id.clone(),
        resolved_title.clone(),
    );
    let aria_label = title_id.is_none().then_some(resolved_title);

    rsx! {
        section {
            aria_label,
            aria_labelledby: title_id,
            aria_live,
            class,
            "data-kind": kind,
            "data-layout": layout,
            "data-ui-error-state": "true",
            id,
            role,
            ..props.attributes,
            if let Some(graphic) = graphic {
                div {
                    aria_hidden: "true",
                    class: "ui-error-state__graphic",
                    "data-slot": "error-state-graphic",
                    {graphic}
                }
            }
            div { class: "ui-error-state__content", "data-slot": "error-state-content",
                {title}
                if let Some(description) = description {
                    p { class: "ui-error-state__description", "data-slot": "error-state-description", {description} }
                }
                if show_details {
                    div { class: "ui-error-state__details", "data-slot": "error-state-details", {props.children} }
                }
                if let Some(reference) = reference {
                    p { class: "ui-error-state__reference", "data-slot": "error-state-reference",
                        span { "{props.reference_label}:" }
                        " "
                        code { {reference} }
                    }
                }
            }
            if home.is_some() || actions.is_some() {
                div { class: "ui-error-state__actions", "data-slot": "error-state-actions",
                    if let Some((home_href, home_label)) = home {
                        ButtonLink { href: home_href, {home_label} }
                    }
                    {actions}
                }
            }
        }
    }
}

/// Semantic color of a [`StatusDot`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum StatusDotTone {
    /// Brand color.
    Brand,
    /// Follows the surrounding text or `Badge` variant.
    #[default]
    Current,
    /// Error or outage.
    Danger,
    /// Inactive or unknown.
    Neutral,
    /// Healthy or online.
    Success,
    /// Degraded or pending.
    Warning,
}

impl StatusDotTone {
    /// The class suffix and `data-tone` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Brand => "brand",
            Self::Current => "current",
            Self::Danger => "danger",
            Self::Neutral => "neutral",
            Self::Success => "success",
            Self::Warning => "warning",
        }
    }
}

/// Props for [`StatusDot`].
#[derive(Props, Clone, PartialEq)]
pub struct StatusDotProps {
    /// Accessible name. Omit it when nearby text already states the status.
    #[props(into)]
    pub label: Option<String>,
    /// Animates a soft ring around the dot. Suppressed when the user prefers reduced motion.
    #[props(default)]
    pub pulse: bool,
    /// Semantic color.
    #[props(default)]
    pub tone: StatusDotTone,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// A small colored dot for presence and health. Decorative unless it has a `label`.
#[component]
pub fn StatusDot(props: StatusDotProps) -> Element {
    let label = props
        .label
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty());
    let tone = (props.tone != StatusDotTone::Current)
        .then(|| format!("ui-status-dot--{}", props.tone.as_str()));
    let class = compose([
        Some("ui-status-dot"),
        tone.as_deref(),
        props.pulse.then_some("ui-status-dot--pulse"),
        props.class.as_deref(),
    ]);
    let named = label.is_some();

    rsx! {
        span {
            aria_hidden: (!named).then_some("true"),
            aria_label: label,
            class,
            "data-tone": props.tone.as_str(),
            role: named.then_some("img"),
            ..props.attributes,
        }
    }
}

/// Shape of a [`Skeleton`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum SkeletonShape {
    /// A rounded block.
    #[default]
    Rectangle,
    /// A text line.
    Text,
    /// A circle, for avatars.
    Circle,
}

impl SkeletonShape {
    fn class(self) -> Option<&'static str> {
        match self {
            Self::Rectangle => None,
            Self::Text => Some("ui-skeleton--text"),
            Self::Circle => Some("ui-skeleton--circle"),
        }
    }
}

/// Fill pattern of a [`Skeleton`], independent of shape and animation.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum SkeletonPattern {
    /// Inherit the theme fill, solid except in Dots.
    #[default]
    Theme,
    /// A continuous fill.
    Solid,
    /// A stationary grid of dots.
    Dots,
}

/// Loading animation of a [`Skeleton`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum SkeletonAnimation {
    /// A sweeping highlight.
    #[default]
    Shimmer,
    /// A fading pulse.
    Pulse,
    /// No animation.
    None,
}

/// A [`Skeleton`] width or height: pixels, or a CSS length such as `0.75rem` or `60%`.
///
/// Numbers and strings convert into it, so props accept `width: 48` or `width: "60%"`.
#[derive(Clone, Debug, Default, PartialEq)]
#[non_exhaustive]
pub enum SkeletonSize {
    /// No size; the stylesheet default applies.
    #[default]
    Auto,
    /// A length in pixels. Negative and non-finite values are ignored.
    Pixels(f64),
    /// A CSS length, percentage, or math expression. Unsafe values are ignored.
    Css(String),
}

impl From<f64> for SkeletonSize {
    fn from(value: f64) -> Self {
        Self::Pixels(value)
    }
}

impl From<i32> for SkeletonSize {
    fn from(value: i32) -> Self {
        Self::Pixels(f64::from(value))
    }
}

impl From<u32> for SkeletonSize {
    fn from(value: u32) -> Self {
        Self::Pixels(f64::from(value))
    }
}

impl From<&str> for SkeletonSize {
    fn from(value: &str) -> Self {
        Self::Css(value.to_string())
    }
}

impl From<String> for SkeletonSize {
    fn from(value: String) -> Self {
        Self::Css(value)
    }
}

const SKELETON_SIZE_MAX_LENGTH: usize = 64;

fn pixel_size(value: f64) -> Option<String> {
    (value.is_finite() && value >= 0.0).then(|| format!("{value}px"))
}

fn is_safe_size_character(character: char) -> bool {
    character.is_ascii_alphanumeric() || "%.+-*/(), _".contains(character)
}

fn is_identifier_character(character: char) -> bool {
    character.is_ascii_alphanumeric() || character == '_' || character == '-'
}

/// Whether the text calls `url(…)`, found with one linear scan.
fn has_css_url_call(size: &str) -> bool {
    let lower: Vec<char> = size.to_lowercase().chars().collect();
    let mut index = 0;

    while index + 3 <= lower.len() {
        let is_url = lower[index] == 'u' && lower[index + 1] == 'r' && lower[index + 2] == 'l';
        let boundary = index == 0 || !is_identifier_character(lower[index - 1]);

        if is_url && boundary {
            let mut cursor = index + 3;

            while cursor < lower.len() && lower[cursor] == ' ' {
                cursor += 1;
            }

            if cursor < lower.len() && lower[cursor] == '(' {
                return true;
            }
        }

        index += 1;
    }

    false
}

fn is_safe_size_expression(size: &str) -> bool {
    if size.is_empty() || size.chars().count() > SKELETON_SIZE_MAX_LENGTH {
        return false;
    }

    if size.contains("/*") || size.contains("*/") || has_css_url_call(size) {
        return false;
    }

    size.chars().all(is_safe_size_character)
}

impl SkeletonSize {
    /// The CSS length, or `None` when the value is not safe to put in a style attribute.
    ///
    /// Follows `resolveLumenSkeletonSize` in lumen-core: numbers become pixels, numeric strings
    /// become pixels, and other strings may only use ASCII letters, digits, and math characters.
    pub fn resolve(&self) -> Option<String> {
        match self {
            Self::Auto => None,
            Self::Pixels(value) => pixel_size(*value),
            Self::Css(value) => {
                let size = value.trim();

                if !is_safe_size_expression(size) {
                    return None;
                }

                match size.parse::<f64>() {
                    Ok(number) if number.is_finite() => pixel_size(number),
                    _ => Some(size.to_string()),
                }
            }
        }
    }
}

/// Props for [`Skeleton`].
#[derive(Props, Clone, PartialEq)]
pub struct SkeletonProps {
    /// Shape.
    #[props(default)]
    pub shape: SkeletonShape,
    /// Fill pattern.
    #[props(default)]
    pub pattern: SkeletonPattern,
    /// Loading animation.
    #[props(default)]
    pub animation: SkeletonAnimation,
    /// Width, such as `120`, `"60%"`, or `"12rem"`.
    #[props(default, into)]
    pub width: SkeletonSize,
    /// Height, such as `48` or `"0.75rem"`.
    #[props(default, into)]
    pub height: SkeletonSize,
    /// Accessible name. A named skeleton becomes a `status` region.
    #[props(into)]
    pub aria_label: Option<String>,
    /// Id of the element that names the skeleton.
    #[props(into)]
    pub aria_labelledby: Option<String>,
    /// Overrides the computed `aria-hidden`.
    pub aria_hidden: Option<bool>,
    /// Overrides the computed role.
    #[props(into)]
    pub role: Option<String>,
    /// Set when the skeleton wraps the real content: `Some(false)` hides the content and sizes the
    /// placeholder from it, and `Some(true)` crossfades the content in. `None` is a plain placeholder.
    #[props(default)]
    pub loaded: Option<bool>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The content the skeleton stands in for, used with `loaded`.
    pub children: Element,
}

fn has_name(value: Option<&String>) -> bool {
    value.is_some_and(|text| !text.trim().is_empty())
}

/// A placeholder block shown while content loads. Decorative unless named. With `loaded`, it
/// wraps the content and crossfades to it, like lumen-react's `loaded`; a loaded skeleton is plain
/// content, neither hidden nor a status region.
#[component]
pub fn Skeleton(props: SkeletonProps) -> Element {
    let named = has_name(props.aria_label.as_ref()) || has_name(props.aria_labelledby.as_ref());
    let state = props
        .loaded
        .map(|loaded| if loaded { "loaded" } else { "loading" });
    let placeholder = props.loaded != Some(true);
    let aria_hidden = match props.aria_hidden {
        Some(hidden) => Some(hidden.to_string()),
        None => (placeholder && !named).then(|| "true".to_string()),
    };
    let role = props
        .role
        .or_else(|| (placeholder && named).then(|| "status".to_string()));
    let class = compose([
        Some("ui-skeleton"),
        props.shape.class(),
        (props.pattern == SkeletonPattern::Dots).then_some("ui-skeleton--dots"),
        (props.pattern == SkeletonPattern::Solid).then_some("ui-skeleton--solid"),
        (props.animation == SkeletonAnimation::Pulse).then_some("ui-skeleton--pulse"),
        (props.animation == SkeletonAnimation::None).then_some("ui-skeleton--static"),
        props.class.as_deref(),
    ]);
    let height = props.height.resolve();
    let width = props.width.resolve();
    let mut declarations = Vec::new();

    if let Some(height) = height {
        declarations.push(format!("--ui-skeleton-height:{height}"));
    }

    if let Some(width) = width {
        declarations.push(format!("--ui-skeleton-width:{width}"));
    }

    let style = (!declarations.is_empty()).then(|| declarations.join(";"));

    rsx! {
        div {
            aria_hidden,
            aria_label: props.aria_label,
            aria_labelledby: props.aria_labelledby,
            class,
            "data-state": state,
            role,
            style,
            ..props.attributes,
            {props.children}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{ErrorStateAnnounce, SkeletonSize, error_state_announcement};

    #[test]
    fn skeleton_sizes_follow_lumen_core() {
        assert_eq!(SkeletonSize::from(48).resolve().as_deref(), Some("48px"));
        assert_eq!(SkeletonSize::from(4.5).resolve().as_deref(), Some("4.5px"));
        assert_eq!(SkeletonSize::from(-1).resolve(), None);
        assert_eq!(SkeletonSize::from(f64::NAN).resolve(), None);
        assert_eq!(SkeletonSize::from("60%").resolve().as_deref(), Some("60%"));
        assert_eq!(
            SkeletonSize::from(" 12 ").resolve().as_deref(),
            Some("12px")
        );
        assert_eq!(
            SkeletonSize::from("calc(100% - 2rem)").resolve().as_deref(),
            Some("calc(100% - 2rem)")
        );
        assert_eq!(
            SkeletonSize::from("var(--gap)").resolve().as_deref(),
            Some("var(--gap)")
        );
        assert_eq!(SkeletonSize::from("").resolve(), None);
        assert_eq!(SkeletonSize::from("1rem; color: red").resolve(), None);
        assert_eq!(SkeletonSize::from("url(x)").resolve(), None);
        assert_eq!(SkeletonSize::from("URL (x)").resolve(), None);
        assert_eq!(SkeletonSize::from("1rem /* x */").resolve(), None);
        assert_eq!(
            SkeletonSize::from("curl(1)").resolve().as_deref(),
            Some("curl(1)")
        );
        assert_eq!(SkeletonSize::Auto.resolve(), None);
    }

    #[test]
    fn skeleton_sizes_reject_long_input_quickly() {
        let long = "1".repeat(100_000);
        assert_eq!(SkeletonSize::Css(long).resolve(), None);
        let urls = "url ".repeat(16);
        assert_eq!(
            SkeletonSize::Css(urls).resolve().as_deref(),
            Some("url url url url url url url url url url url url url url url url")
        );
    }

    #[test]
    fn error_state_announcements_keep_overrides() {
        assert_eq!(
            error_state_announcement(ErrorStateAnnounce::Assertive, None, None),
            (Some("assertive".into()), Some("alert".into()))
        );
        assert_eq!(
            error_state_announcement(ErrorStateAnnounce::Polite, Some("off".into()), None),
            (Some("off".into()), Some("status".into()))
        );
        assert_eq!(
            error_state_announcement(ErrorStateAnnounce::Off, None, None),
            (None, None)
        );
    }
}
