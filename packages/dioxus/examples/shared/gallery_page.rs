//! The gallery page shared by the native example and the visual comparison.
//!
//! The first wave lives here; every other component group renders from its own section file in
//! `sections/`. A section filter at the top narrows the page to one group or a search term. Every
//! group stays mounted while hidden, so each demo keeps its own state, and the default view shows
//! everything for the visual comparison.

#[path = "sections/charts.rs"]
mod charts;
#[path = "sections/content.rs"]
mod content;
#[path = "sections/data.rs"]
mod data;
#[path = "sections/inputs.rs"]
mod inputs;
#[path = "sections/layout.rs"]
mod layout;
#[path = "sections/motion.rs"]
mod motion;
#[path = "sections/navigation.rs"]
mod navigation;
#[path = "sections/overlays.rs"]
mod overlays;
#[path = "sections/pickers.rs"]
mod pickers;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

/// The filter value that shows every section.
const ALL: &str = "all";

/// One group in the gallery: its anchor slug, heading, summary, and extra search terms.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct GalleryGroup {
    slug: &'static str,
    title: &'static str,
    description: &'static str,
    keywords: &'static str,
}

/// Every gallery group, in page order.
const GROUPS: [GalleryGroup; 13] = [
    GalleryGroup {
        slug: "buttons",
        title: "Buttons",
        description: "Variants, sizes, and busy or disabled states.",
        keywords: "button action link",
    },
    GalleryGroup {
        slug: "cards",
        title: "Cards",
        description: "A grouped surface with a header, body, and actions.",
        keywords: "card surface plan",
    },
    GalleryGroup {
        slug: "forms",
        title: "Form basics",
        description: "Fields, labels, validation, checkboxes, and switches.",
        keywords: "field input label textarea checkbox switch email",
    },
    GalleryGroup {
        slug: "tabs",
        title: "Tabs",
        description: "Panels behind a keyboard-friendly tab list.",
        keywords: "tabs panel",
    },
    GalleryGroup {
        slug: "status",
        title: "Status",
        description: "Badges, alerts, progress, spinners, and avatars.",
        keywords: "badge alert progress spinner avatar separator",
    },
    GalleryGroup {
        slug: "layout",
        title: "Layout",
        description: "Headers, disclosures, structure, panes, carousel, kanban, and messages.",
        keywords: "hero accordion collapsible grid stack resizable carousel kanban scroll",
    },
    GalleryGroup {
        slug: "motion",
        title: "Motion",
        description: "Animated text, reveals, and decorative effects.",
        keywords: "animation reveal marquee dots",
    },
    GalleryGroup {
        slug: "overlays",
        title: "Feedback and overlays",
        description: "Dialogs, popovers, toasts, and empty states.",
        keywords: "dialog popover tooltip toast sheet empty",
    },
    GalleryGroup {
        slug: "navigation",
        title: "Navigation",
        description: "Menus, breadcrumbs, pagination, and toggles.",
        keywords: "menu breadcrumb pagination toggle sidebar",
    },
    GalleryGroup {
        slug: "inputs",
        title: "Inputs",
        description: "Every specialized input, one demo per component.",
        keywords: "combobox select slider otp password number search tag radio",
    },
    GalleryGroup {
        slug: "pickers",
        title: "Pickers",
        description: "Dates, colors, files, and phone numbers.",
        keywords: "date calendar color file phone",
    },
    GalleryGroup {
        slug: "content",
        title: "Content",
        description: "Code, keyboard keys, markdown, and media.",
        keywords: "code kbd markdown media typography",
    },
    GalleryGroup {
        slug: "data",
        title: "Data and charts",
        description: "Tables, stats, lists, and every chart type.",
        keywords: "table stat list chart graph sparkline",
    },
];

/// Whether a group passes the selected filter and the free-text search.
fn group_matches(group: &GalleryGroup, selected: &str, query: &str) -> bool {
    if selected != ALL && selected != group.slug {
        return false;
    }

    let query = query.trim().to_lowercase();

    if query.is_empty() {
        return true;
    }

    [group.title, group.description, group.keywords]
        .iter()
        .any(|text| text.to_lowercase().contains(&query))
}

