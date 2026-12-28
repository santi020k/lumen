//! `LumenTextField`, an [`Input`] with a visible label, hint, required mark and inline error,
//! like Lumen's web `TextField` and Compose `LumenTextField`.

use gpui::prelude::FluentBuilder as _;
use gpui::{
    App, ElementId, FontWeight, InteractiveElement as _, IntoElement, MouseButton,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, div, px,
};
use gpui_base::TestSupportExt as _;
use gpui_component::{ActiveTheme as _, live_region::LiveRegion, v_flex};

use super::{Input, non_blank};
use crate::form::field_description;

/// An [`Input`] under a visible label, with an optional hint, a required mark, and the error the
/// form shows for it.
///
/// The label names the field and pressing it moves focus to the text. The error replaces the hint,
/// turns the frame to the danger color in every [`LumenFieldVariant`](super::LumenFieldVariant),
/// and is announced when it appears. Assistive technology reads the error or else the hint, then
/// the required state, as the field group's description.
///
/// ```no_run
/// # use gpui_kit::Entity;
/// # use lumen_gpui::{Input, InputState, LumenFieldVariant, LumenFormState, LumenTextField};
/// # fn field(email: &Entity<InputState>, form: &LumenFormState) -> LumenTextField {
/// LumenTextField::new(
///     "email",
///     "Email",
///     Input::new(email).field_variant(LumenFieldVariant::Filled),
/// )
/// .required(true)
/// .hint("We send the receipt here.")
/// .error(form.field_error("email"))
/// # }
/// ```
#[derive(IntoElement)]
pub struct LumenTextField {
    id: ElementId,
    label: SharedString,
    input: Input,
    hint: Option<SharedString>,
    error: Option<SharedString>,
    required: bool,
    required_label: SharedString,
}

impl LumenTextField {
    /// `input` under the visible `label`, which also names it unless the input has its own
    /// `aria_label`. `id` must be stable and unique among its siblings.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>, input: Input) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            input,
            hint: None,
            error: None,
            required: false,
            required_label: SharedString::from("Required"),
        }
    }

    /// Supporting text under the field, such as the expected format. The error replaces it while
    /// there is one.
    #[must_use]
    pub fn hint(mut self, hint: impl Into<SharedString>) -> Self {
        self.hint = non_blank(hint);
        self
    }

    /// The error to show, usually [`LumenFormState::field_error`](crate::LumenFormState::field_error).
    /// `None` or a blank message shows none.
    #[must_use]
    pub fn error(mut self, message: Option<impl AsRef<str>>) -> Self {
        self.error = message.and_then(|message| non_blank(message.as_ref().to_owned()));
        self
    }

    /// Marks the field as required with an asterisk after the label.
    #[must_use]
    pub const fn required(mut self, required: bool) -> Self {
        self.required = required;
        self
    }

    /// What assistive technology reads for a required field. Defaults to `Required`.
    #[must_use]
    pub fn required_label(mut self, label: impl Into<SharedString>) -> Self {
        self.required_label = label.into();
        self
    }
}

impl RenderOnce for LumenTextField {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let disabled = self.input.disabled;
        let state = self.input.state.clone();
        // The error replaces the hint for assistive technology too, as it does on screen.
        let hint = self.hint.filter(|_| self.error.is_none());
        let description = field_description(
            self.error.as_deref(),
            hint.as_deref(),
            self.required.then_some(&*self.required_label),
        );
        let input = self
            .input
            .labelled(self.label.clone(), self.error.is_some());
        let error_text = self.error.clone().unwrap_or_default();
        // The region stays in the tree without text, so the first error is announced as a change.
        let error = LiveRegion::new("error", error_text);
        let error = if self.error.is_some() {
            error.text_xs().text_color(theme.danger)
        } else {
            error.absolute().size_0().overflow_hidden()
        };

        v_flex()
            .id(self.id)
            .test_support()
            // The input carries the name; naming the group too would read the label twice.
            .role(Role::Group)
            .when_some(description, |field, description| {
                field.aria_description(description)
            })
            .w_full()
            .gap(px(6.))
            .child(
                div()
                    .id("label")
                    .test_support()
                    .flex()
                    .gap(px(2.))
                    .text_sm()
                    .font_weight(FontWeight::MEDIUM)
                    .text_color(theme.foreground)
                    .when(disabled, |label| label.opacity(0.5))
                    .when(!disabled, |label| {
                        label.cursor_pointer().on_mouse_down(
                            MouseButton::Left,
                            move |_, window, cx| {
                                state.update(cx, |state, cx| state.focus(window, cx));
                                window.prevent_default();
                            },
                        )
                    })
                    .child(self.label)
                    .when(self.required, |label| {
                        // The description says "Required", so the mark itself stays visual.
                        label.child(div().text_color(theme.danger).child("*"))
                    }),
            )
            .child(input)
            .when_some(hint, |field, hint| {
                field.child(
                    div()
                        .text_xs()
                        .text_color(theme.muted_foreground)
                        .child(hint),
                )
            })
            .child(error)
    }
}
