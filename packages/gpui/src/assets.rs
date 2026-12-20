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

impl LumenAssets {
    /// Tries Lumen icons, then the application fallback, then the standard kit assets.
    pub const fn with_fallback<A: AssetSource>(fallback: A) -> LumenAssetsWith<A> {
        LumenAssetsWith { fallback }
    }
}

#[cfg(feature = "icons")]
fn lumen_icon_paths(path: &str) -> impl Iterator<Item = SharedString> {
    icons::icon_names()
        .map(|name| SharedString::from(format!("{}{name}.svg", icons::ICON_ASSET_PREFIX)))
        .filter(move |name| name.starts_with(path))
}

impl AssetSource for LumenAssets {
    fn load(&self, path: &str) -> Result<Option<Cow<'static, [u8]>>> {
        #[cfg(feature = "icons")]
        if let Some(bytes) = icons::load_asset_path(path) {
            return Ok(Some(Cow::Owned(bytes)));
        }
        gpui_kit::assets::Assets.load(path)
    }

    fn list(&self, path: &str) -> Result<Vec<SharedString>> {
        let entries = gpui_kit::assets::Assets.list(path)?;
        #[cfg(feature = "icons")]
        let entries = entries.into_iter().chain(lumen_icon_paths(path)).collect();
        Ok(entries)
    }
}

/// [`LumenAssets`] in front of an application's own [`AssetSource`]. Create it with
/// [`LumenAssets::with_fallback`].
#[derive(Clone, Copy, Debug, Default)]
pub struct LumenAssetsWith<A> {
    fallback: A,
}

impl<A: AssetSource> AssetSource for LumenAssetsWith<A> {
    fn load(&self, path: &str) -> Result<Option<Cow<'static, [u8]>>> {
        #[cfg(feature = "icons")]
        if let Some(bytes) = icons::load_asset_path(path) {
            return Ok(Some(Cow::Owned(bytes)));
        }

        if let Some(bytes) = self.fallback.load(path)? {
            return Ok(Some(bytes));
        }
        gpui_kit::assets::Assets.load(path)
    }

    fn list(&self, path: &str) -> Result<Vec<SharedString>> {
        let mut entries = self.fallback.list(path)?;

        entries.extend(LumenAssets.list(path)?);
        entries.sort_unstable();
        entries.dedup();

        Ok(entries)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Local;

    impl AssetSource for Local {
        fn load(&self, path: &str) -> Result<Option<Cow<'static, [u8]>>> {
            Ok((path == "images/logo.svg").then_some(Cow::Borrowed(b"<svg/>".as_slice())))
        }

        fn list(&self, path: &str) -> Result<Vec<SharedString>> {
            Ok(if path.is_empty() || path.starts_with("images") {
                vec![SharedString::from("images/logo.svg")]
            } else {
                Vec::new()
            })
        }
    }

    #[test]
    fn lists_and_loads_application_assets() {
        let assets = LumenAssets::with_fallback(Local);
        assert!(assets.load("images/logo.svg").expect("load").is_some());
        let root = assets.list("").expect("list");
        assert!(root.iter().any(|entry| entry.as_ref() == "images/logo.svg"));
        #[cfg(feature = "icons")]
        assert!(
            root.iter()
                .any(|entry| entry.as_ref() == "icons/lumen/check.svg")
        );
    }
}
