//! An [`AssetSource`] that serves Lumen's Lucide icons.

use std::borrow::Cow;

use gpui::{AssetSource, Result, SharedString};
use lumen_gpui_theme::icons;

/// Serves `icons/lumen/<name>.svg` from Lumen's bundled Lucide catalog, which [`LumenIcon`]
/// and every Lumen widget draw from.
///
/// Pass it to the application builder:
///
/// ```no_run
/// gpui_platform::application()
///     .with_assets(lumen_gpui_ce::LumenAssets)
///     .run(lumen_gpui_ce::init);
/// ```
///
/// An application with its own assets chains them with [`LumenAssets::with_fallback`].
///
/// [`LumenIcon`]: crate::LumenIcon
#[derive(Clone, Copy, Debug, Default)]
pub struct LumenAssets;

impl LumenAssets {
    /// Serves Lumen's icons first and every other path from `fallback`.
    pub const fn with_fallback<A: AssetSource>(fallback: A) -> LumenAssetsWith<A> {
        LumenAssetsWith { fallback }
    }
}

fn lumen_icon_paths() -> impl Iterator<Item = SharedString> {
    icons::icon_names()
        .map(|name| SharedString::from(format!("{}{name}.svg", icons::ICON_ASSET_PREFIX)))
}

/// Whether listing `path` should include Lumen's icons: the icon folder itself or one of its
/// parents, including the root. `gpui-ce` registers an asset source by listing `""`, so a source
/// that leaves its files out of the root listing serves nothing.
fn lists_lumen_icons(path: &str) -> bool {
    path.starts_with(icons::ICON_ASSET_PREFIX) || icons::ICON_ASSET_PREFIX.starts_with(path)
}

impl AssetSource for LumenAssets {
    fn load(&self, path: &str) -> Result<Option<Cow<'static, [u8]>>> {
        Ok(icons::load_asset_path(path).map(Cow::Owned))
    }

    fn list(&self, path: &str) -> Result<Vec<SharedString>> {
        Ok(if lists_lumen_icons(path) {
            lumen_icon_paths().collect()
        } else {
            Vec::new()
        })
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
        if let Some(bytes) = icons::load_asset_path(path) {
            return Ok(Some(Cow::Owned(bytes)));
        }

        self.fallback.load(path)
    }

    fn list(&self, path: &str) -> Result<Vec<SharedString>> {
        let mut entries = self.fallback.list(path)?;

        if lists_lumen_icons(path) {
            entries.extend(lumen_icon_paths());
        }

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
    fn serves_lucide_icons_only() {
        let svg = LumenAssets
            .load("icons/lumen/bot.svg")
            .expect("loading never fails")
            .expect("Lumen ships bot");
        assert!(svg.starts_with(b"<svg"));
        assert!(
            LumenAssets
                .load("icons/lumen/not-an-icon.svg")
                .expect("ok")
                .is_none()
        );
        assert!(LumenAssets.load("images/logo.svg").expect("ok").is_none());

        let listed = LumenAssets.list("icons/").expect("listing never fails");
        assert!(
            listed
                .iter()
                .any(|path| path.as_ref() == "icons/lumen/bot.svg")
        );
        assert_eq!(
            LumenAssets.list("images/").expect("ok"),
            Vec::<SharedString>::new()
        );
    }

    #[test]
    fn registers_every_icon_with_gpui() {
        // gpui-ce builds its asset registry from the root listing, so every icon must appear in
        // it or `svg()` draws nothing.
        let root = LumenAssets.list("").expect("listing never fails");
        assert_eq!(root.len(), icons::icon_names().count());

        let registry = gpui::AssetRegistry::from(LumenAssets);
        let svg = registry
            .load("icons/lumen/check.svg")
            .expect("check is registered");
        assert!(svg.starts_with(b"<svg"));

        let chained = gpui::AssetRegistry::from(LumenAssets::with_fallback(Local));
        assert!(chained.load("icons/lumen/bot.svg").is_some());
        assert!(chained.load("images/logo.svg").is_some());
    }

    #[test]
    fn falls_back_to_the_application_assets() {
        let assets = LumenAssets::with_fallback(Local);

        assert!(assets.load("icons/lumen/bot.svg").expect("ok").is_some());
        assert!(assets.load("images/logo.svg").expect("ok").is_some());
        assert!(assets.load("images/missing.svg").expect("ok").is_none());

        assert_eq!(
            assets.list("images").expect("ok"),
            vec![SharedString::from("images/logo.svg")]
        );
        assert!(
            assets
                .list("icons/lumen/")
                .expect("ok")
                .iter()
                .any(|path| path.as_ref() == "icons/lumen/check.svg")
        );
    }
}
