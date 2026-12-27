//! `StatusDot`, like Lumen's web and Dioxus `StatusDot`.

use gpui::{
    AnyElement, App, Hsla, InteractiveElement as _, IntoElement, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, px,
};
use gpui_base::TestSupportExt as _;
use gpui_component::{ActiveTheme as _, Theme};

/// Semantic color of a [`StatusDot`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum StatusDotTone {
    /// Brand color.
    Brand,
    /// Inactive or unknown.
    #[default]
    Neutral,
    /// Healthy or online.
    Success,
    /// Degraded or pending.
    Warning,
    /// Error or outage.
    Danger,
    /// Informational, in the theme's info color.
    Info,
}

impl StatusDotTone {
    /// The dot's color in `theme`.
    pub fn color(self, theme: &Theme) -> Hsla {
        match self {
            Self::Brand => theme.primary,
            Self::Neutral => theme.muted_foreground,
            Self::Success => theme.success,
            Self::Warning => theme.warning,
            Self::Danger => theme.danger,
            Self::Info => theme.info,
        }
    }
}

/// A small colored dot for presence and health. Color alone never carries the status: keep
/// visible text nearby, or give it a [`label`](Self::label).
#[derive(IntoElement)]
pub struct StatusDot {
    tone: StatusDotTone,
    label: Option<SharedString>,
}

impl StatusDot {
    /// A dot in `tone`.
    pub const fn new(tone: StatusDotTone) -> Self {
        Self { tone, label: None }
    }

    /// The accessible name, when no nearby text states the status.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }
}

impl RenderOnce for StatusDot {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let dot = div()
            .size(px(8.))
            .flex_none()
            .rounded_full()
            .bg(self.tone.color(cx.theme()));
        let element: AnyElement = match self.label {
            Some(label) => dot
                .id(SharedString::from(format!("status-dot-{label}")))
                .test_support()
                .role(Role::Image)
                .aria_label(label)
                .into_any_element(),
            None => dot.into_any_element(),
        };
        element
    }
}
