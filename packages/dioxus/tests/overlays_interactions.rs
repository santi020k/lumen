//! Interaction tests for the overlay components: clicks, hover, and timers dispatched through a
//! virtual DOM with a minimal test event converter.
// cspell:words mouseenter mouseleave

mod support;

use std::cell::RefCell;
use std::rc::Rc;
use std::time::Duration;

use dioxus::dioxus_core::{ElementId, Event, Mutation};
use dioxus::document::{Document, NoOpDocument};
use dioxus::html::geometry::{ClientPoint, ElementPoint, PagePoint, ScreenPoint};
use dioxus::html::input_data::{MouseButton, MouseButtonSet};
use dioxus::html::point_interaction::{
    InteractionElementOffset, InteractionLocation, ModifiersInteraction, PointerInteraction,
};
use dioxus::html::{
    AnimationData, CancelData, ClipboardData, CompositionData, DragData, FocusData, FormData,
    HasFocusData, HasKeyboardData, HasMouseData, HtmlEventConverter, ImageData, KeyboardData,
    MediaData, MountedData, MouseData, PlatformEventData, PointerData, ResizeData, ScrollData,
    SelectionData, ToggleData, TouchData, TransitionData, VisibleData, WheelData,
};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

#[derive(Clone)]
struct TestMouse;

impl InteractionLocation for TestMouse {
    fn client_coordinates(&self) -> ClientPoint {
        ClientPoint::new(0.0, 0.0)
    }

    fn screen_coordinates(&self) -> ScreenPoint {
        ScreenPoint::new(0.0, 0.0)
    }

    fn page_coordinates(&self) -> PagePoint {
        PagePoint::new(0.0, 0.0)
    }
}

impl InteractionElementOffset for TestMouse {
    fn element_coordinates(&self) -> ElementPoint {
        ElementPoint::new(0.0, 0.0)
    }
}

impl ModifiersInteraction for TestMouse {
    fn modifiers(&self) -> Modifiers {
        Modifiers::empty()
    }
}

impl PointerInteraction for TestMouse {
    fn trigger_button(&self) -> Option<MouseButton> {
        Some(MouseButton::Primary)
    }

    fn held_buttons(&self) -> MouseButtonSet {
        MouseButtonSet::empty()
    }
}

impl HasMouseData for TestMouse {
    fn as_any(&self) -> &dyn std::any::Any {
        self
    }
}

#[derive(Clone)]
struct TestKey(Key);

impl ModifiersInteraction for TestKey {
    fn modifiers(&self) -> Modifiers {
        Modifiers::empty()
    }
}

impl HasKeyboardData for TestKey {
    fn key(&self) -> Key {
        self.0.clone()
    }

    fn code(&self) -> Code {
        Code::Unidentified
    }

    fn location(&self) -> Location {
        Location::Standard
    }

    fn is_auto_repeating(&self) -> bool {
        false
    }

    fn is_composing(&self) -> bool {
        false
    }

    fn as_any(&self) -> &dyn std::any::Any {
        self
    }
}

#[derive(Clone)]
struct TestFocus;

impl HasFocusData for TestFocus {
    fn as_any(&self) -> &dyn std::any::Any {
        self
    }
}

/// Converts the test events above; other event kinds are never dispatched by these tests.
struct TestConverter;

impl HtmlEventConverter for TestConverter {
    fn convert_animation_data(&self, _: &PlatformEventData) -> AnimationData {
        unreachable!("animation events are not dispatched")
    }

    fn convert_cancel_data(&self, _: &PlatformEventData) -> CancelData {
        unreachable!("cancel events are not dispatched")
    }

    fn convert_clipboard_data(&self, _: &PlatformEventData) -> ClipboardData {
        unreachable!("clipboard events are not dispatched")
    }

    fn convert_composition_data(&self, _: &PlatformEventData) -> CompositionData {
        unreachable!("composition events are not dispatched")
    }

    fn convert_drag_data(&self, _: &PlatformEventData) -> DragData {
        unreachable!("drag events are not dispatched")
    }

    fn convert_focus_data(&self, _: &PlatformEventData) -> FocusData {
        FocusData::new(TestFocus)
    }

    fn convert_form_data(&self, _: &PlatformEventData) -> FormData {
        unreachable!("form events are not dispatched")
    }

