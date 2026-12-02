//! `MessageScroller` reports reaching the end both from scrolling and from its jump button.

use std::cell::RefCell;

use dioxus::prelude::*;
use harness::Harness;
use lumen_dioxus::prelude::*;

/// Drives a `VirtualDom` without a renderer: events go in through `Runtime::handle_event` with
/// test event data, and the current tree is read back with SSR.
#[allow(dead_code)]
mod harness {
    use std::any::Any;
    use std::rc::Rc;

    use dioxus::dioxus_core::{AttributeValue, DynamicNode, ElementId, NoOpMutations, VNode};
    use dioxus::html::geometry::{ClientPoint, ElementPoint, PagePoint, ScreenPoint};
    use dioxus::html::input_data::{MouseButton, MouseButtonSet};
    use dioxus::html::point_interaction::{
        InteractionElementOffset, InteractionLocation, ModifiersInteraction, PointerInteraction,
    };
    use dioxus::html::{
        AnimationData, CancelData, ClipboardData, Code, CompositionData, DragData, FileData,
        FocusData, FormData, FormValue, HasFileData, HasFormData, HasKeyboardData, HasMouseData,
        HtmlEventConverter, ImageData, Key, KeyboardData, Location, MediaData, Modifiers,
        MountedData, MouseData, PlatformEventData, PointerData, ResizeData, ScrollData,
        SelectionData, ToggleData, TouchData, TransitionData, VisibleData, WheelData,
        set_event_converter,
    };
    use dioxus::prelude::*;

    #[derive(Clone)]
    struct TestForm(String);

    impl HasFileData for TestForm {
        fn files(&self) -> Vec<FileData> {
            Vec::new()
        }
    }

    impl HasFormData for TestForm {
        fn value(&self) -> String {
            self.0.clone()
        }

        fn valid(&self) -> bool {
            true
        }

        fn values(&self) -> Vec<(String, FormValue)> {
            Vec::new()
        }

        fn as_any(&self) -> &dyn Any {
            self
        }
    }

    /// A key press without modifiers.
    #[derive(Clone)]
    pub struct KeyPress(pub Key);

    impl ModifiersInteraction for KeyPress {
        fn modifiers(&self) -> Modifiers {
            Modifiers::empty()
        }
    }

    impl HasKeyboardData for KeyPress {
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

    #[derive(Clone)]
    struct TestPointer;

    impl InteractionLocation for TestPointer {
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

    impl InteractionElementOffset for TestPointer {
        fn element_coordinates(&self) -> ElementPoint {
            ElementPoint::new(0.0, 0.0)
        }
    }

    impl ModifiersInteraction for TestPointer {
        fn modifiers(&self) -> Modifiers {
            Modifiers::empty()
        }
    }

    impl PointerInteraction for TestPointer {
        fn trigger_button(&self) -> Option<MouseButton> {
            Some(MouseButton::Primary)
        }

        fn held_buttons(&self) -> MouseButtonSet {
            MouseButtonSet::empty()
        }
    }

    impl HasMouseData for TestPointer {
        fn as_any(&self) -> &dyn Any {
            self
        }
    }

    struct TestConverter;

    fn unsupported(kind: &str) -> ! {
        unreachable!("the test harness does not dispatch {kind} events")
    }

    fn data<T: Clone + 'static>(event: &PlatformEventData) -> T {
        event
            .downcast::<T>()
            .cloned()
            .unwrap_or_else(|| unreachable!("unexpected event data type"))
    }

    impl HtmlEventConverter for TestConverter {
        fn convert_animation_data(&self, _: &PlatformEventData) -> AnimationData {
            unsupported("animation")
        }

        fn convert_cancel_data(&self, _: &PlatformEventData) -> CancelData {
            unsupported("cancel")
        }

        fn convert_clipboard_data(&self, _: &PlatformEventData) -> ClipboardData {
            unsupported("clipboard")
        }

        fn convert_composition_data(&self, _: &PlatformEventData) -> CompositionData {
            unsupported("composition")
        }

        fn convert_drag_data(&self, _: &PlatformEventData) -> DragData {
            unsupported("drag")
        }

        fn convert_focus_data(&self, _: &PlatformEventData) -> FocusData {
            unsupported("focus")
        }

