//! Gallery section: feedback and overlays: `Callout`, `Empty`, `ErrorState`, `RouteProgress`, `ScrollProgress`, `Skeleton`, `StatusDot`, `Toast`, `ToastViewport`, `AlertDialog`, `ContextMenu`, `Dialog` and its parts, `DialogForm`, `Drawer`, `DropdownMenu`, `HoverCard`, `Popover`, `SearchDialog`, `SearchDialogTrigger`, `Sheet`, `Tooltip`, `Tour`, and `Popconfirm`.

use std::time::Duration;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const ROW: &str = "display: flex; flex-wrap: wrap; gap: 12px; align-items: center;";
const COLUMN: &str = "display: flex; flex-direction: column; gap: 12px;";
const GRID: &str = "display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;";
const FILTERS: [&str; 3] = ["All", "Published", "Drafts"];
/// Title, link, and description of the pages the gallery's `SearchDialog` searches.
const PAGES: [(&str, &str, &str); 5] = [
    (
        "Getting started",
        "/docs/start",
        "Install Lumen and render a first component.",
    ),
    (
        "Theming",
        "/docs/theming",
        "Presets, palettes, and dark mode.",
    ),
    (
        "Dialogs",
        "/docs/dialogs",
        "Modal panels, sheets, and drawers.",
    ),
    (
        "Search dialog",
        "/docs/search-dialog",
        "Site search with Ctrl+K or Command+K.",
    ),
    (
        "Releases",
        "https://github.com/santi020k/lumen/releases",
        "Every published version.",
    ),
];

/// Every overlays component in its common states.
#[component]
pub fn OverlaysSection() -> Element {
    rsx! {
        section { style: "display: flex; flex-direction: column; gap: 20px;",
            h2 { class: "ui-label", "Feedback and overlays" }
            FeedbackStates {}
            ProgressBars {}
            ToastProvider { max_count: 3,
                ToastDemo {}
            }
            Dialogs {}
            InviteDialogForm {}
            SiteSearch {}
            Menus {}
            AnchoredPanels {}
            TourDemo {}
        }
    }
}

/// `Callout`, `StatusDot`, `Skeleton`, `Empty`, and `ErrorState`.
#[component]
fn FeedbackStates() -> Element {
    let mut loaded = use_signal(|| false);
    let mut offline = use_signal(|| false);
    let mut projects = use_signal(|| 0_u32);
    let kind = if offline() {
        ErrorStateKind::Offline
    } else {
        ErrorStateKind::Error
    };
    let title = if offline() {
        "You are offline"
    } else {
        "We couldn't load your projects"
    };

    rsx! {
        Callout {
            strong { "Heads up. " }
            "Overlays render in the tree and close through a dismiss layer, so they also work on Dioxus Native."
        }

        div { style: ROW,
            StatusDot { tone: StatusDotTone::Success, pulse: true }
            span { "API online" }
            StatusDot { tone: StatusDotTone::Warning, label: "Search degraded" }
            StatusDot { tone: StatusDotTone::Danger, label: "Payments offline" }
            StatusDot { tone: StatusDotTone::Neutral, label: "Status unknown" }
            Badge { variant: BadgeVariant::Success,
                StatusDot {}
                "Healthy"
            }
        }

        Card {
            CardContent {
                if loaded() {
                    div { style: ROW,
                        Avatar { fallback: "AP", alt: "Ada Park" }
                        div { style: "display: flex; flex-direction: column; gap: 4px;",
                            strong { "Ada Park" }
                            span { "Design systems lead" }
                        }
                    }
                } else {
                    div { style: ROW,
                        Skeleton {
                            shape: SkeletonShape::Circle,
                            width: 40,
                            height: 40,
                        }
                        div { style: "display: flex; flex: 1; flex-direction: column; gap: 8px;",
                            Skeleton { shape: SkeletonShape::Text, width: "40%" }
                            Skeleton {
                                shape: SkeletonShape::Text,
                                width: "25%",
                                animation: SkeletonAnimation::Pulse,
                            }
                        }
                    }
                }
            }
            CardFooter {
                Button {
                    variant: ButtonVariant::Secondary,
                    onclick: move |_| loaded.set(!loaded()),
                    if loaded() { "Show loading state" } else { "Finish loading" }
                }
            }
        }

        div { style: GRID,
            Empty { variant: EmptyVariant::Compact,
                h3 { "No projects yet" }
                p { "Projects created: {projects}" }
                Button { onclick: move |_| projects += 1, "New project" }
            }
            ErrorState {
                kind,
                title,
                layout: ErrorStateLayout::Compact,
                description: "Check your connection and try again.",
                reference: "REQ-2048",
                announce: ErrorStateAnnounce::Polite,
                actions: rsx! {
                    Button {
                        variant: ButtonVariant::Secondary,
                        onclick: move |_| offline.set(!offline()),
                        "Switch state"
                    }
                },
            }
        }
    }
}

