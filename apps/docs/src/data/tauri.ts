import { dioxusCargoToml } from './dioxus'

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

export const tauriSummary =
  'Pair a compiled Rust backend with Lumen React, Web Components, or Dioxus in Tauri v2, or adopt Lumen tokens and presets in native GPUI desktop tools with lumen-gpui-theme.'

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
${dioxusCargoToml}`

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
    approach: 'GPUI + lumen-gpui or lumen-gpui-ce',
    renderer: 'Direct GPU (Metal, Vulkan, DirectX)',
    strengths: 'Native desktop rendering, Studio and Mono presets, theme switching, and AI workbench widgets.',
    tradeoffs: 'The desktop controls vary by runtime. Image comparison and code review controls require gpui-kit.'
  }
]
