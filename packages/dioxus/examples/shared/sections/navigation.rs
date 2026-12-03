//! Gallery section: navigation and actions: `AppHeader`, `BackToTop`, `Breadcrumb`, `Command`,
//! `ContextNavigation`, `HeadingAnchor`, `Link`, `LoadMore`, `Menubar`, `NavigationMenu`,
//! `PageNav`, `Pagination`, `Sidebar`, `SidebarItem`, `SidebarTrigger`, `SiteFooter`,
//! `SiteHeader`, `SkipLink`, `ButtonLink`, `Stepper`, `Anchor`, `SpeedDial`, `ShareLinks`,
//! `ButtonGroup`, `CopyButton`, `SelectionBar`, `SwipeCard`, `ThemeToggle`, `Toggle`,
//! `ToggleGroup`, and `LanguageToggle`.

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const ROW: &str = "display: flex; flex-wrap: wrap; gap: 12px; align-items: center;";
const COLUMN: &str = "display: flex; flex-direction: column; gap: 16px;";

/// Every navigation component in its common states.
#[component]
pub fn NavigationSection() -> Element {
    rsx! {
        section { style: COLUMN,
            h2 { class: "ui-label", "Navigation" }
            SiteChrome {}
            PageLocation {}
            Menus {}
            Actions {}
            Feeds {}
        }
    }
}

/// `SiteHeader`, `AppHeader`, `Sidebar`, `SidebarTrigger`, `ContextNavigation`, `SkipLink`, and
/// `SiteFooter`.
#[component]
fn SiteChrome() -> Element {
    let mut theme = use_signal(|| "light".to_string());
    let mut language = use_signal(|| "en".to_string());
    let mut section = use_signal(|| "inbox".to_string());

    rsx! {
        div { "data-theme": theme(), style: COLUMN,
            SkipLink { href: "#gallery-main", "Skip to content" }
            SiteHeader {
                sticky: false,
                brand: rsx! {
                    Link { href: "#", variant: LinkVariant::Inherit, "Lumen" }
                },
                actions: rsx! {
                    ThemeToggle { value: theme(), on_value_change: move |next| theme.set(next) }
                    LanguageToggle { value: language(), on_value_change: move |next| language.set(next) }
                },
                a { href: "#docs", "Docs" }
                a { href: "#components", "Components" }
            }
            AppHeader {
                sticky: false,
                leading: rsx! {
                    SidebarTrigger { target: "gallery-sidebar" }
                },
                status: rsx! {
                    Badge { variant: BadgeVariant::Success, "Live" }
                },
                actions: rsx! {
                    Button { size: ButtonSize::Sm, "New project" }
                },
                Breadcrumb {
                    items: vec![BreadcrumbItem::link("Workspace", "#"), BreadcrumbItem::text("Projects")],
                }
            }
            div { style: "display: flex; gap: 16px;",
                // Below 48rem the sidebar is a sheet that the header trigger opens. Dioxus Native has
                // no Popover API, so keep the native gallery window at least 48rem wide.
                Sidebar { aria_label: "Mail", collapse: SidebarCollapse::Sheet, id: "gallery-sidebar",
                    SidebarTrigger { action: SidebarTriggerAction::Close, target: "gallery-sidebar" }
                    nav { style: "display: flex; flex-direction: column;",
                        for (key , label , badge) in [("inbox", "Inbox", "12"), ("drafts", "Drafts", ""), ("archive", "Archive", "")] {
                            SidebarItem {
                                key: "{key}",
                                badge,
                                current: section() == key,
                                href: "#{key}",
                                label,
                                onclick: move |event: MouseEvent| {
                                    event.prevent_default();
                                    section.set(key.to_string());
                                    // In-app navigation leaves the sheet open; close it on web and
                                    // desktop. Dioxus Native runs no scripts, so this does nothing there.
                                    let _ = dioxus::document::eval(
                                        "document.getElementById('gallery-sidebar')?.hidePopover?.()",
                                    );
                                },
                            }
                        }
                        SidebarItem { disabled: true, href: "#spam", label: "Spam", description: "Disabled" }
                    }
                }
                ContextNavigation {
                    context: rsx! {
                        Badge { variant: BadgeVariant::Secondary, "Web" }
                    },
                    NavigationMenu { aria_label: "Web documentation",
                        NavigationMenuLink { current: true, href: "#overview", "Overview" }
                        NavigationMenuLink { href: "#components", "Components" }
                        NavigationMenuLink { href: "#playground", "Playground" }
                    }
                }
            }
            p { id: "gallery-main", "Theme: {theme} · Language: {language} · Section: {section}" }
        }
    }
}

