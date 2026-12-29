//! Button effects layer on any variant and add nothing unless requested.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

#[test]
fn effects_are_off_by_default() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { "Save" }
    });
    assert!(
        html.contains("class=\"ui-button ui-button--default ui-button--default-size\""),
        "{html}"
    );
    assert!(!html.contains("ui-button--effect-"), "{html}");

    let html = dioxus_ssr::render_element(rsx! {
        Button { orbit: false, shine: false, launch: false, "Save" }
    });
    assert!(!html.contains("ui-button--effect-"), "{html}");
}

#[test]
fn each_effect_maps_to_its_class() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { orbit: true, "Save" }
    });
    assert!(
        html.contains(
            "class=\"ui-button ui-button--default ui-button--default-size ui-button--effect-orbit\""
        ),
        "{html}"
    );

    let html = dioxus_ssr::render_element(rsx! {
        Button { shine: true, "Save" }
    });
    assert!(html.contains("ui-button--effect-shine"), "{html}");
    assert!(!html.contains("ui-button--effect-orbit"), "{html}");
    assert!(!html.contains("ui-button--effect-launch"), "{html}");

    let html = dioxus_ssr::render_element(rsx! {
        Button { launch: true, "Save" }
    });
    assert!(html.contains("ui-button--effect-launch"), "{html}");
    assert!(!html.contains("ui-button--effect-orbit"), "{html}");
    assert!(!html.contains("ui-button--effect-shine"), "{html}");
}

#[test]
fn effects_combine_with_variant_size_shape_tone_and_liquid() {
    let html = dioxus_ssr::render_element(rsx! {
        Button {
            variant: ButtonVariant::Outline,
            tone: ButtonTone::Success,
            size: ButtonSize::Sm,
            shape: ButtonShape::Pill,
            liquid: true,
            orbit: true,
            shine: true,
            launch: true,
            "Ship it"
        }
    });
    assert!(
        html.contains(
            "class=\"ui-button ui-button--tone-success ui-button--outline ui-button--sm ui-button--pill ui-button--effect-orbit ui-button--effect-shine ui-button--effect-launch\""
        ),
        "{html}"
    );
    assert!(html.contains("data-ui-liquid=\"true\""), "{html}");
}

#[test]
fn matching_variant_stays_independent_of_its_effect() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { variant: ButtonVariant::Launch, "Go" }
    });
    assert!(html.contains("ui-button--launch"), "{html}");
    assert!(!html.contains("ui-button--effect-"), "{html}");
}

#[test]
fn text_roll_child_rolls_the_label() {
    let html = dioxus_ssr::render_element(rsx! {
        Button { orbit: true, shine: true, launch: true,
            TextRoll { text: "Get started" }
        }
    });
    assert!(
        html.contains("ui-button--effect-orbit ui-button--effect-shine ui-button--effect-launch"),
        "{html}"
    );
    assert!(
        html.contains("<span class=\"ui-button__content\"><span class=\"ui-text-roll\""),
        "{html}"
    );
}
