//! A labeled metric with an optional trend, like Lumen's `Stat` on the web.

use gpui_kit::component::{ActiveTheme as _, Icon, Sizable as _, StyledExt as _, h_flex, v_flex};
use gpui_kit::{
    AnyElement, App, Hsla, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _,
    Window, div, prelude::FluentBuilder as _,
};

/// Surface treatment of a [`Stat`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum StatVariant {
    /// Bordered surface.
    #[default]
    Default,
    /// Brand-tinted surface.
    Accent,
    /// No surface; keeps the layout.
    Bare,
}

/// Semantic tone that colors a [`Stat`]'s value and icon.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum StatTone {
    /// No tone.
    #[default]
    Default,
    /// Positive.
    Success,
    /// Needs attention.
    Warning,
    /// Negative.
    Danger,
    /// Brand color.
    Brand,
}

/// Semantic tone of a [`Stat`]'s trend.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum StatTrendTone {
    /// Unchanged or not judged.
    #[default]
    Neutral,
    /// Positive change.
    Success,
    /// Change that needs attention.
    Warning,
    /// Negative change.
    Danger,
}

/// A metric: label, value, and optional description, trend, and icon.
///
/// ```no_run
/// # use lumen_gpui::{Stat, StatTrendTone};
/// let stat = Stat::new("Pass rate", "98.4%")
///     .description("Last 7 days")
///     .trend("+2.1%", StatTrendTone::Success);
/// ```
#[derive(IntoElement)]
pub struct Stat {
    label: SharedString,
    value: SharedString,
    description: Option<SharedString>,
    trend: Option<(SharedString, StatTrendTone)>,
    icon: Option<Icon>,
    tone: StatTone,
    variant: StatVariant,
    children: Vec<AnyElement>,
}

impl Stat {
    /// A metric named `label` showing `value`.
    pub fn new(label: impl Into<SharedString>, value: impl Into<SharedString>) -> Self {
        Self {
            label: label.into(),
            value: value.into(),
            description: None,
            trend: None,
            icon: None,
            tone: StatTone::Default,
            variant: StatVariant::Default,
            children: Vec::new(),
        }
    }

    /// Supporting text under the value, such as the period it covers.
    #[must_use]
    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// A change, such as `+8%`, with its tone. The text carries the meaning; color only adds to it.
    #[must_use]
    pub fn trend(mut self, delta: impl Into<SharedString>, tone: StatTrendTone) -> Self {
        self.trend = Some((delta.into(), tone));
        self
    }

    /// An icon next to the label.
    #[must_use]
    pub fn icon(mut self, icon: impl Into<Icon>) -> Self {
        self.icon = Some(icon.into());
        self
    }

    /// Colors the value and icon.
    #[must_use]
    pub const fn tone(mut self, tone: StatTone) -> Self {
        self.tone = tone;
        self
    }

    /// The surface treatment.
    #[must_use]
    pub const fn variant(mut self, variant: StatVariant) -> Self {
        self.variant = variant;
        self
    }
}

impl ParentElement for Stat {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Stat {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let tone_color: Option<Hsla> = match self.tone {
            StatTone::Success => Some(theme.success),
            StatTone::Warning => Some(theme.warning),
            StatTone::Danger => Some(theme.danger),
            StatTone::Brand => Some(theme.primary),
            _ => None,
        };
        let trend_color = |tone: StatTrendTone| match tone {
            StatTrendTone::Success => theme.success,
            StatTrendTone::Warning => theme.warning,
            StatTrendTone::Danger => theme.danger,
            _ => theme.muted_foreground,
        };
        let (background, border) = match self.variant {
            StatVariant::Accent => (
                Some(theme.primary.opacity(0.08)),
                Some(theme.primary.opacity(0.3)),
            ),
            StatVariant::Bare => (None, None),
            _ => (Some(theme.background), Some(theme.border)),
        };

        v_flex()
            .gap_1()
            .when_some(background, |this, background| {
                this.p_4().rounded(theme.radius_lg).bg(background)
            })
            .when_some(border, |this, border| this.border_1().border_color(border))
            .child(
                h_flex()
                    .gap_2()
                    .text_sm()
                    .text_color(theme.muted_foreground)
                    .when_some(self.icon, |this, icon| {
                        this.child(
                            icon.small()
                                .text_color(tone_color.unwrap_or(theme.muted_foreground)),
                        )
                    })
                    .child(self.label),
            )
            .child(
                h_flex()
                    .gap_2()
                    .items_baseline()
                    .child(
                        div()
                            .text_2xl()
                            .font_semibold()
                            .text_color(tone_color.unwrap_or(theme.foreground))
                            .child(self.value),
                    )
                    .when_some(self.trend, |this, (delta, tone)| {
                        this.child(
                            div()
                                .text_sm()
                                .font_medium()
                                .text_color(trend_color(tone))
                                .child(delta),
                        )
                    }),
            )
            .when_some(self.description, |this, description| {
                this.child(
                    div()
                        .text_xs()
                        .text_color(theme.muted_foreground)
                        .child(description),
                )
            })
            .children(self.children)
    }
}
