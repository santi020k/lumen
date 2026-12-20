//! `Switch`, like Lumen's web and Dioxus `Switch`.

use std::rc::Rc;

use gpui_kit::component::switch::Switch as KitSwitch;
use gpui_kit::component::{Disableable as _, Sizable as _};
use gpui_kit::{App, ElementId, IntoElement, RenderOnce, SharedString, Window};

use super::ControlSize;

type ChangeHandler = Rc<dyn Fn(&bool, &mut Window, &mut App)>;

/// An on/off switch for a setting that takes effect at once.
///
/// ```no_run
/// # use lumen_gpui::Switch;
/// let follow = Switch::new("follow").label("Compare again on save").checked(true);
/// ```
#[derive(IntoElement)]
pub struct Switch {
    id: ElementId,
    checked: bool,
    disabled: bool,
    label: Option<SharedString>,
    aria_label: Option<SharedString>,
    tooltip: Option<SharedString>,
    size: ControlSize,
    on_change: Option<ChangeHandler>,
}

impl Switch {
    /// A switch with a stable `id`, off.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            checked: false,
            disabled: false,
            label: None,
            aria_label: None,
            tooltip: None,
            size: ControlSize::Default,
            on_change: None,
        }
    }

    /// Whether the switch is on. The app owns the state; see [`on_change`](Self::on_change).
    #[must_use]
    pub const fn checked(mut self, checked: bool) -> Self {
        self.checked = checked;
        self
    }

    /// Disables the switch.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// The visible label beside the switch, which also names it.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The accessible name, when there is no visible label.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = Some(label.into());
        self
    }

    /// Text shown on hover and focus.
    #[must_use]
    pub fn tooltip(mut self, tooltip: impl Into<SharedString>) -> Self {
        self.tooltip = Some(tooltip.into());
        self
    }

    /// The control size.
    #[must_use]
    pub const fn size(mut self, size: ControlSize) -> Self {
        self.size = size;
        self
    }

    /// Called with the new state when the person turns the switch on or off.
    #[must_use]
    pub fn on_change(mut self, handler: impl Fn(&bool, &mut Window, &mut App) + 'static) -> Self {
        self.on_change = Some(Rc::new(handler));
        self
    }
}

impl RenderOnce for Switch {
    fn render(self, _window: &mut Window, _cx: &mut App) -> impl IntoElement {
        let mut switch = KitSwitch::new(self.id)
            .checked(self.checked)
            .disabled(self.disabled)
            .with_size(self.size.kit());
        if let Some(label) = self.label {
            switch = switch.label(label);
        }
        if let Some(label) = self.aria_label {
            switch = switch.accessibility_label(label);
        }
        if let Some(tooltip) = self.tooltip {
            switch = switch.tooltip(tooltip);
        }
        if let Some(handler) = self.on_change {
            switch = switch.on_change(move |checked, window, cx| handler(checked, window, cx));
        }
        switch
    }
}
