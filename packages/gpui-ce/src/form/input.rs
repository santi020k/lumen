//! `Input`, a single-line text field on `gpui_ce_elements`'s editable text, like `lumen-gpui`'s
//! `Input`.

use gpui::{
    App, AppContext as _, ColorExt as _, Context, Entity, EventEmitter, FocusHandle, Focusable,
    InteractiveElement as _, IntoElement, MouseButton, ParentElement as _, RenderOnce,
    SharedString, StatefulInteractiveElement as _, Styled as _, Subscription, Window, div,
    prelude::FluentBuilder as _, px,
};
use gpui_ce_elements::editable_text::{
    EditableTextState, StringStorage, TextChanged,
    actions::{Enter, Tab},
    text_input,
};
use lumen_gpui_theme::LumenControlShape;

use super::field_frame::{FieldColors, FieldFrame, FieldState, LumenFieldVariant};
use crate::button::focus_ring_in;
use crate::theme::ActiveTheme as _;

/// What an [`InputState`] reports to the view that owns it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum InputEvent {
    /// The text changed.
    Change,
    /// The person pressed Enter, usually to submit the form.
    PressEnter,
}

/// The text, placeholder and focus of one [`Input`]. Keep it in the view and subscribe to its
/// [`InputEvent`]s.
pub struct InputState {
    text: Entity<EditableTextState>,
    placeholder: SharedString,
    _subscription: Subscription,
}

impl EventEmitter<InputEvent> for InputState {}

impl InputState {
    /// An empty field.
    pub fn new(cx: &mut Context<Self>) -> Self {
        let text = cx.new(|cx| EditableTextState::new(StringStorage::default(), cx));
        let subscription = cx.subscribe(&text, |_, _, _: &TextChanged, cx| {
            cx.emit(InputEvent::Change);
            cx.notify();
        });
        Self {
            text,
            placeholder: SharedString::default(),
            _subscription: subscription,
        }
    }

    /// Text shown while the field is empty. It is a hint, not a label: give the field a label too.
    #[must_use]
    pub fn placeholder(mut self, placeholder: impl Into<SharedString>) -> Self {
        self.placeholder = placeholder.into();
        self
    }

    /// The current text.
    pub fn value(&self, cx: &App) -> SharedString {
        SharedString::from(self.text.read(cx).as_str().to_owned())
    }

    /// Replaces the text. Reports [`InputEvent::Change`].
    pub fn set_value(&mut self, value: &str, cx: &mut Context<Self>) {
        self.text.update(cx, |text, cx| text.emplace(value, cx));
        cx.notify();
    }

    /// Moves keyboard focus to the field, for example to the first invalid field after a submit.
    pub fn focus(&self, window: &mut Window, cx: &mut App) {
        window.focus(&self.text.focus_handle(cx), cx);
    }

    /// Whether the field has keyboard focus.
    pub fn is_focused(&self, window: &Window, cx: &App) -> bool {
        self.text.focus_handle(cx).is_focused(window)
    }
}

impl Focusable for InputState {
    fn focus_handle(&self, cx: &App) -> FocusHandle {
        self.text.focus_handle(cx)
    }
}

/// A single-line text field in one of six [`LumenFieldVariant`] looks. Its text lives in an
/// [`InputState`] the view keeps.
///
/// Enter reports [`InputEvent::PressEnter`], Tab and Shift+Tab move focus, and the usual editing
/// keys work once [`init`](crate::init) has installed the key bindings. Give it a visible label with
/// [`LumenTextField`](super::LumenTextField), or at least an [`aria_label`](Self::aria_label).
///
/// ```no_run
/// # use gpui::{AppContext as _, Entity};
/// # use lumen_gpui_ce::{Input, InputState, LumenFieldVariant};
/// # fn build(cx: &mut gpui::App) -> Entity<InputState> {
/// cx.new(|cx| InputState::new(cx).placeholder("Branch or commit"))
/// # }
/// # fn field(state: &Entity<InputState>) -> Input {
/// Input::new(state).field_variant(LumenFieldVariant::Underline).aria_label("Base")
/// # }
/// ```
#[derive(IntoElement)]
pub struct Input {
    pub(super) state: Entity<InputState>,
    variant: LumenFieldVariant,
    invalid: bool,
    pub(super) disabled: bool,
    aria_label: Option<SharedString>,
    description: Option<SharedString>,
}

impl Input {
    /// A field that edits `state`.
    pub fn new(state: &Entity<InputState>) -> Self {
        Self {
            state: state.clone(),
            variant: LumenFieldVariant::Outline,
            invalid: false,
            disabled: false,
            aria_label: None,
            description: None,
        }
    }

    /// How the field draws its frame. [`LumenFieldVariant::Outline`] is the default box.
    #[must_use]
    pub const fn field_variant(mut self, variant: LumenFieldVariant) -> Self {
        self.variant = variant;
        self
    }

