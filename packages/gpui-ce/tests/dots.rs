//! Renders the dot components in gpui-ce's headless test app and reads the accessibility tree a
//! screen reader would get. The motion itself is tested without a window, next to
//! `src/dots/scene.rs`.

use std::time::Duration;

use gpui::accesskit::{Live, Node};
use gpui::{
    Context, InteractiveElement as _, IntoElement, MouseButton, ParentElement as _, Pixels, Render,
    Role, SharedString, Styled as _, TestApp, TestAppWindow, Window, div, point, px,
};
use lumen_gpui_ce::prelude::*;

fn app(still: bool) -> TestApp {
    let mut app = TestApp::new();
    app.update(|cx| {
        lumen_gpui_ce::init_with(
            LumenGpuiOptions::new(LumenPreset::Default).scheme(LumenScheme::Light),
            cx,
        );
        cx.set_reduce_motion(still);
    });
    app
}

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

const MARK: &str = r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 24"><path d="M0 0h48v24H0z"/></svg>"#;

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

fn dots(app: &mut TestApp, top: Pixels) -> TestAppWindow<Dots> {
    let mut window = app.open_window(|_, _| Dots {
        surface: DotSurfaceStatus::Pending,
        status: DotStatusState::Pending,
        text: "1,204".into(),
        top,
        opened: 0,
        frames: 0,
    });
    window.update(|_, window, _| window.set_a11y_forced(true));
    window.draw();
    // The masks of the shapes are drawn in the background.
    app.run_until_parked();
    window
}

/// Runs a window for a while and returns how many frames its scenes asked for.
fn play<V: Render>(app: &TestApp, window: &mut TestAppWindow<V>, milliseconds: u64) -> usize {
    let mut asked = 0;
    for _ in 0..milliseconds / 16 {
        app.advance_clock(Duration::from_millis(16));
        app.run_until_parked();
        asked += window.update(|_, window, cx| window.simulate_next_frame(cx));
    }
    app.run_until_parked();
    asked
}

/// What assistive technology gets from the last frame.
fn nodes<V: Render>(window: &mut TestAppWindow<V>) -> Vec<Node> {
    window.update(|_, window, _| {
        window
            .a11y_tree()
            .expect("the tree is built while forced")
            .nodes
            .iter()
            .map(|(_, node)| node.clone())
            .collect()
    })
}

fn named<V: Render>(window: &mut TestAppWindow<V>, label: &str) -> Option<Node> {
    nodes(window)
        .into_iter()
        .find(|node| node.label() == Some(label))
}

fn set_surface(app: &TestApp, window: &mut TestAppWindow<Dots>, status: DotSurfaceStatus) {
    window.update(|view, _, cx| {
        view.surface = status;
        cx.notify();
    });
    app.run_until_parked();
}

#[test]
fn a_surface_hides_its_content_until_it_is_ready() {
    let mut app = app(false);
    let mut window = dots(&mut app, px(0.));
    let button = point(px(20.), px(16.));
    let status = named(&mut window, "Adding card").expect("the surface says what it does");
    assert_eq!(status.role(), Role::Status);
    assert_eq!(status.live(), Some(Live::Polite));
    assert!(named(&mut window, "Open").is_none());

    window.simulate_click(button, MouseButton::Left);
    window.update(|_, window, cx| window.focus_next(cx));
    window.simulate_keystroke("enter");
    assert_eq!(window.read(|view, _| view.opened), 0);

    // An error keeps the content hidden.
    for (status, is_shown) in [
        (DotSurfaceStatus::Error, false),
        (DotSurfaceStatus::Ready, true),
    ] {
        set_surface(&app, &mut window, status);
        play(&app, &mut window, 3_000);
        assert_eq!(named(&mut window, "Open").is_some(), is_shown);
    }
    window.simulate_click(button, MouseButton::Left);
    assert_eq!(window.read(|view, _| view.opened), 1);

    // Pending work takes the content back at once.
    set_surface(&app, &mut window, DotSurfaceStatus::Pending);
    assert!(named(&mut window, "Open").is_none());
}

