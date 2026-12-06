mod lumen_ai;

/// Starts the Tauri v2 desktop window with Lumen's read-only stream and explicit approval commands.
pub fn run() {
    tauri::Builder::default()
        .manage(lumen_ai::CancellationRegistry::default())
        .invoke_handler(tauri::generate_handler![
            lumen_ai::lumen_stream_prompt,
            lumen_ai::lumen_cancel_stream,
            lumen_ai::lumen_resolve_approval,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Lumen Tauri v2 AI Workbench");
}
