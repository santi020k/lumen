//! The same SSR program for each feature set measured by the Dioxus workflow.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

fn main() {
    let html = dioxus_ssr::render_element(rsx! {
        Icon { icon: &icons::lucide::SEARCH }
        Icon { name: "trash" }
        FormattedNumber {
            value: 1234.5,
            locale: "de-DE",
            format: FormattedNumberFormat::Unit,
            unit: "kilometer",
        }
    });
    assert!(html.contains("lucide-search"));
    assert_eq!(html.contains("lucide-trash"), cfg!(feature = "icon-names"));
    assert_eq!(html.contains("1.234,5"), cfg!(feature = "locale-data"));
    println!("{html}");
}
