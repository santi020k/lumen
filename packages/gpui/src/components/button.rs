//! `Button`, like Lumen's web and Dioxus `Button`.

use std::rc::Rc;

use gpui_kit::component::button::{
    Button as KitButton, ButtonCustomVariant, ButtonVariant as KitVariant, ButtonVariants as _,
};
use gpui_kit::component::{
    ActiveTheme as _, Disableable as _, Icon, Sizable as _, Size, StyledExt as _,
};
use gpui_kit::{
    AnyElement, App, ClickEvent, ElementId, Hsla, IntoElement, ParentElement, RenderOnce,
    SharedString, StyleRefinement, Styled, Window,
};

/// Visual treatment of a [`Button`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ButtonVariant {
    /// Solid brand button for the primary action.
    #[default]
    Default,
    /// Quiet filled button.
    Secondary,
    /// Bordered button.
    Outline,
    /// Button without a border or fill.
    Ghost,
    /// Destructive action.
    Destructive,
    /// Text link styled as a button.
    Link,
}

/// Semantic color, independent of the variant's prominence.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ButtonTone {
    /// A destructive action.
    Danger,
    /// A positive action.
    Success,
}

/// Size of a [`Button`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ButtonSize {
    /// Default control height.
    #[default]
    Default,
    /// Compact control.
    Sm,
    /// Large control.
    Lg,
    /// Square icon-only control. Give it an [`aria_label`](Button::aria_label).
    Icon,
}

type ClickHandler = Rc<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

/// A button with Lumen's variants, tones, sizes and loading state.
///
/// ```no_run
/// # use lumen_gpui::{Button, ButtonVariant, ButtonSize};
/// let save = Button::new("save").label("Save").size(ButtonSize::Sm);
/// let cancel = Button::new("cancel").label("Cancel").variant(ButtonVariant::Ghost);
/// ```
#[derive(IntoElement)]
pub struct Button {
    id: ElementId,
    label: Option<SharedString>,
    icon: Option<Icon>,
    variant: ButtonVariant,
    tone: Option<ButtonTone>,
    size: ButtonSize,
    disabled: bool,
    loading: bool,
    tooltip: Option<SharedString>,
    aria_label: Option<SharedString>,
    on_click: Option<ClickHandler>,
    children: Vec<AnyElement>,
    style: StyleRefinement,
}

impl Button {
    /// A button with a stable `id`.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: None,
            icon: None,
            variant: ButtonVariant::Default,
            tone: None,
            size: ButtonSize::Default,
            disabled: false,
            loading: false,
            tooltip: None,
            aria_label: None,
            on_click: None,
            children: Vec::new(),
            style: StyleRefinement::default(),
        }
    }

    /// The visible label.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// A leading icon, or the only content of a [`ButtonSize::Icon`] button.
    #[must_use]
    pub fn icon(mut self, icon: impl Into<Icon>) -> Self {
        self.icon = Some(icon.into());
        self
    }

    /// The visual treatment.
    #[must_use]
    pub const fn variant(mut self, variant: ButtonVariant) -> Self {
        self.variant = variant;
        self
    }

    /// A semantic color that keeps the variant's prominence.
    #[must_use]
    pub const fn tone(mut self, tone: ButtonTone) -> Self {
        self.tone = Some(tone);
        self
    }

    /// The control size.
    #[must_use]
    pub const fn size(mut self, size: ButtonSize) -> Self {
        self.size = size;
        self
    }

    /// Disables the button.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Shows a spinner and ignores clicks until loading ends. The button stays focusable.
    #[must_use]
    pub const fn loading(mut self, loading: bool) -> Self {
        self.loading = loading;
        self
    }

    /// Text shown on hover and focus.
    #[must_use]
    pub fn tooltip(mut self, tooltip: impl Into<SharedString>) -> Self {
        self.tooltip = Some(tooltip.into());
        self
    }

    /// The accessible name, when the visible content does not say it.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = Some(label.into());
        self
    }

    /// Runs `handler` on click, and on Enter or Space while focused.
    #[must_use]
    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }
}

/// Layout styles, such as `w_full`, apply to the button's box.
impl Styled for Button {
    fn style(&mut self) -> &mut StyleRefinement {
        &mut self.style
    }
}

impl ParentElement for Button {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

/// A tinted variant in `color`: `fill` behind it at rest, more on hover and press.
fn tinted(cx: &App, color: Hsla, fill: f32) -> KitVariant {
    KitVariant::Custom(
        ButtonCustomVariant::new(cx)
            .color(color.opacity(fill))
            .foreground(color)
            .hover(color.opacity(fill + 0.08))
            .active(color.opacity(fill + 0.14)),
    )
}

impl Button {
    pub(super) const fn inactive(&self) -> bool {
        self.disabled || self.loading
    }

    pub(super) fn into_kit(self, cx: &App) -> KitButton {
        let theme = cx.theme();
        let tone = self.tone.map(|t| match t {
            ButtonTone::Danger => theme.danger,
            ButtonTone::Success => theme.success,
        });
        let outline = self.variant == ButtonVariant::Outline;
        let variant = match (self.variant, self.tone) {
            (ButtonVariant::Default, None) => KitVariant::Primary,
            (ButtonVariant::Secondary, None) => KitVariant::Secondary,
            (ButtonVariant::Outline, None) => KitVariant::Default,
            (ButtonVariant::Ghost, None) => KitVariant::Ghost,
            (ButtonVariant::Destructive, _)
            | (ButtonVariant::Default | ButtonVariant::Outline, Some(ButtonTone::Danger)) => {
                KitVariant::Danger
            }
            (ButtonVariant::Default | ButtonVariant::Outline, Some(ButtonTone::Success)) => {
                KitVariant::Success
            }
            (ButtonVariant::Link, _) => KitVariant::Link,
            (ButtonVariant::Secondary, Some(_)) => {
                tinted(cx, tone.unwrap_or(theme.foreground), 0.1)
            }
            (ButtonVariant::Ghost, Some(_)) => tinted(cx, tone.unwrap_or(theme.foreground), 0.0),
        };
        let size = match self.size {
            ButtonSize::Sm => Size::Small,
            ButtonSize::Lg => Size::Large,
            ButtonSize::Default | ButtonSize::Icon => Size::Medium,
        };
        let mut button = KitButton::new(self.id)
            .with_variant(variant)
            .with_size(size)
            .disabled(self.disabled)
            .loading(self.loading)
            .children(self.children)
            .refine_style(&self.style);
        if outline {
            button = button.outline();
        }
        if let Some(label) = self.label {
            button = button.label(label);
        }
        if let Some(icon) = self.icon {
            button = button.icon(icon);
        }
        if let Some(tooltip) = self.tooltip {
            button = button.tooltip(tooltip);
        }
        if let Some(label) = self.aria_label {
            button = button.accessibility_label(label);
        }
        if let Some(handler) = self.on_click {
            button = button.on_click(move |event, window, cx| handler(event, window, cx));
        }
        button
    }
}

impl RenderOnce for Button {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        self.into_kit(cx)
    }
}