/// `Breadcrumb`, `Pagination`, `PageNav`, `Stepper`, `Anchor`, `HeadingAnchor`, and `BackToTop`.
#[component]
fn PageLocation() -> Element {
    let mut page = use_signal(|| 5_u64);
    let mut step = use_signal(|| 1_i64);
    let mut active = use_signal(|| "#install".to_string());

    rsx! {
        div { style: COLUMN,
            Breadcrumb {
                items: vec![
                    BreadcrumbItem::link("Home", "#"),
                    BreadcrumbItem::link("Docs", "#"),
                    BreadcrumbItem::text("Navigation"),
                ],
            }
            Pagination {
                current: page(),
                total: 12,
                on_page_change: move |next| page.set(next),
            }
            PageNav {
                previous: PageNavLink::new("#alerts", "Alerts"),
                next: PageNavLink::new("#buttons", "Buttons"),
                position: "Part 2 of 5",
            }
            Stepper {
                current_step: step(),
                steps: vec!["Cart".into(), StepperStep::new("Shipping", "Address and speed"), "Payment".into()],
            }
            ButtonGroup { aria_label: "Stepper controls", role: "group",
                Button {
                    variant: ButtonVariant::Outline,
                    onclick: move |_| step.set((step() - 1).max(-1)),
                    "Back"
                }
                Button {
                    variant: ButtonVariant::Outline,
                    onclick: move |_| step.set((step() + 1).min(3)),
                    "Next"
                }
            }
            div { style: "display: grid; grid-template-columns: 1fr 200px; gap: 16px;",
                div {
                    HeadingAnchor { id: "install", "Install" }
                    HeadingAnchor { id: "usage", level: HeadingAnchorLevel::H3, "Usage" }
                }
                Anchor {
                    value: active(),
                    on_value_change: move |href| active.set(href),
                    items: vec![AnchorLink::new("#install", "Install"), AnchorLink::new("#usage", "Usage").depth(2)],
                }
            }
            BackToTop { aria_label: "Back to top", focus_target: "#gallery-main", "↑ Top" }
        }
    }
}

/// `Menubar`, `Command`, `Toggle`, `ToggleGroup`, and `SpeedDial`.
#[component]
fn Menus() -> Element {
    let mut last = use_signal(|| "Nothing yet".to_string());
    let mut bold = use_signal(|| false);

    rsx! {
        div { style: COLUMN,
            Menubar { aria_label: "Application",
                for name in ["File", "Edit", "View"] {
                    MenubarItem { key: "{name}", onclick: move |_| last.set(format!("Menu: {name}")), "{name}" }
                }
                MenubarItem { disabled: true, "Help" }
            }
            Command {
                CommandInput { aria_label: "Command search", placeholder: "Type a command..." }
                CommandList {
                    for name in ["Open documentation", "Toggle theme", "Create component"] {
                        CommandItem { key: "{name}", onclick: move |_| last.set(format!("Command: {name}")), "{name}" }
                    }
                }
                CommandEmpty { "No matching commands" }
            }
            div { style: ROW,
                Toggle { pressed: bold(), on_pressed_change: move |next| bold.set(next), aria_label: "Bold", "B" }
                ToggleGroup { aria_label: "Alignment", role: "group",
                    Toggle { default_pressed: true, "Left" }
                    Toggle { "Center" }
                    Toggle { disabled: true, "Right" }
                }
                SpeedDial {
                    actions: vec![
                        SpeedDialAction::new("Edit").icon("pencil"),
                        SpeedDialAction::new("Share").icon("share-2"),
                        SpeedDialAction::new("Delete").icon("trash"),
                    ],
                    on_action: move |value| last.set(format!("Speed dial: {value}")),
                }
            }
            p { "Last action: {last} · Bold: {bold}" }
        }
    }
}

/// `Link`, `ButtonLink`, `CopyButton`, and `ShareLinks`.
#[component]
fn Actions() -> Element {
    rsx! {
        div { style: ROW,
            Link { href: "https://santi020k.com", new_tab: true, "santi020k" }
            ButtonLink { href: "#start", "Get started" }
            ButtonLink { href: "#docs", variant: ButtonLinkVariant::Secondary, "Docs" }
            CopyButton { value: "cargo add lumen-dioxus", "Copy install command" }
            ShareLinks { title: "Lumen", url: "https://lumen.santi020k.com", native_share: true }
        }
    }
}

/// `SelectionBar`, `LoadMore`, and `SwipeCard`.
#[component]
fn Feeds() -> Element {
    let mut selected = use_signal(|| 2_u64);
    let mut items = use_signal(|| 3_u64);
    let mut loading = use_signal(|| false);
    let mut card = use_signal(|| 0_u32);
    let mut choice = use_signal(|| "Swipe the card".to_string());

    rsx! {
        div { style: COLUMN,
            div { style: ROW,
                Button { variant: ButtonVariant::Outline, onclick: move |_| selected += 1, "Select one more" }
            }
            SelectionBar {
                count: selected(),
                label: SelectionBarCountLabel::plural("{count} file selected", "{count} files selected"),
                on_clear: move |()| selected.set(0),
                clear_on_escape: true,
                Button { size: ButtonSize::Sm, "Archive" }
            }
            ul { id: "gallery-feed",
                for index in 0..items() {
                    li { key: "{index}", "Item {index + 1}" }
                }
            }
            LoadMore {
                target: "gallery-feed",
                item_count: items(),
                loading: loading(),
                has_more: items() < 9,
                on_load_more: move |_| {
                    loading.set(true);
                    spawn(async move {
                        lumen_dioxus::time::sleep(std::time::Duration::from_millis(600)).await;
                        items += 3;
                        loading.set(false);
                    });
                },
            }
            SwipeCard {
                key: "{card}",
                label: "Recipe suggestion",
                on_swipe: move |direction: SwipeCardDirection| {
                    choice.set(format!("Chose {}", direction.as_str()));
                    card += 1;
                },
                Card {
                    CardHeader {
                        CardTitle { "Recipe {card + 1}" }
                        CardDescription { "Swipe, use the arrow keys, or the buttons." }
                    }
                }
            }
            p { "{choice}" }
        }
    }
}
