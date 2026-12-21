//! `Segmented`, like Lumen's web and Dioxus `Segmented`.

use std::rc::Rc;

use gpui_kit::base::{LogicalStyledExt as _, Radio, RadioGroup};
use gpui_kit::component::ActiveTheme as _;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    App, Axis, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce,
    SharedString, StatefulInteractiveElement, Styled as _, Window, px,
};

use super::{
    Button, ButtonSize, ButtonVariant, ControlSize, DropdownMenu, DropdownMenuItem, ink_soft,
};

/// One choice of a [`Segmented`] control, like Lumen's `SelectOption`.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct SelectOption {
    /// The value the option reports.
    pub value: SharedString,
    /// The visible label.
    pub label: SharedString,
    /// Whether the option is unavailable.
    pub disabled: bool,
}

impl SelectOption {
    /// An enabled option with a separate value and label.
    pub fn new(value: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            value: value.into(),
            label: label.into(),
            disabled: false,
        }
    }

    /// Makes the option unavailable.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }
}

type ChangeHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;

/// A small set of mutually exclusive values, such as view modes.
///
/// Pass the selected [`value`](Self::value) and update it from
/// [`on_value_change`](Self::on_value_change). Tab enters the group once. Arrow keys move
/// between enabled options. Each option uses its value as its element ID inside the group.
///
/// ```no_run
/// # use lumen_gpui::{Segmented, SelectOption};
/// let modes = Segmented::new("mode")
///     .aria_label("Compare mode")
///     .option(SelectOption::new("side", "Side by side"))
///     .option(SelectOption::new("slider", "Slider"))
///     .value("side");
/// ```
#[derive(IntoElement)]
pub struct Segmented {
    id: ElementId,
    options: Vec<SelectOption>,
    value: Option<SharedString>,
    size: ControlSize,
    compact: bool,
    aria_label: Option<SharedString>,
    on_value_change: Option<ChangeHandler>,
}

impl Segmented {
    /// A control with a stable `id` and no options yet.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            options: Vec::new(),
            value: None,
            size: ControlSize::Default,
            compact: false,
            aria_label: None,
            on_value_change: None,
        }
    }

    /// Adds a choice.
    #[must_use]
    pub fn option(mut self, option: SelectOption) -> Self {
        self.options.push(option);
        self
    }

    /// Adds choices, in order.
    #[must_use]
    pub fn options(mut self, options: impl IntoIterator<Item = SelectOption>) -> Self {
        self.options.extend(options);
        self
    }

    /// The selected value.
    #[must_use]
    pub fn value(mut self, value: impl Into<SharedString>) -> Self {
        self.value = Some(value.into());
        self
    }

    /// The control size.
    #[must_use]
    pub const fn size(mut self, size: ControlSize) -> Self {
        self.size = size;
        self
    }

    /// Uses a menu in a narrow toolbar. The parent decides when to switch layouts.
    #[must_use]
    pub const fn compact(mut self, compact: bool) -> Self {
        self.compact = compact;
        self
    }

    /// Names the group for assistive technology.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = Some(label.into());
        self
    }

    /// Called with the value the person selects, when it differs from the current one.
    #[must_use]
    pub fn on_value_change(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }

    fn into_menu(self) -> DropdownMenu {
        let size = match self.size {
            ControlSize::Default => ButtonSize::Default,
            ControlSize::Sm => ButtonSize::Sm,
            ControlSize::Lg => ButtonSize::Lg,
        };
        let selected = self
            .options
            .iter()
            .find(|option| Some(&option.value) == self.value.as_ref());
        let label = selected
            .map(|option| option.label.clone())
            .or_else(|| self.aria_label.clone())
            .unwrap_or_else(|| "Select".into());
        let mut trigger = Button::new(self.id)
            .variant(ButtonVariant::Outline)
            .size(size)
            .label(label.clone())
            .disabled(self.options.iter().all(|option| option.disabled));
        if let Some(name) = &self.aria_label {
            trigger = trigger.tooltip(name.clone());
            if selected.is_some() {
                trigger = trigger.aria_label(format!("{name}, {label}"));
            }
        }
        let mut menu = DropdownMenu::new(trigger);
        if let Some(name) = self.aria_label {
            menu = menu.aria_label(name);
        }
        menu.items(self.options.into_iter().map(|option| {
            let checked = self.value.as_ref() == Some(&option.value);
            let item = DropdownMenuItem::new(option.label)
                .checked(checked)
                .disabled(option.disabled);
            if !checked && let Some(handler) = self.on_value_change.clone() {
                item.on_click(move |window, cx| handler(&option.value, window, cx))
            } else {
                item
            }
        }))
    }
}

impl RenderOnce for Segmented {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        if self.compact {
            return self.into_menu().into_any_element();
        }
        let theme = cx.theme();
        let (fg, soft, raised, ring) = (
            theme.popover_foreground,
            ink_soft(theme),
            theme.popover,
            theme.ring,
        );
        let (pad_x, pad_y, small) = match self.size {
            ControlSize::Sm => (px(10.), px(3.), true),
            ControlSize::Lg => (px(18.), px(7.), false),
            ControlSize::Default => (px(14.), px(5.), false),
        };
        let current = self.value;
        let handler = self.on_value_change;
        let total = self.options.len();
        RadioGroup::new(self.id)
            .key_context("LumenSegmented")
            .axis(Axis::Horizontal)
            .when_some(self.aria_label, StatefulInteractiveElement::aria_label)
            .flex_row_dir(cx)
            .items_center()
            .flex_none()
            .p(px(3.))
            .gap(px(3.))
            .rounded(px(8.))
            .border_1()
            .border_color(theme.border)
            .bg(theme.accent)
            .children(
                self.options
                    .into_iter()
                    .enumerate()
                    .map(move |(index, option)| {
                        let checked = current.as_ref() == Some(&option.value);
                        let value = option.value;
                        Radio::new(value.clone())
                            .accessibility_label(option.label.clone())
                            .set_position(index + 1, total)
                            .checked(checked)
                            .disabled(option.disabled)
                            .px(pad_x)
                            .py(pad_y)
                            .rounded(px(6.))
                            .border_1()
                            .border_color(gpui_kit::transparent_black())
                            .map(|d| if small { d.text_xs() } else { d.text_sm() })
                            .font_weight(gpui_kit::FontWeight::MEDIUM)
                            .whitespace_nowrap()
                            .map(|d| {
                                if checked {
                                    d.bg(raised).text_color(fg).shadow_xs()
                                } else {
                                    d.text_color(soft)
                                }
                            })
                            .when(option.disabled, |d| d.opacity(0.5))
                            .when(!option.disabled, |d| {
                                d.cursor_pointer()
                                    .hover(move |s| s.text_color(fg))
                                    .focus_visible(move |s| s.border_color(ring))
                            })
                            .when_some(handler.clone(), |d, handler| {
                                d.on_change(move |_, _, window, cx| handler(&value, window, cx))
                            })
                            .child(option.label)
                    }),
            )
            .into_any_element()
    }
}
