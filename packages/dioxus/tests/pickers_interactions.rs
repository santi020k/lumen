//! Interactions of the pickers, driven through a headless `VirtualDom`: rejected phone input,
//! picking the selected day, calendar focus across months, date range registration, rich text
//! commands, and the transfer's move buttons.
//!
//! Events go in through `Runtime::handle_event` with test event data. Every mutation is recorded,
//! so a test can see which `value` writes reach a control, and every element that gains an
//! `onmounted` listener receives a mounted event with a test node that logs focus requests, the way
//! a renderer would. The markup is read back with SSR.

// cspell:words Unsync

mod support;

use std::any::Any;
use std::cell::RefCell;
use std::collections::{HashMap, HashSet};
use std::future::{Future, ready};
use std::pin::Pin;
use std::rc::Rc;
use std::task::{Context, Poll};

use dioxus::dioxus_core::{
    AttributeValue, DynamicNode, ElementId, Mutation, Mutations, VNode, current_owner,
};
use dioxus::document::{Document, Eval, EvalError, Evaluator};
use dioxus::html::geometry::{ClientPoint, ElementPoint, PagePoint, ScreenPoint};
use dioxus::html::input_data::{MouseButton, MouseButtonSet};
use dioxus::html::point_interaction::{
    InteractionElementOffset, InteractionLocation, ModifiersInteraction, PointerInteraction,
};
use dioxus::html::{
    AnimationData, CancelData, ClipboardData, Code, CompositionData, DragData, FileData, FocusData,
    FormData, FormValue, HasFileData, HasFocusData, HasFormData, HasKeyboardData, HasMouseData,
    HtmlEventConverter, ImageData, KeyboardData, Location, MediaData, Modifiers, MountedData,
    MountedResult, MouseData, PlatformEventData, PointerData, RenderedElementBacking, ResizeData,
    ScrollData, SelectionData, ToggleData, TouchData, TransitionData, VisibleData, WheelData,
    set_event_converter,
};
use dioxus::prelude::*;
use dioxus::signals::{Owner, UnsyncStorage};
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

// ---------------------------------------------------------------------------------------------
// Logs
// ---------------------------------------------------------------------------------------------

thread_local! {
    static LOG: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
    static FOCUS: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
}

/// Records something an app handler saw.
fn log(entry: impl Into<String>) {
    LOG.with(|log| log.borrow_mut().push(entry.into()));
}

fn take_log() -> Vec<String> {
    LOG.with(|log| std::mem::take(&mut *log.borrow_mut()))
}

/// The labels of the test nodes that received focus requests since the last call.
fn take_focus_log() -> Vec<String> {
    FOCUS.with(|log| std::mem::take(&mut *log.borrow_mut()))
}

