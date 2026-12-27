//! Motion behavior on renderers without JavaScript, such as Dioxus Native.
//!
//! These tests run the components' effects and tasks with a document that cannot evaluate
//! JavaScript, the same answer Dioxus Native gives, and check the settled markup: reveals show
//! without animation, particles appear, dots keep their fallback, and counters keep their final
//! value.

mod support;

use std::rc::Rc;
use std::time::Duration;

use dioxus::core::NoOpMutations;
use dioxus::document::{Document, NoOpDocument};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

/// Renders `app`, runs its effects and ready tasks, and returns the settled markup.
fn settled(app: fn() -> Element) -> String {
    let mut dom = VirtualDom::new(app);
    dom.rebuild_in_place();

    for _ in 0..8 {
        dom.render_immediate(&mut NoOpMutations);
    }

    dioxus_ssr::render(&dom)
}

fn class_of(html: &str, tag: &str) -> String {
    let tags = opening_tags(html, tag);
    attribute(&tags[0], "class").unwrap_or_default()
}

#[test]
fn scroll_reveal_shows_without_animation() {
    let html = settled(|| rsx! { ScrollReveal { "Content" } });
    let root = &opening_tags(&html, "div")[0];

    assert!(
        class_of(&html, "div")
            .split(' ')
            .any(|name| name == "is-revealed")
    );
    assert_eq!(attribute(root, "data-ui-scroll-reveal-bound"), None);
}

#[test]
fn reveal_group_shows_without_animation() {
    let html = settled(|| {
        rsx! {
            RevealGroup {
                p { "One" }
                p { "Two" }
            }
        }
    });
    let root = &opening_tags(&html, "div")[0];

    assert!(class_of(&html, "div").ends_with("is-revealed"));
    assert_eq!(attribute(root, "data-ui-scroll-reveal-bound"), None);
}

#[test]
fn split_text_reveals_only_for_the_visible_trigger() {
    let visible = settled(|| rsx! { SplitText { text: "Ship it" } });
    let load = settled(|| rsx! { SplitText { text: "Ship it", trigger: SplitTextTrigger::Load } });

    assert!(class_of(&visible, "span").contains("is-revealed"));
    assert!(!class_of(&load, "span").contains("is-revealed"));
}

#[test]
#[allow(deprecated)]
fn particles_appear_after_mount() {
    let first = dioxus_ssr::render_element(rsx! { Particles { density: ParticlesDensity::Low } });
    let html = settled(|| rsx! { Particles { density: ParticlesDensity::Low } });
    let particles = opening_tags(&html, "span");

    assert_eq!(
        opening_tags(&first, "span"),
        Vec::<Vec<(String, String)>>::new()
    );
    assert_eq!(particles.len(), 15);

    for particle in particles {
        assert_eq!(
            attribute(&particle, "class").as_deref(),
            Some("ui-particles__particle")
        );
        assert!(
            attribute(&particle, "style").is_some_and(|style| style.contains("--ui-particle-size"))
        );
    }
}

