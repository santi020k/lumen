//! Render a unified patch in a headless window and exercise its virtual list.

mod common;

use std::cell::Cell;
use std::rc::Rc;

use gpui_kit::component::ActiveTheme as _;
use gpui_kit::test::TestWindowExt as _;
use gpui_kit::{
    AnyWindowHandle, AppContext as _, Background, Context, IntoElement, Render, Role, Styled as _,
    TestAppContext, Window, div, px, size,
};
use lumen_gpui::{CodeDiff, CodeDiffRow, CodeDiffState};

struct Patch(CodeDiffState);

impl Render for Patch {
    fn render(&mut self, _: &mut Window, _: &mut Context<Self>) -> impl IntoElement {
        CodeDiff::new("patch", &self.0).aria_label("Changes in lib.rs")
    }
}

fn open(cx: &mut TestAppContext, rows: impl IntoIterator<Item = CodeDiffRow>) -> AnyWindowHandle {
    let state = CodeDiffState::new(rows);
    cx.update(lumen_gpui::init);
    common::open_window(cx, Some(size(px(640.), px(320.))), |_, cx| {
        cx.new(|_| Patch(state))
    })
    .0
}

#[gpui_kit::test]
fn labels_identify_both_revisions_and_paint_distinguishes_words_from_lines(
    cx: &mut TestAppContext,
) {
    let window = open(
        cx,
        [
            CodeDiffRow::hunk("@@ -7,2 +8,3 @@"),
            CodeDiffRow::context(7, 8).text("fn f() {"),
            CodeDiffRow::removed(8)
                .text("\t")
                .changed("old")
                .text("();"),
            CodeDiffRow::added(9).text("\t").changed("new").text("();"),
            CodeDiffRow::added(10).aria_label("Línea en blanco"),
        ],
    );
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let patch = window.find("patch");
        assert_eq!(patch.label(), Some("Changes in lib.rs"));
        assert_eq!(patch.role(), Some(Role::List));
        let rows = window.within("patch");
        for (i, label) in [
            "@@ -7,2 +8,3 @@",
            "Original 7, revised 8 · fn f() {",
            "Removed 8 ·     old();",
            "Added 9 ·     new();",
            "Línea en blanco",
        ]
        .into_iter()
        .enumerate()
        {
            let row = rows.find(("row", i));
            assert_eq!(row.role(), Some(Role::ListItem));
            assert_eq!(row.label(), Some(label));
            assert!(row.bounds().size.height > px(0.));
        }
        let quads = window.painted_quads();
        for color in [cx.theme().danger, cx.theme().success] {
            let line = Background::from(color.opacity(0.12));
            let word = Background::from(color.opacity(0.34));
            assert!(quads.iter().any(|q| q.background == line));
            assert!(quads.iter().any(|q| q.background == word));
        }
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn keyboard_reaches_the_last_preview_without_rendering_it_up_front(cx: &mut TestAppContext) {
    let renders = Rc::new(Cell::new(0));
    let count = Rc::clone(&renders);
    let preview = CodeDiffRow::custom("Preview", move |_, _| {
        count.set(count.get() + 1);
        div().w_full().h(px(64.))
    });
    let lines = (1_u32..=1_000).map(|i| CodeDiffRow::context(i, i).text("line"));
    let window = open(cx, lines.chain([preview]));
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        window.focus_next(cx);
        window.render_frame(cx);
        assert_eq!(window.find("patch").focused(), Some(true));
        assert_eq!(renders.get(), 0);
        let first = ("row", 0_usize);
        let last = ("row", 1_000_usize);
        assert!(window.within("patch").try_find(last).is_none());
        window.press("end", cx);
        assert!(renders.get() > 0);
        let row = window.within("patch").find(last);
        assert_eq!(row.label(), Some("Preview"));
        assert_eq!(row.bounds().size.height, px(64.));
        assert!(window.within("patch").try_find(first).is_none());
        window.press("home", cx);
        assert!(window.within("patch").try_find(last).is_none());
        assert_eq!(
            window.within("patch").find(first).label(),
            Some("Original 1, revised 1 · line")
        );
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn clicking_enables_line_and_page_scrolling(cx: &mut TestAppContext) {
    let lines = (1_u32..=500).map(|i| CodeDiffRow::added(i).text("line"));
    let window = open(cx, lines);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        window.click("patch", cx);
        assert_eq!(window.find("patch").focused(), Some(true));
        let second = ("row", 1_usize);
        let initial = window.within("patch").find(second).bounds().top();
        window.press("down", cx);
        assert!(window.within("patch").find(second).bounds().top() < initial);
        window.press("up", cx);
        assert_eq!(window.within("patch").find(second).bounds().top(), initial);
        window.press("pagedown", cx);
        assert!(window.within("patch").try_find(second).is_none());
        window.press("pageup", cx);
        assert_eq!(window.within("patch").find(second).bounds().top(), initial);
    })
    .expect("the window is open");
}
