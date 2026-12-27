//! Living Icons: the layered `Icon` state that mirrors `packages/core/src/living-icon.ts`.
//!
//! Server and web markup must carry the same `data-ui-living*` attributes as the other adapters,
//! a plain `Icon` must not change, and Dioxus Native must paint the current state without CSS.

mod support;

use std::rc::Rc;

use dioxus::core::NoOpMutations;
use dioxus::document::{Document, NoOpDocument};
use dioxus::prelude::*;
use lumen_dioxus::icons::lucide;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags, render};

type Tag = Vec<(String, String)>;

fn spans(html: &str) -> Vec<Tag> {
    opening_tags(html, "span")
}

fn layers(html: &str) -> Vec<Tag> {
    spans(html)
        .into_iter()
        .filter(|tag| attribute(tag, "class").as_deref() == Some("ui-icon__layer"))
        .collect()
}

fn attr(tag: &Tag, key: &str) -> Option<String> {
    attribute(tag, key)
}

/// Renders `app` with the document Dioxus Native provides, which runs no script, and settles it.
fn native(app: fn() -> Element) -> String {
    let mut dom = VirtualDom::new(app);
    dom.provide_root_context(Rc::new(NoOpDocument) as Rc<dyn Document>);
    dom.rebuild_in_place();
    for _ in 0..16 {
        dom.render_immediate(&mut NoOpMutations);
    }
    dioxus_ssr::render(&dom)
}

#[test]
fn a_plain_icon_is_unchanged() {
    let html = render(rsx! { Icon { icon: &lucide::SEARCH, class: "extra" } });
    let root = &spans(&html)[0];

    assert_eq!(attr(root, "class").as_deref(), Some("ui-icon extra"));
    assert!(!html.contains("data-ui-living"), "{html}");
    assert!(!html.contains("ui-icon__layer"), "{html}");
    assert!(!html.contains("style="), "{html}");
    assert_eq!(opening_tags(&html, "svg").len(), 1);

    // An empty icon list is not living; the icon renders as usual.
    let empty = render(rsx! {
        Icon { icon: &lucide::SEARCH, living: LivingIcon::icons([]), state: "1" }
    });
    assert_eq!(empty, html.replace(" extra", ""));
}

#[test]
fn copy_preset_renders_every_layer_with_core_attributes() {
    let html = render(rsx! {
        Icon { living: LivingIconPreset::Copy, state: "copied", label: "Copied" }
    });
    let root = &spans(&html)[0];

    assert_eq!(
        attr(root, "class").as_deref(),
        Some("ui-icon ui-icon--living")
    );
    assert_eq!(attr(root, "data-ui-living").as_deref(), Some("copy"));
    assert_eq!(
        attr(root, "data-ui-living-state").as_deref(),
        Some("copied")
    );
    assert_eq!(attr(root, "data-ui-living-progress"), None);
    assert_eq!(attr(root, "data-ui-living-paused"), None);
    // The root keeps Icon's naming behavior.
    assert_eq!(attr(root, "role").as_deref(), Some("img"));
    assert_eq!(attr(root, "aria-label").as_deref(), Some("Copied"));

    let layers = layers(&html);
    assert_eq!(layers.len(), 2);
    assert_eq!(
        attr(&layers[0], "data-ui-living-layer").as_deref(),
        Some("idle")
    );
    assert_eq!(
        attr(&layers[0], "data-ui-living-enter").as_deref(),
        Some("scale")
    );
    assert_eq!(
        attr(&layers[1], "data-ui-living-layer").as_deref(),
        Some("copied")
    );
    assert_eq!(
        attr(&layers[1], "data-ui-living-enter").as_deref(),
        Some("draw")
    );
    assert!(
        layers
            .iter()
            .all(|layer| attr(layer, "data-ui-living-variant").is_none())
    );

    // Each layer holds its decorative artwork.
    let svg_nodes = opening_tags(&html, "svg");
    assert_eq!(svg_nodes.len(), 2);
    assert_eq!(
        attr(&svg_nodes[0], "class").as_deref(),
        Some("ui-icon__svg lucide-copy")
    );
    assert_eq!(
        attr(&svg_nodes[1], "class").as_deref(),
        Some("ui-icon__svg lucide-check")
    );
    assert!(
        svg_nodes
            .iter()
            .all(|svg| attr(svg, "aria-hidden").as_deref() == Some("true"))
    );
}

