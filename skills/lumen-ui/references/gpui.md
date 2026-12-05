# GPUI Setup (`lumen-gpui-theme`)

Use `lumen-gpui-theme` for native GPU-rendered Rust desktop apps built on Zed's GPUI and
`gpui-kit` / `gpui-component`. The crate has zero required runtime dependencies so apps stay
insulated from pre-1.0 upstream GPUI API changes.

```toml
[dependencies]
lumen-gpui-theme = "6.0"
```

Optional Cargo features:

- `fonts`: bundles Lumen's five SIL OFL 1.1 variable TrueType faces (`Inter`, `Manrope`,
  `Bricolage Grotesque`, `Montserrat`, `Geist`) via `lumen_gpui_theme::fonts::all_font_bytes()` for
  `cx.text_system().add_fonts(...)`.
- `icons`: bundles the canonical Lucide interface SVG catalog (`icons::lucide::*`) and
  `icons::load_asset_path("icons/lumen/<name>.svg")` for GPUI's `AssetSource`.

## Apply a preset in `gpui-kit` / `gpui-component`

Every preset (`Default`, `Studio`, `Paper`, `Luminous`, `Voltage`, `Signal`, `Classic`, `Aura`)
embeds both `Light` and `Dark` modes with 100+ `ThemeConfigColors` keys (buttons, tables, lists,
tabs, switches, sliders, scrollbars, charts, status bar) plus a harmonized Zed/GPUI `highlight`
syntax theme. `gpui-component` colors are flat, so Aura's buttons use its solid brand color instead
of the web gradient:

```rust
use std::rc::Rc;

use gpui_kit::component::{Theme, ThemeSet};
use gpui_kit::App;
use lumen_gpui_theme::{LumenPreset, LumenScheme, gpui_component_theme_name};

pub fn apply_lumen_theme(preset: LumenPreset, scheme: LumenScheme, cx: &mut App) {
    let set: ThemeSet = serde_json::from_str(preset.theme_set_json())
        .expect("embedded Lumen ThemeSet JSON is valid");
    let target = gpui_component_theme_name(preset, scheme);

    if let Some(config) = set.themes.into_iter().find(|theme| theme.name.as_ref() == target) {
        Theme::update(cx, |theme| theme.apply_config(&Rc::new(config)));
    }
}
```

## Runtime custom palettes & raw GPUI

- Use `create_palette(LumenPaletteSeeds::from_hex("#2563EB")?)` (or `palette::starters::{clay, kinjar, studio}`)
  and `.to_gpui_component_theme_set_json("Brand Name", LumenPreset::Studio)` to generate WCAG AA or
  AAA themes at runtime.
- For raw GPUI elements without `gpui-component`, pack colors directly with
  `LumenColor::to_u32_rgb()`, `to_u32_rgba()`, or `to_hsla()`.
- On GPUI Community Edition (`gpui = { package = "gpui-ce", version = "0.3" }`), use the token,
  font, and icon path only: `gpui-component` pins Zed's `gpui-pre`, so its `ThemeSet` JSON does not
  apply. On macOS, `gpui-ce` 0.3.0 deadlocks when the `run` callback opens a window directly; open
  it from `cx.spawn(async |cx| cx.update(open_window)).detach()`. See
  `packages/gpui-theme/examples/gpui-ce`.
- For `gpui-kit` apps, prefer `lumen-gpui = "6.0"` with `gpui-kit = "0.12"`:
  `lumen_gpui::init_with(LumenGpuiOptions::new(preset), cx)` replaces the manual font, ThemeSet,
  and `AssetSource` code; `apply_preset`, `apply_palette`, and `toggle_scheme` switch themes live;
  `LumenThemePicker`, `PromptComposer`, `StreamMessage`, `Reasoning` (with
  `ReasoningDisclosure`), `ToolActivity`, `ApprovalCard`, and `Stat` cover agent workbenches. The
  widgets only emit requests; the app still authorizes them.
- When Lumen MCP is connected, call `lumen_get_setup` with `target: "gpui"` (omit `components`,
  because `lumen-gpui-theme` provides tokens, themes, fonts, and icons rather than GPUI widgets).
