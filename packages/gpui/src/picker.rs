//! Switches Lumen presets and light or dark mode at runtime.

use std::rc::Rc;

use gpui_kit::assets::IconName;
use gpui_kit::component::button::{Button, ButtonVariants as _};
use gpui_kit::component::{Selectable as _, Sizable as _, h_flex};
use gpui_kit::{
    App, Axis, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce,
    SharedString, Styled as _, TestSupportExt as _, Window, prelude::FluentBuilder as _,
};
use lumen_gpui_theme::{LumenPreset, LumenScheme};

use crate::theme::{LumenThemeSelection, current_theme, set_preset, toggle_scheme};

type ChangeHandler = Rc<dyn Fn(&LumenThemeSelection, &mut Window, &mut App)>;

/// Buttons for the seven Lumen presets and a light or dark toggle. A choice applies to every
/// window at once.
///
/// ```no_run
/// # use lumen_gpui::LumenThemePicker;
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
            LumenScheme::Dark => (IconName::Sun, self.light_label),
            LumenScheme::Light => (IconName::Moon, self.dark_label),
        };
        let on_change = self.on_change;

        let presets: Vec<Button> = LumenPreset::ALL
            .into_iter()
            .map(|preset| {
                let selected = active == Some(preset);
                let on_change = on_change.clone();
                let button = Button::new(preset.slug())
                    .small()
                    .label(preset.display_name())
                    .selected(selected)
                    .toggled(selected)
                    .on_click(move |_, window, cx| {
                        if let Err(error) = set_preset(preset, cx) {
                            log::error!(
                                "Lumen could not apply the {} preset: {error}",
                                preset.slug()
                            );
                            return;
                        }
                        notify(on_change.as_ref(), window, cx);
                    });

                if selected {
                    button.primary()
                } else {
                    button.ghost()
                }
            })
            .collect();

        h_flex()
            .id(self.id)
            .test_support()
            .gap_1()
            .flex_wrap()
            .when(self.axis == Axis::Vertical, |this| {
                this.flex_col().items_stretch().flex_nowrap()
            })
            .when(self.show_presets, |this| this.children(presets))
            .when(self.show_scheme, |this| {
                this.child(
                    Button::new("scheme")
                        .small()
                        .outline()
                        .icon(scheme_icon)
                        .label(scheme_label)
                        .on_click(move |_, window, cx| {
                            toggle_scheme(cx);
                            notify(on_change.as_ref(), window, cx);
                        }),
                )
            })
    }
}
