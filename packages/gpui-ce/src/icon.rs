//! Draws a Lucide icon from Lumen's catalog.

use gpui::{
    App, Hsla, IntoElement, Pixels, RenderOnce, SharedString, Styled as _, Transformation, Window,
    px, svg,
};
use lumen_gpui_theme::icons::{self, IconSvg};

use crate::theme::ActiveTheme as _;

/// A Lucide icon from Lumen's catalog, by the kebab-case name every Lumen platform uses, such as
/// `shield-check`.
///
/// It loads through [`LumenAssets`](crate::LumenAssets), so pass that asset source to the
/// application. Icons are decorative: put the meaning in nearby text or in the control's
/// accessible name.
///
/// ```no_run
/// use lumen_gpui_ce::LumenIcon;
/// use lumen_gpui_ce::lumen_gpui_theme::icons::lucide;
///
/// let shield = LumenIcon::new("shield-check").expect("Lumen ships shield-check");
/// let bot = LumenIcon::from_svg(&lucide::BOT).size(gpui::px(20.));
/// ```
#[derive(Clone, Debug, PartialEq, IntoElement)]
pub struct LumenIcon {
    path: SharedString,
    size: Pixels,
    color: Option<Hsla>,
    rotation: Option<f32>,
}

impl LumenIcon {
    /// The icon named `name`, or `None` when Lumen's catalog has no such icon.
    pub fn new(name: &str) -> Option<Self> {
        icons::icon(name).map(Self::from_svg)
    }

    /// The icon for a catalog entry, such as `lumen_gpui_theme::icons::lucide::BOT`.
    pub fn from_svg(icon: &IconSvg) -> Self {
        Self {
            path: SharedString::from(icon.asset_path()),
            size: px(16.),
            color: None,
            rotation: None,
        }
    }

    /// The asset path, such as `icons/lumen/bot.svg`.
    pub fn asset_path(&self) -> &SharedString {
        &self.path
    }

    /// Width and height. Defaults to 16 pixels.
    #[must_use]
    pub const fn size(mut self, size: Pixels) -> Self {
        self.size = size;
        self
    }

    /// The icon's color. Defaults to the theme's soft ink.
    #[must_use]
    pub const fn color(mut self, color: Hsla) -> Self {
        self.color = Some(color);
        self
    }

    /// Turns the drawing around its center by `turns` of a full circle; layout is unchanged.
    #[must_use]
    pub const fn rotate(mut self, turns: f32) -> Self {
        self.rotation = Some(turns);
        self
    }
}

impl RenderOnce for LumenIcon {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let color = self.color.unwrap_or(cx.theme().colors.ink_soft);
        let icon = svg()
            .path(self.path)
            .flex_none()
            .size(self.size)
            .text_color(color);

        match self.rotation {
            Some(turns) => icon.with_transformation(Transformation::rotate(gpui::radians(
                turns * std::f32::consts::TAU,
            ))),
            None => icon,
        }
    }
}

#[cfg(test)]
mod tests {
    use lumen_gpui_theme::icons::lucide;

    use super::*;

    #[test]
    fn names_resolve_to_asset_paths() {
        let icon = LumenIcon::new("shield-check").expect("Lumen ships shield-check");
        assert_eq!(icon.asset_path().as_ref(), "icons/lumen/shield-check.svg");
        assert_eq!(
            LumenIcon::from_svg(&lucide::BOT).asset_path().as_ref(),
            "icons/lumen/bot.svg"
        );
        assert!(LumenIcon::new("not-an-icon").is_none());
    }
}
