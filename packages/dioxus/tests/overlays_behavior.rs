//! Overlay states that lumen-react cannot render statically (open dialogs, menus, and panels,
//! provider toasts) and `RouteProgress`, whose root says `data-ui-owner="dioxus"`.

mod support;

use std::time::Duration;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{Token, attribute, opening_tags, tokenize};

fn render(element: Element) -> String {
    dioxus_ssr::render_element(element)
}

fn open_tags(html: &str) -> Vec<(String, Vec<(String, String)>)> {
    tokenize(html)
        .into_iter()
        .filter_map(|token| match token {
            Token::Open(name, attributes) => Some((name, attributes)),
            _ => None,
        })
        .collect()
}

fn class_of(attributes: &[(String, String)]) -> String {
    attribute(attributes, "class").unwrap_or_default()
}

fn has(attributes: &[(String, String)], key: &str) -> bool {
    attributes.iter().any(|(name, _)| name == key)
}

/// `renderToStaticMarkup(<RouteProgress … />)` from lumen-react, with the owner switched to
/// `dioxus`.
#[test]
fn route_progress_matches_lumen_react_markup() {
    let cases = [
        (
            render(rsx! { RouteProgress { active: false } }),
            r#"<div aria-hidden="true" class="ui-route-progress" data-delay="150" data-label="Loading page" data-slot="route-progress" data-state="idle" data-ui-owner="dioxus" data-ui-route-progress=""><div class="ui-route-progress__bar" data-slot="route-progress-bar"></div></div>"#,
        ),
        (
            render(rsx! {
                RouteProgress { active: false, class: "extra", delay: Duration::ZERO, label: "Loading docs" }
            }),
            r#"<div aria-hidden="true" class="ui-route-progress extra" data-delay="0" data-label="Loading docs" data-slot="route-progress" data-state="idle" data-ui-owner="dioxus" data-ui-route-progress=""><div class="ui-route-progress__bar" data-slot="route-progress-bar"></div></div>"#,
        ),
        (
            render(rsx! { RouteProgress { active: false, label: "   " } }),
            r#"<div aria-hidden="true" class="ui-route-progress" data-delay="150" data-label="Loading page" data-slot="route-progress" data-state="idle" data-ui-owner="dioxus" data-ui-route-progress=""><div class="ui-route-progress__bar" data-slot="route-progress-bar"></div></div>"#,
        ),
    ];

    for (dioxus, expected) in cases {
        assert_eq!(
            tokenize(&dioxus),
            tokenize(expected),
            "\n dioxus: {dioxus}\n expected: {expected}"
        );
    }
}

#[test]
fn open_dialog_renders_open_with_a_modal_dismiss_layer() {
    let html = render(rsx! {
        Dialog { default_open: true, aria_labelledby: "title",
            DialogTitle { id: "title", "Edit profile" }
        }
    });
    let tags = open_tags(&html);

    assert_eq!(tags[0].0, "div");
    assert_eq!(
        class_of(&tags[0].1),
        "ui-dioxus-dismiss-layer ui-dioxus-dismiss-layer--modal"
    );
    assert_eq!(tags[1].0, "dialog");
    assert!(has(&tags[1].1, "open"));
    assert_eq!(attribute(&tags[1].1, "tabindex").as_deref(), Some("-1"));
    assert_eq!(attribute(&tags[1].1, "role").as_deref(), Some("dialog"));
    assert_eq!(attribute(&tags[1].1, "style"), None);
}

#[test]
fn closed_dialogs_render_no_layer_or_open_attribute() {
    let html = render(rsx! { Dialog { "Closed" } });
    let tags = open_tags(&html);

    assert_eq!(tags.len(), 1);
    assert!(!has(&tags[0].1, "open"));
    assert!(!has(&tags[0].1, "tabindex"));
}

#[test]
fn controlled_dialog_follows_the_open_prop() {
    let open = render(rsx! { AlertDialog { open: true, default_open: false, "Confirm" } });
    let closed = render(rsx! { AlertDialog { open: false, default_open: true, "Confirm" } });

    assert!(has(&opening_tags(&open, "dialog")[0], "open"));
    assert_eq!(
        attribute(&opening_tags(&open, "dialog")[0], "role").as_deref(),
        Some("alertdialog")
    );
    assert!(!has(&opening_tags(&closed, "dialog")[0], "open"));
}