/// `RouteProgress` and `ScrollProgress`, driven by buttons so they show on every renderer.
#[component]
fn ProgressBars() -> Element {
    let mut navigating = use_signal(|| false);
    let mut reading = use_signal(|| 0.35_f64);
    let percent = (reading() * 100.0).round();

    rsx! {
        RouteProgress { active: navigating(), label: "Loading the next page" }
        ScrollProgress {
            value: reading(),
            position: ScrollProgressPosition::Bottom,
            tone: ScrollProgressTone::Accent,
        }
        div { style: ROW,
            Button {
                variant: ButtonVariant::Outline,
                onclick: move |_| navigating.set(!navigating()),
                if navigating() { "Finish navigation" } else { "Start navigation" }
            }
            Button {
                variant: ButtonVariant::Outline,
                onclick: move |_| reading.set((reading() - 0.1).max(0.0)),
                "Read less"
            }
            Button {
                variant: ButtonVariant::Outline,
                onclick: move |_| reading.set((reading() + 0.1).min(1.0)),
                "Read more"
            }
            span { "Reading progress: {percent}%" }
        }
    }
}

/// Static `Toast`s, a static `ToastViewport`, and timed toasts from the surrounding
/// `ToastProvider`.
#[component]
fn ToastDemo() -> Element {
    let toast = use_toast();
    let mut restored = use_signal(|| 0_u32);
    let mut pinned = use_signal(|| false);

    rsx! {
        div { style: ROW,
            Button {
                onclick: move |_| {
                    toast.create(
                        ToastDetail::new("Changes saved")
                            .with_description("Your profile is up to date.")
                            .with_variant(ToastVariant::Success),
                    );
                },
                "Show success toast"
            }
            Button {
                variant: ButtonVariant::Destructive,
                onclick: move |_| {
                    toast.create(
                        ToastDetail::new("Project deleted")
                            .with_description("It stays in the trash for 30 days.")
                            .with_variant(ToastVariant::Destructive)
                            .with_duration(Duration::from_secs(8))
                            .with_action(ToastAction::new("Undo", move |_id| restored += 1)),
                    );
                },
                "Delete project"
            }
            Button {
                variant: ButtonVariant::Ghost,
                onclick: move |_| toast.dismiss(None),
                "Dismiss newest"
            }
            Button {
                variant: ButtonVariant::Outline,
                onclick: move |_| pinned.set(!pinned()),
                if pinned() { "Hide static viewport" } else { "Show static viewport" }
            }
            span { "Restored {restored} times" }
        }

        div { style: GRID,
            Toast {
                strong { "New comment" }
                p { "Jordan replied to your release notes." }
            }
            Toast { variant: ToastVariant::Success,
                strong { "Published" }
                p { "Version 6.0 is live." }
            }
            Toast { variant: ToastVariant::Warning,
                strong { "Storage almost full" }
                p { "You have used 92% of your plan." }
            }
            Toast { variant: ToastVariant::Destructive,
                strong { "Build failed" }
                p { "Check the logs for details." }
            }
        }

        if pinned() {
            ToastViewport { placement: ToastPlacement::TopCenter,
                Toast { variant: ToastVariant::Success,
                    strong { "Static viewport" }
                    p { "This stack stays until you hide it." }
                    Button {
                        class: "ui-toast__action",
                        size: ButtonSize::Sm,
                        variant: ButtonVariant::Secondary,
                        onclick: move |_| pinned.set(false),
                        "Hide"
                    }
                }
            }
        }
    }
}

