//! Starts a headless gpui-ce app and registers Lumen's bundled fonts with its text system.
//!
//! GPUI's macOS platform must be created on the main thread, so this target runs without the
//! default test harness (`harness = false` in `Cargo.toml`). Quitting can end the process inside
//! `run`, so the check reports and exits from the app callback.

use std::process;

use gpui::App;
use lumen_gpui_ce_example::register_fonts;
use lumen_gpui_theme::fonts;

fn missing_font_families(cx: &App) -> Result<Vec<&'static str>, String> {
    register_fonts(cx).map_err(|error| format!("bundled fonts failed to register: {error:#}"))?;

    let names = cx.text_system().all_font_names();

    Ok(fonts::ALL
        .iter()
        .map(|face| face.family)
        .filter(|family| !names.iter().any(|name| name == family))
        .collect())
}

fn main() {
    gpui_platform::headless().run(|cx| {
        let code = match missing_font_families(cx) {
            Ok(missing) if missing.is_empty() => {
                println!(
                    "ok: {} Lumen font families registered with gpui-ce",
                    fonts::ALL.len()
                );
                0
            }
            Ok(missing) => {
                eprintln!(
                    "FAILED: missing from the gpui-ce font list: {}",
                    missing.join(", ")
                );
                1
            }
            Err(message) => {
                eprintln!("FAILED: {message}");
                1
            }
        };

        process::exit(code);
    });

    eprintln!("FAILED: the headless gpui-ce app returned without running its callback");
    process::exit(1);
}
