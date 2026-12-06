# Tauri v2 AI Workbench Smoke App

Self-contained local Tauri v2 desktop smoke app exercising Lumen's `tauri-ai-workbench` Rust
commands (`lumen_stream_prompt`, `lumen_cancel_stream`, `lumen_resolve_approval`) over a real
`tauri::ipc::Channel`.

Keep `CARGO_TARGET_DIR` outside the Lumen repository so Pawl's directory scan never walks Cargo
build artifacts:

```sh
CARGO_TARGET_DIR=/tmp/lumen-tauri-target cargo test --manifest-path examples/tauri-ai-workbench/src-tauri/Cargo.toml
CARGO_TARGET_DIR=/tmp/lumen-tauri-target cargo run --manifest-path examples/tauri-ai-workbench/src-tauri/Cargo.toml
```

In a full React Tauri v2 application, install the editable React workbench recipe instead:

```sh
pnpm exec lumen add tauri-ai-workbench --target react
```
