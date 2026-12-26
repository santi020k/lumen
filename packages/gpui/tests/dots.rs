//! Renders the dot components in gpui-kit's headless test windows. The motion itself is tested
//! without a window, next to `src/dots/scene.rs`.

mod common;

use std::time::Duration;

use gpui_kit::test::TestWindowExt as _;
use gpui_kit::{
    AnyWindowHandle, App, AppContext as _, Bounds, Context, Entity, InteractiveElement as _,
    IntoElement, ParentElement as _, Pixels, Render, Role, SharedString, Styled as _,
    TestAppContext, TestSupportExt as _, Window, div, px, size,
};
use lumen_gpui::prelude::*;

/// One view with every dot component, and how often it was drawn.
struct Dots {
    surface: DotSurfaceStatus,
    status: DotStatusState,
    text: SharedString,
    /// Distance from the top of the window.
    top: Pixels,
    opened: usize,
    frames: usize,
}

impl Render for Dots {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        self.frames += 1;
        let open = cx.listener(|view, _, _, cx| {
            view.opened += 1;
            cx.notify();
        });
        div().size_full().overflow_hidden().child(
            div()
                .pt(self.top)
                .flex()
                .flex_col()
                .items_start()
                .child(
                    DotSurface::new("surface")
                        .status(self.surface)
                        .label("Adding card")
                        .child(Button::new("open").label("Open").on_click(open)),
                )
                .child(
                    DotStatus::new("status")
                        .status(self.status)
                        .label("Uploading"),
                )
                .child(DotStatus::new("plain-status").size(DotStatusSize::Sm))
                .child(DotShape::text("total", self.text.clone()))
                .child(DotShape::svg("mark", MARK).label("Lumen"))
                .child(DotShape::svg("decoration", MARK)),
        )
    }
}

const MARK: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 24"><path d="M0 0h48v24H0z"/></svg>"#;

fn open<V: Render>(
    cx: &mut TestAppContext,
    still: bool,
    build: impl FnOnce(&mut Window, &mut App) -> Entity<V>,
) -> (AnyWindowHandle, Entity<V>) {
    cx.update(|cx| {
        lumen_gpui::init_with(
            LumenGpuiOptions::new(LumenPreset::Default).scheme(LumenScheme::Light),
            cx,
        );
        cx.set_reduce_motion(still);
    });
    common::open_window(cx, Some(size(px(900.), px(700.))), build)
}

fn dots(cx: &mut TestAppContext, still: bool, top: Pixels) -> (AnyWindowHandle, Entity<Dots>) {
    let opened = open(cx, still, |_, cx| {
        cx.new(|_| Dots {
            surface: DotSurfaceStatus::Pending,
            status: DotStatusState::Pending,
            text: "1,204".into(),
            top,
            opened: 0,
            frames: 0,
        })
    });
    // The masks of the shapes are drawn in the background.
    cx.run_until_parked();
    opened
}

/// Runs a window for a while and returns how many frames its scenes asked for.
fn play(cx: &mut TestAppContext, window: AnyWindowHandle, milliseconds: u64) -> usize {
    let mut asked = 0;
    for _ in 0..milliseconds / 16 {
        cx.executor().advance_clock(Duration::from_millis(16));
        cx.run_until_parked();
        asked += cx
            .update_window(window, |_, window, cx| window.simulate_next_frame(cx))
            .expect("the window is open");
    }
    cx.run_until_parked();
    asked
}

fn bounds(cx: &mut TestAppContext, window: AnyWindowHandle, id: &'static str) -> Bounds<Pixels> {
    cx.update_window(window, |_, window, _| window.find(id).bounds())
        .expect("the window is open")
}

#[gpui_kit::test]
fn a_surface_hides_its_content_until_it_is_ready(cx: &mut TestAppContext) {
    let (window, view) = dots(cx, false, px(0.));
    let pending = bounds(cx, window, "surface");
    assert!(pending.size.width > px(20.) && pending.size.height > px(20.));

    cx.update_window(window, |_, window, cx| {
        assert!(window.try_find("open").is_none());
        window.click_at("surface", pending.size.center(), cx);
        window.focus_next(cx);
        window.press("enter", cx);
    })
    .expect("the window is open");
    assert_eq!(view.read_with(cx, |view, _| view.opened), 0);

    // An error keeps the content hidden.
    for (status, is_shown) in [
        (DotSurfaceStatus::Error, false),
        (DotSurfaceStatus::Ready, true),
    ] {
        view.update(cx, |view, cx| {
            view.surface = status;
            cx.notify();
        });
        play(cx, window, 3_000);
        assert_eq!(bounds(cx, window, "surface"), pending);
        cx.update_window(window, |_, window, _| {
            assert_eq!(window.try_find("open").is_some(), is_shown);
        })
        .expect("the window is open");
    }

    cx.update_window(window, |_, window, cx| window.click("open", cx))
        .expect("the window is open");
    assert_eq!(view.read_with(cx, |view, _| view.opened), 1);

    // Pending work takes the content back at once.
    view.update(cx, |view, cx| {
        view.surface = DotSurfaceStatus::Pending;
        cx.notify();
    });
    cx.run_until_parked();
    cx.update_window(window, |_, window, _| {
        assert!(window.try_find("open").is_none());
    })
    .expect("the window is open");
}

