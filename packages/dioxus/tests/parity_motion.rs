//! Markup parity with `@santi020k/lumen-react` for the motion group: dots, the motion toggle,
//! reveals, effects, marquee, scroll motion, text motion, animated numbers, and brand decoration. See
//! `tests/support/mod.rs` for the normalization rules.
// cspell:words Ahorro crossorigin Escuchar España fetchpriority figcaption hecho llegar Lluvia Machu
// cspell:words Escribe Grabar mensaje Nota Otra Pausar Picchu Presupuesto Respuestas Rutas Todas Vuelos

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const FIXTURES: &str = include_str!("fixtures/motion.json");

#[test]
fn dioxus_markup_matches_lumen_react() {
    let mut all = cases();
    all.extend(dot_cases());
    all.extend(dot_surface_cases());
    all.extend(dot_status_cases());
    all.extend(dot_view_cases());
    all.extend(dot_chart_cases());
    all.extend(thread_cases());
    support::assert_group(FIXTURES, all);
}

fn thread_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "thread-dashed",
            rsx! { Thread { from: "source", to: "target", variant: ThreadVariant::Dashed } },
        ),
        (
            "thread-default",
            rsx! { Thread { from: "save", to: "saved" } },
        ),
        (
            "thread-options",
            rsx! {
                Thread {
                    class: "extra",
                    from: "plan \"a\"",
                    motion: ThreadMotion::Flow,
                    to: "plan <b>",
                    variant: ThreadVariant::Glow,
                }
            },
        ),
        (
            "thread-still",
            rsx! {
                Thread { from: "source", motion: ThreadMotion::None, to: "target", variant: ThreadVariant::Dotted }
            },
        ),
    ]
}

fn dot_cases() -> Vec<(&'static str, Element)> {
    vec![
        ("dot-border", rsx! { DotBorder { "Explore" } }),
        ("dot-burst", rsx! { DotBurst { "Explore" } }),
        (
            "dot-constellation",
            rsx! { DotConstellation { a { href: "#web", "data-dot-group": "Web", "Web" } } },
        ),
        (
            "dot-drawing",
            rsx! { DotDrawing { label: "Sketch", value: "33445566778899" } },
        ),
        (
            "dot-scroll",
            rsx! { DotScroll { paths: "M10 20H90V80H10ZM10 35H90M32 35V80M42 68L55 50L64 59L78 43|M31 7H69Q74 7 74 12V88Q74 93 69 93H31Q26 93 26 88V12Q26 7 31 7ZM40 14H60M42 86H58" } },
        ),
        ("dot-counter", rsx! { DotCounter { value: 280 } }),
        ("dot-dissolve", rsx! { DotDissolve { "Explore" } }),
        ("dot-magnet", rsx! { DotMagnet { text: "Lumen" } }),
        (
            "dot-page-transition",
            rsx! { DotPageTransition { text: "Guides", from: "Docs" } },
        ),
        ("dot-poster", rsx! { DotPoster { seed: "Aurora" } }),
        ("dot-reading-progress", rsx! { DotReadingProgress {  } }),
        ("dot-reveal", rsx! { DotReveal { "Explore" } }),
        ("dot-scramble", rsx! { DotScramble { text: "Hello" } }),
        (
            "dot-ticker",
            rsx! { DotTicker { text: "Design · Build · Share ·" } },
        ),
        (
            "dot-typography",
            rsx! { DotTypography { text: "Hello world" } },
        ),
        ("dot-scene", rsx! { DotScene { } }),
        ("dot-sequence", rsx! { DotSequence { } }),
        ("dot-geometry", rsx! { DotGeometry { } }),
        ("dot-audio", rsx! { DotAudio { } }),
        ("dot-physics", rsx! { DotPhysics { } }),
        ("dot-illustration", rsx! { DotIllustration { } }),
        ("dot-gradient", rsx! { DotGradient { } }),
        ("dot-signature", rsx! { DotSignature { } }),
        (
            "animation-timeline",
            rsx! { AnimationTimeline { "Editor" } },
        ),
        ("keyframe-editor", rsx! { KeyframeEditor { "Editor" } }),
        ("gradient-editor", rsx! { GradientEditor { "Editor" } }),
        ("canvas-toolbar", rsx! { CanvasToolbar { "Editor" } }),
        ("preset-gallery", rsx! { PresetGallery { "Editor" } }),
        ("dot-spectrum", rsx! { DotSpectrum { speed: 1.5 } }),
        (
            "dot-trail",
            rsx! { DotTrail { path: "M4 73C19 73 17 15 40 24S56 94 78 52L96 19" } },
        ),
        ("dot-transition", rsx! { DotTransition { "Explore" } }),
        ("dot-cursor", rsx! { DotCursor { "Move here" } }),
        (
            "dot-morph",
            rsx! { DotMorph { label: "Diamond", path: "M12 1 23 12 12 23 1 12Z" } },
        ),
        (
            "dot-text",
            rsx! { DotText { reveal: DotTextReveal::Rise, text: "Hello" } },
        ),
    ]
}

