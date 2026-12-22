//! The `Table` scroll cue measures again when a render brings a wider or narrower table without
//! resizing the viewport, settles instead of measuring in a loop, and stops measuring while the
//! cue is off.
//!
//! A headless `VirtualDom` gives every element that gains an `onmounted` listener a test node that
//! reports the client and scroll widths the test sets, the way a renderer would. Events go in
//! through `Runtime::handle_event`, and the markup is read back with SSR.
// cspell:words Unsync

mod support;

use std::any::Any;
use std::cell::{Cell, RefCell};
use std::future::{Future, ready};
use std::pin::Pin;
use std::rc::Rc;
use std::task::{Context, Poll, Waker};

use dioxus::core::{ElementId, Event, Mutation, Mutations, VirtualDom};
use dioxus::document::{Document, Eval, EvalError, Evaluator};
use dioxus::html::geometry::{PixelsRect, PixelsSize, euclid::Point2D};
use dioxus::html::{
    AnimationData, CancelData, ClipboardData, CompositionData, DragData, FocusData, FormData,
    HasResizeData, HtmlEventConverter, ImageData, KeyboardData, MediaData, MountedData,
    MountedResult, MouseData, PlatformEventData, PointerData, RenderedElementBacking, ResizeData,
    ResizeResult, ScrollData, SelectionData, ToggleData, TouchData, TransitionData, VisibleData,
    WheelData, set_event_converter,
};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use serde_json::Value;
use support::{attribute, opening_tags};

// ---------------------------------------------------------------------------------------------
// Test renderer state
// ---------------------------------------------------------------------------------------------

thread_local! {
    /// The viewport's client width and its content's scroll width.
    static WIDTHS: Cell<(f64, f64)> = const { Cell::new((320.0, 320.0)) };
    /// The node behind each scroll-size read, in order.
    static MEASURED: RefCell<Vec<usize>> = const { RefCell::new(Vec::new()) };
    /// The app's column count and scroll cue switch.
    static APP: Cell<Option<(Signal<usize>, Signal<bool>)>> = const { Cell::new(None) };
}

fn set_widths(client: f64, scroll: f64) {
    WIDTHS.with(|widths| widths.set((client, scroll)));
}

fn measured() -> Vec<usize> {
    MEASURED.with(|log| log.borrow().clone())
}

/// A mounted viewport, numbered in mount order, that reports the current [`WIDTHS`].
#[derive(Clone)]
struct TestNode(usize);

impl RenderedElementBacking for TestNode {
    fn as_any(&self) -> &dyn Any {
        self
    }

    fn get_client_rect(&self) -> Pin<Box<dyn Future<Output = MountedResult<PixelsRect>>>> {
        let (client, _) = WIDTHS.with(Cell::get);
        let rect = PixelsRect::new(Point2D::new(0.0, 0.0), PixelsSize::new(client, 40.0));

        Box::pin(ready(Ok(rect)))
    }

    fn get_scroll_size(&self) -> Pin<Box<dyn Future<Output = MountedResult<PixelsSize>>>> {
        let (_, scroll) = WIDTHS.with(Cell::get);
        MEASURED.with(|log| log.borrow_mut().push(self.0));

        Box::pin(ready(Ok(PixelsSize::new(scroll, 40.0))))
    }
}

/// A content-box resize to this width.
#[derive(Clone)]
struct TestResize(f64);

impl HasResizeData for TestResize {
    fn get_content_box_size(&self) -> ResizeResult<PixelsSize> {
        Ok(PixelsSize::new(self.0, 40.0))
    }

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

    fn convert_form_data(&self, _: &PlatformEventData) -> FormData {
        unsupported("form")
    }

    fn convert_image_data(&self, _: &PlatformEventData) -> ImageData {
        unsupported("image")
    }

    fn convert_keyboard_data(&self, _: &PlatformEventData) -> KeyboardData {
        unsupported("keyboard")
    }

    fn convert_media_data(&self, _: &PlatformEventData) -> MediaData {
        unsupported("media")
    }

    fn convert_mounted_data(&self, event: &PlatformEventData) -> MountedData {
        MountedData::new(data::<TestNode>(event))
    }

    fn convert_mouse_data(&self, _: &PlatformEventData) -> MouseData {
        unsupported("mouse")
    }

    fn convert_pointer_data(&self, _: &PlatformEventData) -> PointerData {
        unsupported("pointer")
    }

