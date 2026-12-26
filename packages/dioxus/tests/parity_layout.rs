//! Markup parity with `@santi020k/lumen-react` for the layout group. See `tests/support/mod.rs`
//! for the normalization rules.
//!
//! Dioxus SSR escapes attribute text with decimal entities (`&#34;`, `&#38;`) where React uses
//! named ones (`&quot;`, `&amp;`), and the shared normalizer only decodes the named forms, so this
//! file maps the decimal forms first. The Watermark style (`url("…")`) and data-text need it.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{fixtures, normalize_generated_ids, render, tokenize};

const FIXTURES: &str = include_str!("fixtures/layout.json");

#[test]
fn dioxus_markup_matches_lumen_react() {
    assert_layout_group(FIXTURES, cases());
}

/// Maps the decimal entities Dioxus SSR writes to the named ones React writes.
fn named_entities(html: &str) -> String {
    html.replace("&#34;", "&quot;")
        .replace("&#38;", "&amp;")
        .replace("&#60;", "&lt;")
        .replace("&#62;", "&gt;")
}

/// Like `support::assert_group`, with Dioxus entities mapped before comparing.
fn assert_layout_group(json: &str, cases: Vec<(&'static str, Element)>) {
    let fixtures = fixtures(json);
    let names: Vec<&str> = cases.iter().map(|(name, _)| *name).collect();

    let mut failures: Vec<String> = fixtures
        .keys()
        .filter(|fixture| !names.contains(&fixture.as_str()))
        .map(|fixture| format!("fixture {fixture} has no Dioxus case"))
        .collect();

    for (name, element) in cases {
        let react = fixtures.get(name).unwrap_or_else(|| {
            panic!("missing fixture {name}; run pnpm run generate:dioxus-fixtures")
        });
        let dioxus = named_entities(&render(element));

        if tokenize(&normalize_generated_ids(&dioxus)) != tokenize(&normalize_generated_ids(react))
        {
            failures.push(format!(
                "{name} differs from lumen-react\n dioxus: {dioxus}\n  react: {react}\n"
            ));
        }
    }

    assert!(
        failures.is_empty(),
        "{} parity failures:\n{}",
        failures.len(),
        failures.join("\n")
    );
}

#[test]
fn entity_mapping_keeps_named_entities() {
    assert_eq!(
        named_entities("&#34;a&#38;b&#60;&#62;"),
        "&quot;a&amp;b&lt;&gt;"
    );
    assert_eq!(named_entities("&quot;"), "&quot;");
}

#[allow(clippy::too_many_lines, deprecated)]
fn cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "accordion-default",
            rsx! {
                Accordion { default_value: vec!["billing".to_string()],
                    AccordionItem { value: "billing",
                        summary { "Billing" }
                        p { "Invoices and receipts." }
                    }
                    details {
                        summary { "Team" }
                        p { "Members and roles." }
                    }
                }
            },
        ),
        (
            "accordion-flush-none",
            rsx! {
                Accordion { class: "extra", icon: AccordionIcon::None, variant: AccordionVariant::Flush,
                    AccordionItem { value: "billing",
                        summary { "Billing" }
                        p { "Invoices and receipts." }
                    }
                }
            },
        ),
        (
            "accordion-hairline-plus",
            rsx! {
                Accordion {
                    icon: AccordionIcon::Plus,
                    r#type: AccordionType::Single,
                    value: vec!["billing".to_string()],
                    variant: AccordionVariant::Hairline,
                    Collapsible { value: "billing",
                        summary { "Billing" }
                        p { "Invoices and receipts." }
                    }
                    Collapsible { icon: CollapsibleIcon::Chevron, value: "refunds",
                        summary { "Refunds" }
                        p { "Within 30 days." }
                    }
                }
            },
        ),
        (
            "affix-bottom",
            rsx! { Affix { offset_bottom: 16.0, "Save bar" } },
        ),
        ("affix-default", rsx! { Affix { "Header" } }),
        (
            "affix-top-offset",
            rsx! { Affix { class: "extra", offset: 64.0, "Toolbar" } },
        ),
        (
            "aspect-ratio-custom",
            rsx! { AspectRatio { class: "extra", ratio: "4 / 3", style: "border-radius: 8px", "Media" } },
        ),
        ("aspect-ratio-default", rsx! { AspectRatio { "Video" } }),
        (
            "carousel-composed",
            rsx! {
                Carousel { aria_label: "Featured templates",
                    CarouselViewport {
                        CarouselItem { "Dashboard" }
                        CarouselItem { "Portfolio" }
                    }
                    footer {
                        CarouselPrevious {}
                        CarouselNext {}
                    }
                }
            },
        ),
        (
            "carousel-glass",
            rsx! { Carousel { class: "extra", glass: Glass::Strong, "Slides" } },
        ),
        (
            "collapsible-default",
            rsx! {
                Collapsible {
                    summary { "Advanced filters" }
                    p { "Region and framework." }
                }
            },
        ),
        (
            "collapsible-open-plus",
            rsx! {
                Collapsible { class: "extra", default_open: true, icon: CollapsibleIcon::Plus,
                    summary { "Billing" }
                    p { "Invoices and receipts." }
                }
            },
        ),
        ("container-default", rsx! { Container { "Content" } }),
        (
            "container-section-sm",
            rsx! { Container { r#as: ContainerElement::Section, class: "extra", size: ContainerSize::Sm, "Narrow" } },
        ),
        ("direction-default", rsx! { Direction { "Text" } }),
        (
            "direction-rtl",
            rsx! { Direction { class: "extra", dir: DirectionValue::Rtl, "نص" } },
        ),
        (
            "feature-grid-card-4",
            rsx! {
                FeatureGrid { columns: 4, variant: FeatureGridVariant::Card,
                    FeatureGridItem {
                        description: rsx! { "Shared tokens." },
                        href: "/tokens",
                        icon: rsx! { "*" },
                        title: rsx! { "Tokens" },
                    }
                    FeatureGridItem { heading_level: 4, index: rsx! { "02" }, title: rsx! { "Adapters" },
                        "Astro, React, and Rust."
                    }
                }
            },
        ),
        (
            "feature-grid-clamped",
            rsx! {
                FeatureGrid { class: "extra", columns: 9,
                    FeatureGridItem { title: rsx! { "Only" } }
                }
            },
        ),
        (
            "feature-grid-default",
            rsx! {
                FeatureGrid {
                    FeatureGridItem { description: rsx! { "Works without JavaScript." }, title: rsx! { "Static" } }
                }
            },
        ),
        (
            "gradient-divider",
            rsx! { GradientDivider { class: "extra" } },
        ),
        (
            "grid-default",
            rsx! {
                Grid {
                    div { "One" }
                    div { "Two" }
                }
            },
        ),
        (
            "grid-three-min",
            rsx! {
                Grid {
                    r#as: ContainerElement::Ul,
                    class: "extra",
                    columns: GridColumns::Three,
                    gap: GridGap::Sm,
                    min_item_width: "12rem",
                    li { "Item" }
                }
            },
        ),
        (
            "hero-centered",
            rsx! {
                Hero {
                    actions: rsx! { Button { "Get started" } },
                    aside: rsx! { img { alt: "Preview", src: "/preview.png" } },
                    description: rsx! { "Accessible primitives." },
                    eyebrow: rsx! { "Lumen" },
                    footnote: rsx! { "MIT licensed" },
                    heading_level: 2,
                    id: "intro",
                    layout: HeroLayout::Centered,
                    title: rsx! { "Build calm interfaces" },
                    "Body copy"
                }
            },
        ),
        ("hero-default", rsx! { Hero { title: rsx! { "Welcome" } } }),
        (
            "kanban-board",
            rsx! {
                KanbanBoard { aria_label: "Workflow",
                    KanbanColumn { value: "planned", h3 { "Planned" } }
                    KanbanColumn { class: "extra", value: "done", h3 { "Done" } }
                }
            },
        ),
        (
            "kanban-board-tabindex",
            rsx! { KanbanBoard { class: "extra", tabindex: "-1" } },
        ),
        (
            "message-scroller-auto",
            rsx! {
                MessageScroller { auto_scroll: true, aria_label: "Conversation", scroll_threshold: 48.0,
                    p { "Hello" }
                }
            },
        ),
        (
            "message-scroller-glass",
            rsx! { MessageScroller { class: "extra", glass: Glass::Subtle, p { "Hi" } } },
        ),
        (
            "page-header-full",
            rsx! {
                PageHeader {
                    actions: rsx! { Button { "Invite" } },
                    description: rsx! { "Manage members." },
                    eyebrow: rsx! { "Workspace" },
                    heading_level: 9,
                    leading: rsx! { span { "W" } },
                    title: rsx! { "Team" },
                    p { "Meta row" }
                }
            },
        ),
        (
            "page-header-title",
            rsx! { PageHeader { class: "extra", title: rsx! { "Settings" } } },
        ),
        ("prose-default", rsx! { Prose { p { "Paragraph" } } }),
        (
            "prose-editorial",
            rsx! { Prose { appearance: ProseAppearance::Editorial, class: "extra", p { "Story" } } },
        ),
        (
            "resizable-default",
            rsx! {
                Resizable {
                    ResizablePanel { r#as: ContainerElement::Aside, "Navigation" }
                    ResizablePanel { r#as: ContainerElement::Section, "Editor" }
                }
            },
        ),
        (
            "resizable-vertical-limits",
            rsx! {
                Resizable {
                    class: "extra",
                    default_sizes: vec![28.0, 44.0, 28.0],
                    direction: ResizableDirection::Vertical,
                    max_size: vec![70.0],
                    min_size: vec![18.0, 24.0, 18.0],
                    reset_on_double_click: false,
                    ResizablePanel { "Top" }
                    ResizablePanel { class: "pane", "Middle" }
                    ResizablePanel { "Bottom" }
                }
            },
        ),
        (
            "scroll-area-default",
            rsx! { ScrollArea { aria_label: "Notes", p { "Line" } } },
        ),
        (
            "scroll-area-glass",
            rsx! { ScrollArea { class: "extra", glass: true, p { "Line" } } },
        ),
        (
            "section-header-count",
            rsx! {
                SectionHeader {
                    actions: rsx! { Button { "Add" } },
                    count: "12",
                    description: rsx! { "Active work." },
                    title: rsx! { "Projects" },
                }
            },
        ),
        (
            "section-header-help",
            rsx! {
                SectionHeader { title: rsx! { "Members" }, help: "Invited members", help_label: "About access" }
            },
        ),
        (
            "section-header-inline-help",
            rsx! {
                SectionHeader { title: rsx! { "Members" }, help: "Invited members", inline_help: true }
            },
        ),
        (
            "section-header-title",
            rsx! { SectionHeader { count: "  ", heading_level: 3, title: rsx! { "Members" } } },
        ),
        ("stack-default", rsx! { Stack { div { "One" } } }),
        (
            "stack-page-gap",
            rsx! { Stack { gap: GridGap::Page, section { "Band" } } },
        ),
        (
            "stack-horizontal",
            rsx! {
                Stack {
                    align: StackAlign::Center,
                    r#as: ContainerElement::Nav,
                    class: "extra",
                    direction: Orientation::Horizontal,
                    gap: GridGap::Lg,
                    justify: StackJustify::Between,
                    wrap: true,
                    a { href: "/", "Home" }
                }
            },
        ),
        (
            "steps-default",
            rsx! {
                Steps {
                    StepsItem { title: rsx! { "Install" }, "Run the installer." }
                    StepsItem { title: rsx! { "Import" } }
                }
            },
        ),
        (
            "steps-rail-start",
            rsx! {
                Steps { class: "extra", layout: StepsLayout::Rail, start: 3,
                    StepsItem {
                        announce_marker: true,
                        heading_level: 4,
                        marker: rsx! { "A" },
                        title: rsx! { "Configure" },
                        "Set the theme."
                    }
                    StepsItem { marker: rsx! { "B" }, title: rsx! { "Ship" } }
                }
            },
        ),
        (
            "toolbar-default",
            rsx! { Toolbar { Button { size: ButtonSize::Sm, "Bold" } } },
        ),
        (
            "toolbar-vertical",
            rsx! {
                Toolbar { aria_label: "Formatting", class: "extra", orientation: Orientation::Vertical,
                    Button { size: ButtonSize::Sm, "Italic" }
                }
            },
        ),
        ("visually-hidden", rsx! { VisuallyHidden { "Skip" } }),
        (
            "visually-hidden-focusable",
            rsx! { VisuallyHidden { class: "extra", focusable: true, "Skip" } },
        ),
        (
            "watermark-custom",
            rsx! { Watermark { content: "Draft <A&B>", gap: 80.0, rotate: 15.0, p { "Body" } } },
        ),
        (
            "watermark-default",
            rsx! { Watermark { class: "extra", p { "cspell:ignore Csvg Ctext Fsvg Ftext Fwww Body" } } },
        ),
        ("banner-default", rsx! { Banner { "Archive" } }),
        (
            "workspace-panel-default",
            rsx! { WorkspacePanel { title: rsx! { "Usage" }, p { "Chart" } } },
        ),
        (
            "workspace-panel-rail",
            rsx! {
                WorkspacePanel {
                    actions: rsx! { Button { size: ButtonSize::Sm, "Export" } },
                    class: "extra",
                    description: rsx! { "Requests in the last 30 days." },
                    heading_level: 3,
                    id: "usage",
                    layout: WorkspacePanelLayout::Rail,
                    padded: true,
                    title: rsx! { "Usage" },
                    p { "Cards" }
                }
            },
        ),
    ]
}

#[test]
fn section_help_is_optional_and_plain_text() {
    let markup = render(rsx! {
        SectionHeader {
            title: rsx! { "Revenue" },
            help: "<b>Net of refunds.</b>",
            help_label: "About revenue",
            inline_help: true,
        }
    });
    assert!(markup.contains("section-header-help"));
    assert!(markup.contains("About revenue"));
    assert!(markup.contains("Net of refunds."));
    assert!(!markup.contains("<b>"));
    let blank = render(rsx! { SectionHeader { title: rsx! { "Revenue" }, help: " " } });
    assert!(!blank.contains("section-header-help"));
}
