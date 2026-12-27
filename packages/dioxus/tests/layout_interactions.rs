//! Keyboard interactions of the layout components, driven through a headless `VirtualDom`.
//!
//! The harness records every event listener the components create, dispatches synthetic key
//! events with a minimal `HtmlEventConverter`, and reads the resulting markup with SSR. No element
//! is ever mounted, so a `Carousel` pages by hiding items, as it does on Dioxus Native.

// cspell:words oncopy

// cspell:words contenteditable keyup

mod support;

use std::any::Any;
use std::rc::Rc;

use dioxus::core::{ElementId, Event, Mutation, Mutations, VirtualDom};
use dioxus::document::{Document, NoOpDocument};
use dioxus::html::point_interaction::ModifiersInteraction;
use dioxus::html::{
    AnimationData, CancelData, ClipboardData, Code, CompositionData, DragData, FocusData, FormData,
    HasKeyboardData, HtmlEventConverter, ImageData, KeyboardData, Location, MediaData, Modifiers,
    MountedData, MouseData, PlatformEventData, PointerData, ResizeData, ScrollData, SelectionData,
    ToggleData, TouchData, TransitionData, VisibleData, WheelData, set_event_converter,
};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

// ---------------------------------------------------------------------------------------------
// Synthetic events
// ---------------------------------------------------------------------------------------------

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

    fn as_any(&self) -> &dyn Any {
        self
    }
}

struct TestConverter;

impl HtmlEventConverter for TestConverter {
    fn convert_animation_data(&self, _: &PlatformEventData) -> AnimationData {
        unimplemented!("not used by these tests")
    }

    fn convert_cancel_data(&self, _: &PlatformEventData) -> CancelData {
        unimplemented!("not used by these tests")
    }

    fn convert_clipboard_data(&self, _: &PlatformEventData) -> ClipboardData {
        unimplemented!("not used by these tests")
    }

    fn convert_composition_data(&self, _: &PlatformEventData) -> CompositionData {
        unimplemented!("not used by these tests")
    }

    fn convert_drag_data(&self, _: &PlatformEventData) -> DragData {
        unimplemented!("not used by these tests")
    }

    fn convert_focus_data(&self, _: &PlatformEventData) -> FocusData {
        unimplemented!("not used by these tests")
    }

    fn convert_form_data(&self, _: &PlatformEventData) -> FormData {
        unimplemented!("not used by these tests")
    }

    fn convert_image_data(&self, _: &PlatformEventData) -> ImageData {
        unimplemented!("not used by these tests")
    }

    fn convert_keyboard_data(&self, event: &PlatformEventData) -> KeyboardData {
        event
            .downcast::<TestKey>()
            .cloned()
            .expect("keyboard events carry a TestKey")
            .into()
    }

    fn convert_media_data(&self, _: &PlatformEventData) -> MediaData {
        unimplemented!("not used by these tests")
    }

    fn convert_mounted_data(&self, _: &PlatformEventData) -> MountedData {
        unimplemented!("not used by these tests")
    }

    fn convert_mouse_data(&self, _: &PlatformEventData) -> MouseData {
        unimplemented!("not used by these tests")
    }

    fn convert_pointer_data(&self, _: &PlatformEventData) -> PointerData {
        unimplemented!("not used by these tests")
    }

    fn convert_resize_data(&self, _: &PlatformEventData) -> ResizeData {
        unimplemented!("not used by these tests")
    }

    fn convert_scroll_data(&self, _: &PlatformEventData) -> ScrollData {
        unimplemented!("not used by these tests")
    }

    fn convert_selection_data(&self, _: &PlatformEventData) -> SelectionData {
        unimplemented!("not used by these tests")
    }

    fn convert_toggle_data(&self, _: &PlatformEventData) -> ToggleData {
        unimplemented!("not used by these tests")
    }

    fn convert_touch_data(&self, _: &PlatformEventData) -> TouchData {
        unimplemented!("not used by these tests")
    }

    fn convert_transition_data(&self, _: &PlatformEventData) -> TransitionData {
        unimplemented!("not used by these tests")
    }

    fn convert_visible_data(&self, _: &PlatformEventData) -> VisibleData {
        unimplemented!("not used by these tests")
    }

