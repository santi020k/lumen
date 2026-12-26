//! `LumenTextField`, an [`Input`] with a visible label, hint, required mark and inline error,
//! like `lumen-gpui`'s and Compose's `LumenTextField`.

use gpui::{
    App, ElementId, FontWeight, InteractiveElement as _, IntoElement, MouseButton,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, accesskit::Live, div, prelude::FluentBuilder as _, px,
};

use super::Input;
use super::state::field_description;
use crate::theme::ActiveTheme as _;

/// Drops blank text.
fn non_blank(text: impl Into<SharedString>) -> Option<SharedString> {
    let text = text.into();
    (!text.trim().is_empty()).then_some(text)
}

/// An [`Input`] under a visible label, with an optional hint, a required mark, and the error the
/// form shows for it.
///
/// The label names the field and pressing it moves focus to the text. The error replaces the hint,
/// turns the frame to the danger color in every [`LumenFieldVariant`](super::LumenFieldVariant),
/// and is announced when it appears. Assistive technology reads the error or else the hint, then
/// the required state, as the field's description.
///
/// ```no_run
/// # use gpui::Entity;
/// # use lumen_gpui_ce::{Input, InputState, LumenFieldVariant, LumenFormState, LumenTextField};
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
        let colors = theme.colors;
        let base = theme.typography.font_size_base;
        let disabled = self.input.disabled;
        let state = self.input.state.clone();
        // The error replaces the hint for assistive technology too, as it does on screen.
        let hint = self.hint.filter(|_| self.error.is_none());
        let description = field_description(
            self.error.as_deref(),
            hint.as_deref(),
            self.required.then_some(&*self.required_label),
        )
        .map(SharedString::from);
        let input = self
            .input
            .labelled(self.label.clone(), self.error.is_some(), description);

        div()
            .id(self.id)
            .flex()
            .flex_col()
            .w_full()
            .gap(px(6.))
            .child(
                // The input carries the label as its name, so the visible copy stays out of the
                // accessibility tree instead of being read twice.
                div()
                    .id("label")
                    .aria_hidden()
                    .flex()
                    .gap(px(2.))
                    .text_size(px(base - 1.))
                    .font_weight(FontWeight::MEDIUM)
                    .text_color(colors.ink)
                    .when(disabled, |label| {
                        label.opacity(theme.control.disabled_opacity)
                    })
                    .when(!disabled, |label| {
                        label.cursor_pointer().on_mouse_down(
                            MouseButton::Left,
                            move |_, window, cx| {
                                state.update(cx, |state, cx| state.focus(window, cx));
                            },
                        )
                    })
                    .child(self.label)
                    .when(self.required, |label| {
                        label.child(div().text_color(colors.danger).child("*"))
                    }),
            )
            .child(input)
            .when_some(hint, |field, hint| {
                field.child(
                    div()
                        .id("hint")
                        .aria_hidden()
                        .text_size(px(base - 2.))
                        .text_color(colors.ink_muted)
                        .child(hint),
                )
            })
            .child(
                // The region stays in the tree without text, so the first error is announced as a
                // change. macOS announces the value, and Windows and Linux announce the name.
                div()
                    .id("error")
                    .role(Role::Status)
                    .aria_live(Live::Polite)
                    .map(|region| match self.error {
                        Some(error) => region
                            .aria_label(error.clone())
                            .aria_value(error.clone())
                            .text_size(px(base - 2.))
                            .text_color(colors.danger)
                            .child(div().id("error-text").aria_hidden().child(error)),
                        None => region.absolute().size_0(),
                    }),
            )
    }
}