/// A dynamic test hook: the harness only sees dynamic attributes, not template literals.
fn test_id(name: &'static str) -> &'static str {
    name
}

// ---------------------------------------------------------------------------------------------
// Synthetic events
// ---------------------------------------------------------------------------------------------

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

#[derive(Clone)]
struct KeyPress(Key);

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

#[derive(Clone)]
struct TestFocus;

impl HasFocusData for TestFocus {
    fn as_any(&self) -> &dyn Any {
        self
    }
}

/// A mounted element that logs focus requests under its label.
#[derive(Clone)]
struct TestNode(String);

impl RenderedElementBacking for TestNode {
    fn as_any(&self) -> &dyn Any {
        self
    }

    fn set_focus(&self, focus: bool) -> Pin<Box<dyn Future<Output = MountedResult<()>>>> {
        if focus {
            let label = self.0.clone();
            FOCUS.with(|log| log.borrow_mut().push(label));
        }

        Box::pin(ready(Ok(())))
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

    fn convert_focus_data(&self, event: &PlatformEventData) -> FocusData {
        FocusData::new(data::<TestFocus>(event))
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

    fn convert_mounted_data(&self, event: &PlatformEventData) -> MountedData {
        MountedData::new(data::<TestNode>(event))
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

    fn convert_scroll_data(&self, _: &PlatformEventData) -> ScrollData {
        unsupported("scroll")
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

// ---------------------------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------------------------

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
struct Harness {
    dom: VirtualDom,
    /// `value` attribute writes since the last [`Harness::take_value_writes`].
    value_writes: Vec<(ElementId, String)>,
    /// How many times an element with each label has mounted.
    mounts: HashMap<String, usize>,
}

impl Harness {
    fn new(app: fn() -> Element) -> Self {
        set_event_converter(Box::new(TestConverter));
        take_log();
        take_focus_log();

        let mut dom = VirtualDom::new(app);
        let mut mutations = Mutations::default();
        dom.rebuild(&mut mutations);

        let mut harness = Self {
            dom,
            value_writes: Vec::new(),
            mounts: HashMap::new(),
        };
        harness.apply(mutations);
        harness.settle();
        harness
    }

    fn html(&self) -> String {
        dioxus_ssr::render(&self.dom)
    }

    fn mounted(&self) -> Vec<Mounted> {
        let mut out = Vec::new();
        collect(&self.dom, self.dom.base_scope().root_node(), &mut out);
        out
    }

    /// The first element that listens for `listener` (such as `oninput`) and, when given, has a
    /// dynamic attribute `name` equal to `value`.
    fn find(&self, listener: &str, attribute: Option<(&str, &str)>) -> ElementId {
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

    /// Records `value` writes and sends a mounted event to every element that gained an
    /// `onmounted` listener, labelled `<data-date or value>@<how many times it mounted>`.
    fn apply(&mut self, mutations: Mutations) {
        let mut mounted = Vec::new();

        for edit in mutations.edits {
            match edit {
                Mutation::SetAttribute {
                    name: "value",
                    value: AttributeValue::Text(text),
                    id,
                    ..
                } => self.value_writes.push((id, text)),
                Mutation::NewEventListener { name, id } if name == "mounted" => mounted.push(id),
                _ => {}
            }
        }

        if mounted.is_empty() {
            return;
        }

        let elements = self.mounted();

        for id in mounted {
            let name = elements
                .iter()
                .find(|entry| entry.id == id)
                .and_then(|entry| {
                    ["data-date", "value"].iter().find_map(|wanted| {
                        entry
                            .attributes
                            .iter()
                            .find(|(key, _)| key == wanted)
                            .map(|(_, value)| value.clone())
                    })
                })
                .unwrap_or_default();
            let count = self.mounts.entry(name.clone()).or_default();
            *count += 1;
            let label = format!("{name}@{count}");

            self.dispatch("mounted", TestNode(label), id, false);
        }
    }

    fn dispatch<T: Any>(&mut self, name: &str, data: T, target: ElementId, bubbles: bool) -> bool {
        let payload: Rc<dyn Any> = Rc::new(PlatformEventData::new(Box::new(data)));
        let event = Event::new(payload, bubbles);

        self.dom.runtime().handle_event(name, event.clone(), target);

        !event.default_action_enabled()
    }

    /// Renders, then runs tasks, effects, and the renders they cause until nothing is pending.
    fn settle(&mut self) {
        for _ in 0..12 {
            let mut mutations = Mutations::default();
            self.dom.render_immediate(&mut mutations);
            self.apply(mutations);
        }
    }

    fn send<T: Any>(&mut self, name: &str, data: T, target: ElementId, bubbles: bool) -> bool {
        let prevented = self.dispatch(name, data, target, bubbles);
        self.settle();
        prevented
    }

    /// Types `value` into the element (an `input` event).
    fn input(&mut self, target: ElementId, value: &str) {
        self.send("input", TestForm(value.to_string()), target, true);
    }

    fn click(&mut self, target: ElementId) {
        self.send("click", TestPointer, target, true);
    }

    fn key(&mut self, target: ElementId, key: Key) {
        self.send("keydown", KeyPress(key), target, true);
    }

    fn focus(&mut self, target: ElementId) {
        self.send("focus", TestFocus, target, false);
    }

    /// The `value` writes that reached `target` since the last call.
    fn take_value_writes(&mut self, target: ElementId) -> Vec<String> {
        let (taken, kept) = std::mem::take(&mut self.value_writes)
            .into_iter()
            .partition(|(id, _)| *id == target);
        self.value_writes = kept;
        taken.into_iter().map(|(_, value)| value).collect()
    }

    /// Presses `key` on the calendar day `date`.
    fn press_on_day(&mut self, date: &str, key: Key) {
        let cell = self.find("onkeydown", Some(("data-date", date)));
        self.key(cell, key);
    }
}

/// The attributes of the first `<tag>` whose attributes include `name="value"`.
fn tag_with(html: &str, tag: &str, name: &str, value: &str) -> Vec<(String, String)> {
    opening_tags(html, tag)
        .into_iter()
        .find(|attributes| attribute(attributes, name).as_deref() == Some(value))
        .unwrap_or_else(|| panic!("no <{tag} {name}={value:?}> in {html}"))
}

// ---------------------------------------------------------------------------------------------
// PhoneInput
// ---------------------------------------------------------------------------------------------

fn phone_app() -> Element {
    rsx! {
        PhoneInput {
            on_value_change: move |next: PhoneInputNumber| log(format!("value:{}", next.national_number)),
        }
    }
}

fn controlled_phone_app() -> Element {
    let us = PhoneInputCountry::find("US").expect("US is supported");

    rsx! {
        PhoneInput {
            value: PhoneInputNumber::empty(us),
            on_value_change: move |next: PhoneInputNumber| log(format!("value:{}", next.national_number)),
        }
    }
}

#[test]
fn phone_input_writes_the_sanitized_number_over_a_rejected_character() {
    let mut harness = Harness::new(phone_app);
    let number = harness.find("oninput", Some(("name", "phone")));

    harness.input(number, "2015550123");
    let formatted = attribute(
        &tag_with(&harness.html(), "input", "name", "phone"),
        "value",
    )
    .expect("the number input has a value");
    assert_eq!(take_log(), [format!("value:{formatted}")]);
    assert_ne!(formatted, "2015550123", "the number formats as you type");
    harness.take_value_writes(number);

    // The letter leaves the parsed number unchanged, but the control shows it, so the sanitized
    // text must be written back or the form would submit the letter.
    harness.input(number, &format!("{formatted}a"));

    let writes = harness.take_value_writes(number);
    assert_eq!(
        writes.last().map(String::as_str),
        Some(formatted.as_str()),
        "value writes after the rejected character: {writes:?}"
    );
    assert_eq!(take_log(), Vec::<String>::new());
    assert_eq!(
        attribute(
            &tag_with(&harness.html(), "input", "name", "phone"),
            "value"
        )
        .as_deref(),
        Some(formatted.as_str())
    );
}

#[test]
fn a_controlled_phone_input_reverts_an_edit_the_app_ignores() {
    let mut harness = Harness::new(controlled_phone_app);
    let number = harness.find("oninput", Some(("name", "phone")));
    harness.take_value_writes(number);

    harness.input(number, "2");

    assert_eq!(take_log(), ["value:2"]);
    let writes = harness.take_value_writes(number);
    assert_eq!(
        writes.last().map(String::as_str),
        Some(""),
        "the control must show the controlled value again: {writes:?}"
    );
}

// ---------------------------------------------------------------------------------------------
// Calendar and DatePicker
// ---------------------------------------------------------------------------------------------

fn calendar_app() -> Element {
    rsx! {
        Calendar {
            default_value: "2024-03-12",
            today: "2024-03-14",
            on_value_change: move |next: String| log(format!("change:{next}")),
        }
    }
}

fn date_picker_app() -> Element {
    rsx! {
        DatePicker {
            aria_label: "Due",
            default_value: "2024-03-12",
            today: "2024-03-14",
            on_value_change: move |next: String| log(format!("change:{next}")),
        }
    }
}

fn popover_state(html: &str) -> String {
    attribute(&tag_with(html, "div", "role", "dialog"), "data-state").unwrap_or_default()
}

#[test]
fn calendar_reports_a_pick_of_the_selected_day() {
    let mut harness = Harness::new(calendar_app);

    let selected = harness.find("onclick", Some(("data-date", "2024-03-12")));
    harness.click(selected);
    assert_eq!(take_log(), ["change:2024-03-12"]);

    harness.press_on_day("2024-03-12", Key::Enter);
    assert_eq!(take_log(), ["change:2024-03-12"]);
}

#[test]
fn picking_the_selected_day_closes_the_date_picker() {
    let mut harness = Harness::new(date_picker_app);
    let trigger = harness.find("onclick", Some(("aria-label", "Due")));

    harness.click(trigger);
    assert_eq!(popover_state(&harness.html()), "open");

    let selected = harness.find("onclick", Some(("data-date", "2024-03-12")));
    harness.click(selected);
    assert_eq!(popover_state(&harness.html()), "closed");
    assert_eq!(take_log(), ["change:2024-03-12"]);

    for key in [Key::Enter, Key::Character(" ".to_string())] {
        harness.click(trigger);
        assert_eq!(popover_state(&harness.html()), "open");

        harness.press_on_day("2024-03-12", key.clone());
        assert_eq!(popover_state(&harness.html()), "closed", "{key:?}");
        assert_eq!(take_log(), ["change:2024-03-12"], "{key:?}");
    }
}

fn calendar_focus_app() -> Element {
    rsx! { Calendar { default_value: "2024-03-31", today: "2024-03-14" } }
}

#[test]
fn calendar_focus_only_reaches_days_it_still_renders() {
    let mut harness = Harness::new(calendar_focus_app);
    take_focus_log();

    // April's first week is already on screen: focus moves at once, and the week is moved into
    // the April grid without mounting again.
    harness.press_on_day("2024-03-31", Key::ArrowRight);
    assert_eq!(take_focus_log(), ["2024-04-01@1"]);
    harness.press_on_day("2024-04-01", Key::ArrowRight);
    assert_eq!(take_focus_log(), ["2024-04-02@1"]);

    // March's earlier weeks left the grid and mount again: only the new cell may take focus,
    // never the node of the cell that was removed.
    harness.press_on_day("2024-04-02", Key::PageUp);
    assert_eq!(take_focus_log(), ["2024-03-02@2"]);
    harness.press_on_day("2024-03-02", Key::PageDown);
    assert_eq!(take_focus_log(), ["2024-04-02@1"]);
}

// ---------------------------------------------------------------------------------------------
// DateRangePicker
// ---------------------------------------------------------------------------------------------

fn range_app() -> Element {
    let mut show_end = use_signal(|| true);

    rsx! {
        button { "data-test": test_id("toggle-end"), onclick: move |_| show_end.toggle(), "Toggle end" }
        DateRangePicker {
            on_range_change: move |range: DateRangePickerValue| log(format!("range:{}", range.state())),
            DatePicker { aria_label: "Start", default_value: "2024-03-01" }
            if show_end() {
                DatePicker { aria_label: "End", default_value: "2024-03-09" }
            }
        }
    }
}

/// `(data-range-part, min, max)` of every picker, in order.
fn range_parts(html: &str) -> Vec<(Option<String>, Option<String>, Option<String>)> {
    let parts = opening_tags(html, "div")
        .into_iter()
        .filter(|tag| attribute(tag, "data-ui-date-picker").is_some())
        .map(|tag| attribute(&tag, "data-range-part"));
    let inputs = opening_tags(html, "input")
        .into_iter()
        .filter(|tag| attribute(tag, "data-ui-date-picker-native").is_some())
        .map(|tag| (attribute(&tag, "min"), attribute(&tag, "max")));

    parts
        .zip(inputs)
        .map(|(part, (min, max))| (part, min, max))
        .collect()
}

fn range_state(html: &str) -> Option<String> {
    attribute(
        &tag_with(html, "div", "class", "ui-date-range-picker"),
        "data-range-state",
    )
}

#[test]
fn a_date_range_forgets_a_picker_that_unmounts() {
    let some = |text: &str| Some(text.to_string());
    let mut harness = Harness::new(range_app);
    let toggle = harness.find("onclick", Some(("data-test", "toggle-end")));
    let html = harness.html();

    assert_eq!(range_state(&html).as_deref(), Some("complete"));
    assert_eq!(
        range_parts(&html),
        [
            (some("start"), None, some("2024-03-09")),
            (some("end"), some("2024-03-01"), None),
        ]
    );

    // Without the end picker, the start is no longer bounded by its old value.
    harness.click(toggle);
    let html = harness.html();
    assert_eq!(range_state(&html).as_deref(), Some("empty"));
    assert_eq!(range_parts(&html), [(None, None, None)]);

    harness.click(toggle);
    let html = harness.html();
    assert_eq!(range_state(&html).as_deref(), Some("complete"));
    assert_eq!(
        range_parts(&html),
        [
            (some("start"), None, some("2024-03-09")),
            (some("end"), some("2024-03-01"), None),
        ]
    );
    assert_eq!(take_log(), Vec::<String>::new());
}

// ---------------------------------------------------------------------------------------------
// RichTextEditor
// ---------------------------------------------------------------------------------------------

/// A document whose only element is the editable region `notes`: a script that looks up another
/// id finds nothing, as `document.getElementById` would.
struct TestDocument;

impl Document for TestDocument {
    fn eval(&self, js: String) -> Eval {
        let evaluator: Box<dyn Evaluator> = Box::new(TestEval {
            js,
            id: RefCell::new(None),
        });

        Eval::new(current_owner::<UnsyncStorage>().insert(evaluator))
    }
}

struct TestEval {
    js: String,
    id: RefCell<Option<String>>,
}

impl Evaluator for TestEval {
    fn send(&self, data: serde_json::Value) -> Result<(), EvalError> {
        *self.id.borrow_mut() = data
            .get(0)
            .and_then(serde_json::Value::as_str)
            .map(str::to_string);

        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Ready(Err(EvalError::Finished))
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        let found = self.id.borrow().as_deref() == Some("notes");
        let (html, text) = if found {
            ("<p><b>Draft</b></p>", "Draft")
        } else {
            ("", "")
        };
        let value = if self.js.trim() == "return true;" {
            serde_json::json!(true)
        } else if self.js.contains("execCommand") {
            let states = [found, false, false, false, false, false, false, false];
            serde_json::json!([found, states, "p", html, text])
        } else {
            serde_json::json!([html, text])
        };

        Poll::Ready(Ok(value))
    }
}

fn editor_app() -> Element {
    use_context_provider(|| Rc::new(TestDocument) as Rc<dyn Document>);

    rsx! {
        RichTextEditor {
            on_change: move |change: RichTextEditorChange| log(format!("change:{}|{}", change.html, change.text)),
            RichTextEditorToolbar {
                RichTextEditorCommand { aria_label: "Bold", command: "bold", "B" }
            }
            RichTextEditorContent { aria_label: "Notes", id: "notes", p { "Draft" } }
        }
    }
}

fn plain_editor_app() -> Element {
    rsx! {
        RichTextEditor { mode: RichTextEditorMode::Plain,
            RichTextEditorContent { aria_label: "Notes", id: "notes" }
        }
    }
}

/// The `id` attributes of the element that carries `data-ui-rich-text-editable`.
fn editable_ids(html: &str, tag: &str) -> Vec<String> {
    opening_tags(html, tag)
        .into_iter()
        .find(|attributes| attribute(attributes, "data-ui-rich-text-editable").is_some())
        .unwrap_or_else(|| panic!("no editable <{tag}> in {html}"))
        .into_iter()
        .filter(|(name, _)| name == "id")
        .map(|(_, value)| value)
        .collect()
}

#[test]
fn rich_text_commands_and_changes_use_a_custom_content_id() {
    let mut harness = Harness::new(editor_app);
    assert_eq!(editable_ids(&harness.html(), "div"), ["notes"]);

    let bold = harness.find("onclick", Some(("data-ui-editor-command", "bold")));
    harness.click(bold);
    assert_eq!(take_log(), ["change:<p><b>Draft</b></p>|Draft"]);
    assert_eq!(
        attribute(
            &tag_with(&harness.html(), "button", "data-ui-editor-command", "bold"),
            "aria-pressed"
        )
        .as_deref(),
        Some("true")
    );

    let content = harness.find("oninput", Some(("id", "notes")));
    harness.input(content, "");
    assert_eq!(take_log(), ["change:<p><b>Draft</b></p>|Draft"]);

    let plain = Harness::new(plain_editor_app);
    assert_eq!(editable_ids(&plain.html(), "textarea"), ["notes"]);
}

// ---------------------------------------------------------------------------------------------
// Transfer
// ---------------------------------------------------------------------------------------------

fn transfer_app() -> Element {
    rsx! {
        Transfer {
            items: vec![TransferItem::new("ana", "Ana"), TransferItem::new("bo", "Bo")],
            on_value_change: move |keys: Vec<String>| log(format!("target:{}", keys.join(","))),
        }
    }
}

/// The storage slots a fresh owner receives for `count` boxes. Dropping the owner returns them
/// to this thread's free list, so two calls get the same slots back unless something claimed and
/// kept some of them in between.
fn claim_slots(count: usize) -> HashSet<*const ()> {
    let owner = Owner::<UnsyncStorage>::default();

    (0..count)
        .map(|index| owner.insert(index).raw_ptr())
        .collect()
}

#[test]
fn transfer_renders_keep_no_handlers_from_earlier_renders() {
    let mut harness = Harness::new(transfer_app);
    let ana = harness.find("onclick", Some(("value", "ana")));

    // Each click toggles a check and renders the transfer again.
    harness.click(ana);
    harness.click(ana);
    let before = claim_slots(4096);

    for _ in 0..20 {
        harness.click(ana);
        harness.click(ana);
    }

    let kept = claim_slots(4096).difference(&before).count();
    assert_eq!(kept, 0, "40 renders kept {kept} storage slots");

    // The move button still acts on the latest check, and focus follows the moved item.
    harness.click(ana);
    let to_target = harness.find("onclick", Some(("data-ui-transfer-move", "target")));
    take_focus_log();
    harness.focus(to_target);
    harness.click(to_target);

    assert_eq!(take_log(), ["target:ana"]);
    assert_eq!(take_focus_log(), ["ana@2"]);
}

#[test]
fn transfer_empty_messages_follow_moved_items() {
    let mut harness = Harness::new(transfer_app);
    let hidden = |html: &str, side: &str| {
        attribute(
            &tag_with(html, "p", "data-ui-transfer-empty", side),
            "hidden",
        )
        .is_some()
    };

    assert!(hidden(&harness.html(), "source"));
    assert!(!hidden(&harness.html(), "target"));

    // Moving every item empties the source list and fills the target list.
    let ana = harness.find("onclick", Some(("value", "ana")));
    harness.click(ana);
    let bo = harness.find("onclick", Some(("value", "bo")));
    harness.click(bo);
    let to_target = harness.find("onclick", Some(("data-ui-transfer-move", "target")));
    harness.click(to_target);

    assert_eq!(take_log(), ["target:ana,bo"]);
    assert!(!hidden(&harness.html(), "source"));
    assert!(hidden(&harness.html(), "target"));
}
