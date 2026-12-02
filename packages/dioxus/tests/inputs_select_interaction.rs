//! Interaction tests for `Select`, `ListBox`, and `NativeSelect`: real Dioxus events dispatched to
//! a mirrored element tree, with the resulting markup read back through SSR.
//!
//! Typeahead and focus-exit handling start timers, which need the renderer's async runtime, so
//! their logic is covered by unit tests in the modules instead.

// cspell:words multiselectable

mod support;

use std::any::Any;
use std::cell::RefCell;
use std::collections::{BTreeMap, HashMap};
use std::rc::Rc;

use dioxus::dioxus_core::{
    AttributeValue, ElementId, Template, TemplateAttribute, TemplateNode, WriteMutations,
};
use dioxus::html::geometry::{ClientPoint, ElementPoint, PagePoint, ScreenPoint};
use dioxus::html::input_data::{MouseButton, MouseButtonSet};
use dioxus::html::point_interaction::{
    InteractionElementOffset, InteractionLocation, ModifiersInteraction, PointerInteraction,
};
use dioxus::html::{
    AnimationData, CancelData, ClipboardData, CompositionData, DragData, FileData, FocusData,
    FormData, FormValue, HasFileData, HasFocusData, HasFormData, HasKeyboardData, HasMouseData,
    HtmlEventConverter, ImageData, KeyboardData, MediaData, MountedData, MouseData,
    PlatformEventData, PointerData, ResizeData, ScrollData, SelectionData, ToggleData, TouchData,
    TransitionData, VisibleData, WheelData,
};
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags};

// ---------------------------------------------------------------------------------------------
// Event data
// ---------------------------------------------------------------------------------------------

struct TestKey(Key, Modifiers);

