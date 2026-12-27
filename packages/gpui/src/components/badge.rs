//! `Badge`, like Lumen's web and Dioxus `Badge`.

use gpui_kit::base::LogicalStyledExt as _;
use gpui_kit::component::{ActiveTheme as _, Theme, h_flex};
use gpui_kit::{
    App, Hsla, IntoElement, ParentElement as _, RenderOnce, SharedString, Styled as _, Window, div,
    px,
};

use super::{ink_soft, mix};

/// Tone of a [`Badge`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum BadgeVariant {
    /// Brand tone.
    #[default]
    Default,
    /// Quiet filled tone.
    Secondary,
    /// Bordered tone.
    Outline,
    /// Positive status.
    Success,
    /// Cautionary status.
    Warning,
    /// Error or destructive status.
    Destructive,
    /// Neutral information in a soft brand tone.
    Info,
}

impl BadgeVariant {
    /// Background, border and text colors, as in Lumen's `ui-badge` styles.
    pub(crate) fn colors(self, theme: &Theme) -> (Hsla, Hsla, Hsla) {
        let clear = theme.transparent;
        match self {
            Self::Default => (theme.primary, clear, theme.primary_foreground),
            Self::Secondary => (theme.muted, theme.border, ink_soft(theme)),
            Self::Outline => (clear, theme.border, ink_soft(theme)),
            Self::Destructive => (
                theme.danger.opacity(0.1),
                theme.danger.opacity(0.32),
                theme.danger,
            ),
            Self::Success => (
                theme.success.opacity(0.1),
                theme.success.opacity(0.32),
                mix(theme.success, theme.foreground, 0.65),
            ),
            Self::Warning => (
                theme.warning.opacity(0.12),
                theme.warning.opacity(0.36),
                theme.foreground,
            ),
            Self::Info => (
                theme.info.opacity(0.1),
                theme.info.opacity(0.3),
                mix(theme.info, theme.foreground, 0.7),
            ),
        }
    }
}

/// A compact status or classification label.
///
/// ```no_run
/// # use lumen_gpui::{Badge, BadgeVariant};
/// let badge = Badge::new("Changed").variant(BadgeVariant::Warning).dot(true);
/// ```
#[derive(IntoElement)]
pub struct Badge {
    label: SharedString,
    variant: BadgeVariant,
    dot: bool,
}

impl Badge {
    /// A badge reading `label`.
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self {
            label: label.into(),
            variant: BadgeVariant::Default,
            dot: false,
        }
    }

    /// The tone.
    #[must_use]
    pub const fn variant(mut self, variant: BadgeVariant) -> Self {
        self.variant = variant;
        self
    }

    /// Leads the label with a status dot in the badge's tone.
    #[must_use]
    pub const fn dot(mut self, dot: bool) -> Self {
        self.dot = dot;
        self
    }
}

impl RenderOnce for Badge {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let (background, border, color) = self.variant.colors(cx.theme());
        // The status dot leads the label in the reading direction.
        h_flex()
            .flex_row_dir(cx)
            .flex_none()
            .gap(px(5.))
            .h(px(20.))
            .px(px(8.))
            .rounded_full()
            .border_1()
            .border_color(border)
            .bg(background)
            .text_color(color)
            .text_xs()
            .font_weight(gpui_kit::FontWeight(650.))
            .line_height(px(12.))
            .whitespace_nowrap()
            .children(
                self.dot
                    .then(|| div().size(px(6.)).flex_none().rounded_full().bg(color)),
            )
            .child(self.label)
    }
}
