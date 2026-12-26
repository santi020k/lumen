import releaseManifest from '../../../../registry/release-manifest.json' with { type: 'json' }

export interface GpuiPresetRow {
  character: string
  file: string
  font: string
  preset: string
}

export interface GpuiFlavorRow {
  flavor: string
  themeSet: string
  tokens: string
  widgets: string
}

export interface GpuiFeatureRow {
  defaultEnabled: string
  feature: string
  purpose: string
}

const gpuiVersion = releaseManifest.release.gpuiTheme.version

const crateRequirement = gpuiVersion.split('.').slice(0, 2).join('.')

export const gpuiCrate = {
  msrv: '1.88',
  name: 'lumen-gpui-theme',
  requirement: crateRequirement,
  version: gpuiVersion
} as const

export const gpuiSummary =
  'Lumen’s ten presets (20 themes) for Rust apps with 100+ gpui-component color tokens, Zed-compatible syntax highlighting, pure-Rust custom palettes, bundled OFL variable fonts, and Lucide SVG assets for GPUI desktop apps.'

export const gpuiCargoToml = `[dependencies]
${gpuiCrate.name} = "${gpuiCrate.requirement}"`

export const gpuiCargoAllFeaturesToml = `[dependencies]
${gpuiCrate.name} = { version = "${gpuiCrate.requirement}", features = ["fonts", "icons"] }`

export const gpuiKitApplySnippet = `use std::rc::Rc;

use gpui_kit::component::{Theme, ThemeSet};
use gpui_kit::App;
use lumen_gpui_theme::{LumenPreset, LumenScheme, gpui_component_theme_name};

pub fn apply_lumen_theme(preset: LumenPreset, scheme: LumenScheme, cx: &mut App) {
    // Load Lumen's bundled variable TTF fonts (requires the \`fonts\` feature).
    let _ = cx.text_system().add_fonts(lumen_gpui_theme::fonts::all_font_bytes());

    let set: ThemeSet = serde_json::from_str(preset.theme_set_json())
        .expect("embedded Lumen ThemeSet JSON is valid");
    let target = gpui_component_theme_name(preset, scheme);

    if let Some(config) = set.themes.into_iter().find(|theme| theme.name.as_ref() == target) {
        Theme::update(cx, |theme| theme.apply_config(&Rc::new(config)));
    }
}`

export const gpuiCustomPaletteSnippet = `use std::rc::Rc;

use gpui_kit::component::{Theme, ThemeSet};
use gpui_kit::App;
use lumen_gpui_theme::prelude::*;

pub fn apply_custom_brand(brand_hex: &str, scheme: LumenScheme, cx: &mut App) {
    let seeds = LumenPaletteSeeds::from_hex(brand_hex)
        .expect("valid #RRGGBB brand color")
        .with_contrast(LumenPaletteContrast::Aa);
    let palette = create_palette(seeds);
    let json = palette.to_gpui_component_theme_set_json("Acme Studio", LumenPreset::Studio);

    let set: ThemeSet = serde_json::from_str(&json).expect("generated ThemeSet is valid");
    let target = if scheme.is_dark() { "Acme Studio Dark" } else { "Acme Studio Light" };

    if let Some(config) = set.themes.into_iter().find(|theme| theme.name.as_ref() == target) {
        Theme::update(cx, |theme| theme.apply_config(&Rc::new(config)));
    }
}`

export const gpuiRawSnippet = `use gpui::{div, hsla, prelude::*, px, rgb};
use lumen_gpui_theme::prelude::*;

fn studio_card() -> impl IntoElement {
    let theme = LumenPreset::Studio.dark();
    let [h, s, l, a] = theme.palette.brand.to_hsla();

    div()
        .bg(rgb(theme.palette.surface.to_u32_rgb()))
        .text_color(rgb(theme.palette.ink.to_u32_rgb()))
        .border_1()
        .border_color(rgb(theme.palette.line.to_u32_rgb()))
        .rounded(px(theme.radii.md))
        .p(px(theme.spacing().md))
        .child(div().text_color(hsla(h, s, l, a)).child("Lumen Studio on GPUI"))
}`

export const gpuiAssetSourceSnippet = `use std::borrow::Cow;

use gpui_kit::{AssetSource, Result, SharedString};
use lumen_gpui_theme::icons;

pub struct LumenAssets;

impl AssetSource for LumenAssets {
    fn load(&self, path: &str) -> Result<Option<Cow<'static, [u8]>>> {
        if let Some(bytes) = icons::load_asset_path(path) {
            return Ok(Some(Cow::Owned(bytes)));
        }

        gpui_kit::assets::Assets.load(path)
    }

    fn list(&self, path: &str) -> Result<Vec<SharedString>> {
        gpui_kit::assets::Assets.list(path)
    }
}`

