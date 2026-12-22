//! Render real layers and drive comparison input through a headless GPUI window.

mod common;

use gpui_kit::base::LayoutDirection;
use gpui_kit::test::{ClickOptions, TestWindowExt as _};
use gpui_kit::{
    AnyWindowHandle, AppContext as _, Background, Context, Entity, IntoElement, ParentElement as _,
    Quad, Render, Role, Styled as _, TestAppContext, Window, div, point, px, rgb, size,
};
use lumen_gpui::prelude::*;

const BEFORE: u32 = 0x1b_45_62;
const AFTER: u32 = 0xb4_60_2e;

struct Comparison {
    mode: ImageComparisonMode,
    value: f64,
    disabled: bool,
    changes: Vec<f64>,
}

impl Render for Comparison {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        // The frame is deliberately offset from the window's top left.
        let comparison = ImageComparison::new(
            "changes",
            div().size_full().bg(rgb(BEFORE)),
            div().size_full().bg(rgb(AFTER)),
        )
        .mode(self.mode)
        .value(self.value)
        .aria_label("Compare captures")
        .disabled(self.disabled)
        .on_value_change(cx.listener(|view, value: &f64, _, cx| {
            view.changes.push(*value);
            view.value = *value;
            cx.notify();
        }));
        div()
            .pl(px(64.))
            .pt(px(32.))
            .child(div().w(px(400.)).h(px(200.)).child(comparison))
            .child(
                div().w(px(120.)).h(px(60.)).child(
                    ImageComparison::new("thumbnail", div(), div())
                        .aria_label("  ")
                        .value_label("  "),
                ),
            )
    }
}

fn open(cx: &mut TestAppContext) -> (AnyWindowHandle, Entity<Comparison>) {
    cx.update(lumen_gpui::init);
    common::open_window(cx, Some(size(px(640.), px(400.))), |_, cx| {
        cx.new(|_| Comparison {
            mode: ImageComparisonMode::Reveal,
            value: 25.0,
            disabled: false,
            changes: Vec::new(),
        })
    })
}

fn layer(window: &Window, color: u32, opacity: f32) -> Option<Quad> {
    let bg: Background = rgb(color).into();
    window
        .painted_quads()
        .into_iter()
        .find(|q| q.background == bg.opacity(opacity))
}

