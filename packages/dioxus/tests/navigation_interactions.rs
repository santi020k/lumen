//! Interaction tests for the navigation components: clicks, keys, and input dispatched through a
//! virtual DOM with a minimal test event converter.
//!
//! Paths that wait on timers (copy feedback reset, announcements, the load guard) need an async
//! runtime with timers and are covered by the unit tests of their pure logic instead.
// cspell:words Deque Deutsch Unsync

mod support;

use std::cell::RefCell;
use std::collections::VecDeque;
use std::future::Future;
use std::pin::Pin;
use std::rc::Rc;
use std::task::{Context, Poll};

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
struct TestInput(String);

impl HasFileData for TestInput {
    fn files(&self) -> Vec<FileData> {
        Vec::new()
    }
}

impl HasFormData for TestInput {
    fn value(&self) -> String {
        self.0.clone()
    }

    fn valid(&self) -> bool {
        true
    }

    fn values(&self) -> Vec<(String, FormValue)> {
        Vec::new()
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

/// A mounted element that records focus requests by its mount order, like a browser element.
#[derive(Clone)]
struct TestMounted {
    index: usize,
    focused: Rc<RefCell<Vec<usize>>>,
}

impl RenderedElementBacking for TestMounted {
    fn as_any(&self) -> &dyn std::any::Any {
        self
    }

    fn set_focus(&self, focus: bool) -> Pin<Box<dyn Future<Output = MountedResult<()>>>> {
        if focus {
            self.focused.borrow_mut().push(self.index);
        }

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
                .downcast::<TestInput>()
                .cloned()
                .expect("a test input"),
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

/// A mounted app whose listeners can be fired in creation order.
struct Harness {
    dom: VirtualDom,
    listeners: Vec<(String, ElementId)>,
}

impl Harness {
    fn new(app: fn() -> Element) -> Self {
        dioxus::html::set_event_converter(Box::new(TestConverter));

        let mut dom = VirtualDom::new(app);
        let mutations = dom.rebuild_to_vec();
        let mut harness = Self {
            dom,
            listeners: Vec::new(),
        };

        harness.record(mutations.edits);
        harness.settle();
        harness
    }

    /// Like [`Harness::new`], but dispatches `mounted` events right after the first edits and
    /// before any effect runs, the order dioxus-web uses when it flushes edits. Focus requests on
    /// those elements land in `focused`, by mount order.
    fn new_like_web(app: fn() -> Element, focused: &Rc<RefCell<Vec<usize>>>) -> Self {
        dioxus::html::set_event_converter(Box::new(TestConverter));

        let mut dom = VirtualDom::new(app);
        let mutations = dom.rebuild_to_vec();
        let mut harness = Self {
            dom,
            listeners: Vec::new(),
        };

        harness.record(mutations.edits);

        let mounted: Vec<ElementId> = harness
            .listeners
            .iter()
            .filter(|(name, _)| name == "mounted")
            .map(|(_, id)| *id)
            .collect();

        for (index, id) in mounted.into_iter().enumerate() {
            let element = TestMounted {
                index,
                focused: Rc::clone(focused),
            };
            let data: Rc<dyn std::any::Any> = Rc::new(PlatformEventData::new(Box::new(element)));
            harness
                .dom
                .runtime()
                .handle_event("mounted", Event::new(data, false), id);
        }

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

    /// Runs effects and re-renders until nothing is left to do.
    fn settle(&mut self) {
        for _ in 0..16 {
            let mutations = self.dom.render_immediate_to_vec();
            self.record(mutations.edits);
        }
    }

    fn listener(&self, name: &str, nth: usize) -> ElementId {
        self.listeners
            .iter()
            .filter(|(listener, _)| listener == name)
            .nth(nth)
            .map_or_else(|| panic!("no {name} listener #{nth}"), |(_, id)| *id)
    }

    fn fire(&mut self, name: &str, nth: usize, data: Box<dyn std::any::Any>) {
        let id = self.listener(name, nth);
        let data: Rc<dyn std::any::Any> = Rc::new(PlatformEventData::new(data));
        self.dom
            .runtime()
            .handle_event(name, Event::new(data, true), id);
        self.settle();
    }

    fn click(&mut self, nth: usize) {
        self.fire("click", nth, Box::new(TestMouse));
    }

    fn key(&mut self, nth: usize, key: Key) {
        self.fire("keydown", nth, Box::new(TestKey(key)));
    }

    fn html(&self) -> String {
        dioxus_ssr::render(&self.dom)
    }

    fn attributes(&self, tag: &str, key: &str) -> Vec<Option<String>> {
        opening_tags(&self.html(), tag)
            .iter()
            .map(|attributes| attribute(attributes, key))
            .collect()
    }
}

fn some(values: &[&str]) -> Vec<Option<String>> {
    values
        .iter()
        .map(|value| Some((*value).to_string()))
        .collect()
}

#[test]
fn toggles_flip_on_click() {
    let mut app = Harness::new(|| rsx! { Toggle { "Bold" } });

    assert_eq!(app.attributes("button", "aria-pressed"), some(&["false"]));
    app.click(0);
    assert_eq!(app.attributes("button", "aria-pressed"), some(&["true"]));
    app.click(0);
    assert_eq!(app.attributes("button", "aria-pressed"), some(&["false"]));
}

#[test]
fn controlled_toggles_only_report() {
    fn app() -> Element {
        let mut reports = use_signal(Vec::<bool>::new);

        rsx! {
            Toggle { pressed: false, on_pressed_change: move |next| reports.write().push(next), "Bold" }
            p { "{reports:?}" }
        }
    }

    let mut app = Harness::new(app);
    app.click(0);
    assert_eq!(app.attributes("button", "aria-pressed"), some(&["false"]));
    assert!(app.html().contains("<p>[true]</p>"), "{}", app.html());
}

#[test]
fn motion_toggles_share_one_pause_and_respect_a_prevented_click() {
    fn app() -> Element {
        let motion = use_motion_toggle(None);

        rsx! {
            MotionToggle {}
            MotionToggle { storage_key: "site", onclick: |event: MouseEvent| event.prevent_default() }
            div { "data-ui-motion": motion.paused().then_some("reduce") }
        }
    }

    // Without a document, as on Dioxus Native, the shared state is all there is.
    let mut app = Harness::new(app);
    app.click(1);
    assert_eq!(
        app.attributes("button", "aria-pressed"),
        some(&["false", "false"])
    );
    app.click(0);
    assert_eq!(
        app.attributes("button", "aria-pressed"),
        some(&["true", "true"])
    );
    assert_eq!(app.attributes("div", "data-ui-motion"), some(&["reduce"]));
    app.click(0);
    assert_eq!(
        app.attributes("button", "aria-pressed"),
        some(&["false", "false"])
    );
    assert_eq!(app.attributes("div", "data-ui-motion"), vec![None]);
}

#[test]
fn toggle_group_arrows_move_the_tab_stop_past_disabled_toggles() {
    let mut app = Harness::new(|| {
        rsx! {
            ToggleGroup { aria_label: "Style", role: "group",
                Toggle { "Bold" }
                Toggle { disabled: true, "Italic" }
                Toggle { "Underline" }
            }
        }
    });

    assert_eq!(
        app.attributes("button", "tabindex"),
        some(&["0", "-1", "-1"])
    );
    app.key(0, Key::ArrowRight);
    assert_eq!(
        app.attributes("button", "tabindex"),
        some(&["-1", "-1", "0"])
    );
    app.key(2, Key::ArrowRight);
    assert_eq!(
        app.attributes("button", "tabindex"),
        some(&["0", "-1", "-1"])
    );
    app.key(0, Key::End);
    assert_eq!(
        app.attributes("button", "tabindex"),
        some(&["-1", "-1", "0"])
    );
    app.key(2, Key::Home);
    assert_eq!(
        app.attributes("button", "tabindex"),
        some(&["0", "-1", "-1"])
    );
}

#[test]
fn menubar_arrow_left_wraps_to_the_last_item() {
    let mut app = Harness::new(|| {
        rsx! {
            Menubar { aria_label: "Application",
                MenubarItem { "File" }
                MenubarItem { "Edit" }
                MenubarItem { "View" }
            }
        }
    });

    app.key(0, Key::ArrowLeft);
    assert_eq!(
        app.attributes("button", "tabindex"),
        some(&["-1", "-1", "0"])
    );
    app.key(2, Key::ArrowDown);
    assert_eq!(
        app.attributes("button", "tabindex"),
        some(&["0", "-1", "-1"])
    );
    // Keys that do not move focus leave the tab stop alone.
    app.key(0, Key::Enter);
    assert_eq!(
        app.attributes("button", "tabindex"),
        some(&["0", "-1", "-1"])
    );
}

#[test]
fn pagination_reports_the_chosen_page() {
    fn reporting() -> Element {
        let mut pages = use_signal(Vec::<u64>::new);

        rsx! {
            Pagination { current: 5, total: 10, on_page_change: move |page| pages.write().push(page) }
            p { {pages.read().iter().map(u64::to_string).collect::<Vec<_>>().join(" ")} }
        }
    }

    fn stateful() -> Element {
        let mut page = use_signal(|| 5_u64);

        rsx! {
            Pagination { current: page(), total: 10, on_page_change: move |next| page.set(next) }
        }
    }

    // Every link reports its page: previous (4), 1, 4, 5, 6, 10, and next (6).
    let mut app = Harness::new(reporting);
    let links = app
        .listeners
        .iter()
        .filter(|(name, _)| name == "click")
        .count();
    assert_eq!(links, 7);

    for nth in 0..links {
        app.click(nth);
    }

    let html = app.html();
    let start = html.find("<p>").expect("report") + 3;
    let end = html[start..].find("</p>").expect("report end") + start;
    let reported: Vec<u64> = html[start..end]
        .split(' ')
        .map(|page| page.parse().expect("a page number"))
        .collect();
    let mut sorted = reported.clone();
    sorted.sort_unstable();
    assert_eq!(sorted, vec![1, 4, 4, 5, 6, 6, 10]);

    // Choosing the last page moves `aria-current` there.
    let last = reported
        .iter()
        .position(|page| *page == 10)
        .expect("page 10");
    let mut app = Harness::new(stateful);
    app.click(last);
    let current = opening_tags(&app.html(), "a")
        .iter()
        .find(|attributes| attribute(attributes, "aria-current").is_some())
        .and_then(|attributes| attribute(attributes, "aria-label"));
    assert_eq!(current, Some("Page 10".to_string()));
}

#[test]
fn site_header_menu_opens_and_closes_with_escape() {
    let mut app = Harness::new(|| {
        rsx! {
            SiteHeader {
                a { href: "/", "Home" }
            }
        }
    });
    let state = |app: &Harness| app.attributes("header", "data-state");

    assert_eq!(state(&app), some(&["closed"]));
    // The toggle is the first click listener; the navigation is the second.
    app.click(0);
    assert_eq!(state(&app), some(&["open"]));
    assert_eq!(app.attributes("button", "aria-expanded"), some(&["true"]));
    app.key(0, Key::Escape);
    assert_eq!(state(&app), some(&["closed"]));
    app.click(0);
    app.click(1);
    assert_eq!(state(&app), some(&["closed"]));
}

thread_local! {
    /// Values the site header sheet scripts on this test thread were sent, in order.
    static SHEET_SENT: RefCell<Vec<serde_json::Value>> = const { RefCell::new(Vec::new()) };
    /// The site header sheet scripts that ran on this test thread.
    static SHEET_SCRIPTS: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
}

/// An evaluator for a script the test document cannot run, like Dioxus Native.
struct Unsupported;

impl Evaluator for Unsupported {
    fn send(&self, _: serde_json::Value) -> Result<(), EvalError> {
        Err(EvalError::Unsupported)
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Ready(Err(EvalError::Unsupported))
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Ready(Err(EvalError::Unsupported))
    }
}

/// The site header sheet script in a browser whose popover reports `states` in order. It records
/// what it is sent.
struct SheetEvaluator {
    states: VecDeque<bool>,
}

impl Evaluator for SheetEvaluator {
    fn send(&self, value: serde_json::Value) -> Result<(), EvalError> {
        SHEET_SENT.with(|sent| sent.borrow_mut().push(value));
        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        self.states.pop_front().map_or(Poll::Pending, |open| {
            Poll::Ready(Ok(serde_json::Value::Bool(open)))
        })
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Pending
    }
}

/// A document that runs only the site header sheet script, which reports `states`.
struct SheetDocument {
    owner: Owner<UnsyncStorage>,
    states: &'static [bool],
}

impl Document for SheetDocument {
    fn eval(&self, script: String) -> Eval {
        let evaluator: Box<dyn Evaluator> = if script.contains("site-header-close") {
            SHEET_SCRIPTS.with(|scripts| scripts.borrow_mut().push(script));
            Box::new(SheetEvaluator {
                states: self.states.iter().copied().collect(),
            })
        } else {
            Box::new(Unsupported)
        };

        Eval::new(self.owner.insert(evaluator))
    }
}

fn provide_sheet_document(states: &'static [bool]) {
    use_context_provider(|| {
        Rc::new(SheetDocument {
            owner: UnsyncStorage::owner(),
            states,
        }) as Rc<dyn Document>
    });
}

fn clear_sheet_records() {
    SHEET_SENT.with(|sent| sent.borrow_mut().clear());
    SHEET_SCRIPTS.with(|scripts| scripts.borrow_mut().clear());
}

#[test]
fn site_header_sheet_mirrors_the_popover_its_script_reports() {
    fn closed() -> Element {
        provide_sheet_document(&[false]);

        rsx! {
            SiteHeader { collapse: SiteHeaderCollapse::Sheet, id: "top",
                a { href: "/", "Home" }
            }
        }
    }

    fn opened() -> Element {
        provide_sheet_document(&[false, true]);

        rsx! {
            SiteHeader { collapse: SiteHeaderCollapse::Sheet, id: "top",
                a { href: "/", "Home" }
            }
        }
    }

    clear_sheet_records();
    let mut app = Harness::new(closed);
    assert_eq!(app.attributes("header", "data-state"), some(&["closed"]));
    // The toggle, then the close button, which has no expanded state.
    assert_eq!(
        app.attributes("button", "aria-expanded"),
        vec![Some("false".to_string()), None]
    );
    // The browser opens the sheet through `popovertarget`, so a click changes nothing in Rust
    // until the script reports the popover.
    app.click(0);
    assert_eq!(app.attributes("header", "data-state"), some(&["closed"]));
    // The panel id travels through the eval channel, never inside the script.
    assert_eq!(
        SHEET_SENT.with(|sent| sent.borrow().clone()),
        vec![serde_json::json!("top-panel")]
    );
    assert!(SHEET_SCRIPTS.with(|scripts| {
        let scripts = scripts.borrow();
        scripts.len() == 1 && !scripts[0].contains("top-panel")
    }));

    let app = Harness::new(opened);
    assert_eq!(app.attributes("header", "data-state"), some(&["open"]));
    assert_eq!(
        app.attributes("button", "aria-expanded"),
        vec![Some("true".to_string()), None]
    );
}

#[test]
fn site_header_sheet_stops_its_script_when_it_unmounts() {
    fn app() -> Element {
        provide_sheet_document(&[false]);
        let mut shown = use_signal(|| true);

        rsx! {
            button { onclick: move |_| shown.set(false), "Remove header" }
            if shown() {
                SiteHeader { collapse: SiteHeaderCollapse::Sheet, id: "top",
                    a { href: "/", "Home" }
                }
            }
        }
    }

    clear_sheet_records();
    let mut app = Harness::new(app);
    assert_eq!(app.attributes("header", "data-state"), some(&["closed"]));
    app.click(0);
    assert_eq!(app.attributes("header", "data-state"), some(&[]));
    assert_eq!(
        SHEET_SENT.with(|sent| sent.borrow().clone()),
        vec![serde_json::json!("top-panel"), serde_json::json!("stop")]
    );
}

#[test]
fn site_header_panel_runs_no_sheet_script() {
    fn app() -> Element {
        provide_sheet_document(&[true]);

        rsx! {
            SiteHeader { id: "top",
                a { href: "/", "Home" }
            }
        }
    }

    clear_sheet_records();
    let mut app = Harness::new(app);
    assert!(SHEET_SCRIPTS.with(|scripts| scripts.borrow().is_empty()));
    assert_eq!(app.attributes("header", "data-state"), some(&["closed"]));
    app.click(0);
    assert_eq!(app.attributes("header", "data-state"), some(&["open"]));
}

thread_local! {
    /// The scripts the theme toggles on this test thread ran, with what each one was sent.
    static THEME_SENT: RefCell<Vec<(String, serde_json::Value)>> = const { RefCell::new(Vec::new()) };
    /// The themes the toggles on this test thread asked for, in order.
    static THEME_CHANGES: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
}

/// The theme dots script in a browser that answers with `answer`, or never when it is `None`.
struct ThemeDotsEvaluator {
    script: String,
    answer: Option<bool>,
}

impl Evaluator for ThemeDotsEvaluator {
    fn send(&self, value: serde_json::Value) -> Result<(), EvalError> {
        THEME_SENT.with(|sent| sent.borrow_mut().push((self.script.clone(), value)));
        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Pending
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        self.answer.map_or(Poll::Pending, |answer| {
            Poll::Ready(Ok(serde_json::Value::Bool(answer)))
        })
    }
}

/// A document whose scripts answer in order; later scripts are unsupported, like Dioxus Native.
struct ThemeDocument {
    owner: Owner<UnsyncStorage>,
    answers: RefCell<VecDeque<Option<bool>>>,
}

impl Document for ThemeDocument {
    fn eval(&self, script: String) -> Eval {
        let evaluator: Box<dyn Evaluator> = match self.answers.borrow_mut().pop_front() {
            Some(answer) => Box::new(ThemeDotsEvaluator { script, answer }),
            None => Box::new(Unsupported),
        };

        Eval::new(self.owner.insert(evaluator))
    }
}

fn provide_theme_document(answers: &'static [Option<bool>]) {
    use_context_provider(|| {
        Rc::new(ThemeDocument {
            owner: UnsyncStorage::owner(),
            answers: RefCell::new(answers.iter().copied().collect()),
        }) as Rc<dyn Document>
    });
}

fn record_theme(next: String) {
    THEME_CHANGES.with(|changes| changes.borrow_mut().push(next));
}

fn theme_changes() -> Vec<String> {
    THEME_CHANGES.with(|changes| changes.borrow().clone())
}

fn clear_theme_records() {
    THEME_SENT.with(|sent| sent.borrow_mut().clear());
    THEME_CHANGES.with(|changes| changes.borrow_mut().clear());
}

#[test]
fn theme_toggle_switches_at_once_without_a_transition() {
    fn app() -> Element {
        provide_theme_document(&[None]);

        rsx! { ThemeToggle { on_value_change: record_theme } }
    }

    clear_theme_records();
    let mut app = Harness::new(app);
    assert_eq!(
        app.attributes("button", "data-ui-theme-dots-origin"),
        vec![None]
    );
    app.click(0);
    assert_eq!(app.attributes("button", "aria-pressed"), some(&["true"]));
    assert_eq!(theme_changes(), ["dark"]);
    assert!(THEME_SENT.with(|sent| sent.borrow().is_empty()));
}

#[test]
fn theme_toggle_dots_switch_the_theme_when_their_script_answers() {
    fn app() -> Element {
        // The browser is ready, then ignores a press, then has no scripts at all.
        provide_theme_document(&[Some(true), Some(false)]);

        rsx! {
            ThemeToggle { transition: ThemeToggleTransition::Dots, on_value_change: record_theme }
        }
    }

    clear_theme_records();
    let mut app = Harness::new(app);
    let origin = app.attributes("button", "data-ui-theme-dots-origin")[0]
        .clone()
        .expect("the button marks where the dots start");

    app.click(0);
    assert_eq!(app.attributes("button", "aria-pressed"), some(&["true"]));
    assert_eq!(theme_changes(), ["dark"]);
    // The marker travels through the eval channel, never inside the script.
    THEME_SENT.with(|sent| {
        let sent = sent.borrow();
        assert_eq!(sent.len(), 1);
        assert!(!sent[0].0.contains(&origin));
        assert_eq!(sent[0].1, serde_json::json!(origin));
    });

    app.click(0);
    assert_eq!(app.attributes("button", "aria-pressed"), some(&["true"]));
    assert_eq!(theme_changes(), ["dark"]);

    app.click(0);
    assert_eq!(app.attributes("button", "aria-pressed"), some(&["false"]));
    assert_eq!(theme_changes(), ["dark", "light"]);
}

#[test]
fn theme_toggle_dots_change_the_theme_once_when_the_press_removes_the_toggle() {
    fn app() -> Element {
        provide_theme_document(&[None]);
        let mut shown = use_signal(|| true);

        rsx! {
            button { onclick: move |_| shown.set(false), "Close menu" }
            if shown() {
                ThemeToggle { transition: ThemeToggleTransition::Dots, on_value_change: record_theme }
            }
        }
    }

    clear_theme_records();
    let mut app = Harness::new(app);

    // A second press while the browser prepares the dots is ignored.
    app.click(1);
    app.click(1);
    assert_eq!(theme_changes(), Vec::<String>::new());
    assert_eq!(THEME_SENT.with(|sent| sent.borrow().len()), 1);

    app.click(0);
    assert_eq!(theme_changes(), ["dark"]);
}

#[test]
fn theme_and_language_toggles_cycle() {
    fn app() -> Element {
        let mut theme = use_signal(|| "light".to_string());

        rsx! {
            ThemeToggle { value: theme(), on_value_change: move |next| theme.set(next) }
            LanguageToggle {
                locales: vec![
                    LanguageToggleLocale::new("English", "en"),
                    LanguageToggleLocale::new("Español", "es"),
                    LanguageToggleLocale::new("Deutsch", "de"),
                ],
            }
            p { "{theme}" }
        }
    }

    let mut app = Harness::new(app);
    app.click(0);
    assert!(app.html().contains("<p>dark</p>"));
    assert_eq!(
        app.attributes("button", "aria-pressed")[0],
        Some("true".to_string())
    );
    app.click(0);
    assert!(app.html().contains("<p>light</p>"));

    let language = |app: &Harness| app.attributes("button", "data-ui-language-value")[1].clone();
    assert_eq!(language(&app), Some("en".to_string()));
    app.click(1);
    assert_eq!(language(&app), Some("es".to_string()));
    app.click(1);
    app.click(1);
    assert_eq!(language(&app), Some("en".to_string()));
}

#[test]
fn command_filters_items_and_shows_the_empty_message() {
    let mut app = Harness::new(|| {
        rsx! {
            Command {
                CommandInput { aria_label: "Search" }
                CommandItem { "Open documentation" }
                CommandItem { value: "theme dark light", "Toggle theme" }
                CommandEmpty { "No results" }
            }
        }
    });
    let hidden = |app: &Harness| {
        let mut values = app.attributes("button", "hidden");
        values.extend(app.attributes("p", "hidden"));
        values
    };

    assert_eq!(hidden(&app), vec![None, None, Some(String::new())]);
    app.fire("input", 0, Box::new(TestInput("  DARK ".to_string())));
    assert_eq!(
        hidden(&app),
        vec![Some(String::new()), None, Some(String::new())]
    );
    app.fire("input", 0, Box::new(TestInput("nothing".to_string())));
    assert_eq!(
        hidden(&app),
        vec![Some(String::new()), Some(String::new()), None]
    );
    app.fire("input", 0, Box::new(TestInput(String::new())));
    assert_eq!(hidden(&app), vec![None, None, Some(String::new())]);
}

#[test]
fn swipe_cards_commit_once_from_keys_or_buttons() {
    fn app() -> Element {
        let mut swipes = use_signal(Vec::<&'static str>::new);

        rsx! {
            SwipeCard { on_swipe: move |direction: SwipeCardDirection| swipes.write().push(direction.as_str()), "Card" }
            p { {swipes.read().join(" ")} }
        }
    }

    let mut app = Harness::new(app);
    app.key(0, Key::ArrowLeft);
    let html = app.html();
    assert!(html.contains("<p>start</p>"), "{html}");
    let root = &opening_tags(&html, "div")[0];
    assert_eq!(attribute(root, "data-state"), Some("swiped".to_string()));
    assert_eq!(
        attribute(root, "data-swipe-direction"),
        Some("start".to_string())
    );
    assert!(
        attribute(root, "style")
            .is_some_and(|style| style.contains("--ui-swipe-card-offset:-72px"))
    );
    assert_eq!(
        app.attributes("button", "aria-disabled"),
        some(&["true", "true"])
    );
    assert!(html.contains(r#"role="status">Skip</span>"#), "{html}");

    // A swiped card ignores further input.
    app.key(0, Key::ArrowRight);
    app.click(1);
    assert!(app.html().contains("<p>start</p>"));
}

#[test]
fn swipe_card_buttons_commit_their_side() {
    fn app() -> Element {
        let mut swipes = use_signal(Vec::<&'static str>::new);

        rsx! {
            SwipeCard {
                dir: "rtl",
                end_action: SwipeCardAction { announcement: Some("Saved for later".to_string()), ..SwipeCardAction::new("Save") },
                on_swipe: move |direction: SwipeCardDirection| swipes.write().push(direction.as_str()),
                "Card"
            }
            p { {swipes.read().join(" ")} }
        }
    }

    let mut app = Harness::new(app);
    app.click(1);
    let html = app.html();
    assert!(html.contains("<p>end</p>"), "{html}");
    assert!(
        html.contains(r#"role="status">Saved for later</span>"#),
        "{html}"
    );
    // In right-to-left layouts the end side is to the left.
    let root = &opening_tags(&html, "div")[0];
    assert!(
        attribute(root, "style")
            .is_some_and(|style| style.contains("--ui-swipe-card-offset:-72px"))
    );
}

#[test]
fn speed_dial_trigger_toggles_and_actions_report() {
    fn app() -> Element {
        let mut chosen = use_signal(String::new);

        rsx! {
            SpeedDial {
                actions: vec![SpeedDialAction::new("Edit"), SpeedDialAction::new("Share").value("share")],
                on_action: move |value| chosen.set(value),
            }
            p { "{chosen}" }
        }
    }

    let mut app = Harness::new(app);
    let state = |app: &Harness| app.attributes("div", "data-state");

    assert_eq!(state(&app), some(&["closed"]));
    app.click(0);
    assert_eq!(state(&app), some(&["open"]));
    assert_eq!(
        app.attributes("button", "aria-expanded")[0],
        Some("true".to_string())
    );
    app.click(2);
    assert_eq!(state(&app), some(&["closed"]));
    assert!(app.html().contains("<p>share</p>"));
    app.click(0);
    app.key(0, Key::Escape);
    assert_eq!(state(&app), some(&["closed"]));
}

#[test]
fn selection_bar_clear_calls_the_handler() {
    fn app() -> Element {
        let mut cleared = use_signal(|| 0_u32);

        rsx! {
            SelectionBar { count: 2, clear_on_escape: true, on_clear: move |()| cleared += 1 }
            p { "{cleared}" }
        }
    }

    let mut app = Harness::new(app);
    app.click(0);
    assert!(app.html().contains("<p>1</p>"));
    app.key(0, Key::Escape);
    assert!(app.html().contains("<p>2</p>"));
}

#[test]
fn sidebar_items_ignore_clicks_while_disabled() {
    fn app() -> Element {
        let mut clicks = use_signal(|| 0_u32);

        rsx! {
            SidebarItem { href: "/a", label: "A", onclick: move |_| clicks += 1 }
            SidebarItem { disabled: true, href: "/b", label: "B", onclick: move |_| clicks += 10 }
            p { "{clicks}" }
        }
    }

    let mut app = Harness::new(app);
    app.click(0);
    app.click(1);
    assert!(app.html().contains("<p>1</p>"));
}

#[test]
fn roving_focus_reaches_items_mounted_before_their_effects_run() {
    fn menubar() -> Element {
        rsx! {
            Menubar { aria_label: "Application",
                MenubarItem { "File" }
                MenubarItem { "Edit" }
                MenubarItem { "View" }
            }
        }
    }

    fn toggle_group() -> Element {
        rsx! {
            ToggleGroup { aria_label: "Style", role: "group",
                Toggle { "Bold" }
                Toggle { disabled: true, "Italic" }
                Toggle { "Underline" }
            }
        }
    }

    fn navigation_menu() -> Element {
        rsx! {
            NavigationMenu { aria_label: "Primary",
                NavigationMenuLink { href: "/", "Home" }
                NavigationMenuLink { href: "/docs", "Docs" }
            }
        }
    }

    fn command() -> Element {
        rsx! {
            Command {
                CommandInput { aria_label: "Search" }
                CommandItem { "Open documentation" }
                CommandItem { "Toggle theme" }
            }
        }
    }

    /// An app, the key pressed on its first `keydown` listener, and the mount index that must
    /// receive focus.
    type Case = (fn() -> Element, Key, usize);

    let cases: [Case; 4] = [
        (menubar, Key::ArrowRight, 1),
        // The disabled toggle is skipped.
        (toggle_group, Key::ArrowRight, 2),
        (navigation_menu, Key::End, 1),
        // The search field mounts first; ArrowDown moves into the first item.
        (command, Key::ArrowDown, 1),
    ];

    for (app, key, expected) in cases {
        let focused = Rc::new(RefCell::new(Vec::new()));
        let mut harness = Harness::new_like_web(app, &focused);

        harness.key(0, key.clone());
        assert_eq!(*focused.borrow(), vec![expected], "{key:?}");
    }
}

/// An evaluator that answers `true`, like a browser that has the Web Share API.
struct AnswersTrue;

impl Evaluator for AnswersTrue {
    fn send(&self, _: serde_json::Value) -> Result<(), EvalError> {
        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Pending
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Ready(Ok(serde_json::Value::Bool(true)))
    }
}

/// A document whose scripts all answer `true`.
struct ShareDocument {
    owner: Owner<UnsyncStorage>,
}

impl Document for ShareDocument {
    fn eval(&self, _: String) -> Eval {
        Eval::new(
            self.owner
                .insert(Box::new(AnswersTrue) as Box<dyn Evaluator>),
        )
    }
}

#[test]
fn share_links_check_native_share_when_it_turns_on_after_mount() {
    fn app() -> Element {
        use_context_provider(|| {
            Rc::new(ShareDocument {
                owner: UnsyncStorage::owner(),
            }) as Rc<dyn Document>
        });
        let mut native = use_signal(|| false);

        rsx! {
            button { onclick: move |_| native.set(true), "Offer native share" }
            ShareLinks { url: "https://example.com/post", copy: false, native_share: native() }
        }
    }

    let native_hidden = |app: &Harness| {
        opening_tags(&app.html(), "button")
            .iter()
            .find(|attributes| attribute(attributes, "data-ui-share-native").is_some())
            .map(|attributes| attribute(attributes, "hidden").is_some())
    };
    let mut app = Harness::new(app);

    assert_eq!(native_hidden(&app), None);
    app.click(0);
    assert_eq!(native_hidden(&app), Some(false), "{}", app.html());
}
