use gpui::{
    AnyElement, App, ColorExt as _, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement, RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _,
    Window, accesskit, div, prelude::FluentBuilder as _, px,
};
use lumen_gpui_theme::icons::lucide;

use super::state::StreamMessageStatus;
use crate::icon::LumenIcon;
use crate::spinner::Spinner;
use crate::theme::ActiveTheme as _;

/// An assistant message whose content streams in, with a concise status line, like Lumen's
/// `StreamMessage` on the web.
///
/// The status line is a polite live region, so assistive technology announces changes such as
/// `Writing a reply` becoming `Done` without moving focus.
///
/// ```no_run
/// # use gpui::ParentElement as _;
/// # use lumen_gpui_ce::{StreamMessage, StreamMessageStatus};
/// let reply = "The release branch is green.";
/// let message = StreamMessage::new("reply-7")
///     .status(StreamMessageStatus::Streaming)
///     .status_label("Writing a reply")
///     .child(reply);
/// ```
#[derive(IntoElement)]
pub struct StreamMessage {
    id: ElementId,
    label: SharedString,
    status: StreamMessageStatus,
    status_label: Option<SharedString>,
    actions: Vec<AnyElement>,
    sources: Vec<AnyElement>,
    children: Vec<AnyElement>,
}

impl StreamMessage {
    /// An idle message from `Assistant`.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: SharedString::from("Assistant"),
            status: StreamMessageStatus::Idle,
            status_label: None,
            actions: Vec::new(),
            sources: Vec::new(),
            children: Vec::new(),
        }
    }

    /// Who wrote the message. Defaults to `Assistant`.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// The stream's lifecycle.
    #[must_use]
    pub const fn status(mut self, status: StreamMessageStatus) -> Self {
        self.status = status;
        self
    }

    /// Concise status text, such as `Writing a reply`, shown next to the spinner or error icon.
    #[must_use]
    pub fn status_label(mut self, label: impl Into<SharedString>) -> Self {
        self.status_label = Some(label.into());
        self
    }

    /// Adds a control after the status, such as a copy or retry button.
    #[must_use]
    pub fn action(mut self, action: impl IntoElement) -> Self {
        self.actions.push(action.into_any_element());
        self
    }

    /// Adds a citation after the message.
    #[must_use]
    pub fn source(mut self, source: impl IntoElement) -> Self {
        self.sources.push(source.into_any_element());
        self
    }
}

impl ParentElement for StreamMessage {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for StreamMessage {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let colors = theme.colors;
        let base = theme.typography.font_size_base;
        let status = self.status;
        let status_color = match status {
            StreamMessageStatus::Error => colors.danger,
            _ => colors.ink_muted,
        };
        let status_icon: Option<AnyElement> = match status {
            StreamMessageStatus::Streaming => Some(
                Spinner::new()
                    .size(px(12.))
                    .color(colors.ink_muted)
                    .into_any_element(),
            ),
            StreamMessageStatus::Error => Some(
                LumenIcon::from_svg(&lucide::CIRCLE_EXCLAMATION_POINT)
                    .size(px(12.))
                    .color(colors.danger)
                    .into_any_element(),
            ),
            _ => None,
        };
        let has_footer =
            self.status_label.is_some() || status_icon.is_some() || !self.actions.is_empty();

        div()
            .id(self.id)
            .role(Role::Article)
            .aria_label(self.label.clone())
            .flex()
            .flex_col()
            .w_full()
            .gap_2()
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap_2()
                    .text_size(px(base - 1.))
                    .font_weight(FontWeight::SEMIBOLD)
                    .text_color(colors.ink)
                    .child(
                        div()
                            .flex()
                            .flex_none()
                            .items_center()
                            .justify_center()
                            .size(px(24.))
                            .rounded_full()
                            .bg(colors.brand.opacity(0.12))
                            .child(
                                LumenIcon::from_svg(&lucide::BOT)
                                    .size(px(14.))
                                    .color(colors.brand),
                            ),
                    )
                    .child(self.label),
            )
            .child(div().pl_8().text_color(colors.ink).children(self.children))
            .when(!self.sources.is_empty(), |this| {
                this.child(
                    div()
                        .flex()
                        .flex_wrap()
                        .pl_8()
                        .gap_2()
                        .children(self.sources),
                )
            })
            .when(has_footer, |this| {
                this.child(
                    div()
                        .flex()
                        .items_center()
                        .pl_8()
                        .gap_2()
                        .text_size(px(base - 2.))
                        .text_color(status_color)
                        .child(
                            div()
                                .id("status")
                                .role(Role::Status)
                                .aria_live(accesskit::Live::Polite)
                                .flex()
                                .items_center()
                                .gap_2()
                                .children(status_icon)
                                .children(self.status_label),
                        )
                        .child(div().flex_1())
                        .children(self.actions),
                )
            })
    }
}