    fn convert_resize_data(&self, event: &PlatformEventData) -> ResizeData {
        ResizeData::new(data::<TestResize>(event))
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

/// A mounted app whose viewports receive test nodes, like a renderer would mount them.
struct Harness {
    dom: VirtualDom,
    /// Every element that gained an `onmounted` listener, in mount order; the last is current.
    viewports: Vec<ElementId>,
}

impl Harness {
    fn new(app: fn() -> Element) -> Self {
        set_event_converter(Box::new(TestConverter));
        MEASURED.with(|log| log.borrow_mut().clear());

        let mut dom = VirtualDom::new(app);
        let mut mutations = Mutations::default();
        dom.rebuild(&mut mutations);

        let mut harness = Self {
            dom,
            viewports: Vec::new(),
        };
        harness.apply(mutations);
        harness.settle();
        harness
    }

    /// Sends a mounted event to every element that gained an `onmounted` listener.
    fn apply(&mut self, mutations: Mutations) {
        for edit in mutations.edits {
            if let Mutation::NewEventListener { name, id } = edit
                && name == "mounted"
            {
                self.viewports.push(id);
                let node = TestNode(self.viewports.len());
                self.dispatch("mounted", node, id);
            }
        }
    }

    fn dispatch<T: Any>(&mut self, name: &str, data: T, target: ElementId) {
        let payload: Rc<dyn Any> = Rc::new(PlatformEventData::new(Box::new(data)));
        self.dom
            .runtime()
            .handle_event(name, Event::new(payload, false), target);
    }

    /// Renders, then runs tasks, effects, and the renders they cause until nothing is pending.
    fn settle(&mut self) {
        for _ in 0..12 {
            let mut mutations = Mutations::default();
            self.dom.render_immediate(&mut mutations);
            self.apply(mutations);
        }
    }

    /// Changes the app's state the way a parent component would, then settles.
    fn update(&mut self, columns: usize, cue: bool) {
        let Some((mut column_count, mut cue_on)) = APP.with(Cell::get) else {
            panic!("the app stores its signals on its first render");
        };

        self.dom.in_runtime(|| {
            column_count.set(columns);
            cue_on.set(cue);
        });
        self.settle();
    }

    /// Resizes the current viewport's content box, then settles.
    fn resize(&mut self, content_width: f64) {
        let Some(viewport) = self.viewports.last().copied() else {
            panic!("no viewport is mounted");
        };

        self.dispatch("resize", TestResize(content_width), viewport);
        self.settle();
    }

    /// Whether the cue shows, checked against the viewport's description.
    fn cue_visible(&self) -> bool {
        let html = dioxus_ssr::render(&self.dom);
        let divs = opening_tags(&html, "div");
        let find = |marker: &str| {
            divs.iter()
                .find(|attributes| attribute(attributes, marker).is_some())
                .unwrap_or_else(|| panic!("no element has {marker}: {html}"))
        };
        let cue = find("data-scroll-cue-message");
        let viewport = find("data-scroll-cue-viewport");
        let visible = attribute(cue, "hidden").is_none_or(|hidden| hidden == "false");

        // A visible cue describes the viewport; a hidden one does not.
        assert_eq!(
            attribute(viewport, "aria-describedby"),
            visible.then(|| attribute(cue, "id")).flatten(),
            "{html}"
        );

        visible
    }
}

/// A table whose columns arrive through props, inside a `Table` with a switchable scroll cue.
#[component]
fn Invoices() -> Element {
    let columns = use_signal(|| 1_usize);
    let cue = use_signal(|| true);
    APP.with(|app| app.set(Some((columns, cue))));

    rsx! {
        Table { scroll_cue: cue(),
            table {
                tbody {
                    tr {
                        for index in 0..columns() {
                            td { key: "{index}", "Column {index}" }
                        }
                    }
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------------------------

#[test]
fn the_cue_follows_new_columns_without_a_viewport_resize() {
    set_widths(320.0, 320.0);
    let mut harness = Harness::new(Invoices);

    assert_eq!(harness.viewports.len(), 1);
    assert!(!harness.cue_visible());

    // Wider data arrives through props; the viewport keeps its size and fires no resize.
    set_widths(320.0, 960.0);
    harness.update(6, true);
    assert!(harness.cue_visible());

    // Each measurement settles: rendering the result does not start another round.
    let settled = measured().len();
    harness.settle();
    assert_eq!(measured().len(), settled);

    set_widths(320.0, 320.0);
    harness.update(1, true);
    assert!(!harness.cue_visible());
    // The viewport stayed mounted, so every measurement read it.
    assert!(measured().iter().all(|node| *node == 1), "{:?}", measured());
}

#[test]
fn a_returning_cue_measures_only_its_new_viewport() {
    set_widths(640.0, 480.0);
    let mut harness = Harness::new(Invoices);

    assert!(!harness.cue_visible());
    // The frame narrows to 400 pixels of content, so the 480-pixel table overflows.
    harness.resize(400.0);
    assert!(harness.cue_visible());

    // Without a cue there is no viewport, and new columns are not measured.
    harness.update(1, false);
    let before = measured().len();
    harness.update(4, false);
    assert_eq!(measured().len(), before);

    // The cue returns in a new, wider viewport: its own width counts, not the old one's.
    harness.update(4, true);
    assert_eq!(harness.viewports.len(), 2);
    assert!(!harness.cue_visible());
    assert!(
        measured()[before..].iter().all(|node| *node == 2),
        "{:?}",
        measured()
    );
}

// A browser delivers one notification per frame after content changes. The companion
// table_scroll_cue.test.mjs runs the actual observer in a DOM.
#[derive(Default)]
struct Channel {
    commands: Vec<Value>,
    changed: bool,
    waker: Option<Waker>,
}

thread_local! {
    static CHANNEL: RefCell<Channel> = RefCell::default();
    static CHILD_COLUMNS: Cell<Option<Signal<usize>>> = const { Cell::new(None) };
}

struct Browser(Owner<UnsyncStorage>);
struct Observer;

impl Document for Browser {
    fn eval(&self, script: String) -> Eval {
        assert!(script.contains("data-scroll-cue-viewport"));
        let evaluator: Box<dyn Evaluator> = Box::new(Observer);
        Eval::new(self.0.insert(evaluator))
    }
}

impl Evaluator for Observer {
    fn send(&self, value: Value) -> Result<(), EvalError> {
        CHANNEL.with_borrow_mut(|channel| channel.commands.push(value));
        Ok(())
    }

    fn poll_recv(&mut self, cx: &mut Context<'_>) -> Poll<Result<Value, EvalError>> {
        CHANNEL.with_borrow_mut(|channel| {
            if std::mem::take(&mut channel.changed) {
                Poll::Ready(Ok(Value::Bool(true)))
            } else {
                channel.waker = Some(cx.waker().clone());
                Poll::Pending
            }
        })
    }

    fn poll_join(&mut self, _: &mut Context<'_>) -> Poll<Result<Value, EvalError>> {
        Poll::Pending
    }
}

#[component]
fn InvoiceRow() -> Element {
    let columns = use_signal(|| 1_usize);
    CHILD_COLUMNS.set(Some(columns));
    rsx! {
        tr {
            for index in 0..columns() {
                td { key: "{index}", "Column {index}" }
            }
        }
    }
}

fn watched_table() -> Element {
    use_context_provider(|| Rc::new(Browser(UnsyncStorage::owner())) as Rc<dyn Document>);
    let tables = use_signal(|| 1_usize);
    let cue = use_signal(|| true);
    APP.set(Some((tables, cue)));
    rsx! {
        if tables() > 0 {
            Table { scroll_cue: cue(), table { tbody { InvoiceRow {} } } }
        }
    }
}

#[test]
fn child_columns_trigger_measurement_and_observers_stop_on_disable_and_unmount() {
    CHANNEL.set(Channel::default());
    set_widths(320.0, 320.0);
    let mut harness = Harness::new(watched_table);
    let mut columns = CHILD_COLUMNS.get().expect("the child mounted");
    let commands = || CHANNEL.with_borrow(|channel| channel.commands.clone());
    let id = commands()[0].clone();
    let html = dioxus_ssr::render(&harness.dom);
    assert!(html.contains(&format!("id={id}")), "{html}");
    assert!(!harness.cue_visible());

    for (count, width, visible) in [(6, 960.0, true), (1, 320.0, false)] {
        let before = measured().len();
        set_widths(320.0, width);
        harness.dom.in_runtime(|| columns.set(count));
        harness.settle();
        // Only the child rendered. Neither a parent render nor a resize forced a read.
        assert_eq!(measured().len(), before);
        let waker = CHANNEL.with_borrow_mut(|channel| {
            channel.changed = true;
            channel.waker.take().expect("the observer is listening")
        });
        waker.wake();
        harness.settle();
        assert!(measured().len() > before);
        assert_eq!(harness.cue_visible(), visible);
    }

    let stop = Value::String("stop".to_owned());
    harness.update(1, false);
    assert_eq!(commands(), [id.clone(), stop.clone()]);
    harness.update(1, true);
    harness.update(0, true);
    assert_eq!(commands(), [id.clone(), stop.clone(), id, stop]);
}
