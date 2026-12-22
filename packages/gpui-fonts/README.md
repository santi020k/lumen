# Lumen GPUI fonts

This crate contains the six variable TrueType faces used by Lumen, with no GPUI dependency.
Enable the `fonts` feature on `lumen-gpui-theme` to use the preset helpers and the same catalog
through `lumen_gpui_theme::fonts`. The theme crate ships without font binaries by default.

For a custom GPUI setup, depend directly on the font catalog.

```toml
[dependencies]
lumen-gpui-fonts = "7.0"
```

Register all faces with `cx.text_system().add_fonts(lumen_gpui_fonts::all_font_bytes())`.
For a single face, pass `vec![lumen_gpui_fonts::JETBRAINS_MONO.as_cow()]` instead.

The Rust interface is MIT licensed. The unmodified fonts are distributed under the SIL Open
Font License 1.1. See [FONT_NOTICES.md](FONT_NOTICES.md) for authors and sources.
