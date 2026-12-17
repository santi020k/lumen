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
- On GPUI Community Edition (`gpui = { package = "gpui-ce", version = "0.3" }`),
  `gpui-component` pins Zed's `gpui-pre`, so neither its `ThemeSet` JSON nor `lumen-gpui` applies.
  Use `lumen-gpui-ce` for widgets (see below), or the token, font, and icon path for plain elements
  ([upstream example](https://github.com/santi020k/lumen/tree/main/packages/gpui-theme/examples/gpui-ce),
  which needs a checkout of the Lumen repository to run). On macOS, `gpui-ce` 0.3.0 deadlocks when the `run`
  callback opens a window directly; open it from
  `cx.spawn(async |cx| cx.update(open_window)).detach()`.
- For `gpui-kit` apps, prefer `lumen-gpui = "6.0"` with `gpui-kit = "0.12"`:
  `lumen_gpui::init_with(LumenGpuiOptions::new(preset), cx)` replaces the manual font, ThemeSet,
  and `AssetSource` code; `apply_preset`, `apply_palette`, and `toggle_scheme` switch themes live;
  `LumenThemePicker`, `PromptComposer`, `StreamMessage`, `Reasoning` (with
  `ReasoningDisclosure`), `ToolActivity`, `ApprovalCard`, and `Stat` cover agent workbenches. The
  widgets only emit requests; the app still authorizes them.
- When Lumen MCP is connected, call `lumen_get_setup` with `target: "gpui"` (omit `components`,
  because `lumen-gpui-theme` provides tokens, themes, fonts, and icons rather than GPUI widgets).

## Widgets on `gpui-ce` (`lumen-gpui-ce`)

`lumen-gpui-ce` gives `gpui-ce` 0.3 apps the same setup, live theme switching, theme picker, and AI
workbench widgets as `lumen-gpui`, drawn with `gpui-ce`'s own elements. It needs Rust 1.95 or later:

```toml
[dependencies]
gpui = { package = "gpui-ce", version = "0.3" }
gpui_platform = { package = "gpui_ce_platform", version = "0.3" }
lumen-gpui-ce = "6.0"
```

- Call `lumen_gpui_ce::init_with(LumenGpuiOptions::new(preset), cx)` first in `run`, pass
  `LumenAssets` (or `LumenAssets::with_fallback(app_assets)`) to `with_assets`, and use
  `lumen_gpui_ce::root(cx)` as each window's root so Tab and Shift+Tab move focus. Open windows
  from `cx.spawn`, as above.
- `apply_preset`, `apply_palette`, `set_scheme`, and `toggle_scheme` switch themes live; read
  colors, radii, and typography from `cx.theme()`.
- `Button`, `Badge`, `Spinner`, and `LumenIcon` are public for the app's own views.
- `LumenThemePicker`, `PromptComposer`, `StreamMessage`, `Reasoning`, `ToolActivity`,
  `ApprovalCard`, and `Stat` keep `lumen-gpui`'s names and events. `PromptComposer` is an `Entity`
  view: Enter sends, Shift+Enter adds a newline, and Tab moves focus. The widgets only emit
  requests; the app still authorizes them.
- See the upstream [README](https://github.com/santi020k/lumen/blob/main/packages/gpui-ce/README.md),
  and run its
  [`workbench` example](https://github.com/santi020k/lumen/blob/main/packages/gpui-ce/examples/workbench.rs)
  from a checkout of the Lumen repository.