#[test]
fn open_sheet_and_drawer_sit_above_the_dismiss_layer() {
    for html in [
        render(rsx! { Sheet { default_open: true, "Details" } }),
        render(rsx! { Drawer { default_open: true, "Filters" } }),
    ] {
        let dialog = &opening_tags(&html, "dialog")[0];
        assert!(has(dialog, "open"));
        assert_eq!(attribute(dialog, "style").as_deref(), Some("z-index:50"));
        assert!(html.starts_with("<div"));
    }
}

#[test]
fn sheet_side_picks_the_inline_edge() {
    let sheet_class = |html: String| attribute(&opening_tags(&html, "dialog")[0], "class");

    assert_eq!(
        sheet_class(render(rsx! { Sheet { "Details" } })).as_deref(),
        Some("ui-sheet")
    );
    assert_eq!(
        sheet_class(render(rsx! { Sheet { side: SheetSide::End, "Details" } })).as_deref(),
        Some("ui-sheet")
    );
    assert_eq!(
        sheet_class(render(
            rsx! { Sheet { side: SheetSide::Start, "Navigation" } }
        ))
        .as_deref(),
        Some("ui-sheet ui-sheet--start")
    );
    assert_eq!(SheetSide::default(), SheetSide::End);
    assert_eq!(SheetSide::Start.as_str(), "start");
    assert_eq!(SheetSide::End.as_str(), "end");
}

#[test]
fn open_start_sheet_sits_above_the_dismiss_layer() {
    let html = render(rsx! { Sheet { default_open: true, side: SheetSide::Start, "Navigation" } });
    let dialog = &opening_tags(&html, "dialog")[0];

    assert!(has(dialog, "open"));
    assert_eq!(attribute(dialog, "style").as_deref(), Some("z-index:50"));
    assert_eq!(
        attribute(dialog, "class").as_deref(),
        Some("ui-sheet ui-sheet--start")
    );
}

#[test]
fn open_dropdown_menu_shows_its_panel_after_a_dismiss_layer() {
    let html = render(rsx! {
        DropdownMenu { default_open: true,
            DropdownMenuTrigger { "Actions" }
            DropdownMenuContent {
                DropdownMenuItem { "Edit" }
            }
        }
    });
    let tags = open_tags(&html);
    let trigger = &opening_tags(&html, "button")[0];

    assert_eq!(attribute(trigger, "aria-expanded").as_deref(), Some("true"));
    let layer = tags
        .iter()
        .position(|(_, attributes)| class_of(attributes) == "ui-dioxus-dismiss-layer")
        .expect("open menus render a dismiss layer");
    let panel = tags
        .iter()
        .position(|(_, attributes)| class_of(attributes) == "ui-menu__content")
        .expect("menu panel");
    assert!(layer < panel);
    assert_eq!(
        attribute(&tags[panel].1, "data-state").as_deref(),
        Some("open")
    );
    assert!(!has(&tags[panel].1, "hidden"));
}

