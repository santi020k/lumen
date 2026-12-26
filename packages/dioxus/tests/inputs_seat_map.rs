//! Behavior of `SeatMap`, driven through a headless `VirtualDom`.
//!
//! Tests on a [`Page`] act like web and desktop: elements mount, and the component's script runs in
//! a stand-in that records its commands and can report what a browser would. Tests on a bare
//! `VirtualDom` act like Dioxus Native, where nothing mounts and no script runs.

// cspell:words asiento Deque keyup Unsync

mod support;

use std::any::Any;
use std::cell::RefCell;
use std::collections::VecDeque;
use std::future::Future;
use std::pin::Pin;
use std::rc::Rc;
use std::task::{Context, Poll, Waker};

use dioxus::dioxus_core::{ElementId, Event, Mutation};
use dioxus::document::{Document, Eval, EvalError, Evaluator};
use dioxus::html::geometry::{ClientPoint, ElementPoint, PagePoint, ScreenPoint};
use dioxus::html::input_data::{MouseButton, MouseButtonSet};
use dioxus::html::point_interaction::{
    InteractionElementOffset, InteractionLocation, ModifiersInteraction, PointerInteraction,
};
use dioxus::html::{
    AnimationData, CancelData, ClipboardData, CompositionData, DragData, FileData, FocusData,
    FormData, FormValue, HasFileData, HasFocusData, HasFormData, HasKeyboardData, HasMouseData,
    HtmlEventConverter, ImageData, KeyboardData, MediaData, MountedData, MountedResult, MouseData,
    PlatformEventData, PointerData, RenderedElementBacking, ResizeData, ScrollData, SelectionData,
    ToggleData, TouchData, TransitionData, VisibleData, WheelData,
};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use serde_json::{Value, json};
use support::{attribute, opening_tags};

// ---------------------------------------------------------------------------------------------
// Synthetic events
// ---------------------------------------------------------------------------------------------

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
    fn as_any(&self) -> &dyn Any {
        self
    }
}

#[derive(Clone)]
struct TestKey {
    composing: bool,
    key: Key,
    modifiers: Modifiers,
}

impl TestKey {
    fn plain(key: Key) -> Self {
        Self {
            composing: false,
            key,
            modifiers: Modifiers::empty(),
        }
    }
}

impl ModifiersInteraction for TestKey {
    fn modifiers(&self) -> Modifiers {
        self.modifiers
    }
}

impl HasKeyboardData for TestKey {
    fn key(&self) -> Key {
        self.key.clone()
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
        self.composing
    }

    fn as_any(&self) -> &dyn Any {
        self
    }
}

#[derive(Clone)]
struct TestCheck(bool);

impl HasFileData for TestCheck {
    fn files(&self) -> Vec<FileData> {
        Vec::new()
    }
}

