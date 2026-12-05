//! Checks the asset source and color conversion the gpui-ce example builds on.

use gpui::AssetSource as _;
use lumen_gpui_ce_example::{LumenAssets, color, icon_path};
use lumen_gpui_theme::prelude::*;

#[test]
fn icons_resolve_through_the_asset_source() {
    let svg = LumenAssets
        .load(&icon_path("check"))
        .expect("asset lookup succeeds")
        .expect("the check icon is bundled");

    assert!(svg.starts_with(b"<svg"));
    assert!(
        LumenAssets
            .load("icons/lumen/not-an-icon.svg")
            .expect("lookup succeeds")
            .is_none()
    );
    assert!(
        LumenAssets
            .list("icons/lumen/")
            .expect("listing succeeds")
            .len()
            > 1000
    );
    assert!(
        LumenAssets
            .list("images/")
            .expect("listing succeeds")
            .is_empty()
    );
}

#[test]
fn colors_keep_their_channels() {
    let brand = LumenPreset::Default.spec(LumenScheme::Light).palette.brand;
    let transparent = brand.with_alpha(0);

    assert_eq!(color(brand), gpui::rgb(brand.to_u32_rgb()));
    assert_eq!(color(transparent), gpui::rgba(transparent.to_u32_rgba()));
    assert_ne!(color(transparent), color(brand));
}
