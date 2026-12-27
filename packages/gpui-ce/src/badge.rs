//! A small status label.

use gpui::{
    App, ColorExt as _, Hsla, IntoElement, ParentElement as _, RenderOnce, SharedString,
    Styled as _, Window, div, prelude::FluentBuilder as _, px,
};

use crate::icon::LumenIcon;
use crate::theme::ActiveTheme as _;

/// The semantic color of a [`Badge`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum BadgeTone {
    /// No judgment.
    #[default]
    Neutral,
    /// Brand color.
    Brand,
    /// Positive.
    Success,
    /// Needs attention.
    Warning,
    /// Negative.
    Danger,
}

/// A rounded label for a status, such as `Running` or `Approved`. The text carries the meaning;
/// the tone only reinforces it.
///
/// ```no_run
/// use lumen_gpui_ce::{Badge, BadgeTone};
///
/// let badge = Badge::new("Approved").tone(BadgeTone::Success);
/// ```
#[derive(IntoElement)]
pub struct Badge {
    label: SharedString,
    tone: BadgeTone,
    icon: Option<LumenIcon>,
    dot: bool,
}

impl Badge {
    /// A neutral badge showing `label`.
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self {
            label: label.into(),
            tone: BadgeTone::Neutral,
            icon: None,
            dot: false,
        }
    }

    /// The badge's semantic color.
    #[must_use]
    pub const fn tone(mut self, tone: BadgeTone) -> Self {
        self.tone = tone;
        self
    }

    /// Lead with a small status dot in the badge tone. A supplied icon takes priority.
    #[must_use]
    pub const fn dot(mut self, dot: bool) -> Self {
        self.dot = dot;
        self
    }

    /// An icon before the text.
    #[must_use]
    pub fn icon(mut self, icon: LumenIcon) -> Self {
        self.icon = Some(icon);
        self
    }
}

impl RenderOnce for Badge {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let colors = cx.theme().colors;
        let size = px(cx.theme().typography.font_size_base - 2.);
        let tone: Hsla = match self.tone {
            BadgeTone::Brand => colors.brand,
            BadgeTone::Success => colors.success,
            BadgeTone::Warning => colors.warning,
            BadgeTone::Danger => colors.danger,
            _ => colors.ink_soft,
        };

        div()
            .flex()
            .flex_none()
            .items_center()
            .gap_1()
            .px_2()
            .h(px(20.))
            .rounded_full()
            .border_1()
            .border_color(tone.opacity(0.45))
            .bg(tone.opacity(0.1))
            .text_color(tone)
            .text_size(size)
            .font_weight(gpui::FontWeight::MEDIUM)
            .whitespace_nowrap()
            .when(self.dot && self.icon.is_none(), |row| {
                row.child(div().size(px(6.)).flex_none().rounded_full().bg(tone))
            })
            .when_some(self.icon, |this, icon| {
                this.child(icon.size(px(12.)).color(tone))
            })
            .child(self.label)
    }
}
