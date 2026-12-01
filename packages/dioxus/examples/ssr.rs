//! Renders a Lumen page to an HTML string with Dioxus SSR, for static sites and servers.
//!
//! ```sh
//! cargo run --example ssr > lumen.html
//! ```

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

#[component]
fn Page() -> Element {
    rsx! {
        LumenStyles {}
        main { class: "ui-container",
            Card {
                CardHeader {
                    CardTitle { "Workspace plan" }
                    CardDescription { "Shared libraries and audit logs." }
                }
                CardContent {
                    Badge { variant: BadgeVariant::Success, "Active" }
                }
                CardFooter {
                    Button { variant: ButtonVariant::Secondary, "Compare plans" }
                    Button { "Upgrade" }
                }
            }
        }
    }
}

fn main() {
    let html = dioxus_ssr::render_element(rsx! { Page {} });
    println!(
        "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"></head><body>{html}</body></html>"
    );
}