    /// Marks the value as invalid. Explain the problem in text next to the field, because the color
    /// is the only sign the field itself gives; [`LumenTextField`](super::LumenTextField) does both.
    #[must_use]
    pub const fn invalid(mut self, invalid: bool) -> Self {
        self.invalid = invalid;
        self
    }

    /// Stops editing and takes the field out of the tab order. The text can still be selected and
    /// copied.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// The accessible name. Prefer a visible label.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = Some(label.into());
        self
    }

    /// Names the field with the visible `label` of a [`LumenTextField`](super::LumenTextField)
    /// unless it already has an `aria_label`, marks it invalid while the field shows an error, and
    /// describes it with the error, hint and required state.
    pub(super) fn labelled(
        mut self,
        label: SharedString,
        invalid: bool,
        description: Option<SharedString>,
    ) -> Self {
        if self.aria_label.is_none() && !label.trim().is_empty() {
            self.aria_label = Some(label);
        }
        self.invalid = self.invalid || invalid;
        self.description = description;
        self
    }
}

impl RenderOnce for Input {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let state = self.state.read(cx);
        let text = state.text.clone();
        let placeholder = state.placeholder.clone();
        let handle = text.focus_handle(cx);
        let theme = cx.theme();
        let colors = theme.colors;
        let base = theme.typography.font_size_base;
        let frame = FieldFrame::new(
            self.variant,
            &FieldColors::from(&colors),
            FieldState {
                focused: handle.is_focused(window),
                invalid: self.invalid,
                disabled: self.disabled,
            },
        );
        let pill = matches!(theme.appearance.control_shape, LumenControlShape::Pill);
        let radius = if frame.square {
            px(0.)
        } else if frame.rounded && !pill {
            // Halfway between the control and card radii; pill controls are already round.
            px(f32::midpoint(theme.radii.md, theme.radii.lg))
        } else {
            theme.control_radius()
        };
        let ring = frame.ring.map(|color| focus_ring_in(theme, color));
        let enter = self.state.clone();
        let focus_target = handle.clone();

        div()
            .id(("lumen-input", self.state.entity_id()))
            // The text element doesn't register a tab stop, so put the field in the tab order here.
            .track_focus(&handle.tab_stop(!self.disabled))
            // A single-line field hands Tab to its parent; move focus on, as every field does.
            .on_action(|_: &Tab, window, cx| window.focus_next(cx))
            .when(!self.disabled, |field| {
                field
                    .on_action(move |_: &Enter, _, cx| {
                        enter.update(cx, |_, cx| cx.emit(InputEvent::PressEnter));
                    })
                    // The text takes its own presses; this covers the padding around it.
                    .on_mouse_down(MouseButton::Left, move |_, window, cx| {
                        window.focus(&focus_target, cx);
                    })
                    .cursor_text()
            })
            .flex()
            .items_center()
            .w_full()
            .border_t(frame.side)
            .border_l(frame.side)
            .border_r(frame.side)
            .border_b(frame.bottom)
            .border_color(frame.edge)
            .rounded(radius)
            .bg(frame.background)
            .px(frame.padding_x)
            .pt(frame.padding_top)
            .pb(frame.padding_bottom)
            .when_some(frame.hover, |field, fill| {
                field.hover(move |style| style.bg(fill))
            })
            .when_some(ring, gpui::Styled::shadow)
            .when(self.disabled, |field| {
                field.opacity(theme.control.disabled_opacity)
            })
            .when_some(frame.well, |field, shade| {
                // Two fading bands along the straight part of the top edge, inside the border,
                // like the web's `inset 0 1px 2px` shadow. They take no pointer events.
                field.relative().child(
                    div()
                        .absolute()
                        .top(px(0.))
                        .left(radius)
                        .right(radius)
                        .child(div().h(px(1.)).bg(shade))
                        .child(div().h(px(1.)).bg(shade.opacity(0.5))),
                )
            })
            .child(
                text_input("text")
                    .state(text.downgrade())
                    .when_some(
                        self.aria_label,
                        gpui::StatefulInteractiveElement::aria_label,
                    )
                    .when_some(self.description, |text, description| {
                        text.aria_description(description)
                    })
                    .aria_disabled(self.disabled)
                    .when(!placeholder.is_empty(), |text| {
                        text.placeholder(placeholder.clone())
                    })
                    .accepts_input(!self.disabled)
                    .placeholder_color(colors.ink_muted)
                    .selection_color(colors.brand.opacity(0.25))
                    .caret_color(colors.brand)
                    .marked_color(colors.brand)
                    .flex_1()
                    .text_color(colors.ink)
                    .text_size(theme.text_size())
                    .font_family(theme.font_family())
                    .line_height(px(base * 1.5)),
            )
    }
}