        fn convert_form_data(&self, event: &PlatformEventData) -> FormData {
            FormData::new(data::<TestForm>(event))
        }

        fn convert_image_data(&self, _: &PlatformEventData) -> ImageData {
            unsupported("image")
        }

        fn convert_keyboard_data(&self, event: &PlatformEventData) -> KeyboardData {
            KeyboardData::new(data::<KeyPress>(event))
        }

        fn convert_media_data(&self, _: &PlatformEventData) -> MediaData {
            unsupported("media")
        }

        fn convert_mounted_data(&self, _: &PlatformEventData) -> MountedData {
            unsupported("mounted")
        }

        fn convert_mouse_data(&self, event: &PlatformEventData) -> MouseData {
            MouseData::new(data::<TestPointer>(event))
        }

        fn convert_pointer_data(&self, _: &PlatformEventData) -> PointerData {
            unsupported("pointer")
        }

        fn convert_resize_data(&self, _: &PlatformEventData) -> ResizeData {
            unsupported("resize")
        }

        fn convert_scroll_data(&self, event: &PlatformEventData) -> ScrollData {
            ScrollData::new(data::<TestScroll>(event))
        }

        fn convert_selection_data(&self, _: &PlatformEventData) -> SelectionData {
            unsupported("selection")
        }

        fn convert_toggle_data(&self, _: &PlatformEventData) -> ToggleData {
            unsupported("toggle")
        }

        fn convert_touch_data(&self, _: &PlatformEventData) -> TouchData {
            unsupported("touch")
        }

        fn convert_transition_data(&self, _: &PlatformEventData) -> TransitionData {
            unsupported("transition")
        }

        fn convert_visible_data(&self, _: &PlatformEventData) -> VisibleData {
            unsupported("visible")
        }

        fn convert_wheel_data(&self, _: &PlatformEventData) -> WheelData {
            unsupported("wheel")
        }
    }

    /// One mounted element with its dynamic attributes and listener names (`onclick`, …).
    struct Mounted {
        id: ElementId,
        attributes: Vec<(&'static str, String)>,
        listeners: Vec<&'static str>,
    }

    fn collect(dom: &VirtualDom, node: &VNode, out: &mut Vec<Mounted>) {
        for (index, attributes) in node.dynamic_attrs.iter().enumerate() {
            let Some(id) = node.mounted_dynamic_attribute(index, dom) else {
                continue;
            };

            let position = out
                .iter()
                .position(|entry| entry.id == id)
                .unwrap_or_else(|| {
                    out.push(Mounted {
                        id,
                        attributes: Vec::new(),
                        listeners: Vec::new(),
                    });
                    out.len() - 1
                });

            for attribute in attributes {
                match &attribute.value {
                    AttributeValue::Listener(_) => out[position].listeners.push(attribute.name),
                    AttributeValue::Text(text) => {
                        out[position]
                            .attributes
                            .push((attribute.name, text.clone()));
                    }
                    _ => {}
                }
            }
        }

        for (index, dynamic) in node.dynamic_nodes.iter().enumerate() {
            match dynamic {
                DynamicNode::Component(component) => {
                    if let Some(scope) = component.mounted_scope(index, node, dom) {
                        collect(dom, scope.root_node(), out);
                    }
                }
                DynamicNode::Fragment(children) => {
                    for child in children {
                        collect(dom, child, out);
                    }
                }
                _ => {}
            }
        }
    }

    /// A mounted app plus helpers to find elements and send them events.
    /// Scroll position data for `scroll` events.
    #[derive(Clone)]
    pub struct TestScroll {
        scroll_top: f64,
        scroll_height: i32,
        client_height: i32,
    }

    impl HasScrollData for TestScroll {
        fn as_any(&self) -> &dyn Any {
            self
        }

        fn scroll_top(&self) -> f64 {
            self.scroll_top
        }

        fn scroll_left(&self) -> f64 {
            0.0
        }

        fn scroll_width(&self) -> i32 {
            0
        }

        fn scroll_height(&self) -> i32 {
            self.scroll_height
        }

        fn client_width(&self) -> i32 {
            0
        }

        fn client_height(&self) -> i32 {
            self.client_height
        }
    }

