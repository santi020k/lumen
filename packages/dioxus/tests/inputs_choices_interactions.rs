//! Interactions of the choice components, driven through a headless `VirtualDom`.
//!
//! The harness records every event listener the components create, dispatches synthetic click and
//! key events to them with a minimal `HtmlEventConverter`, and reads the resulting markup with SSR.
//! Focus never moves here (there is no renderer to mount elements), which is exactly the Dioxus
//! Native situation that the keyboard handling must cope with.

// cspell:words keyup mousedown mousemove mouseup

mod support;

use std::any::Any;
use std::cell::RefCell;
use std::future::{Future, poll_fn};
use std::pin::Pin;
use std::rc::Rc;
use std::task::{Poll, Waker};

use dioxus::core::{ElementId, Event, Mutation, Mutations, VirtualDom};
use dioxus::html::geometry::{
    ClientPoint, ElementPoint, PagePoint, PixelsRect, PixelsSize, ScreenPoint, euclid::Point2D,
};
use dioxus::html::input_data::{MouseButton, MouseButtonSet};
use dioxus::html::point_interaction::{
    InteractionElementOffset, InteractionLocation, ModifiersInteraction, PointerInteraction,
};
use dioxus::html::{
    AnimationData, CancelData, ClipboardData, Code, CompositionData, DragData, FocusData, FormData,
    HasFocusData, HasKeyboardData, HasMouseData, HtmlEventConverter, ImageData, KeyboardData,
    Location, MediaData, Modifiers, MountedData, MountedResult, MouseData, PlatformEventData,
    PointerData, RenderedElementBacking, ResizeData, ScrollData, SelectionData, ToggleData,
    TouchData, TransitionData, VisibleData, WheelData, set_event_converter,
};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

// ---------------------------------------------------------------------------------------------
// Synthetic events
// ---------------------------------------------------------------------------------------------

#[derive(Clone)]
struct TestPointer(f64);

