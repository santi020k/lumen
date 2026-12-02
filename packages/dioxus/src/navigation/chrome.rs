//! Site and application chrome: `AppHeader`, `SiteHeader`, `SiteFooter`, `Sidebar`,
//! `SidebarItem`, and `ContextNavigation`.

use std::rc::Rc;

use dioxus::prelude::*;

use crate::class::{Glass, compose};
use crate::hooks::use_unique_id;
use crate::overlay::{focus_element, is_escape};

use super::util::{has_slot, optional_text, resolve_safe_href};
use super::web::use_scroll_past;

/// `data-surface` for a glass prop.
pub(crate) fn surface(glass: Glass) -> &'static str {
    if glass == Glass::Off {
        "default"
    } else {
        "glass"
    }
}

/// Whether a panel uses Lumen's styling or only its behavior hooks.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum NavigationVariant {
    /// Lumen's surface styling.
    #[default]
    Default,
    /// Structure and hooks only, for custom styling.
    Unstyled,
}

impl NavigationVariant {
    /// The `data-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Unstyled => "unstyled",
        }
    }

    pub(crate) fn modifier(self, base: &str) -> Option<String> {
        (self == Self::Unstyled).then(|| format!("{base}--unstyled"))
    }
}

/// Props for [`AppHeader`].
#[derive(Props, Clone, PartialEq)]
pub struct AppHeaderProps {
    /// Leading control, usually the sidebar trigger.
    pub leading: Option<Element>,
    /// Badges, status dots, or metadata. Wraps below the title on narrow widths.
    pub status: Option<Element>,
    /// Trailing controls such as search, notifications, or the account menu.
    pub actions: Option<Element>,
    /// Keeps the bar pinned to the top of its scroll container.
    #[props(default)]
    pub sticky: bool,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<header>` or global attribute.
    #[props(extends = GlobalAttributes, extends = header)]
    pub attributes: Vec<Attribute>,
    /// The title or context, such as a [`Breadcrumb`](crate::Breadcrumb).
    pub children: Element,
}

/// The top bar of an application shell.
#[component]
pub fn AppHeader(props: AppHeaderProps) -> Element {
    let class = compose([
        Some("ui-app-header"),
        props.sticky.then_some("ui-app-header--sticky"),
        props.class.as_deref(),
    ]);
    let leading = props.leading.filter(|slot| has_slot(Some(slot)));
    let status = props.status.filter(|slot| has_slot(Some(slot)));
    let actions = props.actions.filter(|slot| has_slot(Some(slot)));

    rsx! {
        header {
            class,
            "data-slot": "app-header",
            "data-sticky": if props.sticky { "true" } else { "false" },
            ..props.attributes,
            if let Some(leading) = leading {
                div { class: "ui-app-header__leading", "data-slot": "app-header-leading", {leading} }
            }
            div { class: "ui-app-header__title", "data-slot": "app-header-title", {props.children} }
            if let Some(status) = status {
                div { class: "ui-app-header__status", "data-slot": "app-header-status", {status} }
            }
            if let Some(actions) = actions {
                div { class: "ui-app-header__actions", "data-slot": "app-header-actions", {actions} }
            }
        }
    }
}

/// Props for [`SiteFooter`].
#[derive(Props, Clone, PartialEq)]
pub struct SiteFooterProps {
    /// Logo lockup and a short description shown before the navigation groups.
    pub brand: Option<Element>,
    /// Bottom row for the copyright notice and attribution links.
    pub legal: Option<Element>,
    /// Accessible name of the footer navigation landmark. Defaults to `Footer`.
    #[props(default = "Footer".to_string(), into)]
    pub nav_label: String,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<footer>` or global attribute.
    #[props(extends = GlobalAttributes, extends = footer)]
    pub attributes: Vec<Attribute>,
    /// Navigation groups: each a `div { "data-slot": "site-footer-group", ... }` with a heading
    /// and a list of links.
    pub children: Element,
}

/// A website footer with brand, navigation groups, and a legal row.
#[component]
pub fn SiteFooter(props: SiteFooterProps) -> Element {
    let class = compose([Some("ui-site-footer"), props.class.as_deref()]);
    let brand = props.brand.filter(|slot| has_slot(Some(slot)));
    let legal = props.legal.filter(|slot| has_slot(Some(slot)));
    let has_navigation = has_slot(Some(&props.children));
    let nav_label = optional_text(Some(&props.nav_label)).unwrap_or_else(|| "Footer".to_string());

    rsx! {
        footer { class, "data-slot": "site-footer", ..props.attributes,
            div { class: "ui-site-footer__inner", "data-slot": "site-footer-inner",
                if brand.is_some() || has_navigation {
                    div { class: "ui-site-footer__top", "data-slot": "site-footer-top",
                        if let Some(brand) = brand {
                            div { class: "ui-site-footer__brand", "data-slot": "site-footer-brand", {brand} }
                        }
                        if has_navigation {
                            nav {
                                aria_label: nav_label,
                                class: "ui-site-footer__nav",
                                "data-slot": "site-footer-nav",
                                {props.children}
                            }
                        }
                    }
                }
                if let Some(legal) = legal {
                    div { class: "ui-site-footer__legal", "data-slot": "site-footer-legal", {legal} }
                }
            }
        }
    }
}