impl HasFormData for TestCheck {
    fn value(&self) -> String {
        self.0.to_string()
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

#[derive(Clone)]
struct TestFocus;

impl HasFocusData for TestFocus {
    fn as_any(&self) -> &dyn Any {
        self
    }
}

/// A mounted element that records what the component asks of it.
#[derive(Clone)]
struct TestMounted {
    name: String,
    requests: Rc<RefCell<Vec<String>>>,
}

impl RenderedElementBacking for TestMounted {
    fn as_any(&self) -> &dyn Any {
        self
    }

    fn set_focus(&self, focus: bool) -> Pin<Box<dyn Future<Output = MountedResult<()>>>> {
        if focus {
            self.requests
                .borrow_mut()
                .push(format!("focus {}", self.name));
        }

        Box::pin(std::future::ready(Ok(())))
    }

    fn scroll_to(
        &self,
        options: ScrollToOptions,
    ) -> Pin<Box<dyn Future<Output = MountedResult<()>>>> {
        let is_nearest = matches!(options.vertical, ScrollLogicalPosition::Nearest)
            && matches!(options.horizontal, ScrollLogicalPosition::Nearest);

        assert!(is_nearest, "a seat scrolls no further than it has to");
        self.requests
            .borrow_mut()
            .push(format!("scroll {}", self.name));

        Box::pin(std::future::ready(Ok(())))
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

    fn convert_form_data(&self, event: &PlatformEventData) -> FormData {
        FormData::new(
            event
                .downcast::<TestCheck>()
                .cloned()
                .expect("a test check"),
        )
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

    fn convert_mounted_data(&self, event: &PlatformEventData) -> MountedData {
        MountedData::new(
            event
                .downcast::<TestMounted>()
                .cloned()
                .expect("a test mounted element"),
        )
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

// ---------------------------------------------------------------------------------------------
// The page: a document that runs the component's scripts
// ---------------------------------------------------------------------------------------------

/// What passes between the component and its script.
#[derive(Default)]
struct Channel {
    commands: Vec<Value>,
    events: VecDeque<Value>,
    waker: Option<Waker>,
}

/// Answers `true` to the scripting probe.
struct Probe;

impl Evaluator for Probe {
    fn send(&self, _: Value) -> Result<(), EvalError> {
        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<Value, EvalError>> {
        Poll::Pending
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<Value, EvalError>> {
        Poll::Ready(Ok(Value::Bool(true)))
    }
}

/// Stands in for the script of a seat map.
struct SeatMapScript(Rc<RefCell<Channel>>);

impl Evaluator for SeatMapScript {
    fn send(&self, value: Value) -> Result<(), EvalError> {
        self.0.borrow_mut().commands.push(value);

        Ok(())
    }

    fn poll_recv(&mut self, context: &mut Context<'_>) -> Poll<Result<Value, EvalError>> {
        let mut channel = self.0.borrow_mut();

        if let Some(event) = channel.events.pop_front() {
            return Poll::Ready(Ok(event));
        }

        channel.waker = Some(context.waker().clone());

        Poll::Pending
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<Value, EvalError>> {
        Poll::Pending
    }
}

struct TestDocument {
    channel: Rc<RefCell<Channel>>,
    owner: Owner<UnsyncStorage>,
}

impl Document for TestDocument {
    fn eval(&self, script: String) -> Eval {
        let evaluator: Box<dyn Evaluator> = if script.contains("data-ui-seat-map") {
            Box::new(SeatMapScript(Rc::clone(&self.channel)))
        } else {
            Box::new(Probe)
        };

        Eval::new(self.owner.insert(evaluator))
    }
}

// ---------------------------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------------------------

thread_local! {
    static CHANGES: RefCell<Vec<(Vec<String>, SeatToggleResult)>> = const { RefCell::new(Vec::new()) };
}

fn record(change: SeatMapChange) {
    CHANGES.with(|changes| changes.borrow_mut().push((change.value, change.result)));
}

/// The changes reported since the last call, as `ids: result`.
fn take_changes() -> Vec<String> {
    CHANGES
        .with(|changes| std::mem::take(&mut *changes.borrow_mut()))
        .into_iter()
        .map(|(value, result)| format!("{}: {result:?}", value.join(" ")))
        .collect()
}

struct Harness {
    dom: VirtualDom,
    listeners: Vec<(String, ElementId)>,
    seats: Vec<(String, ElementId)>,
}

impl Harness {
    /// A map on Dioxus Native.
    fn native(app: fn() -> Element) -> Self {
        let mut harness = Self::rebuild(VirtualDom::new(app));

        harness.settle();
        // The first probe answers after the first render, so the seats are new.
        harness.find_seats();
        harness
    }

    fn rebuild(mut dom: VirtualDom) -> Self {
        dioxus::html::set_event_converter(Box::new(TestConverter));
        take_changes();

        let mutations = dom.rebuild_to_vec();
        let mut harness = Self {
            dom,
            listeners: Vec::new(),
            seats: Vec::new(),
        };

        harness.record(mutations.edits);
        harness
    }

    fn record(&mut self, edits: Vec<Mutation>) {
        for edit in edits {
            if let Mutation::NewEventListener { name, id } = edit {
                self.listeners.push((name, id));
            }
        }
    }

    /// Runs effects and re-renders until nothing is left to do.
    fn settle(&mut self) {
        for _ in 0..16 {
            let mutations = self.dom.render_immediate_to_vec();

            self.record(mutations.edits);
        }
    }

    fn listeners(&self, name: &str) -> Vec<ElementId> {
        self.listeners
            .iter()
            .filter(|(listener, _)| listener == name)
            .map(|(_, id)| *id)
            .collect()
    }

    /// Pairs the seats in the markup with the newest elements that listen for keys, in order.
    fn find_seats(&mut self) {
        let ids: Vec<String> = self.places("data-seat").into_iter().flatten().collect();
        let elements = self.listeners("keydown");

        self.seats = ids
            .into_iter()
            .rev()
            .zip(elements.into_iter().rev())
            .collect();
    }

    fn seat(&self, id: &str) -> ElementId {
        self.seats
            .iter()
            .find(|(seat, _)| seat == id)
            .map_or_else(|| panic!("no seat {id}"), |(_, element)| *element)
    }

    /// Dispatches an event and returns whether a handler prevented the default action.
    fn fire(&mut self, name: &str, element: ElementId, data: Box<dyn Any>) -> bool {
        let data: Rc<dyn Any> = Rc::new(PlatformEventData::new(data));
        let event = Event::new(data, true);

        self.dom
            .runtime()
            .handle_event(name, event.clone(), element);
        self.settle();

        !event.default_action_enabled()
    }

    /// Clicks the nth button of the app around the map.
    fn click_button(&mut self, nth: usize) {
        let button = self.listeners("click")[nth];

        self.fire("click", button, Box::new(TestMouse));
    }

    fn key(&mut self, id: &str, key: Key) -> bool {
        self.fire("keydown", self.seat(id), Box::new(TestKey::plain(key)))
    }

    fn html(&self) -> String {
        dioxus_ssr::render(&self.dom)
    }

    /// This attribute of every `label` or `span` that is a seat in the plan.
    fn places(&self, key: &str) -> Vec<Option<String>> {
        let html = self.html();

        ["label", "span"]
            .iter()
            .flat_map(|tag| opening_tags(&html, tag))
            .filter(|attributes| attribute(attributes, "data-seat").is_some())
            .map(|attributes| attribute(&attributes, key))
            .collect()
    }

    /// Ids of the seats whose control has this attribute, or this value of it.
    fn controls(&self, tag: &str, key: &str, value: Option<&str>) -> String {
        let ids = self.places("data-seat");
        let controls: Vec<_> = opening_tags(&self.html(), tag)
            .into_iter()
            .filter(|attributes| {
                attribute(attributes, "class").as_deref() == Some("ui-seat-map__input")
            })
            .collect();

        assert_eq!(ids.len(), controls.len());

        ids.into_iter()
            .flatten()
            .zip(controls)
            .filter(|(_, attributes)| {
                attribute(attributes, key)
                    .is_some_and(|actual| value.is_none_or(|value| actual == value))
            })
            .map(|(id, _)| id)
            .collect::<Vec<_>>()
            .join(" ")
    }

    fn summary(&self) -> String {
        let html = self.html();
        let start = html.find("<output").expect("a summary");
        let text = &html[start..];
        let (_, text) = text.split_once('>').expect("an open tag");

        text.split_once('<')
            .map_or(text, |(text, _)| text)
            .to_string()
    }
}

/// A map in a browser or webview, which keeps track of the focus.
struct Page {
    channel: Rc<RefCell<Channel>>,
    focused: Option<String>,
    harness: Harness,
    requests: Rc<RefCell<Vec<String>>>,
}

impl Page {
    fn new(app: fn() -> Element) -> Self {
        let channel = Rc::new(RefCell::new(Channel::default()));
        let dom = VirtualDom::new(app);
        let document = Rc::clone(&channel);

        dom.provide_root_context(Rc::new(TestDocument {
            channel: document,
            owner: UnsyncStorage::owner(),
        }) as Rc<dyn Document>);

        let mut page = Self {
            channel,
            focused: None,
            harness: Harness::rebuild(dom),
            requests: Rc::default(),
        };

        page.harness.find_seats();

        for element in page.harness.listeners("mounted") {
            let name = page
                .harness
                .seats
                .iter()
                .find(|(_, seat)| *seat == element)
                .map_or_else(|| "plan".to_string(), |(id, _)| id.clone());
            let mounted = TestMounted {
                name,
                requests: Rc::clone(&page.requests),
            };
            let data: Rc<dyn Any> = Rc::new(PlatformEventData::new(Box::new(mounted)));

            page.harness
                .dom
                .runtime()
                .handle_event("mounted", Event::new(data, false), element);
        }

        page.harness.settle();
        page
    }

    fn focus(&mut self, id: &str) {
        if let Some(previous) = self.focused.take() {
            let element = self.harness.seat(&previous);

            self.harness.fire("blur", element, Box::new(TestFocus));
        }

        let element = self.harness.seat(id);

        self.harness.fire("focus", element, Box::new(TestFocus));
        self.focused = Some(id.to_string());
    }

    /// Presses a key on the focused seat, follows the focus and returns whether the page keeps the
    /// key from its default action.
    fn press_event(&mut self, event: TestKey) -> bool {
        let id = self.focused.clone().expect("a focused seat");
        let element = self.harness.seat(&id);
        let prevented = self.harness.fire("keydown", element, Box::new(event));
        let requests = std::mem::take(&mut *self.requests.borrow_mut());

        if let Some(next) = requests
            .first()
            .and_then(|text| text.strip_prefix("focus "))
        {
            // The seat also has to be in view as a whole.
            assert_eq!(
                requests,
                [format!("focus {next}"), format!("scroll {next}")]
            );
            self.focus(next);
        } else {
            assert!(requests.is_empty(), "{requests:?}");
        }

        prevented
    }

    fn press(&mut self, key: Key) -> String {
        assert!(self.press_event(TestKey::plain(key)));

        self.focused.clone().unwrap_or_default()
    }

    /// Clicks a seat's checkbox, which first changes in the browser.
    fn choose(&mut self, id: &str) {
        let checked = !self.chosen().split(' ').any(|seat| seat == id);
        let element = self.harness.seat(id);

        self.harness
            .fire("input", element, Box::new(TestCheck(checked)));
    }

    fn chosen(&self) -> String {
        self.harness.controls("input", "checked", None)
    }

    fn tab_stop(&self) -> String {
        self.harness.controls("input", "tabindex", Some("0"))
    }

    /// Reports something from the page.
    fn report(&mut self, event: Value) {
        let waker = {
            let mut channel = self.channel.borrow_mut();

            channel.events.push_back(event);
            channel.waker.take()
        };

        waker.expect("a listening component").wake();
        self.harness.settle();
    }

    fn take_commands(&self) -> Vec<Value> {
        std::mem::take(&mut self.channel.borrow_mut().commands)
    }
}

fn space() -> Key {
    Key::Character(" ".to_string())
}

fn cabin(change: impl FnOnce(SeatRowsOptions) -> SeatRowsOptions) -> Vec<SeatRow> {
    create_seat_rows(&change(SeatRowsOptions::new("ABC DEF", 3)))
}

// ---------------------------------------------------------------------------------------------
// Selection
// ---------------------------------------------------------------------------------------------

#[test]
fn chooses_seats_and_reports_them_in_map_order() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap { label: "Seats", on_value_change: record, rows: cabin(|options| options.with_taken(["1B"])) }
        }
    });

    page.choose("2A");
    page.choose("1C");
    assert_eq!(page.chosen(), "1C 2A");
    assert_eq!(page.harness.summary(), "2 selected: 1C, 2A");

    page.choose("2A");
    assert_eq!(page.chosen(), "1C");
    assert_eq!(take_changes(), ["2A: Added", "1C 2A: Added", "1C: Removed"]);
}

#[test]
fn a_maximum_of_one_replaces_the_seat() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap { default_value: vec!["1A".into()], label: "Seats", max: 1, on_value_change: record, rows: cabin(|options| options) }
        }
    });

    page.choose("3F");
    assert_eq!(page.chosen(), "3F");
    page.choose("3F");
    assert_eq!(page.chosen(), "");
    assert_eq!(take_changes(), ["3F: Replaced", ": Removed"]);
}

#[test]
fn refuses_a_seat_past_the_maximum_and_announces_it_every_time() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap {
                default_value: vec!["1A".into(), "1B".into()],
                label: "Seats",
                max: 2,
                on_value_change: record,
                rows: cabin(|options| options),
            }
        }
    });

    page.choose("1C");
    assert_eq!(page.chosen(), "1A 1B");
    assert_eq!(page.harness.summary(), "You can choose up to 2");

    page.choose("1C");
    assert_eq!(page.chosen(), "1A 1B");
    assert_eq!(page.harness.summary(), "You can choose up to 2\u{a0}");

    page.choose("1C");
    assert_eq!(page.harness.summary(), "You can choose up to 2");

    page.choose("1A");
    assert_eq!(page.harness.summary(), "1 selected: 1B");
    assert_eq!(
        take_changes(),
        ["1A 1B: Full", "1A 1B: Full", "1A 1B: Full", "1B: Removed"]
    );
}