impl InteractionLocation for TestPointer {
    fn client_coordinates(&self) -> ClientPoint {
        ClientPoint::new(0.0, self.0)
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

#[derive(Clone)]
struct TestFocus;

impl HasFocusData for TestFocus {
    fn as_any(&self) -> &dyn Any {
        self
    }
}

#[derive(Default)]
struct PendingRect {
    rect: Option<PixelsRect>,
    waker: Option<Waker>,
}

/// A renderer measurement whose completion is controlled by the test, without timers.
#[derive(Clone, Default)]
struct TestMounted(Rc<RefCell<PendingRect>>);

impl TestMounted {
    fn resolve(&self, midpoint: f64) {
        let waker = {
            let mut pending = self.0.borrow_mut();
            pending.rect = Some(PixelsRect::new(
                Point2D::new(0.0, midpoint - 10.0),
                PixelsSize::new(200.0, 20.0),
            ));
            pending.waker.take()
        };

        if let Some(waker) = waker {
            waker.wake();
        }
    }
}

impl RenderedElementBacking for TestMounted {
    fn as_any(&self) -> &dyn Any {
        self
    }

    fn get_client_rect(&self) -> Pin<Box<dyn Future<Output = MountedResult<PixelsRect>>>> {
        let state = self.0.clone();

        Box::pin(poll_fn(move |context| {
            let mut pending = state.borrow_mut();

            if let Some(rect) = pending.rect {
                Poll::Ready(Ok(rect))
            } else {
                pending.waker = Some(context.waker().clone());
                Poll::Pending
            }
        }))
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
        TestFocus.into()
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

    fn convert_mounted_data(&self, event: &PlatformEventData) -> MountedData {
        event
            .downcast::<TestMounted>()
            .cloned()
            .expect("mounted events carry a TestMounted")
            .into()
    }

    fn convert_mouse_data(&self, event: &PlatformEventData) -> MouseData {
        event
            .downcast::<TestPointer>()
            .cloned()
            .expect("mouse events carry a TestPointer")
            .into()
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

fn space() -> Key {
    Key::Character(" ".to_string())
}

// ---------------------------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------------------------

thread_local! {
    static LOG: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
}

fn log(entry: impl Into<String>) {
    LOG.with(|log| log.borrow_mut().push(entry.into()));
}

fn take_log() -> Vec<String> {
    LOG.with(|log| std::mem::take(&mut *log.borrow_mut()))
}

/// Asserts that no handler reported anything since the last check.
#[track_caller]
fn assert_quiet(reason: &str) {
    assert_eq!(take_log(), Vec::<String>::new(), "{reason}");
}

struct Harness {
    dom: VirtualDom,
    listeners: Vec<(String, ElementId)>,
}

impl Harness {
    fn new(app: fn() -> Element) -> Self {
        set_event_converter(Box::new(TestConverter));
        take_log();

        let mut dom = VirtualDom::new(app);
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

    /// Runs effects and re-renders until nothing is dirty.
    fn settle(&mut self) {
        for _ in 0..8 {
            let mut mutations = Mutations::default();
            self.dom.render_immediate(&mut mutations);
            self.record(mutations);
        }
    }

    /// The element of the `index`-th listener named `name`, in creation order.
    fn target(&self, name: &str, index: usize) -> ElementId {
        self.listeners
            .iter()
            .filter(|(listener, _)| listener == name)
            .nth(index)
            .map_or_else(|| panic!("no {name} listener #{index}"), |(_, id)| *id)
    }

    /// Dispatches an event and returns whether a handler prevented the default action.
    fn dispatch(&mut self, name: &str, index: usize, data: Box<dyn Any>) -> bool {
        let target = self.target(name, index);
        let event: Event<dyn Any> = Event::new(Rc::new(PlatformEventData::new(data)), true);
        self.dom.runtime().handle_event(name, event.clone(), target);
        self.settle();
        !event.default_action_enabled()
    }

    fn click(&mut self, index: usize) -> bool {
        self.dispatch("click", index, Box::new(TestPointer(0.0)))
    }

    fn key_down(&mut self, index: usize, key: Key) -> bool {
        self.dispatch("keydown", index, Box::new(TestKey(key)))
    }

    fn key_up(&mut self, index: usize, key: Key) -> bool {
        self.dispatch("keyup", index, Box::new(TestKey(key)))
    }

    fn html(&self) -> String {
        dioxus_ssr::render(&self.dom)
    }

    /// The `aria-checked` value of the control whose `value` attribute is `value`.
    fn checked(&self, value: &str) -> String {
        let html = self.html();
        let marker = format!("value=\"{value}\"");
        let tag = html
            .split('<')
            .find(|tag| tag.starts_with("button") && tag.contains(&marker))
            .unwrap_or_else(|| panic!("no control with {marker} in {html}"));
        let start = tag
            .find("aria-checked=\"")
            .expect("controls carry aria-checked")
            + 14;
        tag[start..]
            .split('"')
            .next()
            .unwrap_or_default()
            .to_string()
    }

    /// The `tabindex` of the control whose `value` attribute is `value`.
    fn tab_index(&self, value: &str) -> Option<String> {
        let html = self.html();
        let marker = format!("value=\"{value}\"");
        let tag = html
            .split('<')
            .find(|tag| tag.starts_with("button") && tag.contains(&marker))?
            .to_string();
        let start = tag.find("tabindex=\"")? + 10;
        tag[start..].split('"').next().map(str::to_string)
    }
}

// ---------------------------------------------------------------------------------------------
// Segmented
// ---------------------------------------------------------------------------------------------

fn segmented_options() -> Vec<SelectOption> {
    vec![
        SelectOption::new("day", "Day"),
        SelectOption::new("week", "Week"),
        SelectOption::new("month", "Month").disabled(true),
        SelectOption::new("year", "Year"),
    ]
}

fn segmented_uncontrolled() -> Element {
    rsx! {
        Segmented {
            aria_label: "Range",
            default_value: "week",
            options: segmented_options(),
            on_value_change: move |value: String| log(format!("change:{value}")),
        }
    }
}

#[test]
fn segmented_click_selects_reports_and_submits_the_option() {
    let mut harness = Harness::new(segmented_uncontrolled);

    assert!(harness.click(3));

    assert_eq!(take_log(), ["change:year"]);
    assert_eq!(harness.checked("year"), "true");
    assert_eq!(harness.checked("week"), "false");
    assert_eq!(harness.tab_index("year").as_deref(), Some("0"));
    assert_eq!(harness.tab_index("week").as_deref(), Some("-1"));
    assert!(
        harness
            .html()
            .contains("<input type=\"hidden\" name=\"segmented\" value=\"year\"/>")
    );

    // Selecting the current option again reports nothing.
    harness.click(3);
    assert_quiet("nothing changed");
}

#[test]
fn segmented_ignores_disabled_options() {
    let mut harness = Harness::new(segmented_uncontrolled);

    harness.click(2);

    assert_quiet("nothing changed");
    assert_eq!(harness.checked("week"), "true");
    assert_eq!(harness.checked("month"), "false");
}

#[test]
fn segmented_arrow_keys_wrap_skip_disabled_and_continue_without_focus_moving() {
    let mut harness = Harness::new(segmented_uncontrolled);

    // Focus stays on "week" (index 1) throughout, as on Dioxus Native. Handled arrows cancel
    // page scrolling.
    assert!(harness.key_down(1, Key::ArrowRight));
    assert_eq!(
        harness.checked("year"),
        "true",
        "month is disabled and skipped"
    );

    harness.key_down(1, Key::ArrowDown);
    assert_eq!(
        harness.checked("day"),
        "true",
        "the selection wraps to the start"
    );

    harness.key_down(1, Key::ArrowLeft);
    assert_eq!(
        harness.checked("year"),
        "true",
        "the selection wraps to the end"
    );

    harness.key_down(1, Key::ArrowUp);
    assert_eq!(
        harness.checked("week"),
        "true",
        "month is skipped backwards too"
    );

    assert_eq!(
        take_log(),
        ["change:year", "change:day", "change:year", "change:week"]
    );

    assert!(!harness.key_down(1, Key::Enter));
    assert!(!harness.key_down(1, Key::Character("x".to_string())));
    assert_quiet("nothing changed");
}

#[test]
fn segmented_space_selects_the_focused_option() {
    let mut harness = Harness::new(segmented_uncontrolled);

    harness.key_down(0, space());

    assert_eq!(take_log(), ["change:day"]);
    assert_eq!(harness.checked("day"), "true");
}

fn segmented_controlled_fixed() -> Element {
    rsx! {
        Segmented {
            options: segmented_options(),
            value: "day",
            on_value_change: move |value: String| log(format!("change:{value}")),
        }
    }
}

#[test]
fn controlled_segmented_reports_but_keeps_its_value() {
    let mut harness = Harness::new(segmented_controlled_fixed);

    harness.click(1);

    assert_eq!(take_log(), ["change:week"]);
    assert_eq!(harness.checked("day"), "true");
    assert_eq!(harness.checked("week"), "false");
}

fn segmented_controlled_owner() -> Element {
    let mut value = use_signal(|| "day".to_string());

    rsx! {
        Segmented {
            options: segmented_options(),
            value: value(),
            on_value_change: move |next: String| value.set(next),
        }
        output { "{value}" }
    }
}

#[test]
fn controlled_segmented_follows_its_owner() {
    let mut harness = Harness::new(segmented_controlled_owner);

    harness.click(3);

    assert_eq!(harness.checked("year"), "true");
    assert!(harness.html().contains("<output>year</output>"));
}

// ---------------------------------------------------------------------------------------------
// RadioGroup, RadioGroupItem, and RadioCard in a group
// ---------------------------------------------------------------------------------------------

fn radio_group_app() -> Element {
    rsx! {
        RadioGroup {
            default_value: "team",
            name: "plan",
            on_value_change: move |value: String| log(format!("change:{value}")),
            legend { "Plan" }
            RadioGroupItem { value: "personal", "Personal" }
            RadioGroupItem { value: "team", "Team" }
            RadioGroupItem { disabled: true, value: "org", "Organization" }
            RadioCard { label: "Enterprise", value: "enterprise" }
        }
    }
}

#[test]
fn radio_group_clicks_select_one_radio_and_submit_it() {
    let mut harness = Harness::new(radio_group_app);

    assert!(harness.click(0));

    assert_eq!(take_log(), ["change:personal"]);
    assert_eq!(harness.checked("personal"), "true");
    assert_eq!(harness.checked("team"), "false");
    assert_eq!(harness.tab_index("personal").as_deref(), Some("0"));
    assert_eq!(harness.tab_index("team").as_deref(), Some("-1"));
    assert!(
        harness
            .html()
            .contains("<input type=\"hidden\" name=\"plan\" value=\"personal\"/>")
    );

    // A radio card selects through the same group.
    harness.click(3);
    assert_eq!(take_log(), ["change:enterprise"]);
    assert_eq!(harness.checked("enterprise"), "true");
    assert_eq!(harness.checked("personal"), "false");
    assert!(harness.html().contains("data-state=\"checked\""));

    // Disabled radios ignore clicks.
    harness.click(2);
    assert_quiet("nothing changed");
    assert_eq!(harness.checked("enterprise"), "true");
}

#[test]
fn radio_group_arrow_keys_move_the_selection_like_native_radios() {
    let mut harness = Harness::new(radio_group_app);

    // Focus stays on "team" (keydown listener 1), as on Dioxus Native.
    harness.key_down(1, Key::ArrowDown);
    assert_eq!(
        harness.checked("enterprise"),
        "true",
        "the disabled radio is skipped"
    );

    harness.key_down(1, Key::ArrowRight);
    assert_eq!(harness.checked("personal"), "true", "the selection wraps");

    harness.key_down(1, Key::ArrowUp);
    assert_eq!(
        harness.checked("enterprise"),
        "true",
        "the selection wraps backwards"
    );

    harness.key_down(1, space());
    assert_eq!(
        harness.checked("enterprise"),
        "true",
        "Space keeps the current radio"
    );

    assert_eq!(
        take_log(),
        ["change:enterprise", "change:personal", "change:enterprise"]
    );
    assert!(
        harness
            .html()
            .contains("<input type=\"hidden\" name=\"plan\" value=\"enterprise\"/>")
    );
}

fn radio_group_controlled_app() -> Element {
    let mut plan = use_signal(|| "team".to_string());

    rsx! {
        button { onclick: move |_| plan.set("personal".to_string()), "Reset" }
        RadioGroup {
            value: plan(),
            on_value_change: move |value: String| log(format!("request:{value}")),
            RadioGroupItem { value: "personal", "Personal" }
            RadioGroupItem { value: "team", "Team" }
        }
    }
}

#[test]
fn controlled_radio_group_reports_requests_and_follows_its_value_prop() {
    let mut harness = Harness::new(radio_group_controlled_app);

    // Listener 0 is the app's reset button; the radios' labels follow.
    harness.click(1);
    assert_eq!(take_log(), ["request:personal"]);
    assert_eq!(
        harness.checked("team"),
        "true",
        "the app did not accept the request"
    );

    harness.click(0);
    assert_eq!(
        harness.checked("personal"),
        "true",
        "items follow the new value prop"
    );
    assert_eq!(harness.checked("team"), "false");
    assert_eq!(harness.tab_index("personal").as_deref(), Some("0"));
}

fn radio_group_disabled_app() -> Element {
    rsx! {
        RadioGroup {
            default_value: "team",
            disabled: true,
            on_value_change: move |value: String| log(format!("change:{value}")),
            RadioGroupItem { value: "personal", "Personal" }
            RadioGroupItem { value: "team", "Team" }
        }
    }
}

#[test]
fn disabled_radio_group_ignores_clicks_and_keys() {
    let mut harness = Harness::new(radio_group_disabled_app);

    harness.click(0);
    harness.key_down(1, Key::ArrowDown);

    assert_quiet("nothing changed");
    assert_eq!(harness.checked("team"), "true");
}

// ---------------------------------------------------------------------------------------------
// CheckboxCard and standalone RadioCard
// ---------------------------------------------------------------------------------------------

fn checkbox_card_app() -> Element {
    rsx! {
        CheckboxCard {
            label: "Product updates",
            name: "updates",
            value: "product",
            onchange: move |checked: bool| log(format!("change:{checked}")),
        }
    }
}

#[test]
fn checkbox_card_toggles_from_a_card_click_and_submits_while_checked() {
    let mut harness = Harness::new(checkbox_card_app);

    // The card cancels the click so a browser does not forward it to the control a second time.
    assert!(harness.click(0));
    assert_eq!(take_log(), ["change:true"]);
    assert_eq!(harness.checked("product"), "true");
    assert!(harness.html().contains("data-state=\"checked\""));
    assert!(
        harness
            .html()
            .contains("<input type=\"hidden\" name=\"updates\" value=\"product\"/>")
    );

    harness.click(0);
    assert_eq!(take_log(), ["change:false"]);
    assert_eq!(harness.checked("product"), "false");
    assert!(!harness.html().contains("<input"));
}

#[test]
fn checkbox_card_toggles_once_on_space_key_up() {
    let mut harness = Harness::new(checkbox_card_app);

    // Cancelling Space key-up stops browsers from clicking (and toggling) the button again.
    assert!(harness.key_up(0, space()));
    assert_eq!(take_log(), ["change:true"]);

    assert!(!harness.key_up(0, Key::Enter));
    assert!(!harness.key_down(0, space()));
    assert_quiet("only Space key-up toggles");
    assert_eq!(harness.checked("product"), "true");
}

fn checkbox_card_disabled_app() -> Element {
    rsx! {
        CheckboxGroup { disabled: true,
            CheckboxCard {
                label: "Security notices",
                value: "security",
                onchange: move |checked: bool| log(format!("change:{checked}")),
            }
        }
    }
}

#[test]
fn checkbox_card_in_a_disabled_group_ignores_clicks_and_keys() {
    let mut harness = Harness::new(checkbox_card_disabled_app);

    harness.click(0);
    harness.key_up(0, space());

    assert_quiet("nothing changed");
    assert_eq!(harness.checked("security"), "false");
}

fn choice_list_app() -> Element {
    let mut disabled = use_signal(|| false);

    rsx! {
        ChoiceList { disabled: disabled(), legend: "Topics",
            CheckboxCard {
                label: "Design",
                value: "design",
                onchange: move |checked: bool| {
                    log(format!("change:{checked}"));
                    disabled.set(true);
                },
            }
        }
    }
}

#[test]
fn a_choice_list_row_stops_toggling_once_the_list_is_disabled() {
    let mut harness = Harness::new(choice_list_app);

    harness.click(0);
    assert_eq!(take_log(), ["change:true"]);

    harness.click(0);
    harness.key_up(0, space());
    assert_quiet("nothing changed");
    assert_eq!(harness.checked("design"), "true");
}

fn checkbox_card_controlled_app() -> Element {
    rsx! {
        CheckboxCard {
            checked: false,
            label: "Terms",
            value: "terms",
            onchange: move |checked: bool| log(format!("change:{checked}")),
        }
    }
}

#[test]
fn controlled_checkbox_card_reports_but_keeps_its_state() {
    let mut harness = Harness::new(checkbox_card_controlled_app);

    harness.click(0);

    assert_eq!(take_log(), ["change:true"]);
    assert_eq!(harness.checked("terms"), "false");
}

fn radio_card_app() -> Element {
    rsx! {
        RadioCard {
            label: "Personal",
            name: "plan",
            value: "personal",
            onchange: move |checked: bool| log(format!("change:{checked}")),
        }
    }
}

#[test]
fn standalone_radio_card_selects_once_and_stays_selected() {
    let mut harness = Harness::new(radio_card_app);

    harness.click(0);
    harness.click(0);
    harness.key_down(0, space());

    assert_eq!(take_log(), ["change:true"]);
    assert_eq!(harness.checked("personal"), "true");
    assert!(
        harness
            .html()
            .contains("<input type=\"hidden\" name=\"plan\" value=\"personal\"/>")
    );
}

#[test]
fn standalone_radio_card_selects_on_space() {
    let mut harness = Harness::new(radio_card_app);

    harness.key_down(0, space());

    assert_eq!(take_log(), ["change:true"]);
    assert_eq!(harness.checked("personal"), "true");
}

// ---------------------------------------------------------------------------------------------
// CheckboxGroupItem
// ---------------------------------------------------------------------------------------------

fn checkbox_group_app() -> Element {
    rsx! {
        CheckboxGroup { legend: "Notifications",
            CheckboxGroupItem {
                name: "alerts",
                value: "product",
                onchange: move |checked: bool| log(format!("product:{checked}")),
                "Product alerts"
            }
            CheckboxGroupItem {
                default_checked: true,
                indeterminate: true,
                value: "all",
                onchange: move |checked: bool| log(format!("all:{checked}")),
                "Select all"
            }
        }
    }
}

#[test]
fn checkbox_group_items_toggle_independently_from_row_clicks_and_space() {
    let mut harness = Harness::new(checkbox_group_app);

    harness.click(0);
    assert_eq!(take_log(), ["product:true"]);
    assert_eq!(harness.checked("product"), "true");
    assert!(
        harness
            .html()
            .contains("<input type=\"hidden\" name=\"alerts\" value=\"product\"/>")
    );

    harness.key_up(0, space());
    assert_eq!(take_log(), ["product:false"]);
    assert_eq!(harness.checked("product"), "false");
    assert!(!harness.html().contains("<input"));
}

#[test]
fn indeterminate_checkbox_group_items_report_true() {
    let mut harness = Harness::new(checkbox_group_app);

    harness.click(1);

    assert_eq!(take_log(), ["all:true"]);
    assert_eq!(
        harness.checked("all"),
        "mixed",
        "the app resolves the mixed state"
    );
}

// ---------------------------------------------------------------------------------------------
// TagGroup
// ---------------------------------------------------------------------------------------------

fn tag_group_app() -> Element {
    let mut tags = use_signal(|| vec!["astro".to_string(), "rust".to_string()]);

    rsx! {
        TagGroup {
            aria_label: "Filters",
            on_remove: move |value: String| {
                log(format!("group:{value}"));
                tags.retain(|tag| *tag != value);
            },
            for tag in tags() {
                TagGroupItem {
                    key: "{tag}",
                    on_remove: move |value: String| log(format!("item:{value}")),
                    value: tag.clone(),
                    "{tag}"
                }
            }
        }
    }
}

#[test]
fn tag_remove_button_reports_the_value_to_item_and_group() {
    let mut harness = Harness::new(tag_group_app);

    harness.click(0);

    assert_eq!(take_log(), ["item:astro", "group:astro"]);
    let html = harness.html();
    assert!(!html.contains("data-value=\"astro\""));
    assert!(html.contains("data-value=\"rust\""));
}

#[test]
fn tag_remove_button_responds_once_to_enter_and_space() {
    let mut harness = Harness::new(tag_group_app);

    // Cancelling the key stops browsers from also clicking the button.
    assert!(harness.key_down(1, Key::Enter));
    assert_eq!(take_log(), ["item:rust", "group:rust"]);

    let mut harness = Harness::new(tag_group_app);
    assert!(harness.key_up(1, space()));
    assert_eq!(take_log(), ["item:rust", "group:rust"]);

    let mut harness = Harness::new(tag_group_app);
    harness.key_down(1, space());
    harness.key_up(1, Key::Enter);
    harness.key_down(1, Key::Character("x".to_string()));
    assert_quiet("nothing changed");
}

fn reorder_photos() -> Vec<ReorderableListItem> {
    vec![
        ReorderableListItem::new("p1", "Photo 1"),
        ReorderableListItem::new("p2", "Photo 2"),
        ReorderableListItem::new("p3", "Photo 3"),
    ]
}

fn controlled_reorder_app() -> Element {
    let mut items = use_signal(reorder_photos);

    rsx! {
        button {
            onclick: move |_| items.write().push(ReorderableListItem::new("p4", "Photo 4")),
            "Append"
        }
        button { onclick: move |_| items.write().retain(|item| item.id != "p3"), "Remove" }
        button { onclick: move |_| items.write().retain(|item| item.id != "p1"), "Remove grabbed" }
        button {
            onclick: move |_| {
                items.write()[2] = ReorderableListItem::new("p4", "Photo 4");
            },
            "Replace"
        }
        button { onclick: move |_| items.write().reverse(), "Reverse" }
        button {
            onclick: move |_| {
                for item in items.write().iter_mut() {
                    item.label = format!("Updated {}", item.label);
                }
            },
            "Update labels"
        }
        ReorderableList {
            items: items(),
            label: "Photos",
            on_reorder: move |detail: ReorderableListDetail| {
                log(detail.items.iter().map(|item| format!("{}:{}", item.id, item.label)).collect::<Vec<_>>().join(","));
                items.set(detail.items);
            },
        }
    }
}

fn rendered_reorder_ids(harness: &Harness) -> Vec<String> {
    opening_tags(&harness.html(), "li")
        .iter()
        .filter_map(|attributes| attribute(attributes, "data-value"))
        .collect()
}

fn mount_reorder_rows(harness: &mut Harness) -> [TestMounted; 3] {
    let rows = std::array::from_fn(|_| TestMounted::default());

    for (index, row) in rows.iter().enumerate() {
        // Each row creates its own mounted listener, followed by the handle and two Move buttons.
        harness.dispatch("mounted", index * 4, Box::new(row.clone()));
    }

    rows
}

fn resolve_reorder_rows(harness: &mut Harness, rows: &[TestMounted; 3], midpoints: [f64; 3]) {
    for (row, midpoint) in rows.iter().zip(midpoints) {
        row.resolve(midpoint);
    }

    harness.settle();
}

#[test]
fn reordering_moves_the_existing_rows_instead_of_replacing_them() {
    let mut harness = Harness::new(controlled_reorder_app);
    let listeners = harness.listeners.len();

    // Grab p1 with its handle, move it to the end, and drop it with the same handle.
    harness.click(6);
    harness.key_down(0, Key::End);
    harness.click(6);

    assert_eq!(take_log(), ["p2:Photo 2,p3:Photo 3,p1:Photo 1"]);
    assert_eq!(rendered_reorder_ids(&harness), ["p2", "p3", "p1"]);
    assert_eq!(
        harness.listeners.len(),
        listeners,
        "keyed rows keep their elements, so a focused handle survives a move"
    );
}

#[test]
fn controlled_reorder_cancels_grabs_when_item_identities_change() {
    for (update, expected) in [
        (0, vec!["p1", "p2", "p3", "p4"]),
        (1, vec!["p1", "p2"]),
        (2, vec!["p2", "p3"]),
        (3, vec!["p1", "p2", "p4"]),
        (4, vec!["p3", "p2", "p1"]),
    ] {
        let mut harness = Harness::new(controlled_reorder_app);

        // Six refresh buttons precede the first handle; each row has a handle and two Move buttons.
        harness.click(6);
        harness.key_down(0, Key::End);
        assert_eq!(rendered_reorder_ids(&harness), ["p2", "p3", "p1"]);

        harness.click(update);

        assert_eq!(rendered_reorder_ids(&harness), expected);
        assert!(!harness.html().contains("data-state=\"grabbed\""));
        assert!(!harness.html().contains("aria-pressed=\"true\""));
        assert_quiet("a refreshed list must not receive a stale reorder");

        // The surviving p2 handle starts a fresh session using every refreshed item.
        harness.click(9);
        assert_quiet("the first click after cancellation grabs instead of dropping");
        let mut reordered = expected.clone();
        let from = reordered.iter().position(|id| *id == "p2").unwrap();
        reordered.remove(from);

        if from == 0 {
            harness.key_down(0, Key::End);
            reordered.push("p2");
        } else {
            harness.key_down(0, Key::Home);
            reordered.insert(0, "p2");
        }

        harness.click(9);

        assert_eq!(rendered_reorder_ids(&harness), reordered);
        assert_eq!(take_log().len(), 1);
    }
}

#[test]
fn controlled_reorder_keeps_content_updates_and_reports_current_items() {
    let mut harness = Harness::new(controlled_reorder_app);

    harness.click(6);
    harness.key_down(0, Key::End);
    harness.click(5);

    assert!(harness.html().contains("data-state=\"grabbed\""));
    assert_eq!(rendered_reorder_ids(&harness), ["p2", "p3", "p1"]);

    harness.click(6);

    assert_eq!(
        take_log(),
        ["p2:Updated Photo 2,p3:Updated Photo 3,p1:Updated Photo 1"]
    );
    assert_eq!(rendered_reorder_ids(&harness), ["p2", "p3", "p1"]);
}

#[test]
fn removing_a_dragged_item_does_not_swallow_the_next_keyboard_grab() {
    let mut harness = Harness::new(controlled_reorder_app);

    harness.dispatch("mousedown", 0, Box::new(TestPointer(20.0)));
    harness.dispatch("mousemove", 0, Box::new(TestPointer(80.0)));
    assert!(harness.html().contains("data-state=\"dragging\""));

    harness.click(2);
    harness.dispatch("mouseup", 0, Box::new(TestPointer(80.0)));

    assert_eq!(rendered_reorder_ids(&harness), ["p2", "p3"]);
    assert!(!harness.html().contains("data-state=\"dragging\""));

    // The removed handle receives no click. A keyboard activation on p2 must work immediately.
    harness.click(9);

    assert!(harness.html().contains("data-state=\"grabbed\""));
    assert_quiet("cancellation and a fresh grab must not commit a reorder");
}

fn disabled_reorder_app() -> Element {
    let mut items = use_signal(reorder_photos);

    rsx! {
        button { onclick: move |_| items.write()[0].disabled = true, "Disable first" }
        button { onclick: move |_| items.write()[0].disabled = false, "Enable first" }
        button { onclick: move |_| items.write()[2].disabled = true, "Disable last" }
        ReorderableList {
            items: items(),
            on_reorder: move |detail: ReorderableListDetail| {
                log(detail.order.join(","));
                items.set(detail.items);
            },
        }
    }
}

#[test]
fn disabling_the_grabbed_item_cancels_keyboard_and_pending_or_active_pointer_grabs() {
    for input in ["keyboard", "pending pointer", "active pointer"] {
        let mut harness = Harness::new(disabled_reorder_app);
        let rows = mount_reorder_rows(&mut harness);
        resolve_reorder_rows(&mut harness, &rows, [20.0, 60.0, 100.0]);

        if input == "keyboard" {
            harness.click(3);
            harness.key_down(0, Key::End);
        } else {
            harness.dispatch("mousedown", 0, Box::new(TestPointer(20.0)));

            if input == "active pointer" {
                harness.dispatch("mousemove", 0, Box::new(TestPointer(80.0)));
                harness.dispatch("mousemove", 0, Box::new(TestPointer(120.0)));
                assert_eq!(rendered_reorder_ids(&harness), ["p2", "p3", "p1"]);
            }
        }

        harness.click(0);
        harness.dispatch("mousemove", 0, Box::new(TestPointer(120.0)));
        harness.dispatch("mousemove", 0, Box::new(TestPointer(140.0)));
        harness.dispatch("mouseup", 0, Box::new(TestPointer(140.0)));

        assert_eq!(rendered_reorder_ids(&harness), ["p1", "p2", "p3"]);
        assert!(!harness.html().contains("data-state=\"grabbed\""));
        assert!(!harness.html().contains("data-state=\"dragging\""));
        assert_quiet("a newly disabled item must not be reordered");

        // A disabled handle does not receive the synthesized pointer click.
        harness.click(6);
        assert!(harness.html().contains("data-state=\"grabbed\""));
        harness.key_down(0, Key::Escape);
        harness.click(1);
        harness.click(3);
        assert!(harness.html().contains("data-state=\"grabbed\""));
        assert_quiet("enabled handles must be usable immediately after cancellation");
    }
}

#[test]
fn disabling_another_item_preserves_the_enabled_grab() {
    let mut harness = Harness::new(disabled_reorder_app);

    harness.click(3);
    harness.key_down(0, Key::End);
    harness.click(2);

    assert!(harness.html().contains("data-state=\"grabbed\""));
    assert_eq!(rendered_reorder_ids(&harness), ["p2", "p3", "p1"]);

    harness.click(3);

    assert_eq!(take_log(), ["p2,p3,p1"]);
}

#[test]
fn old_measurements_cannot_overwrite_a_new_grab_of_the_same_item() {
    let mut harness = Harness::new(controlled_reorder_app);
    let old_rows = mount_reorder_rows(&mut harness);

    harness.dispatch("mousedown", 0, Box::new(TestPointer(20.0)));
    harness.dispatch("mousemove", 0, Box::new(TestPointer(80.0)));
    harness.key_down(0, Key::Escape);

    let new_rows = mount_reorder_rows(&mut harness);
    harness.dispatch("mousedown", 0, Box::new(TestPointer(20.0)));
    harness.dispatch("mousemove", 0, Box::new(TestPointer(80.0)));
    resolve_reorder_rows(&mut harness, &new_rows, [200.0, 600.0, 1000.0]);
    resolve_reorder_rows(&mut harness, &old_rows, [20.0, 60.0, 100.0]);

    // The new geometry puts this pointer between p2 and p3; old geometry would move p1 to the end.
    harness.dispatch("mousemove", 0, Box::new(TestPointer(700.0)));
    assert_eq!(rendered_reorder_ids(&harness), ["p2", "p1", "p3"]);
    harness.dispatch("mouseup", 0, Box::new(TestPointer(700.0)));

    assert_eq!(take_log(), ["p2:Photo 2,p1:Photo 1,p3:Photo 3"]);
}

#[test]
fn a_new_drag_waits_for_fresh_geometry_after_canceling_a_measured_drag() {
    let mut harness = Harness::new(controlled_reorder_app);
    let old_rows = mount_reorder_rows(&mut harness);
    resolve_reorder_rows(&mut harness, &old_rows, [20.0, 60.0, 100.0]);
    harness.dispatch("mousedown", 0, Box::new(TestPointer(20.0)));
    harness.dispatch("mousemove", 0, Box::new(TestPointer(80.0)));
    harness.key_down(0, Key::Escape);

    let new_rows = mount_reorder_rows(&mut harness);
    harness.dispatch("mousedown", 0, Box::new(TestPointer(20.0)));
    harness.dispatch("mousemove", 0, Box::new(TestPointer(80.0)));
    harness.dispatch("mousemove", 0, Box::new(TestPointer(700.0)));

    assert_eq!(rendered_reorder_ids(&harness), ["p1", "p2", "p3"]);

    resolve_reorder_rows(&mut harness, &new_rows, [200.0, 600.0, 1000.0]);
    harness.dispatch("mousemove", 0, Box::new(TestPointer(700.0)));

    assert_eq!(rendered_reorder_ids(&harness), ["p2", "p1", "p3"]);
    assert_quiet("previewing a fresh drag must not commit it");
}
