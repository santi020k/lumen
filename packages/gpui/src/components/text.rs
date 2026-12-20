//! `Eyebrow` and `Kbd`, like Lumen's web and Dioxus components of the same names.

use gpui_kit::component::{ActiveTheme as _, h_flex};
use gpui_kit::{
    App, IntoElement, ParentElement as _, RenderOnce, SharedString, Styled as _, Window, div, px,
};

use super::ink_soft;

/// A short label above a heading or a group of items, such as `Presets`.
///
/// It is drawn in small capitals; pass the text in sentence case.
#[derive(IntoElement)]
pub struct Eyebrow {
    text: SharedString,
}

impl Eyebrow {
    /// An eyebrow reading `text`.
    pub fn new(text: impl Into<SharedString>) -> Self {
        Self { text: text.into() }
    }
}

impl RenderOnce for Eyebrow {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        div()
            .text_xs()
            .font_weight(gpui_kit::FontWeight::SEMIBOLD)
            .text_color(cx.theme().muted_foreground)
            .child(SharedString::from(self.text.to_uppercase()))
    }
}

/// A keyboard key or shortcut, such as `⌘↩` or `esc`.
#[derive(IntoElement)]
pub struct Kbd {
    keys: SharedString,
}

impl Kbd {
    /// A key reading `keys`.
    pub fn new(keys: impl Into<SharedString>) -> Self {
        Self { keys: keys.into() }
    }
}

impl RenderOnce for Kbd {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        h_flex()
            .flex_none()
            .justify_center()
            .min_w(px(18.))
            .h(px(18.))
            .px(px(5.))
            .rounded(px(5.))
            .border_1()
            .border_color(theme.border)
            .bg(theme.muted)
            .text_color(ink_soft(theme))
            .text_xs()
            .font_weight(gpui_kit::FontWeight::MEDIUM)
            .line_height(px(12.))
            .whitespace_nowrap()
            .child(self.keys)
    }
}