/// Props for [`SiteHeader`].
#[derive(Props, Clone, PartialEq)]
pub struct SiteHeaderProps {
    /// Logo lockup, usually a link to the home page.
    pub brand: Option<Element>,
    /// Theme toggle, repository link, or call to action. Collapses with the navigation.
    pub actions: Option<Element>,
    /// Accessible name of the collapsed-menu toggle. Defaults to `Menu`.
    #[props(default = "Menu".to_string(), into)]
    pub menu_label: String,
    /// Accessible name of the primary navigation landmark. Defaults to `Main`.
    #[props(default = "Main".to_string(), into)]
    pub nav_label: String,
    /// Keeps the header pinned to the top of the viewport while the page scrolls.
    #[props(default = true)]
    pub sticky: bool,
    /// Header id; the menu panel id is `{id}-panel`. Generated when unset.
    #[props(into)]
    pub id: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<header>` or global attribute.
    #[props(extends = GlobalAttributes, extends = header)]
    pub attributes: Vec<Attribute>,
    /// The primary navigation links.
    pub children: Element,
}

/// A public website header whose navigation collapses behind a menu toggle on narrow widths.
///
/// Server rendering keeps the navigation visible with the toggle hidden, like lumen-react before
/// hydration. Once mounted, the toggle appears and opens the menu; Escape closes it and returns
/// focus to the toggle, and following a navigation link closes it.
#[component]
pub fn SiteHeader(props: SiteHeaderProps) -> Element {
    let generated = use_unique_id();
    let panel_id = format!(
        "{}-panel",
        props
            .id
            .clone()
            .unwrap_or_else(|| format!("ui-site-header-{generated}"))
    );
    let mut open = use_signal(|| false);
    let mut enhanced = use_signal(|| false);
    let mut toggle_node = use_signal(|| None::<Rc<MountedData>>);
    let scrolled = use_scroll_past(Some(8.0));

    use_effect(move || enhanced.set(true));

    let enhanced = enhanced();
    let is_open = open();
    let class = compose([
        Some("ui-site-header"),
        props.sticky.then_some("ui-site-header--sticky"),
        props.class.as_deref(),
    ]);
    let state = enhanced.then_some(if is_open { "open" } else { "closed" });
    let brand = props.brand.filter(|slot| has_slot(Some(slot)));
    let actions = props.actions.filter(|slot| has_slot(Some(slot)));
    let menu_label = optional_text(Some(&props.menu_label)).unwrap_or_else(|| "Menu".to_string());
    let nav_label = optional_text(Some(&props.nav_label)).unwrap_or_else(|| "Main".to_string());

    rsx! {
        header {
            class,
            "data-collapsible": enhanced.then_some("true"),
            "data-scrolled": (scrolled() == Some(true)).then_some(""),
            "data-slot": "site-header",
            "data-state": state,
            "data-sticky": if props.sticky { "true" } else { "false" },
            "data-ui-owner": "dioxus",
            "data-ui-site-header": "true",
            id: props.id,
            ..props.attributes,
            div {
                class: "ui-site-header__inner",
                "data-slot": "site-header-inner",
                onkeydown: move |event| {
                    if is_escape(&event) && open() {
                        event.prevent_default();
                        open.set(false);
                        focus_element(toggle_node());
                    }
                },
                if let Some(brand) = brand {
                    div { class: "ui-site-header__brand", "data-slot": "site-header-brand", {brand} }
                }
                button {
                    aria_controls: panel_id.clone(),
                    aria_expanded: if is_open { "true" } else { "false" },
                    class: "ui-site-header__toggle",
                    "data-slot": "site-header-toggle",
                    "data-ui-site-header-toggle": "true",
                    hidden: !enhanced,
                    r#type: "button",
                    onclick: move |_| open.toggle(),
                    onmounted: move |event| toggle_node.set(Some(event.data())),
                    span { aria_hidden: "true", class: "ui-site-header__toggle-icon" }
                    span { class: "ui-site-header__toggle-label", "{menu_label}" }
                }
                div { class: "ui-site-header__panel", "data-slot": "site-header-panel", id: panel_id,
                    nav {
                        aria_label: nav_label,
                        class: "ui-site-header__nav",
                        "data-slot": "site-header-nav",
                        // Following a navigation link should leave the page with the menu closed.
                        onclick: move |_| {
                            if *open.peek() {
                                open.set(false);
                            }
                        },
                        {props.children}
                    }
                    if let Some(actions) = actions {
                        div { class: "ui-site-header__actions", "data-slot": "site-header-actions", {actions} }
                    }
                }
            }
        }
    }
}

/// Props for [`Sidebar`].
#[derive(Props, Clone, PartialEq)]
pub struct SidebarProps {
    /// Surface styling or hooks only.
    #[props(default)]
    pub variant: NavigationVariant,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<aside>` or global attribute.
    #[props(extends = GlobalAttributes, extends = aside)]
    pub attributes: Vec<Attribute>,
    /// Navigation, usually a `nav` of [`SidebarItem`]s.
    pub children: Element,
}

