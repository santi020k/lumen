//! A button that opens a list of actions or choices.

use std::rc::Rc;

use gpui_kit::base::{LayoutDirection, LogicalStyledExt as _};
use gpui_kit::component::menu::{DropdownMenu as _, PopupMenuItem};
use gpui_kit::component::{ActiveTheme as _, h_flex};
use gpui_kit::{
    Anchor, App, IntoElement, ParentElement as _, RenderOnce, SharedString, Styled as _, Window,
    div, px,
};

use super::Button;

type Action = Rc<dyn Fn(&mut Window, &mut App)>;

/// An action in a [`DropdownMenu`]. A checked item marks the current choice.
pub struct DropdownMenuItem {
    label: SharedString,
    status: Option<SharedString>,
    checked: bool,
    disabled: bool,
    on_click: Option<Action>,
}

impl DropdownMenuItem {
    /// An enabled item with a visible name.
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self {
            label: label.into(),
            status: None,
            checked: false,
            disabled: false,
            on_click: None,
        }
    }

    /// Adds a trailing detail, also included in the accessible name.
    #[must_use]
    pub fn status(mut self, text: impl Into<SharedString>) -> Self {
        let text = text.into();
        self.status = (!text.trim().is_empty()).then_some(text);
        self
    }

    /// Marks the current choice.
    #[must_use]
    pub const fn checked(mut self, checked: bool) -> Self {
        self.checked = checked;
        self
    }

    /// Keeps the action visible but unavailable.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Runs when the user activates this item by mouse or keyboard.
    #[must_use]
    pub fn on_click(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }

    fn to_kit(&self) -> PopupMenuItem {
        let label = self.label.clone();
        let item = if let Some(status) = self.status.clone() {
            let name = format!("{label}, {status}");
            PopupMenuItem::element(move |_, cx| {
                h_flex()
                    .flex_row_dir(cx)
                    .w_full()
                    .justify_between()
                    .gap_4()
                    .child(label.clone())
                    .child(
                        div()
                            .text_color(cx.theme().muted_foreground)
                            .child(status.clone()),
                    )
            })
            .accessibility_label(name)
        } else {
            PopupMenuItem::new(label)
        };
        let item = item.checked(self.checked).disabled(self.disabled);
        if !self.disabled
            && let Some(handler) = self.on_click.clone()
        {
            item.on_click(move |_, window, cx| handler(window, cx))
        } else {
            item
        }
    }
}

/// A menu anchored to a Lumen [`Button`]. The kit handles keyboard navigation,
/// dismissal and restoring focus to the trigger.
///
/// ```no_run
/// # use lumen_gpui::{Button, DropdownMenu, DropdownMenuItem};
/// let menu = DropdownMenu::new(Button::new("view").label("View"))
///     .aria_label("View mode")
///     .item(DropdownMenuItem::new("List").checked(true))
///     .item(DropdownMenuItem::new("Grid").on_click(|_, _| {}));
/// ```
#[derive(IntoElement)]
pub struct DropdownMenu {
    trigger: Button,
    items: Vec<DropdownMenuItem>,
    aria_label: Option<SharedString>,
    align_end: bool,
    caret: bool,
}

impl DropdownMenu {
    /// Uses the supplied button as the menu trigger.
    pub fn new(trigger: Button) -> Self {
        Self {
            trigger,
            items: Vec::new(),
            aria_label: None,
            align_end: false,
            caret: true,
        }
    }

    /// Adds an action.
    #[must_use]
    pub fn item(mut self, item: DropdownMenuItem) -> Self {
        self.items.push(item);
        self
    }

    /// Adds actions in display order.
    #[must_use]
    pub fn items(mut self, items: impl IntoIterator<Item = DropdownMenuItem>) -> Self {
        self.items.extend(items);
        self
    }

    /// Names the open menu for assistive technology.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = Some(label.into());
        self
    }

    /// Aligns the menu's trailing edge with the trigger, respecting the layout direction.
    #[must_use]
    pub const fn align_end(mut self) -> Self {
        self.align_end = true;
        self
    }

    /// Shows a dropdown indicator on the trigger by default.
    #[must_use]
    pub const fn caret(mut self, show: bool) -> Self {
        self.caret = show;
        self
    }
}

impl RenderOnce for DropdownMenu {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let trigger = if self.items.is_empty() {
            self.trigger.disabled(true)
        } else {
            self.trigger
        };
        let inactive = trigger.inactive();
        let button = trigger.into_kit(cx).dropdown_caret(self.caret);
        if inactive {
            return button.into_any_element();
        }
        let anchor = if self.align_end == LayoutDirection::global(cx).is_rtl() {
            Anchor::TopLeft
        } else {
            Anchor::TopRight
        };
        button
            .dropdown_menu_with_anchor(anchor, move |mut menu, _, _| {
                // The kit caps the menu height against the current window.
                menu = menu.min_w(px(180.)).scrollable(true);
                if let Some(name) = &self.aria_label {
                    menu = menu.accessibility_label(name.clone());
                }
                for item in &self.items {
                    menu = menu.item(item.to_kit());
                }
                menu
            })
            .into_any_element()
    }
}
