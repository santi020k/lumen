//! Liquid interactions are opt-in: only `liquid: true` adds `data-ui-liquid="true"`, and neither
//! the default markup nor the semantics change.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

fn tabs(indicator: bool, liquid: bool) -> String {
    dioxus_ssr::render_element(rsx! {
        Tabs { default_value: "a", id: "t", indicator, liquid,
            TabsList { aria_label: "Sections",
                TabsTrigger { value: "a", "A" }
                TabsTrigger { value: "b", "B" }
            }
            TabsPanel { value: "a", "Panel A" }
            TabsPanel { value: "b", "Panel B" }
        }
    })
}

#[test]
fn liquid_defaults_off_everywhere() {
    let html = [
        dioxus_ssr::render_element(rsx! { Button { "Save" } }),
        dioxus_ssr::render_element(rsx! { Progress { value: 40.0, aria_label: "Upload" } }),
        dioxus_ssr::render_element(rsx! { DotTransition { "Explore" } }),
        tabs(false, false),
    ];

    for markup in html {
        assert!(!markup.contains("data-ui-liquid"), "{markup}");
        assert!(!markup.contains("data-ui-tab-indicator"), "{markup}");
        assert!(!markup.contains("data-ui-dioxus-behavior"), "{markup}");
    }
}

#[test]
fn liquid_button_keeps_its_semantics() {
    let plain = dioxus_ssr::render_element(rsx! { Button { r#type: "submit", "Save" } });
    let liquid =
        dioxus_ssr::render_element(rsx! { Button { liquid: true, r#type: "submit", "Save" } });

    assert!(liquid.contains("data-ui-liquid=\"true\""), "{liquid}");
    assert_eq!(liquid.replace(" data-ui-liquid=\"true\"", ""), plain);
    // Server rendering runs no script, so the binding marker waits for a document.
    assert!(!liquid.contains("data-ui-dioxus-behavior"), "{liquid}");
}

#[test]
fn liquid_button_stays_busy_while_loading() {
    let html =
        dioxus_ssr::render_element(rsx! { Button { liquid: true, loading: true, "Saving" } });

    assert!(html.contains("data-ui-liquid=\"true\""));
    assert!(html.contains("aria-busy=\"true\""));
    assert!(html.contains("aria-disabled=\"true\""));
}

#[test]
fn liquid_progress_is_a_style_hook_only() {
    let plain = dioxus_ssr::render_element(
        rsx! { Progress { value: 62.0, show_value: true, aria_label: "Upload" } },
    );
    let liquid = dioxus_ssr::render_element(rsx! {
        Progress { value: 62.0, show_value: true, liquid: true, aria_label: "Upload" }
    });

    assert!(liquid.contains("data-ui-liquid=\"true\""), "{liquid}");
    assert!(liquid.contains("role=\"progressbar\""));
    assert_eq!(liquid.replace(" data-ui-liquid=\"true\"", ""), plain);
}

#[test]
fn liquid_tabs_imply_the_indicator() {
    let indicator = tabs(true, false);
    let liquid = tabs(false, true);

    assert!(
        indicator.contains("data-ui-tab-indicator=\"true\""),
        "{indicator}"
    );
    assert!(!indicator.contains("data-ui-liquid"), "{indicator}");
    assert!(
        liquid.contains("data-ui-tab-indicator=\"true\""),
        "{liquid}"
    );
    assert!(liquid.contains("data-ui-liquid=\"true\""), "{liquid}");
    // The indicator is drawn by script, so tab semantics and server markup stay as they were.
    assert!(liquid.contains("role=\"tablist\""));
    assert!(liquid.contains("aria-selected=\"true\""));
    assert!(!liquid.contains("ui-tabs__moving-indicator"));
}

#[test]
fn liquid_dot_transition_uses_the_same_root() {
    let html =
        dioxus_ssr::render_element(rsx! { DotTransition { liquid: true, phase: "1", "Explore" } });

    assert!(html.contains("ui-dot-transition"), "{html}");
    assert!(html.contains("data-slot=\"dot-transition\""));
    assert!(html.contains("data-ui-liquid=\"true\""));
}