export const gpuiCeCargoToml = `[dependencies]
gpui = { package = "gpui-ce", version = "0.3" }
gpui_platform = { package = "gpui_ce_platform", version = "0.3" }
${gpuiCrate.name} = { version = "${gpuiCrate.requirement}", features = ["fonts", "icons"] }`

export const gpuiCeSnippet = `use gpui::{App, AsyncApp, Rgba, rgba};
use lumen_gpui_theme::prelude::*;

fn color(token: LumenColor) -> Rgba {
    rgba(token.to_u32_rgba())
}

pub fn run(cx: &mut App) {
    let _ = cx.text_system().add_fonts(lumen_gpui_theme::fonts::all_font_bytes());

    // gpui-ce 0.3.0 deadlocks on macOS when this callback opens a window directly.
    cx.spawn(async |cx: &mut AsyncApp| cx.update(open_window)).detach();
}`

export const gpuiCeExampleCommand =
  'CARGO_TARGET_DIR=/tmp/lumen-gpui-ce-target cargo run --manifest-path packages/gpui-theme/examples/gpui-ce/Cargo.toml'

export const gpuiFlavors: readonly GpuiFlavorRow[] = [
  { flavor: 'gpui-kit / gpui-component 1.0 (gpui 0.3)', themeSet: 'Yes', tokens: 'Yes', widgets: 'lumen-gpui' },
  {
    flavor: 'Zed gpui',
    themeSet: 'Through gpui-component only',
    tokens: 'Yes',
    widgets: 'Through lumen-gpui on gpui-kit only'
  },
  { flavor: 'gpui-ce 0.3', themeSet: 'No, requires Zed’s gpui', tokens: 'Yes', widgets: 'lumen-gpui-ce' }
]

export interface LumenGpuiWidgetRow {
  emits: string
  kind: string
  widget: string
}

const lumenGpuiRequirement = releaseManifest.release.gpui.version.split('.').slice(0, 2).join('.')

export const lumenGpuiCargoToml = `[dependencies]
gpui-kit = "1.0"
lumen-gpui = "${lumenGpuiRequirement}"`

export const lumenGpuiInitSnippet = `use gpui_kit::{AppContext as _, Context, IntoElement, Render, TaskExt as _, Window, WindowOptions};
use lumen_gpui::prelude::*;

struct Home;

impl Render for Home {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        LumenThemePicker::new("theme")
    }
}

fn main() {
    gpui_kit::application()
        .with_assets(LumenAssets)
        .run(|cx| {
            // Sets up gpui-kit, registers Lumen's fonts, and installs Studio in the system scheme.
            lumen_gpui::init_with(LumenGpuiOptions::new(LumenPreset::Studio), cx);
            gpui_kit::open_window(WindowOptions::default(), cx, |_, cx| cx.new(|_| Home))
                .detach_and_log_err(cx);
        });
}`

export const lumenGpuiExampleCommand =
  'CARGO_TARGET_DIR=/tmp/lumen-gpui-target cargo run --example workbench --manifest-path packages/gpui/Cargo.toml'

export const lumenGpuiWidgets: readonly LumenGpuiWidgetRow[] = [
  { emits: 'Submit, Stop, and Change events', kind: 'View (Entity)', widget: 'PromptComposer' },
  { emits: 'Nothing; shows status, actions, and sources', kind: 'Element', widget: 'StreamMessage' },
  { emits: 'on_action for copy, regenerate or feedback', kind: 'Element', widget: 'MessageActions' },
  { emits: 'on_select with the index, label and prompt', kind: 'Element', widget: 'PromptSuggestions' },
  { emits: 'on_open with the title and source', kind: 'Element', widget: 'SourceCitation' },
  { emits: 'on_toggle, driven by ReasoningDisclosure', kind: 'Element', widget: 'Reasoning' },
  { emits: 'on_toggle for its body', kind: 'Element', widget: 'ToolActivity' },
  { emits: 'on_response with the request id and decision', kind: 'Element', widget: 'ApprovalCard' },
  { emits: 'on_change after a preset or scheme switch', kind: 'Element', widget: 'LumenThemePicker' },
  { emits: 'Nothing', kind: 'Element', widget: 'Stat' }
]

export const lumenGpuiCe = {
  msrv: '1.95',
  name: 'lumen-gpui-ce',
  readmeUrl: 'https://github.com/santi020k/lumen/tree/main/packages/gpui-ce'
} as const

const lumenGpuiCeRequirement = releaseManifest.release.gpuiCe.version.split('.').slice(0, 2).join('.')

