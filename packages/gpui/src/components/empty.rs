//! `Empty`, like Lumen's web and Dioxus `Empty`.

use gpui_kit::component::{ActiveTheme as _, Icon, Sizable as _, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    AnyElement, App, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _, Window,
    div, px,
};

use super::{ink_soft, mix};

/// Spacing of an [`Empty`] state.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum EmptyVariant {
    /// Default spacing.
    #[default]
    Default,
    /// Tighter spacing for panels and lists.
    Compact,
}

/// Explains why a list or panel has nothing to show, and what to do next.
///
/// ```no_run
/// # use lumen_gpui::Empty;
/// let empty = Empty::new()
///     .title("Nothing to compare yet")
///     .description("Pick a base and a head, then compare.");
/// ```
#[derive(IntoElement)]
pub struct Empty {
    title: Option<SharedString>,
    description: Option<SharedString>,
    icon: Option<Icon>,
    variant: EmptyVariant,
    actions: Vec<AnyElement>,
}

impl Empty {
    /// An empty state with no text yet.
    pub const fn new() -> Self {
        Self {
            title: None,
            description: None,
            icon: None,
            variant: EmptyVariant::Default,
            actions: Vec::new(),
        }
    }

    /// The heading: what is empty.
    #[must_use]
    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }

    /// Why it is empty, or what fills it.
    #[must_use]
    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// An icon above the heading.
    #[must_use]
    pub fn icon(mut self, icon: impl Into<Icon>) -> Self {
        self.icon = Some(icon.into());
        self
    }

    /// The spacing.
    #[must_use]
    pub const fn variant(mut self, variant: EmptyVariant) -> Self {
        self.variant = variant;
        self
    }
}

impl Default for Empty {
    fn default() -> Self {
        Self::new()
    }
}

/// Children are the next actions, usually buttons, shown in a row under the text.
impl ParentElement for Empty {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.actions.extend(elements);
    }
}

impl RenderOnce for Empty {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let compact = self.variant == EmptyVariant::Compact;
        v_flex()
            .w_full()
            .items_center()
            .text_center()
            .gap(if compact { px(6.) } else { px(12.) })
            .p(if compact { px(12.) } else { px(32.) })
            .rounded(if compact {
                theme.radius
            } else {
                theme.radius_lg
            })
            .border_1()
            .border_dashed()
            .border_color(mix(theme.muted_foreground, theme.border, 0.35))
            .bg(theme.muted.opacity(0.55))
            .text_color(ink_soft(theme))
            .when_some(self.icon, |this, icon| {
                this.child(icon.large().text_color(theme.muted_foreground))
            })
            .child(
                v_flex()
                    .items_center()
                    .gap(px(4.))
                    .when_some(self.title, |this, title| {
                        this.child(
                            div()
                                .text_color(theme.foreground)
                                .font_weight(gpui_kit::FontWeight::SEMIBOLD)
                                .child(title),
                        )
                    })
                    .when_some(self.description, |this, description| {
                        this.child(
                            div()
                                .max_w(px(520.))
                                .text_sm()
                                .text_color(theme.muted_foreground)
                                .child(description),
                        )
                    }),
            )
            .when(!self.actions.is_empty(), |this| {
                this.child(
                    h_flex()
                        .gap_2()
                        .flex_wrap()
                        .justify_center()
                        .children(self.actions),
                )
            })
    }
}
