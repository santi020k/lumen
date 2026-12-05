use gpui::QuitMode;
use lumen_gpui_ce_example::{LumenAssets, run};

fn main() {
    gpui_platform::application()
        .with_assets(LumenAssets)
        .with_quit_mode(QuitMode::LastWindowClosed)
        .run(run);
}