#[test]
fn every_preset_matches_lumen_core_layers() {
    type Layer = (
        &'static str,
        &'static str,
        &'static str,
        Option<&'static str>,
        Option<&'static str>,
    );
    let cases: [(LivingIconPreset, &str, &[Layer]); 5] = [
        (
            LivingIconPreset::Bookmark,
            "idle",
            &[
                ("bookmark", "idle saved", "fade", None, None),
                ("bookmark", "saved", "pop", Some("filled"), None),
            ],
        ),
        (
            LivingIconPreset::Copy,
            "idle",
            &[
                ("copy", "idle", "scale", None, None),
                ("check", "copied", "draw", None, None),
            ],
        ),
        (
            LivingIconPreset::Download,
            "idle",
            &[
                ("download", "idle", "slide", None, None),
                ("arrow-down", "progress", "drop", Some("inset"), None),
                ("circle", "progress", "fade", Some("track"), None),
                ("circle", "progress", "fade", Some("meter"), None),
                ("circle-check", "complete", "draw", None, None),
            ],
        ),
        (
            LivingIconPreset::Microphone,
            "idle",
            &[
                ("mic", "idle", "scale", None, None),
                ("mic-audio-lines", "listening", "scale", None, Some("pulse")),
                ("loader-circle", "processing", "fade", None, Some("spin")),
            ],
        ),
        (
            LivingIconPreset::Play,
            "paused",
            &[
                ("play", "paused", "rotate", None, None),
                ("pause", "playing", "rotate", None, None),
            ],
        ),
    ];

    for (preset, default_state, expected) in cases {
        let html = render(rsx! { Icon { living: preset } });
        let root = &spans(&html)[0];
        assert_eq!(
            attr(root, "data-ui-living").as_deref(),
            Some(preset.as_str())
        );
        assert_eq!(
            attr(root, "data-ui-living-state").as_deref(),
            Some(default_state)
        );

        let layers = layers(&html);
        let svg_nodes = opening_tags(&html, "svg");
        assert_eq!(layers.len(), expected.len(), "{html}");
        for (index, (name, states, enter, variant, looping)) in expected.iter().enumerate() {
            let layer = &layers[index];
            assert_eq!(
                attr(layer, "data-ui-living-layer").as_deref(),
                Some(*states)
            );
            assert_eq!(attr(layer, "data-ui-living-enter").as_deref(), Some(*enter));
            assert_eq!(attr(layer, "data-ui-living-variant").as_deref(), *variant);
            assert_eq!(attr(layer, "data-ui-living-loop").as_deref(), *looping);
            assert_eq!(
                attr(&svg_nodes[index], "class"),
                Some(format!("ui-icon__svg lucide-{name}"))
            );
        }
    }
}

#[test]
fn unknown_states_fall_back_to_the_first() {
    let html = render(rsx! { Icon { living: LivingIconPreset::Play, state: "stopped" } });
    assert_eq!(
        attr(&spans(&html)[0], "data-ui-living-state").as_deref(),
        Some("paused")
    );
}

#[test]
fn download_progress_is_clamped_and_exposed_as_a_custom_property() {
    let html = render(rsx! {
        Icon { living: LivingIconPreset::Download, state: "progress", progress: 42.5 }
    });
    let root = &spans(&html)[0];
    assert_eq!(
        attr(root, "data-ui-living-progress").as_deref(),
        Some("determinate")
    );
    assert!(
        attr(root, "style").is_some_and(|style| style.contains("--ui-living-progress:42.5")),
        "{html}"
    );

    let clamped = render(rsx! {
        Icon { living: LivingIconPreset::Download, state: "progress", progress: 140.0 }
    });
    assert!(clamped.contains("--ui-living-progress:100"), "{clamped}");

    // A non-finite value means indeterminate: no progress attribute or property.
    let indeterminate = render(rsx! {
        Icon { living: LivingIconPreset::Download, state: "progress", progress: f64::NAN }
    });
    assert!(
        !indeterminate.contains("data-ui-living-progress"),
        "{indeterminate}"
    );
    assert!(
        !indeterminate.contains("--ui-living-progress"),
        "{indeterminate}"
    );
}

#[test]
fn paused_marks_the_root() {
    let html = render(rsx! {
        Icon { living: LivingIconPreset::Microphone, state: "processing", paused: true }
    });
    assert_eq!(
        attr(&spans(&html)[0], "data-ui-living-paused").as_deref(),
        Some("")
    );
}