#[test]
fn a_maximum_of_zero_allows_no_seat() {
    let mut page = Page::new(|| {
        rsx! { SeatMap { label: "Seats", max: 0, plan: "oo" } }
    });

    page.choose("A1");
    assert_eq!(page.chosen(), "");
    assert_eq!(page.harness.summary(), "You can choose up to 0");
}

#[test]
fn a_controlled_map_leaves_the_selection_to_the_app() {
    fn app() -> Element {
        let mut value = use_signal(|| vec!["1A".to_string()]);

        rsx! {
            SeatMap { label: "Seats", on_value_change: record, rows: cabin(|options| options), value: value() }
            button { onclick: move |_| value.set(vec!["1B".to_string(), "2C".to_string()]) }
        }
    }

    let mut page = Page::new(app);

    page.choose("1B");
    assert_eq!(page.chosen(), "1A");
    assert_eq!(take_changes(), ["1A 1B: Added"]);

    page.harness.click_button(0);
    assert_eq!(page.chosen(), "1B 2C");
    assert_eq!(page.harness.summary(), "2 selected: 1B, 2C");
    assert_eq!(take_changes(), [""; 0]);
}

// ---------------------------------------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------------------------------------

#[test]
fn has_one_tab_stop_that_follows_the_focus() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap { default_value: vec!["2B".into()], label: "Seats", rows: cabin(|options| options.with_taken(["1A"])) }
        }
    });

    assert_eq!(page.tab_stop(), "2B");
    page.focus("3C");
    assert_eq!(page.tab_stop(), "3C");
    page.choose("1D");
    assert_eq!(page.tab_stop(), "1D");
}

