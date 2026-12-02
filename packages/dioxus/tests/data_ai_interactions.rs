//! Interaction tests for the AI surfaces `Reasoning`, `MessageActions`, and `PromptSuggestions`:
//! clicks dispatched through a virtual DOM with a minimal test event converter, and a recording
//! document that captures the composer fill requests sent through `document::eval`.

// cspell:words Unsync

mod support;

use std::cell::RefCell;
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
    AnimationData, CancelData, ClipboardData, CompositionData, DragData, FocusData, FormData,
    HasMouseData, HtmlEventConverter, ImageData, KeyboardData, MediaData, MountedData, MouseData,
    PlatformEventData, PointerData, ResizeData, ScrollData, SelectionData, ToggleData, TouchData,
    TransitionData, VisibleData, WheelData,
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

/// Converts the test clicks; other event kinds are never dispatched by these tests.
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
        unreachable!("focus events are not dispatched")
    }

    fn convert_form_data(&self, _: &PlatformEventData) -> FormData {
        unreachable!("form events are not dispatched")
    }

    fn convert_image_data(&self, _: &PlatformEventData) -> ImageData {
        unreachable!("image events are not dispatched")
    }

    fn convert_keyboard_data(&self, _: &PlatformEventData) -> KeyboardData {
        unreachable!("keyboard events are not dispatched")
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

/// A mounted app whose click listeners can be fired in creation order.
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

    fn click(&mut self, nth: usize) {
        let id = self
            .listeners
            .iter()
            .filter(|(listener, _)| listener == "click")
            .nth(nth)
            .map_or_else(|| panic!("no click listener #{nth}"), |(_, id)| *id);
        let data: Rc<dyn std::any::Any> = Rc::new(PlatformEventData::new(Box::new(TestMouse)));
        self.dom
            .runtime()
            .handle_event("click", Event::new(data, true), id);
        self.settle();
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

    /// Whether each `<details>` is open.
    fn open(&self) -> Vec<bool> {
        self.attributes("details", "open")
            .iter()
            .map(Option::is_some)
            .collect()
    }
}

fn some(values: &[&str]) -> Vec<Option<String>> {
    values
        .iter()
        .map(|value| Some((*value).to_string()))
        .collect()
}

thread_local! {
    static FEEDBACK: RefCell<Vec<MessageFeedbackDetail>> = const { RefCell::new(Vec::new()) };
    static RETRIES: RefCell<Vec<MessageRetryDetail>> = const { RefCell::new(Vec::new()) };
    static SUGGESTIONS: RefCell<Vec<PromptSuggestionDetail>> = const { RefCell::new(Vec::new()) };
    static FILLS: RefCell<Vec<serde_json::Value>> = const { RefCell::new(Vec::new()) };
}

fn record_feedback(detail: MessageFeedbackDetail) {
    FEEDBACK.with(|log| log.borrow_mut().push(detail));
}

fn record_retry(detail: MessageRetryDetail) {
    RETRIES.with(|log| log.borrow_mut().push(detail));
}

fn record_suggestion(detail: PromptSuggestionDetail) {
    SUGGESTIONS.with(|log| log.borrow_mut().push(detail));
}

fn feedback(message_id: &str, value: Option<MessageFeedback>) -> MessageFeedbackDetail {
    MessageFeedbackDetail {
        message_id: message_id.to_string(),
        value,
    }
}

#[test]
fn reasoning_opens_while_streaming_and_closes_once_when_done() {
    fn app() -> Element {
        let mut status = use_signal(|| StreamMessageStatus::Idle);

        rsx! {
            button { onclick: move |_| status.set(StreamMessageStatus::Streaming), "Stream" }
            button { onclick: move |_| status.set(StreamMessageStatus::Complete), "Finish" }
            Reasoning { label: "Thinking", status: status(), p { "Steps" } }
        }
    }

    let mut app = Harness::new(app);
    assert_eq!(app.open(), [false]);
    assert_eq!(app.attributes("details", "data-status"), some(&["idle"]));

    app.click(0);
    assert_eq!(app.open(), [true]);
    assert_eq!(app.attributes("div", "aria-busy"), some(&["true"]));

    app.click(1);
    assert_eq!(app.open(), [false]);
    assert_eq!(app.attributes("div", "aria-busy"), some(&["false"]));
    assert_eq!(
        app.attributes("details", "data-status"),
        some(&["complete"])
    );
}

#[test]
fn reasoning_keeps_the_persons_choice() {
    fn app() -> Element {
        let mut status = use_signal(|| StreamMessageStatus::Streaming);

        rsx! {
            button { onclick: move |_| status.set(StreamMessageStatus::Complete), "Finish" }
            button { onclick: move |_| status.set(StreamMessageStatus::Streaming), "Restart" }
            Reasoning { label: "Thinking", status: status(), "Steps" }
        }
    }

    let mut app = Harness::new(app);
    assert_eq!(app.open(), [true]);

    // The summary is the third click listener. Closing it keeps it closed through status changes.
    app.click(2);
    assert_eq!(app.open(), [false]);
    app.click(0);
    assert_eq!(app.open(), [false]);
    app.click(1);
    assert_eq!(app.open(), [false]);

    // Reopened by the person, it stays open when streaming ends.
    app.click(2);
    assert_eq!(app.open(), [true]);
    app.click(0);
    assert_eq!(app.open(), [true]);
}

#[test]
fn reasoning_can_stay_open_when_streaming_ends() {
    fn app() -> Element {
        let mut status = use_signal(|| StreamMessageStatus::Streaming);

        rsx! {
            button { onclick: move |_| status.set(StreamMessageStatus::Complete), "Finish" }
            Reasoning { collapse_on_complete: false, label: "Thinking", status: status(), "Steps" }
        }
    }

    let mut app = Harness::new(app);
    assert_eq!(
        app.attributes("details", "data-collapse-on-complete"),
        some(&["false"])
    );

    app.click(0);
    assert_eq!(app.open(), [true]);
}

#[test]
fn uncontrolled_message_actions_toggle_the_rating_and_request_retries() {
    fn app() -> Element {
        rsx! {
            MessageActions {
                default_feedback: MessageFeedback::Positive,
                message_id: "m1",
                on_feedback: record_feedback,
                on_retry: record_retry,
                retry: true,
            }
        }
    }

    let mut app = Harness::new(app);
    assert_eq!(app.attributes("div", "data-feedback"), some(&["positive"]));
    assert_eq!(
        app.attributes("button", "aria-pressed"),
        [None, Some("true".to_string()), Some("false".to_string())]
    );

    // Dioxus mounts a template's dynamic children last to first, so the feedback buttons register
    // their click listeners before retry: good response, bad response, then retry.
    app.click(0);
    assert_eq!(app.attributes("div", "data-feedback"), some(&[""]));

    app.click(1);
    assert_eq!(app.attributes("div", "data-feedback"), some(&["negative"]));
    assert_eq!(
        app.attributes("button", "aria-pressed"),
        [None, Some("false".to_string()), Some("true".to_string())]
    );

    app.click(2);

    assert_eq!(
        FEEDBACK.with(|log| log.borrow().clone()),
        [
            feedback("m1", None),
            feedback("m1", Some(MessageFeedback::Negative))
        ]
    );
    assert_eq!(
        RETRIES.with(|log| log.borrow().clone()),
        [MessageRetryDetail {
            message_id: "m1".to_string()
        }]
    );
}

#[test]
fn controlled_message_actions_only_report_the_rating() {
    fn app() -> Element {
        rsx! {
            MessageActions {
                feedback: Some(None::<MessageFeedback>),
                message_id: "m2",
                on_feedback: record_feedback,
            }
        }
    }

    let mut app = Harness::new(app);
    app.click(0);

    assert_eq!(app.attributes("div", "data-feedback"), some(&[""]));
    assert_eq!(
        FEEDBACK.with(|log| log.borrow().clone()),
        [feedback("m2", Some(MessageFeedback::Positive))]
    );
}

#[test]
fn controlled_message_actions_follow_the_app_state() {
    fn app() -> Element {
        let mut rating = use_signal(|| Some(MessageFeedback::Negative));

        rsx! {
            MessageActions {
                feedback: Some(rating()),
                message_id: "m3",
                on_feedback: move |detail: MessageFeedbackDetail| rating.set(detail.value),
            }
        }
    }

    let mut app = Harness::new(app);
    assert_eq!(app.attributes("div", "data-feedback"), some(&["negative"]));

    app.click(1);
    assert_eq!(app.attributes("div", "data-feedback"), some(&[""]));

    app.click(0);
    assert_eq!(app.attributes("div", "data-feedback"), some(&["positive"]));
}

#[test]
fn disabled_message_actions_and_missing_ids_request_nothing() {
    fn app() -> Element {
        rsx! {
            MessageActions {
                message_id: "",
                on_feedback: record_feedback,
                on_retry: record_retry,
                retry: true,
            }
            MessageActions {
                disabled: true,
                message_id: "m4",
                on_feedback: record_feedback,
                on_retry: record_retry,
                retry: true,
            }
        }
    }

    let mut app = Harness::new(app);
    assert_eq!(
        app.attributes("div", "data-disabled"),
        some(&["false", "true"])
    );

    for nth in 0..6 {
        app.click(nth);
    }

    assert_eq!(app.attributes("div", "data-feedback"), some(&["", ""]));
    assert!(FEEDBACK.with(|log| log.borrow().is_empty()));
    assert!(RETRIES.with(|log| log.borrow().is_empty()));
}

/// An evaluator that records what the component sends, like a browser receiving the fill request.
struct RecordsFills;

impl Evaluator for RecordsFills {
    fn send(&self, value: serde_json::Value) -> Result<(), EvalError> {
        FILLS.with(|log| log.borrow_mut().push(value));
        Ok(())
    }

    fn poll_recv(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Pending
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<serde_json::Value, EvalError>> {
        Poll::Ready(Ok(serde_json::Value::Bool(true)))
    }
}

/// A document whose scripts record what they receive.
struct FillDocument {
    owner: Owner<UnsyncStorage>,
}

impl Document for FillDocument {
    fn eval(&self, _: String) -> Eval {
        Eval::new(
            self.owner
                .insert(Box::new(RecordsFills) as Box<dyn Evaluator>),
        )
    }
}

fn provide_fill_document() {
    use_context_provider(|| {
        Rc::new(FillDocument {
            owner: UnsyncStorage::owner(),
        }) as Rc<dyn Document>
    });
}

#[test]
fn prompt_suggestions_report_the_prompt_and_fill_the_target_composer() {
    fn app() -> Element {
        provide_fill_document();

        rsx! {
            PromptSuggestions {
                on_suggestion_select: record_suggestion,
                submit_on_select: true,
                suggestions: vec![
                    PromptSuggestion::new("Summarize").with_value("Summarize this thread"),
                    PromptSuggestion::new("Plan a trip"),
                ],
                target: "composer",
            }
        }
    }

    let mut app = Harness::new(app);
    app.click(0);
    app.click(1);

    assert_eq!(
        SUGGESTIONS.with(|log| log.borrow().clone()),
        [
            PromptSuggestionDetail {
                value: "Summarize this thread".to_string()
            },
            PromptSuggestionDetail {
                value: "Plan a trip".to_string()
            },
        ]
    );
    assert_eq!(
        FILLS.with(|log| log.borrow().clone()),
        [
            serde_json::json!(["composer", "Summarize this thread", true]),
            serde_json::json!(["composer", "Plan a trip", true]),
        ]
    );
}

#[test]
fn prompt_suggestions_without_a_target_or_while_disabled_fill_nothing() {
    fn app() -> Element {
        provide_fill_document();

        rsx! {
            PromptSuggestions {
                on_suggestion_select: record_suggestion,
                suggestions: vec![PromptSuggestion::new("Plan a trip")],
            }
            PromptSuggestions {
                disabled: true,
                on_suggestion_select: record_suggestion,
                suggestions: vec![PromptSuggestion::new("Draft a reply")],
                target: "composer",
            }
        }
    }

    let mut app = Harness::new(app);
    app.click(0);
    app.click(1);

    assert_eq!(
        SUGGESTIONS.with(|log| log.borrow().clone()),
        [PromptSuggestionDetail {
            value: "Plan a trip".to_string()
        }]
    );
    assert!(FILLS.with(|log| log.borrow().is_empty()));
}