#[gpui_kit::test]
fn scenes_ask_for_frames_only_while_they_move(cx: &mut TestAppContext) {
    let (window, view) = dots(cx, false, px(0.));
    assert!(play(cx, window, 500) > 0, "the shapes gather");

    view.update(cx, |view, cx| {
        view.surface = DotSurfaceStatus::Ready;
        view.status = DotStatusState::Success;
        cx.notify();
    });
    assert!(play(cx, window, 6_000) > 0, "the results settle");

    // What is left is the small loading status, at about 30 frames a second.
    let before = view.read_with(cx, |view, _| view.frames);
    assert_eq!(play(cx, window, 1_000), 0);
    let drawn = view.read_with(cx, |view, _| view.frames) - before;
    assert!((20..=40).contains(&drawn), "{drawn} frames in a second");
}

#[gpui_kit::test]
fn reduced_motion_shows_one_still_frame(cx: &mut TestAppContext) {
    let (window, view) = dots(cx, true, px(0.));
    let before = view.read_with(cx, |view, _| view.frames);
    assert_eq!(play(cx, window, 500), 0);
    assert_eq!(view.read_with(cx, |view, _| view.frames), before);

    view.update(cx, |view, cx| {
        view.surface = DotSurfaceStatus::Ready;
        cx.notify();
    });
    cx.run_until_parked();
    cx.update_window(window, |_, window, _| {
        assert!(window.try_find("open").is_some());
        assert_eq!(window.find("open").label(), Some("Open"));
    })
    .expect("the window is open");
    assert_eq!(play(cx, window, 500), 0);
}

#[gpui_kit::test]
fn nothing_runs_outside_the_window(cx: &mut TestAppContext) {
    let (window, view) = dots(cx, false, px(2_000.));
    let before = view.read_with(cx, |view, _| view.frames);
    assert_eq!(play(cx, window, 500), 0);
    assert_eq!(view.read_with(cx, |view, _| view.frames), before);

    // Finished content must not wait for someone to scroll to it.
    view.update(cx, |view, cx| {
        view.surface = DotSurfaceStatus::Ready;
        cx.notify();
    });
    cx.run_until_parked();
    cx.update_window(window, |_, window, _| {
        assert!(window.try_find("open").is_some());
    })
    .expect("the window is open");
    assert_eq!(play(cx, window, 500), 0);
}

#[gpui_kit::test]
fn shapes_name_themselves_and_keep_their_proportions(cx: &mut TestAppContext) {
    let (window, view) = dots(cx, true, px(0.));
    cx.update_window(window, |_, window, _| {
        let total = window.find("total");
        assert_eq!(total.role(), Some(Role::Label));
        assert_eq!(total.value(), Some("1,204"));
        assert_eq!(total.bounds().size.height, px(64.));

        let mark = window.find("mark");
        assert_eq!(mark.role(), Some(Role::Image));
        assert_eq!(mark.label(), Some("Lumen"));
        assert_eq!(mark.bounds().size, size(px(128.), px(64.)));

        let decoration = window.find("decoration");
        assert_eq!(decoration.role(), None);
        assert_eq!(decoration.label(), None);
    })
    .expect("the window is open");

    view.update(cx, |view, cx| {
        view.text = "98,040".into();
        cx.notify();
    });
    cx.run_until_parked();
    cx.update_window(window, |_, window, _| {
        assert_eq!(window.find("total").value(), Some("98,040"));
    })
    .expect("the window is open");
}

/// A field with a button in it, over a page that counts its own presses.
struct Welcome {
    pressed: usize,
    opened: usize,
}

impl Render for Welcome {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div()
            .id("page")
            .size_full()
            .on_mouse_down(
                gpui_kit::MouseButton::Left,
                cx.listener(|view, _, _, _| view.pressed += 1),
            )
            .child(
                DotField::new("welcome").h(px(300.)).p(px(40.)).child(
                    Button::new("open")
                        .label("Open")
                        .on_click(cx.listener(|view, _, _, _| view.opened += 1)),
                ),
            )
            .child(
                div()
                    .relative()
                    .h(px(100.))
                    .child(DotField::new("backdrop").absolute().inset_0()),
            )
            .child(div().id("rest").test_support().h(px(100.)))
    }
}

#[gpui_kit::test]
fn a_field_leaves_presses_to_its_content_and_parents(cx: &mut TestAppContext) {
    let (window, view) = open(cx, false, |_, cx| {
        cx.new(|_| Welcome {
            pressed: 0,
            opened: 0,
        })
    });
    cx.run_until_parked();
    let field = bounds(cx, window, "welcome");
    let button = bounds(cx, window, "open");
    assert_eq!(field.size, size(px(900.), px(300.)));
    assert_eq!(button.origin.x, px(40.));
    assert!(button.size.width < px(200.), "the content is not stretched");
    assert_eq!(
        bounds(cx, window, "backdrop").size,
        size(px(900.), px(100.))
    );
    // A test pointer starts in the corner of the window, which is over the field.
    cx.update_window(window, |_, window, cx| window.hover("rest", cx))
        .expect("the window is open");
    play(cx, window, 1_000);
    assert_eq!(play(cx, window, 200), 0, "the wave drifts");

    cx.update_window(window, |_, window, cx| {
        window.click("open", cx);
        window.click_at("welcome", gpui_kit::point(px(600.), px(200.)), cx);
    })
    .expect("the window is open");
    view.read_with(cx, |view, _| {
        assert_eq!(view.opened, 1);
        assert!(view.pressed >= 1);
    });
    assert!(play(cx, window, 200) > 0, "a press sends a ripple");
}
