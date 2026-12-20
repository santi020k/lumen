//! `Alert`, like Lumen's web and Dioxus `Alert`.

use gpui_kit::component::{ActiveTheme as _, Icon, Sizable as _, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    AnyElement, App, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _, Window,
    div, px,
};

use super::{ink_soft, mix};

/// Tone of an [`Alert`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum AlertVariant {
    /// Neutral information.
    #[default]
    Default,
    /// Positive outcome.
    Success,
    /// Needs attention.
    Warning,
    /// Error or failure.
    Destructive,
}

/// A status or outcome that stays visible next to the content it affects.
///
/// ```no_run
/// # use lumen_gpui::{Alert, AlertVariant};
/// let alert = Alert::new()
///     .variant(AlertVariant::Destructive)
///     .title("Comparison failed")
///     .description("The dev server did not start.");
/// ```
#[derive(IntoElement)]
pub struct Alert {
    title: Option<SharedString>,
    description: Option<SharedString>,
    icon: Option<Icon>,
    variant: AlertVariant,
    children: Vec<AnyElement>,
}

impl Alert {
    /// An alert with no text yet.
    pub const fn new() -> Self {
        Self {
            title: None,
            description: None,
            icon: None,
            variant: AlertVariant::Default,
            children: Vec::new(),
        }
    }

    /// The heading: what happened.
    #[must_use]
    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }

    /// Details under the heading.
    #[must_use]
    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// A leading icon in the alert's tone.
    #[must_use]
    pub fn icon(mut self, icon: impl Into<Icon>) -> Self {
        self.icon = Some(icon.into());
        self
    }

    /// The tone.
    #[must_use]
    pub const fn variant(mut self, variant: AlertVariant) -> Self {
        self.variant = variant;
        self
    }
}

impl Default for Alert {
    fn default() -> Self {
        Self::new()
    }
}

/// Children follow the description, for lists or actions.
impl ParentElement for Alert {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Alert {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let (background, border, accent) = match self.variant {
            AlertVariant::Default => (theme.popover, theme.border, theme.foreground),
            AlertVariant::Success => (
                theme.success.opacity(0.07),
                theme.success.opacity(0.32),
                mix(theme.success, theme.foreground, 0.7),
            ),
            AlertVariant::Warning => (
                theme.warning.opacity(0.08),
                theme.warning.opacity(0.36),
                mix(theme.warning, theme.foreground, 0.7),
            ),
            AlertVariant::Destructive => (
                theme.danger.opacity(0.07),
                theme.danger.opacity(0.32),
                theme.danger,
            ),
        };
        h_flex()
            .w_full()
            .items_start()
            .gap_3()
            .px(px(14.))
            .py(px(12.))
            .rounded(theme.radius_lg)
            .border_1()
            .border_color(border)
            .bg(background)
            .when_some(self.icon, |this, icon| {
                this.child(icon.small().mt(px(2.)).text_color(accent))
            })
            .child(
                v_flex()
                    .flex_1()
                    .min_w_0()
                    .gap_1()
                    .when_some(self.title, |this, title| {
                        this.child(
                            div()
                                .text_sm()
                                .font_weight(gpui_kit::FontWeight::SEMIBOLD)
                                .text_color(accent)
                                .child(title),
                        )
                    })
                    .when_some(self.description, |this, description| {
                        this.child(
                            div()
                                .text_sm()
                                .text_color(ink_soft(theme))
                                .child(description),
                        )
                    })
                    .children(self.children),
            )
    }
}
