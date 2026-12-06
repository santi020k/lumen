//! Switches Lumen presets and light or dark mode at runtime.

use std::rc::Rc;

use gpui::{
    App, Axis, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce,
    Role, SharedString, StatefulInteractiveElement as _, Styled as _, Window, div,
    prelude::FluentBuilder as _,
};
use lumen_gpui_theme::icons::lucide;
use lumen_gpui_theme::{LumenPreset, LumenScheme};

use crate::button::Button;
use crate::icon::LumenIcon;
use crate::theme::{LumenThemeSelection, current_theme, set_preset, toggle_scheme};

type ChangeHandler = Rc<dyn Fn(&LumenThemeSelection, &mut Window, &mut App)>;

/// Toggle buttons for the eight Lumen presets and a light or dark switch. A choice applies to
/// every window at once.
///
/// ```no_run
/// # use lumen_gpui_ce::LumenThemePicker;
/// let picker = LumenThemePicker::new("theme-picker")
///     .on_change(|selection, _, _| {
///         // Persist `selection.preset` and `selection.scheme` for the next launch.
///         let _ = selection;
///     });
/// ```
#[derive(IntoElement)]
pub struct LumenThemePicker {
    id: ElementId,
    axis: Axis,
    show_presets: bool,
    show_scheme: bool,
    label: SharedString,
    light_label: SharedString,
    dark_label: SharedString,
    on_change: Option<ChangeHandler>,
}

impl LumenThemePicker {
    /// A horizontal picker with presets and the scheme toggle.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            axis: Axis::Horizontal,
            show_presets: true,
            show_scheme: true,
            label: SharedString::from("Theme"),
            light_label: SharedString::from("Light"),
            dark_label: SharedString::from("Dark"),
            on_change: None,
        }
    }

    /// Stacks the buttons vertically, for a sidebar.
    #[must_use]
    pub const fn vertical(mut self) -> Self {
        self.axis = Axis::Vertical;
        self
    }

    /// Shows or hides the preset buttons.
    #[must_use]
    pub const fn presets(mut self, show: bool) -> Self {
        self.show_presets = show;
        self
    }

    /// Shows or hides the light or dark toggle.
    #[must_use]
    pub const fn scheme_toggle(mut self, show: bool) -> Self {
        self.show_scheme = show;
        self
    }

    /// The group's accessible name. Defaults to `Theme`.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// The toggle's text for switching to light and to dark. Defaults to `Light` and `Dark`.
    #[must_use]
    pub fn scheme_labels(
        mut self,
        light: impl Into<SharedString>,
        dark: impl Into<SharedString>,
    ) -> Self {
        self.light_label = light.into();
        self.dark_label = dark.into();
        self
    }

    /// Runs after the theme changes, for example to save the choice.
    #[must_use]
    pub fn on_change(
        mut self,
        handler: impl Fn(&LumenThemeSelection, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_change = Some(Rc::new(handler));
        self
    }
}

fn notify(handler: Option<&ChangeHandler>, window: &mut Window, cx: &mut App) {
    if let Some(handler) = handler {
        let selection = current_theme(cx);
        handler(&selection, window, cx);
    }
}

impl RenderOnce for LumenThemePicker {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let selection = current_theme(cx);
        let active = selection.custom.is_none().then_some(selection.preset);
        let (scheme_icon, scheme_label) = match selection.scheme {
            LumenScheme::Dark => (&lucide::SUN, self.light_label),
            LumenScheme::Light => (&lucide::MOON, self.dark_label),
        };
        let on_change = self.on_change;

        let presets: Vec<Button> = LumenPreset::ALL
            .iter()
            .map(|&preset| {
                let selected = active == Some(preset);
                let on_change = on_change.clone();
                let button = Button::new(preset.slug())
                    .small()
                    .label(preset.display_name())
                    .toggled(selected)
                    .on_click(move |_, window, cx| {
                        set_preset(preset, cx);
                        notify(on_change.as_ref(), window, cx);
                    });

                if selected {
                    button.primary()
                } else {
                    button.ghost()
                }
            })
            .collect();

        div()
            .id(self.id)
            .role(Role::Group)
            .aria_label(self.label)
            .flex()
            .gap_1()
            .map(|this| match self.axis {
                Axis::Vertical => this.flex_col().items_stretch(),
                Axis::Horizontal => this.flex_row().flex_wrap().items_center(),
            })
            .when(self.show_presets, |this| this.children(presets))
            .when(self.show_scheme, |this| {
                this.child(
                    Button::new("scheme")
                        .small()
                        .outline()
                        .icon(LumenIcon::from_svg(scheme_icon))
                        .label(scheme_label)
                        .on_click(move |_, window, cx| {
                            toggle_scheme(cx);
                            notify(on_change.as_ref(), window, cx);
                        }),
                )
            })
    }
}
