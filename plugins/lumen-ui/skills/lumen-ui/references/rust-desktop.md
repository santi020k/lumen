# Rust desktop with Tauri v2 and GPUI

Use this guide when building a Rust-backed desktop application with Lumen UI.

## Tauri v2 (Recommended for most Rust desktop apps)

Keep local inference, vector indexes, credentials, and filesystem side effects in Rust while
rendering Lumen's full web catalog in Tauri v2's system webview:

- **React 19 + Tauri v2:** Install `@santi020k/lumen-react`, `@tauri-apps/api`, and optionally run
  `lumen add tauri-ai-workbench --target react`. Pass `{ Channel, invoke }` from
  `@tauri-apps/api/core` into `TauriAIWorkbench`.
  - Copy `src/lumen/tauri-ai-commands.rs` into `src-tauri/src/lumen_ai.rs` and register
    `CancellationRegistry` plus `lumen_stream_prompt`, `lumen_cancel_stream`, and
    `lumen_resolve_approval`.
  - Merge `src/lumen/tauri-ai-capability.json` into `src-tauri/capabilities/` with least-privilege
    permissions (`core:default`); do not grant broad shell or filesystem wildcards.
  - Keep streaming commands read-only; route side effects through `ApprovalCard` and
    `lumen_resolve_approval`.
- **Web Components + Tauri v2:** Use `@santi020k/lumen-elements` with `defineLumenElements()` and
  `data-lumen-preset="studio"` for dense desktop layouts.
- **Dioxus + Tauri v2:** Use `lumen-dioxus` with `dioxus = { version = "0.7", features = ["web"] }`
  to compile the UI to WASM inside Tauri while sharing Rust domain structs.

## GPUI (`lumen-gpui-theme`)

For native GPU-rendered Rust desktop tools using Zed's GPUI or `gpui-kit` / `gpui-component`,
see [gpui.md](gpui.md). The v7 theme crate has no required dependencies. Its `fonts` feature
enables `lumen-gpui-fonts`, including JetBrains Mono for the Mono preset. Enable `icons` for
Lucide SVGs. Use `lumen-gpui` with `gpui-kit` or `lumen-gpui-ce` with Community Edition for the
theme picker, live switching, and AI widgets.