/// How many groups pass the current filter and search.
fn visible_count(selected: &str, query: &str) -> usize {
    GROUPS
        .iter()
        .filter(|group| group_matches(group, selected, query))
        .count()
}

fn group(slug: &str) -> GalleryGroup {
    GROUPS
        .iter()
        .copied()
        .find(|group| group.slug == slug)
        .unwrap_or(GROUPS[0])
}

/// A link can target this group. Hidden demos stay mounted to preserve their state.
#[component]
fn GallerySection(
    slug: &'static str,
    selected: String,
    query: String,
    children: Element,
) -> Element {
    let info = group(slug);
    let visible = group_matches(&info, &selected, &query);
    // An inline `display` would override the `hidden` attribute, so hide through the style too.
    let style = if visible {
        "display: flex; flex-direction: column; gap: 16px; padding-top: 24px; border-top: 1px solid hsl(var(--line));"
    } else {
        "display: none;"
    };

    rsx! {
        section {
            id: "gallery-{slug}",
            aria_label: info.title,
            hidden: !visible,
            "data-gallery-section": slug,
            "data-gallery-hidden": (!visible).then_some("true"),
            style,
            SectionHeader {
                title: rsx! { "{info.title}" },
                description: rsx! { "{info.description}" },
            }
            {children}
        }
    }
}

