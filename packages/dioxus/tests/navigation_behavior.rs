//! Behavior of the navigation components beyond lumen-react's server markup: the markup they
//! settle into once mounted (effects have run), controlled state, Dioxus-only parts, and inputs
//! that lumen-react has no equivalent for.
//!
//! These tests run without a renderer document, the same as Dioxus Native from the components'
//! point of view: `document::eval` fails, so web-only enhancements report "unsupported".
// cspell:words tabindexes ausgewählt

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

fn build_case(build: fn() -> Element) -> Element {
    build()
}

/// The first render, as a server would send it.
fn server(build: fn() -> Element) -> String {
    let mut dom = VirtualDom::new_with_props(build_case, build);
    dom.rebuild_in_place();
    dioxus_ssr::render(&dom)
}

/// The markup after mount effects and spawned tasks have settled.
fn settled(build: fn() -> Element) -> String {
    let mut dom = VirtualDom::new_with_props(build_case, build);
    dom.rebuild_in_place();

    for _ in 0..16 {
        dom.render_immediate_to_vec();
    }

    dioxus_ssr::render(&dom)
}

fn tabindexes(html: &str, tag: &str) -> Vec<Option<String>> {
    opening_tags(html, tag)
        .iter()
        .map(|attributes| attribute(attributes, "tabindex"))
        .collect()
}

