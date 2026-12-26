//! An accessible button drawn with Lumen's tokens.

use std::rc::Rc;

use gpui::{
    App, BoxShadow, ClickEvent, ColorExt as _, ElementId, Hsla, InteractiveElement as _,
    IntoElement, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Toggled, Window, div,
    prelude::FluentBuilder as _, px, transparent_black,
};

use crate::icon::LumenIcon;
use crate::spinner::Spinner;
use crate::theme::{ActiveTheme as _, LumenTheme};

type ClickHandler = Rc<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

/// How strongly a [`Button`] stands out.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ButtonVariant {
    /// Quiet filled surface, for most actions.
    #[default]
    Secondary,
    /// Brand fill, for the main action.
    Primary,
    /// Bordered surface.
    Outline,
    /// No surface until hovered, for toolbars and disclosures.
    Ghost,
    /// Danger fill, for destructive actions.
    Danger,
}

/// The height of a [`Button`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ButtonSize {
    /// 28 pixels, for dense toolbars and inline actions.
    Small,
    /// Lumen's small control height (36 pixels).
    #[default]
    Medium,
    /// Lumen's medium control height (44 pixels), for touch-friendly layouts.
    Large,
}

/// A button with Lumen's variants, keyboard activation, a visible focus ring, and an accessible
/// name, role, and state.
///
/// `Enter` and `Space` activate it when focused, and assistive technology can click it. It is
/// disabled while [`disabled`](Self::disabled) or [`loading`](Self::loading) is set.
///
/// ```no_run
/// use lumen_gpui_ce::{Button, ButtonVariant, LumenIcon};
///
/// let save = Button::new("save")
///     .label("Save")
///     .variant(ButtonVariant::Primary)
///     .icon(LumenIcon::new("check").expect("Lumen ships check"))
///     .on_click(|_, _, _| {
///         // Save the document.
///     });
/// ```
#[derive(IntoElement)]
pub struct Button {
    id: ElementId,
    label: Option<SharedString>,
    accessible_label: Option<SharedString>,
    icon: Option<LumenIcon>,
    variant: ButtonVariant,
    size: ButtonSize,
    disabled: bool,
    loading: bool,
    toggled: Option<bool>,
    expanded: Option<bool>,
    text_color: Option<Hsla>,
    on_click: Option<ClickHandler>,
}

impl Button {
    /// A secondary, medium button. Give it a [`label`](Self::label), or an
    /// [`accessible_label`](Self::accessible_label) when it only shows an icon.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: None,
            accessible_label: None,
            icon: None,
            variant: ButtonVariant::Secondary,
            size: ButtonSize::Medium,
            disabled: false,
            loading: false,
            toggled: None,
            expanded: None,
            text_color: None,
            on_click: None,
        }
    }

    /// The visible text, which is also the accessible name.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The name assistive technology reads instead of the visible text. Required for an
    /// icon-only button.
    #[must_use]
    pub fn accessible_label(mut self, label: impl Into<SharedString>) -> Self {
        self.accessible_label = Some(label.into());
        self
    }

    /// An icon before the text.
    #[must_use]
    pub fn icon(mut self, icon: LumenIcon) -> Self {
        self.icon = Some(icon);
        self
    }

    /// How strongly the button stands out.
    #[must_use]
    pub const fn variant(mut self, variant: ButtonVariant) -> Self {
        self.variant = variant;
        self
    }

    /// Shorthand for [`ButtonVariant::Primary`].
    #[must_use]
    pub const fn primary(self) -> Self {
        self.variant(ButtonVariant::Primary)
    }

    /// Shorthand for [`ButtonVariant::Outline`].
    #[must_use]
    pub const fn outline(self) -> Self {
        self.variant(ButtonVariant::Outline)
    }

    /// Shorthand for [`ButtonVariant::Ghost`].
    #[must_use]
    pub const fn ghost(self) -> Self {
        self.variant(ButtonVariant::Ghost)
    }

    /// The button's height.
    #[must_use]
    pub const fn size(mut self, size: ButtonSize) -> Self {
        self.size = size;
        self
    }

    /// Shorthand for [`ButtonSize::Small`].
    #[must_use]
    pub const fn small(self) -> Self {
        self.size(ButtonSize::Small)
    }

    /// Dims the button, removes it from the tab order, and ignores clicks.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Shows a spinner in place of the icon and ignores clicks while work is in progress.
    #[must_use]
    pub const fn loading(mut self, loading: bool) -> Self {
        self.loading = loading;
        self
    }

    /// Makes it a toggle button that reports whether it is on.
    #[must_use]
    pub const fn toggled(mut self, toggled: bool) -> Self {
        self.toggled = Some(toggled);
        self
    }

    /// Reports whether the content this button discloses is shown.
    #[must_use]
    pub const fn expanded(mut self, expanded: bool) -> Self {
        self.expanded = Some(expanded);
        self
    }

    /// Overrides the text and icon color.
    #[must_use]
    pub const fn text_color(mut self, color: Hsla) -> Self {
        self.text_color = Some(color);
        self
    }

    /// Runs when the person clicks the button, presses `Enter` or `Space` on it, or activates it
    /// with assistive technology.
    #[must_use]
    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }
}