    pub struct Harness {
        dom: VirtualDom,
    }

    impl Harness {
        pub fn new(app: fn() -> Element) -> Self {
            set_event_converter(Box::new(TestConverter));

            let mut dom = VirtualDom::new(app);
            dom.rebuild_in_place();

            let mut harness = Self { dom };
            harness.settle();

            harness
        }

        /// The current markup.
        pub fn html(&self) -> String {
            dioxus_ssr::render(&self.dom)
        }

        fn mounted(&self) -> Vec<Mounted> {
            let mut out = Vec::new();
            collect(&self.dom, self.dom.base_scope().root_node(), &mut out);
            out
        }

        /// The first element that listens for `listener` (such as `oninput`) and, when given,
        /// has a dynamic attribute `name` equal to `value`.
        pub fn find(&self, listener: &str, attribute: Option<(&str, &str)>) -> ElementId {
            self.mounted()
                .into_iter()
                .find(|entry| {
                    entry.listeners.contains(&listener)
                        && attribute.is_none_or(|(name, value)| {
                            entry
                                .attributes
                                .iter()
                                .any(|(key, text)| *key == name && text == value)
                        })
                })
                .map_or_else(
                    || panic!("no element listens for {listener} with {attribute:?}"),
                    |entry| entry.id,
                )
        }

        fn send<T: Any>(
            &mut self,
            name: &str,
            data: T,
            target: ElementId,
            bubbles: bool,
        ) -> Event<dyn Any> {
            let payload: Rc<dyn Any> = Rc::new(PlatformEventData::new(Box::new(data)));
            let event = Event::new(payload, bubbles);

            self.dom.runtime().handle_event(name, event.clone(), target);
            self.settle();

            event
        }

        /// Renders, then runs effects and the renders they cause until nothing is pending.
        fn settle(&mut self) {
            for _ in 0..8 {
                self.dom.render_immediate(&mut NoOpMutations);
                self.dom.process_events();
            }

            self.dom.render_immediate(&mut NoOpMutations);
        }

        /// Types `value` into the element (an `input` event).
        pub fn input(&mut self, target: ElementId, value: &str) {
            self.send("input", TestForm(value.to_string()), target, true);
        }

        /// Presses a key on the element. Returns whether the default action was prevented.
        pub fn key(&mut self, target: ElementId, press: KeyPress) -> bool {
            !self
                .send("keydown", press, target, true)
                .default_action_enabled()
        }

        /// Clicks the element. Returns whether the default action was prevented.
        pub fn click(&mut self, target: ElementId) -> bool {
            !self
                .send("click", TestPointer, target, true)
                .default_action_enabled()
        }

        /// Scrolls the element to `scroll_top` within the given content and viewport heights.
        pub fn scroll(&mut self, target: ElementId, scroll_top: f64, heights: (i32, i32)) {
            let (scroll_height, client_height) = heights;
            let data = TestScroll {
                scroll_top,
                scroll_height,
                client_height,
            };
            self.send("scroll", data, target, true);
        }

        /// Sends a form event such as `submit` or `reset` to the element.
        pub fn form_event(&mut self, target: ElementId, name: &str) {
            self.send(name, TestForm(String::new()), target, true);
        }
    }
}

thread_local! {
    static CHANGES: RefCell<Vec<bool>> = const { RefCell::new(Vec::new()) };
}

#[component]
fn Conversation() -> Element {
    rsx! {
        MessageScroller {
            on_at_end_change: move |at_end| CHANGES.with(|changes| changes.borrow_mut().push(at_end)),
            p { "First message" }
            p { "Latest message" }
            MessageScrollerJump {}
        }
    }
}

#[test]
fn the_jump_button_reports_returning_to_the_end() {
    CHANGES.with(|changes| changes.borrow_mut().clear());

    let mut harness = Harness::new(Conversation);
    let viewport = harness.find("onscroll", None);

    harness.scroll(viewport, 0.0, (1000, 400));
    assert_eq!(
        CHANGES.with(|changes| changes.borrow().clone()),
        vec![false]
    );

    let jump = harness.find("onclick", None);
    harness.click(jump);

    assert_eq!(
        CHANGES.with(|changes| changes.borrow().clone()),
        vec![false, true]
    );
}
