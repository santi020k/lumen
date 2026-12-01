//! Renders the inputs gallery section with SSR, so the demo compiles and renders without the
//! Native renderer that the gallery example needs.

#[path = "../examples/shared/sections/inputs.rs"]
mod inputs;

use dioxus::prelude::*;

#[test]
fn inputs_gallery_section_renders() {
    let html = dioxus_ssr::render_element(rsx! { inputs::InputsSection {} });

    assert!(
        html.contains("ui-"),
        "the inputs section rendered no Lumen markup: {html}"
    );
}