struct ButtonColors {
    background: Hsla,
    hover: Hsla,
    active: Hsla,
    border: Hsla,
    text: Hsla,
}

fn button_colors(variant: ButtonVariant, theme: &LumenTheme) -> ButtonColors {
    let colors = theme.colors;
    let clear = transparent_black();

    match variant {
        ButtonVariant::Primary => ButtonColors {
            background: colors.brand_solid,
            hover: colors.brand_solid.opacity(0.88),
            active: colors.brand_solid.opacity(0.78),
            border: colors.brand_solid,
            text: colors.on_brand,
        },
        ButtonVariant::Danger => ButtonColors {
            background: colors.danger,
            hover: colors.danger.opacity(0.88),
            active: colors.danger.opacity(0.78),
            border: colors.danger,
            text: colors.on_danger,
        },
        ButtonVariant::Outline => ButtonColors {
            background: colors.surface,
            hover: colors.surface_muted,
            active: colors.surface_strong,
            border: colors.line,
            text: colors.ink,
        },
        ButtonVariant::Ghost => ButtonColors {
            background: clear,
            hover: colors.surface_muted,
            active: colors.surface_strong,
            border: clear,
            text: colors.ink_soft,
        },
        _ => ButtonColors {
            background: colors.surface_muted,
            hover: colors.surface_strong,
            active: colors.surface_strong.opacity(0.85),
            border: colors.surface_muted,
            text: colors.ink,
        },
    }
}

/// The focus ring Lumen draws around a focused control: a solid ring plus a soft halo.
pub(crate) fn focus_ring(theme: &LumenTheme) -> Vec<BoxShadow> {
    focus_ring_in(theme, theme.colors.brand)
}

/// [`focus_ring`] in `color`, such as the danger color around an invalid field.
pub(crate) fn focus_ring_in(theme: &LumenTheme, color: Hsla) -> Vec<BoxShadow> {
    let ring = px(theme.control.focus_ring_width);
    let halo = px(theme.control.focus_halo_width);

    vec![
        BoxShadow::new(px(0.), px(0.), color).spread_radius(ring),
        BoxShadow::new(
            px(0.),
            px(0.),
            color.opacity(theme.control.focus_halo_opacity),
        )
        .spread_radius(ring + halo),
    ]
}

const fn metrics(size: ButtonSize, theme: &LumenTheme) -> (f32, f32, f32) {
    // (height, horizontal padding, icon size)
    match size {
        ButtonSize::Small => (28., 10., 14.),
        ButtonSize::Large => (theme.control.height_md, 18., 18.),
        _ => (theme.control.height_sm, 14., 16.),
    }
}

impl RenderOnce for Button {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let palette = button_colors(self.variant, theme);
        let text = self.text_color.unwrap_or(palette.text);
        let (height, padding, icon_size) = metrics(self.size, theme);
        let icon_size = px(icon_size);
        let enabled = !self.disabled && !self.loading;
        let name = self.accessible_label.or_else(|| self.label.clone());
        let icon_only = self.label.is_none();
        let ring = focus_ring(theme);
        let text_size = if self.size == ButtonSize::Small {
            px(theme.typography.font_size_base - 1.)
        } else {
            theme.text_size()
        };

        let leading = if self.loading {
            Some(
                Spinner::new()
                    .size(icon_size)
                    .color(text)
                    .into_any_element(),
            )
        } else {
            self.icon
                .map(|icon| icon.size(icon_size).color(text).into_any_element())
        };

        div()
            .id(self.id)
            .role(Role::Button)
            .when_some(name, gpui::StatefulInteractiveElement::aria_label)
            .when_some(self.toggled, |this, toggled| {
                this.aria_toggled(Toggled::from(toggled))
            })
            .when_some(
                self.expanded,
                gpui::StatefulInteractiveElement::aria_expanded,
            )
            .aria_disabled(!enabled)
            .flex()
            .flex_none()
            .items_center()
            .justify_center()
            .gap(px(6.))
            .h(px(height))
            .when(icon_only, |this| this.w(px(height)))
            .when(!icon_only, |this| this.px(px(padding)))
            .rounded(theme.control_radius())
            .border_1()
            .border_color(palette.border)
            .bg(palette.background)
            .text_color(text)
            .text_size(text_size)
            .font_weight(gpui::FontWeight::MEDIUM)
            .whitespace_nowrap()
            .children(leading)
            .children(self.label)
            .when(enabled, |this| {
                let hover = palette.hover;
                let active = palette.active;
                this.tab_index(0)
                    .cursor_pointer()
                    .hover(move |style| style.bg(hover))
                    .active(move |style| style.bg(active))
                    .focus_visible(move |style| style.shadow(ring))
                    .when_some(self.on_click, |this, handler| {
                        this.on_click(move |event, window, cx| handler(event, window, cx))
                    })
            })
            .when(!enabled, |this| {
                this.opacity(theme.control.disabled_opacity)
                    .cursor_default()
            })
    }
}
