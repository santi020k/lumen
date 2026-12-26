//! Markup parity with `@santi020k/lumen-react` for feedback states, progress bars, toasts,
//! dialogs, search dialogs, menus, popovers, tooltips, tours, and confirmation popovers. Open
//! states and `RouteProgress` are checked in `overlays_behavior.rs`, and the enhanced search dialog
//! in `overlays_search_dialog.rs`. See `tests/support/mod.rs` for the normalization rules.
// cspell:words encontrada

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const FIXTURES: &str = include_str!("fixtures/overlays.json");

#[test]
fn dioxus_markup_matches_lumen_react() {
    support::assert_group(FIXTURES, cases());
}

/// `useDialog` + `Sheet side="start"` with glass and an extra class in lumen-react.
#[component]
fn StartSheetCase() -> Element {
    let sheet = use_dialog();

    rsx! {
        Sheet {
            dialog: sheet,
            aria_label: "Navigation",
            class: "extra",
            glass: Glass::Subtle,
            side: SheetSide::Start,
            "Links"
        }
    }
}

/// A `DialogForm` whose function child renders an `ErrorSummary` and the submit button.
#[component]
fn DialogFormRenderCase() -> Element {
    rsx! {
        DialogForm {
            class: "extra",
            render: move |state: DialogFormState| rsx! {
                ErrorSummary { errors: state.errors, id: "rename-errors" }
                Button { loading: state.pending, r#type: "submit", "Save" }
            },
        }
    }
}

/// `useDialog` + `Sheet` with a `Button {...triggerProps}` in lumen-react.
#[component]
fn SheetCase() -> Element {
    let sheet = use_dialog();

    rsx! {
        div {
            DialogTrigger { dialog: sheet, variant: ButtonVariant::Outline, "Open details" }
            Sheet { dialog: sheet, aria_labelledby: "details-title",
                h2 { id: "details-title", "Details" }
            }
        }
    }
}

/// A provider for markup checks; it never runs because the dialog stays closed.
fn no_results(_query: String) -> SearchDialogFuture {
    Box::pin(async { Ok(Vec::new()) })
}

// The `search` prop is a `Callback`, which can only be created inside a Dioxus runtime, so the
// search dialog cases build their props while rendering instead of in `cases()`.
#[component]
fn SearchDialogCase() -> Element {
    rsx! { SearchDialog { id: "site-search", search: no_results } }
}

#[component]
fn SearchDialogLabelsCase() -> Element {
    rsx! {
        SearchDialog {
            aria_describedby: "search-hint",
            class: "docs-search",
            id: "docs-search",
            labels: SearchDialogLabels {
                close: Some("Done".into()),
                empty: Some(" ".into()),
                failure: Some("Offline.".into()),
                field: Some("Query".into()),
                loading: Some("Loading…".into()),
                results: Some("{count} pages".into()),
                retry: Some("Try again".into()),
                title: Some(" Find docs ".into()),
            },
            search: no_results,
            shortcut: false,
        }
    }
}

/// `SearchDialogTrigger` before its dialog is ready: a plain fallback link.
#[component]
fn SearchTriggerCase() -> Element {
    let search = use_search_dialog();

    rsx! {
        SearchDialogTrigger { dialog: search, fallback_href: "/search", target: "site-search" }
    }
}

#[component]
fn SearchTriggerLabelCase() -> Element {
    let search = use_search_dialog();

    rsx! {
        SearchDialogTrigger {
            dialog: search,
            aria_label: "Search the docs",
            class: "nav-search",
            fallback_href: "/search?from=nav",
            label: " Find ",
            target: "site-search",
        }
    }
}

#[component]
fn SearchTriggerChildrenCase() -> Element {
    let search = use_search_dialog();

    rsx! {
        SearchDialogTrigger { dialog: search, fallback_href: "/search", target: "site-search",
            span { class: "extra", "Find pages" }
        }
    }
}

#[component]
fn DrawerCase() -> Element {
    let drawer = use_dialog();

    rsx! {
        Drawer { dialog: drawer, glass: Glass::Subtle, "Filters" }
    }
}

/// `useContextMenu` with `Button {...triggerProps}` and `ContextMenu {...menuProps}`.
#[component]
fn ContextMenuCase() -> Element {
    let menu = use_context_menu();

    rsx! {
        div {
            ContextMenuTrigger { menu, variant: ButtonVariant::Outline, "Project actions" }
            ContextMenu { menu, aria_label: "Project actions",
                button { role: "menuitem", r#type: "button", "Duplicate" }
                button { role: "menuitem", r#type: "button", "Rename" }
            }
        }
    }
}

#[allow(clippy::too_many_lines)]
fn cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "alert-dialog-closed",
            rsx! {
                AlertDialog { aria_describedby: "confirm-body", aria_labelledby: "confirm-title",
                    h2 { id: "confirm-title", "Delete project?" }
                    p { id: "confirm-body", "This cannot be undone." }
                }
            },
        ),
        (
            "alert-dialog-glass",
            rsx! { AlertDialog { class: "extra", glass: Glass::Strong, "Confirm" } },
        ),
        (
            "callout-default",
            rsx! { Callout { "Read the migration guide first." } },
        ),
        (
            "callout-labelled",
            rsx! { Callout { aria_label: "Tip", class: "extra", "Tip" } },
        ),
        (
            "callout-with-label",
            rsx! { Callout { label: "Compatibility", "Requires Safari 16.4 or newer." } },
        ),
        ("context-menu-controlled", rsx! { ContextMenuCase {} }),
        (
            "context-menu-glass",
            rsx! {
                ContextMenu { aria_label: "Actions", glass: Glass::Subtle,
                    button { role: "menuitem", r#type: "button", "Copy" }
                }
            },
        ),
        (
            "context-menu-static",
            rsx! {
                ContextMenu { aria_label: "Project actions", id: "project-menu",
                    button { role: "menuitem", r#type: "button", "Duplicate" }
                    button { role: "menuitem", r#type: "button", "Delete" }
                }
            },
        ),
        (
            "dialog-alert-responsive",
            rsx! { Dialog { alert: true, layout: DialogLayout::Responsive, "Alert" } },
        ),
        (
            "dialog-closed",
            rsx! {
                Dialog { aria_labelledby: "profile-title",
                    DialogHeader {
                        DialogTitle { id: "profile-title", "Edit profile" }
                    }
                    DialogBody { "Update your display name." }
                    DialogFooter {
                        DialogClose { variant: ButtonVariant::Secondary, "Close" }
                    }
                }
            },
        ),
        (
            "dialog-form-alert",
            rsx! {
                AlertDialog { aria_labelledby: "delete-title",
                    DialogForm {
                        DialogHeader {
                            DialogTitle { id: "delete-title", "Delete project?" }
                        }
                        DialogFooter {
                            DialogClose { variant: ButtonVariant::Secondary, "Cancel" }
                            Button { r#type: "submit", variant: ButtonVariant::Destructive, "Delete" }
                        }
                    }
                }
            },
        ),
        (
            "dialog-form-closed",
            rsx! {
                Dialog { aria_labelledby: "rename-title",
                    DialogForm { id: "rename-form",
                        DialogHeader {
                            DialogTitle { id: "profile-title", "Edit profile" }
                        }
                        DialogBody { "Update your display name." }
                        DialogFooter {
                            DialogClose { variant: ButtonVariant::Secondary, "Close" }
                        }
                    }
                }
            },
        ),
        ("dialog-form-render", rsx! { DialogFormRenderCase {} }),
        (
            "dialog-fullscreen-glass",
            rsx! { Dialog { class: "extra", glass: true, layout: DialogLayout::Fullscreen, "Full" } },
        ),
        (
            "dialog-title-h3",
            rsx! { DialogTitle { class: "extra", level: DialogTitleLevel::H3, "Section" } },
        ),
        ("drawer-dialog", rsx! { DrawerCase {} }),
        (
            "dropdown-menu-closed",
            rsx! {
                DropdownMenu {
                    DropdownMenuTrigger { class: "ui-button ui-button--outline", "Actions" }
                    DropdownMenuContent { aria_label: "Project actions",
                        DropdownMenuItem { "Edit" }
                        DropdownMenuItem { status: "Ctrl+D", "Duplicate" }
                        DropdownMenuSeparator {}
                        DropdownMenuItem { disabled: true, "Delete" }
                    }
                }
            },
        ),
        (
            "dropdown-menu-glass",
            rsx! {
                DropdownMenu { class: "extra", glass: Glass::Strong,
                    DropdownMenuTrigger { "More" }
                    DropdownMenuContent {
                        DropdownMenuItem { "Archive" }
                    }
                }
            },
        ),
        (
            "empty-compact-glass",
            rsx! {
                Empty { glass: Glass::Subtle, variant: EmptyVariant::Compact,
                    p { "Nothing yet." }
                }
            },
        ),
        (
            "empty-default",
            rsx! {
                Empty {
                    h3 { "No results" }
                    p { "Try another search." }
                }
            },
        ),
        (
            "error-state-assertive",
            rsx! {
                ErrorState {
                    announce: ErrorStateAnnounce::Assertive,
                    hide_graphic: true,
                    heading_level: 3,
                    title: "Payment failed",
                }
            },
        ),
        (
            "error-state-default",
            rsx! { ErrorState { title: "Something went wrong" } },
        ),
        (
            "error-state-full",
            rsx! {
                ErrorState {
                    actions: rsx! { Button { "Retry" } },
                    description: "Check your connection and try again.",
                    id: "sync-error",
                    kind: ErrorStateKind::Offline,
                    layout: ErrorStateLayout::Compact,
                    reference: "ERR-42",
                    reference_label: "Request",
                    title: "You are offline",
                    p { "Changes are saved locally." }
                }
            },
        ),
        (
            "error-state-not-found",
            rsx! {
                ErrorState { home_href: "/", kind: ErrorStateKind::NotFound, layout: ErrorStateLayout::Page }
            },
        ),
        (
            "error-state-not-found-localized",
            rsx! {
                ErrorState {
                    actions: rsx! { Button { "Buscar" } },
                    description: "",
                    heading_level: 1,
                    home_href: "https://example.com",
                    home_label: "Ir al inicio",
                    kind: ErrorStateKind::NotFound,
                    title: "Página no encontrada",
                }
            },
        ),
        (
            "error-state-unsafe-home",
            rsx! { ErrorState { home_href: "javascript:alert(1)", title: "Something went wrong" } },
        ),
        (
            "error-state-polite-page",
            rsx! {
                ErrorState {
                    announce: ErrorStateAnnounce::Polite,
                    class: "extra",
                    graphic: rsx! { span { "!" } },
                    heading_level: 1,
                    layout: ErrorStateLayout::Page,
                    title: "Page unavailable",
                }
            },
        ),
        (
            "hover-card-closed",
            rsx! {
                HoverCard {
                    PopoverTrigger { variant: ButtonVariant::Link, "@santi020k" }
                    PopoverPanel { "Design systems and tooling." }
                }
            },
        ),
        (
            "hover-card-glass",
            rsx! {
                HoverCard { glass: true,
                    PopoverTrigger { "Preview" }
                }
            },
        ),
        ("popconfirm-closed", rsx! { Popconfirm { "Delete" } }),
        (
            "popconfirm-custom",
            rsx! {
                Popconfirm {
                    cancel_label: "Keep",
                    class: "extra",
                    confirm_label: "Remove",
                    disabled: true,
                    title: "Remove this member?",
                    "Remove member"
                }
            },
        ),
        (
            "popover-closed",
            rsx! {
                Popover {
                    PopoverTrigger { variant: ButtonVariant::Outline, "Open details" }
                    PopoverPanel { aria_label: "Details", "Panel content" }
                }
            },
        ),
        (
            "popover-glass",
            rsx! {
                Popover { class: "extra", glass: Glass::Subtle,
                    PopoverTrigger { "Glass" }
                }
            },
        ),
        (
            "scroll-progress-bottom-tone",
            rsx! {
                ScrollProgress {
                    aria_label: "Article progress",
                    position: ScrollProgressPosition::Bottom,
                    target_id: "article",
                    tone: ScrollProgressTone::Success,
                }
            },
        ),
        ("scroll-progress-default", rsx! { ScrollProgress {} }),
        ("search-dialog-default", rsx! { SearchDialogCase {} }),
        ("search-dialog-labels", rsx! { SearchDialogLabelsCase {} }),
        (
            "search-dialog-trigger-children",
            rsx! { SearchTriggerChildrenCase {} },
        ),
        (
            "search-dialog-trigger-default",
            rsx! { SearchTriggerCase {} },
        ),
        (
            "search-dialog-trigger-label",
            rsx! { SearchTriggerLabelCase {} },
        ),
        ("sheet-dialog", rsx! { SheetCase {} }),
        ("sheet-start-glass", rsx! { StartSheetCase {} }),
        (
            "skeleton-circle-named",
            rsx! {
                Skeleton {
                    aria_label: "Loading avatar",
                    animation: SkeletonAnimation::None,
                    height: 48,
                    shape: SkeletonShape::Circle,
                    width: 48,
                }
            },
        ),
        ("skeleton-default", rsx! { Skeleton {} }),
        (
            "skeleton-solid",
            rsx! { Skeleton { pattern: SkeletonPattern::Solid } },
        ),
        (
            "skeleton-dots",
            rsx! {
                Skeleton {
                    animation: SkeletonAnimation::Pulse,
                    loaded: false,
                    pattern: SkeletonPattern::Dots,
                    shape: SkeletonShape::Text,
                    "Ada"
                }
            },
        ),
        (
            "skeleton-text-pulse",
            rsx! {
                Skeleton {
                    animation: SkeletonAnimation::Pulse,
                    class: "extra",
                    height: "0.75rem",
                    shape: SkeletonShape::Text,
                    width: "60%",
                }
            },
        ),
        (
            "skeleton-unsafe-size",
            rsx! { Skeleton { height: "url(x)", width: "1rem; color: red" } },
        ),
        (
            "status-dot-blank-label",
            rsx! { StatusDot { label: "   ", tone: StatusDotTone::Danger } },
        ),
        ("status-dot-default", rsx! { StatusDot {} }),
        (
            "status-dot-labelled",
            rsx! {
                StatusDot { class: "extra", label: "Online", pulse: true, tone: StatusDotTone::Success }
            },
        ),
        (
            "toast-default",
            rsx! {
                Toast {
                    strong { "Saved" }
                    p { "Your changes are live." }
                }
            },
        ),
        (
            "toast-destructive-glass",
            rsx! { Toast { glass: true, variant: ToastVariant::Destructive, "Build failed" } },
        ),
        (
            "toast-overrides",
            rsx! {
                Toast { aria_live: "off", class: "extra", role: "log", variant: ToastVariant::Success, "Synced" }
            },
        ),
        (
            "toast-provider-empty",
            rsx! {
                ToastProvider {
                    p { "App" }
                }
            },
        ),
        (
            "toast-provider-top-left",
            rsx! { ToastProvider { max_count: 2, placement: ToastPlacement::TopLeft, "App" } },
        ),
        (
            "toast-viewport-custom",
            rsx! { ToastViewport { aria_label: "Alerts", max_count: 2, placement: ToastPlacement::TopLeft } },
        ),
        ("toast-viewport-default", rsx! { ToastViewport {} }),
        (
            "tooltip-closed",
            rsx! {
                Tooltip {
                    Button {
                        aria_label: "Copy",
                        size: ButtonSize::Icon,
                        variant: ButtonVariant::Ghost,
                        "C"
                    }
                    TooltipContent { class: "extra", "Copy to clipboard" }
                }
            },
        ),
        (
            "tour-hidden",
            rsx! {
                Tour {
                    steps: vec![
                        TourStep::new("#search", "Search every component.").with_title("Search"),
                        TourStep::new("#theme", "Switch themes here."),
                    ],
                }
            },
        ),
        (
            "tour-open-labels",
            rsx! {
                Tour {
                    class: "extra",
                    close_label: "Skip",
                    default_open: true,
                    id: "welcome-tour",
                    next_label: "Continue",
                    steps: vec![TourStep::new("#only", "Only step.").with_title("Welcome")],
                    p { "Extra" }
                }
            },
        ),
    ]
}
