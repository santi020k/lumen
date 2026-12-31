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
fn new_variants_map_to_their_classes() {
    for (variant, class) in [
        (ButtonVariant::Soft, "ui-button--soft"),
        (ButtonVariant::Dashed, "ui-button--dashed"),
        (ButtonVariant::Raised, "ui-button--raised"),
        (ButtonVariant::Wave, "ui-button--wave"),
        (ButtonVariant::Iris, "ui-button--iris"),
        (ButtonVariant::Orbit, "ui-button--orbit"),
        (ButtonVariant::Shine, "ui-button--shine"),
        (ButtonVariant::Launch, "ui-button--launch"),
    ] {
        let html = dioxus_ssr::render_element(rsx! {
            Button { variant, "Add" }
        });
        assert!(html.contains(class), "{html}");
        assert!(!html.contains("ui-button--default "), "{html}");
        assert!(!html.contains("ui-button--pill"), "{html}");
    }
}

#[test]
fn omitted_variant_and_shape_keep_the_defaults() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { "Save" }
    });
    assert!(
        html.contains("class=\"ui-button ui-button--default ui-button--default-size\""),
        "{html}"
    );
    assert!(!html.contains("ui-button--pill"));
}

#[test]
fn pill_shape_follows_the_size_class() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { shape: ButtonShape::Pill, size: ButtonSize::Sm, variant: ButtonVariant::Soft, "Follow" }
    });
    assert!(
        html.contains("class=\"ui-button ui-button--soft ui-button--sm ui-button--pill\""),
        "{html}"
    );
}

#[test]
fn omitted_tone_keeps_legacy_destructive_variant() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { variant: ButtonVariant::Destructive, "Delete" }
    });
    assert!(html.contains("ui-button--destructive"));
    assert!(!html.contains("ui-button--tone-"));
}