fn dot_surface_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "dot-field-backdrop",
            rsx! { DotField { backdrop: true, calm: false, density: DotDensity::Low, interactive: false } },
        ),
        ("dot-field-default", rsx! { DotField {} }),
        (
            "dot-field-options",
            rsx! {
                DotField { class: "extra", density: DotDensity::High, id: "hero", pattern: DotFieldPattern::Knot, speed: 1.5, tone: DotTone::Accent,
                    h2 { "Hero" }
                }
            },
        ),
        (
            "dot-shape-count",
            rsx! { DotShape { count: 12, text: "248" } },
        ),
        (
            "dot-shape-count-high",
            rsx! { DotShape { count: 9000, text: "9,000", tone: DotTone::Neutral } },
        ),
        (
            "dot-shape-count-zero",
            rsx! { DotShape { count: 0, text: "0" } },
        ),
        (
            "dot-shape-svg",
            rsx! {
                DotShape { class: "extra", interactive: false, label: "Lumen", tone: DotTone::Accent,
                    svg { "viewBox": "0 0 24 24",
                        path { d: "M4 4h16v16H4z" }
                    }
                }
            },
        ),
        ("dot-shape-text", rsx! { DotShape { text: "Lumen" } }),
        (
            "dot-surface-default",
            rsx! {
                DotSurface {
                    p { "Card" }
                }
            },
        ),
        (
            "dot-surface-error",
            rsx! {
                DotSurface {
                    class: "extra",
                    label: "Card declined",
                    status: DotSurfaceStatus::Error,
                    tone: DotTone::Neutral,
                }
            },
        ),
        (
            "dot-surface-ready",
            rsx! {
                DotSurface { label: "Card added", status: DotSurfaceStatus::Ready, tone: DotTone::Accent, "Card" }
            },
        ),
        (
            "dot-veil-default",
            rsx! {
                DotVeil { label: "the ending",
                    p { "It was a dream." }
                }
            },
        ),
        (
            "dot-veil-open",
            rsx! {
                DotVeil {
                    class: "extra",
                    default_open: true,
                    id: "answer",
                    label: "the answer",
                    labels: DotVeilLabels {
                        hide: Some("Cover {label} again".into()),
                        show: Some("Reveal {label}".into()),
                    },
                    tone: DotTone::Accent,
                    "42"
                }
            },
        ),
        ("motion-toggle-default", rsx! { MotionToggle {} }),
        (
            "motion-toggle-options",
            rsx! { MotionToggle { class: "extra", id: "motion", label: "Stop the dots", storage_key: "site" } },
        ),
    ]
}

/// The same amounts, routes and items as `scripts/dioxus-fixtures/motion.mjs`.
fn flow_sources() -> Vec<DotFlowItem> {
    vec![
        DotFlowItem::new("Salary", 3200.0).with_value_label("€3,200"),
        DotFlowItem::new("Refund", 140.5).with_status(DotFlowStatus::Pending),
        DotFlowItem::new(" ", 9.0),
    ]
}

fn flow_targets() -> Vec<DotFlowItem> {
    vec![
        DotFlowItem::new("Rent", 1100.0).with_id("home"),
        DotFlowItem::new("Food", 480.0),
        DotFlowItem::new("Food", 1.0 / 3.0),
        DotFlowItem::new("Nothing", 0.0),
    ]
}