#[test]
fn icon_lists_swap_by_index_or_name_with_their_transition() {
    let html = render(rsx! {
        Icon {
            living: LivingIcon::icons([&lucide::SUN, &lucide::MOON]),
            state: "moon",
            living_transition: LivingIconTransition::Rotate,
        }
    });
    let root = &spans(&html)[0];
    assert_eq!(attr(root, "data-ui-living").as_deref(), Some("custom"));
    assert_eq!(attr(root, "data-ui-living-state").as_deref(), Some("1"));

    let layers = layers(&html);
    assert_eq!(layers.len(), 2);
    for (index, layer) in layers.iter().enumerate() {
        assert_eq!(attr(layer, "data-ui-living-layer"), Some(index.to_string()));
        assert_eq!(
            attr(layer, "data-ui-living-enter").as_deref(),
            Some("rotate")
        );
    }

    // Lists default to `scale` and cap at four layers.
    let capped = render(rsx! {
        Icon {
            living: LivingIcon::icons([
                &lucide::SUN,
                &lucide::MOON,
                &lucide::STAR,
                &lucide::HEART,
                &lucide::CHECK,
            ]),
            state: "3",
        }
    });
    let capped_layers = self::layers(&capped);
    assert_eq!(capped_layers.len(), 4);
    assert!(
        capped_layers
            .iter()
            .all(|layer| attr(layer, "data-ui-living-enter").as_deref() == Some("scale"))
    );
    assert_eq!(
        attr(&spans(&capped)[0], "data-ui-living-state").as_deref(),
        Some("3")
    );
}

#[test]
fn living_takes_precedence_over_icon() {
    let html = render(rsx! {
        Icon { icon: &lucide::SEARCH, living: LivingIconPreset::Bookmark }
    });
    assert!(!html.contains("lucide-search"), "{html}");
    assert_eq!(layers(&html).len(), 2);
}

#[cfg(feature = "icon-names")]
#[test]
fn name_lists_resolve_at_runtime() {
    let html = render(rsx! {
        Icon { living: LivingIcon::names(["sun", "", "moon"]), state: "1" }
    });
    let svg_nodes = opening_tags(&html, "svg");
    assert_eq!(svg_nodes.len(), 2, "{html}");
    assert_eq!(
        attr(&svg_nodes[1], "class").as_deref(),
        Some("ui-icon__svg lucide-moon")
    );
    assert_eq!(layers(&html).len(), 2, "{html}");
    assert_eq!(
        attr(&spans(&html)[0], "data-ui-living-state").as_deref(),
        Some("1")
    );

    // One unknown name rejects the whole list instead of shifting the later states onto other
    // icons, so the icon renders as if it were not living.
    let rejected = render(rsx! {
        Icon {
            icon: &lucide::SEARCH,
            living: LivingIcon::names(["sun", "not-an-icon", "moon"]),
            state: "1",
        }
    });
    let plain = render(rsx! { Icon { icon: &lucide::SEARCH } });
    assert_eq!(rejected, plain);
}

#[test]
fn native_paints_only_the_current_state_without_motion() {
    let html = native(|| {
        rsx! {
            Icon { living: LivingIconPreset::Copy, state: "copied" }
        }
    });
    let root = &spans(&html)[0];

    // The root keeps the shared attributes, so styles and tests can still read the state.
    assert_eq!(
        attr(root, "data-ui-living-state").as_deref(),
        Some("copied")
    );
    assert!(layers(&html).is_empty(), "{html}");
    let svg_nodes = opening_tags(&html, "svg");
    assert_eq!(svg_nodes.len(), 1, "{html}");
    assert_eq!(
        attr(&svg_nodes[0], "class").as_deref(),
        Some("ui-icon__svg lucide-check")
    );
    assert!(
        !html.contains("M4 16c-1.1"),
        "the idle copy artwork must not render: {html}"
    );
}

#[test]
fn native_download_draws_its_progress_ring_literally() {
    let html = native(|| {
        rsx! {
            Icon { living: LivingIconPreset::Download, state: "progress", progress: 50.0 }
        }
    });
    let groups = opening_tags(&html, "g");

    assert_eq!(opening_tags(&html, "svg").len(), 1, "{html}");
    assert_eq!(groups.len(), 3, "{html}");
    // Inset arrow, faint track, then the meter filled halfway from the top.
    assert_eq!(
        attr(&groups[0], "transform").as_deref(),
        Some("translate(6 6) scale(0.5)")
    );
    assert_eq!(attr(&groups[1], "stroke-opacity").as_deref(), Some("0.28"));
    assert_eq!(
        attr(&groups[2], "transform").as_deref(),
        Some("rotate(-90 12 12)")
    );
    assert_eq!(
        attr(&groups[2], "stroke-dasharray").as_deref(),
        Some("31.416 62.832")
    );
}

#[test]
fn native_fills_a_saved_bookmark_and_stops_loops() {
    let bookmark = native(|| rsx! { Icon { living: LivingIconPreset::Bookmark, state: "saved" } });
    let groups = opening_tags(&bookmark, "g");
    assert_eq!(groups.len(), 2, "{bookmark}");
    assert_eq!(attr(&groups[0], "fill"), None);
    assert_eq!(attr(&groups[1], "fill").as_deref(), Some("currentColor"));

    let microphone = native(|| {
        rsx! { Icon { living: LivingIconPreset::Microphone, state: "processing" } }
    });
    assert!(!microphone.contains("data-ui-living-loop"), "{microphone}");
    assert!(microphone.contains("lucide-loader-circle"), "{microphone}");
}
