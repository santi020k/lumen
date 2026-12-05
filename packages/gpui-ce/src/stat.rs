//! A labeled metric with an optional trend, like Lumen's `Stat` on the web.

use gpui::{
    AnyElement, App, ColorExt as _, FontWeight, Hsla, IntoElement, ParentElement, RenderOnce,
    SharedString, Styled as _, Window, div, prelude::FluentBuilder as _, px,
};

use crate::icon::LumenIcon;
use crate::theme::ActiveTheme as _;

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
/// # use lumen_gpui_ce::{Stat, StatTrendTone};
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
    icon: Option<LumenIcon>,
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
    pub fn icon(mut self, icon: LumenIcon) -> Self {
        self.icon = Some(icon);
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
        let colors = theme.colors;
        let base = theme.typography.font_size_base;
        let tone_color: Option<Hsla> = match self.tone {
            StatTone::Success => Some(colors.success),
            StatTone::Warning => Some(colors.warning),
            StatTone::Danger => Some(colors.danger),
            StatTone::Brand => Some(colors.brand),
            _ => None,
        };
        let trend_color = |tone: StatTrendTone| match tone {
            StatTrendTone::Success => colors.success,
            StatTrendTone::Warning => colors.warning,
            StatTrendTone::Danger => colors.danger,
            _ => colors.ink_muted,
        };
        let (background, border) = match self.variant {
            StatVariant::Accent => (
                Some(colors.brand.opacity(0.08)),
                Some(colors.brand.opacity(0.3)),
            ),
            StatVariant::Bare => (None, None),
            _ => (Some(colors.surface), Some(colors.line)),
        };

        div()
            .flex()
            .flex_col()
            .gap_1()
            .when_some(background, |this, background| {
                this.p_4().rounded(theme.card_radius()).bg(background)
            })
            .when_some(border, |this, border| this.border_1().border_color(border))
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap_2()
                    .text_size(px(base - 1.))
                    .text_color(colors.ink_soft)
                    .when_some(self.icon, |this, icon| {
                        this.child(
                            icon.size(px(14.))
                                .color(tone_color.unwrap_or(colors.ink_muted)),
                        )
                    })
                    .child(self.label),
            )
            .child(
                div()
                    .flex()
                    .items_baseline()
                    .gap_2()
                    .child(
                        div()
                            .text_size(px(base * 1.75))
                            .font_weight(FontWeight::SEMIBOLD)
                            .text_color(tone_color.unwrap_or(colors.ink))
                            .child(self.value),
                    )
                    .when_some(self.trend, |this, (delta, tone)| {
                        this.child(
                            div()
                                .text_size(px(base - 1.))
                                .font_weight(FontWeight::MEDIUM)
                                .text_color(trend_color(tone))
                                .child(delta),
                        )
                    }),
            )
            .when_some(self.description, |this, description| {
                this.child(
                    div()
                        .text_size(px(base - 2.))
                        .text_color(colors.ink_muted)
                        .child(description),
                )
            })
            .children(self.children)
    }
}
