//! Two horizontal lists driven by one frame index, as in a motion comparison.

mod common;

use gpui_kit::base::LayoutDirection;
use gpui_kit::test::TestWindowExt as _;
use gpui_kit::{
    AnyWindowHandle, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render,
    Role, Styled as _, TestAppContext, Window, div, px,
};
use lumen_gpui::{Filmstrip, FilmstripItem};

struct Frames {
    selected: Option<usize>,
    requests: Vec<usize>,
    accept: bool,
}

impl Render for Frames {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let strip = |id: &'static str, side: &'static str| {
            Filmstrip::new(id)
                .aria_label(side)
                .items((0..6).map(|i| {
                    FilmstripItem::new(format!("{side} at {} ms", i * 40), div().size_full())
                        .disabled(i == 1 || i == 5)
                }))
                .selected(self.selected)
                .on_change(cx.listener(|view, index: &usize, _, cx| {
                    view.requests.push(*index);
                    if view.accept {
                        view.selected = Some(*index);
                    }
                    cx.notify();
                }))
        };
        div()
            .w(px(168.))
            .child(strip("before", "Original"))
            .child(strip("after", "Revision"))
            .child(
                Filmstrip::new("reference")
                    .aria_label(" ")
                    .items([FilmstripItem::new("", div())])
                    .thumbnail_size(px(80.), px(50.))
                    .selected(0),
            )
            .child(Filmstrip::new("empty"))
    }
}

fn open(cx: &mut TestAppContext, selected: Option<usize>) -> (AnyWindowHandle, Entity<Frames>) {
    cx.update(lumen_gpui::init);
    common::open_window(cx, None, |_, cx| {
        cx.new(|_| Frames {
            selected,
            requests: Vec::new(),
            accept: true,
        })
    })
}

fn assert_visible_selection(window: &mut Window, index: usize) {
    for id in ["before", "after"] {
        let viewport = window.find(id).bounds();
        let item = window.within(id).find(index);
        assert_eq!(item.selected(), Some(true));
        assert!(item.bounds().left() >= viewport.left());
        assert!(item.bounds().right() <= viewport.right());
    }
}

#[gpui_kit::test]
fn keyboard_reveals_both_selections_and_tabs_once_per_strip(cx: &mut TestAppContext) {
    let (window, view) = open(cx, Some(0));
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("before").role(), Some(Role::ListBox));
        assert_eq!(window.find("before").label(), Some("Original"));
        let first = window.within("before").find(0usize);
        assert_eq!(first.role(), Some(Role::ListBoxOption));
        assert_eq!(first.label(), Some("Original at 0 ms"));
        assert_eq!(window.within("before").find(1usize).disabled(), Some(true));
        window.focus_next(cx);
        window.render_frame(cx);
        assert_eq!(window.within("before").find(0usize).focused(), Some(true));
        window.press("right", cx);
        assert_visible_selection(window, 2);
        window.press("end", cx);
        window.press("right", cx);
        assert_visible_selection(window, 4);
        assert_eq!(window.within("before").find(4usize).focused(), Some(true));
        window.focus_next(cx);
        window.render_frame(cx);
        assert_eq!(window.within("after").find(4usize).focused(), Some(true));
        window.press("home", cx);
        window.press("left", cx);
        assert_visible_selection(window, 0);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, [2, 4, 0]));
}

#[gpui_kit::test]
fn disabled_frames_and_reselects_are_silent_and_the_host_controls_selection(
    cx: &mut TestAppContext,
) {
    let (window, view) = open(cx, Some(0));
    cx.update_window(window, |_, window, cx| {
        view.update(cx, |view, cx| {
            view.accept = false;
            cx.notify();
        });
        window.render_frame(cx);
        window.within("after").click(1usize, cx);
        window.within("after").click(0usize, cx);
        assert_eq!(view.read(cx).requests, Vec::<usize>::new());
        window.press("right", cx);
        assert_eq!(window.within("after").find(2usize).focused(), Some(true));
        assert_eq!(window.within("after").find(2usize).selected(), Some(false));
        assert_eq!(window.within("after").find(0usize).selected(), Some(true));
        window.press("space", cx);
        assert_eq!(view.read(cx).requests, [2, 2]);
        view.update(cx, |view, cx| {
            view.accept = true;
            view.selected = Some(4);
            cx.notify();
        });
        window.render_frame(cx);
        assert_visible_selection(window, 4);
        window.within("before").click(3usize, cx);
        assert_visible_selection(window, 3);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, [2, 2, 3]));
}

#[gpui_kit::test]
fn rtl_reverses_physical_order_and_arrows_but_keeps_frame_indices(cx: &mut TestAppContext) {
    let (window, view) = open(cx, Some(0));
    cx.update_window(window, |_, window, cx| {
        LayoutDirection::Rtl.set_global(cx);
        window.render_frame(cx);
        assert_visible_selection(window, 0);
        let first = window.within("before").find(0usize).bounds();
        let next = window.within("before").find(1usize).bounds();
        assert!(first.left() > next.left());
        window.within("before").click(0usize, cx);
        window.press("left", cx);
        assert_visible_selection(window, 2);
        window.press("right", cx);
        assert_visible_selection(window, 0);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, [2, 0]));
}

#[gpui_kit::test]
fn empty_readonly_and_out_of_range_strips_are_safe(cx: &mut TestAppContext) {
    let (window, view) = open(cx, Some(usize::MAX));
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        assert_eq!(window.find("empty").disabled(), Some(true));
        assert_eq!(window.find("reference").label(), Some("Frames"));
        let preview = window.within("reference").find(0usize);
        assert_eq!(preview.disabled(), Some(true));
        assert_eq!(preview.label(), Some("Frame 1"));
        assert_eq!(preview.bounds().size.width, px(80.));
        assert_eq!(preview.bounds().size.height, px(50.));
        assert_eq!(window.within("before").find(0usize).selected(), Some(false));
        window.focus_next(cx);
        window.press("enter", cx);
        assert_visible_selection(window, 0);
    })
    .expect("the window is open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, [0]));
}
