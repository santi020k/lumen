//! Lumen UI design tokens, complete `gpui-component` theme sets, runtime custom palettes,
//! optional bundled variable fonts, and optional Lucide SVG icons for GPUI desktop applications.
//!
//! This crate has **zero required runtime dependencies** so GPUI desktop apps stay insulated from
//! upstream `gpui` or `gpui-kit` API changes while adopting Lumen's full design system.
//!
//! ## Highlights
//!
//! - [`LumenPreset`] covers `Default`, `Studio`, `Mono`, `Paper`, `Luminous`, `Voltage`, `Signal`,
//!   `Classic`, `Aura`, and `Dots` in both [`LumenScheme::Light`] and [`LumenScheme::Dark`] (20 built-in
//!   themes). `gpui-component` colors are flat, so Aura's web brand gradient falls back to its
//!   solid `brand_solid` color.
//! - [`theme_set_json`] returns embedded `gpui-component` `ThemeSet` JSON files with 100+
//!   `ThemeConfigColors` keys (buttons, tables, lists, tabs, switches, sliders, scrollbars, charts)
//!   plus harmonized Zed/GPUI `highlight` syntax themes.
//! - [`palette::create_palette`] generates WCAG AA or AAA light and dark palettes from any brand
//!   color at runtime and serializes them straight to a `gpui-component` `ThemeSet` JSON string.
//! - Enable the optional `fonts` feature for Lumen's six SIL Open Font License variable TrueType
//!   typefaces (`Inter`, `Manrope`, `Bricolage Grotesque`, `Montserrat`, `Geist`, `JetBrains Mono`) for
//!   `cx.text_system().add_fonts(...)`.
//! - Enable the optional `icons` feature for the canonical Lucide SVG catalog and a one-line
//!   [`icons::load_asset_path`] helper for GPUI's `AssetSource`.

pub mod color;
#[cfg(feature = "fonts")]
pub mod fonts;
pub mod generated;
#[cfg(any(feature = "icons", feature = "widget-icons"))]
pub mod icons;
pub mod palette;
pub mod theme;

pub use color::LumenColor;
pub use generated::tokens::{CONTROL, SPACING, theme_set_json, theme_spec};
pub use palette::{
    LumenCustomPalette, LumenOwnedColor, LumenOwnedPalette, LumenPaletteActions,
    LumenPaletteContrast, LumenPaletteSeeds, create_palette, render_gpui_component_theme_set_json,
};
pub use theme::{
    LumenAppearance, LumenChartPalette, LumenControlShape, LumenControlTokens, LumenDensity,
    LumenElevation, LumenPalette, LumenPreset, LumenRadii, LumenScheme, LumenSpacing,
    LumenThemeSpec, LumenTypography, gpui_component_theme_name,
};

/// Common types and helpers for GPUI applications adopting Lumen themes.
pub mod prelude {
    pub use crate::{
        CONTROL, LumenAppearance, LumenChartPalette, LumenColor, LumenControlShape,
        LumenControlTokens, LumenCustomPalette, LumenDensity, LumenElevation, LumenOwnedColor,
        LumenOwnedPalette, LumenPalette, LumenPaletteActions, LumenPaletteContrast,
        LumenPaletteSeeds, LumenPreset, LumenRadii, LumenScheme, LumenSpacing, LumenThemeSpec,
        LumenTypography, SPACING, create_palette, gpui_component_theme_name,
        render_gpui_component_theme_set_json, theme_set_json, theme_spec,
    };
}