fn globe_routes() -> Vec<DotGlobeRoute> {
    vec![
        DotGlobeRoute::new("co", "JP").with_status(DotGlobeRouteStatus::Done),
        DotGlobeRoute::new("CO", "ES"),
        DotGlobeRoute::new(
            DotGlobePlace::at(4.6097, -74.0817),
            DotGlobePlace::named("Oslo", 59.91, 10.75),
        ),
        DotGlobeRoute::new("CO", "PE")
            .with_id("trip")
            .with_label("Machu Picchu")
            .with_status(DotGlobeRouteStatus::Done),
        DotGlobeRoute::new("CO", "AR").with_id("trip"),
        DotGlobeRoute::new("CO", "CO"),
        DotGlobeRoute::new("CO", "XX"),
    ]
}

fn chart_items() -> Vec<DotChartItem> {
    let reply = |city: &str, answer: &str| {
        DotChartItem::new()
            .with_field("city", city)
            .with_field("answer", answer)
    };

    vec![
        reply("Bogotá", "yes").with_label("Ana \"A\""),
        reply("Lima", "no").with_label("Luis"),
        reply("Quito", "yes").with_pending(true),
        DotChartItem::new().with_field("city", "Lima"),
        reply("", "maybe <later>").with_label("Eva"),
    ]
}

#[allow(clippy::too_many_lines)]
fn dot_view_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "dot-flow-default",
            rsx! { DotFlow { from: flow_sources(), label: "Budget", to: flow_targets() } },
        ),
        (
            "dot-flow-empty",
            rsx! { DotFlow { from: vec![], label: "Budget", to: vec![] } },
        ),
        (
            "dot-flow-options",
            rsx! {
                DotFlow {
                    class: "extra",
                    from: flow_sources(),
                    from_label: "Entra",
                    id: "budget",
                    interactive: false,
                    label: "Presupuesto",
                    pending_label: "Por llegar",
                    to: vec![DotFlowItem::new("Ahorro", 5000.0).with_status(DotFlowStatus::Pending)],
                    to_label: "Sale",
                    tone: DotTone::Neutral,
                    unit: 12.5,
                }
            },
        ),
        (
            "dot-globe-default",
            rsx! { DotGlobe { label: "Flights", routes: globe_routes() } },
        ),
        (
            "dot-globe-options",
            rsx! {
                DotGlobe {
                    class: "extra",
                    country_labels: vec![
                        ("ES".to_string(), "España".to_string()),
                        ("JP".to_string(), " ".to_string()),
                    ],
                    interactive: false,
                    label: "Vuelos",
                    labels: DotGlobeLabels {
                        done: "hecho".into(),
                        list: "Rutas".into(),
                        planned: " ".into(),
                        route: "{from} → {to} ({status})".into(),
                        ..DotGlobeLabels::default()
                    },
                    routes: globe_routes(),
                    selected: "CO-JP",
                    tone: DotTone::Accent,
                }
            },
        ),
        (
            "dot-image-default",
            rsx! { DotImage { alt: "Harbor", src: "harbor.jpg" } },
        ),
        (
            "dot-image-options",
            rsx! {
                DotImage {
                    alt: "",
                    class: "extra",
                    crossorigin: "anonymous",
                    decoding: "sync",
                    fetchpriority: "high",
                    height: "480",
                    id: "cover",
                    interactive: false,
                    loading: ImageLoading::Eager,
                    sizes: "100vw",
                    src: "https://example.com/a.jpg?w=640&q=80",
                    srcset: "a.jpg 1x, b.jpg 2x",
                    tone: DotTone::Accent,
                    variant: DotImageVariant::Theme,
                    width: "640",
                }
            },
        ),
        ("dot-progress-default", rsx! { DotProgress {} }),
        (
            "dot-progress-pending",
            rsx! {
                DotProgress {
                    count: 12,
                    label: "Trip savings",
                    max: 900.0,
                    pending: 80.0,
                    style: "color: red",
                    tone: DotTone::Accent,
                    value: 620.0,
                    value_label: "€620 of €900, €80 on the way",
                }
            },
        ),
        (
            "dot-progress-svg",
            rsx! {
                DotProgress { class: "extra", max: -4.0, pending: 90.0, value: 33.3,
                    svg { "viewBox": "0 0 24 24",
                        path { d: "M4 4h16v16H4z" }
                    }
                }
            },
        ),
        (
            "dot-wave-default",
            rsx! { DotWave { label: "Rain", src: "rain.mp3" } },
        ),
        (
            "dot-wave-options",
            rsx! {
                DotWave {
                    class: "extra",
                    duration: 3723.4,
                    id: "rain",
                    label: "Lluvia",
                    labels: DotWaveLabels {
                        pause: "Pausar".into(),
                        play: "Escuchar".into(),
                        position: "{current} de {duration}".into(),
                        seek: " ".into(),
                    },
                    peaks: vec![0.0, 0.126, 1.0 / 3.0, 1.0, 7.0, -2.0, f64::NAN],
                    preload: DotWavePreload::None,
                    src: "rain.mp3",
                    tone: DotTone::Neutral,
                }
            },
        ),
        (
            "voice-recorder-default",
            rsx! { VoiceRecorder { label: "Voice note", name: "voice" } },
        ),
        (
            "voice-recorder-options",
            rsx! {
                VoiceRecorder {
                    disabled: true,
                    fallback: "Escribe un mensaje.",
                    label: "Nota de voz",
                    labels: vec![
                        ("record".into(), "Grabar \"ya\"".into()),
                        ("pause".into(), "Pausar".into()),
                    ],
                    max_seconds: 12.5,
                    name: "nota",
                }
            },
        ),
    ]
}

