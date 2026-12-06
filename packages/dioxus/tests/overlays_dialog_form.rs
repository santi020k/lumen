//! Behavior of `DialogForm`: the pending dismissal lock, returned errors and failures, the reset
//! when the dialog closes, submitting without a submit event, and unmounting mid-request. Events
//! are dispatched straight into a `VirtualDom`, requests wait on a test gate, and the result is
//! read back with SSR.
// cspell:words Unsync

mod support;

use std::cell::RefCell;
use std::future::poll_fn;
use std::rc::Rc;
use std::task::{Context, Poll, Waker};
use std::time::Duration;

use dioxus::dioxus_core::ElementId;
use dioxus::document::{Document, Eval, EvalError, Evaluator};
use dioxus::html::Key;
use dioxus::prelude::*;
use harness::{Harness, KeyPress};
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
        FocusData, FormData, FormValue, HasFileData, HasFormData, HasKeyboardData, HasMouseData,
        HtmlEventConverter, ImageData, Key, KeyboardData, Location, MediaData, Modifiers,
        MountedData, MouseData, PlatformEventData, PointerData, ResizeData, ScrollData,
        SelectionData, ToggleData, TouchData, TransitionData, VisibleData, WheelData,
        set_event_converter,
    };
    use dioxus::prelude::*;

    /// A submitted form with its named values.
    #[derive(Clone)]
    struct TestForm(Vec<(String, FormValue)>);

    impl HasFileData for TestForm {
        fn files(&self) -> Vec<FileData> {
            Vec::new()
        }
    }

    impl HasFormData for TestForm {
        fn value(&self) -> String {
            String::new()
        }

        fn valid(&self) -> bool {
            true
        }

        fn values(&self) -> Vec<(String, FormValue)> {
            self.0.clone()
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

        /// The current markup.
        pub fn html(&self) -> String {
            dioxus_ssr::render(&self.dom)
        }

        fn mounted(&self) -> Vec<Mounted> {
            let mut out = Vec::new();
            collect(&self.dom, self.dom.base_scope().root_node(), &mut out);
            out
        }

        /// The first element that listens for `listener` (such as `onclick`) and, when given,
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

        fn send<T: Any>(&mut self, name: &str, data: T, target: ElementId) {
            let payload: Rc<dyn Any> = Rc::new(PlatformEventData::new(Box::new(data)));
            let event = Event::new(payload, true);

            self.dom.runtime().handle_event(name, event, target);
            self.settle();
        }

        /// Renders, then runs effects, woken tasks, and the renders they cause until nothing is
        /// pending.
        pub fn settle(&mut self) {
            for _ in 0..8 {
                self.dom.render_immediate(&mut NoOpMutations);
                self.dom.process_events();
            }

            self.dom.render_immediate(&mut NoOpMutations);
        }

        /// Presses a key on the element.
        pub fn key(&mut self, target: ElementId, press: KeyPress) {
            self.send("keydown", press, target);
        }

        /// Clicks the element.
        pub fn click(&mut self, target: ElementId) {
            self.send("click", TestPointer, target);
        }

        /// Submits the form element with these text values.
        pub fn submit(&mut self, target: ElementId, values: &[(&str, &str)]) {
            let values = values
                .iter()
                .map(|(name, value)| ((*name).to_string(), FormValue::Text((*value).to_string())))
                .collect();

            self.send("submit", TestForm(values), target);
        }
    }
}

// ---------------------------------------------------------------------------------------------
// Test request gate, log, and document

/// The result the pending request resolves to once a test releases it.
struct Gate {
    result: Option<DialogFormResult>,
    waker: Option<Waker>,
}

thread_local! {
    static GATE: RefCell<Gate> = const { RefCell::new(Gate { result: None, waker: None }) };
    static LOG: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
    static FOCUS_REQUESTS: RefCell<Vec<serde_json::Value>> = const { RefCell::new(Vec::new()) };
}

fn log(entry: impl Into<String>) {
    LOG.with(|log| log.borrow_mut().push(entry.into()));
}

fn take_log() -> Vec<String> {
    LOG.with(|log| log.borrow_mut().drain(..).collect())
}

/// A request that waits until the test calls [`release`].
fn gated(values: &DialogFormValues) -> DialogFormFuture {
    log(format!("submit {}", values.get("name").unwrap_or("-")));

    Box::pin(poll_fn(|context| {
        GATE.with(|gate| {
            let mut gate = gate.borrow_mut();

            if let Some(result) = gate.result.take() {
                Poll::Ready(result)
            } else {
                gate.waker = Some(context.waker().clone());
                Poll::Pending
            }
        })
    }))
}

