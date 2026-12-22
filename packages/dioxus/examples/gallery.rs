//! Lumen component gallery on Dioxus Native (Blitz).
//!
//! ```sh
//! cargo run --example gallery --features native-example
//! ```

#[path = "shared/gallery_page.rs"]
mod gallery_page;

use dioxus::prelude::*;
use gallery_page::Gallery;
use lumen_dioxus::{LumenStyles, LumenTheme};

fn main() {
    gallery_renderer::launch(App);
}

#[component]
fn App() -> Element {
    rsx! {
        LumenStyles {}
        LumenTheme { Gallery {} }
    }
}
