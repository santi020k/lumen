//! `SidebarItem`, like Lumen's web and Dioxus `SidebarItem`.

use std::rc::Rc;

use gpui_kit::base::A11yDisabledExt as _;
use gpui_kit::component::{ActiveTheme as _, Icon, Sizable as _, h_flex, v_flex};
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    App, ClickEvent, ElementId, InteractiveElement as _, IntoElement, ParentElement as _,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _,
    TestSupportExt as _, Window, div, px,
};

use super::ink_soft;

type ClickHandler = Rc<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

/// A sidebar destination: an optional icon, a label with a second line, and a trailing count
/// or short status.
///
/// ```no_run
/// # use lumen_gpui::SidebarItem;
/// let item = SidebarItem::new("release", "release/v7.0.0").description("+12 −3 · 2d").badge("head").current(true);
/// ```
#[derive(IntoElement)]
pub struct SidebarItem {
    id: ElementId,
    label: SharedString,
    description: Option<SharedString>,
    icon: Option<Icon>,
    badge: Option<SharedString>,
    current: bool,
    disabled: bool,
    tooltip: Option<SharedString>,
    on_click: Option<ClickHandler>,
}

impl SidebarItem {
    /// An item with a stable `id`, reading `label`.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            description: None,
            icon: None,
            badge: None,
            current: false,
            disabled: false,
            tooltip: None,
            on_click: None,
        }
    }

    /// The secondary line under the label.
    #[must_use]
    pub fn description(mut self, description: impl Into<SharedString>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// A leading icon. The label names the item, so the icon is decorative.
    #[must_use]
    pub fn icon(mut self, icon: impl Into<Icon>) -> Self {
        self.icon = Some(icon.into());
        self
    }

    /// A trailing count or short status. Blank text shows nothing.
    #[must_use]
    pub fn badge(mut self, badge: impl Into<SharedString>) -> Self {
        let badge = badge.into();
        self.badge = (!badge.trim().is_empty()).then_some(badge);
        self
    }

    /// Marks the item as the current destination.
    #[must_use]
    pub const fn current(mut self, current: bool) -> Self {
        self.current = current;
        self
    }

    /// Shows the item but ignores clicks and keyboard focus.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Text shown on hover.
    #[must_use]
    pub fn tooltip(mut self, tooltip: impl Into<SharedString>) -> Self {
        self.tooltip = Some(tooltip.into());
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

impl RenderOnce for SidebarItem {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let (accent, accent_fg, ring, muted_fg) = (
            theme.sidebar_accent,
            theme.sidebar_accent_foreground,
            theme.ring,
            theme.muted_foreground,
        );
        let soft = ink_soft(theme);
        let interactive = !self.disabled && self.on_click.is_some();
        let tooltip = self.tooltip.clone();
        h_flex()
            .id(self.id)
            .test_support()
            .role(Role::Link)
            .aria_label(self.label.clone())
            .aria_selected(self.current)
            .w_full()
            .min_w_0()
            .gap(px(10.))
            .px(px(10.))
            .py(px(6.))
            .rounded(theme.radius)
            .border_1()
            .border_color(gpui_kit::transparent_black())
            .text_sm()
            .text_color(soft)
            .map(|d| {
                if self.current {
                    d.bg(accent).text_color(accent_fg)
                } else {
                    d
                }
            })
            .when(self.disabled, |d| d.opacity(0.5))
            .when(interactive, |d| {
                d.tab_index(0)
                    .cursor_pointer()
                    .hover(move |s| s.bg(accent.opacity(0.7)).text_color(accent_fg))
                    .focus_visible(move |s| s.border_color(ring))
            })
            .when_some(self.on_click.filter(|_| interactive), |d, handler| {
                d.on_click(move |event, window, cx| handler(event, window, cx))
            })
            .when_some(tooltip, |d, tooltip| {
                d.tooltip(move |window, cx| {
                    gpui_kit::component::tooltip::Tooltip::new(tooltip.clone()).build(window, cx)
                })
            })
            .when_some(self.icon, |d, icon| d.child(icon.small().flex_none()))
            .child(
                v_flex()
                    .flex_1()
                    .min_w_0()
                    .gap(px(2.))
                    .child(
                        div()
                            .truncate()
                            .font_weight(gpui_kit::FontWeight::MEDIUM)
                            .line_height(px(18.))
                            .child(self.label),
                    )
                    .when_some(self.description, |d, description| {
                        d.child(
                            div()
                                .truncate()
                                .text_xs()
                                .line_height(px(15.))
                                .text_color(muted_fg)
                                .child(description),
                        )
                    }),
            )
            .when_some(self.badge, |d, badge| {
                d.child(
                    div()
                        .flex_none()
                        .px(px(6.))
                        .rounded_full()
                        .bg(if self.current {
                            theme.popover
                        } else {
                            theme.muted
                        })
                        .text_xs()
                        .text_color(soft)
                        .child(badge),
                )
            })
            .a11y_disabled(self.disabled)
    }
}
