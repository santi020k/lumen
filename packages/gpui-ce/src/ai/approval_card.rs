use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, FontWeight, InteractiveElement as _, IntoElement, ParentElement,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div, px,
};
use lumen_gpui_theme::icons::{IconSvg, lucide};

use super::state::{ApprovalCardResponse, ApprovalCardResponseDetail, ApprovalCardStatus};
use crate::badge::{Badge, BadgeTone};
use crate::button::Button;
use crate::icon::LumenIcon;
use crate::theme::ActiveTheme as _;

type ResponseHandler = Rc<dyn Fn(&ApprovalCardResponseDetail, &mut Window, &mut App)>;

/// Asks the person to approve or reject an agent's request, like Lumen's `ApprovalCard` on the
/// web.
///
/// It only emits the decision; the application must still authorize and run the operation, then
/// move the card to [`Approved`](ApprovalCardStatus::Approved) or
/// [`Rejected`](ApprovalCardStatus::Rejected).
///
/// ```no_run
/// # use gpui::{Context, IntoElement, ParentElement as _, Render, Window};
/// # use lumen_gpui_ce::{ApprovalCard, ApprovalCardResponseDetail, ApprovalCardStatus};
/// struct Review {
///     status: ApprovalCardStatus,
/// }
///
/// impl Render for Review {
///     fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
///         ApprovalCard::new("deploy", "Deploy the release branch", "req-42")
///             .status(self.status)
///             .on_response(cx.listener(|review, detail: &ApprovalCardResponseDetail, _, cx| {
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

const fn status_style(status: ApprovalCardStatus) -> (BadgeTone, &'static str, &'static IconSvg) {
    match status {
        ApprovalCardStatus::Approved => (BadgeTone::Success, "Approved", &lucide::CIRCLE_CHECK),
        ApprovalCardStatus::Rejected => (BadgeTone::Danger, "Rejected", &lucide::CIRCLE_X),
        _ => (
            BadgeTone::Warning,
            "Waiting for review",
            &lucide::TRIANGLE_EXCLAMATION_POINT,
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
        ApprovalCardResponse::Approve => button.primary().icon(LumenIcon::from_svg(&lucide::CHECK)),
        ApprovalCardResponse::Reject => button.outline().icon(LumenIcon::from_svg(&lucide::X)),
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
        let colors = theme.colors;
        let (tone, default_label, icon) = status_style(self.status);
        let icon_color = match tone {
            BadgeTone::Success => colors.success,
            BadgeTone::Danger => colors.danger,
            _ => colors.warning,
        };
        let status_label = self
            .status_label
            .unwrap_or_else(|| SharedString::from(default_label));
        let enabled = self.status.is_pending() && !self.disabled;

        div()
            .id(self.id)
            .role(Role::Group)
            .aria_label(self.label.clone())
            .flex()
            .flex_col()
            .w_full()
            .gap_3()
            .p_4()
            .border_1()
            .border_color(colors.line)
            .rounded(theme.card_radius())
            .bg(colors.surface)
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap_2()
                    .child(LumenIcon::from_svg(icon).color(icon_color))
                    .child(
                        div()
                            .flex_1()
                            .font_weight(FontWeight::SEMIBOLD)
                            .text_color(colors.ink)
                            .child(self.label),
                    )
                    .child(Badge::new(status_label).tone(tone)),
            )
            .child(
                div()
                    .text_size(px(theme.typography.font_size_base - 1.))
                    .text_color(colors.ink_soft)
                    .children(self.children),
            )
            .child(
                div()
                    .flex()
                    .items_center()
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
