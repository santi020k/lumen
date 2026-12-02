//! The Lumen component gallery in the browser.
//!
//! Requires the Dioxus CLI (`cargo install dioxus-cli`):
//!
//! ```sh
//! dx serve --example web --features web-example --platform web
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