/// Resolves the pending request, then lets the app settle.
fn release(app: &mut Harness, result: DialogFormResult) {
    let waker = GATE.with(|gate| {
        let mut gate = gate.borrow_mut();
        gate.result = Some(result);
        gate.waker.take()
    });

    if let Some(waker) = waker {
        waker.wake();
    }

    app.settle();
}

/// Lets the zero-length wait before error focus elapse, then settles.
async fn wait_for_focus(app: &mut Harness) {
    tokio::time::sleep(Duration::from_millis(5)).await;
    app.settle();
}

/// A script that records the control ids it receives and reports that focus moved.
struct FocusEvaluator;

impl Evaluator for FocusEvaluator {
    fn send(&self, data: serde_json::Value) -> Result<(), EvalError> {
        FOCUS_REQUESTS.with(|requests| requests.borrow_mut().push(data));
        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Pending
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Ready(Ok(serde_json::Value::Bool(true)))
    }
}

/// A document whose scripts are [`FocusEvaluator`]s.
struct FocusDocument {
    owner: Owner<UnsyncStorage>,
}

impl Document for FocusDocument {
    fn eval(&self, _: String) -> Eval {
        Eval::new(
            self.owner
                .insert(Box::new(FocusEvaluator) as Box<dyn Evaluator>),
        )
    }
}

