//! `Slider` markup on server-rendered, web, and desktop output (the native range input).
//! The Dioxus Native ARIA slider and its value math are covered by unit tests in `src/inputs/slider.rs`.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

#[test]
fn controlled_values_win_over_defaults() {
    let html = dioxus_ssr::render_element(rsx! {
        Slider { aria_label: "Zoom", default_value: 10.0, value: 75.0 }
    });
    let input = &opening_tags(&html, "input")[0];

    assert_eq!(attribute(input, "type").as_deref(), Some("range"));
    assert_eq!(attribute(input, "value").as_deref(), Some("75"));
}

#[test]
fn authored_values_render_as_given_for_the_browser_to_snap() {
    let html = dioxus_ssr::render_element(rsx! {
        Slider { aria_label: "Opacity", default_value: 0.34, max: 1.0, min: 0.0, step: 0.1 }
    });
    let input = &opening_tags(&html, "input")[0];

    assert_eq!(attribute(input, "value").as_deref(), Some("0.34"));
    assert_eq!(attribute(input, "step").as_deref(), Some("0.1"));
}

#[test]
fn bounds_render_only_when_set() {
    let html = dioxus_ssr::render_element(rsx! { Slider { aria_label: "Level" } });
    let input = &opening_tags(&html, "input")[0];

    for name in ["min", "max", "step", "value", "disabled"] {
        assert_eq!(attribute(input, name), None, "{name}");
    }
}