#[test]
fn arrows_cross_the_aisle_and_pass_seats_that_are_not_free() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap { label: "Seats", layout: SeatMapLayout::Cabin, rows: cabin(|options| options.with_taken(["1D", "2C"])) }
        }
    });

    page.focus("1C");
    assert_eq!(page.press(Key::ArrowRight), "1E");
    assert_eq!(page.press(Key::ArrowLeft), "1C");
    // 2B is as close as the aisle allows, and the next press comes back to the column.
    assert_eq!(page.press(Key::ArrowDown), "2B");
    assert_eq!(page.press(Key::ArrowDown), "3C");
    assert_eq!(page.press(Key::ArrowDown), "3C");
    assert_eq!(page.chosen(), "");
}

#[test]
fn arrows_come_back_to_their_column_after_a_sparse_row() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap {
                label: "Seats",
                rows: cabin(|options| options.with_taken(["2A", "2B", "2C", "2D", "2E"])),
            }
        }
    });

    page.focus("1A");
    assert_eq!(page.press(Key::ArrowDown), "2F");
    assert_eq!(page.press(Key::ArrowDown), "3A");
    // A press to the side starts a new column.
    assert_eq!(page.press(Key::ArrowRight), "3B");
    assert_eq!(page.press(Key::ArrowUp), "2F");
    assert_eq!(page.press(Key::ArrowUp), "1B");
}

