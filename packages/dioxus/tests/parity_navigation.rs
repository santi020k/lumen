//! Markup parity with `@santi020k/lumen-react` for the navigation and action components. See
//! `tests/support/mod.rs` for the normalization rules.
//!
//! One documented deviation is normalized here: components that own their behavior mark their
//! root with `data-ui-owner="dioxus"` where lumen-react writes `data-ui-owner="react"`. The
//! attribute only tells Lumen's web runtime to leave the element alone; its value is not styled.
//! Dioxus also escapes `&` in attribute values as `&#38;`, which is rewritten to `&amp;` before
//! comparing because the shared harness only decodes the named entity.
// cspell:words Français

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{fixtures, normalize_generated_ids, tokenize};

const FIXTURES: &str = include_str!("fixtures/navigation.json");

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

    // Dioxus SSR escapes `&` in attributes as `&#38;`; the shared harness decodes only `&amp;`.
    dioxus_ssr::render(&dom)
        .replace(r#"data-ui-owner="dioxus""#, r#"data-ui-owner="react""#)
        .replace("&#38;", "&amp;")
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

fn page_link(page: u64) -> String {
    format!("/blog/{page}/")
}

fn unsafe_page(page: u64) -> String {
    if page == 3 {
        "javascript:x".to_string()
    } else {
        format!("/blog/{page}")
    }
}

#[allow(clippy::too_many_lines)]
fn cases() -> Vec<Case> {
    vec![
        ("anchor-default", || {
            rsx! {
                Anchor {
                    items: vec![AnchorLink::new("#install", "Install"), AnchorLink::new("#usage", "Usage").depth(2)],
                }
            }
        }),
        ("anchor-details", || {
            rsx! {
                Anchor {
                    activation_offset: 120.0,
                    aria_label: "Contents",
                    items: vec![AnchorLink {
                        description: Some("Set up the crate".to_string()),
                        index: Some("1".to_string()),
                        ..AnchorLink::new("#setup", "Setup")
                    }],
                    p { "Back to top" }
                }
            }
        }),
        ("anchor-empty", || rsx! { Anchor { class: "extra" } }),
        ("app-header-full", || {
            rsx! {
                AppHeader {
                    actions: rsx! { "Actions" },
                    leading: rsx! { "Menu" },
                    status: rsx! { "Live" },
                    sticky: true,
                    "Dashboard"
                }
            }
        }),
        ("app-header-title", || rsx! { AppHeader { "Dashboard" } }),
        (
            "back-to-top-plain",
            || rsx! { BackToTop { aria_label: "Back to top", "Top" } },
        ),
        (
            "back-to-top-reveal",
            || rsx! { BackToTop { class: "extra", reveal_after: 300.0, "Top" } },
        ),
        ("breadcrumb-items", || {
            rsx! {
                Breadcrumb {
                    items: vec![
                        BreadcrumbItem::link("Home", "/"),
                        BreadcrumbItem::link("Docs", "/docs"),
                        BreadcrumbItem::link("Navigation", "/docs/nav"),
                    ],
                }
            }
        }),
        ("breadcrumb-marked-current", || {
            rsx! {
                Breadcrumb {
                    aria_label: "You are here",
                    items: vec![
                        BreadcrumbItem::link("Home", "/"),
                        BreadcrumbItem { current: true, ..BreadcrumbItem::link("Docs", "/docs") },
                        BreadcrumbItem::text("Draft"),
                    ],
                }
            }
        }),
        ("breadcrumb-slot", || {
            rsx! {
                Breadcrumb { class: "extra",
                    ol {
                        li {
                            a { href: "/", "Home" }
                        }
                    }
                }
            }
        }),
        (
            "breadcrumb-empty-items",
            || rsx! { Breadcrumb { items: Vec::new() } },
        ),
        ("button-group", || {
            rsx! {
                ButtonGroup { aria_label: "Alignment", role: "group",
                    Button { "Left" }
                    Button { "Right" }
                }
            }
        }),
        ("button-link-ghost-icon", || {
            rsx! {
                ButtonLink {
                    aria_label: "Home",
                    href: "/",
                    shape: ButtonLinkShape::Icon,
                    variant: ButtonLinkVariant::Ghost,
                    "H"
                }
            }
        }),
        ("button-link-inline-icon", || {
            rsx! {
                ButtonLink {
                    href: "/",
                    shape: ButtonLinkShape::Icon,
                    variant: ButtonLinkVariant::Inline,
                    "Inline"
                }
            }
        }),
        ("button-link-outline", || {
            rsx! {
                ButtonLink { href: "/blog/rss.xml", variant: ButtonLinkVariant::Outline, "Follow via RSS" }
            }
        }),
        (
            "button-link-primary",
            || rsx! { ButtonLink { href: "/start", "Get started" } },
        ),
        ("button-link-secondary-class", || {
            rsx! {
                ButtonLink { class: "extra", href: "/docs", variant: ButtonLinkVariant::Secondary, "Docs" }
            }
        }),
        (
            "button-link-unstyled",
            || rsx! { ButtonLink { href: "/", variant: ButtonLinkVariant::Unstyled, "Plain" } },
        ),
        ("command", || {
            rsx! {
                Command {
                    CommandInput { aria_label: "Command search", placeholder: "Type a command..." }
                    CommandList {
                        CommandItem { "Open documentation" }
                        CommandItem { disabled: true, "Toggle theme" }
                    }
                    CommandEmpty { "No results" }
                }
            }
        }),
        (
            "command-glass",
            || rsx! { Command { class: "extra", glass: Glass::Strong, "Body" } },
        ),
        ("context-navigation", || {
            rsx! {
                ContextNavigation {
                    context: rsx! {
                        span { "Web" }
                    },
                    NavigationMenu { aria_label: "Web documentation",
                        NavigationMenuLink { current: true, href: "/docs", "Overview" }
                    }
                }
            }
        }),
        (
            "context-navigation-unstyled",
            || rsx! { ContextNavigation { variant: NavigationVariant::Unstyled, "Links" } },
        ),
        ("copy-button-custom", || {
            rsx! {
                CopyButton {
                    class: "extra",
                    copied_label: "Done",
                    label: "Copy token",
                    size: ButtonSize::Sm,
                    value: "abc",
                    variant: ButtonVariant::Ghost,
                    "Copy token"
                }
            }
        }),
        (
            "copy-button-default",
            || rsx! { CopyButton { value: "npm install" } },
        ),
        (
            "copy-button-recovery",
            || rsx! { CopyButton { recovery_label: "Copy manually", value: "abc" } },
        ),
        (
            "heading-anchor-default",
            || rsx! { HeadingAnchor { id: "install", "Install" } },
        ),
        ("heading-anchor-level-label", || {
            rsx! {
                HeadingAnchor {
                    id: "a b",
                    label: "Usage notes",
                    level: HeadingAnchorLevel::H3,
                    link_label: "Permalink: {{heading}}",
                    "Usage"
                }
            }
        }),
        (
            "heading-anchor-no-copy",
            || rsx! { HeadingAnchor { copy: false, id: "api", level: HeadingAnchorLevel::H4, "API" } },
        ),
        (
            "heading-anchor-no-id",
            || rsx! { HeadingAnchor { id: "  ", "Untitled" } },
        ),
        ("language-toggle-links", || {
            rsx! {
                LanguageToggle {
                    value: "en", segmented: true,
                    locales: vec![
                        LanguageToggleLocale::new("English", "en").href("/en"),
                        LanguageToggleLocale::new("Español", "es").href("/es")
                    ]
                }
            }
        }),
        ("language-toggle-default", || rsx! { LanguageToggle {} }),
        ("language-toggle-locales", || {
            rsx! {
                LanguageToggle {
                    default_value: "fr",
                    label_template: "Switch to {{next}}",
                    locales: vec![
                        LanguageToggleLocale::new("English", "en"),
                        LanguageToggleLocale::new("Français", "fr"),
                        LanguageToggleLocale::new("Español", "es"),
                    ],
                }
            }
        }),
        (
            "language-toggle-custom",
            || rsx! { LanguageToggle { value: "es", "Idioma" } },
        ),
        ("link-default", || rsx! { Link { href: "/docs", "Docs" } }),
        ("link-inherit-new-tab", || {
            rsx! {
                Link {
                    href: "https://example.com",
                    new_tab: true,
                    rel: "me",
                    variant: LinkVariant::Inherit,
                    "Site"
                }
            }
        }),
        (
            "link-target",
            || rsx! { Link { class: "extra", href: "/a", rel: "next", target: "_self", "Next" } },
        ),
        ("load-more-default", || rsx! { LoadMore { target: "feed" } }),
        (
            "load-more-done",
            || rsx! { LoadMore { done_label: "All caught up", has_more: false } },
        ),
        (
            "load-more-error",
            || rsx! { LoadMore { error_message: "Network failed" } },
        ),
        ("load-more-href-loading", || {
            rsx! {
                LoadMore { class: "extra", focus_new_items: true, href: "?page=2", loading: true }
            }
        }),
        (
            "load-more-unsafe-href",
            || rsx! { LoadMore { href: "javascript:alert(1)", label: "More" } },
        ),
        ("menubar", || {
            rsx! {
                Menubar { aria_label: "Application",
                    MenubarItem { "File" }
                    MenubarItem { disabled: true, "Edit" }
                }
            }
        }),
        ("menubar-glass", || {
            rsx! {
                Menubar { glass: Glass::Subtle,
                    MenubarItem { "View" }
                }
            }
        }),
        ("navigation-menu", || {
            rsx! {
                NavigationMenu { aria_label: "Primary",
                    NavigationMenuLink { current: true, href: "/docs", "Docs" }
                    NavigationMenuLink { href: "/components", "Components" }
                }
            }
        }),
        ("navigation-menu-unstyled-glass", || {
            rsx! {
                NavigationMenu { glass: true, variant: NavigationVariant::Unstyled,
                    NavigationMenuLink { href: "/", "Home" }
                }
            }
        }),
        ("page-nav-both", || {
            rsx! {
                PageNav {
                    next: PageNavLink::new("/b", "Buttons"),
                    position: "Part 2 of 5",
                    previous: PageNavLink::new("/a", "Alerts"),
                }
            }
        }),
        ("page-nav-labels", || {
            rsx! {
                PageNav {
                    aria_label: "Series",
                    labels: PageNavLabels {
                        next: Some("Siguiente".to_string()),
                        previous: Some("  ".to_string()),
                        label: None,
                    },
                    next: PageNavLink::new("https://example.com/c", " Cards "),
                    previous: PageNavLink::new("javascript:alert(1)", "Unsafe"),
                }
            }
        }),
        ("pagination-custom", || {
            rsx! {
                Pagination {
                    boundaries: 2,
                    current: 6,
                    href: page_link,
                    labels: PaginationLabels {
                        navigation: Some("Pages".to_string()),
                        next: Some("Newer".to_string()),
                        page: Some("Go to page {page}".to_string()),
                        previous: Some("Older".to_string()),
                    },
                    siblings: 1,
                    total: 12,
                }
            }
        }),
        (
            "pagination-data",
            || rsx! { Pagination { current: 5, total: 10 } },
        ),
        (
            "pagination-first",
            || rsx! { Pagination { current: 1, total: 3 } },
        ),
        ("pagination-slot", || {
            rsx! {
                Pagination { class: "extra",
                    a { href: "?page=2", "Next" }
                }
            }
        }),
        (
            "pagination-unsafe",
            || rsx! { Pagination { current: 3, href: unsafe_page, total: 3 } },
        ),
        (
            "selection-bar-closed",
            || rsx! { SelectionBar { count: 0 } },
        ),
        ("selection-bar-open", || {
            rsx! {
                SelectionBar { count: 3, on_clear: move |()| {},
                    Button { "Archive" }
                }
            }
        }),
        ("selection-bar-plural", || {
            rsx! {
                SelectionBar {
                    clear_label: "Deselect",
                    count: 1,
                    label: SelectionBarCountLabel::plural("{count} file", "{count} files"),
                    on_clear: move |()| {},
                    placement: SelectionBarPlacement::Viewport,
                    region_label: "File actions",
                }
            }
        }),
        ("share-links-custom", || {
            rsx! {
                ShareLinks {
                    copy: false,
                    labels: ShareLinksLabels {
                        whatsapp: Some("Send on WhatsApp".to_string()),
                        ..ShareLinksLabels::default()
                    },
                    targets: vec![ShareLinksTarget::Whatsapp, ShareLinksTarget::Reddit, ShareLinksTarget::Bluesky],
                    text: "Read this",
                    title: "Lumen",
                    url: "https://2026.Example.com",
                    variant: ShareLinksVariant::Stacked,
                }
            }
        }),
        (
            "share-links-default",
            || rsx! { ShareLinks { title: "Lumen", url: "https://127.0.0.1/Docs" } },
        ),
        ("share-links-native", || {
            rsx! {
                ShareLinks { aria_label: "Share this page", native_share: true, url: "https://127.0.0.1" }
            }
        }),
        (
            "share-links-unsafe",
            || rsx! { ShareLinks { url: "/relative" } },
        ),
        ("sidebar-collapse-none", || {
            rsx! {
                Sidebar { aria_label: "Workspace", collapse: SidebarCollapse::None, "Links" }
            }
        }),
        ("sidebar-default", || {
            rsx! {
                Sidebar { aria_label: "Workspace",
                    nav { "Links" }
                }
            }
        }),
        ("sidebar-glass-unstyled", || {
            rsx! {
                Sidebar {
                    class: "extra",
                    glass: Glass::Strong,
                    variant: NavigationVariant::Unstyled,
                    "Links"
                }
            }
        }),
        (
            "sidebar-item-disabled",
            || rsx! { SidebarItem { disabled: true, href: "/inbox", label: "Inbox" } },
        ),
        ("sidebar-item-full", || {
            rsx! {
                SidebarItem {
                    badge: "0",
                    current: true,
                    description: "All mail",
                    href: "/inbox",
                    icon: rsx! {
                        svg {}
                    },
                    label: "Inbox",
                }
            }
        }),
        ("sidebar-item-unsafe", || {
            rsx! {
                SidebarItem { badge: "  ", description: " ", href: "javascript:x", label: "Inbox" }
            }
        }),
        ("sidebar-sheet", || {
            rsx! {
                Sidebar { aria_label: "App", collapse: SidebarCollapse::Sheet, id: "app-nav",
                    nav { "Links" }
                }
            }
        }),
        ("sidebar-sheet-glass-unstyled", || {
            rsx! {
                Sidebar {
                    class: "extra",
                    collapse: SidebarCollapse::Sheet,
                    glass: Glass::Subtle,
                    id: "app-nav",
                    variant: NavigationVariant::Unstyled,
                    "Links"
                }
            }
        }),
        ("sidebar-trigger-children", || {
            rsx! {
                SidebarTrigger { class: "extra", label: "Ignored", target: "app-nav",
                    span { "Navigation" }
                }
            }
        }),
        ("sidebar-trigger-close", || {
            rsx! {
                SidebarTrigger { action: SidebarTriggerAction::Close, label: "   ", target: "app-nav" }
            }
        }),
        (
            "sidebar-trigger-default",
            || rsx! { SidebarTrigger { target: "app-nav" } },
        ),
        ("sidebar-trigger-label", || {
            rsx! {
                SidebarTrigger { label: "  Open navigation  ", target: "app-nav" }
            }
        }),
        ("site-footer-colophon", || {
            rsx! {
                SiteFooter {
                    colophon: rsx! { "© 2026 Acme" },
                    legal: rsx! { a { href: "/privacy", "Privacy" } },
                }
            }
        }),
        (
            "site-footer-colophon-only",
            || rsx! { SiteFooter { colophon: rsx! { "© 2026 Acme" } } },
        ),
        (
            "site-footer-empty",
            || rsx! { SiteFooter { legal: rsx! { "Legal" } } },
        ),
        ("site-footer-full", || {
            rsx! {
                SiteFooter { brand: rsx! { "Lumen" }, legal: rsx! { "© 2026" }, nav_label: "Site",
                    div { "data-slot": "site-footer-group",
                        h2 { "Docs" }
                    }
                }
            }
        }),
        ("site-footer-group-children", || {
            rsx! {
                SiteFooterGroup { class: "extra", heading_level: 9, title: "Company",
                    li {
                        a { href: "/about", "About" }
                    }
                }
            }
        }),
        ("site-footer-group-links", || {
            rsx! {
                SiteFooterGroup {
                    heading_level: 3,
                    links: vec![
                        SiteFooterLink::new(" Docs ", "/docs"),
                        SiteFooterLink::new("Example", "https://example.com"),
                        SiteFooterLink::new("Unsafe", "javascript:alert(1)"),
                        SiteFooterLink::new("  ", "/blank"),
                    ],
                    title: "Product",
                }
            }
        }),
        ("site-header-submenu", || {
            rsx! {
                SiteHeader {
                    id: "pages",
                    current_path: "/docs/",
                    collapsed: rsx! { a { href: "/all", "All" } },
                    items: vec![SiteHeaderItem::Submenu {
                        label: "Explore".to_owned(),
                        children: vec![SiteFooterLink::new("Docs", "/docs"), SiteFooterLink::new("Unsafe", "javascript:void(0)")],
                    }]
                }
            }
        }),
        ("site-header-default", || {
            rsx! {
                SiteHeader { actions: rsx! { "Theme" }, brand: rsx! { "Lumen" },
                    a { href: "/", "Home" }
                }
            }
        }),
        ("site-header-id", || {
            rsx! {
                SiteHeader { id: "top", menu_label: "Open menu", nav_label: "Primary", sticky: false,
                    a { href: "/", "Home" }
                }
            }
        }),
        ("site-header-sheet", || {
            rsx! {
                SiteHeader {
                    actions: rsx! { "Theme" },
                    brand: rsx! { "Lumen" },
                    collapse: SiteHeaderCollapse::Sheet,
                    a { href: "/", "Home" }
                }
            }
        }),
        ("site-header-sheet-labels", || {
            rsx! {
                SiteHeader {
                    class: "extra",
                    close_label: "Close navigation",
                    collapse: SiteHeaderCollapse::Sheet,
                    id: "top",
                    menu_label: "Open menu",
                    nav_label: "Primary",
                    sticky: false,
                    a { href: "/", "Home" }
                }
            }
        }),
        (
            "skip-link",
            || rsx! { SkipLink { class: "extra", href: "#main", "Skip to content" } },
        ),
        ("speed-dial-default", || {
            rsx! {
                SpeedDial {
                    actions: vec![
                        SpeedDialAction::new("Edit").icon("pencil"),
                        SpeedDialAction::new("Share").value("share"),
                    ],
                }
            }
        }),
        ("speed-dial-open", || {
            rsx! {
                SpeedDial {
                    class: "extra",
                    default_open: true,
                    direction: SpeedDialDirection::Left,
                    label: "Create",
                    li { "More" }
                }
            }
        }),
        ("stepper-default", || {
            rsx! {
                Stepper {
                    aria_label: "Checkout",
                    steps: vec!["Cart".into(), "Shipping".into(), "Payment".into()],
                }
            }
        }),
        ("stepper-vertical", || {
            rsx! {
                Stepper {
                    current_step: 1,
                    orientation: Orientation::Vertical,
                    steps: vec!["Account".into(), StepperStep::new("Plan", "Pick a plan")],
                    li { "Extra" }
                }
            }
        }),
        ("swipe-card-custom", || {
            rsx! {
                SwipeCard {
                    class: "extra",
                    end_action: SwipeCardAction {
                        announcement: Some("Liked".to_string()),
                        ..SwipeCardAction::new("Like").tone(SwipeCardTone::Success)
                    },
                    hint: "Swipe or use the buttons.",
                    label: "Recipe",
                    start_action: SwipeCardAction::new("Pass").tone(SwipeCardTone::Danger),
                    "Pasta"
                }
            }
        }),
        ("swipe-card-default", || rsx! { SwipeCard { "Card" } }),
        (
            "theme-toggle-dark",
            || rsx! { ThemeToggle { class: "extra", default_value: "dark" } },
        ),
        ("theme-toggle-light", || rsx! { ThemeToggle {} }),
        (
            "toggle-controlled",
            || rsx! { Toggle { aria_label: "Bold", pressed: true, "B" } },
        ),
        ("toggle-default", || rsx! { Toggle { "Bold" } }),
        (
            "toggle-disabled",
            || rsx! { Toggle { class: "extra", disabled: true, "Italic" } },
        ),
        ("toggle-group", || {
            rsx! {
                ToggleGroup { aria_label: "Text style", role: "group",
                    Toggle { "Bold" }
                    Toggle { default_pressed: true, "Italic" }
                }
            }
        }),
    ]
}