/// The button treatment of a filter choice in the drawer.
fn filter_variant(selected: bool) -> ButtonVariant {
    if selected {
        ButtonVariant::Default
    } else {
        ButtonVariant::Ghost
    }
}

/// `Dialog` and its parts, `AlertDialog`, `Sheet`, and `Drawer`, each opened by a
/// `DialogTrigger` that gets focus back when it closes.
#[component]
fn Dialogs() -> Element {
    let profile = use_dialog();
    let alert = use_dialog();
    let sheet = use_dialog();
    let drawer = use_dialog();
    let mut name = use_signal(|| "Lumen".to_string());
    let mut saved_name = use_signal(|| "Lumen".to_string());
    let mut deleted = use_signal(|| false);
    let mut emails = use_signal(|| true);
    let mut filter = use_signal(|| FILTERS[0]);
    let name_missing = name.read().trim().is_empty();

    rsx! {
        div { style: ROW,
            DialogTrigger { dialog: profile, "Rename project" }
            DialogTrigger { dialog: alert, variant: ButtonVariant::Destructive, "Delete project" }
            DialogTrigger { dialog: sheet, variant: ButtonVariant::Outline, "Project settings" }
            DialogTrigger { dialog: drawer, variant: ButtonVariant::Outline, "Filter: {filter}" }
            span {
                if deleted() { "Project deleted" } else { "Project: {saved_name}" }
            }
        }

        Dialog { dialog: profile, aria_labelledby: "gallery-rename-title",
            DialogHeader {
                DialogTitle { id: "gallery-rename-title", "Rename project" }
                p { "The new name appears in every workspace." }
            }
            DialogBody {
                Field { control_id: "gallery-project-name", invalid: name_missing,
                    Label { r#for: "gallery-project-name", "Project name" }
                    Input {
                        id: "gallery-project-name",
                        value: name(),
                        oninput: move |event: FormEvent| name.set(event.value()),
                    }
                    FieldError { message: name_missing.then(|| "Enter a name.".to_string()) }
                }
            }
            DialogFooter {
                DialogClose { variant: ButtonVariant::Secondary, "Cancel" }
                DialogClose {
                    onclick: move |event: MouseEvent| {
                        if name.read().trim().is_empty() {
                            event.prevent_default();
                        } else {
                            saved_name.set(name());
                        }
                    },
                    "Save"
                }
            }
        }

        AlertDialog { dialog: alert, aria_labelledby: "gallery-delete-title",
            DialogHeader {
                DialogTitle { id: "gallery-delete-title", "Delete project?" }
            }
            DialogBody { "This removes every release and cannot be undone." }
            DialogFooter {
                DialogClose { variant: ButtonVariant::Secondary, "Cancel" }
                DialogClose {
                    variant: ButtonVariant::Destructive,
                    onclick: move |_| deleted.set(true),
                    "Delete"
                }
            }
        }

        Sheet { dialog: sheet, aria_labelledby: "gallery-settings-title",
            DialogHeader {
                DialogTitle { id: "gallery-settings-title", "Project settings" }
                p { "Owner: Platform team" }
            }
            DialogBody {
                label { style: ROW,
                    Switch { checked: emails(), onchange: move |next| emails.set(next) }
                    "Email me when a release ships"
                }
            }
            DialogFooter {
                DialogClose { variant: ButtonVariant::Secondary, "Close" }
            }
        }

        Drawer { dialog: drawer, aria_labelledby: "gallery-filter-title",
            DialogHeader {
                DialogTitle { id: "gallery-filter-title", level: DialogTitleLevel::H3, "Filter releases" }
            }
            DialogBody {
                div { style: ROW,
                    for option in FILTERS {
                        DialogClose {
                            key: "{option}",
                            variant: filter_variant(filter() == option),
                            onclick: move |_| filter.set(option),
                            "{option}"
                        }
                    }
                }
            }
        }
    }
}

/// A `DialogForm` whose request waits, returns a field error, fails, or succeeds. The submit
/// button calls `state.submit`, because Dioxus Native dispatches no submit events.
#[component]
fn InviteDialogForm() -> Element {
    let invite = use_dialog();
    let mut email = use_signal(String::new);
    let mut invited = use_signal(|| None::<String>);

    rsx! {
        div { style: ROW,
            DialogTrigger { dialog: invite, variant: ButtonVariant::Outline, "Invite teammate" }
            if let Some(address) = invited() {
                span { "Invited {address}" }
            }
        }

        Dialog { dialog: invite, aria_labelledby: "gallery-invite-title",
            DialogForm {
                failure_message: "The invitation service is busy. Try again.",
                submit: move |_: DialogFormValues| -> DialogFormFuture {
                    let address = email.read().trim().to_string();

                    Box::pin(async move {
                        // Stands in for a server round trip.
                        lumen_dioxus::time::sleep(Duration::from_millis(900)).await;

                        if !address.contains('@') {
                            return Ok(FormErrors::from(vec![
                                FormFieldError::new("email", "Enter an email address.")
                                    .control_id("gallery-invite-email"),
                            ]));
                        }

                        if address.starts_with("taken@") {
                            return Err(DialogFormFailure);
                        }

                        Ok(FormErrors::default())
                    })
                },
                on_success: move |()| {
                    invited.set(Some(email.read().trim().to_string()));
                    email.set(String::new());
                },
                render: move |state: DialogFormState| {
                    let message = state.errors.field("email").first().map(|error| error.message.clone());
                    let submit = state.submit;

                    rsx! {
                        DialogHeader {
                            DialogTitle { id: "gallery-invite-title", "Invite teammate" }
                            p { "Send to taken@example.com to see a failed request." }
                        }
                        DialogBody {
                            ErrorSummary { errors: state.errors.clone(), id: "gallery-invite-errors" }
                            Field { control_id: "gallery-invite-email", invalid: message.is_some(),
                                Label { r#for: "gallery-invite-email", "Email" }
                                Input {
                                    id: "gallery-invite-email",
                                    name: "email",
                                    value: email(),
                                    oninput: move |event: FormEvent| email.set(event.value()),
                                }
                                FieldError { message }
                            }
                        }
                        DialogFooter {
                            DialogClose { variant: ButtonVariant::Secondary, "Cancel" }
                            Button {
                                loading: state.pending,
                                r#type: "submit",
                                onclick: move |event: MouseEvent| {
                                    event.prevent_default();
                                    submit.call(());
                                },
                                "Send invite"
                            }
                        }
                    }
                },
            }
        }
    }
}

/// A `SearchDialog` over a short page list, opened by a `SearchDialogTrigger` or Ctrl+K. The
/// switch makes the provider fail, to show the failure status and retry.
#[component]
fn SiteSearch() -> Element {
    let site_search = use_search_dialog();
    let mut offline = use_signal(|| false);
    let status = site_search.status().as_str();

    rsx! {
        div { style: ROW,
            SearchDialogTrigger {
                dialog: site_search,
                fallback_href: "/search",
                label: "Search docs",
                target: "gallery-search",
            }
            label { style: ROW,
                Switch { checked: offline(), onchange: move |next| offline.set(next) }
                "Simulate an outage"
            }
            span { "Search status: {status}" }
        }
        SearchDialog {
            dialog: site_search,
            id: "gallery-search",
            search: move |query: String| -> SearchDialogFuture {
                let failing = *offline.peek();

                Box::pin(async move {
                    lumen_dioxus::time::sleep(Duration::from_millis(250)).await;

                    if failing {
                        return Err("The search index is unavailable.".to_string());
                    }

                    let query = query.to_lowercase();
                    let results: Vec<SearchResult> = PAGES
                        .into_iter()
                        .filter(|(title, _, description)| {
                            title.to_lowercase().contains(&query)
                                || description.to_lowercase().contains(&query)
                        })
                        .map(|(title, href, description)| {
                            SearchResult::new(title, href).with_description(description)
                        })
                        .collect();

                    Ok(results)
                })
            },
        }
    }
}

/// `DropdownMenu` and a `ContextMenu` opened with `use_context_menu`.
#[component]
fn Menus() -> Element {
    let menu = use_context_menu();
    let mut last = use_signal(|| "Nothing yet".to_string());

    rsx! {
        div { style: ROW,
            DropdownMenu {
                DropdownMenuTrigger { class: "ui-button ui-button--outline ui-button--default-size", "Project actions" }
                DropdownMenuContent { aria_label: "Project actions",
                    DropdownMenuItem {
                        status: "⌘D",
                        onclick: move |_| last.set("Duplicated".to_string()),
                        "Duplicate"
                    }
                    DropdownMenuItem { onclick: move |_| last.set("Renamed".to_string()), "Rename" }
                    DropdownMenuItem { onclick: move |_| last.set("Moved".to_string()), "Move to folder" }
                    DropdownMenuSeparator {}
                    DropdownMenuItem { disabled: true, "Archive" }
                }
            }
            ContextMenuTrigger { menu, variant: ButtonVariant::Outline, "Release v6.0 (right-click or Shift+F10)" }
            ContextMenu { menu, aria_label: "Release actions",
                ContextMenuItem { onclick: move |_| last.set("Copied link".to_string()), "Copy link" }
                ContextMenuItem { onclick: move |_| last.set("Pinned".to_string()), "Pin" }
                DropdownMenuSeparator {}
                ContextMenuItem { disabled: true, "Delete" }
            }
            span { "Last action: {last}" }
        }
    }
}

/// `Popover`, `HoverCard`, `Tooltip`, and `Popconfirm`.
#[component]
fn AnchoredPanels() -> Element {
    let mut pinned_tooltip = use_signal(|| false);
    let mut removed = use_signal(|| 0_u32);
    let mut copied = use_signal(|| false);

    rsx! {
        div { style: ROW,
            Popover {
                PopoverTrigger { variant: ButtonVariant::Outline, "Share" }
                PopoverPanel { aria_label: "Share project",
                    div { style: COLUMN,
                        p { "Anyone with the link can view this project." }
                        Button {
                            size: ButtonSize::Sm,
                            onclick: move |_| copied.set(true),
                            if copied() { "Copied" } else { "Copy link" }
                        }
                    }
                }
            }
            HoverCard {
                PopoverTrigger { variant: ButtonVariant::Link, "@lumen-ui" }
                PopoverPanel {
                    strong { "Lumen UI" }
                    p { "Primitive components for Astro, React, and Dioxus." }
                }
            }
            Tooltip {
                Button { variant: ButtonVariant::Outline, "Publish" }
                TooltipContent { "Publishes to every workspace" }
            }
            Tooltip {
                open: pinned_tooltip(),
                on_open_change: move |next| pinned_tooltip.set(next),
                Button {
                    variant: ButtonVariant::Ghost,
                    onclick: move |_| pinned_tooltip.set(!pinned_tooltip()),
                    if pinned_tooltip() { "Hide tooltip" } else { "Pin tooltip" }
                }
                TooltipContent { "Controlled, so it also shows on Dioxus Native" }
            }
            Popconfirm {
                title: "Remove this member?",
                confirm_label: "Remove",
                on_confirm: move |_| removed += 1,
                "Remove member"
            }
            span { "Members removed: {removed}" }
        }
    }
}

/// A `Tour` over two targets in this section.
#[component]
fn TourDemo() -> Element {
    let mut open = use_signal(|| false);
    let mut step = use_signal(|| 0_usize);
    let current = step() + 1;

    rsx! {
        div { style: ROW,
            Input { id: "gallery-tour-search", aria_label: "Search projects" }
            Button { id: "gallery-tour-create", variant: ButtonVariant::Secondary, "New project" }
            Button { variant: ButtonVariant::Ghost, onclick: move |_| open.set(true), "Take the tour" }
            span { "Tour step {current} of 2" }
        }
        Tour {
            open: open(),
            on_open_change: move |next| open.set(next),
            on_step_change: move |index| step.set(index),
            steps: vec![
                TourStep::new("#gallery-tour-search", "Find any project by name or owner.").with_title("Search"),
                TourStep::new("#gallery-tour-create", "Start a new project from a template.").with_title("Create"),
            ],
        }
    }
}