fn dot_chart_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "dot-chart-children",
            rsx! {
                DotChart { class: "extra", data: vec![], group_by: "city", id: "empty", label: "Replies",
                    figcaption { "No replies yet" }
                }
            },
        ),
        (
            "dot-chart-default",
            rsx! { DotChart { data: chart_items()[..2].to_vec(), label: "Replies" } },
        ),
        (
            "dot-chart-fields",
            rsx! {
                DotChart { color_by: "answer", data: chart_items(), group_by: "city", label: "Replies" }
            },
        ),
        (
            "dot-chart-labels",
            rsx! {
                DotChart {
                    color_by: "answer",
                    data: chart_items(),
                    label: "Respuestas",
                    other_label: "Otra",
                    pending_label: "Pendiente",
                    tone: DotTone::Accent,
                    total_label: "Todas",
                }
            },
        ),
        (
            "dot-chart-same-field",
            rsx! { DotChart { color_by: "city", data: chart_items(), group_by: "city", label: "Replies" } },
        ),
        (
            "dot-chart-styles",
            rsx! {
                DotChart {
                    color_by: "day",
                    data: (0..8).map(|day| DotChartItem::new().with_field("day", day)).collect::<Vec<_>>(),
                    label: "Days",
                }
            },
        ),
    ]
}

/// Every pattern and size, so the ported lattice is compared dot by dot.
fn dot_status_cases() -> Vec<(&'static str, Element)> {
    use DotStatusPattern::{Orbit, Ripple, Scan};
    use DotStatusSize::{Lg, Md, Sm};

    let lattices = [
        ("dot-status-ripple-sm", Ripple, Sm),
        ("dot-status-ripple-md", Ripple, Md),
        ("dot-status-ripple-lg", Ripple, Lg),
        ("dot-status-orbit-sm", Orbit, Sm),
        ("dot-status-orbit-md", Orbit, Md),
        ("dot-status-orbit-lg", Orbit, Lg),
        ("dot-status-scan-sm", Scan, Sm),
        ("dot-status-scan-md", Scan, Md),
        ("dot-status-scan-lg", Scan, Lg),
    ];
    let mut cases = vec![
        ("dot-status-default", rsx! { DotStatus {} }),
        (
            "dot-status-error",
            rsx! { DotStatus { class: "extra", label: "Card declined", status: DotStatusState::Error } },
        ),
        (
            "dot-status-success",
            rsx! { DotStatus { label: "", status: DotStatusState::Success, tone: DotStatusTone::Inherit } },
        ),
    ];

    cases
        .extend(lattices.map(|(name, pattern, size)| (name, rsx! { DotStatus { pattern, size } })));
    cases
}

#[allow(deprecated, clippy::too_many_lines)]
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