#[test]
fn dots_keep_their_fallback_without_a_script() {
    fn app() -> Element {
        rsx! {
            DotField {
                h2 { "Hero" }
            }
            DotSurface { status: DotSurfaceStatus::Ready, "Card" }
            DotShape { text: "Lumen" }
            DotImage { alt: "Harbor", src: "harbor.jpg" }
            DotProgress { label: "Savings", value: 62.0 }
            DotGlobe { label: "Trips", routes: vec![DotGlobeRoute::new("CO", "JP")] }
            DotFlow {
                from: vec![DotFlowItem::new("Salary", 3200.0)],
                label: "Budget",
                to: vec![DotFlowItem::new("Rent", 1100.0)],
            }
            DotChart { data: vec![DotChartItem::new()], label: "Replies" }
            DotWave { label: "Rain", src: "rain.mp3" }
            VoiceRecorder { label: "Voice note", name: "voice" }
            DotVeil { label: "the ending", "It was a dream." }
            SecretValue { dots: true, label: "PIN", mask: "****", value: "1234" }
            WorldMap {
                entrance: WorldMapEntrance::Assemble,
                countries: world_map_countries()[..2].to_vec(),
                label: "Travel",
            }
        }
    }

    // Dioxus Native provides a document that answers no script.
    let mut dom = VirtualDom::new(app);
    dom.provide_root_context(Rc::new(NoOpDocument) as Rc<dyn Document>);
    dom.rebuild_in_place();

    // Each pass flushes the effects of one scope, so render past the last one like a real loop.
    for _ in 0..64 {
        dom.render_immediate(&mut NoOpMutations);
    }

    let html = dioxus_ssr::render(&dom);

    // Nothing waits for a canvas: no root is bound and none claims to draw dots.
    assert!(!html.contains("data-ui-dots-root"), "{html}");
    assert!(!html.contains("data-dots="), "{html}");
    assert!(html.contains(r#"class="ui-dot-field__dots""#));

    for text in [
        "Hero",
        "Card",
        "Lumen",
        "harbor.jpg",
        r#"offset="62%""#,
        "Colombia to Japan, planned",
        "Rent",
        "Total",
        "0:00 of 0:00",
        "Recording unavailable. Type a message instead.",
        "Show the ending",
        "****",
        r#"data-animated="assemble""#,
    ] {
        assert!(html.contains(text), "{text} is missing from {html}");
    }
}

#[test]
fn animated_number_keeps_its_final_value() {
    let html = settled(|| rsx! { AnimatedNumber { value: 1250.0, from: 10.0, prefix: "$" } });

    assert!(html.contains(r#"data-ui-animated-number-output="true">$1,250</span>"#));
    assert!(html.contains(r#"<span class="ui-sr-only">$1,250</span>"#));
}

/// Settles `app` like [`settled`], then checks that it stays idle: no component is dirty and no
/// task or effect is ready. A component that re-renders itself forever fails here.
async fn settled_and_idle(app: fn() -> Element) -> String {
    let mut dom = VirtualDom::new(app);
    dom.rebuild_in_place();

    for _ in 0..8 {
        dom.render_immediate(&mut NoOpMutations);
    }

    let busy = tokio::time::timeout(Duration::from_millis(100), dom.wait_for_work())
        .await
        .is_ok();
    assert!(!busy, "the component keeps scheduling renders");

    dioxus_ssr::render(&dom)
}

/// An app and the text its counter settles on.
type CounterCase = (fn() -> Element, &'static str);

#[tokio::test]
async fn animated_number_with_non_finite_values_settles() {
    let cases: [CounterCase; 4] = [
        (|| rsx! { AnimatedNumber { value: f64::NAN } }, "NaN"),
        (
            || rsx! { AnimatedNumber { value: 5.0, from: f64::NAN } },
            "5",
        ),
        (
            || rsx! { AnimatedNumber { value: f64::NAN, from: f64::NAN, prefix: "$" } },
            "$NaN",
        ),
        (
            || rsx! { AnimatedNumber { value: f64::INFINITY, from: f64::NEG_INFINITY } },
            "\u{221e}",
        ),
    ];

    for (app, text) in cases {
        let html = settled_and_idle(app).await;

        // Like `Intl.NumberFormat` in lumen-react, the final value shows as given.
        assert!(
            html.contains(&format!(
                r#"data-ui-animated-number-output="true">{text}</span>"#
            )),
            "{html}"
        );
        assert!(html.contains(&format!(r#"<span class="ui-sr-only">{text}</span>"#)));
    }
}

#[tokio::test]
async fn animated_number_with_finite_values_settles() {
    let html = settled_and_idle(|| rsx! { AnimatedNumber { value: 1250.0, from: 10.0 } }).await;

    assert!(html.contains(r#"<span class="ui-sr-only">1,250</span>"#));
}

#[test]
fn spotlight_starts_without_pointer_properties() {
    let html = settled(|| {
        rsx! { VisualEffect { variant: VisualEffectVariant::Spotlight, "Spot" } }
    });
    let style = attribute(&opening_tags(&html, "div")[0], "style").unwrap_or_default();

    assert_eq!(style, "--ui-effect-intensity:0.5");
}

#[test]
fn empty_labels_stay_decorative_like_lumen_react() {
    let html = dioxus_ssr::render_element(rsx! { Graphic { label: "", "G" } });
    let root = &opening_tags(&html, "div")[0];

    assert_eq!(attribute(root, "aria-hidden").as_deref(), Some("true"));
    assert_eq!(attribute(root, "role"), None);
}

#[test]
fn marquee_list_copies_its_children() {
    let html = dioxus_ssr::render_element(rsx! {
        Marquee { label: "Partners",
            for name in ["Acme", "Harbor", "Summit"] {
                li { key: "{name}", "{name}" }
            }
        }
    });

    assert_eq!(opening_tags(&html, "li").len(), 6);
    assert_eq!(opening_tags(&html, "ul").len(), 2);
}

#[test]
fn marquee_without_content_renders_nothing() {
    let html = dioxus_ssr::render_element(rsx! { Marquee {} });

    assert_eq!(
        opening_tags(&html, "div"),
        Vec::<Vec<(String, String)>>::new()
    );
}
