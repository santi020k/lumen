export interface TauriStackOption {
  adapter: string
  bestFor: string
  frontend: string
  install: string
}

export interface RustDesktopComparisonRow {
  approach: string
  renderer: string
  strengths: string
  tradeoffs: string
}

export const tauriGuideHref = '/docs/frameworks/tauri'

export const tauriSummary =
  'Pair a compiled Rust backend with Lumen React, Web Components, or Dioxus in Tauri v2, or adopt Lumen tokens and presets in native GPUI desktop tools via the lumen-gpui-theme pilot.'

export const tauriRecipeInstallCommand = `pnpm add @santi020k/lumen-react @tauri-apps/api
pnpm add -D @santi020k/lumen
pnpm exec lumen add tauri-ai-workbench --target react`

export const tauriReactUsage = `import '@santi020k/lumen-react/styles.css'
import { Channel, invoke } from '@tauri-apps/api/core'

import { TauriAIWorkbench } from './lumen/tauri-ai-workbench'

export function App() {
  return (
    <TauriAIWorkbench
      runtime={{ Channel, invoke }}
      runtimeLabel="Local Rust IPC"
      title="Local AI Workbench"
    />
  )
}`

export const tauriRustSetup = `// src-tauri/src/lib.rs
mod lumen_ai;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(lumen_ai::CancellationRegistry::default())
        .invoke_handler(tauri::generate_handler![
            lumen_ai::lumen_stream_prompt,
            lumen_ai::lumen_cancel_stream,
            lumen_ai::lumen_resolve_approval,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}`

export const tauriElementsSetup = `import '@santi020k/lumen-elements/styles.css'
import { defineLumenElements } from '@santi020k/lumen-elements'
import { invoke } from '@tauri-apps/api/core'

defineLumenElements()

document.documentElement.dataset.lumenPreset = 'studio'
document.documentElement.dataset.lumenScheme = 'dark'

// Bind native DOM events on <lumen-button> or <form> directly to Tauri commands.
document.querySelector('#run-check')?.addEventListener('click', () => {
  void invoke('run_local_check')
})`

export const tauriDioxusSetup = `# Cargo.toml (frontend compiled to WASM inside Tauri v2)
[dependencies]
dioxus = { version = "0.7", features = ["web"] }
lumen-dioxus = "6.0"`

export const gpuiThemeUsage = `use std::rc::Rc;

use gpui::App;
use gpui_component::{Theme, ThemeSet};
use lumen_gpui_theme::{LumenPreset, LumenScheme, gpui_component_theme_name};

pub fn apply_lumen_theme(preset: LumenPreset, scheme: LumenScheme, cx: &mut App) {
    let set: ThemeSet = serde_json::from_str(preset.theme_set_json())
        .expect("embedded Lumen ThemeSet JSON is valid");
    let target = gpui_component_theme_name(preset, scheme);

    if let Some(config) = set.themes.into_iter().find(|theme| theme.name.as_ref() == target) {
        Theme::update(cx, |theme| theme.apply_config(&Rc::new(config)));
    }
}`

export const gpuiRawUsage = `use gpui::{div, prelude::*, px, rgb};
use lumen_gpui_theme::prelude::*;

fn studio_surface() -> impl IntoElement {
    let theme = LumenPreset::Studio.dark();

    div()
        .bg(rgb(theme.palette.surface.to_u32_rgb()))
        .text_color(rgb(theme.palette.ink.to_u32_rgb()))
        .border_1()
        .border_color(rgb(theme.palette.line.to_u32_rgb()))
        .rounded(px(theme.radii.md))
        .p(px(theme.spacing().md))
        .child("Lumen Studio on GPUI")
}`

export const tauriStackOptions: readonly TauriStackOption[] = [
  {
    adapter: '@santi020k/lumen-react',
    bestFor: 'AI workbenches, local RAG tools, and existing React teams migrating off Electron.',
    frontend: 'React 19 + Vite',
    install: 'pnpm add @santi020k/lumen-react @tauri-apps/api'
  },
  {
    adapter: '@santi020k/lumen-elements',
    bestFor: 'Lightweight HTML, Vanilla TS, Svelte, or Vue Tauri frontends with minimal JS.',
    frontend: 'Web Components',
    install: 'pnpm add @santi020k/lumen-elements @tauri-apps/api'
  },
  {
    adapter: 'lumen-dioxus',
    bestFor: 'All-Rust teams compiling Dioxus web WASM inside Tauri v2 while sharing Rust types.',
    frontend: 'Dioxus 0.7 (web)',
    install: 'cargo add lumen-dioxus'
  }
]

export const rustDesktopComparison: readonly RustDesktopComparisonRow[] = [
  {
    approach: 'Tauri v2 + Lumen (React, Elements, or Dioxus)',
    renderer: 'OS native webview',
    strengths: 'Full web/CSS parity, low idle RAM (~50 MB), mature desktop and mobile plugins, fastest AI codegen.',
    tradeoffs: 'Uses platform webview engines (WebKit on macOS, WebView2 on Windows, WebKitGTK on Linux).'
  },
  {
    approach: 'Dioxus Desktop / Dioxus Native (lumen-dioxus)',
    renderer: 'System webview or Blitz GPU',
    strengths: 'Single Rust codebase across web, desktop, mobile, and SSR with full Lumen component coverage.',
    tradeoffs: 'Blitz Native 0.2 still has documented SVG, focus, and pointer limitations.'
  },
  {
    approach: 'GPUI + lumen-gpui-theme (pilot)',
    renderer: 'Direct GPU (Metal, Vulkan, DirectX)',
    strengths:
      'Zed-grade 120fps desktop performance, crisp text rendering, dense Studio preset and gpui-component ThemeSets.',
    tradeoffs:
      'Desktop-first, pre-1.0 upstream API churn; Lumen provides themes/tokens/icons rather than full GPUI widget parity.'
  }
]
