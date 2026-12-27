//! Gallery section: motion, brand, and decoration: `DotCursor`, `DotText`, `DotMorph`,
//! `DotField`, `DotSurface`, `DotVeil`,
//! `DotStatus`, `DotShape`, `DotImage`, `DotProgress`, `DotGlobe`, `DotFlow`, `DotChart`,
//! `DotWave`, `Thread`, `VoiceRecorder`, `MotionToggle`, `RevealGroup`, `ScrollReveal`, `VisualEffect`, `Marquee`, `Parallax`,
//! `ViewProgress`, `MotionGroup`, `TextRoll`, `SplitText`, `AnimatedNumber`, `Backdrop`, `Graphic`,
//! `AnimatedLogo`, `AnimatedPortrait`, `Illustration`, and the deprecated `Particles`.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const EFFECTS: [(VisualEffectVariant, &str); 4] = [
    (VisualEffectVariant::Mesh, "Mesh"),
    (VisualEffectVariant::Aurora, "Aurora"),
    (VisualEffectVariant::Spotlight, "Spotlight"),
    (VisualEffectVariant::Grain, "Grain"),
];

const ILLUSTRATIONS: [(IllustrationVariant, &str); 4] = [
    (IllustrationVariant::Empty, "No projects yet"),
    (IllustrationVariant::Success, "Published"),
    (IllustrationVariant::Error, "Build failed"),
    (IllustrationVariant::Offline, "You are offline"),
];

const ROW: &str = "display: flex; flex-wrap: wrap; gap: 12px; align-items: center;";

/// A picture the gallery can draw without a network request.
const PICTURE: &str = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' \
    viewBox='0 0 480 320' width='480' height='320'><rect width='480' height='320' fill='%230f766e'/>\
    <circle cx='340' cy='110' r='56' fill='%23fde68a'/>\
    <path d='M0 320 150 130 270 260 340 190 480 320z' fill='%231e293b'/></svg>";

/// An empty sound. The peaks and the length come from the example.
const SOUND: &str =
    "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

/// The guests of the `DotChart`, as name, city, and answer. Two haven't answered yet.
const GUESTS: [(&str, &str, &str); 8] = [
    ("Ana", "Bogotá", "Yes"),
    ("Luis", "Lima", "No"),
    ("Eva", "Lima", "Yes"),
    ("Tom", "Quito", ""),
    ("Mia", "Lima", "Yes"),
    ("Leo", "Bogotá", ""),
    ("Ida", "Quito", "Yes"),
    ("Sam", "Lima", "No"),
];

