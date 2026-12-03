//! Button semantic tone stays independent of its prominence and loading state.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

#[test]
fn semantic_tone_preserves_prominence_and_pending_state() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { tone: ButtonTone::Danger, variant: ButtonVariant::Ghost, loading: true, "Removing" }
    });
    assert!(html.contains("ui-button--tone-danger"));
    assert!(html.contains("ui-button--ghost"));
    assert!(html.contains("aria-busy=\"true\""));
    assert!(html.contains("aria-disabled=\"true\""));
    assert!(!html.contains(" disabled"));
}

#[test]
fn omitted_tone_keeps_legacy_destructive_variant() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { variant: ButtonVariant::Destructive, "Delete" }
    });
    assert!(html.contains("ui-button--destructive"));
    assert!(!html.contains("ui-button--tone-"));
}