/// The side panel of an application shell.
#[component]
pub fn Sidebar(props: SidebarProps) -> Element {
    let unstyled = props.variant.modifier("ui-sidebar");
    let glass = props.glass.class("ui-sidebar");
    let class = compose([
        Some("ui-sidebar"),
        unstyled.as_deref(),
        glass.as_deref(),
        props.class.as_deref(),
    ]);

    rsx! {
        aside {
            class,
            "data-slot": "sidebar",
            "data-surface": surface(props.glass),
            "data-variant": props.variant.as_str(),
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`SidebarItem`].
#[derive(Props, Clone, PartialEq)]
pub struct SidebarItemProps {
    /// Visible link text.
    #[props(into)]
    pub label: String,
    /// Destination. Unsafe values (executable schemes, credentials) are dropped.
    #[props(into)]
    pub href: Option<String>,
    /// Secondary line under the label.
    #[props(into)]
    pub description: Option<String>,
    /// Leading icon, hidden from assistive technology because the label names the link.
    pub icon: Option<Element>,
    /// Trailing count or short status, read as "Label (badge)". Blank values render nothing.
    #[props(into)]
    pub badge: Option<String>,
    /// Marks the link as the current page.
    #[props(default)]
    pub current: bool,
    /// Renders the link without `href` and with `aria-disabled`, so it cannot navigate or take
    /// focus.
    #[props(default)]
    pub disabled: bool,
    /// Click handler. Call `prevent_default` on the event to route inside the app instead.
    pub onclick: Option<EventHandler<MouseEvent>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<a>` or global attribute.
    #[props(extends = GlobalAttributes, extends = a)]
    pub attributes: Vec<Attribute>,
}

/// A sidebar navigation link with an optional icon, a two-line label, and a trailing count.
#[component]
pub fn SidebarItem(props: SidebarItemProps) -> Element {
    let class = compose([Some("ui-sidebar-item"), props.class.as_deref()]);
    let href = if props.disabled {
        None
    } else {
        props.href.as_deref().and_then(resolve_safe_href)
    };
    let badge = props
        .badge
        .as_deref()
        .map(str::trim)
        .filter(|badge| !badge.is_empty())
        .map(str::to_string);
    let description = props
        .description
        .filter(|description| !description.trim().is_empty());
    let icon = props.icon.filter(|slot| has_slot(Some(slot)));
    let onclick = props.onclick;
    let disabled = props.disabled;

    rsx! {
        a {
            aria_current: props.current.then_some("page"),
            aria_disabled: disabled.then_some("true"),
            class,
            "data-slot": "sidebar-item",
            href,
            role: disabled.then_some("link"),
            onclick: move |event| {
                if disabled {
                    return;
                }

                if let Some(handler) = onclick {
                    handler.call(event);
                }
            },
            ..props.attributes,
            if let Some(icon) = icon {
                span { aria_hidden: "true", class: "ui-sidebar-item__icon", "data-slot": "sidebar-item-icon", {icon} }
            }
            span { class: "ui-sidebar-item__text", "data-slot": "sidebar-item-text",
                span { class: "ui-sidebar-item__label", "data-slot": "sidebar-item-label", "{props.label}" }
                if let Some(description) = description {
                    span { class: "ui-sidebar-item__description", "data-slot": "sidebar-item-description", "{description}" }
                }
            }
            if let Some(badge) = badge {
                span { class: "ui-sidebar-item__badge", "data-slot": "sidebar-item-badge",
                    span { class: "ui-sr-only", " (" }
                    "{badge}"
                    span { class: "ui-sr-only", ")" }
                }
            }
        }
    }
}

/// Props for [`ContextNavigation`].
#[derive(Props, Clone, PartialEq)]
pub struct ContextNavigationProps {
    /// A context switcher, such as a platform or version select, shown before the navigation.
    pub context: Option<Element>,
    /// Surface styling or hooks only.
    #[props(default)]
    pub variant: NavigationVariant,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The navigation for the selected context, usually a [`NavigationMenu`](crate::NavigationMenu).
    pub children: Element,
}

/// Navigation that changes with a context switcher, such as docs for one platform.
#[component]
pub fn ContextNavigation(props: ContextNavigationProps) -> Element {
    let unstyled = props.variant.modifier("ui-context-navigation");
    let class = compose([
        Some("ui-context-navigation"),
        unstyled.as_deref(),
        props.class.as_deref(),
    ]);
    let context = props.context.filter(|slot| has_slot(Some(slot)));

    rsx! {
        div {
            class,
            "data-slot": "context-navigation",
            "data-variant": props.variant.as_str(),
            ..props.attributes,
            if let Some(context) = context {
                div {
                    class: "ui-context-navigation__context",
                    "data-slot": "context-navigation-context",
                    {context}
                }
            }
            {props.children}
        }
    }
}