/// A dynamic test hook: the harness only sees dynamic attributes, not template literals.
fn test_id(name: &'static str) -> &'static str {
    name
}

/// The attributes of the first `<tag>` whose attributes include `name="value"`.
fn tag_with(html: &str, tag: &str, name: &str, value: &str) -> Vec<(String, String)> {
    opening_tags(html, tag)
        .into_iter()
        .find(|attributes| attribute(attributes, name).as_deref() == Some(value))
        .unwrap_or_else(|| panic!("no <{tag} {name}=\"{value}\"> in {html}"))
}

/// What a test reads back from the rename dialog: the attributes that show the request state.
/// Boolean attributes read as `Some("")` when present.
#[derive(Debug, PartialEq)]
struct View {
    /// `open` on the dialog.
    open: Option<String>,
    /// `data-dismiss-locked` on the dialog.
    locked: Option<String>,
    /// `data-status` on the form.
    status: Option<String>,
    /// `aria-busy` on the form.
    busy: Option<String>,
    /// `disabled` on the `DialogClose` button.
    close_disabled: Option<String>,
    /// `aria-busy` on the submit button.
    save_busy: Option<String>,
    /// `hidden` on the `ErrorSummary`.
    summary_hidden: Option<String>,
}

fn view(app: &Harness) -> View {
    let html = app.html();
    let dialog = opening_tags(&html, "dialog")
        .into_iter()
        .next()
        .unwrap_or_else(|| panic!("no dialog in {html}"));
    let form = tag_with(&html, "form", "data-slot", "dialog-form");
    let close = tag_with(&html, "button", "data-slot", "dialog-close");
    let save = tag_with(&html, "button", "data-test", "save");
    let summary = tag_with(&html, "section", "id", "rename-errors");

    View {
        open: attribute(&dialog, "open"),
        locked: attribute(&dialog, "data-dismiss-locked"),
        status: attribute(&form, "data-status"),
        busy: attribute(&form, "aria-busy"),
        close_disabled: attribute(&close, "disabled"),
        save_busy: attribute(&save, "aria-busy"),
        summary_hidden: attribute(&summary, "hidden"),
    }
}

/// A boolean attribute that is present.
const PRESENT: Option<String> = Some(String::new());

fn idle(open: bool) -> View {
    View {
        open: open.then(String::new),
        locked: None,
        status: Some("idle".to_string()),
        busy: None,
        close_disabled: None,
        save_busy: None,
        summary_hidden: PRESENT,
    }
}

fn pending() -> View {
    View {
        open: PRESENT,
        locked: PRESENT,
        status: Some("submitting".to_string()),
        busy: Some("true".to_string()),
        close_disabled: PRESENT,
        save_busy: Some("true".to_string()),
        summary_hidden: PRESENT,
    }
}

fn failed() -> View {
    View {
        open: PRESENT,
        locked: None,
        status: Some("error".to_string()),
        busy: None,
        close_disabled: None,
        save_busy: None,
        summary_hidden: None,
    }
}

/// A rename dialog whose form waits on the test gate.
#[component]
fn RenameDialog(#[props(into)] failure_message: String, native: bool) -> Element {
    let mut open = use_signal(|| true);
    let mut name = use_signal(|| "Lumen".to_string());

    rsx! {
        button { "data-test": test_id("open"), onclick: move |_| open.set(true), "Rename" }
        Dialog { open: open(), on_open_change: move |next| open.set(next), aria_label: "Rename project",
            DialogForm {
                failure_message,
                submit: move |values: DialogFormValues| gated(&values),
                on_success: move |()| log("success"),
                render: move |state: DialogFormState| {
                    let submit = state.submit;

                    rsx! {
                        ErrorSummary { errors: state.errors, id: "rename-errors" }
                        input {
                            id: "project-name",
                            name: "name",
                            value: name(),
                            oninput: move |event: FormEvent| name.set(event.value()),
                        }
                        if native {
                            button {
                                "data-test": test_id("native-save"),
                                onclick: move |event: MouseEvent| {
                                    event.prevent_default();
                                    submit.call(());
                                },
                                "Save from Native"
                            }
                        }
                        DialogFooter {
                            DialogClose { "data-test": "cancel", "Cancel" }
                            Button { "data-test": "save", loading: state.pending, r#type: "submit", "Save" }
                        }
                    }
                },
            }
        }
    }
}

fn rename_app() -> Element {
    use_context_provider(|| {
        Rc::new(FocusDocument {
            owner: UnsyncStorage::owner(),
        }) as Rc<dyn Document>
    });

    rsx! {
        RenameDialog { failure_message: "Could not rename the project.", native: false }
    }
}

fn form(app: &Harness) -> ElementId {
    app.find("onsubmit", None)
}

fn dialog(app: &Harness) -> ElementId {
    app.find("onkeydown", None)
}

// ---------------------------------------------------------------------------------------------
// Tests

#[test]
fn a_pending_request_locks_every_dismissal_path_until_it_succeeds() {
    let mut app = Harness::new(rename_app);

    assert_eq!(view(&app), idle(true));

    let target = form(&app);
    app.submit(target, &[("name", "Lumen")]);
    assert_eq!(take_log(), ["submit Lumen"]);
    assert_eq!(view(&app), pending());

    // Escape, a press on the dismiss layer, and DialogClose all leave the dialog open.
    let target = dialog(&app);
    app.key(target, KeyPress(Key::Escape));
    assert_eq!(view(&app), pending());

    let layer = app.find(
        "onclick",
        Some((
            "class",
            "ui-dioxus-dismiss-layer ui-dioxus-dismiss-layer--modal",
        )),
    );
    app.click(layer);
    assert_eq!(view(&app), pending());

    let close = app.find("onclick", Some(("data-test", "cancel")));
    app.click(close);
    assert_eq!(view(&app), pending());

    // A second submission while the first is pending starts nothing.
    let target = form(&app);
    app.submit(target, &[("name", "Lumen")]);
    assert_eq!(take_log(), Vec::<String>::new());

    release(&mut app, Ok(FormErrors::default()));
    assert_eq!(view(&app), idle(false));
    assert_eq!(take_log(), ["success"]);
}

#[tokio::test]
async fn returned_errors_stay_and_focus_their_control_until_the_dialog_closes() {
    let mut app = Harness::new(rename_app);

    let target = form(&app);
    app.submit(target, &[("name", "")]);
    assert_eq!(take_log(), ["submit "]);

    release(
        &mut app,
        Ok(FormErrors::from(vec![
            FormFieldError::new("slug", "That address is taken."),
            FormFieldError::new("name", "Enter a project name.").control_id("project-name"),
        ])),
    );
    wait_for_focus(&mut app).await;

    assert_eq!(view(&app), failed());
    assert!(take_log().is_empty(), "errors are not a success");

    let html = app.html();
    assert_eq!(
        attribute(&tag_with(&html, "a", "href", "#project-name"), "href").as_deref(),
        Some("#project-name")
    );
    assert!(html.contains("That address is taken."), "{html}");
    assert_eq!(
        FOCUS_REQUESTS.with(|requests| requests.borrow().clone()),
        [serde_json::json!(["project-name"])]
    );

    // Escape closes the unlocked dialog and clears the errors for the next opening.
    let target = dialog(&app);
    app.key(target, KeyPress(Key::Escape));
    assert_eq!(view(&app), idle(false));

    let open = app.find("onclick", Some(("data-test", "open")));
    app.click(open);
    assert_eq!(view(&app), idle(true));
}

#[tokio::test]
async fn a_failed_request_shows_the_failure_message_and_keeps_values() {
    let mut app = Harness::new(rename_app);

    let target = form(&app);
    app.submit(target, &[("name", "Lumen")]);
    take_log();

    release(&mut app, Err(DialogFormFailure));
    wait_for_focus(&mut app).await;

    assert_eq!(view(&app), failed());

    let html = app.html();
    assert!(html.contains("Could not rename the project."), "{html}");
    assert_eq!(
        attribute(&tag_with(&html, "input", "name", "name"), "value").as_deref(),
        Some("Lumen")
    );
    // A form-level message has no control, so no focus script runs for it.
    assert!(FOCUS_REQUESTS.with(|requests| requests.borrow().is_empty()));

    // The dialog can be dismissed again.
    let target = dialog(&app);
    app.key(target, KeyPress(Key::Escape));
    assert_eq!(view(&app), idle(false));
}

#[tokio::test]
async fn a_blank_failure_message_falls_back_to_the_default() {
    fn app() -> Element {
        rsx! {
            RenameDialog { failure_message: "   ", native: false }
        }
    }

    let mut app = Harness::new(app);

    let target = form(&app);
    app.submit(target, &[("name", "Lumen")]);
    release(&mut app, Err(DialogFormFailure));
    wait_for_focus(&mut app).await;

    assert!(
        app.html().contains("Something went wrong. Try again."),
        "{}",
        app.html()
    );
}

#[test]
fn state_submit_runs_a_request_without_a_submit_event() {
    fn app() -> Element {
        rsx! {
            RenameDialog { failure_message: "", native: true }
        }
    }

    let mut app = Harness::new(app);

    let save = app.find("onclick", Some(("data-test", "native-save")));
    app.click(save);
    assert_eq!(take_log(), ["submit -"]);
    assert_eq!(view(&app), pending());

    release(&mut app, Ok(FormErrors::default()));
    assert_eq!(view(&app), idle(false));
    assert_eq!(take_log(), ["success"]);
}

#[test]
fn without_a_request_submitting_closes_the_dialog() {
    fn app() -> Element {
        rsx! {
            Dialog { default_open: true, aria_label: "Archive project",
                DialogForm { on_success: move |()| log("success"),
                    DialogFooter {
                        Button { r#type: "submit", "Archive" }
                    }
                }
            }
        }
    }

    let mut app = Harness::new(app);
    let is_open = |app: &Harness| {
        opening_tags(&app.html(), "dialog")
            .first()
            .is_some_and(|dialog| attribute(dialog, "open").is_some())
    };

    assert!(is_open(&app));

    let target = form(&app);
    app.submit(target, &[]);

    assert!(!is_open(&app));
    // Like lumen-react, only a request that resolves calls `on_success`.
    assert_eq!(take_log(), Vec::<String>::new());
}

#[test]
fn unmounting_a_pending_form_releases_the_dialog_lock() {
    fn app() -> Element {
        let mut mounted = use_signal(|| true);

        rsx! {
            Dialog { default_open: true, aria_label: "Invite",
                button { "data-test": test_id("remove"), onclick: move |_| mounted.set(false), "Remove form" }
                if mounted() {
                    DialogForm { submit: move |values: DialogFormValues| gated(&values),
                        Button { r#type: "submit", "Invite" }
                    }
                }
            }
        }
    }

    let mut app = Harness::new(app);
    let dialog_attributes = |app: &Harness| {
        opening_tags(&app.html(), "dialog")
            .into_iter()
            .next()
            .unwrap_or_default()
    };

    let target = form(&app);
    app.submit(target, &[]);
    assert!(attribute(&dialog_attributes(&app), "data-dismiss-locked").is_some());

    let remove = app.find("onclick", Some(("data-test", "remove")));
    app.click(remove);
    assert_eq!(
        attribute(&dialog_attributes(&app), "data-dismiss-locked"),
        None
    );

    let target = dialog(&app);
    app.key(target, KeyPress(Key::Escape));
    assert_eq!(attribute(&dialog_attributes(&app), "open"), None);
}
