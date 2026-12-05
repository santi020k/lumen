use std::rc::Rc;

use gpui_kit::assets::IconName;
use gpui_kit::component::button::{Button, ButtonVariants as _};
use gpui_kit::component::{
    ActiveTheme as _, Disableable as _, Icon, Sizable as _, StyledExt as _, h_flex, v_flex,
};
use gpui_kit::{
    AnyElement, App, ElementId, InteractiveElement as _, IntoElement, ParentElement, RenderOnce,
    SharedString, Styled as _, TestSupportExt as _, Window, div,
};

use super::state::{ApprovalCardResponse, ApprovalCardResponseDetail, ApprovalCardStatus};
use super::{StatusTone, status_tag};

type ResponseHandler = Rc<dyn Fn(&ApprovalCardResponseDetail, &mut Window, &mut App)>;

/// Asks the person to approve or reject an agent's request, like Lumen's `ApprovalCard` on the
/// web.
///
/// It only emits the decision; the application must still authorize and run the operation, then
/// move the card to [`Approved`](ApprovalCardStatus::Approved) or
/// [`Rejected`](ApprovalCardStatus::Rejected).
///
/// ```no_run
/// # use gpui_kit::{Context, IntoElement, ParentElement as _, Render, Window};
/// # use lumen_gpui::{ApprovalCard, ApprovalCardStatus};
/// struct Review {
///     status: ApprovalCardStatus,
/// }
///
/// impl Render for Review {
///     fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
///         ApprovalCard::new("deploy", "Deploy the release branch", "req-42")
///             .status(self.status)
///             .on_response(cx.listener(|review, detail: &lumen_gpui::ApprovalCardResponseDetail, _, cx| {
///                 // Authorize and run the operation here, then record the outcome.
///                 review.status = detail.response.resulting_status();
///                 cx.notify();
///             }))
///             .child("The agent wants to push release/v6.0.0 and open the pull request.")
///     }
/// }
/// ```
#[derive(IntoElement)]
pub struct ApprovalCard {
    id: ElementId,
    label: SharedString,
    request_id: SharedString,
    status: ApprovalCardStatus,
    status_label: Option<SharedString>,
    disabled: bool,
    approve_label: SharedString,
    reject_label: SharedString,
    on_response: Option<ResponseHandler>,
    children: Vec<AnyElement>,
}

impl ApprovalCard {
    /// A pending request titled `label`. `request_id` identifies it in the emitted response.
    pub fn new(
        id: impl Into<ElementId>,
        label: impl Into<SharedString>,
        request_id: impl Into<SharedString>,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            request_id: request_id.into(),
            status: ApprovalCardStatus::Pending,
            status_label: None,
            disabled: false,
            approve_label: SharedString::from("Approve"),
            reject_label: SharedString::from("Reject"),
            on_response: None,
            children: Vec::new(),
        }
    }

    /// The request's state. The buttons work only while it is
    /// [`Pending`](ApprovalCardStatus::Pending).
    #[must_use]
    pub const fn status(mut self, status: ApprovalCardStatus) -> Self {
        self.status = status;
        self
    }

    /// The status text, such as `Waiting for review`. Localize it; it defaults to English.
    #[must_use]
    pub fn status_label(mut self, label: impl Into<SharedString>) -> Self {
        self.status_label = Some(label.into());
        self
    }

    /// Disables both buttons, for example while the application checks permissions.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// The approve button's text. Defaults to `Approve`.
    #[must_use]
    pub fn approve_label(mut self, label: impl Into<SharedString>) -> Self {
        self.approve_label = label.into();
        self
    }

    /// The reject button's text. Defaults to `Reject`.
    #[must_use]
    pub fn reject_label(mut self, label: impl Into<SharedString>) -> Self {
        self.reject_label = label.into();
        self
    }

    /// Runs when the person approves or rejects the request.
    #[must_use]
    pub fn on_response(
        mut self,
        handler: impl Fn(&ApprovalCardResponseDetail, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_response = Some(Rc::new(handler));
        self
    }
}

impl ParentElement for ApprovalCard {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

const fn status_style(status: ApprovalCardStatus) -> (StatusTone, &'static str, IconName) {
    match status {
        ApprovalCardStatus::Approved => (StatusTone::Success, "Approved", IconName::CircleCheck),
        ApprovalCardStatus::Rejected => (StatusTone::Danger, "Rejected", IconName::CircleX),
        _ => (
            StatusTone::Warning,
            "Waiting for review",
            IconName::TriangleAlert,
        ),
    }
}

fn response_button(
    label: SharedString,
    response: ApprovalCardResponse,
    request_id: &SharedString,
    enabled: bool,
    handler: Option<&ResponseHandler>,
) -> Button {
    // The card's id scopes these, so every card can reuse them.
    let button = Button::new(response.as_str())
        .small()
        .label(label)
        .disabled(!enabled);

    let button = match response {
        ApprovalCardResponse::Approve => button.primary().icon(IconName::Check),
        ApprovalCardResponse::Reject => button.outline().icon(IconName::Close),
    };

    match handler {
        Some(handler) if enabled => {
            let handler = Rc::clone(handler);
            let detail = ApprovalCardResponseDetail {
                request_id: request_id.to_string(),
                response,
            };
            button.on_click(move |_, window, cx| handler(&detail, window, cx))
        }
        _ => button,
    }
}

impl RenderOnce for ApprovalCard {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let (tone, default_label, icon) = status_style(self.status);
        let icon_color = match tone {
            StatusTone::Success => theme.success,
            StatusTone::Danger => theme.danger,
            _ => theme.warning,
        };
        let status_label = self
            .status_label
            .unwrap_or_else(|| SharedString::from(default_label));
        let enabled = self.status.is_pending() && !self.disabled;

        v_flex()
            .id(self.id)
            .test_support()
            .w_full()
            .gap_3()
            .p_4()
            .border_1()
            .border_color(theme.border)
            .rounded(theme.radius_lg)
            .bg(theme.background)
            .child(
                h_flex()
                    .gap_2()
                    .child(Icon::new(icon).small().text_color(icon_color))
                    .child(div().flex_1().font_semibold().child(self.label))
                    .child(status_tag(tone, status_label)),
            )
            .child(
                div()
                    .text_sm()
                    .text_color(theme.muted_foreground)
                    .children(self.children),
            )
            .child(
                h_flex()
                    .gap_2()
                    .child(response_button(
                        self.approve_label,
                        ApprovalCardResponse::Approve,
                        &self.request_id,
                        enabled,
                        self.on_response.as_ref(),
                    ))
                    .child(response_button(
                        self.reject_label,
                        ApprovalCardResponse::Reject,
                        &self.request_id,
                        enabled,
                        self.on_response.as_ref(),
                    )),
            )
    }
}
