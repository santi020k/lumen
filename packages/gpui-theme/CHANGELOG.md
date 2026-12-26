# Changelog

All notable changes to `lumen-gpui-theme` are documented in this file.

`lumen-gpui-theme` shares the Lumen major version and follows semantic versioning within it.

## 7.1.0

- Added the Dots preset, `LumenPreset::Dots`, in light and dark. It pairs porcelain or near-black
  surfaces with orange actions, pill controls and Geist typography. Its specs are `DOTS_LIGHT` and `DOTS_DARK`,
  and its `ThemeSet` is `themes/lumen-dots.json`. Code that matches on `LumenPreset` already needs
  a wildcard arm, because the enum is `#[non_exhaustive]`.

## 7.0.0

- Add Mono to the preset list. The existing `fonts` feature now pulls in `lumen-gpui-fonts`
  so installations without fonts can skip the bundled font files.

- Merged preset and runtime palette types. Drop the hex argument to `rgb` and `rgba`, and use
  `to_hex_string()` in place of the `hex` field.
- Added the `widget-icons` feature for the subset of Lucide icons used by CE.

### Changed

- `palette::starters` now matches the `lumenPaletteStarters` in `@santi020k/lumen-core`. `clay()`,
  `kinjar()` and `studio()` take core's brand, accent and neutral seeds, so a starter gives a desktop
  app the same palette as its web and native apps. `studio()` is now pure grey with ink actions
  instead of blue.

### Added

- `palette::starters::field()`, the botanical green and copper starter core already offered.

## 6.0.0

- First stable release of `lumen-gpui-theme` for GPUI and `gpui-component` (`gpui-kit`) desktop
  applications with zero required runtime dependencies.
- Covers all eight Lumen presets (`Default`, `Studio`, `Paper`, `Luminous`, `Voltage`, `Signal`,
  `Classic`, and `Aura`) in both light and dark modes (16 built-in themes).
- Adds `LumenPreset::Aura`, a bright preset for AI products and developer tools with Geist
  typography, 8, 12, and 20px radii, and the new `LumenElevation::Glow`. `gpui-component` colors
  are flat, so Aura's web brand gradient falls back to its solid `brand_solid` color, and the
  `ThemeSet` JSON keeps `gpui-component`'s standard shadows.
- Embeds complete `gpui-component` `ThemeSet` JSON files with 100+ `ThemeConfigColors` tokens
  (buttons, tables, lists, tabs, switches, sliders, scrollbars, charts, status bar) and harmonized
  Zed/GPUI `highlight` syntax highlighting themes.
- Adds pure-Rust runtime custom palette generation (`create_palette`, `LumenPaletteSeeds`,
  `palette::starters`, and `to_gpui_component_theme_set_json`) enforcing WCAG AA or AAA contrast.
- Adds the optional `fonts` feature bundling Lumen's five variable TrueType typefaces (`Inter`,
  `Manrope`, `Bricolage Grotesque`, `Montserrat`, `Geist`) for `cx.text_system().add_fonts(...)`.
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
