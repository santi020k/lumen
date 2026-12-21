//! Verify marker geometry, accessible selection and jump requests in a headless GPUI window.

mod common;

use std::ops::Range;

use gpui_kit::test::TestWindowExt as _;
use gpui_kit::{
    AnyWindowHandle, AppContext as _, Background, Context, Entity, Hsla, IntoElement,
    ParentElement as _, Render, Role, Styled as _, TestAppContext, Window, div, px, rgb,
};
use lumen_gpui::{ChangeMarker, ChangeMinimap};

const COLOR: u32 = 0xff_2d_7a;

struct Review {
    selected: Option<usize>,
    viewport: Option<Range<f32>>,
    requests: Vec<usize>,
}

impl Render for Review {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let markers = [
            ChangeMarker::new(-0.1..0.0, "Heading"),
            ChangeMarker::new(f32::NAN..1., "Missing"),
            ChangeMarker::new(0.375..0.5, "Text"),
            ChangeMarker::new(0.8..0.4, "Reversed"),
            ChangeMarker::new(1.0..1.0, "  "),
        ];
        div()
            .flex()
            .gap_3()
            .pl(px(30.))
            .h(px(240.))
            .child(
                ChangeMinimap::new("map", markers)
                    .aria_label("Changed lines")
                    .w(px(24.))
                    .selected(self.selected)
                    .marker_color(rgb(COLOR))
                    .viewport(self.viewport.clone())
                    .on_select(cx.listener(|view, index: &usize, _, cx| {
                        view.selected = Some(*index);
                        view.requests.push(*index);
                        cx.notify();
                    })),
            )
            .child(ChangeMinimap::new(
                "read-only",
                [ChangeMarker::new(0.0..0.25, "Lead")],
            ))
            .child(ChangeMinimap::new("empty", []).aria_label(" "))
    }
}

fn open(cx: &mut TestAppContext) -> (AnyWindowHandle, Entity<Review>) {
    cx.update(lumen_gpui::init);
    common::open_window(cx, None, |_, cx| {
        cx.new(|_| Review {
            selected: Some(2),
            viewport: Some(0.25..0.75),
            requests: Vec::new(),
        })
    })
}

#[gpui_kit::test]
fn markers_and_viewport_share_the_full_height(cx: &mut TestAppContext) {
    let (window, view) = open(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let map = window.find("map");
        assert_eq!(map.role(), Some(Role::ListBox));
        assert_eq!(map.label(), Some("Changed lines"));
        let frame = map.bounds();
        assert_eq!(frame.size.width, px(24.));
        let visible = window.within("map").find("viewport").bounds();
        assert_eq!(visible.top(), frame.top() + px(60.));
        assert_eq!(visible.size.height, px(120.));
        let selected = window.within("map").find(2_usize);
        assert_eq!(selected.role(), Some(Role::ListBoxOption));
        assert_eq!(selected.label(), Some("Text"));
        assert_eq!(selected.selected(), Some(true));
        assert_eq!(selected.bounds().top(), frame.top() + px(90.));
        assert_eq!(selected.bounds().size.height, px(30.));
        let fill: Background = Hsla::from(rgb(COLOR)).into();
        assert!(window.painted_quads().iter().any(|q| q.background == fill));

        let first = window.within("map").find(0_usize).bounds();
        let last = window.within("map").find(4_usize);
        assert_eq!(first.top(), frame.top());
        assert_eq!(last.bounds().bottom(), frame.bottom());
        assert!(first.size.height >= px(6.));
        assert!(last.bounds().size.height >= px(6.));
        assert_eq!(last.label(), Some("Change 5"));
        for invalid in [1_usize, 3] {
            assert!(window.within("map").try_find(invalid).is_none());
        }
        view.update(cx, |view, cx| {
            view.viewport = Some(0.75..2.);
            cx.notify();
        });
        window.render_frame(cx);
        let visible = window.within("map").find("viewport").bounds();
        assert_eq!(visible.bottom(), frame.bottom());
        assert_eq!(visible.size.height, px(60.));
    })
    .expect("the window stays open");
}

#[gpui_kit::test]
fn keyboard_and_pointer_keep_the_source_index_of_each_change(cx: &mut TestAppContext) {
    let (window, view) = open(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        window.focus_next(cx);
        window.render_frame(cx);
        assert_eq!(window.within("map").find(2_usize).focused(), Some(true));
        window.press("down", cx);
        let last = window.within("map").find(4_usize);
        assert_eq!(last.focused(), Some(true));
        assert_eq!(last.selected(), Some(true));
        for key in ["down", "home", "up", "end", "up", "enter", "space"] {
            window.press(key, cx);
        }
        window.within("map").click(0_usize, cx);
        assert_eq!(window.within("map").find(0_usize).focused(), Some(true));
        window.within("map").click(4_usize, cx);
    })
    .expect("the window stays open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, [4, 0, 4, 2, 2, 2, 0, 4]));
}

#[gpui_kit::test]
fn missing_selection_invalid_viewports_and_display_only_maps(cx: &mut TestAppContext) {
    let (window, view) = open(cx);
    cx.update_window(window, |_, window, cx| {
        for span in [
            None,
            Some(0.8..0.8),
            Some(0.5..f32::INFINITY),
            Some(0.6..0.2),
        ] {
            view.update(cx, |view, cx| {
                view.viewport = span;
                view.selected = Some(usize::MAX);
                cx.notify();
            });
            window.render_frame(cx);
            assert!(window.within("map").try_find("viewport").is_none());
        }
        assert_eq!(window.find("empty").label(), Some("Changes"));
        assert_eq!(window.find("empty").disabled(), Some(true));
        assert_eq!(window.find("read-only").disabled(), Some(true));
        assert_eq!(
            window.within("read-only").find(0_usize).disabled(),
            Some(true)
        );
        window.within("read-only").click(0_usize, cx);
        window.focus_next(cx);
        window.render_frame(cx);
        let first = window.within("map").find(0_usize);
        assert_eq!(first.focused(), Some(true));
        assert_eq!(first.selected(), Some(false));
    })
    .expect("the window stays open");
    cx.read(|cx| assert_eq!(view.read(cx).requests, Vec::<usize>::new()));
}
