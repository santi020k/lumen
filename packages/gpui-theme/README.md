<h1 align="center">Lumen UI · GPUI Theme</h1>

<p align="center">Rust tokens with no required dependencies · Complete gpui-component ThemeSets + syntax highlighting · Runtime custom palettes · Optional OFL fonts &amp; Lucide SVGs</p>

<p align="center">
  <a href="https://crates.io/crates/lumen-gpui-theme"><img src="https://img.shields.io/crates/v/lumen-gpui-theme?style=flat-square" alt="crates.io version"></a>
  <a href="https://docs.rs/lumen-gpui-theme"><img src="https://img.shields.io/docsrs/lumen-gpui-theme?style=flat-square" alt="docs.rs"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

[Lumen GPUI theme guide](https://lumen.santi020k.com/docs/frameworks/gpui)

**Crate:** `lumen-gpui-theme` · **Rust:** 1.88 or later · **Required dependencies:** none

`lumen-gpui-theme` brings [Lumen UI](https://lumen.santi020k.com)'s design system to native
[GPUI](https://www.gpui.rs/), [`gpui-ce`](https://gpui-ce.github.io), and
[`gpui-kit` / `gpui-component`](https://gpui-kit.com) desktop applications without locking your
app to a specific pre-1.0 GPUI revision.

## Install

In your Rust project, install the published crate from crates.io.

```sh
cargo add lumen-gpui-theme
```

The `Cargo.toml` example below uses Lumen 7. For an app that stays on v6, use the
[v6 examples](https://github.com/santi020k/lumen/tree/v6.1.0/packages/gpui-theme#install).

```toml
[dependencies]
lumen-gpui-theme = "7.0"
```

Optional Cargo features:

| Feature | Default | What it adds                                                                                                                  |
| ------- | ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `fonts` | No      | Loads six OFL variable TrueType fonts from `lumen-gpui-fonts` for `cx.text_system().add_fonts(...)`                           |
| `icons` | No      | Bundles the canonical Lucide interface SVG catalog (`icons::lucide::*`) and `icons::load_asset_path` for GPUI's `AssetSource` |

```toml
[dependencies]
lumen-gpui-theme = { version = "7.0", features = ["fonts", "icons"] }
```

The optional `lumen-gpui-fonts` crate holds Inter, Manrope, Bricolage Grotesque, Montserrat,
Geist, and JetBrains Mono. Enabling `fonts` keeps the `lumen_gpui_theme::fonts` API available.
With the feature off, the theme download contains no TrueType files.

## Presets

Every preset ships both `Light` and `Dark` schemes generated from `tokens/lumen.tokens.json`,
covering 100+ `gpui-component` `ThemeConfigColors` tokens (buttons, tables, lists, tabs, switches,
sliders, scrollbars, charts, status bar) plus a harmonized Zed/GPUI `highlight` syntax theme:

| Preset                  | ThemeSet file                | Primary typeface    | Desktop character                                                    |
| ----------------------- | ---------------------------- | ------------------- | -------------------------------------------------------------------- |
| `LumenPreset::Studio`   | `themes/lumen-studio.json`   | Inter               | Dense, quiet pro-tool look (`compact`, flat cards, hairline borders) |
| `LumenPreset::Mono`     | `themes/lumen-mono.json`     | JetBrains Mono      | Compact monospaced controls and square corners                       |
| `LumenPreset::Default`  | `themes/lumen-default.json`  | Inter               | Balanced foundation                                                  |
| `LumenPreset::Paper`    | `themes/lumen-paper.json`    | Inter               | Warm editorial surfaces with serif heading preference                |
| `LumenPreset::Luminous` | `themes/lumen-luminous.json` | Manrope             | High-clarity surfaces with pill controls                             |
| `LumenPreset::Voltage`  | `themes/lumen-voltage.json`  | Inter               | High-contrast compact technical preset                               |
| `LumenPreset::Signal`   | `themes/lumen-signal.json`   | Bricolage Grotesque | Expressive preset with offset shadows                                |
| `LumenPreset::Classic`  | `themes/lumen-classic.json`  | Montserrat          | Lumen 5 visual continuity                                            |
| `LumenPreset::Aura`     | `themes/lumen-aura.json`     | Geist               | Bright AI and developer-tool look with glow elevation                |
| `LumenPreset::Dots`     | `themes/lumen-dots.json`     | Geist               | Porcelain or near-black surfaces, orange actions and pill controls   |

On the web, Aura paints filled brand surfaces with a violet-to-blue gradient. `gpui-component`
colors are flat, so `button.primary.background` and the other primary fills use the solid
`brand_solid` color the gradient is layered over. `LumenElevation::Glow` describes Aura's
brand-tinted shadows; the `ThemeSet` JSON keeps `"shadow": true`, so `gpui-component` draws its
standard shadows.

## Usage with `gpui-kit` / `gpui-component`

Load the embedded `ThemeSet` JSON directly into `Theme::update(...)`, and register bundled fonts
when the `fonts` feature is enabled:

```rust
use std::rc::Rc;

use gpui_kit::component::{Theme, ThemeSet};
use gpui_kit::App;
use lumen_gpui_theme::{LumenPreset, LumenScheme, gpui_component_theme_name};

pub fn apply_lumen_theme(preset: LumenPreset, scheme: LumenScheme, cx: &mut App) {
    #[cfg(feature = "fonts")]
    let _ = cx.text_system().add_fonts(lumen_gpui_theme::fonts::all_font_bytes());

    let set: ThemeSet = serde_json::from_str(preset.theme_set_json())
        .expect("embedded Lumen ThemeSet JSON is valid");
    let target = gpui_component_theme_name(preset, scheme);

    if let Some(config) = set.themes.into_iter().find(|theme| theme.name.as_ref() == target) {
        Theme::update(cx, |theme| theme.apply_config(&Rc::new(config)));
    }
}
```

You can also copy `packages/gpui-theme/themes/lumen-*.json` into your app's `./themes` directory
for `ThemeRegistry::watch_dir(...)`.

## Runtime custom palettes

In Lumen 7, `LumenColor` and `LumenPalette` work for both presets and custom palettes.
`LumenColor::rgb(17, 34, 51).to_hex_string()` returns `"#112233"`. The owned names remain aliases.

Generate WCAG AA or AAA light and dark themes from any brand hex color at runtime without extra
dependencies:

```rust
use lumen_gpui_theme::prelude::*;

let seeds = LumenPaletteSeeds::from_hex("#2563EB")
    .expect("valid hex")
    .with_contrast(LumenPaletteContrast::Aa);
let custom = create_palette(seeds);
let theme_set_json = custom.to_gpui_component_theme_set_json("Acme Studio", LumenPreset::Studio);
```

Built-in starter seeds live in `lumen_gpui_theme::palette::starters` (`field()`, `clay()`, `kinjar()`,
`studio()`) and match the `lumenPaletteStarters` in `@santi020k/lumen-core`.

## Usage with raw `gpui`

`LumenColor` exposes zero-dependency packers for `gpui::rgb`, `gpui::rgba`, and `gpui::hsla`:

```rust
use gpui::{div, hsla, prelude::*, px, rgb};
use lumen_gpui_theme::prelude::*;

fn panel() -> impl IntoElement {
    let theme = LumenPreset::Studio.dark();
    let [h, s, l, a] = theme.palette.brand.to_hsla();

    div()
        .bg(rgb(theme.palette.surface.to_u32_rgb()))
        .text_color(rgb(theme.palette.ink.to_u32_rgb()))
        .border_1()
        .border_color(rgb(theme.palette.line.to_u32_rgb()))
        .rounded(px(theme.radii.md))
        .p(px(theme.spacing().md))
        .child(div().text_color(hsla(h, s, l, a)).child("Lumen Studio"))
}
```

## Usage with GPUI Community Edition (`gpui-ce`)

[`gpui-ce`](https://gpui-ce.github.io) is a community-maintained fork of Zed's GPUI. Because this
crate has no GPUI dependency, its tokens, fonts, and icons work there unchanged:

| GPUI flavor                                    | Tokens (`rgb`/`rgba`/`hsla`) | Fonts and icons | `ThemeSet` JSON               | Lumen widgets           |
| ---------------------------------------------- | ---------------------------- | --------------- | ----------------------------- | ----------------------- |
| `gpui-kit` / `gpui-component` 1.0 (`gpui` 0.3) | Yes                          | Yes             | Yes                           | `lumen-gpui`            |
| Zed `gpui`                                     | Yes                          | Yes             | Only through `gpui-component` | Only through `gpui-kit` |
| `gpui-ce` 0.3                                  | Yes                          | Yes             | No, requires Zed’s `gpui`     | `lumen-gpui-ce`         |

For widgets on `gpui-ce`, use
[`lumen-gpui-ce`](https://github.com/santi020k/lumen/blob/main/packages/gpui-ce/README.md). It
builds on this crate and draws the same setup, theme picker, and AI workbench widgets as
`lumen-gpui` with `gpui-ce`'s own elements.

To style plain `gpui-ce` elements yourself, use the typed tokens:

```toml
[dependencies]
gpui = { package = "gpui-ce", version = "0.3" }
gpui_platform = { package = "gpui_ce_platform", version = "0.3" }
lumen-gpui-theme = { version = "7.0", features = ["fonts", "icons"] }
```

```rust
use gpui::{App, Rgba, rgba};
use lumen_gpui_theme::prelude::*;

fn color(token: LumenColor) -> Rgba {
    rgba(token.to_u32_rgba())
}

fn register_fonts(cx: &App) -> gpui::Result<()> {
    cx.text_system().add_fonts(lumen_gpui_theme::fonts::all_font_bytes())
}
```

Serve the Lucide icons with the same `AssetSource` shown below, and pass it to
`gpui_platform::application().with_assets(...)`.

On macOS, `gpui-ce` 0.3.0 deadlocks when the `run` callback opens a window directly. Open it on
the next main-thread turn instead, as `examples/gpui-ce` does:

```rust
cx.spawn(async |cx: &mut gpui::AsyncApp| cx.update(open_window)).detach();
```

## Optional Lucide icons (`icons` feature)

Delegate `"icons/lumen/*.svg"` paths inside your GPUI `AssetSource::load`:

```rust
use std::borrow::Cow;
use lumen_gpui_theme::icons;

fn load_lumen_icon(path: &str) -> Option<Cow<'static, [u8]>> {
    icons::load_asset_path(path).map(Cow::Owned)
}
```

## Versioning

`lumen-gpui-theme` shares the Lumen major with every published Lumen package and follows semantic
versioning within it ([shared major versions](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md#shared-major-versions)).
The minimum supported Rust version is 1.88. See the [changelog](CHANGELOG.md) and the
[release runbook](https://github.com/santi020k/lumen/blob/main/docs/gpui-release.md).

## Development

From the repository root:

```sh
pnpm run generate:platform-fonts
pnpm run generate:gpui-theme
pnpm run generate:gpui-icons
```

From `packages/gpui-theme` (keep `CARGO_TARGET_DIR` outside the repo):

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-theme-target cargo test --all-features
CARGO_TARGET_DIR=/tmp/lumen-gpui-theme-target cargo clippy --all-targets --all-features -- -D warnings
```

Run the standalone native desktop showcase (with `gpui-kit 1.0`):

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-showcase-target cargo run --manifest-path packages/gpui-theme/examples/showcase/Cargo.toml
```

Run the plain `gpui-ce` example, and its headless font and asset tests:

```sh
CARGO_TARGET_DIR=/tmp/lumen-gpui-ce-target cargo run --manifest-path packages/gpui-theme/examples/gpui-ce/Cargo.toml
CARGO_TARGET_DIR=/tmp/lumen-gpui-ce-target cargo test --manifest-path packages/gpui-theme/examples/gpui-ce/Cargo.toml
```

## License

[MIT](https://github.com/santi020k/lumen/blob/main/LICENSE). Bundled fonts use the SIL Open Font
License 1.1 ([font notices](https://github.com/santi020k/lumen/blob/main/packages/gpui-fonts/FONT_NOTICES.md)) and Lucide icons use the ISC license
([THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).
