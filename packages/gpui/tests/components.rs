//! Renders Lumen's core controls in gpui-kit's headless test windows and drives them like a
//! person would.

mod common;

use gpui_kit::test::TestWindowExt as _;
use gpui_kit::{
    AnyWindowHandle, App, AppContext as _, Context, Entity, IntoElement, ParentElement as _,
    Render, Role, SharedString, TestAppContext, Window, div, px, size,
};
use lumen_gpui::prelude::*;

fn open<V: Render>(
    cx: &mut TestAppContext,
    build: impl FnOnce(&mut Window, &mut App) -> Entity<V>,
) -> (AnyWindowHandle, Entity<V>) {
    cx.update(|cx| {
        lumen_gpui::init_with(
            LumenGpuiOptions::new(LumenPreset::Studio).scheme(LumenScheme::Light),
            cx,
        );
    });
    common::open_window(cx, Some(size(px(900.), px(700.))), build)
}

/// A settings row: a segmented mode, a switch and buttons that change it.
struct Controls {
    mode: SharedString,
    follow: bool,
    saves: usize,
    current: bool,
}

impl Render for Controls {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .child(
                Segmented::new("mode")
                    .aria_label("Compare mode")
                    .option(SelectOption::new("side", "Side by side"))
                    .option(SelectOption::new("slider", "Slider"))
                    .option(SelectOption::new("heat", "Heatmap").disabled(true))
                    .option(SelectOption::new("overlay", "Overlay"))
                    .value(self.mode.clone())
                    .on_value_change(cx.listener(|view, value: &SharedString, _, cx| {
                        view.mode = value.clone();
                        cx.notify();
                    })),
            )
            .child(
                Switch::new("follow")
                    .label("Compare again on save")
                    .checked(self.follow)
                    .on_change(cx.listener(|view, checked: &bool, _, cx| {
                        view.follow = *checked;
                        cx.notify();
                    })),
            )
            .child(
                Button::new("save")
                    .label("Save")
                    .on_click(cx.listener(|view, _, _, cx| {
                        view.saves += 1;
                        cx.notify();
                    })),
            )
            .child(
                Button::new("disabled-save")
                    .label("Save")
                    .disabled(true)
                    .on_click(cx.listener(|view, _, _, cx| {
                        view.saves += 100;
                        cx.notify();
                    })),
            )
            .child(
                SidebarItem::new("branch", "release/v7.0.0")
                    .description("+12 −3 · 2d")
                    .badge("head")
                    .current(self.current)
                    .on_click(cx.listener(|view, _, _, cx| {
                        view.current = !view.current;
                        cx.notify();
                    })),
            )
            .child(
                SidebarItem::new("archived", "archive/old")
                    .disabled(true)
                    .on_click(cx.listener(|view, _, _, cx| {
                        view.saves += 1000;
                        cx.notify();
                    })),
            )
            .child(
                Card::new("route")
                    .variant(CardVariant::Interactive)
                    .aria_label("Open blog")
                    .on_click(cx.listener(|view, _, _, cx| {
                        view.saves += 10;
                        cx.notify();
                    }))
                    .child("/blog"),
            )
            .child(
                Progress::new(12.0)
                    .max(40.0)
                    .segments(4)
                    .value_label("12 of 40")
                    .aria_label("Captures"),
            )
            .child(StatusDot::new(StatusDotTone::Success).label("Online"))
            .child(
                Badge::new("Changed")
                    .variant(BadgeVariant::Warning)
                    .dot(true),
            )
            .child(Kbd::new("⌘K"))
            .child(Eyebrow::new("Presets"))
            .child(Spinner::new().label("Loading branches"))
            .child(
                Empty::new()
                    .title("Nothing to compare yet")
                    .description("Pick a base and a head."),
            )
            .child(
                Alert::new()
                    .variant(AlertVariant::Destructive)
                    .title("Comparison failed"),
            )
    }
}

