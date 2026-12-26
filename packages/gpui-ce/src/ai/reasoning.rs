use std::rc::Rc;

use gpui::{
    AnyElement, App, ElementId, IntoElement, ParentElement, RenderOnce, SharedString, Styled as _,
    Window, div, prelude::FluentBuilder as _, px,
};
use lumen_gpui_theme::icons::lucide;

use super::reveal;
use super::state::{ReasoningDisclosure, StreamMessageStatus};
use crate::button::Button;
use crate::icon::LumenIcon;
use crate::theme::ActiveTheme as _;

type ToggleHandler = Rc<dyn Fn(&bool, &mut Window, &mut App)>;

/// A disclosure for a model's reasoning that opens while it streams and closes once when it
/// finishes, like Lumen's `Reasoning` on the web.
///
/// Opening fades the content in. Closing removes it at once, so it can't be pressed, focused or
/// read while hidden, and opening again soon after continues the fade from where it was instead
/// of starting over. With `App::reduce_motion` the content appears without motion.
///
/// The application keeps a [`ReasoningDisclosure`] in its view, calls
/// [`ReasoningDisclosure::set_status`] as the stream progresses, and toggles it from
/// [`on_toggle`](Self::on_toggle):
///
/// ```no_run
/// # use gpui::{Context, IntoElement, ParentElement as _, Render, Window};
/// # use lumen_gpui_ce::{Reasoning, ReasoningDisclosure};
/// struct Chat {
///     reasoning: ReasoningDisclosure,
/// }
///
/// impl Render for Chat {
///     fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
///         Reasoning::new("reasoning", "Thinking…")
///             .disclosure(&self.reasoning)
///             .on_toggle(cx.listener(|chat, _open: &bool, _, cx| {
///                 chat.reasoning.toggle();
///                 cx.notify();
///             }))
///             .child("Comparing the two migration plans.")
///     }
/// }
/// ```
#[derive(IntoElement)]
pub struct Reasoning {
    id: ElementId,
    label: SharedString,
    status: StreamMessageStatus,
    open: bool,
    on_toggle: Option<ToggleHandler>,
    children: Vec<AnyElement>,
}

impl Reasoning {
    /// A closed, idle disclosure. `label` is the summary, such as `Thinking…` or
    /// `Thought for 12 seconds`; localize it in the application.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            status: StreamMessageStatus::Idle,
            open: false,
            on_toggle: None,
            children: Vec::new(),
        }
    }

    /// The stream's lifecycle. A spinner shows while it is [`Streaming`](StreamMessageStatus::Streaming).
    #[must_use]
    pub const fn status(mut self, status: StreamMessageStatus) -> Self {
        self.status = status;
        self
    }

    /// Whether the reasoning is shown.
    #[must_use]
    pub const fn open(mut self, open: bool) -> Self {
        self.open = open;
        self
    }

    /// Takes the status and open state from a [`ReasoningDisclosure`].
    #[must_use]
    pub const fn disclosure(self, disclosure: &ReasoningDisclosure) -> Self {
        self.status(disclosure.status()).open(disclosure.is_open())
    }

    /// Runs when the person opens or closes the disclosure, with the state it asks for.
    #[must_use]
    pub fn on_toggle(mut self, handler: impl Fn(&bool, &mut Window, &mut App) + 'static) -> Self {
        self.on_toggle = Some(Rc::new(handler));
        self
    }
}

impl ParentElement for Reasoning {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Reasoning {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let open = self.open;
        let shown = reveal::shown(&self.id, open, window, cx);
        let colors = cx.theme().colors;
        let chevron = if open {
            &lucide::CHEVRON_DOWN
        } else {
            &lucide::CHEVRON_RIGHT
        };
        let on_toggle = self.on_toggle;
        let streaming = self.status.is_streaming();

        // A streaming disclosure stays operable, so the spinner sits beside the chevron instead
        // of replacing it as a loading button would.
        let header = Button::new(self.id)
            .ghost()
            .small()
            .icon(LumenIcon::from_svg(chevron))
            .label(self.label)
            .expanded(open)
            .text_color(colors.ink_muted)
            .on_click(move |_, window, cx| {
                if let Some(handler) = &on_toggle {
                    handler(&!open, window, cx);
                }
            });

        div()
            .flex()
            .flex_col()
            .items_start()
            .gap_1()
            .child(
                div()
                    .flex()
                    .items_center()
                    .gap_1()
                    .child(header)
                    .when(streaming, |this| {
                        this.child(crate::Spinner::new().size(px(14.)).color(colors.ink_muted))
                    }),
            )
            .when(open || shown.visible(), |this| {
                this.child(shown.body(open, || {
                    div()
                        .ml(px(16.))
                        .pl_3()
                        .border_l_1()
                        .border_color(colors.line)
                        .text_size(px(cx.theme().typography.font_size_base - 1.))
                        .text_color(colors.ink_soft)
                        .children(self.children)
                }))
            })
    }
}
