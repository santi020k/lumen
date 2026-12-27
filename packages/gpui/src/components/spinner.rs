//! `Spinner`, like Lumen's web and Dioxus `Spinner`.

use gpui::{
    AnyElement, App, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Window, div,
};
use gpui_base::TestSupportExt as _;
use gpui_component::spinner::Spinner as KitSpinner;
use gpui_component::{Sizable as _, Size};

use super::ControlSize;

/// An indeterminate loading indicator for a short wait.
///
/// A named spinner is announced as a progress indicator; an unnamed one is decorative, like
/// `resolveLumenLoadingSemantics` on the web.
#[derive(IntoElement)]
pub struct Spinner {
    size: ControlSize,
    label: Option<SharedString>,
}

impl Spinner {
    /// A decorative spinner.
    pub const fn new() -> Self {
        Self {
            size: ControlSize::Default,
            label: None,
        }
    }

    /// The accessible name, such as `Loading branches`.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The spinner's size.
    #[must_use]
    pub const fn size(mut self, size: ControlSize) -> Self {
        self.size = size;
        self
    }
}

impl Default for Spinner {
    fn default() -> Self {
        Self::new()
    }
}

impl RenderOnce for Spinner {
    fn render(self, _window: &mut Window, _cx: &mut App) -> impl IntoElement {
        let size = match self.size {
            ControlSize::Sm => Size::XSmall,
            ControlSize::Lg => Size::Medium,
            ControlSize::Default => Size::Small,
        };
        let spinner = KitSpinner::new().with_size(size);
        let element: AnyElement = match self.label {
            Some(label) => div()
                .id(SharedString::from(format!("spinner-{label}")))
                .test_support()
                .role(Role::ProgressIndicator)
                .aria_label(label)
                .child(spinner)
                .into_any_element(),
            None => spinner.into_any_element(),
        };
        element
    }
}
