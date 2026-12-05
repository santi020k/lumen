use gpui_kit::assets::IconName;
use gpui_kit::component::spinner::Spinner;
use gpui_kit::component::{ActiveTheme as _, Icon, Sizable as _, StyledExt as _, h_flex, v_flex};
use gpui_kit::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement, RenderOnce,
    SharedString, Styled as _, TestSupportExt as _, Window, div, prelude::FluentBuilder as _,
};

use super::state::StreamMessageStatus;

/// An assistant message whose content streams in, with a concise status line, like Lumen's
/// `StreamMessage` on the web.
///
/// Pass the content as children, for example `gpui-component`'s `TextView::markdown` with a
/// stable id so appended text keeps its layout:
///
/// ```no_run
/// # use gpui_kit::ParentElement as _;
/// # use gpui_kit::component::text::TextView;
/// # use lumen_gpui::{StreamMessage, StreamMessageStatus};
/// let reply = "The release branch is green.";
/// let message = StreamMessage::new("reply-7")
///     .status(StreamMessageStatus::Streaming)
///     .status_label("Writing a reply")
///     .child(TextView::markdown("reply-7-text", reply));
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
        let status = self.status;
        let status_color = match status {
            StreamMessageStatus::Error => theme.danger,
            _ => theme.muted_foreground,
        };
        let status_icon: Option<AnyElement> = match status {
            StreamMessageStatus::Streaming => Some(Spinner::new().xsmall().into_any_element()),
            StreamMessageStatus::Error => Some(
                Icon::new(IconName::CircleAlert)
                    .xsmall()
                    .text_color(theme.danger)
                    .into_any_element(),
            ),
            _ => None,
        };
        let has_footer =
            self.status_label.is_some() || status_icon.is_some() || !self.actions.is_empty();

        v_flex()
            .id(self.id)
            .test_support()
            .w_full()
            .gap_2()
            .child(
                h_flex()
                    .gap_2()
                    .text_sm()
                    .font_semibold()
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .justify_center()
                            .size_6()
                            .rounded_full()
                            .bg(theme.primary.opacity(0.12))
                            .child(Icon::new(IconName::Bot).xsmall().text_color(theme.primary)),
                    )
                    .child(self.label),
            )
            .child(div().pl_8().children(self.children))
            .when(!self.sources.is_empty(), |this| {
                this.child(h_flex().pl_8().gap_2().flex_wrap().children(self.sources))
            })
            .when(has_footer, |this| {
                this.child(
                    h_flex()
                        .pl_8()
                        .gap_2()
                        .text_xs()
                        .text_color(status_color)
                        .children(status_icon)
                        .children(self.status_label)
                        .child(div().flex_1())
                        .children(self.actions),
                )
            })
    }
}
