//! Markup parity with `@santi020k/lumen-react` for the content group: text, conversation, code,
//! media, formatting, QR codes, testimonials, and secret values. See `tests/support/mod.rs` for
//! the normalization rules.
//!
//! One documented deviation is normalized here: components that own their behavior mark their
//! root with `data-ui-owner="dioxus"` where lumen-react writes `data-ui-owner="react"`. The
//! attribute only tells Lumen's web runtime to leave the element alone; its value is not styled.
//! Dioxus also escapes `&`, `"`, `<`, and `>` as numeric entities (`&#38;`, `&#34;`, `&#60;`,
//! `&#62;`), which are rewritten to the named entities before comparing because the shared
//! harness only decodes those.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{fixtures, normalize_generated_ids, tokenize};

const FIXTURES: &str = include_str!("fixtures/content.json");

/// A named case. Cases build their element inside a running virtual DOM, because event handlers
/// and callbacks need the Dioxus runtime.
type Case = (&'static str, fn() -> Element);

fn build_case(build: fn() -> Element) -> Element {
    build()
}

/// Renders a case with the owner marker rewritten to lumen-react's value.
fn dioxus_markup(build: fn() -> Element) -> String {
    let mut dom = VirtualDom::new_with_props(build_case, build);
    dom.rebuild_in_place();

    dioxus_ssr::render(&dom)
        .replace(r#"data-ui-owner="dioxus""#, r#"data-ui-owner="react""#)
        .replace("&#38;", "&amp;")
        .replace("&#34;", "&quot;")
        .replace("&#60;", "&lt;")
        .replace("&#62;", "&gt;")
}

#[test]
fn dioxus_markup_matches_lumen_react() {
    let fixtures = fixtures(FIXTURES);
    let cases = cases();
    let names: Vec<&str> = cases.iter().map(|(name, _)| *name).collect();

    for fixture in fixtures.keys() {
        assert!(
            names.contains(&fixture.as_str()),
            "fixture {fixture} has no Dioxus case"
        );
    }

    let mut failures = Vec::new();

    for (name, element) in cases {
        let react = fixtures.get(name).unwrap_or_else(|| {
            panic!("missing fixture {name}; run pnpm run generate:dioxus-fixtures")
        });
        let dioxus = dioxus_markup(element);

        if tokenize(&normalize_generated_ids(&dioxus)) != tokenize(&normalize_generated_ids(react))
        {
            failures.push(format!("{name}\n dioxus: {dioxus}\n  react: {react}"));
        }
    }

    assert!(
        failures.is_empty(),
        "{} parity failures:\n{}",
        failures.len(),
        failures.join("\n")
    );
}

fn photo(alt: &str) -> Element {
    let src = format!("/{}.png", alt.to_lowercase().replace(' ', "-"));

    rsx! { img { alt: alt.to_string(), src } }
}

fn code_items() -> Vec<CodeTabsItem> {
    vec![
        CodeTabsItem::new("npm", "npm install @santi020k/lumen").language("bash"),
        CodeTabsItem::new("pnpm", "pnpm add @santi020k/lumen").language("bash"),
    ]
}

fn terminal_lines() -> Vec<TerminalLine> {
    vec![
        TerminalLine::command("pnpm install"),
        TerminalLine::output("Done in 2.1s").tone(TerminalLineTone::Success),
        TerminalLine::comment("# start the docs"),
        TerminalLine::command("pnpm run dev"),
    ]
}

fn testimonial_items() -> Vec<TestimonialGroupItem> {
    vec![
        TestimonialGroupItem {
            author_role: Some("Analyst".into()),
            initials: Some("AL".into()),
            ..TestimonialGroupItem::new("Ada Lovelace", "It reads well.")
        },
        TestimonialGroupItem {
            context: Some("Compiler team".into()),
            ..TestimonialGroupItem::new("Grace Hopper", "Ship it.")
        },
        TestimonialGroupItem {
            avatar_src: Some("/alan.png".into()),
            cite: Some("https://example.com/quote".into()),
            ..TestimonialGroupItem::new("Alan Turing", "Clear.")
        },
    ]
}

#[allow(clippy::too_many_lines, deprecated)]
fn cases() -> Vec<Case> {
    vec![
        ("agenda-default", || {
            rsx! { Agenda { aria_label: "Today", ol { li { "09:00 Standup" } } } }
        }),
        ("agenda-glass", || {
            rsx! { Agenda { class: "extra", glass: Glass::Subtle, "Agenda" } }
        }),
        (
            "attachment-article",
            || rsx! { Attachment { "report.pdf" } },
        ),
        ("attachment-link-glass", || {
            rsx! { Attachment { glass: true, href: "/files/report.pdf", "report.pdf" } }
        }),
        ("attachment-list", || {
            rsx! { AttachmentList { aria_label: "Files", li { "diagram.png" } } }
        }),
        ("attachment-preview-ready", || {
            rsx! { AttachmentPreview { alt: "Diagram", caption: rsx! { "diagram.png" }, src: "/diagram.png" } }
        }),
        ("attachment-preview-unavailable", || {
            rsx! {
                AttachmentPreview {
                    actions: rsx! { Button { "Download" } },
                    alt: "Report",
                    content_type: "application/pdf",
                    src: "/report.pdf",
                }
            }
        }),
        ("attachment-preview-loading", || {
            rsx! {
                AttachmentPreview {
                    alt: "Chart",
                    labels: AttachmentPreviewLabels { loading: Some("Fetching".into()), ..AttachmentPreviewLabels::default() },
                    src: "/chart.png",
                    state: AttachmentPreviewState::Loading,
                }
            }
        }),
        ("attachment-preview-error", || {
            rsx! {
                AttachmentPreview { alt: "Chart", class: "extra", state: AttachmentPreviewState::Error, "Retry later" }
            }
        }),
        ("bubble-default", || rsx! { Bubble { "Hello" } }),
        ("bubble-user-glass", || {
            rsx! { Bubble { from: MessageFrom::User, glass: Glass::Strong, "Hi" } }
        }),
        (
            "code-inline",
            || rsx! { lumen_dioxus::Code { "npm install" } },
        ),
        ("code-inline-code-prop", || {
            rsx! { lumen_dioxus::Code { class: "extra", code: "let x = 1", language: "ts", theme: CodeTheme::Lumen } }
        }),
        ("code-block-plain", || {
            rsx! { lumen_dioxus::Code { variant: CodeVariant::Block, "plain text" } }
        }),
        ("code-block-tokens", || {
            rsx! {
                lumen_dioxus::Code { code: "const answer = 42 // the answer", language: "ts", variant: CodeVariant::Block }
            }
        }),
        ("code-block-copy-label", || {
            rsx! {
                lumen_dioxus::Code {
                    code: "pnpm add @santi020k/lumen",
                    copy: true,
                    label: "Install",
                    language: "bash",
                    variant: CodeVariant::Block,
                }
            }
        }),
        ("code-block-editorial", || {
            rsx! {
                lumen_dioxus::Code {
                    appearance: CodeAppearance::Editorial,
                    code: String::from(r#"{ "name": "lumen" }"#),
                    copy: true,
                    copy_label: "Copy JSON",
                    language: "json",
                    theme: CodeTheme::Santi020k,
                    variant: CodeVariant::Block,
                    wrap: true,
                }
            }
        }),
        ("code-block-highlighted", || {
            rsx! {
                lumen_dioxus::Code { highlighted: true, label: "Prebuilt", variant: CodeVariant::Block,
                    pre { code { "x" } }
                }
            }
        }),
        ("code-tabs", || {
            rsx! { CodeTabs { items: code_items(), storage_key: "package-manager" } }
        }),
        ("code-tabs-initial", || {
            rsx! {
                CodeTabs { aria_label: "Install", copy: false, initial_value: "pnpm", items: code_items(), wrap: false }
            }
        }),
        (
            "cover-image-default",
            || rsx! { CoverImage { {photo("Cover")} } },
        ),
        ("cover-image-hover-gradient", || {
            rsx! { CoverImage { class: "extra", hover: true, show_bottom_gradient: true, {photo("Cover")} } }
        }),
        ("device-frame-default", || rsx! { DeviceFrame { "Screen" } }),
        ("device-frame-iphone-landscape", || {
            rsx! {
                DeviceFrame {
                    color: "#ff0000",
                    device: DeviceFrameDevice::Iphone,
                    orientation: DeviceFrameOrientation::Landscape,
                    scroll: false,
                    tone: DeviceFrameTone::Light,
                    "Phone"
                }
            }
        }),
        ("device-frame-custom-size", || {
            rsx! {
                DeviceFrame {
                    color: "red",
                    device: DeviceFrameDevice::Tablet,
                    screen_height: 600.0,
                    screen_width: 900.0,
                    "Tablet"
                }
            }
        }),
        ("eyebrow", || rsx! { Eyebrow { "New release" } }),
        (
            "floating-badge",
            || rsx! { FloatingBadge { class: "extra", "3" } },
        ),
        (
            "floating-badge-placement",
            || rsx! { FloatingBadge { placement: FloatingBadgePlacement::TopEnd, "3" } },
        ),
        ("formatted-date", || {
            rsx! { FormattedDate { date_time: "2026-12-01", "Dec 1, 2026" } }
        }),
        (
            "formatted-number-decimal",
            || rsx! { FormattedNumber { value: 1234.5 } },
        ),
        ("formatted-number-compact-currency", || {
            rsx! {
                FormattedNumber {
                    currency: "USD",
                    format: FormattedNumberFormat::Currency,
                    notation: FormattedNumberNotation::Compact,
                    value: 1234,
                }
            }
        }),
        ("formatted-number-percent", || {
            rsx! { FormattedNumber { format: FormattedNumberFormat::Percent, maximum_fraction_digits: 1.0, value: 0.256 } }
        }),
        ("formatted-number-unit", || {
            rsx! { FormattedNumber { format: FormattedNumberFormat::Unit, unit: "kilobyte", value: 12 } }
        }),
        ("formatted-number-string-sign", || {
            rsx! { FormattedNumber { class: "extra", sign_display: FormattedNumberSignDisplay::Always, value: "2e3" } }
        }),
        ("formatted-number-currency-code", || {
            rsx! {
                FormattedNumber {
                    currency: "EUR",
                    currency_display: FormattedNumberCurrencyDisplay::Code,
                    format: FormattedNumberFormat::Currency,
                    value: -9.5,
                }
            }
        }),
        (
            "formatted-number-invalid",
            || rsx! { FormattedNumber { value: "abc" } },
        ),
        ("formatted-number-fallback", || {
            rsx! { FormattedNumber { fallback: "n/a", value: f64::NAN } }
        }),
        (
            "image-default",
            || rsx! { Image { alt: "Team", src: "/team.jpg" } },
        ),
        ("image-contain", || {
            rsx! {
                Image {
                    alt: "Logo",
                    fit: ImageFit::Contain,
                    height: "200",
                    invert_on_dark: true,
                    loading: ImageLoading::Eager,
                    radius: ImageRadius::Sm,
                    src: "/logo.svg",
                    width: "320",
                }
            }
        }),
        ("image-comparison-default", || {
            rsx! { ImageComparison { after: photo("After"), before: photo("Before"), label: "Compare edits" } }
        }),
        ("image-comparison-side-by-side", || {
            rsx! {
                ImageComparison {
                    after: photo("After"),
                    after_label: "Edited",
                    before: photo("Before"),
                    before_label: "Original",
                    fit: ImageFit::Contain,
                    label: "Compare",
                    mode: ImageComparisonMode::SideBySide,
                    name: "reveal",
                    ratio: 4.0 / 3.0,
                    value: 30.0,
                }
            }
        }),
        ("image-comparison-before-disabled", || {
            rsx! {
                ImageComparison {
                    after: photo("After"),
                    before: photo("Before"),
                    default_value: 120.0,
                    disabled: true,
                    label: "Compare",
                    mode: ImageComparisonMode::Before,
                    span { "Caption" }
                }
            }
        }),
        ("install-command-managers", || {
            rsx! { InstallCommand { command: "lumen", managers: true, operation: InstallOperation::Dev } }
        }),
        ("install-command-default", || {
            rsx! { InstallCommand { command: "pnpm add @santi020k/lumen" } }
        }),
        ("install-command-labelled", || {
            rsx! { InstallCommand { class: "extra", command: "npm i x", label: "npm command", prompt: "" } }
        }),
        ("install-command-custom-labels", || {
            rsx! {
                InstallCommand {
                    command: "cargo add lumen-dioxus",
                    copied_label: "Copied",
                    copy_label: "Copy cargo command",
                    error_label: "Copy failed",
                    prompt: ">",
                }
            }
        }),
        (
            "install-command-empty",
            || rsx! { InstallCommand { command: "   " } },
        ),
        ("item-default", || rsx! { Item { "Row" } }),
        ("item-li-glass", || {
            rsx! { Item { r#as: ItemElement::Li, class: "extra", glass: true, "Row" } }
        }),
        ("kbd", || rsx! { Kbd { "Ctrl K" } }),
        ("marker-default", || rsx! { Marker { "1" } }),
        ("marker-success", || {
            rsx! { Marker { variant: MarkerVariant::Success, "Done" } }
        }),
        ("media-viewport-default", || {
            rsx! { MediaViewport { label: "Product photo", {photo("Product")} } }
        }),
        ("media-viewport-zoomed", || {
            rsx! {
                MediaViewport {
                    class: "extra",
                    default_value: MediaViewportValue { x: 0.5, y: 0.0, zoom: 2.0 },
                    labels: MediaViewportLabels { fit: Some("Reset".into()), ..MediaViewportLabels::default() },
                    label: "Map",
                    max_zoom: 2.0,
                    ratio: 1.0,
                    {photo("Map")}
                }
            }
        }),
        ("media-viewport-disabled", || {
            rsx! { MediaViewport { disabled: true, label: "Scan", ratio: 20.0, {photo("Scan")} } }
        }),
        ("media-thumbnail-selected", || {
            rsx! {
                MediaThumbnail { label: "Photo 1", media_id: "p1", order: 1, selected: true, {photo("Photo 1")} }
            }
        }),
        ("media-thumbnail-loading", || {
            rsx! {
                MediaThumbnail { label: "Photo 2", order: 0, state: MediaThumbnailState::Loading, {photo("Photo 2")} }
            }
        }),
        ("media-thumbnail-error", || {
            rsx! {
                MediaThumbnail { class: "extra", label: "Photo 3", state: MediaThumbnailState::Error, state_label: "Failed" }
            }
        }),
        ("media-filmstrip", || {
            rsx! {
                MediaFilmstrip { label: "Photos", selection_label: "1 selected",
                    li { MediaThumbnail { label: "Photo 1", selected: true, {photo("Photo 1")} } }
                }
            }
        }),
        ("message-default", || rsx! { Message { "Answer" } }),
        ("message-user", || {
            rsx! { Message { class: "extra", from: MessageFrom::User, "Question" } }
        }),
        (
            "note-label",
            || rsx! { Note { label: "Note", "Read the guide first." } },
        ),
        ("note-right", || {
            rsx! { Note { border_position: NoteBorderPosition::Right, class: "extra", "Aside" } }
        }),
        ("note-none", || {
            rsx! { Note { border_position: NoteBorderPosition::None, "Plain" } }
        }),
        ("pill-default", || rsx! { Pill { "Draft" } }),
        ("pill-brand-count", || {
            rsx! { Pill { count: "3", variant: PillVariant::Brand, "Inbox" } }
        }),
        ("pill-link-outline", || {
            rsx! { Pill { class: "extra", count: "12", href: "/tags/rust", variant: PillVariant::Outline, "Rust" } }
        }),
        ("qr-code-value", || {
            rsx! { QRCode { size: 120, value: "https://lumen.santi020k.com" } }
        }),
        ("qr-code-bars-radial", || {
            rsx! {
                QRCode {
                    caption: "Scan to join",
                    color: "#0f766e",
                    corners: QRCodeCorners::Circle,
                    gradient: QRCodeGradient::Radial,
                    gradient_color: "#1d4ed8",
                    label: "Join the workspace",
                    quiet_zone: 3,
                    shape: QRCodeShape::Bars,
                    value: "HTTPS://LUMEN.SANTI020K.COM/JOIN",
                }
            }
        }),
        ("qr-code-dots-logo", || {
            rsx! {
                QRCode { logo: "/logo.svg", logo_size: 0.15, shape: QRCodeShape::Dots, value: "日本語 Lumen" }
            }
        }),
        ("qr-code-error", || {
            rsx! { QRCode { show_value: false, value: "9".repeat(8000) } }
        }),
        ("qr-code-fluid-logo", || {
            rsx! {
                QRCode {
                    background: "#faf5ff",
                    color: "#4c1d95",
                    gradient_color: "#be185d",
                    logo: "/logo.svg?a=1&b=2",
                    shape: QRCodeShape::Fluid,
                    value: "https://lumen.santi020k.com/".repeat(8),
                }
            }
        }),
        ("qr-code-leaf-colors", || {
            rsx! {
                QRCode {
                    background: "#123",
                    color: "#9a3412",
                    corner_color: "#fde68a",
                    correction: QRCodeCorrection::Quartile,
                    shape: QRCodeShape::Leaf,
                    show_value: false,
                    value: "0123456789",
                }
            }
        }),
        ("qr-code-rounded", || {
            rsx! {
                QRCode {
                    corners: QRCodeCorners::Square,
                    shape: QRCodeShape::Rounded,
                    value: "https://lumen.santi020k.com",
                }
            }
        }),
        ("qr-code-src", || {
            rsx! { QRCode { class: "extra", size: 100, src: "/qr.png" } }
        }),
        (
            "qr-code-children",
            || rsx! { QRCode { span { "No code" } } },
        ),
        ("schedule-default", || {
            rsx! { Schedule { aria_label: "Week", div { "data-ui-schedule-grid": "", "Grid" } } }
        }),
        ("schedule-glass", || {
            rsx! { Schedule { glass: Glass::Strong, "Week" } }
        }),
        ("secret-value-default", || {
            rsx! { SecretValue { label: "API key", value: "sk_test_123" } }
        }),
        ("secret-value-custom", || {
            rsx! {
                SecretValue {
                    class: "extra",
                    copy: false,
                    label: "Token",
                    labels: SecretValueLabels {
                        hidden: Some("Token hidden".into()),
                        show: Some("Reveal".into()),
                        ..SecretValueLabels::default()
                    },
                    mask_length: 4,
                    value: "abc",
                }
            }
        }),
        ("secret-value-dots", || {
            rsx! { SecretValue { dots: true, label: "API key", value: "sk_test_123" } }
        }),
        ("secret-value-mask", || {
            rsx! { SecretValue { label: "PIN", mask: "****", value: "1234" } }
        }),
        ("terminal-lines", || {
            rsx! { Terminal { copy: true, lines: terminal_lines(), title: "Setup" } }
        }),
        ("terminal-children", || {
            rsx! { Terminal { class: "extra", label: "Build output", prompt: ">", "Compiling lumen" } }
        }),
        ("terminal-copy-value", || {
            rsx! {
                Terminal {
                    copied_label: "Copied",
                    copy: true,
                    copy_label: "Copy script",
                    copy_value: "make all",
                    lines: vec![TerminalLine::output("ok")],
                    prompt: "",
                }
            }
        }),
        ("testimonial-full", || {
            rsx! {
                Testimonial {
                    author: "Ada Lovelace",
                    author_role: "Analyst",
                    avatar_src: "/ada.png",
                    cite: "https://Example.com",
                    context: "Engine notes",
                    featured: true,
                    quote_lang: "en-GB",
                    p { "It reads well." }
                }
            }
        }),
        ("testimonial-initials-unsafe-cite", || {
            rsx! {
                Testimonial { author: "Grace Hopper", cite: "javascript:alert(1)", initials: "GH", "Ship it." }
            }
        }),
        ("testimonial-minimal", || {
            rsx! { Testimonial { author: "Alan Turing", cite: "/quotes/1", class: "extra", "Clear." } }
        }),
        ("testimonial-group-items", || {
            rsx! { TestimonialGroup { items: testimonial_items(), label: " Customers " } }
        }),
        ("testimonial-group-grid-children", || {
            rsx! {
                TestimonialGroup { class: "extra", layout: TestimonialGroupLayout::Grid,
                    Testimonial { author: "Ada Lovelace", "One" }
                }
            }
        }),
        ("typography", || {
            rsx! { Typography { h2 { "Title" } p { "Body" } } }
        }),
        ("typography-variant", || {
            rsx! { Typography { class: "extra", variant: TextRole::TitleSm, h3 { "Plan" } } }
        }),
        // Carries the fixture file's spelling allowances; see scripts/dioxus-fixtures/content.mjs.
    ]
}
