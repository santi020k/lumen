//! `Input`, like Lumen's web and Dioxus `Input`, around `gpui-kit`'s text editing.

use gpui_kit::component::input::Input as KitInput;
use gpui_kit::component::{ActiveTheme as _, Sizable as _};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    AnyElement, App, Entity, InteractiveElement as _, IntoElement, ParentElement as _, Pixels,
    RenderOnce, SharedString, Styled, Window, div, px,
};

pub use gpui_kit::component::input::{InputEvent, InputState};

use super::field_frame::{
    FieldColors, FieldEdge, FieldFrame, FieldState, LumenFieldVariant, soft_radius,
};
use super::{ControlSize, non_blank};

/// Width of the kit's focus ring.
const RING: Pixels = px(3.);
/// Border under an inset field's well.
const WELL_BORDER: Pixels = px(1.);

/// A single-line text field. Its text, placeholder and selection live in an [`InputState`]
/// the view keeps; subscribe to it for [`InputEvent`]s.
///
/// ```no_run
/// # use gpui_kit::{AppContext as _, Context, Entity, Window};
/// # use lumen_gpui::{ControlSize, Input, InputState};
/// # fn build(window: &mut Window, cx: &mut gpui_kit::App) -> Entity<InputState> {
/// cx.new(|cx| InputState::new(window, cx).placeholder("Branch or commit"))
/// # }
/// # fn field(state: &Entity<InputState>) -> Input {
/// Input::new(state).visual_size(ControlSize::Sm).aria_label("Base")
/// # }
/// ```
///
/// Join related fields in one frame with [`LumenFieldSet`](super::LumenFieldSet).
#[derive(IntoElement)]
pub struct Input {
    pub(super) state: Entity<InputState>,
    pub(super) size: ControlSize,
    pub(super) disabled: bool,
    pub(super) invalid: bool,
    variant: LumenFieldVariant,
    in_field_set: bool,
    aria_label: Option<SharedString>,
    prefix: Option<AnyElement>,
}

impl Input {
    /// A field that edits `state`.
    pub fn new(state: &Entity<InputState>) -> Self {
        Self {
            state: state.clone(),
            size: ControlSize::Default,
            disabled: false,
            invalid: false,
            variant: LumenFieldVariant::Outline,
            in_field_set: false,
            aria_label: None,
            prefix: None,
        }
    }

    /// The control height.
    #[must_use]
    pub const fn visual_size(mut self, size: ControlSize) -> Self {
        self.size = size;
        self
    }

    /// Disables editing.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// How the field draws its frame. [`LumenFieldVariant::Outline`] is the default box.
    #[must_use]
    pub const fn field_variant(mut self, variant: LumenFieldVariant) -> Self {
        self.variant = variant;
        self
    }

    /// Marks the value as invalid. Explain the problem in text next to the field, because the color
    /// is the only sign the field itself gives.
    #[must_use]
    pub const fn invalid(mut self, invalid: bool) -> Self {
        self.invalid = invalid;
        self
    }

    /// The accessible name. Prefer a visible label next to the field.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = Some(label.into());
        self
    }

    /// Content inside the field before the text, such as an icon or a short label.
    #[must_use]
    pub fn prefix(mut self, prefix: impl IntoElement) -> Self {
        self.prefix = Some(prefix.into_any_element());
        self
    }

    /// Leaves the frame to a [`LumenFieldSet`](super::LumenFieldSet) cell with this visible `label`.
    pub(super) fn in_field_set(mut self, label: SharedString) -> Self {
        self.in_field_set = true;
        self.aria_label = self.aria_label.or_else(|| non_blank(label));
        self
    }

    /// Names the field with the visible `label` of a [`LumenTextField`](super::LumenTextField),
    /// unless it already has an `aria_label`, and marks it invalid while the field shows an error.
    pub(super) fn labelled(mut self, label: SharedString, invalid: bool) -> Self {
        self.aria_label = self.aria_label.or_else(|| non_blank(label));
        self.invalid = self.invalid || invalid;
        self
    }

    /// The focus and validation this field shows now.
    pub(super) fn field_state(&self, window: &Window, cx: &App) -> FieldState {
        FieldState {
            focused: self.state.read(cx).has_selection_focus(window, cx),
            invalid: self.invalid,
            disabled: self.disabled,
        }
    }
}

impl RenderOnce for Input {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let state = self.field_state(window, cx);
        let has_prefix = self.prefix.is_some();
        let mut input = KitInput::new(&self.state)
            .with_size(self.size.kit())
            .disabled(self.disabled);
        if let Some(label) = self.aria_label {
            input = input.aria_label(label);
        }
        if let Some(prefix) = self.prefix {
            input = input.prefix(prefix);
        }
        if self.in_field_set {
            return input.appearance(false).into_any_element();
        }
        if self.variant == LumenFieldVariant::Outline && !self.invalid {
            return input.into_any_element();
        }

        let theme = cx.theme();
        let colors = FieldColors::from(theme);
        let frame = FieldFrame::new(self.variant, &colors, state, self.size.kit());
        let underlined = self.variant == LumenFieldVariant::Underline;
        let radius = if underlined {
            px(0.)
        } else if frame.rounded {
            soft_radius(theme)
        } else {
            theme.radius
        };
        let input = input
            .rounded(radius)
            .px(frame.padding_x)
            .pt(frame.padding_top)
            .pb(frame.padding_bottom)
            .when_some(frame.background, Styled::bg)
            .when(frame.dimmed, |input| input.opacity(0.5))
            // An underlined prefix starts at the line's edge, so the text keeps clear of it.
            .when(underlined && has_prefix, |input| input.gap(px(12.)));
        let mut ring = None;
        let mut well_top = WELL_BORDER;
        let input = match frame.edge {
            FieldEdge::Kit => input,
            FieldEdge::Rest { color } => input.border_color(color),
            FieldEdge::Danger { ring: ringed } => {
                // The kit's focus border would replace the danger color.
                let input = input.focus_bordered(false).border_color(colors.danger);
                if ringed && !theme.focus_ring {
                    // Without rings in the theme, a thicker border marks focus.
                    well_top = WELL_BORDER * 2.;
                    input.border_2().px(frame.padding_x - px(1.))
                } else {
                    ring = ringed.then_some(colors.danger.opacity(0.5));
                    input
                }
            }
            FieldEdge::Line { color, width } => {
                input.bordered(false).border_b(width).border_color(color)
            }
            FieldEdge::Hidden => input.bordered(false),
        };

        div()
            .relative()
            .w_full()
            .rounded(radius)
            .when_some(frame.underlay, Styled::bg)
            .when_some(frame.hover, |field, fill| {
                field.hover(move |style| style.bg(fill))
            })
            .child(input)
            .when_some(frame.well, |field, shade| {
                // Two fading bands along the straight part of the top edge, inside the border,
                // like the web's `inset 0 1px 2px` shadow. They take no pointer events.
                field.child(
                    div()
                        .absolute()
                        .top(well_top)
                        .left(radius)
                        .right(radius)
                        .child(div().h(px(1.)).bg(shade))
                        .child(div().h(px(1.)).bg(shade.opacity(0.5))),
                )
            })
            .when_some(ring, |field, color| {
                // Outside the border, where the kit draws its own focus ring.
                field.child(
                    div()
                        .absolute()
                        .inset(-RING)
                        .border(RING)
                        .border_color(color)
                        .rounded(radius + RING),
                )
            })
            .into_any_element()
    }
}