#[test]
fn context_menu_items_render_like_dropdown_items() {
    let html = render(rsx! {
        ContextMenu { aria_label: "Actions",
            ContextMenuItem { status: "Ctrl+C", "Copy" }
            DropdownMenuSeparator {}
            ContextMenuItem { disabled: true, "Paste" }
        }
    });
    let items = opening_tags(&html, "button");

    assert_eq!(items.len(), 2);
    assert_eq!(attribute(&items[0], "role").as_deref(), Some("menuitem"));
    assert_eq!(class_of(&items[0]), "ui-menu__item");
    assert_eq!(
        attribute(&items[1], "aria-disabled").as_deref(),
        Some("true")
    );
    assert!(html.contains(r#"<span class="ui-menu__item-status">Ctrl+C</span>"#));
}

#[component]
fn OpenContextMenu() -> Element {
    let menu = use_context_menu();
    use_hook(|| menu.open_at(120.0, 2.0));

    rsx! {
        ContextMenuTrigger { menu, "Project" }
        ContextMenu { menu, aria_label: "Project actions",
            ContextMenuItem { "Duplicate" }
        }
    }
}

#[test]
fn context_menu_opens_at_a_clamped_point() {
    let mut dom = VirtualDom::new(OpenContextMenu);
    dom.rebuild_in_place();
    let html = dioxus_ssr::render(&dom);
    let menu = &opening_tags(&html, "menu")[0];

    assert_eq!(
        attribute(menu, "style").as_deref(),
        Some("left:120px;position:fixed;top:8px;z-index:60")
    );
    assert_eq!(attribute(menu, "data-state").as_deref(), Some("open"));
    assert!(!has(menu, "hidden"));
    assert!(html.contains("ui-dioxus-dismiss-layer"));
}

#[test]
fn open_popover_raises_its_root_above_the_dismiss_layer() {
    let html = render(rsx! {
        Popover { default_open: true,
            PopoverTrigger { "Details" }
            PopoverPanel { "Body" }
        }
    });
    let tags = open_tags(&html);

    assert_eq!(class_of(&tags[0].1), "ui-dioxus-dismiss-layer");
    assert_eq!(class_of(&tags[1].1), "ui-popover");
    assert_eq!(
        attribute(&tags[1].1, "style").as_deref(),
        Some("z-index:50")
    );
    let panel = tags
        .iter()
        .find(|(_, attributes)| class_of(attributes) == "ui-popover__panel")
        .expect("panel");
    assert_eq!(attribute(&panel.1, "data-state").as_deref(), Some("open"));
    assert!(!has(&panel.1, "hidden"));
}

#[test]
fn hover_cards_open_without_a_dismiss_layer() {
    let html = render(rsx! {
        HoverCard { default_open: true,
            PopoverTrigger { "Profile" }
            PopoverPanel { "Bio" }
        }
    });

    assert!(!html.contains("ui-dioxus-dismiss-layer"));
    assert!(html.starts_with("<aside"));
    assert!(html.contains(r#"aria-expanded="true""#));
}

#[test]
fn open_tooltip_describes_its_root() {
    let html = render(rsx! {
        Tooltip { default_open: true,
            Button { "Copy" }
            TooltipContent { "Copy to clipboard" }
        }
    });
    let root = &opening_tags(&html, "span")[0];
    let tooltip = opening_tags(&html, "span")
        .into_iter()
        .find(|attributes| attribute(attributes, "role").as_deref() == Some("tooltip"))
        .expect("tooltip");

    assert_eq!(
        attribute(root, "aria-describedby"),
        attribute(&tooltip, "id")
    );
    assert!(!has(&tooltip, "hidden"));
}

#[test]
fn open_popconfirm_shows_its_dialog() {
    let html = render(rsx! { Popconfirm { default_open: true, "Delete" } });
    let tags = open_tags(&html);
    let panel = &opening_tags(&html, "div")
        .into_iter()
        .find(|attributes| attribute(attributes, "role").as_deref() == Some("dialog"))
        .expect("panel");

    assert_eq!(class_of(&tags[0].1), "ui-dioxus-dismiss-layer");
    assert_eq!(
        attribute(&tags[1].1, "style").as_deref(),
        Some("z-index:50")
    );
    assert!(!has(panel, "hidden"));
    assert_eq!(
        attribute(&opening_tags(&html, "button")[0], "aria-expanded").as_deref(),
        Some("true")
    );
}

#[test]
fn open_tour_shows_only_the_first_step() {
    let html = render(rsx! {
        Tour {
            default_open: true,
            steps: vec![
                TourStep::new("#a", "First"),
                TourStep::new("#b", "Second"),
                TourStep::new("#c", "Third"),
            ],
        }
    });
    let steps: Vec<_> = opening_tags(&html, "div")
        .into_iter()
        .filter(|attributes| class_of(attributes) == "ui-tour__step")
        .collect();

    assert!(!has(&opening_tags(&html, "div")[0], "hidden"));
    assert_eq!(steps.len(), 3);
    assert!(!has(&steps[0], "hidden"));
    assert!(has(&steps[1], "hidden"));
    assert!(has(&steps[2], "hidden"));
    assert_eq!(html.matches("data-ui-tour-next").count(), 2);
}

#[test]
fn controlled_scroll_progress_reports_its_value() {
    let html = render(rsx! { ScrollProgress { value: 0.426 } });
    let root = &opening_tags(&html, "div")[0];
    let bar = &opening_tags(&html, "span")[0];

    assert_eq!(attribute(root, "aria-valuenow").as_deref(), Some("43"));
    assert_eq!(
        attribute(bar, "style").as_deref(),
        Some("transform:scaleX(0.426)")
    );

    let clamped = render(rsx! { ScrollProgress { value: 4.0 } });
    assert!(clamped.contains(r#"aria-valuenow="100""#));
    let invalid = render(rsx! { ScrollProgress { value: f64::NAN } });
    assert!(invalid.contains(r#"aria-valuenow="0""#));
}

#[component]
fn ToastSeed() -> Element {
    let toast = use_toast();
    use_hook(|| {
        toast.create(
            ToastDetail::new("Saved")
                .with_description("Your changes are live.")
                .with_variant(ToastVariant::Success)
                .with_duration(Duration::ZERO)
                .with_id("saved"),
        );
        toast.create(
            ToastDetail::new("Upload failed")
                .with_variant(ToastVariant::Destructive)
                .with_duration(Duration::ZERO)
                .with_placement(ToastPlacement::TopCenter)
                .with_id("failed"),
        )
    });

    rsx! { p { "App" } }
}

#[component]
fn ToastApp() -> Element {
    rsx! {
        ToastProvider { ToastSeed {} }
    }
}

#[test]
fn provider_toasts_render_in_their_placement_stack() {
    let mut dom = VirtualDom::new(ToastApp);
    dom.rebuild_in_place();
    dom.render_immediate(&mut dioxus::core::NoOpMutations);
    let html = dioxus_ssr::render(&dom);
    let viewports = opening_tags(&html, "div")
        .into_iter()
        .filter(|attributes| class_of(attributes) == "ui-tvp")
        .collect::<Vec<_>>();
    let toasts = opening_tags(&html, "aside");

    assert_eq!(viewports.len(), 2);
    assert_eq!(
        attribute(&viewports[0], "data-placement").as_deref(),
        Some("bottom-right")
    );
    assert_eq!(
        attribute(&viewports[1], "data-placement").as_deref(),
        Some("top-center")
    );
    assert_eq!(toasts.len(), 2);
    for toast in &toasts {
        assert_eq!(
            attribute(toast, "data-ui-motion-key"),
            attribute(toast, "id")
        );
    }

    let saved = &toasts[0];
    assert_eq!(attribute(saved, "id").as_deref(), Some("saved"));
    assert_eq!(class_of(saved), "ui-toast ui-toast--success");
    assert_eq!(attribute(saved, "role").as_deref(), Some("status"));
    assert_eq!(attribute(saved, "aria-live").as_deref(), Some("polite"));
    assert_eq!(attribute(saved, "data-state").as_deref(), Some("open"));
    assert_eq!(attribute(saved, "data-title").as_deref(), Some("Saved"));
    assert_eq!(
        attribute(saved, "data-description").as_deref(),
        Some("Your changes are live.")
    );

    let failed = &toasts[1];
    assert_eq!(attribute(failed, "role").as_deref(), Some("alert"));
    assert_eq!(attribute(failed, "aria-live").as_deref(), Some("assertive"));
    assert!(html.contains("<strong>Upload failed</strong>"));
    assert!(html.contains(r#"aria-label="Dismiss notification""#));
}

thread_local! {
    static MENU_OPEN: std::cell::Cell<Option<Signal<bool>>> = const { std::cell::Cell::new(None) };
}

#[component]
fn ControlledMenu() -> Element {
    let open = use_signal(|| false);
    MENU_OPEN.with(|slot| slot.set(Some(open)));

    rsx! {
        DropdownMenu { open: open(),
            DropdownMenuTrigger { "Actions" }
            DropdownMenuContent {
                DropdownMenuItem { "Edit" }
            }
        }
    }
}

#[test]
fn controlled_dropdown_menu_updates_its_parts() {
    let mut dom = VirtualDom::new(ControlledMenu);
    dom.rebuild_in_place();
    let closed = dioxus_ssr::render(&dom);
    assert!(closed.contains(r#"aria-expanded="false""#));

    let mut open = MENU_OPEN.with(std::cell::Cell::get).expect("menu signal");
    dom.in_runtime(|| open.set(true));
    dom.render_immediate(&mut dioxus::core::NoOpMutations);
    let html = dioxus_ssr::render(&dom);
    let panel = opening_tags(&html, "div")
        .into_iter()
        .find(|attributes| class_of(attributes) == "ui-menu__content")
        .expect("panel");

    assert!(html.contains(r#"aria-expanded="true""#));
    assert_eq!(attribute(&panel, "data-state").as_deref(), Some("open"));
    assert!(html.contains("ui-dioxus-dismiss-layer"));
}
