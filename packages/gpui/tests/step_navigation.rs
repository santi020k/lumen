//! Exercise controlled step navigation through the kit's actual buttons.

mod common;

use gpui_kit::base::LayoutDirection;
use gpui_kit::test::TestWindowExt as _;
use gpui_kit::{
    AnyWindowHandle, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    Role, TestAppContext, Window, div,
};
use lumen_gpui::{Button, StepNavigation};

struct Results {
    current: Option<usize>,
    total: usize,
    requests: Vec<usize>,
}

impl Render for Results {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .child(
                StepNavigation::new("results", self.current, self.total)
                    .aria_label("Resultados")
                    .labels("Anterior", "Siguiente")
                    .tooltips("Anterior (K)", "Siguiente (J)")
                    .on_change(cx.listener(|view, index: &usize, _, cx| {
                        view.requests.push(*index);
                        view.current = Some(*index);
                        cx.notify();
                    })),
            )
            .child(
                StepNavigation::new("readonly", 1, 3)
                    .center(Button::new("jump").label("Choose a result")),
            )
    }
}

fn open(
    cx: &mut TestAppContext,
    current: Option<usize>,
    total: usize,
) -> (AnyWindowHandle, Entity<Results>) {
    cx.update(lumen_gpui::init);
    common::open_window(cx, None, |_, cx| {
        cx.new(|_| Results {
            current,
            total,
            requests: Vec::new(),
        })
    })
}

#[gpui_kit::test]
fn keyboard_and_clicks_request_only_reachable_indices(cx: &mut TestAppContext) {
    let (window, view) = open(cx, Some(0), 3);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("results").role(), Some(Role::Group));
        assert_eq!(window.find("results").label(), Some("Resultados"));
        let previous = window.within("results").find("previous");
        let next = window.within("results").find("next");
        assert_eq!(previous.disabled(), Some(true));
        assert_eq!(previous.label(), Some("Anterior"));
        assert_eq!(next.role(), Some(Role::Button));
        assert_eq!(next.label(), Some("Siguiente"));
        assert!(previous.bounds().left() < next.bounds().left());

        window.focus_next(cx);
        window.render_frame(cx);
        assert_eq!(window.within("results").find("next").focused(), Some(true));
        window.press("enter", cx);
        window.render_frame(cx);
        window.press("space", cx);
        window.render_frame(cx);
        assert_eq!(window.within("results").find("next").disabled(), Some(true));
        window.within("results").click("next", cx);
        window.within("results").click("previous", cx);
        window.within("results").click("previous", cx);
        window.within("results").click("previous", cx);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, [1, 2, 1, 0]));
}

#[gpui_kit::test]
fn unselected_navigation_starts_from_either_end_in_rtl(cx: &mut TestAppContext) {
    let (window, view) = open(cx, None, usize::MAX);
    cx.update_window(window, |_, window, cx| {
        LayoutDirection::Rtl.set_global(cx);
        window.render_frame(cx);
        let previous = window.within("results").find("previous");
        let next = window.within("results").find("next");
        assert!(previous.bounds().left() > next.bounds().left());
        window.within("results").click("previous", cx);
        window.render_frame(cx);
        assert_eq!(window.within("results").find("next").disabled(), Some(true));
        view.update(cx, |view, cx| {
            view.current = Some(usize::MAX);
            cx.notify();
        });
        window.render_frame(cx);
        window.within("results").click("next", cx);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, [usize::MAX - 1, 0]));
}

#[gpui_kit::test]
fn empty_singleton_and_readonly_controls_have_no_destinations(cx: &mut TestAppContext) {
    let (window, view) = open(cx, None, 0);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(
            window.within("readonly").find("jump").label(),
            Some("Choose a result")
        );
        for id in ["previous", "next"] {
            assert_eq!(window.within("readonly").find(id).disabled(), Some(true));
            assert_eq!(window.within("results").find(id).disabled(), Some(true));
            window.within("results").click(id, cx);
        }
        view.update(cx, |view, cx| {
            view.current = Some(0);
            view.total = 1;
            cx.notify();
        });
        window.render_frame(cx);
        for id in ["previous", "next"] {
            assert_eq!(window.within("results").find(id).disabled(), Some(true));
        }
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, Vec::<usize>::new()));
}