#[gpui_kit::test]
fn reveal_clips_without_resizing_and_follows_reading_direction(cx: &mut TestAppContext) {
    let (window, _) = open(cx);
    cx.update_window(window, |_, window, cx| {
        for direction in [LayoutDirection::Ltr, LayoutDirection::Rtl] {
            direction.set_global(cx);
            window.render_frame(cx);
            let before = layer(window, BEFORE, 1.0).expect("before");
            let after = layer(window, AFTER, 1.0).expect("after");
            assert_eq!(before.bounds, after.bounds);
            let visible = after.content_mask.bounds;
            assert_eq!(visible.size.width, before.bounds.size.width * 0.25);
            assert_eq!(visible.size.height, before.bounds.size.height);
            if direction.is_rtl() {
                assert_eq!(visible.right(), before.bounds.right());
            } else {
                assert_eq!(visible.left(), before.bounds.left());
            }
        }
        window.click_at("changes", point(px(100.), px(60.)), cx);
        assert_eq!(window.find("changes").value(), Some("75% After"));
        window.press("left", cx);
        assert_eq!(window.find("changes").value(), Some("76% After"));
        // A 6-pixel offset on a 400-pixel frame is exactly 1.5%, rounded to 2%.
        LayoutDirection::Ltr.set_global(cx);
        window.click_at("changes", point(px(6.), px(16.)), cx);
        assert_eq!(window.find("changes").value(), Some("2% After"));
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn keyboard_clamps_skips_repeats_and_resets_on_double_click(cx: &mut TestAppContext) {
    let (window, view) = open(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let slider = window.find("changes");
        assert_eq!(slider.role(), Some(Role::Slider));
        assert_eq!(slider.label(), Some("Compare captures"));
        assert_eq!(slider.value(), Some("25% After"));
        window.focus_next(cx);
        window.render_frame(cx);
        assert_eq!(window.find("changes").focused(), Some(true));
        for key in [
            "right", "pageup", "home", "down", "end", "right", "pagedown",
        ] {
            window.press(key, cx);
        }
        window.click_with_options(
            "changes",
            ClickOptions::new()
                .with_offset(point(px(40.), px(8.)))
                .with_count(2),
            cx,
        );
        assert_eq!(window.find("changes").value(), Some("50% After"));
    })
    .expect("the window is open");
    cx.read(|cx| {
        assert_eq!(view.read(cx).changes, [26., 36., 0., 100., 90., 10., 50.]);
    });
}

#[gpui_kit::test]
fn drag_continues_outside_the_frame_and_overlay_uses_the_same_position(cx: &mut TestAppContext) {
    let (window, view) = open(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let frame = window.find("changes").bounds();
        window.drag(
            frame.center(),
            point(frame.right() + px(60.), frame.center().y),
            cx,
        );
        assert_eq!(window.find("changes").value(), Some("100% After"));
        window.click_at("changes", point(px(300.), px(16.)), cx);
        view.update(cx, |view, cx| {
            view.mode = ImageComparisonMode::Overlay;
            cx.notify();
        });
        window.render_frame(cx);
        let after = layer(window, AFTER, 0.75).expect("after layer at 75% opacity");
        assert_eq!(after.content_mask.bounds, after.bounds);
        window.click_at("changes", point(px(160.), px(16.)), cx);
        assert_eq!(window.find("changes").value(), Some("40% After"));
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn single_and_paired_views_are_static_and_preserve_the_value(cx: &mut TestAppContext) {
    let (window, view) = open(cx);
    cx.update_window(window, |_, window, cx| {
        for mode in [
            ImageComparisonMode::Before,
            ImageComparisonMode::After,
            ImageComparisonMode::SideBySide,
        ] {
            view.update(cx, |view, cx| {
                view.mode = mode;
                cx.notify();
            });
            window.render_frame(cx);
            assert_eq!(window.find("changes").role(), Some(Role::Image));
            assert_eq!(
                layer(window, BEFORE, 1.0).is_some(),
                mode != ImageComparisonMode::After
            );
            assert_eq!(
                layer(window, AFTER, 1.0).is_some(),
                mode != ImageComparisonMode::Before
            );
            if mode == ImageComparisonMode::SideBySide {
                let left = layer(window, BEFORE, 1.0).expect("before").bounds;
                let right = layer(window, AFTER, 1.0).expect("after").bounds;
                assert_eq!(left.size, right.size);
                assert_eq!(left.right(), right.left());
            }
            window.click("changes", cx);
        }
        view.update(cx, |view, cx| {
            view.mode = ImageComparisonMode::Reveal;
            view.disabled = true;
            cx.notify();
        });
        window.render_frame(cx);
        assert_eq!(window.find("changes").disabled(), Some(true));
        window.click("changes", cx);
        assert_eq!(window.find("changes").value(), Some("25% After"));
        assert_eq!(view.read(cx).changes, Vec::<f64>::new());
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn missing_handler_and_blank_labels_keep_readonly_slider_accessible(cx: &mut TestAppContext) {
    let (window, _) = open(cx);
    cx.update_window(window, |_, window, cx| {
        window.render_frame(cx);
        let thumbnail = window.find("thumbnail");
        assert_eq!(thumbnail.disabled(), Some(true));
        assert_eq!(thumbnail.label(), Some("Compare images"));
        assert_eq!(thumbnail.value(), Some("50% After"));
        window.click_at("thumbnail", point(px(8.), px(8.)), cx);
        assert_eq!(window.find("thumbnail").value(), Some("50% After"));
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn normalizes_external_values_without_emitting_events(cx: &mut TestAppContext) {
    let (window, view) = open(cx);
    cx.update_window(window, |_, window, cx| {
        for (value, label) in [
            (-3.0, "0% After"),
            (-0.0, "0% After"),
            (24.5, "25% After"),
            (200.0, "100% After"),
            (f64::NAN, "50% After"),
            (f64::INFINITY, "50% After"),
        ] {
            view.update(cx, |view, cx| {
                view.value = value;
                cx.notify();
            });
            window.render_frame(cx);
            assert_eq!(window.find("changes").value(), Some(label));
        }
        assert_eq!(view.read(cx).changes, Vec::<f64>::new());
    })
    .expect("the window is open");
}