    fn convert_wheel_data(&self, _: &PlatformEventData) -> WheelData {
        unimplemented!("not used by these tests")
    }
}

// ---------------------------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------------------------

struct Harness {
    dom: VirtualDom,
    listeners: Vec<(String, ElementId)>,
}

impl Harness {
    fn new(app: fn() -> Element) -> Self {
        set_event_converter(Box::new(TestConverter));

        let mut dom = VirtualDom::new(app);
        dom.provide_root_context(Rc::new(NoOpDocument) as Rc<dyn Document>);
        let mut mutations = Mutations::default();
        dom.rebuild(&mut mutations);

        let mut harness = Self {
            dom,
            listeners: Vec::new(),
        };
        harness.record(mutations);
        harness.settle();
        harness
    }

    fn record(&mut self, mutations: Mutations) {
        for edit in mutations.edits {
            if let Mutation::NewEventListener { name, id } = edit {
                self.listeners.push((name, id));
            }
        }
    }

    /// Runs effects, tasks, and re-renders until nothing is dirty.
    fn settle(&mut self) {
        for _ in 0..8 {
            let mut mutations = Mutations::default();
            self.dom.render_immediate(&mut mutations);
            self.record(mutations);
        }
    }

    /// The element of the only listener named `name`.
    fn target(&self, name: &str) -> ElementId {
        let mut matches = self
            .listeners
            .iter()
            .filter(|(listener, _)| listener == name);
        let (_, id) = matches
            .next()
            .unwrap_or_else(|| panic!("no {name} listener"));
        assert!(matches.next().is_none(), "more than one {name} listener");
        *id
    }

    /// Presses `key` on the element whose only listener is `name`, letting it bubble. Returns
    /// whether a handler prevented the default action.
    fn key_down(&mut self, name: &str, key: Key) -> bool {
        let target = self.target(name);
        let data: Box<dyn Any> = Box::new(TestKey(key));
        let event: Event<dyn Any> = Event::new(Rc::new(PlatformEventData::new(data)), true);
        self.dom
            .runtime()
            .handle_event("keydown", event.clone(), target);
        self.settle();
        !event.default_action_enabled()
    }

    fn html(&self) -> String {
        dioxus_ssr::render(&self.dom)
    }
}

// ---------------------------------------------------------------------------------------------
// Carousel
// ---------------------------------------------------------------------------------------------

/// Whether each slide is hidden, which is how the carousel pages without scroll support.
fn hidden_slides(harness: &Harness) -> Vec<bool> {
    opening_tags(&harness.html(), "article")
        .iter()
        .map(|item| attribute(item, "hidden").is_some())
        .collect()
}

#[test]
fn native_chart_data_expands_and_closes_from_the_keyboard() {
    let mut harness = Harness::new(|| {
        rsx! {
            PieChart {
                show_table: true,
                series: ChartSeries::new("sales", "Sales", [ChartDatum::new("Jan", 42.0)]),
            }
        }
    });
    let expanded =
        |app: &Harness| attribute(&opening_tags(&app.html(), "summary")[0], "aria-expanded");
    assert_eq!(expanded(&harness).as_deref(), Some("false"));
    assert!(harness.key_down("keydown", Key::Enter));
    assert_eq!(expanded(&harness).as_deref(), Some("true"));
    assert!(harness.key_down("keydown", Key::Character(" ".to_string())));
    assert_eq!(expanded(&harness).as_deref(), Some("false"));
}