/// The dot components that show data, a picture, or a sound.
#[component]
fn DotViews() -> Element {
    let mut saved = use_signal(|| 620.0);
    let mut by_answer = use_signal(|| false);
    let mut selected = use_signal(|| "CO-JP");
    let guests: Vec<DotChartItem> = GUESTS
        .iter()
        .map(|(name, city, answer)| {
            DotChartItem::new()
                .with_label(*name)
                .with_field("city", city)
                .with_field("answer", answer)
                .with_pending(answer.is_empty())
        })
        .collect();

    rsx! {
        div { style: "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px;",
            DotImage { alt: "Sun over two hills", height: "320", src: PICTURE, width: "480" }
            DotProgress {
                label: "Trip savings",
                max: 1000.0,
                pending: 80.0,
                value: saved(),
                value_label: "€{saved} of €1000, €80 on the way",
            }
        }
        div { style: ROW,
            Button { onclick: move |_| saved += 40.0, "Save €40" }
            Button {
                variant: ButtonVariant::Secondary,
                onclick: move |_| {
                    let next = if selected() == "CO-JP" { "CO-ES" } else { "CO-JP" };
                    selected.set(next);
                },
                "Next trip"
            }
            Button {
                variant: ButtonVariant::Secondary,
                onclick: move |_| by_answer.toggle(),
                if by_answer() { "Group by city" } else { "Group by answer" }
            }
        }
        DotGlobe {
            label: "Trips this year",
            routes: vec![
                DotGlobeRoute::new("CO", "ES").with_status(DotGlobeRouteStatus::Done),
                DotGlobeRoute::new("CO", "JP"),
            ],
            selected: selected(),
        }
        DotFlow {
            from: vec![
                DotFlowItem::new("Salary", 3200.0).with_value_label("€3,200"),
                DotFlowItem::new("Refund", 140.0)
                    .with_status(DotFlowStatus::Pending)
                    .with_value_label("€140"),
            ],
            label: "Budget for July",
            to: vec![
                DotFlowItem::new("Rent", 1100.0).with_value_label("€1,100"),
                DotFlowItem::new("Food", 640.0).with_value_label("€640"),
                DotFlowItem::new("Savings", 1600.0).with_value_label("€1,600"),
            ],
        }
        DotChart {
            color_by: "answer",
            data: guests,
            group_by: if by_answer() { "answer" } else { "city" },
            label: "Guests",
            other_label: "No answer",
        }
        DotWave {
            duration: 42.0,
            label: "Rain in the old town",
            peaks: (0..90_u8)
                .map(|step| 0.55 + 0.4 * (f64::from(step) * 0.7).sin() * (f64::from(step) * 0.13).cos())
                .collect::<Vec<_>>(),
            src: SOUND,
        }
        VoiceRecorder { label: "Voice note", max_seconds: 30.0, name: "voice" }
    }
}

/// The dot components, with one status driving the loader and the surface.
#[component]
fn Dots() -> Element {
    let mut step = use_signal(|| 0usize);
    let mut attendees = use_signal(|| 248);
    let mut favorites = use_signal(|| 0);
    let (status, surface, label) = match step() % 3 {
        0 => (
            DotStatusState::Pending,
            DotSurfaceStatus::Pending,
            "Adding card",
        ),
        1 => (
            DotStatusState::Success,
            DotSurfaceStatus::Ready,
            "Card added",
        ),
        _ => (
            DotStatusState::Error,
            DotSurfaceStatus::Error,
            "Card declined",
        ),
    };

    rsx! {
        DotField { style: "padding: 32px; border-radius: 16px;",
            div { style: ROW,
                strong { "Dots flow around this content." }
                MotionToggle {}
            }
        }

        div { style: ROW,
            DotSurface { label, status: surface, style: "width: 260px;",
                Card {
                    CardContent { "Visa ending in 4242" }
                }
            }
            for pattern in [DotStatusPattern::Ripple, DotStatusPattern::Orbit, DotStatusPattern::Scan] {
                DotStatus { key: "{pattern.as_str()}", pattern, status }
            }
            Button { onclick: move |_| step += 1, "Next status" }
        }

        DotVeil { label: "the ending", style: "max-width: 260px;",
            p { "The lighthouse keeper wrote every letter." }
        }

        DotBorder { Button { "Hover here" } }
        DotBurst { Button { "Celebrate" } }
        DotConstellation { a { href: "#web", "data-dot-group": "Web", "Web" } }
        DotDrawing { label: "Sketch", value: "33445566778899" }
        DotScroll { paths: "M10 20H90V80H10ZM10 35H90M32 35V80M42 68L55 50L64 59L78 43|M31 7H69Q74 7 74 12V88Q74 93 69 93H31Q26 93 26 88V12Q26 7 31 7ZM40 14H60M42 86H58" }
        DotCounter { value: 280 }
        DotDissolve { "Explore" }
        DotMagnet { text: "Lumen" }
        DotPageTransition { text: "Guides", from: "Docs" }
        DotPoster { seed: "Aurora" }
        DotReadingProgress {  }
        DotReveal { "Explore" }
        DotScramble { text: "Hello" }
        DotTicker { text: "Design · Build · Share ·" }
        DotTypography { text: "Hello world" }
        DotScene { }
        DotSequence { }
        DotGeometry { }
        DotAudio { }
        DotPhysics { }
        DotIllustration { }
        DotGradient { }
        DotSignature { }
        AnimationTimeline { "Editor" }
        KeyframeEditor { "Editor" }
        GradientEditor { "Editor" }
        CanvasToolbar { "Editor" }
        PresetGallery { "Editor" }
        DotSpectrum { speed: 1.5 }
        DotTrail { path: "M4 73C19 73 17 15 40 24S56 94 78 52L96 19" }
        div { style: "position: relative; display: flex; gap: 96px; align-items: center;",
            Button { id: "gallery-thread-save", onclick: move |_| favorites += 1, "Save" }
            Badge { id: "gallery-thread-saved", role: "status", "Favorites {favorites}" }
            Thread { from: "gallery-thread-save", to: "gallery-thread-saved" }
        }
        div { style: "position: relative; display: flex; gap: 96px; align-items: center;",
            Badge { id: "gallery-thread-source", "Source" }
            Badge { id: "gallery-thread-target", "Target" }
            Thread {
                from: "gallery-thread-source",
                to: "gallery-thread-target",
                variant: ThreadVariant::Dotted,
                motion: ThreadMotion::Flow,
            }
        }
        DotTransition { p { "{label}" } }
        DotCursor { style: ROW,
            DotText { text: "Lumen", reveal: DotTextReveal::Rise, style: "font-size: 64px;" }
            DotMorph {
                style: "width: 96px;",
                label: if step() % 2 == 0 { "Diamond" } else { "Square" },
                path: if step() % 2 == 0 { "M12 1 23 12 12 23 1 12Z" } else { "M2 2H22V22H2Z" },
            }
        }
        div { style: ROW,
            DotShape { style: "font-size: 72px; font-weight: 800;", text: attendees().to_string() }
            Button { onclick: move |_| attendees += 1, "Add an attendee" }
        }
    }
}

