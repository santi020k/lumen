//! The Lumen component gallery in a Dioxus desktop window (system webview).
//!
//! ```sh
//! cargo run --example desktop --features desktop-example
//! ```

#[path = "shared/gallery_page.rs"]
mod gallery_page;

use dioxus::prelude::*;
use gallery_page::Gallery;
use lumen_dioxus::{LumenStyles, LumenTheme};

fn main() {
    dioxus::launch(App);
}

#[component]
fn App() -> Element {
    rsx! {
        LumenStyles {}
        LumenTheme { Gallery {} }
    }
}