// lumen-gpui-ce and its examples name gpui-ce `gpui`.
export const lumenGpuiCeCargoToml = `[dependencies]
gpui = { package = "gpui-ce", version = "0.3" }
gpui_platform = { package = "gpui_ce_platform", version = "0.3" }
lumen-gpui-ce = "${lumenGpuiCeRequirement}"`

export const lumenGpuiCeSnippet = `use gpui::{Context, IntoElement, ParentElement as _, Render, Window};
use lumen_gpui_ce::prelude::*;

struct Home;

impl Render for Home {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        // Paints the theme's canvas and moves focus on Tab and Shift+Tab.
        lumen_gpui_ce::root(cx)
            .child(LumenThemePicker::new("theme"))
            .child(Stat::new("Pass rate", "98.4%").trend("+2.1%", StatTrendTone::Success))
    }
}

fn main() {
    gpui_platform::application()
        .with_assets(LumenAssets)
        .run(|cx| {
            // Registers Lumen's fonts, binds the keys, and installs Studio in the system scheme.
            lumen_gpui_ce::init_with(LumenGpuiOptions::new(LumenPreset::Studio), cx);
            // gpui-ce 0.3.0 deadlocks on macOS when this callback opens a window directly,
            // so open the Home window from cx.spawn, as the crate README shows.
        });
}`

export const lumenGpuiCeExampleCommand =
  'CARGO_TARGET_DIR=/tmp/lumen-gpui-ce-target cargo run --example workbench --manifest-path packages/gpui-ce/Cargo.toml -- paper light'

export const gpuiShowcaseCommand =
  'CARGO_TARGET_DIR=/tmp/lumen-gpui-showcase-target cargo run --manifest-path packages/gpui-theme/examples/showcase/Cargo.toml'

export const gpuiFeatures: readonly GpuiFeatureRow[] = [
  {
    defaultEnabled: 'Default (zero deps)',
    feature: '(core)',
    purpose:
      'Typed tokens, all ten presets (20 themes), 100+ gpui-component colors + syntax highlighting, and runtime custom palette generator.'
  },
  {
    defaultEnabled: 'Optional',
    feature: 'fonts',
    purpose:
      'Adds the optional lumen-gpui-fonts crate with Inter, Manrope, Bricolage Grotesque, Montserrat, Geist, and JetBrains Mono (OFL 1.1).'
  },
  {
    defaultEnabled: 'Optional',
    feature: 'icons',
    purpose: 'Embeds the full Lucide interface SVG catalog (ISC) with icons::load_asset_path for GPUI AssetSource.'
  }
]

export const gpuiPresets: readonly GpuiPresetRow[] = [
  {
    character: 'Dense, quiet pro-tool look with compact density, flat cards, and hairline borders.',
    file: 'themes/lumen-studio.json',
    font: 'Inter',
    preset: 'LumenPreset::Studio'
  },
  {
    character: 'Compact controls and square corners for technical workspaces.',
    file: 'themes/lumen-mono.json',
    font: 'JetBrains Mono',
    preset: 'LumenPreset::Mono'
  },
  {
    character: 'Balanced foundation with crisp contrast and soft elevation.',
    file: 'themes/lumen-default.json',
    font: 'Inter',
    preset: 'LumenPreset::Default'
  },
  {
    character: 'Warm editorial surfaces with serif heading preference and tight radii.',
    file: 'themes/lumen-paper.json',
    font: 'Inter',
    preset: 'LumenPreset::Paper'
  },
  {
    character: 'High-clarity teal/violet surfaces with Manrope typography and pill controls.',
    file: 'themes/lumen-luminous.json',
    font: 'Manrope',
    preset: 'LumenPreset::Luminous'
  },
  {
    character: 'High-contrast technical preset with compact density and ring borders.',
    file: 'themes/lumen-voltage.json',
    font: 'Inter',
    preset: 'LumenPreset::Voltage'
  },
  {
    character: 'Expressive Bricolage Grotesque preset with crisp offset shadows.',
    file: 'themes/lumen-signal.json',
    font: 'Bricolage Grotesque',
    preset: 'LumenPreset::Signal'
  },
  {
    character: 'Lumen 5 visual continuity with Montserrat headings and flat cards.',
    file: 'themes/lumen-classic.json',
    font: 'Montserrat',
    preset: 'LumenPreset::Classic'
  },
  {
    character:
      'Bright AI and developer-tool look with Geist type and glow elevation. Its web brand gradient falls back to the solid brand color.',
    file: 'themes/lumen-aura.json',
    font: 'Geist',
    preset: 'LumenPreset::Aura'
  },
  {
    character: 'Porcelain and near-black surfaces with orange actions and pill controls.',
    file: 'themes/lumen-dots.json',
    font: 'Geist',
    preset: 'LumenPreset::Dots'
  }
]
