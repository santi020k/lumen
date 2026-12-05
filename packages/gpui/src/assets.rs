//! An [`AssetSource`] that serves Lumen's Lucide icons and falls back to `gpui-kit`'s assets.

use std::borrow::Cow;

use gpui_kit::{AssetSource, Result, SharedString};
#[cfg(feature = "icons")]
use lumen_gpui_theme::icons;

/// Serves `icons/lumen/<name>.svg` from the bundled Lucide catalog (with the `icons` feature) and
/// every other path, such as `gpui-component`'s own `icons/*.svg`, from `gpui_kit::assets::Assets`.
///
/// Pass it to the application builder:
///
/// ```no_run
/// gpui_kit::application()
///     .with_assets(lumen_gpui::LumenAssets)
///     .run(|cx| lumen_gpui::init(cx));
/// ```
#[derive(Clone, Copy, Debug, Default)]
pub struct LumenAssets;

impl AssetSource for LumenAssets {
    fn load(&self, path: &str) -> Result<Option<Cow<'static, [u8]>>> {
        #[cfg(feature = "icons")]
        if let Some(bytes) = icons::load_asset_path(path) {
            return Ok(Some(Cow::Owned(bytes)));
        }

        gpui_kit::assets::Assets.load(path)
    }

    fn list(&self, path: &str) -> Result<Vec<SharedString>> {
        #[cfg(feature = "icons")]
        {
            let lumen_icons = || {
                icons::icon_names().map(|name| {
                    SharedString::from(format!("{}{name}.svg", icons::ICON_ASSET_PREFIX))
                })
            };

            if path.starts_with(icons::ICON_ASSET_PREFIX) {
                return Ok(lumen_icons().collect());
            }

            if !path.is_empty() && icons::ICON_ASSET_PREFIX.starts_with(path) {
                let mut entries = gpui_kit::assets::Assets.list(path)?;
                entries.extend(lumen_icons());
                return Ok(entries);
            }
        }

        gpui_kit::assets::Assets.list(path)
    }
}