    fn convert_image_data(&self, _: &PlatformEventData) -> ImageData {
        unreachable!("image events are not dispatched")
    }

    fn convert_keyboard_data(&self, event: &PlatformEventData) -> KeyboardData {
        KeyboardData::new(event.downcast::<TestKey>().cloned().expect("a test key"))
    }

    fn convert_media_data(&self, _: &PlatformEventData) -> MediaData {
        unreachable!("media events are not dispatched")
    }

    fn convert_mounted_data(&self, _: &PlatformEventData) -> MountedData {
        unreachable!("mounted events are not dispatched")
    }

    fn convert_mouse_data(&self, _: &PlatformEventData) -> MouseData {
        MouseData::new(TestMouse)
    }

    fn convert_pointer_data(&self, _: &PlatformEventData) -> PointerData {
        unreachable!("pointer events are not dispatched")
    }

    fn convert_resize_data(&self, _: &PlatformEventData) -> ResizeData {
        unreachable!("resize events are not dispatched")
    }

    fn convert_scroll_data(&self, _: &PlatformEventData) -> ScrollData {
        unreachable!("scroll events are not dispatched")
    }

    fn convert_selection_data(&self, _: &PlatformEventData) -> SelectionData {
        unreachable!("selection events are not dispatched")
    }

    fn convert_toggle_data(&self, _: &PlatformEventData) -> ToggleData {
        unreachable!("toggle events are not dispatched")
    }

    fn convert_touch_data(&self, _: &PlatformEventData) -> TouchData {
        unreachable!("touch events are not dispatched")
    }

    fn convert_transition_data(&self, _: &PlatformEventData) -> TransitionData {
        unreachable!("transition events are not dispatched")
    }

    fn convert_visible_data(&self, _: &PlatformEventData) -> VisibleData {
        unreachable!("visible events are not dispatched")
    }

    fn convert_wheel_data(&self, _: &PlatformEventData) -> WheelData {
        unreachable!("wheel events are not dispatched")
    }
}

/// A mounted app whose listeners can be fired in creation order.
struct Harness {
    dom: VirtualDom,
    listeners: Vec<(String, ElementId)>,
}

impl Harness {
    fn new(app: fn() -> Element) -> Self {
        dioxus::html::set_event_converter(Box::new(TestConverter));

        let mut dom = VirtualDom::new(app);
        dom.provide_root_context(Rc::new(NoOpDocument) as Rc<dyn Document>);
        let mutations = dom.rebuild_to_vec();
        let mut harness = Self {
            dom,
            listeners: Vec::new(),
        };

        harness.record(mutations.edits);
        harness.settle();
        harness
    }

    fn record(&mut self, edits: Vec<Mutation>) {
        for edit in edits {
            if let Mutation::NewEventListener { name, id } = edit {
                self.listeners.push((name, id));
            }
        }
    }

    /// Runs ready tasks and effects and re-renders until nothing is left to do.
    fn settle(&mut self) {
        for _ in 0..16 {
            let mutations = self.dom.render_immediate_to_vec();
            self.record(mutations.edits);
        }
    }

    fn fire(&mut self, name: &str, nth: usize, data: Box<dyn std::any::Any>) {
        let id = self
            .listeners
            .iter()
            .filter(|(listener, _)| listener == name)
            .nth(nth)
            .map_or_else(|| panic!("no {name} listener #{nth}"), |(_, id)| *id);
        let data: Rc<dyn std::any::Any> = Rc::new(PlatformEventData::new(data));
        self.dom
            .runtime()
            .handle_event(name, Event::new(data, true), id);
        self.settle();
    }

    fn click(&mut self, nth: usize) {
        self.fire("click", nth, Box::new(TestMouse));
    }

    fn html(&self) -> String {
        dioxus_ssr::render(&self.dom)
    }
}

#[test]
fn native_tooltip_toggles_without_hover_and_closes_on_escape() {
    let mut app = Harness::new(|| {
        rsx! {
            Tooltip {
                button { "Info" }
                TooltipContent { "More information" }
            }
        }
    });
    assert!(!app.html().contains("aria-describedby"));
    app.click(0);
    assert!(app.html().contains("aria-describedby"));
    app.click(0);
    assert!(!app.html().contains("aria-describedby"));
    app.fire("keydown", 0, Box::new(TestKey(Key::F1)));
    assert!(app.html().contains("aria-describedby"));
    app.fire("keydown", 0, Box::new(TestKey(Key::Escape)));
    assert!(!app.html().contains("aria-describedby"));
}

