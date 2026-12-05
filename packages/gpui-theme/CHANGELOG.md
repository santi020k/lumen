# Changelog

All notable changes to `lumen-gpui-theme` are documented in this file.

`lumen-gpui-theme` shares the Lumen major version and follows semantic versioning within it.

## 6.0.0

- First stable release of `lumen-gpui-theme` for GPUI and `gpui-component` (`gpui-kit`) desktop
  applications with zero required runtime dependencies.
- Covers all seven Lumen presets (`Default`, `Studio`, `Paper`, `Luminous`, `Voltage`, `Signal`,
  and `Classic`) in both light and dark modes (14 built-in themes).
- Embeds complete `gpui-component` `ThemeSet` JSON files with 100+ `ThemeConfigColors` tokens
  (buttons, tables, lists, tabs, switches, sliders, scrollbars, charts, status bar) and harmonized
  Zed/GPUI `highlight` syntax highlighting themes.
- Adds pure-Rust runtime custom palette generation (`create_palette`, `LumenPaletteSeeds`,
  `palette::starters`, and `to_gpui_component_theme_set_json`) enforcing WCAG AA or AAA contrast.
- Adds the optional `fonts` feature bundling Lumen's four variable TrueType typefaces (`Inter`,
  `Manrope`, `Bricolage Grotesque`, `Montserrat`) for `cx.text_system().add_fonts(...)`.
- Adds the optional `icons` feature bundling the canonical Lucide SVG catalog and
  `icons::load_asset_path` helper for GPUI `AssetSource`.
- Marks `LumenPreset`, `LumenControlShape`, `LumenElevation`, and `LumenDensity`
  `#[non_exhaustive]`, so later minor releases can add presets and appearance values. Match them
  with a wildcard arm.
- Exposes `LumenPreset::ALL` and `fonts::ALL` as slices (`&[LumenPreset]` and `&[LumenFontFace]`),
  so later minor releases can add presets and fonts without changing their types. Iterate them with
  `.iter()` or `for &preset in LumenPreset::ALL`.
- Documents GPUI Community Edition (`gpui-ce`) support through typed tokens, bundled fonts, and
  icons, with a tested `examples/gpui-ce` app. The `gpui-component` `ThemeSet` JSON still needs
  `gpui-kit`, whose `gpui-component` pins Zed's `gpui-pre`.