#[test]
fn scenes_ask_for_frames_only_while_they_move() {
    let mut app = app(false);
    let mut window = dots(&mut app, px(0.));
    assert!(play(&app, &mut window, 500) > 0, "the shapes gather");

    window.update(|view, _, cx| {
        view.surface = DotSurfaceStatus::Ready;
        view.status = DotStatusState::Success;
        cx.notify();
    });
    assert!(play(&app, &mut window, 6_000) > 0, "the results settle");

    // What is left is the small loading status, at about 30 frames a second.
    let before = window.read(|view, _| view.frames);
    assert_eq!(play(&app, &mut window, 1_000), 0);
    let drawn = window.read(|view, _| view.frames) - before;
    assert!((20..=40).contains(&drawn), "{drawn} frames in a second");
}

#[test]
fn reduced_motion_shows_one_still_frame() {
    let mut app = app(true);
    let mut window = dots(&mut app, px(0.));
    let before = window.read(|view, _| view.frames);
    assert_eq!(play(&app, &mut window, 500), 0);
    assert_eq!(window.read(|view, _| view.frames), before);

    set_surface(&app, &mut window, DotSurfaceStatus::Ready);
    assert!(named(&mut window, "Open").is_some());
    assert_eq!(play(&app, &mut window, 500), 0);
}

#[test]
fn nothing_runs_outside_the_window() {
    let mut app = app(false);
    let mut window = dots(&mut app, px(4_000.));
    let before = window.read(|view, _| view.frames);
    assert_eq!(play(&app, &mut window, 500), 0);
    assert_eq!(window.read(|view, _| view.frames), before);

    // Finished content must not wait for someone to scroll to it.
    set_surface(&app, &mut window, DotSurfaceStatus::Ready);
    assert!(named(&mut window, "Open").is_some());
    assert_eq!(play(&app, &mut window, 500), 0);
}

#[test]
fn shapes_and_statuses_name_themselves() {
    let mut app = app(true);
    let mut window = dots(&mut app, px(0.));
    let text = |window: &mut TestAppWindow<Dots>| -> Vec<String> {
        nodes(window)
            .iter()
            .filter(|node| node.role() == Role::Label)
            .filter_map(|node| node.value().map(ToString::to_string))
            .collect()
    };
    assert_eq!(text(&mut window), ["1,204"]);
    assert_eq!(
        named(&mut window, "Lumen").map(|node| node.role()),
        Some(Role::Image)
    );
    assert_eq!(
        named(&mut window, "Uploading").and_then(|node| node.live()),
        Some(Live::Polite)
    );
    // The unlabeled status and SVG are decorative.
    let count = |window: &mut TestAppWindow<Dots>, role: Role| {
        nodes(window)
            .iter()
            .filter(|node| node.role() == role)
            .count()
    };
    assert_eq!(count(&mut window, Role::Image), 1);
    assert_eq!(count(&mut window, Role::Status), 2);

    window.update(|view, _, cx| {
        view.text = "98,040".into();
        cx.notify();
    });
    app.run_until_parked();
    assert_eq!(text(&mut window), ["98,040"]);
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
                MouseButton::Left,
                cx.listener(|view, _, _, _| view.pressed += 1),
            )
            .child(
                DotField::new("welcome").h(px(300.)).p(px(40.)).child(
                    Button::new("open")
                        .label("Open")
                        .on_click(cx.listener(|view, _, _, _| view.opened += 1)),
                ),
            )
    }
}

#[test]
fn a_field_leaves_presses_to_its_content_and_parents() {
    let mut app = app(false);
    let mut window = app.open_window(|_, _| Welcome {
        pressed: 0,
        opened: 0,
    });
    window.draw();
    app.run_until_parked();
    // A test pointer starts in the corner of the window, which is over the field.
    window.simulate_mouse_move(point(px(60.), px(400.)));
    play(&app, &mut window, 1_000);
    assert_eq!(play(&app, &mut window, 200), 0, "the wave drifts");

    window.simulate_click(point(px(60.), px(56.)), MouseButton::Left);
    assert_eq!(window.read(|view, _| view.opened), 1);
    window.simulate_click(point(px(300.), px(200.)), MouseButton::Left);
    assert!(window.read(|view, _| view.pressed) >= 1);
    assert!(play(&app, &mut window, 200) > 0, "a press sends a ripple");
}
