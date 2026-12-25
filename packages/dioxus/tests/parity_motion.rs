//! Markup parity with `@santi020k/lumen-react` for the motion group: particles, reveals, effects,
//! marquee, scroll motion, text motion, animated numbers, and brand decoration. See
//! `tests/support/mod.rs` for the normalization rules.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const FIXTURES: &str = include_str!("fixtures/motion.json");

#[test]
fn dioxus_markup_matches_lumen_react() {
    support::assert_group(FIXTURES, cases());
}

#[allow(clippy::too_many_lines, deprecated)]
fn cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "animated-logo-default",
            rsx! {
                AnimatedLogo {
                    svg { "aria-hidden": "true", view_box: "0 0 24 24" }
                }
            },
        ),
        (
            "animated-logo-sequence",
            rsx! { AnimatedLogo { animation: AnimatedLogoAnimation::Sequence, class: "extra", "Lumen" } },
        ),
        (
            "animated-number-default",
            rsx! { AnimatedNumber { value: 1234.5 } },
        ),
        (
            "animated-number-locale",
            rsx! { AnimatedNumber { decimals: 1, locale: "de-DE", value: 1_234_567.5 } },
        ),
        (
            "animated-number-negative",
            rsx! { AnimatedNumber { value: -2.5 } },
        ),
        (
            "animated-number-options",
            rsx! {
                AnimatedNumber {
                    class: "extra",
                    decimals: 2,
                    duration: MotionDuration::Scene,
                    from: 10,
                    prefix: "$",
                    suffix: " USD",
                    value: 42.125,
                }
            },
        ),
        (
            "animated-portrait",
            rsx! {
                AnimatedPortrait { class: "extra",
                    img { alt: "Portrait", src: "p.png" }
                }
            },
        ),
        ("backdrop-default", rsx! { Backdrop { "Content" } }),
        (
            "backdrop-options",
            rsx! {
                Backdrop {
                    class: "extra",
                    intensity: BackdropIntensity::Strong,
                    tone: BackdropTone::Neutral,
                    variant: BackdropVariant::Rays,
                    "Rays"
                }
            },
        ),
        ("graphic-default", rsx! { Graphic { "G" } }),
        (
            "graphic-labelled",
            rsx! {
                Graphic {
                    label: "Logo",
                    size: GraphicSize::Lg,
                    tone: GraphicTone::Accent,
                    variant: GraphicVariant::Grid,
                    "G"
                }
            },
        ),
        ("illustration-default", rsx! { Illustration {} }),
        (
            "illustration-error",
            rsx! { Illustration { variant: IllustrationVariant::Error } },
        ),
        (
            "illustration-offline",
            rsx! {
                Illustration {
                    class: "extra",
                    size: IllustrationSize::Lg,
                    tone: IllustrationTone::Neutral,
                    variant: IllustrationVariant::Offline,
                }
            },
        ),
        (
            "illustration-success-labelled",
            rsx! {
                Illustration {
                    label: "Done",
                    size: IllustrationSize::Sm,
                    tone: IllustrationTone::Brand,
                    variant: IllustrationVariant::Success,
                }
            },
        ),
        (
            "marquee-empty",
            rsx! { Marquee { items: vec![" ".to_string(), String::new()] } },
        ),
        (
            "marquee-items",
            rsx! { Marquee { items: vec!["Rust".to_string(), "Dioxus".to_string(), "Lumen".to_string()] } },
        ),
        (
            "marquee-items-accessible",
            rsx! {
                Marquee {
                    decorative: false,
                    direction: MarqueeDirection::Up,
                    duration: 12.5,
                    fade: true,
                    gap: MarqueeGap::Lg,
                    items: vec![
                        " Rust ".to_string(),
                        String::new(),
                        "Dioxus".to_string(),
                        "Lumen".to_string(),
                    ],
                    label: " Partners ",
                    outline: MarqueeOutline::Alternate,
                    pause_label: "Stop",
                    pause_on_hover: false,
                    separator: "/",
                    speed: MarqueeSpeed::Fast,
                }
            },
        ),
        (
            "marquee-list",
            rsx! {
                Marquee { label: "Partners",
                    li { "Acme" }
                    li { "Harbor" }
                }
            },
        ),
        (
            "marquee-list-decorative",
            rsx! {
                Marquee { decorative: true, speed: MarqueeSpeed::Slow,
                    li { "Acme" }
                }
            },
        ),
        (
            "marquee-no-control",
            rsx! {
                Marquee {
                    class: "extra",
                    duration: 1.0,
                    items: vec!["A".to_string(), "B".to_string()],
                    pause_control: false,
                    separator: "",
                    style: "color: red",
                }
            },
        ),
        (
            "motion-group",
            rsx! {
                MotionGroup { class: "list",
                    div { "data-ui-motion-key": "a", "A" }
                }
            },
        ),
        (
            "motion-group-options",
            rsx! { MotionGroup { duration: MotionGroupDuration::Slow, enter_exit: false, "B" } },
        ),
        (
            "parallax-clip-zoom",
            rsx! {
                Parallax {
                    clip: true,
                    from: -80.0,
                    style: "color: red",
                    to: 12.345,
                    zoom: 1.2,
                    "Frame"
                }
            },
        ),
        (
            "parallax-default",
            rsx! {
                Parallax {
                    img { alt: "", src: "a.png" }
                }
            },
        ),
        ("particles-default", rsx! { Particles {} }),
        (
            "particles-high-children",
            rsx! {
                Particles { class: "extra", density: ParticlesDensity::High,
                    span { "Hero" }
                }
            },
        ),
        (
            "reveal-group-default",
            rsx! {
                RevealGroup {
                    p { "One" }
                    p { "Two" }
                }
            },
        ),
        (
            "reveal-group-options",
            rsx! {
                RevealGroup {
                    animation: RevealAnimation::Scale,
                    class: "extra",
                    delay: 40,
                    distance: RevealDistance::Sm,
                    duration: MotionDuration::Fast,
                    once: false,
                    stagger: 120,
                    threshold: 0.5,
                    p { "One" }
                }
            },
        ),
        ("scroll-reveal-default", rsx! { ScrollReveal { "Content" } }),
        (
            "scroll-reveal-negative-delay",
            rsx! { ScrollReveal { animation: RevealAnimation::Rule, delay: -20, threshold: 0.4, "Rule" } },
        ),
        (
            "scroll-reveal-options",
            rsx! {
                ScrollReveal {
                    animation: RevealAnimation::Curtain,
                    class: "extra",
                    delay: 120,
                    distance: RevealDistance::Lg,
                    duration: MotionDuration::Entrance,
                    once: false,
                    style: "color: red",
                    threshold: 2,
                    "Curtain"
                }
            },
        ),
        (
            "split-text-chars-h2",
            rsx! {
                SplitText {
                    by: SplitTextBy::Char,
                    class: "extra",
                    duration: MotionDuration::Fast,
                    element: SplitTextElement::H2,
                    offset: 3,
                    stagger: 60,
                    text: "Hi there",
                    trigger: SplitTextTrigger::Load,
                }
            },
        ),
        (
            "split-text-default",
            rsx! { SplitText { text: "Ship it now" } },
        ),
        (
            "split-text-empty",
            rsx! { SplitText { text: "", trigger: SplitTextTrigger::None } },
        ),
        (
            "split-text-spaces",
            rsx! {
                SplitText {
                    element: SplitTextElement::P,
                    stagger: 0,
                    style: "color: red",
                    text: " Ship\u{a0}it  now ",
                }
            },
        ),
        (
            "text-roll-blank-chars",
            rsx! { TextRoll { mode: TextRollMode::Chars, text: "   " } },
        ),
        (
            "text-roll-chars",
            rsx! { TextRoll { mode: TextRollMode::Chars, stagger: 24.5, text: "Go on" } },
        ),
        (
            "text-roll-chars-style",
            rsx! {
                TextRoll {
                    class: "extra",
                    mode: TextRollMode::Chars,
                    stagger: 99.0,
                    style: "color: red",
                    text: "Hi",
                }
            },
        ),
        ("text-roll-line", rsx! { TextRoll { text: "Read more" } }),
        ("view-progress-default", rsx! { ViewProgress { "Bar" } }),
        (
            "view-progress-exit",
            rsx! { ViewProgress { class: "extra", range: ViewProgressRange::Exit, "Bar" } },
        ),
        ("visual-effect-default", rsx! { VisualEffect { "Hero" } }),
        (
            "visual-effect-grain-invalid",
            rsx! { VisualEffect { intensity: f64::NAN, variant: VisualEffectVariant::Grain } },
        ),
        (
            "visual-effect-spotlight",
            rsx! {
                VisualEffect {
                    animated: true,
                    class: "extra",
                    intensity: 2,
                    style: "min-height: 10rem",
                    variant: VisualEffectVariant::Spotlight,
                    "Spot"
                }
            },
        ),
    ]
}