/// The filter bar: one toggle per group plus a search field, with a live result count.
#[component]
fn GalleryFilter(selected: Signal<String>, query: Signal<String>) -> Element {
    let mut selected = selected;
    let mut query = query;
    let shown = visible_count(&selected(), &query());
    let total = GROUPS.len();

    rsx! {
        nav {
            aria_label: "Gallery sections",
            style: "display: flex; flex-direction: column; gap: 12px;",
            ToggleGroup {
                role: "group",
                aria_label: "Show section",
                style: "display: flex; flex-wrap: wrap; gap: 6px;",
                Toggle {
                    pressed: selected() == ALL,
                    onclick: move |_| selected.set(ALL.to_string()),
                    "All"
                }
                for info in GROUPS {
                    Toggle {
                        key: "{info.slug}",
                        pressed: selected() == info.slug,
                        onclick: move |_| {
                            // Pressing the active group again returns to the full page.
                            if selected() == info.slug {
                                selected.set(ALL.to_string());
                            } else {
                                selected.set(info.slug.to_string());
                            }
                        },
                        "{info.title}"
                    }
                }
            }
            div { style: "display: flex; flex-wrap: wrap; gap: 12px; align-items: end;",
                div { style: "display: flex; flex-direction: column; gap: 6px; flex: 1 1 16rem; max-width: 24rem;",
                    Label { r#for: "gallery-search", "Search sections" }
                    Input {
                        id: "gallery-search",
                        r#type: "search",
                        placeholder: "Try chart, dialog, or date",
                        value: query(),
                        oninput: move |event: FormEvent| query.set(event.value()),
                    }
                }
                p {
                    class: "ui-label",
                    role: "status",
                    aria_live: "polite",
                    style: "margin: 0;",
                    if shown == 0 {
                        "No sections match. Clear the search or choose All."
                    } else {
                        "Showing {shown} of {total} sections"
                    }
                }
            }
        }
    }
}

/// Every Lumen component, in one scrolling page.
#[component]
pub fn Gallery() -> Element {
    let selected = use_signal(|| ALL.to_string());
    let query = use_signal(String::new);
    let mut email = use_signal(String::new);
    let mut notifications = use_signal(|| true);
    let mut uploads = use_signal(|| 62.0);
    let mut presses = use_signal(|| 0_u32);
    let name_invalid = email.read().is_empty();
    let upload_label = format!("{:.0}% uploaded", uploads());
    let sel = selected();
    let q = query();

    rsx! {
        main { style: "display: flex; flex-direction: column; gap: 32px; max-width: 960px; padding: 24px 24px 48px;",
            div { style: "display: flex; flex-direction: column; gap: 16px;",
                PageHeader {
                    eyebrow: rsx! { "lumen-dioxus" },
                    title: rsx! { "Component gallery" },
                    description: rsx! { "Every Lumen component with local sample data. Filter by group or search to jump to a demo." },
                }
                GalleryFilter { selected, query }
            }

            GallerySection { slug: "buttons", selected: sel.clone(), query: q.clone(),
                div { style: "display: flex; flex-wrap: wrap; gap: 12px; align-items: center;",
                    Button { onclick: move |_| presses += 1, "Default" }
                    Button { variant: ButtonVariant::Secondary, "Secondary" }
                    Button { variant: ButtonVariant::Outline, "Outline" }
                    Button { variant: ButtonVariant::Ghost, "Ghost" }
                    Button { variant: ButtonVariant::Destructive, "Destructive" }
                    Button { variant: ButtonVariant::Link, "Link" }
                }
                div { style: "display: flex; flex-wrap: wrap; gap: 12px; align-items: center;",
                    Button { size: ButtonSize::Sm, "Small" }
                    Button { size: ButtonSize::Lg, "Large" }
                    Button { disabled: true, "Disabled" }
                    Button { loading: true, "Loading" }
                }
                p { class: "ui-label", style: "margin: 0;", "Default pressed {presses} times" }
            }

            GallerySection { slug: "cards", selected: sel.clone(), query: q.clone(),
                Card {
                    CardHeader {
                        CardTitle { "Workspace plan" }
                        CardDescription { "Upgrade to unlock shared libraries and audit logs." }
                    }
                    CardContent { "Billed yearly. Cancel anytime. Includes 10 seats." }
                    CardFooter {
                        Button { variant: ButtonVariant::Secondary, "Compare plans" }
                        Button { "Upgrade" }
                    }
                }
            }

            GallerySection { slug: "forms", selected: sel.clone(), query: q.clone(),
                Field { control_id: "email", invalid: name_invalid,
                    Label { r#for: "email", "Email" }
                    Input {
                        id: "email",
                        r#type: "email",
                        value: email(),
                        oninput: move |event: FormEvent| email.set(event.value()),
                    }
                    FieldError { message: name_invalid.then(|| "Enter an email address.".to_string()) }
                }
                Field { control_id: "bio",
                    Label { r#for: "bio", "Bio" }
                    Textarea { id: "bio", rows: 3, value: "Designer and maintainer." }
                }
                div { style: "display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center;",
                    label { style: "display: inline-flex; gap: 8px; align-items: center;",
                        Checkbox { default_checked: true, aria_label: "Remember me" }
                        "Remember me"
                    }
                    label { style: "display: inline-flex; gap: 8px; align-items: center;",
                        Switch {
                            checked: notifications(),
                            onchange: move |next| notifications.set(next),
                            aria_label: "Notifications",
                        }
                        if notifications() { "Notifications on" } else { "Notifications off" }
                    }
                }
            }

            GallerySection { slug: "tabs", selected: sel.clone(), query: q.clone(),
                Tabs { default_value: "overview",
                    TabsList { aria_label: "Project sections",
                        TabsTrigger { value: "overview", "Overview" }
                        TabsTrigger { value: "activity", "Activity" }
                        TabsTrigger { value: "settings", "Settings" }
                    }
                    TabsPanel { value: "overview", "12 open issues, 3 releases this month." }
                    TabsPanel { value: "activity", "Three pull requests merged today." }
                    TabsPanel { value: "settings", "Notifications and members." }
                }
            }

            GallerySection { slug: "status", selected: sel.clone(), query: q.clone(),
                div { style: "display: flex; flex-wrap: wrap; gap: 8px;",
                    Badge { "Default" }
                    Badge { variant: BadgeVariant::Secondary, "Secondary" }
                    Badge { variant: BadgeVariant::Outline, "Outline" }
                    Badge { variant: BadgeVariant::Success, "Success" }
                    Badge { variant: BadgeVariant::Warning, "Warning" }
                    Badge { variant: BadgeVariant::Destructive, "Destructive" }
                }
                Alert { strong { "Heads up. " } "A new version of Lumen is available." }
                Alert { variant: AlertVariant::Destructive, strong { "Build failed. " } "Check the logs." }
                Progress { value: uploads(), aria_label: "Upload progress" }
                div { style: "display: flex; flex-wrap: wrap; gap: 8px; align-items: center;",
                    Button {
                        size: ButtonSize::Sm,
                        variant: ButtonVariant::Outline,
                        disabled: uploads() >= 100.0,
                        onclick: move |_| uploads.set((uploads() + 10.0).min(100.0)),
                        "Advance upload"
                    }
                    Button {
                        size: ButtonSize::Sm,
                        variant: ButtonVariant::Ghost,
                        onclick: move |_| uploads.set(0.0),
                        "Reset"
                    }
                    span { class: "ui-label", "{upload_label}" }
                }
                div { style: "display: flex; gap: 12px; align-items: center;",
                    Spinner { aria_label: "Loading" }
                    Avatar { fallback: "SL", alt: "Santiago" }
                }
                Separator {}
            }

            GallerySection { slug: "layout", selected: sel.clone(), query: q.clone(),
                layout::LayoutSection {}
            }
            GallerySection { slug: "motion", selected: sel.clone(), query: q.clone(),
                motion::MotionSection {}
            }
            GallerySection { slug: "overlays", selected: sel.clone(), query: q.clone(),
                overlays::OverlaysSection {}
            }
            GallerySection { slug: "navigation", selected: sel.clone(), query: q.clone(),
                navigation::NavigationSection {}
            }
            GallerySection { slug: "inputs", selected: sel.clone(), query: q.clone(),
                inputs::InputsSection {}
            }
            GallerySection { slug: "pickers", selected: sel.clone(), query: q.clone(),
                pickers::PickersSection {}
            }
            GallerySection { slug: "content", selected: sel.clone(), query: q.clone(),
                content::ContentSection {}
            }
            GallerySection { slug: "data", selected: sel, query: q,
                data::DataSection {}
                charts::ChartsSection {}
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_group_shows_by_default() {
        assert_eq!(visible_count(ALL, ""), GROUPS.len());
        assert_eq!(visible_count(ALL, "   "), GROUPS.len());
    }

    #[test]
    fn group_slugs_are_unique() {
        for (index, info) in GROUPS.iter().enumerate() {
            assert!(
                GROUPS[index + 1..]
                    .iter()
                    .all(|other| other.slug != info.slug),
                "duplicate gallery slug {}",
                info.slug
            );
            assert_ne!(info.slug, ALL);
        }
    }

    #[test]
    fn selecting_a_group_shows_only_that_group() {
        assert_eq!(visible_count("inputs", ""), 1);
        assert!(group_matches(&group("inputs"), "inputs", ""));
        assert!(!group_matches(&group("layout"), "inputs", ""));
    }

    #[test]
    fn search_matches_titles_and_keywords_case_insensitively() {
        assert!(group_matches(&group("data"), ALL, "CHART"));
        assert!(group_matches(&group("overlays"), ALL, " dialog "));
        assert!(!group_matches(&group("buttons"), ALL, "dialog"));
        assert_eq!(visible_count(ALL, "no such component"), 0);
        assert_eq!(visible_count("buttons", "dialog"), 0);
    }

    #[test]
    fn default_gallery_renders_every_section_and_harness_target() {
        // Match the visual harness, which renders the gallery inside the theme root.
        let html = dioxus_ssr::render_element(rsx! {
            lumen_dioxus::LumenTheme { Gallery {} }
        });

        for info in GROUPS {
            assert!(
                html.contains(&format!("id=\"gallery-{}\"", info.slug)),
                "missing section {}",
                info.slug
            );
        }
        assert!(
            !html.contains("data-gallery-hidden"),
            "a section is hidden by default"
        );
        for marker in [
            "ui-alert",
            "ui-avatar",
            "ui-badge",
            "ui-bar-chart",
            "ui-button",
            "ui-card",
            "ui-checkbox",
            "id=\"email\"",
            "ui-line-chart",
            "ui-progress",
            "ui-sparkline",
            "ui-stat",
            "ui-switch",
            "ui-tabs",
            "id=\"bio\"",
            "ui-toggle-group",
            "Showing 13 of 13 sections",
        ] {
            assert!(html.contains(marker), "gallery is missing {marker}");
        }
        // The visual harness compares the first `.ui-button`; the filter must not take its place.
        let first_button = html.find("ui-button").expect("a button renders");
        let buttons_section = html
            .find("id=\"gallery-buttons\"")
            .expect("the buttons section renders");
        assert!(buttons_section < first_button);
    }
}
