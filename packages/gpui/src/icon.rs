//! Names a Lumen Lucide icon for `gpui-component`'s `Icon`.

use gpui_kit::SharedString;
use gpui_kit::component::IconNamed;
use lumen_gpui_theme::icons::{self, IconSvg};

/// A Lucide icon from Lumen's canonical catalog, by the kebab-case name every Lumen platform
/// uses, such as `shield-check`.
///
/// It loads through [`LumenAssets`](crate::LumenAssets), so pass that asset source to the
/// application. Use it anywhere `gpui-component` takes an icon:
///
/// ```no_run
/// use gpui_kit::component::Icon;
/// use gpui_kit::component::button::Button;
/// use lumen_gpui::LumenIcon;
///
/// let icon = LumenIcon::new("shield-check").expect("Lumen ships shield-check");
/// let button = Button::new("verify").icon(icon.clone()).label("Verify");
/// let glyph = Icon::new(icon);
/// ```
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub struct LumenIcon {
    path: SharedString,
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
        }
    }

    /// The asset path, such as `icons/lumen/bot.svg`.
    pub fn asset_path(&self) -> &SharedString {
        &self.path
    }
}

impl IconNamed for LumenIcon {
    fn path(self) -> SharedString {
        self.path
    }
}
