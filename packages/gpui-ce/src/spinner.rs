//! A spinning loader icon.

use std::time::Duration;

use gpui::{
    Animation, AnimationExt as _, App, ElementId, Hsla, IntoElement, Pixels, RenderOnce, Window, px,
};
use lumen_gpui_theme::icons::lucide;

use crate::icon::LumenIcon;

/// A loader icon that turns once every 0.8 seconds, or stays still when the app asks for reduced
/// motion with `App::set_reduce_motion`.
///
/// It is decorative: pair it with text such as `Loading…`, or put it inside a control whose
/// accessible name says what is happening.
#[derive(IntoElement)]
pub struct Spinner {
    id: ElementId,
    size: Pixels,
    color: Option<Hsla>,
}

impl Spinner {
    /// A 16-pixel spinner in the theme's soft ink.
    pub fn new() -> Self {
        Self {
            id: ElementId::from("lumen-spinner"),
            size: px(16.),
            color: None,
        }
    }

    /// Keys the animation; give spinners that share a parent different ids.
    #[must_use]
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// Width and height.
    #[must_use]
    pub const fn size(mut self, size: Pixels) -> Self {
        self.size = size;
        self
    }

    /// The spinner's color.
    #[must_use]
    pub const fn color(mut self, color: Hsla) -> Self {
        self.color = Some(color);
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
        let icon = LumenIcon::from_svg(&lucide::LOADER_CIRCLE).size(self.size);
        let icon = match self.color {
            Some(color) => icon.color(color),
            None => icon,
        };

        icon.with_animation(
            self.id,
            Animation::new(Duration::from_millis(800)).repeat(),
            LumenIcon::rotate,
        )
    }
}