fn controls(cx: &mut TestAppContext) -> (AnyWindowHandle, Entity<Controls>) {
    open(cx, |_, cx| {
        cx.new(|_| Controls {
            mode: "side".into(),
            follow: false,
            saves: 0,
            current: false,
        })
    })
}

#[gpui_kit::test]
fn segmented_selects_one_value(cx: &mut TestAppContext) {
    let (window, view) = controls(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let side = window.within("mode").find("side");
        assert_eq!(side.role(), Some(Role::RadioButton));
        assert_eq!(side.label(), Some("Side by side"));
        assert_eq!(window.within("mode").find("side").checked(), Some(true));
        assert_eq!(window.within("mode").find("slider").checked(), Some(false));
        assert_eq!(window.within("mode").find("heat").disabled(), Some(true));

        window.within("mode").click("slider", cx);
        window.render_frame(cx);
        assert_eq!(window.within("mode").find("slider").checked(), Some(true));
        assert_eq!(window.within("mode").find("side").checked(), Some(false));

        // Skip the unavailable choice and wrap at either end.
        window.press("right", cx);
        window.render_frame(cx);
        assert_eq!(window.within("mode").find("overlay").checked(), Some(true));
        window.press("right", cx);
        window.render_frame(cx);
        assert_eq!(window.within("mode").find("side").checked(), Some(true));
        window.press("left", cx);
        window.render_frame(cx);
        assert_eq!(window.within("mode").find("overlay").checked(), Some(true));
        window.press("left", cx);
        window.render_frame(cx);
        assert_eq!(window.within("mode").find("slider").checked(), Some(true));

        // A disabled option ignores clicks.
        window.within("mode").click("heat", cx);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).mode.as_ref(), "slider"));
}

#[gpui_kit::test]
fn segmented_moves_in_reading_order_in_rtl(cx: &mut TestAppContext) {
    let (window, view) = controls(cx);
    cx.update_window(window, |_, window, cx| {
        gpui_kit::base::LayoutDirection::Rtl.set_global(cx);
        window.render_frame(cx);
        window.within("mode").click("slider", cx);
        window.render_frame(cx);
        window.press("left", cx);
        window.render_frame(cx);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).mode.as_ref(), "overlay"));
}

#[gpui_kit::test]
fn switch_reports_the_new_state(cx: &mut TestAppContext) {
    let (window, view) = controls(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        window.click("follow", cx);
        window.render_frame(cx);
    })
    .expect("the window is open");
    cx.read(|cx| assert!(view.read(cx).follow));
}

#[gpui_kit::test]
fn buttons_cards_and_items_click_unless_disabled(cx: &mut TestAppContext) {
    let (window, view) = controls(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("disabled-save").disabled(), Some(true));
        assert_eq!(window.find("archived").disabled(), Some(true));
        assert_eq!(window.find("route").role(), Some(Role::Button));
        assert_eq!(window.find("route").label(), Some("Open blog"));

        window.click("save", cx);
        window.click("disabled-save", cx);
        window.click("route", cx);
        window.click("archived", cx);
        window.render_frame(cx);
        assert_eq!(window.find("branch").selected(), Some(false));

        window.click("branch", cx);
        window.render_frame(cx);
        assert_eq!(window.find("branch").selected(), Some(true));
        assert_eq!(window.find("branch").role(), Some(Role::Link));
    })
    .expect("the window is open");
    cx.read(|cx| {
        let view = view.read(cx);
        assert_eq!(view.saves, 11);
        assert!(view.current);
    });
}

#[gpui_kit::test]
fn indicators_name_themselves(cx: &mut TestAppContext) {
    let (window, _) = controls(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let progress = window.find("progress-Captures");
        assert_eq!(progress.role(), Some(Role::ProgressIndicator));
        assert_eq!(progress.label(), Some("Captures"));
        assert_eq!(progress.value(), Some("12 of 40"));

        let spinner = window.find("spinner-Loading branches");
        assert_eq!(spinner.role(), Some(Role::ProgressIndicator));
        assert_eq!(spinner.label(), Some("Loading branches"));

        assert_eq!(window.find("status-dot-Online").label(), Some("Online"));
    })
    .expect("the window is open");
}