#[test]
fn home_and_end_go_to_the_ends_of_the_row() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap { label: "Seats", rows: cabin(|options| options.with_held(["2A"]).with_taken(["2F"])) }
        }
    });

    page.focus("2C");
    assert_eq!(page.press(Key::End), "2E");
    assert_eq!(page.press(Key::Home), "2B");
}

#[test]
fn leaves_other_keys_and_shortcuts_to_the_browser() {
    let mut page = Page::new(|| {
        rsx! { SeatMap { label: "Seats", rows: cabin(|options| options) } }
    });
    let with = |key: Key, modifiers: Modifiers| TestKey {
        modifiers,
        ..TestKey::plain(key)
    };

    page.focus("2B");

    for event in [
        TestKey::plain(space()),
        TestKey::plain(Key::Tab),
        with(Key::ArrowRight, Modifiers::CONTROL),
        with(Key::ArrowRight, Modifiers::SHIFT),
        with(Key::End, Modifiers::META),
        TestKey {
            composing: true,
            ..TestKey::plain(Key::ArrowRight)
        },
    ] {
        assert!(!page.press_event(event));
        assert_eq!(page.focused.as_deref(), Some("2B"));
    }
}

// ---------------------------------------------------------------------------------------------
// Seats that change
// ---------------------------------------------------------------------------------------------

