//! `Input`, like Lumen's web and Dioxus `Input`, around `gpui-kit`'s text editing.

use gpui_kit::component::Sizable as _;
use gpui_kit::component::input::Input as KitInput;
use gpui_kit::{AnyElement, App, Entity, IntoElement, RenderOnce, SharedString, Window};

pub use gpui_kit::component::input::{InputEvent, InputState};

use super::ControlSize;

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
#[derive(IntoElement)]
pub struct Input {
    state: Entity<InputState>,
    size: ControlSize,
    disabled: bool,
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
}

impl RenderOnce for Input {
    fn render(self, _window: &mut Window, _cx: &mut App) -> impl IntoElement {
        let mut input = KitInput::new(&self.state)
            .with_size(self.size.kit())
            .disabled(self.disabled);
        if let Some(label) = self.aria_label {
            input = input.aria_label(label);
        }
        if let Some(prefix) = self.prefix {
            input = input.prefix(prefix);
        }
        input
    }
}