impl ModifiersInteraction for TestKey {
    fn modifiers(&self) -> Modifiers {
        self.1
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

struct TestFocus;

impl HasFocusData for TestFocus {
    fn as_any(&self) -> &dyn Any {
        self
    }
}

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

enum TestEvent {
    Key(TestKey),
    Mouse,
    Focus,
    Form(String),
}

struct TestConverter;

fn take(event: &PlatformEventData) -> &TestEvent {
    event
        .downcast::<TestEvent>()
        .expect("the harness only dispatches TestEvent data")
}

impl HtmlEventConverter for TestConverter {
    fn convert_animation_data(&self, _: &PlatformEventData) -> AnimationData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_cancel_data(&self, _: &PlatformEventData) -> CancelData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_clipboard_data(&self, _: &PlatformEventData) -> ClipboardData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_composition_data(&self, _: &PlatformEventData) -> CompositionData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_drag_data(&self, _: &PlatformEventData) -> DragData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_focus_data(&self, _: &PlatformEventData) -> FocusData {
        FocusData::new(TestFocus)
    }

    fn convert_form_data(&self, event: &PlatformEventData) -> FormData {
        match take(event) {
            TestEvent::Form(value) => FormData::new(TestForm(value.clone())),
            _ => FormData::new(TestForm(String::new())),
        }
    }

    fn convert_image_data(&self, _: &PlatformEventData) -> ImageData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_keyboard_data(&self, event: &PlatformEventData) -> KeyboardData {
        match take(event) {
            TestEvent::Key(TestKey(key, modifiers)) => {
                KeyboardData::new(TestKey(key.clone(), *modifiers))
            }
            _ => KeyboardData::new(TestKey(Key::Unidentified, Modifiers::empty())),
        }
    }

    fn convert_media_data(&self, _: &PlatformEventData) -> MediaData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_mounted_data(&self, _: &PlatformEventData) -> MountedData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_mouse_data(&self, _: &PlatformEventData) -> MouseData {
        MouseData::new(TestMouse)
    }

    fn convert_pointer_data(&self, _: &PlatformEventData) -> PointerData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_resize_data(&self, _: &PlatformEventData) -> ResizeData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_scroll_data(&self, _: &PlatformEventData) -> ScrollData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_selection_data(&self, _: &PlatformEventData) -> SelectionData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_toggle_data(&self, _: &PlatformEventData) -> ToggleData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_touch_data(&self, _: &PlatformEventData) -> TouchData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_transition_data(&self, _: &PlatformEventData) -> TransitionData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_visible_data(&self, _: &PlatformEventData) -> VisibleData {
        unimplemented!("not dispatched by these tests")
    }

    fn convert_wheel_data(&self, _: &PlatformEventData) -> WheelData {
        unimplemented!("not dispatched by these tests")
    }
}

// ---------------------------------------------------------------------------------------------
// Element tree mirror
// ---------------------------------------------------------------------------------------------

#[derive(Default)]
struct Node {
    tag: Option<String>,
    attrs: BTreeMap<String, String>,
    children: Vec<usize>,
    parent: Option<usize>,
}

/// Applies Dioxus mutations to a minimal element tree so tests can find the `ElementId` of an
/// element by its attributes, the way a renderer would.
struct Mirror {
    nodes: Vec<Node>,
    ids: HashMap<usize, usize>,
    stack: Vec<usize>,
}

impl Mirror {
    fn new() -> Self {
        Self {
            nodes: vec![Node::default()],
            ids: HashMap::from([(0, 0)]),
            stack: Vec::new(),
        }
    }

    fn add(&mut self, node: Node) -> usize {
        self.nodes.push(node);
        self.nodes.len() - 1
    }

    fn build(&mut self, template: &TemplateNode) -> usize {
        match template {
            TemplateNode::Element {
                tag,
                attrs,
                children,
                ..
            } => {
                let node = self.add(Node {
                    tag: Some((*tag).to_string()),
                    ..Node::default()
                });

                for attr in *attrs {
                    if let TemplateAttribute::Static { name, value, .. } = attr {
                        self.nodes[node]
                            .attrs
                            .insert((*name).to_string(), (*value).to_string());
                    }
                }

                for child in *children {
                    let child = self.build(child);
                    self.nodes[child].parent = Some(node);
                    self.nodes[node].children.push(child);
                }

                node
            }
            TemplateNode::Text { .. } | TemplateNode::Dynamic { .. } => self.add(Node::default()),
        }
    }

    fn at_path(&self, path: &[u8]) -> usize {
        let mut node = *self.stack.last().expect("a node on the stack");

        for index in path {
            node = self.nodes[node].children[usize::from(*index)];
        }

        node
    }

    fn pop(&mut self, m: usize) -> Vec<usize> {
        let at = self.stack.len() - m;
        self.stack.split_off(at)
    }

    fn detach(&mut self, node: usize) {
        if let Some(parent) = self.nodes[node].parent.take() {
            self.nodes[parent].children.retain(|child| *child != node);
        }
    }

    fn insert(&mut self, parent: usize, position: usize, nodes: Vec<usize>) {
        for node in &nodes {
            self.detach(*node);
            self.nodes[*node].parent = Some(parent);
        }

        let position = position.min(self.nodes[parent].children.len());
        self.nodes[parent]
            .children
            .splice(position..position, nodes);
    }

    fn sibling_position(&self, node: usize) -> (usize, usize) {
        let parent = self.nodes[node].parent.expect("an attached node");
        let position = self.nodes[parent]
            .children
            .iter()
            .position(|child| *child == node)
            .expect("a child of its parent");

        (parent, position)
    }

    fn replace(&mut self, target: usize, nodes: Vec<usize>) {
        let (parent, position) = self.sibling_position(target);
        self.detach(target);
        self.insert(parent, position, nodes);
    }

    fn node(&self, id: ElementId) -> usize {
        self.ids[&id.0]
    }

    /// The `ElementId` of the first attached element matching the predicate.
    fn find(&self, matches: &dyn Fn(&Node) -> bool) -> Option<ElementId> {
        let mut pending = vec![0];

        while let Some(node) = pending.pop() {
            if self.nodes[node].tag.is_some() && matches(&self.nodes[node]) {
                return self
                    .ids
                    .iter()
                    .find(|(_, target)| **target == node)
                    .map(|(id, _)| ElementId(*id));
            }

            pending.extend(self.nodes[node].children.iter().rev());
        }

        None
    }
}

impl WriteMutations for Mirror {
    fn append_children(&mut self, id: ElementId, m: usize) {
        let nodes = self.pop(m);
        let parent = self.node(id);
        let end = self.nodes[parent].children.len();
        self.insert(parent, end, nodes);
    }

    fn assign_node_id(&mut self, path: &'static [u8], id: ElementId) {
        let node = self.at_path(path);
        self.ids.insert(id.0, node);
    }

    fn create_placeholder(&mut self, id: ElementId) {
        let node = self.add(Node::default());
        self.ids.insert(id.0, node);
        self.stack.push(node);
    }

    fn create_text_node(&mut self, _value: &str, id: ElementId) {
        let node = self.add(Node::default());
        self.ids.insert(id.0, node);
        self.stack.push(node);
    }

    fn load_template(&mut self, template: Template, index: usize, id: ElementId) {
        let node = self.build(&template.roots[index]);
        self.ids.insert(id.0, node);
        self.stack.push(node);
    }

    fn replace_node_with(&mut self, id: ElementId, m: usize) {
        let nodes = self.pop(m);
        let target = self.node(id);
        self.replace(target, nodes);
    }

    fn replace_placeholder_with_nodes(&mut self, path: &'static [u8], m: usize) {
        let nodes = self.pop(m);
        let target = self.at_path(path);
        self.replace(target, nodes);
    }

    fn insert_nodes_after(&mut self, id: ElementId, m: usize) {
        let nodes = self.pop(m);
        let (parent, position) = self.sibling_position(self.node(id));
        self.insert(parent, position + 1, nodes);
    }

    fn insert_nodes_before(&mut self, id: ElementId, m: usize) {
        let nodes = self.pop(m);
        let (parent, position) = self.sibling_position(self.node(id));
        self.insert(parent, position, nodes);
    }

    fn set_attribute(
        &mut self,
        name: &'static str,
        _ns: Option<&'static str>,
        value: &AttributeValue,
        id: ElementId,
    ) {
        let node = self.node(id);
        let text = match value {
            AttributeValue::Text(text) => Some(text.clone()),
            AttributeValue::Bool(true) => Some("true".to_string()),
            AttributeValue::Int(number) => Some(number.to_string()),
            AttributeValue::Float(number) => Some(number.to_string()),
            _ => None,
        };

        match text {
            Some(text) => self.nodes[node].attrs.insert(name.to_string(), text),
            None => self.nodes[node].attrs.remove(name),
        };
    }

    fn set_node_text(&mut self, _value: &str, _id: ElementId) {}

    fn create_event_listener(&mut self, _name: &'static str, _id: ElementId) {}

    fn remove_event_listener(&mut self, _name: &'static str, _id: ElementId) {}

    fn remove_node(&mut self, id: ElementId) {
        let node = self.node(id);
        self.detach(node);
    }

    fn push_root(&mut self, id: ElementId) {
        let node = self.node(id);
        self.stack.push(node);
    }
}

// ---------------------------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------------------------

struct Harness {
    dom: VirtualDom,
    mirror: Mirror,
}

impl Harness {
    fn new(app: fn() -> Element) -> Self {
        dioxus::html::set_event_converter(Box::new(TestConverter));

        let mut dom = VirtualDom::new(app);
        let mut mirror = Mirror::new();
        dom.rebuild(&mut mirror);

        Self { dom, mirror }
    }

    fn html(&self) -> String {
        dioxus_ssr::render(&self.dom)
    }

    /// The element whose `attr` has `value`.
    fn by(&self, attr: &str, value: &str) -> ElementId {
        self.mirror
            .find(&|node| node.attrs.get(attr).is_some_and(|found| found == value))
            .unwrap_or_else(|| panic!("no element with {attr}={value:?} in {}", self.html()))
    }

    /// The first element with `attr`.
    fn with(&self, attr: &str) -> ElementId {
        self.mirror
            .find(&|node| node.attrs.contains_key(attr))
            .unwrap_or_else(|| panic!("no element with {attr} in {}", self.html()))
    }

    /// Dispatches an event and applies the resulting render. Returns whether the default action
    /// is still enabled.
    fn fire(&mut self, name: &str, target: ElementId, data: TestEvent, bubbles: bool) -> bool {
        let payload: Rc<dyn Any> = Rc::new(PlatformEventData::new(Box::new(data)));
        let event = Event::new(payload, bubbles);
        self.dom.runtime().handle_event(name, event.clone(), target);
        self.dom.render_immediate(&mut self.mirror);

        event.default_action_enabled()
    }

    fn click(&mut self, target: ElementId) {
        self.fire("click", target, TestEvent::Mouse, true);
    }

    fn key(&mut self, target: ElementId, key: Key) -> bool {
        self.fire(
            "keydown",
            target,
            TestEvent::Key(TestKey(key, Modifiers::empty())),
            true,
        )
    }

    fn focus(&mut self, target: ElementId) {
        self.fire("focus", target, TestEvent::Focus, false);
    }

    fn change(&mut self, target: ElementId, value: &str) {
        self.fire("change", target, TestEvent::Form(value.to_string()), true);
    }

    /// Attributes of every element of `tag` in the current markup.
    fn tags(&self, tag: &str) -> Vec<Vec<(String, String)>> {
        opening_tags(&self.html(), tag)
    }

    /// The attribute of the first element of `tag` whose `key` attribute equals `value`.
    fn attr_of(&self, tag: &str, key: &str, value: &str, wanted: &str) -> Option<String> {
        self.tags(tag)
            .into_iter()
            .find(|attrs| attribute(attrs, key).as_deref() == Some(value))
            .and_then(|attrs| attribute(&attrs, wanted))
    }
}

fn space() -> Key {
    Key::Character(" ".to_string())
}

thread_local! {
    static CHANGES: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
    static LIST_CHANGES: RefCell<Vec<Vec<String>>> = const { RefCell::new(Vec::new()) };
}

fn record(value: String) {
    CHANGES.with(|changes| changes.borrow_mut().push(value));
}

fn changes() -> Vec<String> {
    CHANGES.with(|changes| changes.borrow().clone())
}

fn record_list(values: Vec<String>) {
    LIST_CHANGES.with(|changes| changes.borrow_mut().push(values));
}

fn list_changes() -> Vec<Vec<String>> {
    LIST_CHANGES.with(|changes| changes.borrow().clone())
}

// ---------------------------------------------------------------------------------------------
// Select
// ---------------------------------------------------------------------------------------------

fn plans() -> Vec<SelectOption> {
    vec![
        "Free".into(),
        "Pro".into(),
        SelectOption::new("team", "Team").disabled(true),
        "Scale".into(),
    ]
}

fn select_app() -> Element {
    rsx! {
        Select { aria_label: "Plan", name: "plan", options: plans(), on_value_change: record }
    }
}

impl Harness {
    fn trigger(&self) -> ElementId {
        self.with("data-ui-select-trigger")
    }

    fn select_option(&self, value: &str) -> ElementId {
        self.by("data-value", value)
    }

    fn expanded(&self) -> Option<String> {
        self.attr_of("button", "data-ui-select-trigger", "true", "aria-expanded")
    }

    fn list_hidden(&self) -> bool {
        self.attr_of("div", "data-ui-select-list", "true", "hidden")
            .is_some()
    }

    fn active_option(&self) -> Option<String> {
        self.tags("button")
            .into_iter()
            .find(|attrs| attribute(attrs, "data-active").is_some())
            .and_then(|attrs| attribute(&attrs, "data-value"))
    }

    fn hidden_inputs(&self) -> Vec<(String, String)> {
        self.tags("input")
            .into_iter()
            .filter(|attrs| attribute(attrs, "type").as_deref() == Some("hidden"))
            .map(|attrs| {
                (
                    attribute(&attrs, "name").unwrap_or_default(),
                    attribute(&attrs, "value").unwrap_or_default(),
                )
            })
            .collect()
    }
}

#[test]
fn clicking_the_trigger_opens_an_in_tree_list_behind_a_dismiss_layer() {
    let mut harness = Harness::new(select_app);

    assert_eq!(harness.expanded().as_deref(), Some("false"));
    assert!(harness.list_hidden());
    assert!(!harness.html().contains("ui-dioxus-dismiss-layer"));

    harness.click(harness.trigger());

    let html = harness.html();
    assert_eq!(harness.expanded().as_deref(), Some("true"));
    assert!(!harness.list_hidden());
    assert!(html.contains(r#"data-state="open""#));
    assert!(
        !html.contains("popover"),
        "panels render without the popover attribute"
    );

    // The layer sits before the list, inside the control, and closes the list on click.
    let layer = html
        .find("ui-dioxus-dismiss-layer")
        .expect("a dismiss layer");
    let list = html.find("data-ui-select-list").expect("a list");
    assert!(layer < list);

    harness.click(harness.by("data-slot", "dismiss-layer"));
    assert_eq!(harness.expanded().as_deref(), Some("false"));
    assert!(harness.list_hidden());
    assert_eq!(changes(), Vec::<String>::new());
}

#[test]
fn clicking_an_option_selects_it_closes_and_submits_it() {
    let mut harness = Harness::new(select_app);

    assert_eq!(
        harness.hidden_inputs(),
        Vec::<(String, String)>::new(),
        "nothing chosen, nothing submitted"
    );

    harness.click(harness.trigger());
    harness.click(harness.select_option("Pro"));

    assert_eq!(changes(), ["Pro"]);
    assert_eq!(harness.expanded().as_deref(), Some("false"));
    assert!(
        harness
            .html()
            .contains(r#"<span data-ui-select-value="true">Pro</span>"#)
    );
    assert_eq!(
        harness.hidden_inputs(),
        [("plan".to_string(), "Pro".to_string())]
    );
    assert!(
        harness
            .attr_of("option", "value", "Pro", "selected")
            .is_some()
    );

    // A disabled option never changes the value.
    harness.click(harness.trigger());
    harness.click(harness.select_option("team"));
    assert_eq!(changes(), ["Pro"]);
}

#[test]
fn arrow_keys_open_the_list_and_move_past_disabled_options() {
    let mut harness = Harness::new(select_app);
    let trigger = harness.trigger();

    // Without a selection, ArrowDown starts from the first option and lands on the second.
    assert!(
        !harness.key(trigger, Key::ArrowDown),
        "handled keys prevent the default"
    );
    assert_eq!(harness.expanded().as_deref(), Some("true"));
    assert_eq!(harness.active_option().as_deref(), Some("Pro"));

    // Focus stays on the trigger on Dioxus Native, so keys there act on the active option.
    harness.key(trigger, Key::ArrowDown);
    assert_eq!(harness.active_option().as_deref(), Some("Scale"));
    harness.key(trigger, Key::ArrowDown);
    assert_eq!(harness.active_option().as_deref(), Some("Free"));
    harness.key(trigger, Key::ArrowUp);
    assert_eq!(harness.active_option().as_deref(), Some("Scale"));
    harness.key(trigger, Key::Home);
    assert_eq!(harness.active_option().as_deref(), Some("Free"));
    harness.key(trigger, Key::End);
    assert_eq!(harness.active_option().as_deref(), Some("Scale"));

    harness.key(trigger, Key::Enter);
    assert_eq!(changes(), ["Scale"]);
    assert_eq!(harness.expanded().as_deref(), Some("false"));
    assert_eq!(harness.active_option(), None);
}

#[test]
fn keys_on_a_focused_option_move_select_and_escape() {
    let mut harness = Harness::new(select_app);

    harness.key(harness.trigger(), space());
    assert_eq!(harness.active_option().as_deref(), Some("Free"));

    harness.key(harness.select_option("Free"), Key::ArrowDown);
    assert_eq!(harness.active_option().as_deref(), Some("Pro"));
    harness.key(harness.select_option("Pro"), space());
    assert_eq!(changes(), ["Pro"]);
    assert_eq!(harness.expanded().as_deref(), Some("false"));

    // Enter reopens on the selected option; Escape on an option closes without a change.
    harness.key(harness.trigger(), Key::Enter);
    assert_eq!(harness.active_option().as_deref(), Some("Pro"));
    assert!(!harness.key(harness.select_option("Pro"), Key::Escape));
    assert_eq!(harness.expanded().as_deref(), Some("false"));
    assert_eq!(changes(), ["Pro"]);
}

#[test]
fn escape_and_tab_close_the_list_from_the_trigger() {
    let mut harness = Harness::new(select_app);
    let trigger = harness.trigger();

    harness.click(trigger);
    assert!(!harness.key(trigger, Key::Escape));
    assert_eq!(harness.expanded().as_deref(), Some("false"));

    // Escape on a closed select is left to the page.
    assert!(harness.key(trigger, Key::Escape));

    harness.key(trigger, Key::ArrowDown);
    assert!(
        harness.key(trigger, Key::Tab),
        "Tab keeps its default focus move"
    );
    assert_eq!(harness.expanded().as_deref(), Some("false"));

    // Other keys on a closed trigger are ignored.
    assert!(harness.key(trigger, Key::F2));
    assert_eq!(harness.expanded().as_deref(), Some("false"));
}

#[test]
fn trigger_focus_clears_the_active_option() {
    let mut harness = Harness::new(select_app);
    let trigger = harness.trigger();

    harness.key(trigger, Key::ArrowDown);
    assert_eq!(harness.active_option().as_deref(), Some("Pro"));

    // Focus back on the trigger (browsers) means keys act from the selection again.
    harness.focus(trigger);
    assert_eq!(harness.active_option(), None);
    harness.key(trigger, Key::ArrowUp);
    assert_eq!(harness.active_option().as_deref(), Some("Scale"));
}

fn controlled_select_app() -> Element {
    rsx! {
        Select { aria_label: "Plan", name: "plan", options: plans(), value: "Free", on_value_change: record }
    }
}

#[test]
fn a_controlled_select_reports_choices_but_keeps_its_value() {
    let mut harness = Harness::new(controlled_select_app);

    assert_eq!(
        harness.hidden_inputs(),
        [("plan".to_string(), "Free".to_string())]
    );

    harness.click(harness.trigger());
    harness.click(harness.select_option("Pro"));

    assert_eq!(changes(), ["Pro"]);
    assert!(
        harness
            .html()
            .contains(r#"<span data-ui-select-value="true">Free</span>"#)
    );
    assert_eq!(
        harness.hidden_inputs(),
        [("plan".to_string(), "Free".to_string())]
    );

    // Like lumen-react, picking the current value reports it again.
    harness.click(harness.trigger());
    harness.click(harness.select_option("Free"));
    assert_eq!(changes(), ["Pro", "Free"]);
}

#[test]
fn a_native_control_change_updates_the_select() {
    let mut harness = Harness::new(select_app);

    harness.change(harness.with("data-ui-select-native"), "Scale");

    assert_eq!(changes(), ["Scale"]);
    assert_eq!(
        harness.hidden_inputs(),
        [("plan".to_string(), "Scale".to_string())]
    );
}

fn disabled_select_app() -> Element {
    rsx! {
        Select { aria_label: "Plan", default_value: "Pro", disabled: true, name: "plan", options: plans() }
    }
}

#[test]
fn a_disabled_select_ignores_clicks_and_submits_nothing() {
    let mut harness = Harness::new(disabled_select_app);

    harness.click(harness.trigger());
    assert_eq!(harness.expanded().as_deref(), Some("false"));
    assert_eq!(harness.hidden_inputs(), Vec::<(String, String)>::new());
}

// ---------------------------------------------------------------------------------------------
// ListBox
// ---------------------------------------------------------------------------------------------

fn reviewers() -> Vec<SelectOption> {
    vec![
        SelectOption::new("amina", "Amina").disabled(true),
        SelectOption::new("bruno", "Bruno"),
        SelectOption::new("chen", "Chen"),
        SelectOption::new("dana", "Dana"),
    ]
}

impl Harness {
    fn list(&self) -> ElementId {
        self.with("data-ui-list-box-list")
    }

    fn list_attr(&self, wanted: &str) -> Option<String> {
        self.attr_of("div", "data-ui-list-box-list", "true", wanted)
    }

    fn active_text(&self) -> Option<String> {
        let id = self.list_attr("aria-activedescendant")?;
        self.attr_of("div", "id", &id, "data-value")
    }

    fn selected_values(&self) -> Vec<String> {
        self.tags("div")
            .into_iter()
            .filter(|attrs| {
                attribute(attrs, "role").as_deref() == Some("option")
                    && attribute(attrs, "aria-selected").as_deref() == Some("true")
            })
            .filter_map(|attrs| attribute(&attrs, "data-value"))
            .collect()
    }
}

fn list_app() -> Element {
    rsx! {
        ListBox { aria_label: "Reviewer", name: "reviewer", options: reviewers(), on_value_change: record_list }
    }
}

#[test]
fn list_box_keys_move_the_active_option_and_select_it() {
    let mut harness = Harness::new(list_app);
    let list = harness.list();

    // The active option starts on the first enabled option and skips disabled ones.
    assert_eq!(harness.active_text().as_deref(), Some("bruno"));
    assert_eq!(
        harness.hidden_inputs(),
        [("reviewer".to_string(), String::new())]
    );

    assert!(!harness.key(list, Key::ArrowDown));
    assert_eq!(harness.active_text().as_deref(), Some("chen"));
    harness.key(list, Key::End);
    assert_eq!(harness.active_text().as_deref(), Some("dana"));
    harness.key(list, Key::ArrowDown);
    assert_eq!(harness.active_text().as_deref(), Some("bruno"));
    harness.key(list, Key::ArrowUp);
    assert_eq!(harness.active_text().as_deref(), Some("dana"));
    harness.key(list, Key::Home);
    assert_eq!(harness.active_text().as_deref(), Some("bruno"));
    assert_eq!(
        list_changes(),
        Vec::<Vec<String>>::new(),
        "moving does not select by default"
    );

    harness.key(list, Key::Enter);
    assert_eq!(list_changes(), [vec!["bruno".to_string()]]);
    harness.key(list, Key::ArrowDown);
    harness.key(list, space());
    assert_eq!(harness.selected_values(), ["chen"]);
    assert_eq!(
        harness.hidden_inputs(),
        [("reviewer".to_string(), "chen".to_string())]
    );

    // Unhandled keys keep their default action.
    assert!(harness.key(list, Key::Tab));
}

#[test]
fn list_box_clicks_select_enabled_options_only() {
    let mut harness = Harness::new(list_app);

    harness.click(harness.by("data-value", "dana"));
    assert_eq!(harness.selected_values(), ["dana"]);
    assert_eq!(harness.active_text().as_deref(), Some("dana"));

    harness.click(harness.by("data-value", "amina"));
    assert_eq!(harness.selected_values(), ["dana"]);
    assert_eq!(harness.active_text().as_deref(), Some("dana"));
    assert_eq!(list_changes(), [vec!["dana".to_string()]]);
}

fn multiple_list_app() -> Element {
    rsx! {
        ListBox {
            aria_label: "Reviewers",
            default_value: vec!["dana".to_string()],
            multiple: true,
            name: "reviewers",
            options: reviewers(),
            on_value_change: record_list,
        }
    }
}

#[test]
fn multiple_list_boxes_toggle_and_submit_in_option_order() {
    let mut harness = Harness::new(multiple_list_app);
    let list = harness.list();

    assert_eq!(
        harness.list_attr("aria-multiselectable").as_deref(),
        Some("true")
    );
    assert_eq!(harness.active_text().as_deref(), Some("dana"));

    harness.click(harness.by("data-value", "bruno"));
    assert_eq!(harness.selected_values(), ["bruno", "dana"]);
    assert_eq!(
        harness.hidden_inputs(),
        [
            ("reviewers".to_string(), "bruno".to_string()),
            ("reviewers".to_string(), "dana".to_string()),
        ]
    );

    // Space toggles the active option off again.
    harness.key(list, space());
    assert_eq!(harness.selected_values(), ["dana"]);
    assert_eq!(
        list_changes(),
        [
            vec!["dana".to_string(), "bruno".to_string()],
            vec!["dana".to_string()],
        ]
    );
}

fn following_list_app() -> Element {
    rsx! {
        ListBox {
            aria_label: "Reviewer",
            options: reviewers(),
            selection_follows_focus: true,
            on_value_change: record_list,
        }
    }
}

#[test]
fn selection_can_follow_the_active_option() {
    let mut harness = Harness::new(following_list_app);
    let list = harness.list();

    harness.key(list, Key::ArrowDown);
    harness.key(list, Key::End);
    assert_eq!(harness.selected_values(), ["dana"]);
    assert_eq!(
        list_changes(),
        [vec!["chen".to_string()], vec!["dana".to_string()]]
    );
}

fn loading_list_app() -> Element {
    rsx! {
        ListBox { aria_label: "Reviewer", loading: true, name: "reviewer", options: reviewers(), on_value_change: record_list }
    }
}

#[test]
fn loading_list_boxes_ignore_keys_and_submit_nothing() {
    let mut harness = Harness::new(loading_list_app);

    assert!(harness.key(harness.list(), Key::ArrowDown));
    assert!(harness.key(harness.list(), Key::Enter));
    assert_eq!(list_changes(), Vec::<Vec<String>>::new());
    assert_eq!(harness.hidden_inputs(), Vec::<(String, String)>::new());
    assert_eq!(harness.list_attr("aria-activedescendant"), None);
    assert_eq!(harness.list_attr("tabindex"), None);
}

fn controlled_list_app() -> Element {
    rsx! {
        ListBox {
            aria_label: "Reviewer",
            name: "reviewer",
            options: reviewers(),
            value: vec!["chen".to_string()],
            on_value_change: record_list,
        }
    }
}

#[test]
fn controlled_list_boxes_report_changes_but_keep_their_value() {
    let mut harness = Harness::new(controlled_list_app);

    harness.click(harness.by("data-value", "dana"));
    assert_eq!(list_changes(), [vec!["dana".to_string()]]);
    assert_eq!(harness.selected_values(), ["chen"]);
    assert_eq!(
        harness.hidden_inputs(),
        [("reviewer".to_string(), "chen".to_string())]
    );
    // The clicked option stays active even though the owner kept the old value.
    assert_eq!(harness.active_text().as_deref(), Some("dana"));
}

// ---------------------------------------------------------------------------------------------
// NativeSelect
// ---------------------------------------------------------------------------------------------

fn native_app() -> Element {
    rsx! {
        NativeSelect {
            name: "status",
            options: vec!["Draft".into(), "Live".into()],
            placeholder: "Choose",
            onchange: move |event: FormEvent| record(event.value()),
        }
    }
}

#[test]
fn an_uncontrolled_native_select_tracks_the_chosen_option() {
    let mut harness = Harness::new(native_app);

    assert!(harness.attr_of("option", "value", "", "selected").is_some());

    harness.change(harness.by("name", "status"), "Live");

    assert_eq!(changes(), ["Live"]);
    assert_eq!(harness.attr_of("option", "value", "", "selected"), None);
    assert!(
        harness
            .attr_of("option", "value", "Live", "selected")
            .is_some()
    );
}