/// `data-state` of every toast.
fn toast_states(app: &Harness) -> Vec<Option<String>> {
    opening_tags(&app.html(), "aside")
        .iter()
        .map(|attributes| attribute(attributes, "data-state"))
        .collect()
}

thread_local! {
    static UNDONE: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
}

#[component]
fn ToastCreator() -> Element {
    let toast = use_toast();

    use_hook(|| {
        toast.create(
            ToastDetail::new("Draft archived")
                .with_duration(Duration::ZERO)
                .with_id("archived")
                .with_action(ToastAction::new("Undo", |id| {
                    UNDONE.with(|undone| undone.borrow_mut().push(id));
                })),
        )
    });

    rsx! { p { "Creator" } }
}

// Tokio drives the 240 ms removal that follows the action.
#[tokio::test]
async fn toast_actions_run_after_the_component_that_created_them_unmount() {
    fn app() -> Element {
        let mut creator = use_signal(|| true);

        rsx! {
            ToastProvider {
                button { onclick: move |_| creator.set(false), "Remove creator" }
                if creator() {
                    ToastCreator {}
                }
            }
        }
    }

    let mut app = Harness::new(app);
    assert_eq!(toast_states(&app), vec![Some("open".to_string())]);

    // Unmount the creator, then press Undo. A toast's Dismiss listener is created before the
    // optional action's, so Undo is the third click listener.
    app.click(0);
    assert!(!app.html().contains("Creator"));
    app.click(2);

    assert_eq!(UNDONE.with(|undone| undone.borrow().clone()), ["archived"]);
    assert_eq!(toast_states(&app), vec![Some("closed".to_string())]);
}

#[component]
fn ToastSeed() -> Element {
    let toast = use_toast();

    use_hook(|| {
        toast.create(
            ToastDetail::new("Saved")
                .with_duration(Duration::from_secs(5))
                .with_id("saved"),
        )
    });

    rsx! { p { "App" } }
}

#[tokio::test]
async fn leaving_a_dismissed_toast_does_not_keep_it() {
    fn app() -> Element {
        rsx! {
            ToastProvider { ToastSeed {} }
        }
    }

    let mut app = Harness::new(app);
    assert_eq!(toast_states(&app), vec![Some("open".to_string())]);

    // Hover, dismiss, and leave within the 240 ms exit delay.
    app.fire("mouseenter", 0, Box::new(TestMouse));
    app.click(0);
    assert_eq!(toast_states(&app), vec![Some("closed".to_string())]);
    app.fire("mouseleave", 0, Box::new(TestMouse));

    tokio::time::sleep(Duration::from_millis(400)).await;
    app.settle();

    assert_eq!(toast_states(&app), Vec::<Option<String>>::new());
}

#[test]
fn a_controlled_close_resets_the_tour_to_the_first_step() {
    fn app() -> Element {
        let mut open = use_signal(|| true);
        let mut steps = use_signal(Vec::<usize>::new);

        rsx! {
            button {
                onclick: move |_| {
                    let current = *open.peek();
                    open.set(!current);
                },
                "Toggle tour"
            }
            Tour {
                open: open(),
                on_step_change: move |step| steps.write().push(step),
                steps: vec![
                    TourStep::new("#a", "First"),
                    TourStep::new("#b", "Second"),
                    TourStep::new("#c", "Third"),
                ],
            }
            p { "{steps:?}" }
        }
    }

    let visible_step = |app: &Harness| {
        opening_tags(&app.html(), "div")
            .iter()
            .filter(|attributes| attribute(attributes, "class").as_deref() == Some("ui-tour__step"))
            .position(|attributes| attribute(attributes, "hidden").is_none())
    };
    let mut app = Harness::new(app);

    // Click listeners: the toggle, the backdrop, then Done and Next of the first step.
    assert_eq!(visible_step(&app), Some(0));
    app.click(3);
    assert_eq!(visible_step(&app), Some(1));

    // The parent closes and reopens the tour.
    app.click(0);
    app.click(0);

    assert_eq!(visible_step(&app), Some(0));
    assert!(app.html().contains("<p>[1, 0]</p>"), "{}", app.html());
}