#[test]
fn progress_fills_a_share_of_max() {
    assert!((Progress::new(12.0).max(40.0).fraction() - 0.3).abs() < 1e-6);
    assert!((Progress::new(150.0).fraction() - 1.0).abs() < f32::EPSILON);
    assert!(Progress::new(-5.0).fraction().abs() < f32::EPSILON);
    assert!(Progress::new(5.0).max(0.0).fraction().abs() < f32::EPSILON);
    assert!(Progress::new(f64::NAN).fraction().abs() < f32::EPSILON);
    assert!(Progress::new(f64::INFINITY).fraction().abs() < f32::EPSILON);
    assert!(Progress::new(5.0).max(f64::NAN).fraction().abs() < f32::EPSILON);
}

#[test]
fn select_options_start_enabled() {
    let option = SelectOption::new("side", "Side by side");
    assert_eq!(option.value.as_ref(), "side");
    assert_eq!(option.label.as_ref(), "Side by side");
    assert!(!option.disabled);
    assert!(option.disabled(true).disabled);
}

struct Toolbar {
    mode: SharedString,
    changes: usize,
}

impl Render for Toolbar {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .child(
                Segmented::new("view")
                    .compact(true)
                    .aria_label("View")
                    .options([
                        SelectOption::new("list", "List"),
                        SelectOption::new("grid", "Grid").disabled(true),
                        SelectOption::new("map", "Map"),
                    ])
                    .value(self.mode.clone())
                    .on_value_change(cx.listener(|view, value: &SharedString, _, cx| {
                        view.mode = value.clone();
                        view.changes += 1;
                        cx.notify();
                    })),
            )
            .child(DropdownMenu::new(Button::new("empty").label("Recent")))
            .child(
                DropdownMenu::new(Button::new("busy").label("Sync").loading(true))
                    .item(DropdownMenuItem::new("Sync now")),
            )
            .child(
                DropdownMenu::new(Button::new("destination").label("Destination"))
                    .align_end()
                    .item(
                        DropdownMenuItem::new("Desktop")
                            .status("Local")
                            .checked(true),
                    )
                    .item(DropdownMenuItem::new("Archive").disabled(true)),
            )
    }
}

fn assert_menu_closed(window: AnyWindowHandle, cx: &mut TestAppContext) {
    // GPUI delivers the menu's DismissEvent after the window update returns.
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert!(window.try_find("popup-menu").is_none());
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn compact_choices_keep_their_names_and_skip_disabled_options(cx: &mut TestAppContext) {
    let (window, view) = open(cx, |_, cx| {
        cx.new(|_| Toolbar {
            mode: "list".into(),
            changes: 0,
        })
    });
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("empty").disabled(), Some(true));
        window.click("busy", cx);
        window.render_frame(cx);
        assert!(window.try_find("popup-menu").is_none());
        assert_eq!(window.find("view").label(), Some("View, List"));

        window.click("view", cx);
        window.render_frame(cx);
        assert_eq!(window.find("popup-menu").label(), Some("View"));
        assert_eq!(
            window.within("popup-menu").find(0_usize).checked(),
            Some(true)
        );
        window.press("down", cx);
        window.press("enter", cx);
    })
    .expect("the window is open");
    assert_menu_closed(window, cx);

    cx.update_window(window, |_, window, cx| {
        window.click("view", cx);
        window.render_frame(cx);
        window.press("down", cx);
        window.press("down", cx);
        window.press("enter", cx);
        window.render_frame(cx);
        assert_eq!(window.find("view").label(), Some("View, Map"));
    })
    .expect("the window is open");
    assert_menu_closed(window, cx);
    cx.read(|cx| {
        assert_eq!(view.read(cx).mode.as_ref(), "map");
        assert_eq!(view.read(cx).changes, 1);
    });
}

