//! Behavior of `SearchDialog` and `SearchDialogTrigger`: trigger enhancement, request
//! sequencing, result sanitizing, the live status, retry, the keyboard model, closing after a
//! result is followed, and the Ctrl+K / Command+K listener. Events are dispatched straight into a
//! `VirtualDom`, providers answer through gated futures, and a recording document stands in for
//! the browser behind `document::eval`.

// cspell:words compositionend compositionstart Deque Unsync wakers

mod support;

use std::cell::RefCell;
use std::collections::{HashMap, VecDeque};
use std::future::Future;
use std::pin::Pin;
use std::rc::Rc;
use std::task::{Context, Poll, Waker};

use dioxus::document::{Document, Eval, EvalError, Evaluator};
use dioxus::prelude::*;
use harness::{Harness, KeyPress, Pointer};
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

/// Drives a `VirtualDom` without a renderer: events go in through `Runtime::handle_event` with
/// test event data, and the current tree is read back with SSR.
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
        FocusData, FormData, FormValue, HasCompositionData, HasFileData, HasFormData,
        HasKeyboardData, HasMouseData, HtmlEventConverter, ImageData, Key, KeyboardData, Location,
        MediaData, Modifiers, MountedData, MouseData, PlatformEventData, PointerData, ResizeData,
        ScrollData, SelectionData, ToggleData, TouchData, TransitionData, VisibleData, WheelData,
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

    #[derive(Clone)]
    struct TestComposition;

    impl HasCompositionData for TestComposition {
        fn data(&self) -> String {
            String::new()
        }

        fn as_any(&self) -> &dyn Any {
            self
        }
    }

    /// A key press with optional modifiers and IME composition.
    #[derive(Clone)]
    pub struct KeyPress {
        pub key: Key,
        pub modifiers: Modifiers,
        pub composing: bool,
    }

    impl KeyPress {
        pub fn new(key: Key) -> Self {
            Self {
                key,
                modifiers: Modifiers::empty(),
                composing: false,
            }
        }

        pub fn with(mut self, modifiers: Modifiers) -> Self {
            self.modifiers = modifiers;
            self
        }

        pub fn composing(mut self) -> Self {
            self.composing = true;
            self
        }
    }

    impl ModifiersInteraction for KeyPress {
        fn modifiers(&self) -> Modifiers {
            self.modifiers
        }
    }

    impl HasKeyboardData for KeyPress {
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

    /// A click with a button and modifiers.
    #[derive(Clone)]
    pub struct Pointer {
        pub button: Option<MouseButton>,
        pub modifiers: Modifiers,
    }

    impl Pointer {
        pub fn primary() -> Self {
            Self {
                button: Some(MouseButton::Primary),
                modifiers: Modifiers::empty(),
            }
        }

        pub fn with(mut self, modifiers: Modifiers) -> Self {
            self.modifiers = modifiers;
            self
        }

        pub fn auxiliary() -> Self {
            Self {
                button: Some(MouseButton::Auxiliary),
                modifiers: Modifiers::empty(),
            }
        }
    }

    impl InteractionLocation for Pointer {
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

    impl InteractionElementOffset for Pointer {
        fn element_coordinates(&self) -> ElementPoint {
            ElementPoint::new(0.0, 0.0)
        }
    }

    impl ModifiersInteraction for Pointer {
        fn modifiers(&self) -> Modifiers {
            self.modifiers
        }
    }

    impl PointerInteraction for Pointer {
        fn trigger_button(&self) -> Option<MouseButton> {
            self.button
        }

        fn held_buttons(&self) -> MouseButtonSet {
            MouseButtonSet::empty()
        }
    }

    impl HasMouseData for Pointer {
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

        fn convert_composition_data(&self, event: &PlatformEventData) -> CompositionData {
            CompositionData::new(data::<TestComposition>(event))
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
            MouseData::new(data::<Pointer>(event))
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

        /// Runs queued tasks and effects and re-renders until nothing is left to do.
        pub fn settle(&mut self) {
            for _ in 0..16 {
                self.dom.render_immediate(&mut NoOpMutations);
            }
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

        /// The first element that listens for `listener` (such as `oninput`) and has a dynamic
        /// attribute `name` equal to `value`.
        pub fn find(&self, listener: &str, attribute: (&str, &str)) -> ElementId {
            self.try_find(listener, attribute)
                .unwrap_or_else(|| panic!("no element listens for {listener} with {attribute:?}"))
        }

        pub fn try_find(&self, listener: &str, attribute: (&str, &str)) -> Option<ElementId> {
            self.mounted()
                .into_iter()
                .find(|entry| {
                    entry.listeners.contains(&listener)
                        && entry
                            .attributes
                            .iter()
                            .any(|(key, text)| *key == attribute.0 && text == attribute.1)
                })
                .map(|entry| entry.id)
        }

        fn send<T: Any>(&mut self, name: &str, data: T, target: ElementId) -> Event<dyn Any> {
            let payload: Rc<dyn Any> = Rc::new(PlatformEventData::new(Box::new(data)));
            let event = Event::new(payload, true);

            self.dom.runtime().handle_event(name, event.clone(), target);
            self.settle();

            event
        }

        /// Types `value` into the element (an `input` event).
        pub fn input(&mut self, target: ElementId, value: &str) {
            self.send("input", TestForm(value.to_string()), target);
        }

        pub fn composition(&mut self, target: ElementId, name: &str) {
            self.send(name, TestComposition, target);
        }

        /// Presses a key on the element. Returns whether the default action was prevented.
        pub fn key(&mut self, target: ElementId, press: KeyPress) -> bool {
            !self.send("keydown", press, target).default_action_enabled()
        }

        /// Clicks the element. Returns whether the default action was prevented.
        pub fn click(&mut self, target: ElementId, pointer: Pointer) -> bool {
            !self.send("click", pointer, target).default_action_enabled()
        }
    }
}

// ---------------------------------------------------------------------------------------------
// Providers that answer when the test says so

#[derive(Default)]
struct Provider {
    queries: Vec<String>,
    replies: HashMap<usize, Result<Vec<SearchResult>, String>>,
    wakers: HashMap<usize, Waker>,
}

thread_local! {
    static PROVIDER: RefCell<Provider> = RefCell::new(Provider::default());
    static SCRIPTS: RefCell<Scripts> = RefCell::new(Scripts::default());
}

/// The future of request `id`; ready once [`respond`] answers it.
struct Reply {
    id: usize,
}

impl Future for Reply {
    type Output = Result<Vec<SearchResult>, String>;

    fn poll(self: Pin<&mut Self>, context: &mut Context<'_>) -> Poll<Self::Output> {
        PROVIDER.with(|provider| {
            let mut provider = provider.borrow_mut();

            match provider.replies.remove(&self.id) {
                Some(reply) => Poll::Ready(reply),
                None => {
                    provider.wakers.insert(self.id, context.waker().clone());
                    Poll::Pending
                }
            }
        })
    }
}

fn search(query: String) -> SearchDialogFuture {
    let id = PROVIDER.with(|provider| {
        let mut provider = provider.borrow_mut();
        provider.queries.push(query);
        provider.queries.len() - 1
    });

    Box::pin(Reply { id })
}

fn queries() -> Vec<String> {
    PROVIDER.with(|provider| provider.borrow().queries.clone())
}

fn respond(app: &mut Harness, id: usize, reply: Result<Vec<SearchResult>, String>) {
    let waker = PROVIDER.with(|provider| {
        let mut provider = provider.borrow_mut();
        provider.replies.insert(id, reply);
        provider.wakers.remove(&id)
    });

    if let Some(waker) = waker {
        waker.wake();
    }

    app.settle();
}

// ---------------------------------------------------------------------------------------------
// A document that records scripts instead of running them

#[derive(Default)]
struct Scripts {
    /// Values sent to the shortcut listener script.
    shortcut: Vec<serde_json::Value>,
    /// Values sent to the follow-first-result script.
    follow: Vec<serde_json::Value>,
    /// Messages the shortcut script reports next.
    inbox: VecDeque<serde_json::Value>,
    waker: Option<Waker>,
}

/// Stands in for the shortcut listener (its script mentions `keydown`) or the follow script.
struct RecordingScript {
    shortcut: bool,
}

impl Evaluator for RecordingScript {
    fn send(&self, value: serde_json::Value) -> Result<(), EvalError> {
        SCRIPTS.with(|scripts| {
            let mut scripts = scripts.borrow_mut();

            if self.shortcut {
                scripts.shortcut.push(value);
            } else {
                scripts.follow.push(value);
            }
        });
        Ok(())
    }

    fn poll_recv(
        &mut self,
        context: &mut Context<'_>,
    ) -> Poll<Result<serde_json::Value, EvalError>> {
        if !self.shortcut {
            return Poll::Pending;
        }

        SCRIPTS.with(|scripts| {
            let mut scripts = scripts.borrow_mut();

            match scripts.inbox.pop_front() {
                Some(message) => Poll::Ready(Ok(message)),
                None => {
                    scripts.waker = Some(context.waker().clone());
                    Poll::Pending
                }
            }
        })
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        if self.shortcut {
            Poll::Pending
        } else {
            Poll::Ready(Ok(serde_json::Value::Null))
        }
    }
}

struct RecordingDocument {
    owner: Owner<UnsyncStorage>,
}

impl Document for RecordingDocument {
    fn eval(&self, script: String) -> Eval {
        let shortcut = script.contains("keydown");

        Eval::new(
            self.owner
                .insert(Box::new(RecordingScript { shortcut }) as Box<dyn Evaluator>),
        )
    }
}

fn provide_recording_document() {
    use_context_provider(|| {
        Rc::new(RecordingDocument {
            owner: UnsyncStorage::owner(),
        }) as Rc<dyn Document>
    });
}

/// Delivers a message from the shortcut script, like a browser key press.
fn report(app: &mut Harness, message: serde_json::Value) {
    let waker = SCRIPTS.with(|scripts| {
        let mut scripts = scripts.borrow_mut();
        scripts.inbox.push_back(message);
        scripts.waker.take()
    });

    if let Some(waker) = waker {
        waker.wake();
    }

    app.settle();
}

fn shortcut_messages() -> Vec<serde_json::Value> {
    SCRIPTS.with(|scripts| scripts.borrow().shortcut.clone())
}

fn follow_messages() -> Vec<serde_json::Value> {
    SCRIPTS.with(|scripts| scripts.borrow().follow.clone())
}

// ---------------------------------------------------------------------------------------------
// Reading the markup

const FIELD: (&str, &str) = ("id", "site-search-query");
const TRIGGER: (&str, &str) = ("href", "/search");
const DIALOG_CLASS: (&str, &str) = ("class", "ui-dialog ui-search-dialog");
const CLOSE: (&str, &str) = (
    "class",
    "ui-button ui-button--outline ui-button--default-size ui-dialog-close",
);
const RETRY: (&str, &str) = (
    "class",
    "ui-button ui-button--outline ui-button--default-size ui-search-dialog__retry",
);

fn tag_with(html: &str, tag: &str, slot: &str) -> Vec<(String, String)> {
    opening_tags(html, tag)
        .into_iter()
        .find(|attributes| attribute(attributes, "data-slot").as_deref() == Some(slot))
        .unwrap_or_else(|| panic!("no <{tag} data-slot=\"{slot}\"> in {html}"))
}

fn dialog(html: &str) -> Vec<(String, String)> {
    tag_with(html, "dialog", "search-dialog")
}

fn trigger(html: &str) -> Vec<(String, String)> {
    tag_with(html, "a", "search-dialog-trigger")
}

fn is_open(app: &Harness) -> bool {
    attribute(&dialog(&app.html()), "open").is_some()
}

/// Text inside the first element whose opening tag carries `data-slot="{slot}"`.
fn slot_text(html: &str, slot: &str) -> String {
    let marker = format!("data-slot=\"{slot}\"");
    let start = html
        .find(&marker)
        .unwrap_or_else(|| panic!("no {marker} in {html}"));
    let rest = &html[start..];
    let open_end = rest.find('>').map_or(rest.len(), |index| index + 1);
    let rest = &rest[open_end..];
    let close = rest.find("</").unwrap_or(rest.len());

    rest[..close].replace("<!--#-->", "")
}

fn status(app: &Harness) -> String {
    slot_text(&app.html(), "search-dialog-status")
}

fn data_status(app: &Harness) -> Option<String> {
    attribute(&dialog(&app.html()), "data-status")
}

fn retry_hidden(app: &Harness) -> bool {
    attribute(
        &tag_with(&app.html(), "button", "search-dialog-retry"),
        "hidden",
    )
    .is_some_and(|value| value != "false")
}

fn result_links(app: &Harness) -> Vec<String> {
    opening_tags(&app.html(), "a")
        .into_iter()
        .filter(|attributes| {
            attribute(attributes, "data-slot").as_deref() == Some("search-dialog-result")
        })
        .filter_map(|attributes| attribute(&attributes, "href"))
        .collect()
}

fn pages() -> Vec<SearchResult> {
    vec![
        SearchResult::new(" Getting started ", "/docs/start").with_description(" First steps "),
        SearchResult::new("Script", "javascript:alert(1)"),
        SearchResult::new("", "/docs/untitled"),
        SearchResult::new("Again", "/docs/start"),
        SearchResult::new("Theming", "https://Example.com/docs/theming"),
    ]
}

fn press(key: Key) -> KeyPress {
    KeyPress::new(key)
}

fn open_with_trigger(app: &mut Harness) {
    let trigger = app.find("onclick", TRIGGER);
    assert!(
        app.click(trigger, Pointer::primary()),
        "a ready trigger cancels navigation"
    );
    assert!(is_open(app));
}

/// Opens the dialog and types `query`.
fn search_for(app: &mut Harness, query: &str) {
    open_with_trigger(app);
    let field = app.find("oninput", FIELD);
    app.input(field, query);
}

fn search_app() -> Element {
    let dialog = use_search_dialog();

    rsx! {
        SearchDialogTrigger { dialog, fallback_href: "/search", target: "site-search" }
        SearchDialog { dialog, id: "site-search", search }
    }
}

// ---------------------------------------------------------------------------------------------
// Trigger

#[test]
fn a_trigger_without_its_dialog_stays_a_plain_link() {
    fn app() -> Element {
        let dialog = use_search_dialog();

        rsx! {
            SearchDialogTrigger { dialog, fallback_href: "/search", target: "site-search" }
        }
    }

    let mut app = Harness::new(app);
    let html = app.html();
    let link = trigger(&html);

    for name in [
        "role",
        "aria-haspopup",
        "aria-controls",
        "aria-keyshortcuts",
        "data-ready",
        "data-shortcut",
    ] {
        assert_eq!(attribute(&link, name), None, "{name}");
    }

    let id = app.find("onclick", TRIGGER);
    assert!(
        !app.click(id, Pointer::primary()),
        "the link navigates to the search page"
    );
}

#[test]
fn the_trigger_turns_into_a_dialog_button_once_the_dialog_mounts() {
    let mut app = Harness::new(search_app);
    let html = app.html();
    let link = trigger(&html);

    assert_eq!(attribute(&link, "role").as_deref(), Some("button"));
    assert_eq!(attribute(&link, "aria-haspopup").as_deref(), Some("dialog"));
    assert_eq!(
        attribute(&link, "aria-controls").as_deref(),
        Some("site-search")
    );
    assert_eq!(attribute(&link, "data-ready").as_deref(), Some(""));
    assert_eq!(attribute(&link, "href").as_deref(), Some("/search"));
    // Without script support there is no shortcut listener, so no shortcut is announced.
    assert_eq!(attribute(&link, "aria-keyshortcuts"), None);
    assert_eq!(attribute(&link, "data-shortcut"), None);
    assert_eq!(slot_text(&html, "search-dialog-shortcut"), "Ctrl K");

    let root = dialog(&html);
    assert_eq!(attribute(&root, "data-ready").as_deref(), Some(""));
    assert_eq!(attribute(&root, "data-status").as_deref(), Some("idle"));
    assert_eq!(attribute(&root, "data-shortcut").as_deref(), Some(""));
    assert!(!is_open(&app));

    let id = app.find("onclick", TRIGGER);
    assert!(
        !app.click(id, Pointer::primary().with(Modifiers::META)),
        "modified clicks navigate"
    );
    assert!(!is_open(&app));
    assert!(
        !app.click(id, Pointer::auxiliary()),
        "middle clicks navigate"
    );
    assert!(!is_open(&app));

    assert!(
        app.key(id, press(Key::Character(" ".to_string()))),
        "Space opens the dialog"
    );
    assert!(is_open(&app));
}

#[test]
fn trigger_labels_trim_and_fall_back() {
    fn app() -> Element {
        let dialog = use_search_dialog();

        rsx! {
            SearchDialogTrigger { dialog, fallback_href: "/search", label: "  ", target: "a" }
            SearchDialogTrigger { dialog, fallback_href: "/find", label: " Find ", target: "b" }
        }
    }

    let html = Harness::new(app).html();

    assert!(html.contains("<span>Search</span>"), "{html}");
    assert!(html.contains("<span>Find</span>"), "{html}");
}

// ---------------------------------------------------------------------------------------------
// Requests and status

#[test]
fn typing_loads_then_shows_sanitized_results() {
    let mut app = Harness::new(search_app);
    search_for(&mut app, "  start ");

    assert_eq!(queries(), ["start"]);
    assert_eq!(status(&app), "Searching…");
    assert_eq!(data_status(&app).as_deref(), Some("loading"));
    assert!(retry_hidden(&app));

    respond(&mut app, 0, Ok(pages()));

    assert_eq!(
        result_links(&app),
        ["/docs/start", "https://example.com/docs/theming"]
    );
    assert_eq!(status(&app), "Results found: 2");
    assert_eq!(data_status(&app).as_deref(), Some("results"));
    assert!(retry_hidden(&app));

    let html = app.html();
    assert!(html.contains("Getting started</span>"), "{html}");
    assert!(html.contains("First steps</span>"), "{html}");
    assert!(!html.contains("javascript:"), "{html}");
    assert_eq!(
        opening_tags(&html, "span")
            .iter()
            .filter(|attributes| {
                attribute(attributes, "class").as_deref()
                    == Some("ui-search-dialog__result-description")
            })
            .count(),
        1
    );
}

#[test]
fn a_newer_query_drops_the_stale_response() {
    let mut app = Harness::new(search_app);
    search_for(&mut app, "the");
    let field = app.find("oninput", FIELD);
    app.input(field, "theme");

    assert_eq!(queries(), ["the", "theme"]);

    respond(&mut app, 0, Ok(vec![SearchResult::new("Stale", "/stale")]));
    assert_eq!(result_links(&app), Vec::<String>::new());
    assert_eq!(status(&app), "Searching…");

    respond(
        &mut app,
        1,
        Ok(vec![SearchResult::new("Theming", "/theming")]),
    );
    assert_eq!(result_links(&app), ["/theming"]);
    assert_eq!(status(&app), "Results found: 1");
}

#[test]
fn a_failure_shows_retry_which_runs_the_query_again() {
    let mut app = Harness::new(search_app);
    search_for(&mut app, "start");
    respond(&mut app, 0, Err("offline".to_string()));

    assert_eq!(status(&app), "Search could not be loaded.");
    assert_eq!(data_status(&app).as_deref(), Some("error"));
    assert!(!retry_hidden(&app));

    let retry = app.find("onclick", RETRY);
    app.click(retry, Pointer::primary());

    assert_eq!(queries(), ["start", "start"]);
    assert_eq!(status(&app), "Searching…");
    assert!(retry_hidden(&app));

    respond(&mut app, 1, Ok(vec![SearchResult::new("Start", "/start")]));
    assert_eq!(result_links(&app), ["/start"]);
}

#[test]
fn empty_results_and_blank_queries() {
    let mut app = Harness::new(search_app);
    search_for(&mut app, "zzz");
    respond(
        &mut app,
        0,
        Ok(vec![SearchResult::new("Unsafe", "data:text/html,hi")]),
    );

    assert_eq!(status(&app), "No results found.");
    assert_eq!(data_status(&app).as_deref(), Some("empty"));

    let field = app.find("oninput", FIELD);
    app.input(field, " \u{a0} ");

    assert_eq!(
        queries(),
        ["zzz"],
        "a blank query never reaches the provider"
    );
    assert_eq!(status(&app), "");
    assert_eq!(data_status(&app).as_deref(), Some("idle"));
}

#[test]
fn composition_waits_for_the_last_character() {
    let mut app = Harness::new(search_app);
    open_with_trigger(&mut app);
    let field = app.find("oninput", FIELD);

    app.composition(field, "compositionstart");
    app.input(field, "日");
    assert_eq!(queries(), Vec::<String>::new());

    app.composition(field, "compositionend");
    assert_eq!(queries(), ["日"]);
}

#[test]
fn closing_ends_the_session_and_reopening_starts_a_fresh_request() {
    let mut app = Harness::new(search_app);
    search_for(&mut app, "start");
    respond(&mut app, 0, Ok(vec![SearchResult::new("Start", "/start")]));

    let close = app.find("onclick", CLOSE);
    app.click(close, Pointer::primary());

    assert!(!is_open(&app));
    assert_eq!(result_links(&app), Vec::<String>::new());
    assert_eq!(status(&app), "");
    assert_eq!(data_status(&app).as_deref(), Some("idle"));

    open_with_trigger(&mut app);
    assert_eq!(queries(), ["start", "start"], "the kept query runs again");
    assert_eq!(status(&app), "Searching…");
}

#[test]
fn closing_while_loading_ignores_the_late_response() {
    let mut app = Harness::new(search_app);
    search_for(&mut app, "start");

    let root = app.find("onkeydown", DIALOG_CLASS);
    assert!(app.key(root, press(Key::Escape)));
    assert!(!is_open(&app));

    respond(&mut app, 0, Ok(vec![SearchResult::new("Start", "/start")]));
    assert_eq!(result_links(&app), Vec::<String>::new());
    assert_eq!(data_status(&app).as_deref(), Some("idle"));
}

#[test]
fn the_controller_refreshes_the_open_query() {
    fn app() -> Element {
        let dialog = use_search_dialog();

        rsx! {
            button { id: dialog.status().as_str(), onclick: move |_| dialog.refresh() }
            SearchDialogTrigger { dialog, fallback_href: "/search", target: "site-search" }
            SearchDialog { dialog, id: "site-search", search }
        }
    }

    let mut app = Harness::new(app);
    search_for(&mut app, "start");
    respond(&mut app, 0, Ok(vec![SearchResult::new("Start", "/start")]));

    let refresh = app.find("onclick", ("id", "results"));
    app.click(refresh, Pointer::primary());

    assert_eq!(queries(), ["start", "start"]);
    assert!(app.try_find("onclick", ("id", "loading")).is_some());
}

#[test]
fn labels_override_every_text() {
    fn app() -> Element {
        let dialog = use_search_dialog();

        rsx! {
            SearchDialogTrigger { dialog, fallback_href: "/search", target: "site-search" }
            SearchDialog {
                dialog,
                id: "site-search",
                labels: SearchDialogLabels {
                    loading: Some("Loading…".into()),
                    results: Some("{count} pages ({count})".into()),
                    failure: Some(" Offline. ".into()),
                    ..SearchDialogLabels::default()
                },
                search,
            }
        }
    }

    let mut app = Harness::new(app);
    search_for(&mut app, "a");
    assert_eq!(status(&app), "Loading…");

    respond(
        &mut app,
        0,
        Ok(vec![
            SearchResult::new("A", "/a"),
            SearchResult::new("B", "/b"),
        ]),
    );
    assert_eq!(status(&app), "2 pages (2)");

    let field = app.find("oninput", FIELD);
    app.input(field, "b");
    respond(&mut app, 1, Err(String::new()));
    assert_eq!(status(&app), "Offline.");
    assert_eq!(
        attribute(&dialog(&app.html()), "data-failure-label").as_deref(),
        Some("Offline.")
    );
}

// ---------------------------------------------------------------------------------------------
// Keyboard and following results

#[test]
fn arrows_move_between_results_and_enter_follows_the_first() {
    fn app() -> Element {
        provide_recording_document();
        search_app()
    }

    let mut app = Harness::new(app);
    let field = app.find("oninput", FIELD);

    assert!(
        !app.key(field, press(Key::ArrowDown)),
        "nothing to move to yet"
    );
    assert!(!app.key(field, press(Key::Enter)));

    search_for(&mut app, "docs");
    respond(
        &mut app,
        0,
        Ok(vec![
            SearchResult::new("Start", "/start"),
            SearchResult::new("Theming", "/theming"),
        ]),
    );

    assert!(app.key(field, press(Key::ArrowDown)));
    assert!(app.key(field, press(Key::ArrowUp)));
    assert!(!app.key(field, press(Key::ArrowDown).with(Modifiers::SHIFT)));
    assert!(!app.key(field, press(Key::Enter).composing()));
    assert!(!app.key(field, press(Key::Enter).with(Modifiers::CONTROL)));
    assert_eq!(follow_messages(), Vec::<serde_json::Value>::new());

    assert!(app.key(field, press(Key::Enter)));
    assert_eq!(follow_messages(), [serde_json::json!("site-search")]);

    let link = app.find("onkeydown", ("href", "/theming"));
    assert!(app.key(link, press(Key::ArrowDown)));
    assert!(app.key(link, press(Key::ArrowUp)));
    assert!(
        !app.key(link, press(Key::Enter)),
        "the link itself handles Enter"
    );
    assert!(
        app.key(
            link,
            press(Key::Character("k".to_string())).with(Modifiers::CONTROL)
        ),
        "the shortcut returns to the field"
    );
    assert!(is_open(&app));
}

#[test]
fn the_shortcut_inside_the_field_keeps_the_browser_default_away() {
    let mut app = Harness::new(search_app);
    open_with_trigger(&mut app);
    let field = app.find("oninput", FIELD);
    let k = || press(Key::Character("K".to_string()));

    assert!(app.key(field, k().with(Modifiers::META)));
    assert!(!app.key(field, k().with(Modifiers::META | Modifiers::CONTROL)));
    assert!(!app.key(field, k().with(Modifiers::META | Modifiers::SHIFT)));
    assert!(is_open(&app));
}

#[test]
fn escape_while_composing_keeps_the_dialog_open() {
    let mut app = Harness::new(search_app);
    open_with_trigger(&mut app);
    let field = app.find("oninput", FIELD);

    app.key(field, press(Key::Escape).composing());
    assert!(is_open(&app));

    app.key(field, press(Key::Escape));
    assert!(!is_open(&app));
}

#[test]
fn plain_result_clicks_close_and_modified_clicks_keep_it_open() {
    let mut app = Harness::new(search_app);
    search_for(&mut app, "start");
    respond(&mut app, 0, Ok(vec![SearchResult::new("Start", "/start")]));
    let link = app.find("onclick", ("href", "/start"));

    for pointer in [
        Pointer::primary().with(Modifiers::META),
        Pointer::primary().with(Modifiers::CONTROL),
        Pointer::primary().with(Modifiers::SHIFT),
        Pointer::auxiliary(),
    ] {
        assert!(!app.click(link, pointer), "the link opens normally");
        assert!(is_open(&app));
    }

    assert!(
        !app.click(link, Pointer::primary()),
        "the link still navigates"
    );
    assert!(!is_open(&app));
}

// ---------------------------------------------------------------------------------------------
// Ctrl+K and Command+K

#[test]
fn the_shortcut_listener_announces_the_hint_and_opens_the_dialog() {
    fn app() -> Element {
        provide_recording_document();
        search_app()
    }

    let mut app = Harness::new(app);
    assert_eq!(shortcut_messages(), [serde_json::json!("site-search")]);
    assert_eq!(attribute(&trigger(&app.html()), "aria-keyshortcuts"), None);

    report(&mut app, serde_json::json!(["ready", "MacIntel"]));
    let html = app.html();
    let link = trigger(&html);
    assert_eq!(
        attribute(&link, "aria-keyshortcuts").as_deref(),
        Some("Control+K Meta+K")
    );
    assert_eq!(attribute(&link, "data-shortcut").as_deref(), Some(""));
    assert_eq!(slot_text(&html, "search-dialog-shortcut"), "⌘K");

    report(&mut app, serde_json::json!(["open", ""]));
    assert!(is_open(&app));
    assert_eq!(queries(), Vec::<String>::new(), "an empty query stays idle");

    let root = app.find("onkeydown", DIALOG_CLASS);
    app.key(root, press(Key::Escape));
    assert!(!is_open(&app));
    assert_eq!(
        shortcut_messages(),
        [
            serde_json::json!("site-search"),
            serde_json::json!("restore")
        ],
        "focus returns to what had it before the shortcut"
    );

    // A trigger-opened session restores focus through the trigger instead.
    open_with_trigger(&mut app);
    app.key(root, press(Key::Escape));
    assert_eq!(shortcut_messages().len(), 2);
}

#[test]
fn turning_the_shortcut_off_removes_the_listener_and_the_hint() {
    fn app() -> Element {
        provide_recording_document();
        let dialog = use_search_dialog();

        rsx! {
            SearchDialogTrigger { dialog, fallback_href: "/search", target: "site-search" }
            SearchDialog { dialog, id: "site-search", search, shortcut: false }
        }
    }

    let app = Harness::new(app);
    let html = app.html();

    assert_eq!(shortcut_messages(), Vec::<serde_json::Value>::new());
    assert_eq!(attribute(&dialog(&html), "data-shortcut"), None);
    assert_eq!(
        attribute(&trigger(&html), "data-ready").as_deref(),
        Some("")
    );
    assert_eq!(attribute(&trigger(&html), "aria-keyshortcuts"), None);
    assert_eq!(attribute(&trigger(&html), "data-shortcut"), None);
}

#[test]
fn unmounting_the_dialog_stops_the_listener_and_returns_the_trigger_to_a_link() {
    fn app() -> Element {
        provide_recording_document();
        let dialog = use_search_dialog();
        let mut mounted = use_signal(|| true);
        let toggle = "toggle";

        rsx! {
            button { id: toggle, onclick: move |_| mounted.toggle() }
            SearchDialogTrigger { dialog, fallback_href: "/search", target: "site-search" }
            if mounted() {
                SearchDialog { dialog, id: "site-search", search }
            }
        }
    }

    let mut app = Harness::new(app);
    report(&mut app, serde_json::json!(["ready", "Win32"]));
    assert_eq!(slot_text(&app.html(), "search-dialog-shortcut"), "Ctrl K");
    assert_eq!(
        attribute(&trigger(&app.html()), "data-shortcut").as_deref(),
        Some("")
    );

    let toggle = app.find("onclick", ("id", "toggle"));
    app.click(toggle, Pointer::primary());

    let html = app.html();
    let link = trigger(&html);
    assert_eq!(attribute(&link, "role"), None);
    assert_eq!(attribute(&link, "data-ready"), None);
    assert_eq!(attribute(&link, "data-shortcut"), None);
    assert_eq!(
        shortcut_messages(),
        [serde_json::json!("site-search"), serde_json::json!("stop")]
    );

    let id = app.find("onclick", TRIGGER);
    assert!(
        !app.click(id, Pointer::primary()),
        "the link navigates again"
    );
}