/// Seats that are taken one press after the other.
#[component]
fn Live() -> Element {
    let mut taken = use_signal(|| vec!["1B".to_string()]);

    rsx! {
        SeatMap {
            default_value: vec!["1C".into()],
            label: "Seats",
            on_value_change: record,
            rows: cabin(|options| options.with_taken(taken())),
        }
        button { onclick: move |_| taken.write().push("1C".to_string()) }
        button {
            onclick: move |_| {
                taken.set(cabin(|options| options).iter().flat_map(|row| row.seats.iter().flatten().map(|seat| seat.id.clone())).collect());
            },
        }
    }
}

#[test]
fn a_taken_seat_leaves_the_selection_and_gives_its_focus_to_the_closest_free_one() {
    let mut page = Page::new(|| rsx! { Live {} });

    page.focus("1C");
    page.take_commands();
    page.harness.click_button(0);

    // 1B is taken, 2C is one row away and 1D is across the aisle.
    assert_eq!(page.take_commands(), [json!(["focus", "2C"])]);
    assert_eq!(page.chosen(), "");
    assert_eq!(page.harness.summary(), "No seats selected");
    assert_eq!(take_changes(), [""; 0]);

    page.focus("2C");
    assert_eq!(page.tab_stop(), "2C");

    // With no seat left, the plan takes the focus.
    page.harness.click_button(1);
    assert_eq!(page.take_commands(), [json!(["focus", null])]);
    assert_eq!(page.tab_stop(), "");
}

#[test]
fn a_taken_seat_without_the_focus_moves_only_the_tab_stop() {
    let mut page = Page::new(|| rsx! { Live {} });

    page.take_commands();
    assert_eq!(page.tab_stop(), "1C");
    page.harness.click_button(0);
    assert_eq!(page.take_commands(), Vec::<Value>::new());
    assert_eq!(page.tab_stop(), "1A");
}

#[test]
fn a_disabled_map_gives_the_focus_to_the_plan_and_keeps_the_selection() {
    fn app() -> Element {
        let mut disabled = use_signal(|| false);

        rsx! {
            SeatMap { default_value: vec!["A1".into()], disabled: disabled(), label: "Seats", plan: "oo" }
            button { onclick: move |_| disabled.set(true) }
        }
    }

    let mut page = Page::new(app);

    page.focus("A1");
    page.take_commands();
    page.harness.click_button(0);
    assert_eq!(page.take_commands(), [json!(["focus", null])]);
    assert_eq!(page.chosen(), "A1");
}

// ---------------------------------------------------------------------------------------------
// Forms
// ---------------------------------------------------------------------------------------------

#[test]
fn a_form_reset_returns_to_the_default_selection_without_a_report() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap { default_value: vec!["1A".into()], label: "Seats", name: "seat", on_value_change: record, rows: cabin(|options| options) }
        }
    });

    page.choose("1A");
    page.choose("2B");
    take_changes();
    page.take_commands();
    page.report(json!(["reset", []]));

    assert_eq!(page.chosen(), "1A");
    assert_eq!(page.harness.summary(), "1 selected: 1A");
    assert_eq!(take_changes(), [""; 0]);
    // The browser also restored the checks of the first render.
    assert_eq!(page.take_commands(), [json!(["checks", ["1A"]])]);
}