/// Every motion component in its common states.
#[allow(deprecated)]
#[component]
pub fn MotionSection() -> Element {
    let mut revenue = use_signal(|| 12_480.0);
    let mut effect = use_signal(|| 0usize);
    let mut illustration = use_signal(|| 0usize);
    let mut releases = use_signal(|| vec!["v6.0", "v5.4", "v5.3"]);
    let (effect_variant, effect_name) = EFFECTS[effect() % EFFECTS.len()];
    let (artwork, artwork_label) = ILLUSTRATIONS[illustration() % ILLUSTRATIONS.len()];

    rsx! {
        section { style: "display: flex; flex-direction: column; gap: 20px;",
            h2 { class: "ui-label", "Motion" }

            ScrollReveal { animation: RevealAnimation::SlideUp,
                Card {
                    CardHeader {
                        CardTitle { "Scroll reveal" }
                        CardDescription { "Slides in once it enters the viewport on the web and desktop." }
                    }
                }
            }

            RevealGroup {
                stagger: 120,
                style: "display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px;",
                Card { CardContent { "Design tokens" } }
                Card { CardContent { "Components" } }
                Card { CardContent { "Native adapters" } }
            }

            SplitText {
                element: SplitTextElement::H3,
                by: SplitTextBy::Char,
                trigger: SplitTextTrigger::Load,
                text: "Ship interfaces that feel alive",
            }

            div { style: ROW,
                a { class: "ui-button ui-button--secondary", href: "#motion",
                    TextRoll { mode: TextRollMode::Chars, text: "Read the motion guide" }
                }
                a { href: "#motion", TextRoll { text: "Line roll" } }
            }

            div { style: ROW,
                strong {
                    AnimatedNumber { value: revenue(), prefix: "$", duration: MotionDuration::Entrance }
                }
                Button {
                    variant: ButtonVariant::Secondary,
                    onclick: move |_| revenue += 1_250.0,
                    "Record a sale"
                }
            }

            Marquee {
                decorative: false,
                fade: true,
                items: vec![
                    "Astro".to_string(),
                    "React".to_string(),
                    "Web Components".to_string(),
                    "SwiftUI".to_string(),
                    "Compose".to_string(),
                    "Dioxus".to_string(),
                ],
                label: "Supported frameworks",
                outline: MarqueeOutline::Alternate,
            }
            Marquee { label: "Partners", direction: MarqueeDirection::End, speed: MarqueeSpeed::Slow,
                li { "Acme" }
                li { "Harbor" }
                li { "Summit" }
                li { "Umbrella" }
            }

            VisualEffect {
                variant: effect_variant,
                animated: true,
                intensity: 0.7,
                style: "min-height: 140px; border-radius: 16px; padding: 20px;",
                div { style: "display: flex; flex-direction: column; gap: 12px; position: relative;",
                    strong { "{effect_name} effect" }
                    div {
                        Button { onclick: move |_| effect += 1, "Next effect" }
                    }
                }
            }

            Dots {}
            DotViews {}

            Particles { density: ParticlesDensity::Low,
                div { style: "padding: 24px;", "Particles drift behind this content." }
            }

            div { style: "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;",
                Parallax { clip: true, zoom: 1.2, style: "height: 140px; border-radius: 12px;",
                    div { class: "ui-card", style: "height: 100%; display: grid; place-items: center;", "Parallax layer" }
                }
                ViewProgress { range: ViewProgressRange::Entry,
                    div { class: "ui-card", style: "height: 140px; display: grid; place-items: center;",
                        "Scrubs --ui-view-progress"
                    }
                }
            }

            div { style: "display: flex; flex-direction: column; gap: 8px;",
                MotionGroup { style: "display: flex; gap: 8px;",
                    for release in releases() {
                        Badge { key: "{release}", "data-ui-motion-key": release, "{release}" }
                    }
                }
                div {
                    Button {
                        variant: ButtonVariant::Outline,
                        onclick: move |_| releases.write().rotate_left(1),
                        "Rotate releases"
                    }
                }
            }

            Backdrop { variant: BackdropVariant::Grid, tone: BackdropTone::Accent,
                div { style: "padding: 24px; display: flex; align-items: center; gap: 16px;",
                    Graphic { label: "Lumen", variant: GraphicVariant::Orbit,
                        Icon { name: "sparkles" }
                    }
                    Graphic { size: GraphicSize::Sm, tone: GraphicTone::Neutral, variant: GraphicVariant::Grid,
                        Icon { name: "layers" }
                    }
                    AnimatedLogo { animation: AnimatedLogoAnimation::Sequence, aria_label: "Lumen UI", role: "img",
                        svg { "aria-hidden": "true", view_box: "0 0 64 64", width: "32", height: "32",
                            rect { "data-ui-logo-pop": "", width: "64", height: "64", rx: "14", fill: "#0f172a" }
                            path {
                                "data-ui-logo-draw": "",
                                "pathLength": "100",
                                style: "--ui-logo-delay: 300ms;",
                                d: "M15 16V47H24 M33 28V40C33 46 36.5 49 42 49S51 46 51 40V28",
                                fill: "none",
                                stroke: "#f8fafc",
                                stroke_width: "6.5",
                                stroke_linecap: "round",
                                stroke_linejoin: "round",
                            }
                            circle { "data-ui-logo-pop": "", style: "--ui-logo-delay: 700ms;", cx: "51", cy: "16", r: "4", fill: "#f59e0b" }
                        }
                    }
                }
            }

            AnimatedPortrait { style: "max-width: 220px;",
                div { class: "ui-animated-portrait__card",
                    Avatar { fallback: "SL", alt: "Santiago" }
                }
            }

            div { style: ROW,
                Illustration { variant: artwork, label: artwork_label, size: IllustrationSize::Lg }
                Button {
                    variant: ButtonVariant::Ghost,
                    onclick: move |_| illustration += 1,
                    "{artwork_label}: next state"
                }
            }
        }
    }
}