#[gpui_kit::test]
fn menu_announces_trailing_status_and_dismisses_with_escape(cx: &mut TestAppContext) {
    let (window, _) = open(cx, |_, cx| {
        cx.new(|_| Toolbar {
            mode: "list".into(),
            changes: 0,
        })
    });
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        window.click("destination", cx);
        window.render_frame(cx);
        let item = window.within("popup-menu").find(0_usize);
        assert_eq!(item.label(), Some("Desktop, Local"));
        assert_eq!(item.checked(), Some(true));
        window.press("escape", cx);
    })
    .expect("the window is open");
    assert_menu_closed(window, cx);
}

#[derive(Default)]
struct Files {
    open: Vec<SharedString>,
    selected: Option<SharedString>,
}

impl Render for Files {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        Tree::new("files")
            .aria_label("Changes")
            .nodes(vec![
                TreeNode::new("src", "Source").with_children(vec![
                    TreeNode::new("generated", "Generated").disabled(true),
                    TreeNode::new("lib", "lib.rs").suffix("+1"),
                ]),
                TreeNode::new("readme", "README"),
            ])
            .selected(self.selected.clone())
            .expanded(self.open.clone())
            .on_expanded_change(cx.listener(|view, ids: &Vec<SharedString>, _, cx| {
                view.open.clone_from(ids);
                cx.notify();
            }))
            .on_select(cx.listener(|view, id: &SharedString, _, cx| {
                view.selected = Some(id.clone());
                cx.notify();
            }))
    }
}

#[gpui_kit::test]
fn tree_has_one_tab_stop_on_the_selected_node(cx: &mut TestAppContext) {
    let (window, _) = open(cx, |_, cx| {
        cx.new(|_| Files {
            open: vec!["src".into()],
            selected: Some("lib".into()),
        })
    });
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        for _ in 0..2 {
            window.focus_next(cx);
            window.render_frame(cx);
            assert_eq!(window.within("files").find("lib").focused(), Some(true));
        }
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn tree_moves_by_branch_and_skips_disabled_nodes(cx: &mut TestAppContext) {
    let (window, view) = open(cx, |_, cx| cx.new(|_| Files::default()));
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("files").role(), Some(Role::Tree));
        window.within("files").click("src", cx);
        window.render_frame(cx);
        assert_eq!(
            window.within("files").find("lib").role(),
            Some(Role::TreeItem)
        );
        assert_eq!(
            window.within("files").find("generated").disabled(),
            Some(true)
        );
        window.press("alt-left", cx);
        window.render_frame(cx);
        assert!(window.within("files").try_find("lib").is_some());
        window.press("right", cx);
        window.render_frame(cx);
        window.press("enter", cx);
        window.render_frame(cx);
        window.press("left", cx);
        window.render_frame(cx);
        window.press("left", cx);
        window.render_frame(cx);
    })
    .expect("the window is open");
    cx.read(|cx| {
        assert_eq!(view.read(cx).selected.as_deref(), Some("lib"));
        assert_eq!(view.read(cx).open, Vec::<SharedString>::new());
    });
}

#[gpui_kit::test]
fn tree_mirrors_its_arrow_keys_in_rtl(cx: &mut TestAppContext) {
    let (window, view) = open(cx, |_, cx| cx.new(|_| Files::default()));
    cx.update_window(window, |_, window, cx| {
        gpui_kit::base::LayoutDirection::Rtl.set_global(cx);
        window.render_frame(cx);
        window.within("files").click("src", cx);
        window.render_frame(cx);
        assert!(window.within("files").try_find("lib").is_some());
        // Left moves into the open branch, toward the reading direction.
        window.press("left", cx);
        window.render_frame(cx);
        assert_eq!(window.within("files").find("lib").focused(), Some(true));
        // Right returns to the parent, then closes it.
        window.press("right", cx);
        window.render_frame(cx);
        assert_eq!(window.within("files").find("src").focused(), Some(true));
        window.press("right", cx);
        window.render_frame(cx);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).open, Vec::<SharedString>::new()));
}