#[test]
fn a_form_reset_keeps_a_controlled_selection() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap {
                default_value: vec!["1A".into()],
                label: "Seats",
                on_value_change: record,
                rows: cabin(|options| options),
                value: vec!["2B".to_string()],
            }
        }
    });

    page.take_commands();
    page.report(json!(["reset", []]));
    assert_eq!(page.chosen(), "2B");
    assert_eq!(page.take_commands(), [json!(["checks", ["2B"]])]);
    assert_eq!(take_changes(), [""; 0]);
}

#[test]
fn takes_over_seats_chosen_before_the_page_was_live() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap {
                default_value: vec!["1A".into(), "1B".into()],
                label: "Seats",
                max: 2,
                on_value_change: record,
                rows: cabin(|options| options),
            }
        }
    });

    page.take_commands();
    // 1A was unchecked, and of the three new seats only one fits.
    page.report(json!([
        "early",
        [["1A", false], ["1C", true], ["2A", true], ["9Z", true]]
    ]));

    assert_eq!(page.chosen(), "1B 1C");
    assert_eq!(page.take_commands(), [json!(["checks", ["1B", "1C"]])]);
    assert_eq!(take_changes(), ["1B 1C: Full"]);
}

#[test]
fn a_required_map_asks_for_a_seat_while_none_is_chosen() {
    let mut page = Page::new(|| {
        rsx! {
            SeatMap { label: "Seats", labels: SeatMapLabels { required: Some("Elige un asiento".into()), ..SeatMapLabels::default() }, plan: "xoo", required: true }
        }
    });
    let requirement = |page: &Page| {
        page.take_commands()
            .into_iter()
            .rfind(|command| command[0] == "require")
    };

    assert_eq!(
        requirement(&page),
        Some(json!(["require", ["A2", "Elige un asiento"]]))
    );
    page.choose("A3");
    assert_eq!(requirement(&page), Some(json!(["require", null])));
    page.choose("A3");
    assert_eq!(
        requirement(&page),
        Some(json!(["require", ["A2", "Elige un asiento"]]))
    );
}

#[test]
fn each_seat_submits_its_id_from_the_server_markup() {
    let html = dioxus_ssr::render_element(rsx! {
        SeatMap { default_value: vec!["A1".into()], form: "booking", label: "Seats", name: "seat", plan: "oxo" }
    });
    let inputs = opening_tags(&html, "input");

    assert_eq!(inputs.len(), 3);

    for (input, id) in inputs.iter().zip(["A1", "A2", "A3"]) {
        assert_eq!(attribute(input, "type").as_deref(), Some("checkbox"));
        assert_eq!(attribute(input, "name").as_deref(), Some("seat"));
        assert_eq!(attribute(input, "form").as_deref(), Some("booking"));
        assert_eq!(attribute(input, "value").as_deref(), Some(id));
        assert_eq!(attribute(input, "checked").is_some(), id == "A1");
        assert_eq!(attribute(input, "disabled").is_some(), id == "A2");
        // Without script every seat stays reachable with Tab.
        assert_eq!(attribute(input, "tabindex"), None);
    }
}

#[test]
fn never_panics_on_hostile_input() {
    let plan = "o{seat}<b>\u{1f3ad}\n".repeat(20_000);
    let html = dioxus_ssr::render_element(rsx! {
        SeatMap { label: "\u{1f3ad}", max: usize::MAX, plan, required: true, value: vec!["\0".repeat(1000); 1000] }
        SeatMap { capacity: SeatCapacity::new(usize::MAX).with_taken(usize::MAX).with_rows(usize::MAX), label: "", stage: "" }
        SeatMap { label: "Empty", rows: Vec::new() }
    });

    assert!(html.contains("No seats selected"));
}

// ---------------------------------------------------------------------------------------------
// Dioxus Native
// ---------------------------------------------------------------------------------------------