/// A carousel whose slides hold editable controls. Each control has one listener with a unique
/// name, so the harness can target it.
#[component]
fn FormCarousel() -> Element {
    rsx! {
        Carousel { aria_label: "Plans",
            CarouselViewport {
                CarouselItem {
                    label { "Name" input { r#type: "text", oninput: move |_| {} } }
                }
                CarouselItem {
                    textarea { onchange: move |_| {} }
                }
                CarouselItem {
                    div { contenteditable: "true", oncopy: move |_| {} }
                }
            }
            CarouselPrevious {}
            CarouselNext {}
        }
    }
}

#[test]
fn native_carousel_disables_only_the_unreachable_direction() {
    let mut harness = Harness::new(FormCarousel);
    let disabled = |harness: &Harness| {
        opening_tags(&harness.html(), "button")
            .iter()
            .map(|button| attribute(button, "aria-disabled").as_deref() == Some("true"))
            .collect::<Vec<_>>()
    };
    assert_eq!(disabled(&harness), [true, false]);
    assert!(harness.key_down("mounted", Key::ArrowRight));
    assert_eq!(disabled(&harness), [false, false]);
    assert!(harness.key_down("mounted", Key::End));
    assert_eq!(disabled(&harness), [false, true]);
}

#[test]
fn carousel_keys_in_editable_slide_controls_are_left_to_the_control() {
    let mut harness = Harness::new(FormCarousel);

    for (control, label) in [
        ("input", "a text input"),
        ("change", "a textarea"),
        ("copy", "a contenteditable region"),
    ] {
        for key in [Key::ArrowRight, Key::ArrowLeft, Key::End, Key::Home] {
            assert!(
                !harness.key_down(control, key.clone()),
                "{key:?} in {label} keeps its default action"
            );
            assert_eq!(
                hidden_slides(&harness),
                [false, false, false],
                "{key:?} in {label} does not move the carousel"
            );
        }
    }

    // The carousel itself still pages after keys from the controls were ignored.
    assert!(harness.key_down("mounted", Key::ArrowRight));
    assert_eq!(hidden_slides(&harness), [true, false, false]);
    assert!(harness.key_down("mounted", Key::End));
    assert_eq!(hidden_slides(&harness), [true, true, false]);
    assert!(harness.key_down("mounted", Key::Home));
    assert_eq!(hidden_slides(&harness), [false, false, false]);
}

/// A carousel whose slide sits inside a wrapper that stops key events from bubbling further.
#[component]
fn IsolatedSlideCarousel() -> Element {
    rsx! {
        Carousel { aria_label: "Plans",
            CarouselViewport {
                div { onkeydown: move |event: KeyboardEvent| event.stop_propagation(),
                    CarouselItem {
                        input { r#type: "text", oninput: move |_| {} }
                    }
                }
                CarouselItem { "Two" }
            }
        }
    }
}

#[test]
fn carousel_keys_after_a_stopped_slide_event_still_page() {
    let mut harness = Harness::new(IsolatedSlideCarousel);

    assert!(!harness.key_down("input", Key::ArrowRight));
    assert_eq!(hidden_slides(&harness), [false, false]);

    // A slide event that never reached the carousel must not swallow the next carousel key.
    assert!(harness.key_down("mounted", Key::ArrowRight));
    assert_eq!(hidden_slides(&harness), [true, false]);
}

// ---------------------------------------------------------------------------------------------
// Resizable
// ---------------------------------------------------------------------------------------------

/// The `--ui-resizable-size` of each panel, in percent.
fn panel_sizes(harness: &Harness) -> Vec<String> {
    opening_tags(&harness.html(), "div")
        .iter()
        .filter(|tag| attribute(tag, "data-ui-resizable-panel").is_some())
        .filter_map(|tag| attribute(tag, "style"))
        .filter_map(|style| {
            style
                .split("--ui-resizable-size:")
                .nth(1)
                .map(|size| size.trim().trim_end_matches(';').to_string())
        })
        .collect()
}

#[component]
fn NanSizedPanels() -> Element {
    rsx! {
        Resizable { default_sizes: vec![f64::NAN, 50.0],
            ResizablePanel { "Files" }
            ResizablePanel { "Preview" }
        }
    }
}

#[test]
fn resizable_panels_with_non_finite_default_sizes_keep_their_resize() {
    let mut harness = Harness::new(NanSizedPanels);

    // The unusable size takes an even share, as `useResizable` normalizes it.
    assert_eq!(panel_sizes(&harness), ["50%", "50%"]);

    assert!(harness.key_down("keydown", Key::ArrowRight));
    assert_eq!(panel_sizes(&harness), ["52%", "48%"]);

    assert!(harness.key_down("keydown", Key::ArrowRight));
    assert_eq!(panel_sizes(&harness), ["54%", "46%"]);

    // The defaults are still serialized as given, like lumen-react's `join(',')`.
    let root = &opening_tags(&harness.html(), "div")[0];
    assert_eq!(
        attribute(root, "data-ui-resizable-default-sizes").as_deref(),
        Some("NaN,50")
    );
}