#[test]
fn owned_components_mark_themselves_as_dioxus() {
    let builders: [fn() -> Element; 8] = [
        || rsx! { CopyButton { value: "x" } },
        || rsx! { HeadingAnchor { id: "a", "A" } },
        || rsx! { LoadMore {} },
        || rsx! { SelectionBar { count: 1 } },
        || rsx! { SwipeCard { "Card" } },
        || rsx! { SiteHeader { a { href: "/", "Home" } } },
        || rsx! { Anchor { items: vec![AnchorLink::new("#a", "A")] } },
        || rsx! { Sidebar { collapse: SidebarCollapse::Sheet, id: "nav", "Links" } },
    ];

    for build in builders {
        let html = server(build);
        assert!(html.contains(r#"data-ui-owner="dioxus""#), "{html}");
        assert!(!html.contains(r#"data-ui-owner="react""#), "{html}");
    }
}

#[test]
fn site_header_collapses_once_mounted() {
    fn header() -> Element {
        rsx! {
            SiteHeader { brand: rsx! { "Lumen" },
                a { href: "/", "Home" }
            }
        }
    }

    let before = server(header);
    let toggle = &opening_tags(&before, "button")[0];
    assert_eq!(attribute(toggle, "hidden"), Some(String::new()));
    assert!(!before.contains("data-collapsible"));

    let after = settled(header);
    let toggle = &opening_tags(&after, "button")[0];
    assert_eq!(attribute(toggle, "hidden"), None);
    assert_eq!(
        attribute(toggle, "aria-expanded"),
        Some("false".to_string())
    );
    let root = &opening_tags(&after, "header")[0];
    assert_eq!(
        attribute(root, "data-collapsible"),
        Some("true".to_string())
    );
    assert_eq!(attribute(root, "data-state"), Some("closed".to_string()));
    // Without a window there is no scroll position, so the header never reports scrolling.
    assert_eq!(attribute(root, "data-scrolled"), None);
}

#[test]
fn site_header_sheet_is_a_native_popover_and_the_default_is_unchanged() {
    fn default_header() -> Element {
        rsx! {
            SiteHeader { id: "top",
                a { href: "/", "Home" }
            }
        }
    }

    fn panel_header() -> Element {
        rsx! {
            SiteHeader { close_label: "Ignored", collapse: SiteHeaderCollapse::Panel, id: "top",
                a { href: "/", "Home" }
            }
        }
    }

    fn sheet_header() -> Element {
        rsx! {
            SiteHeader { close_label: "   ", collapse: SiteHeaderCollapse::Sheet, id: "top",
                a { href: "/", "Home" }
            }
        }
    }

    let default_html = server(default_header);
    assert_eq!(default_html, server(panel_header));
    for name in ["popover", "data-collapse", "site-header-close", "--sheet"] {
        assert!(!default_html.contains(name), "{default_html}");
    }

    let html = server(sheet_header);
    let root = &opening_tags(&html, "header")[0];
    assert_eq!(
        attribute(root, "class"),
        Some("ui-site-header ui-site-header--sticky ui-site-header--sheet".to_string())
    );
    assert_eq!(attribute(root, "data-collapse"), Some("sheet".to_string()));
    assert_eq!(attribute(root, "data-collapsible"), None);
    assert_eq!(attribute(root, "data-state"), None);

    // The toggle opens the sheet through the Popover API before hydration, so it is not hidden,
    // and it reports `aria-expanded` only once a script mirrors the popover.
    let buttons = opening_tags(&html, "button");
    let toggle = &buttons[0];
    assert_eq!(
        attribute(toggle, "aria-controls"),
        Some("top-panel".to_string())
    );
    assert_eq!(
        attribute(toggle, "popovertarget"),
        Some("top-panel".to_string())
    );
    assert_eq!(attribute(toggle, "aria-expanded"), None);
    assert_eq!(attribute(toggle, "hidden"), None);

    let panel = opening_tags(&html, "div")
        .into_iter()
        .find(|attributes| {
            attribute(attributes, "data-slot").as_deref() == Some("site-header-panel")
        })
        .expect("a panel");
    assert_eq!(attribute(&panel, "id"), Some("top-panel".to_string()));
    assert_eq!(attribute(&panel, "popover"), Some("auto".to_string()));

    let close = &buttons[1];
    assert_eq!(
        attribute(close, "class"),
        Some("ui-site-header__close".to_string())
    );
    assert_eq!(
        attribute(close, "data-slot"),
        Some("site-header-close".to_string())
    );
    assert_eq!(
        attribute(close, "popovertarget"),
        Some("top-panel".to_string())
    );
    assert_eq!(
        attribute(close, "popovertargetaction"),
        Some("hide".to_string())
    );
    assert_eq!(attribute(close, "type"), Some("button".to_string()));
    // A blank close label falls back to the default.
    assert!(
        html.contains(r#"<span class="ui-site-header__toggle-label">Close menu</span>"#),
        "{html}"
    );

    // The close button is the first child of the panel, before the navigation.
    let position = |slot: &str| {
        html.find(&format!(r#"data-slot="{slot}""#))
            .unwrap_or_else(|| panic!("no {slot} in {html}"))
    };
    assert!(position("site-header-panel") < position("site-header-close"));
    assert!(position("site-header-close") < position("site-header-nav"));

    // Without a script nothing is mirrored after mount, and the toggle stays visible.
    assert_eq!(html, settled(sheet_header));
}

#[test]
fn sidebar_sheet_is_a_native_popover_and_the_default_is_unchanged() {
    let default = server(|| rsx! { Sidebar { class: "extra", "Links" } });
    let none =
        server(|| rsx! { Sidebar { class: "extra", collapse: SidebarCollapse::None, "Links" } });
    assert_eq!(default, none);

    for name in [
        "popover",
        "data-collapse",
        "data-ui-sidebar",
        "data-ui-owner",
        "--sheet",
    ] {
        assert!(!default.contains(name), "{default}");
    }

    let sheet = server(|| {
        rsx! {
            Sidebar { class: "extra", collapse: SidebarCollapse::Sheet, glass: Glass::On, id: "app-nav", "Links" }
        }
    });
    let root = &opening_tags(&sheet, "aside")[0];
    assert_eq!(
        attribute(root, "class"),
        Some("ui-sidebar ui-sidebar--sheet ui-sidebar--glass extra".to_string())
    );
    assert_eq!(attribute(root, "data-collapse"), Some("sheet".to_string()));
    assert_eq!(attribute(root, "data-ui-sidebar"), Some(String::new()));
    assert_eq!(attribute(root, "popover"), Some("auto".to_string()));
    assert_eq!(attribute(root, "id"), Some("app-nav".to_string()));
    // The native popover owns the open state, so nothing is mirrored after mount.
    assert_eq!(attribute(root, "data-state"), None);
    assert_eq!(
        server(|| rsx! { Sidebar { collapse: SidebarCollapse::Sheet, id: "app-nav", "Links" } }),
        settled(|| rsx! { Sidebar { collapse: SidebarCollapse::Sheet, id: "app-nav", "Links" } })
    );
}

#[test]
fn sidebar_triggers_target_the_sheet_through_the_popover_api() {
    let toggle = server(|| rsx! { SidebarTrigger { target: "app-nav" } });
    let button = &opening_tags(&toggle, "button")[0];
    assert_eq!(
        attribute(button, "class"),
        Some("ui-button ui-button--ghost ui-button--icon ui-sidebar-trigger".to_string())
    );
    assert_eq!(
        attribute(button, "data-slot"),
        Some("sidebar-trigger".to_string())
    );
    assert_eq!(attribute(button, "data-action"), Some("toggle".to_string()));
    assert_eq!(
        attribute(button, "popovertarget"),
        Some("app-nav".to_string())
    );
    assert_eq!(
        attribute(button, "popovertargetaction"),
        Some("toggle".to_string())
    );
    assert_eq!(
        attribute(button, "aria-controls"),
        Some("app-nav".to_string())
    );
    assert_eq!(attribute(button, "type"), Some("button".to_string()));
    assert_eq!(attribute(button, "disabled"), None);
    assert!(
        toggle.contains(r#"<span class="ui-sr-only">Menu</span>"#),
        "{toggle}"
    );

    let close = server(|| {
        rsx! {
            SidebarTrigger { action: SidebarTriggerAction::Close, disabled: true, label: " ", target: "app-nav" }
        }
    });
    let button = &opening_tags(&close, "button")[0];
    assert_eq!(attribute(button, "data-action"), Some("close".to_string()));
    assert_eq!(
        attribute(button, "popovertargetaction"),
        Some("hide".to_string())
    );
    assert_eq!(attribute(button, "disabled"), Some(String::new()));
    assert!(
        close.contains(r#"<span class="ui-sr-only">Close menu</span>"#),
        "{close}"
    );

    let labelled =
        server(|| rsx! { SidebarTrigger { label: "  Open navigation ", target: "app-nav" } });
    assert!(
        labelled.contains(r#"<span class="ui-sr-only">Open navigation</span>"#),
        "{labelled}"
    );

    let content =
        server(|| rsx! { SidebarTrigger { label: "Ignored", target: "app-nav", "Navigation" } });
    let button = &opening_tags(&content, "button")[0];
    assert_eq!(
        attribute(button, "class"),
        Some("ui-button ui-button--ghost ui-button--default-size ui-sidebar-trigger".to_string())
    );
    assert!(!content.contains("ui-sidebar-trigger__icon"), "{content}");
    assert!(!content.contains("ui-sr-only"), "{content}");
    assert!(!content.contains("Ignored"), "{content}");
    assert!(content.contains("Navigation"), "{content}");
}

#[test]
fn swipe_card_becomes_focusable_once_mounted() {
    fn card() -> Element {
        rsx! { SwipeCard { label: "Recipe", "Pasta" } }
    }

    assert!(!server(card).contains("tabindex"));

    let after = settled(card);
    let root = &opening_tags(&after, "div")[0];
    assert_eq!(attribute(root, "data-enhanced"), Some("true".to_string()));
    assert_eq!(attribute(root, "data-state"), Some("idle".to_string()));
    let surface = &opening_tags(&after, "div")[1];
    assert_eq!(attribute(surface, "tabindex"), Some("0".to_string()));
    assert_eq!(attribute(surface, "inert"), None);
}

#[test]
fn menubar_items_share_one_tab_stop_skipping_disabled_items() {
    fn menubar() -> Element {
        rsx! {
            Menubar { aria_label: "Application",
                MenubarItem { disabled: true, "File" }
                MenubarItem { "Edit" }
                MenubarItem { "View" }
            }
        }
    }

    assert_eq!(
        tabindexes(&server(menubar), "button"),
        vec![None, None, None]
    );
    assert_eq!(
        tabindexes(&settled(menubar), "button"),
        vec![
            Some("-1".to_string()),
            Some("0".to_string()),
            Some("-1".to_string())
        ]
    );
}

#[test]
fn toggle_groups_rove_and_lone_toggles_do_not() {
    fn group() -> Element {
        rsx! {
            ToggleGroup { aria_label: "Style", role: "group",
                Toggle { "Bold" }
                Toggle { default_pressed: true, "Italic" }
            }
            Toggle { "Alone" }
        }
    }

    let html = settled(group);
    assert_eq!(
        tabindexes(&html, "button"),
        vec![Some("0".to_string()), Some("-1".to_string()), None]
    );
    let pressed: Vec<Option<String>> = opening_tags(&html, "button")
        .iter()
        .map(|attributes| attribute(attributes, "aria-pressed"))
        .collect();
    assert_eq!(
        pressed,
        vec![
            Some("false".to_string()),
            Some("true".to_string()),
            Some("false".to_string())
        ]
    );
}

#[test]
fn navigation_menu_links_stay_in_the_tab_order() {
    fn menu() -> Element {
        rsx! {
            NavigationMenu { aria_label: "Primary",
                NavigationMenuLink { href: "/a", "A" }
                NavigationMenuLink { current: true, href: "/b", "B" }
            }
        }
    }

    let html = settled(menu);
    assert_eq!(tabindexes(&html, "a"), vec![None, None]);
    assert_eq!(
        attribute(&opening_tags(&html, "a")[1], "aria-current"),
        Some("page".to_string())
    );
}

#[test]
fn back_to_top_stays_usable_without_a_scroll_position() {
    fn button() -> Element {
        rsx! { BackToTop { reveal_after: 300.0, "Top" } }
    }

    let before = &opening_tags(&server(button), "button")[0];
    assert_eq!(attribute(before, "data-state"), Some("hidden".to_string()));
    assert_eq!(attribute(before, "inert"), Some(String::new()));

    // Like Dioxus Native, the test renderer has no window to scroll: the button stays visible.
    let after = &opening_tags(&settled(button), "button")[0];
    assert_eq!(attribute(after, "data-state"), Some("visible".to_string()));
    assert_eq!(attribute(after, "inert"), None);
}

#[test]
fn heading_anchor_hides_copy_without_a_location() {
    let html = settled(|| rsx! { HeadingAnchor { id: "install", "Install" } });
    let copy = &opening_tags(&html, "button")[0];
    assert_eq!(attribute(copy, "hidden"), Some(String::new()));
    assert_eq!(
        attribute(&opening_tags(&html, "a")[0], "href"),
        Some("#install".to_string())
    );
}

#[test]
fn controlled_toggles_follow_their_value() {
    let theme = server(|| rsx! { ThemeToggle { value: "paper-dark" } });
    assert_eq!(
        attribute(&opening_tags(&theme, "button")[0], "aria-pressed"),
        Some("true".to_string())
    );

    let custom =
        server(|| rsx! { ThemeToggle { value: "night", dark_theme: "night", light_theme: "day" } });
    assert_eq!(
        attribute(&opening_tags(&custom, "button")[0], "aria-pressed"),
        Some("true".to_string())
    );

    let language = server(|| rsx! { LanguageToggle { value: "es" } });
    let button = &opening_tags(&language, "button")[0];
    assert_eq!(
        attribute(button, "data-ui-language-value"),
        Some("es".to_string())
    );
    assert_eq!(
        attribute(button, "data-ui-language-next-value"),
        Some("en".to_string())
    );
    assert_eq!(
        attribute(button, "aria-label"),
        Some("Change language from Español to English".to_string())
    );

    let toggle = server(|| rsx! { Toggle { pressed: false, "Bold" } });
    let button = &opening_tags(&toggle, "button")[0];
    assert_eq!(attribute(button, "aria-pressed"), Some("false".to_string()));
    assert_eq!(
        attribute(button, "data-ui-controlled"),
        Some("true".to_string())
    );
}

#[test]
fn command_parts_render_their_hooks() {
    let html = settled(|| {
        rsx! {
            Command {
                CommandInput { aria_label: "Search" }
                CommandItem { value: "Open docs", "Docs" }
                CommandEmpty { "No results" }
            }
        }
    });
    let input = &opening_tags(&html, "input")[0];
    assert_eq!(attribute(input, "type"), Some("search".to_string()));
    assert_eq!(attribute(input, "class"), Some("ui-input".to_string()));
    let item = &opening_tags(&html, "button")[0];
    assert_eq!(attribute(item, "hidden"), None);
    // The empty message only shows while a query matches nothing.
    let empty = &opening_tags(&html, "p")[0];
    assert_eq!(attribute(empty, "hidden"), Some(String::new()));
}

#[test]
fn load_more_auto_gives_the_sentinel_an_id() {
    let html = server(|| rsx! { LoadMore { auto: true } });
    let root = &opening_tags(&html, "div")[0];
    assert_eq!(attribute(root, "data-auto"), Some(String::new()));
    let sentinel = &opening_tags(&html, "span")[0];
    assert!(attribute(sentinel, "id").is_some_and(|id| id.ends_with("-sentinel")));

    let manual = server(|| rsx! { LoadMore {} });
    assert_eq!(attribute(&opening_tags(&manual, "span")[0], "id"), None);
}

#[test]
fn selection_counts_follow_the_locale() {
    let english = server(|| rsx! { SelectionBar { count: 1234 } });
    assert!(english.contains(">1,234 selected<"), "{english}");

    let german = server(
        || rsx! { SelectionBar { count: 1234, locale: "de", label: "{{count}} ausgewählt" } },
    );
    assert!(german.contains(">1.234 ausgewählt<"), "{german}");
}

#[test]
fn pagination_handlers_keep_real_links() {
    let html = server(|| rsx! { Pagination { current: 2, total: 3, on_page_change: move |_| {} } });
    let links = opening_tags(&html, "a");
    assert_eq!(links.len(), 5);
    assert_eq!(attribute(&links[0], "href"), Some("?page=1".to_string()));
}

#[test]
fn stepper_before_the_first_step_is_all_upcoming() {
    let html =
        server(|| rsx! { Stepper { current_step: -1, steps: vec!["A".into(), "B".into()] } });
    let states: Vec<Option<String>> = opening_tags(&html, "li")
        .iter()
        .map(|attributes| attribute(attributes, "data-state"))
        .collect();
    assert_eq!(
        states,
        vec![Some("upcoming".to_string()), Some("upcoming".to_string())]
    );
    assert!(!html.contains("aria-current"));
}

#[test]
fn adversarial_inputs_render_safely() {
    let html = server(|| {
        let long = "a".repeat(100_000);
        rsx! {
            ShareLinks { url: format!("https://{long}\u{0}") }
            HeadingAnchor { id: long.clone(), label: "{{heading}}".repeat(10_000), "Long" }
            Pagination { current: u64::MAX, total: u64::MAX, siblings: u32::MAX, boundaries: u32::MAX }
            SidebarItem { href: format!("javascript:{long}"), label: "Unsafe" }
        }
    });

    // The unsafe share URL renders nothing, the unsafe sidebar link has no href, and the window
    // stays proportional to the clamped radius.
    assert!(!html.contains("ui-share-links"));
    let sidebar = opening_tags(&html, "a")
        .into_iter()
        .find(|attributes| attribute(attributes, "class") == Some("ui-sidebar-item".to_string()))
        .expect("sidebar item");
    assert_eq!(attribute(&sidebar, "href"), None);
    assert!(opening_tags(&html, "li").len() < 250);
}