/// Ids of the values that a Dioxus Native form would submit.
fn hidden_values(harness: &Harness) -> String {
    opening_tags(&harness.html(), "input")
        .iter()
        .filter(|attributes| {
            attribute(attributes, "type").as_deref() == Some("hidden")
                && attribute(attributes, "name").as_deref() == Some("seat")
        })
        .filter_map(|attributes| attribute(attributes, "value"))
        .collect::<Vec<_>>()
        .join(" ")
}

/// The seat with the drawn focus ring.
fn ringed(harness: &Harness) -> String {
    let html = harness.html();

    html.split("data-seat=\"")
        .skip(1)
        .filter(|seat| seat.contains("outline:2px"))
        .filter_map(|seat| seat.split('"').next())
        .collect::<Vec<_>>()
        .join(" ")
}

#[test]
fn dioxus_native_draws_its_checkboxes_and_submits_hidden_inputs() {
    let mut harness = Harness::native(|| {
        rsx! {
            SeatMap { label: "Seats", max: 2, name: "seat", on_value_change: record, rows: cabin(|options| options.with_taken(["1A"])) }
        }
    });
    let html = harness.html();
    let checked = |harness: &Harness| harness.controls("button", "aria-checked", Some("true"));

    assert!(!html.contains("type=\"checkbox\""), "{html}");
    assert_eq!(harness.controls("button", "disabled", None), "1A");

    let click = |harness: &mut Harness, id: &str| {
        let seat = harness.seat(id);

        harness.fire("click", seat, Box::new(TestMouse));
    };

    click(&mut harness, "2C");
    click(&mut harness, "1B");
    assert_eq!(checked(&harness), "1B 2C");
    assert_eq!(hidden_values(&harness), "1B 2C");

    click(&mut harness, "3A");
    assert_eq!(checked(&harness), "1B 2C");
    assert_eq!(harness.summary(), "You can choose up to 2");

    click(&mut harness, "2C");
    assert_eq!(hidden_values(&harness), "1B");
    assert_eq!(
        take_changes(),
        ["2C: Added", "1B 2C: Added", "1B 2C: Full", "1B: Removed"]
    );
}

#[test]
fn dioxus_native_moves_a_drawn_ring_with_the_arrow_keys() {
    let mut harness = Harness::native(|| {
        rsx! {
            SeatMap { label: "Seats", layout: SeatMapLayout::Cabin, name: "seat", rows: cabin(|options| options.with_taken(["1A", "1D"])) }
        }
    });
    let press_up = |harness: &mut Harness, key: Key| {
        let seat = harness.seat("1B");

        harness.fire("keyup", seat, Box::new(TestKey::plain(key)));
    };

    assert_eq!(harness.controls("button", "tabindex", Some("0")), "1B");
    assert_eq!(ringed(&harness), "");

    // Tab moves the focus before it is released, so the first free seat gets the key up. All keys
    // then arrive there, because no script can move the focus.
    press_up(&mut harness, Key::Tab);
    assert_eq!(ringed(&harness), "1B");
    assert!(harness.key("1B", Key::ArrowRight));
    assert!(harness.key("1B", Key::ArrowRight));
    assert_eq!(ringed(&harness), "1E");
    assert!(harness.key("1B", Key::ArrowDown));
    assert_eq!(ringed(&harness), "2E");
    assert!(harness.key("1B", Key::Home));
    assert_eq!(ringed(&harness), "2A");

    press_up(&mut harness, space());
    assert_eq!(hidden_values(&harness), "2A");
    press_up(&mut harness, Key::Enter);
    assert_eq!(hidden_values(&harness), "");
    assert_eq!(harness.controls("button", "tabindex", Some("0")), "1B");

    harness.key("1B", Key::Tab);
    assert_eq!(ringed(&harness), "");
}

#[test]
fn dioxus_native_draws_a_plan_without_the_css_it_lacks() {
    let harness = Harness::native(|| {
        rsx! {
            SeatMap { capacity: SeatCapacity::new(10).with_taken(4), label: "Hall", layout: SeatMapLayout::Arc }
        }
    });
    let html = harness.html();

    assert!(
        html.contains("--_ui-seat-size:var(--_ui-seat-size-min)"),
        "{html}"
    );
    assert!(html.contains("4 of 10 taken"), "{html}");
}
