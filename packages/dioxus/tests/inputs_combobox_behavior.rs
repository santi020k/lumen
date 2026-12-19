//! Behavior of Combobox, Autocomplete, and Mentions: keyboard paths, filtering, selection,
//! insertion, and the open-state markup that intentionally differs from lumen-react (the dismiss
//! layer). Events are dispatched straight into a `VirtualDom` and the result is read back with SSR.

// cspell:words mousedown

mod support;

use std::cell::RefCell;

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
        FocusData, FormData, FormValue, HasFileData, HasFocusData, HasFormData, HasKeyboardData,
        HasMouseData, HtmlEventConverter, ImageData, Key, KeyboardData, Location, MediaData,
        Modifiers, MountedData, MouseData, PlatformEventData, PointerData, ResizeData, ScrollData,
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
            dom.render_immediate(&mut NoOpMutations);

            Self { dom }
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

        /// Whether any mounted element listens for `listener` with the given attribute.
        pub fn has(&self, listener: &str, attribute: (&str, &str)) -> bool {
            self.mounted().into_iter().any(|entry| {
                entry.listeners.contains(&listener)
                    && entry
                        .attributes
                        .iter()
                        .any(|(key, text)| *key == attribute.0 && text == attribute.1)
            })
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
            self.dom.render_immediate(&mut NoOpMutations);

            event
        }

        /// Types `value` into the element (an `input` event). Returns nothing because the
        /// components never cancel input events.
        pub fn input(&mut self, target: ElementId, value: &str) {
            self.send("input", TestForm(value.to_string()), target, true);
        }

        /// Presses a key on the element. Returns whether the default action was prevented.
        pub fn key(&mut self, target: ElementId, press: KeyPress) -> bool {
            !self
                .send("keydown", press, target, true)
                .default_action_enabled()
        }

        /// Presses a key on an event that was already canceled by an earlier listener.
        pub fn canceled_key(&mut self, target: ElementId, press: KeyPress) {
            let payload: Rc<dyn Any> = Rc::new(PlatformEventData::new(Box::new(press)));
            let event = Event::new(payload, true);

            event.prevent_default();
            self.dom.runtime().handle_event("keydown", event, target);
            self.dom.render_immediate(&mut NoOpMutations);
        }

        /// Clicks the element. Returns whether the default action was prevented.
        pub fn click(&mut self, target: ElementId) -> bool {
            !self
                .send("click", TestPointer, target, true)
                .default_action_enabled()
        }

        /// Presses the mouse on the element. Returns whether the default action was prevented.
        pub fn mouse_down(&mut self, target: ElementId) -> bool {
            !self
                .send("mousedown", TestPointer, target, true)
                .default_action_enabled()
        }

        pub fn focus(&mut self, target: ElementId) {
            self.send("focus", TestFocus, target, false);
        }

        pub fn blur(&mut self, target: ElementId) {
            self.send("blur", TestFocus, target, false);
        }
    }
}

thread_local! {
    static LOG: RefCell<Vec<String>> = const { RefCell::new(Vec::new()) };
}

fn log(entry: impl Into<String>) {
    LOG.with(|log| log.borrow_mut().push(entry.into()));
}

fn take_log() -> Vec<String> {
    LOG.with(|log| log.borrow_mut().drain(..).collect())
}

fn first(html: &str, tag: &str) -> Vec<(String, String)> {
    opening_tags(html, tag)
        .into_iter()
        .next()
        .unwrap_or_else(|| panic!("no <{tag}> in {html}"))
}

fn attr(html: &str, tag: &str, name: &str) -> Option<String> {
    attribute(&first(html, tag), name)
}

fn press(key: Key) -> KeyPress {
    KeyPress::new(key)
}

// ---------------------------------------------------------------------------------------------
// Combobox

fn frameworks() -> Vec<SelectOption> {
    vec!["Astro".into(), "React".into(), "Web Components".into()]
}

fn combobox_app() -> Element {
    rsx! {
        Combobox {
            label: "Framework",
            list: "fw",
            name: "framework",
            on_value_change: move |value: String| log(value),
            options: frameworks(),
        }
    }
}

struct ComboboxView {
    expanded: String,
    active: Option<String>,
    value: Option<String>,
    list_hidden: bool,
    options: Vec<String>,
    dismiss_layer: bool,
}

fn combobox_view(harness: &Harness) -> ComboboxView {
    let html = harness.html();
    let input = first(&html, "input");
    let list = opening_tags(&html, "div")
        .into_iter()
        .find(|attributes| attribute(attributes, "role").as_deref() == Some("listbox"))
        .unwrap_or_else(|| panic!("no listbox in {html}"));

    ComboboxView {
        expanded: attribute(&input, "aria-expanded").unwrap_or_default(),
        active: attribute(&input, "aria-activedescendant"),
        value: attribute(&input, "value"),
        list_hidden: attribute(&list, "hidden").is_some(),
        options: opening_tags(&html, "button")
            .iter()
            .filter_map(|attributes| attribute(attributes, "data-value"))
            .collect(),
        dismiss_layer: html.contains("ui-dioxus-dismiss-layer"),
    }
}

#[test]
fn combobox_traverses_and_commits_options_with_the_keyboard() {
    let mut harness = Harness::new(combobox_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.focus(input);
    let view = combobox_view(&harness);
    assert_eq!(view.expanded, "true");
    assert!(!view.list_hidden);
    assert!(view.dismiss_layer);
    assert_eq!(view.active, None);

    assert!(harness.key(input, press(Key::ArrowDown)));
    assert_eq!(
        combobox_view(&harness).active.as_deref(),
        Some("fw-option-0")
    );
    assert!(harness.key(input, press(Key::ArrowDown)));
    assert_eq!(
        combobox_view(&harness).active.as_deref(),
        Some("fw-option-1")
    );
    assert!(harness.key(input, press(Key::ArrowDown)));
    assert_eq!(
        combobox_view(&harness).active.as_deref(),
        Some("fw-option-2")
    );
    assert!(harness.key(input, press(Key::ArrowDown)));
    assert_eq!(
        combobox_view(&harness).active.as_deref(),
        Some("fw-option-0")
    );
    assert!(harness.key(input, press(Key::ArrowUp)));
    assert_eq!(
        combobox_view(&harness).active.as_deref(),
        Some("fw-option-2")
    );

    let html = harness.html();
    let selected: Vec<String> = opening_tags(&html, "button")
        .iter()
        .map(|attributes| attribute(attributes, "aria-selected").unwrap_or_default())
        .collect();
    assert_eq!(selected, ["false", "false", "true"]);

    assert!(harness.key(input, press(Key::Enter)));
    let view = combobox_view(&harness);
    assert_eq!(view.value.as_deref(), Some("Web Components"));
    assert_eq!(view.expanded, "false");
    assert!(view.list_hidden);
    assert!(!view.dismiss_layer);
    assert_eq!(view.active, None);
    assert_eq!(take_log(), ["Web Components"]);
}

fn combobox_select_app() -> Element {
    rsx! {
        Combobox {
            default_value: "react",
            label: "Framework",
            list: "fw",
            mode: ComboboxMode::Select,
            name: "framework",
            on_value_change: move |value: String| log(value),
            options: vec![
                SelectOption::new("astro", "Astro"),
                SelectOption::new("react", "React"),
                SelectOption::new("wc", "Web Components"),
            ],
        }
    }
}

fn hidden_value(harness: &Harness) -> Option<String> {
    let html = harness.html();

    opening_tags(&html, "input")
        .into_iter()
        .find(|attributes| attribute(attributes, "type").as_deref() == Some("hidden"))
        .and_then(|attributes| attribute(&attributes, "value"))
}

#[test]
fn combobox_select_mode_shows_labels_reverts_and_clears() {
    let mut harness = Harness::new(combobox_select_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    assert_eq!(combobox_view(&harness).value.as_deref(), Some("React"));
    assert_eq!(hidden_value(&harness).as_deref(), Some("react"));

    // Opening shows every option; typing filters; Escape puts the chosen label back.
    harness.focus(input);
    assert_eq!(combobox_view(&harness).options, ["astro", "react", "wc"]);
    harness.input(input, "web");
    assert_eq!(combobox_view(&harness).options, ["wc"]);
    assert!(harness.key(input, press(Key::Escape)));
    let view = combobox_view(&harness);
    assert_eq!(view.value.as_deref(), Some("React"));
    assert_eq!(view.options, ["astro", "react", "wc"]);

    // Choosing writes the value to the hidden input and shows the label.
    harness.input(input, "web");
    assert!(harness.key(input, press(Key::ArrowDown)));
    assert!(harness.key(input, press(Key::Enter)));
    assert_eq!(
        combobox_view(&harness).value.as_deref(),
        Some("Web Components")
    );
    assert_eq!(hidden_value(&harness).as_deref(), Some("wc"));
    assert_eq!(take_log(), ["wc"]);

    // Enter with no active option reverts and keeps its default action.
    harness.input(input, "zzz");
    assert!(!harness.key(input, press(Key::Enter)));
    assert_eq!(
        combobox_view(&harness).value.as_deref(),
        Some("Web Components")
    );

    // Emptied text clears the choice when focus leaves.
    harness.input(input, " ");
    harness.blur(input);
    assert_eq!(combobox_view(&harness).value.unwrap_or_default(), "");
    assert_eq!(hidden_value(&harness).unwrap_or_default(), "");
    assert_eq!(take_log(), [""]);
}

fn combobox_clear_app() -> Element {
    rsx! {
        Combobox {
            clear_label: "Clear framework",
            default_value: "Astro",
            empty_message: "No frameworks match",
            label: "Framework",
            list: "fw",
            on_value_change: move |value: String| log(value),
            options: frameworks(),
        }
    }
}

fn status_state(harness: &Harness) -> Option<String> {
    let html = harness.html();

    opening_tags(&html, "div")
        .into_iter()
        .find(|attributes| attribute(attributes, "role").as_deref() == Some("status"))
        .and_then(|attributes| attribute(&attributes, "data-state"))
}

#[test]
fn combobox_clear_button_and_no_match_status() {
    let mut harness = Harness::new(combobox_clear_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    assert!(harness.html().contains("data-ui-combobox-clear"));
    assert_eq!(status_state(&harness).as_deref(), Some("closed"));
    assert!(!harness.html().contains("No frameworks match"));

    // A typed query that matches nothing swaps the list for the status.
    harness.focus(input);
    harness.input(input, "zzz");
    let view = combobox_view(&harness);
    assert_eq!(view.expanded, "false");
    assert!(view.list_hidden);
    assert_eq!(status_state(&harness).as_deref(), Some("open"));
    assert!(harness.html().contains("No frameworks match"));
    assert_eq!(take_log(), ["zzz"]);

    // Escape closes the status like the list.
    assert!(harness.key(input, press(Key::Escape)));
    assert_eq!(status_state(&harness).as_deref(), Some("closed"));
    assert!(!harness.html().contains("No frameworks match"));

    // The clear button empties the value and goes away with it.
    let clear = harness.find(
        "onclick",
        Some((
            "class",
            "ui-button ui-button--ghost ui-button--icon ui-combobox__clear",
        )),
    );
    harness.click(clear);
    assert_eq!(combobox_view(&harness).value.unwrap_or_default(), "");
    assert!(!harness.html().contains("data-ui-combobox-clear"));
    assert_eq!(take_log(), [""]);
}

#[test]
fn combobox_clear_button_clears_the_choice_in_select_mode() {
    fn app() -> Element {
        rsx! {
            Combobox {
                clear_label: "Clear framework",
                default_value: "react",
                list: "fw",
                mode: ComboboxMode::Select,
                name: "framework",
                on_value_change: move |value: String| log(value),
                options: vec![SelectOption::new("astro", "Astro"), SelectOption::new("react", "React")],
            }
        }
    }

    let mut harness = Harness::new(app);
    let clear = harness.find(
        "onclick",
        Some((
            "class",
            "ui-button ui-button--ghost ui-button--icon ui-combobox__clear",
        )),
    );

    harness.click(clear);
    assert_eq!(combobox_view(&harness).value.unwrap_or_default(), "");
    assert_eq!(hidden_value(&harness).unwrap_or_default(), "");
    assert_eq!(take_log(), [""]);
}

#[test]
fn combobox_arrow_up_opens_on_the_last_option() {
    let mut harness = Harness::new(combobox_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    assert!(harness.key(input, press(Key::ArrowUp)));
    let view = combobox_view(&harness);
    assert_eq!(view.expanded, "true");
    assert_eq!(view.active.as_deref(), Some("fw-option-2"));
}

#[test]
fn combobox_ignores_composition_shortcuts_and_editing_keys() {
    let mut harness = Harness::new(combobox_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.focus(input);
    harness.key(input, press(Key::ArrowDown));

    for key in [Key::Enter, Key::Escape, Key::ArrowDown] {
        assert!(!harness.key(input, press(key).composing()));
    }

    for modifiers in [
        Modifiers::ALT,
        Modifiers::CONTROL,
        Modifiers::META,
        Modifiers::SUPER,
    ] {
        assert!(!harness.key(input, press(Key::Enter).with(modifiers)));
    }

    let view = combobox_view(&harness);
    assert_eq!(view.value.as_deref(), Some(""));
    assert_eq!(view.expanded, "true");
    assert_eq!(view.active.as_deref(), Some("fw-option-0"));

    for key in [Key::Home, Key::End, Key::ArrowLeft, Key::ArrowRight] {
        assert!(!harness.key(input, press(key)));
    }

    assert!(harness.key(input, press(Key::Escape)));
    assert_eq!(combobox_view(&harness).expanded, "false");
    // With the list closed, Enter and Escape keep their default actions (such as submitting a
    // form).
    assert!(!harness.key(input, press(Key::Enter)));
    assert!(!harness.key(input, press(Key::Escape)));
    assert_eq!(take_log(), Vec::<String>::new());
}

fn combobox_canceling_app() -> Element {
    rsx! {
        Combobox {
            list: "fw",
            onkeydown: move |event: KeyboardEvent| event.prevent_default(),
            options: frameworks(),
        }
    }
}

#[test]
fn combobox_honors_keys_canceled_by_the_app() {
    let mut harness = Harness::new(combobox_canceling_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.focus(input);
    harness.key(input, press(Key::ArrowDown));
    assert_eq!(combobox_view(&harness).active, None);

    harness.canceled_key(input, press(Key::Escape));
    assert_eq!(combobox_view(&harness).expanded, "true");
}

fn combobox_readonly_app() -> Element {
    rsx! { Combobox { list: "fw", options: frameworks(), readonly: true } }
}

fn combobox_disabled_app() -> Element {
    rsx! { Combobox { disabled: true, list: "fw", options: frameworks() } }
}

#[test]
fn combobox_stays_closed_while_readonly_or_disabled() {
    for app in [combobox_readonly_app, combobox_disabled_app] {
        let mut harness = Harness::new(app);
        let input = harness.find("oninput", Some(("id", "fw-input")));

        harness.focus(input);
        harness.click(input);
        assert!(!harness.key(input, press(Key::ArrowDown)));

        let view = combobox_view(&harness);
        assert_eq!(view.expanded, "false");
        assert!(view.list_hidden);
        assert!(!view.dismiss_layer);
    }
}

#[test]
fn combobox_typing_filters_options_and_clears_the_active_one() {
    let mut harness = Harness::new(combobox_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.input(input, " RE");
    let view = combobox_view(&harness);
    assert_eq!(view.expanded, "true");
    assert_eq!(view.options, ["React"]);
    assert_eq!(view.value.as_deref(), Some(" RE"));
    assert_eq!(take_log(), [" RE"]);

    harness.key(input, press(Key::ArrowDown));
    assert_eq!(
        combobox_view(&harness).active.as_deref(),
        Some("fw-option-0")
    );

    harness.input(input, " REx");
    let view = combobox_view(&harness);
    assert_eq!(view.options, Vec::<String>::new());
    assert_eq!(view.active, None);
    assert_eq!(view.expanded, "true");

    // ArrowDown over an empty list keeps it open with nothing active, and Enter does nothing.
    assert!(harness.key(input, press(Key::ArrowDown)));
    assert_eq!(combobox_view(&harness).active, None);
    assert!(!harness.key(input, press(Key::Enter)));
    assert_eq!(take_log(), [" REx"]);
}

#[test]
fn combobox_click_selects_an_option_and_keeps_focus_in_the_input() {
    let mut harness = Harness::new(combobox_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.click(input);
    assert_eq!(combobox_view(&harness).expanded, "true");

    let react = harness.find("onclick", Some(("id", "fw-option-1")));
    assert!(harness.mouse_down(react));
    assert!(harness.click(react));

    let view = combobox_view(&harness);
    assert_eq!(view.value.as_deref(), Some("React"));
    assert_eq!(view.expanded, "false");
    assert_eq!(take_log(), ["React"]);
}

#[test]
fn combobox_closes_on_blur_tab_escape_and_outside_clicks() {
    let mut harness = Harness::new(combobox_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.focus(input);
    harness.blur(input);
    assert_eq!(combobox_view(&harness).expanded, "false");

    harness.focus(input);
    assert!(!harness.key(input, press(Key::Tab)));
    assert_eq!(combobox_view(&harness).expanded, "false");

    harness.focus(input);
    let layer = harness.find("onclick", Some(("class", "ui-dioxus-dismiss-layer")));
    harness.click(layer);
    let view = combobox_view(&harness);
    assert_eq!(view.expanded, "false");
    assert!(!view.dismiss_layer);
    assert_eq!(take_log(), Vec::<String>::new());
}

#[test]
fn combobox_open_markup_puts_the_dismiss_layer_first_and_drops_hidden() {
    let mut harness = Harness::new(combobox_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.focus(input);
    harness.key(input, press(Key::ArrowDown));

    let html = harness.html();
    let wrapper = html.find("data-ui-combobox").unwrap_or_default();
    let layer = html.find("ui-dioxus-dismiss-layer").unwrap_or_default();
    let label = html.find("<label").unwrap_or_default();
    assert!(
        wrapper < layer && layer < label,
        "the dismiss layer comes first: {html}"
    );
    assert_eq!(attr(&html, "input", "aria-controls").as_deref(), Some("fw"));
    assert_eq!(
        attr(&html, "input", "aria-autocomplete").as_deref(),
        Some("list")
    );
    assert_eq!(attr(&html, "input", "name").as_deref(), Some("framework"));
    assert!(!html.contains("popover"));

    let list = opening_tags(&html, "div")
        .into_iter()
        .find(|attributes| attribute(attributes, "id").as_deref() == Some("fw"))
        .unwrap_or_default();
    assert_eq!(attribute(&list, "hidden"), None);
    assert_eq!(
        attribute(&list, "aria-labelledby").as_deref(),
        Some("fw-input-label")
    );
}

fn combobox_disabled_options_app() -> Element {
    rsx! {
        Combobox {
            list: "fw",
            on_value_change: move |value: String| log(value),
            options: vec![
                SelectOption::new("astro", "Astro"),
                SelectOption::new("react", "React").disabled(true),
                SelectOption::new("wc", "Web Components"),
            ],
        }
    }
}

#[test]
fn combobox_skips_disabled_options_and_submits_option_values() {
    let mut harness = Harness::new(combobox_disabled_options_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    let html = harness.html();
    let disabled = opening_tags(&html, "button")
        .into_iter()
        .find(|attributes| attribute(attributes, "data-value").as_deref() == Some("react"))
        .unwrap_or_default();
    assert_eq!(attribute(&disabled, "disabled").as_deref(), Some(""));
    assert_eq!(
        attribute(&disabled, "aria-disabled").as_deref(),
        Some("true")
    );

    harness.key(input, press(Key::ArrowDown));
    harness.key(input, press(Key::ArrowDown));
    assert_eq!(
        combobox_view(&harness).active.as_deref(),
        Some("fw-option-2")
    );
    harness.key(input, press(Key::ArrowUp));
    assert_eq!(
        combobox_view(&harness).active.as_deref(),
        Some("fw-option-0")
    );

    let react = harness.find("onclick", Some(("id", "fw-option-1")));
    harness.click(react);
    assert_eq!(take_log(), Vec::<String>::new());

    // Typing matches labels as well as values; choosing inserts the value.
    harness.input(input, "web");
    harness.key(input, press(Key::ArrowDown));
    harness.key(input, press(Key::Enter));
    assert_eq!(combobox_view(&harness).value.as_deref(), Some("wc"));
    assert_eq!(take_log(), ["web", "wc"]);
}

fn combobox_controlled_app() -> Element {
    let mut value = use_signal(String::new);

    rsx! {
        Combobox {
            list: "fw",
            on_value_change: move |next: String| {
                log(next.clone());
                value.set(next);
            },
            options: vec!["Astro".into(), "React".into()],
            value: value(),
        }
        output { "{value}" }
    }
}

#[test]
fn combobox_notifies_a_controlled_owner_when_an_option_is_committed() {
    let mut harness = Harness::new(combobox_controlled_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.focus(input);
    harness.key(input, press(Key::ArrowDown));
    harness.key(input, press(Key::Enter));

    assert_eq!(combobox_view(&harness).value.as_deref(), Some("Astro"));
    assert!(harness.html().contains("<output>Astro</output>"));
    assert_eq!(take_log(), ["Astro"]);
}

fn combobox_fixed_value_app() -> Element {
    rsx! {
        Combobox {
            list: "fw",
            on_value_change: move |next: String| log(next),
            options: frameworks(),
            value: "Ast",
        }
    }
}

#[test]
fn combobox_controlled_value_waits_for_the_owner() {
    let mut harness = Harness::new(combobox_fixed_value_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.key(input, press(Key::ArrowDown));
    harness.key(input, press(Key::Enter));

    assert_eq!(take_log(), ["Astro"]);
    assert_eq!(combobox_view(&harness).value.as_deref(), Some("Ast"));
}

fn combobox_escape_app() -> Element {
    rsx! {
        div { onkeydown: move |_| log("parent"),
            Combobox { list: "fw", options: frameworks() }
        }
    }
}

#[test]
fn combobox_escape_that_closes_the_list_does_not_reach_parent_overlays() {
    let mut harness = Harness::new(combobox_escape_app);
    let input = harness.find("oninput", Some(("id", "fw-input")));

    harness.focus(input);
    assert!(harness.key(input, press(Key::Escape)));
    assert_eq!(take_log(), Vec::<String>::new());

    assert!(!harness.key(input, press(Key::Escape)));
    assert_eq!(take_log(), ["parent"]);
}

// ---------------------------------------------------------------------------------------------
// Autocomplete

fn autocomplete_app() -> Element {
    rsx! {
        Autocomplete {
            list: "fruit-list",
            oninput: move |event: FormEvent| log(event.value()),
            options: vec![
                "Apple".into(),
                SelectOption::new("mango", "Mango"),
                SelectOption::from("Kiwi").disabled(true),
            ],
            placeholder: "Fruit",
        }
    }
}

#[test]
fn autocomplete_options_render_a_datalist_after_the_input() {
    let mut harness = Harness::new(autocomplete_app);
    let html = harness.html();

    assert_eq!(attr(&html, "input", "list").as_deref(), Some("fruit-list"));
    // A native datalist input keeps its implicit role, like lumen-react.
    assert_eq!(attr(&html, "input", "role"), None);
    assert_eq!(attr(&html, "datalist", "id").as_deref(), Some("fruit-list"));
    assert!(html.find("<input").unwrap_or_default() < html.find("<datalist").unwrap_or_default());

    let options = opening_tags(&html, "option");
    let values: Vec<String> = options
        .iter()
        .filter_map(|attributes| attribute(attributes, "value"))
        .collect();
    assert_eq!(values, ["Apple", "mango", "Kiwi"]);
    assert_eq!(attribute(&options[2], "disabled").as_deref(), Some(""));
    assert!(html.contains(">Mango</option>"));

    let input = harness.find("oninput", None);
    harness.input(input, "Ma");
    assert_eq!(take_log(), ["Ma"]);
}

#[test]
fn autocomplete_without_options_renders_only_the_input() {
    let html = dioxus_ssr::render_element(rsx! { Autocomplete { list: "fruit-list" } });

    assert!(!html.contains("datalist"));
    assert_eq!(opening_tags(&html, "input").len(), 1);
}

// ---------------------------------------------------------------------------------------------
// Mentions

fn mentions_app() -> Element {
    rsx! {
        Mentions {
            name: "comment",
            on_value_change: move |value: String| log(value),
            options: vec!["alice".into(), "alfred".into(), "albert".into(), "bob".into()],
        }
    }
}

struct MentionsView {
    expanded: String,
    active: Option<String>,
    value: Option<String>,
    controls: Option<String>,
    list_id: Option<String>,
    list_hidden: bool,
    options: Vec<String>,
    tab_indexes: Vec<String>,
    dismiss_layer: bool,
}

fn mentions_view(harness: &Harness) -> MentionsView {
    let html = harness.html();
    let textarea = first(&html, "textarea");
    let list = first(&html, "ul");
    let buttons = opening_tags(&html, "button");

    MentionsView {
        expanded: attribute(&textarea, "aria-expanded").unwrap_or_default(),
        active: attribute(&textarea, "aria-activedescendant"),
        value: attribute(&textarea, "value"),
        controls: attribute(&textarea, "aria-controls"),
        list_id: attribute(&list, "id"),
        list_hidden: attribute(&list, "hidden").is_some(),
        options: buttons
            .iter()
            .filter_map(|attributes| attribute(attributes, "data-value"))
            .collect(),
        tab_indexes: buttons
            .iter()
            .filter_map(|attributes| attribute(attributes, "tabindex"))
            .collect(),
        dismiss_layer: html.contains("ui-dioxus-dismiss-layer"),
    }
}

#[test]
fn mentions_typing_the_trigger_lists_matching_options() {
    let mut harness = Harness::new(mentions_app);
    let textarea = harness.find("oninput", None);

    harness.input(textarea, "Hello @AL");
    let view = mentions_view(&harness);
    assert_eq!(view.expanded, "true");
    assert!(!view.list_hidden);
    assert!(view.dismiss_layer);
    assert_eq!(view.options, ["alice", "alfred", "albert"]);
    assert_eq!(view.tab_indexes, ["-1", "-1", "-1"]);
    assert_eq!(view.controls, view.list_id);
    let list_id = view.list_id.unwrap_or_default();
    assert!(list_id.starts_with("ui-mentions-lumen-uid-") && list_id.ends_with("-list"));
    assert_eq!(view.active, Some(format!("{list_id}-option-0")));
    assert_eq!(take_log(), ["Hello @AL"]);

    harness.input(textarea, "Hello @AL ");
    let view = mentions_view(&harness);
    assert_eq!(view.expanded, "false");
    assert!(view.list_hidden);
    assert_eq!(view.options, Vec::<String>::new());
    assert_eq!(view.active, None);
}

#[test]
fn mentions_navigation_keys_move_the_active_option() {
    let mut harness = Harness::new(mentions_app);
    let textarea = harness.find("oninput", None);

    harness.input(textarea, "@al");
    let list_id = mentions_view(&harness).list_id.unwrap_or_default();
    let active = |harness: &Harness| mentions_view(harness).active.unwrap_or_default();

    assert!(harness.key(textarea, press(Key::ArrowDown)));
    assert_eq!(active(&harness), format!("{list_id}-option-1"));
    assert!(harness.key(textarea, press(Key::End)));
    assert_eq!(active(&harness), format!("{list_id}-option-2"));
    assert!(harness.key(textarea, press(Key::ArrowDown)));
    assert_eq!(active(&harness), format!("{list_id}-option-0"));
    assert!(harness.key(textarea, press(Key::ArrowUp)));
    assert_eq!(active(&harness), format!("{list_id}-option-2"));
    assert!(harness.key(textarea, press(Key::Home)));
    assert_eq!(active(&harness), format!("{list_id}-option-0"));

    let html = harness.html();
    let selected: Vec<String> = opening_tags(&html, "button")
        .iter()
        .map(|attributes| attribute(attributes, "aria-selected").unwrap_or_default())
        .collect();
    assert_eq!(selected, ["true", "false", "false"]);
}

#[test]
fn mentions_navigation_keys_keep_their_default_while_closed() {
    let mut harness = Harness::new(mentions_app);
    let textarea = harness.find("oninput", None);

    harness.input(textarea, "plain text");

    for key in [
        Key::ArrowDown,
        Key::ArrowUp,
        Key::Home,
        Key::End,
        Key::Enter,
        Key::Escape,
    ] {
        assert!(!harness.key(textarea, press(key)));
    }
}

#[test]
fn mentions_enter_and_shift_enter_insert_the_active_mention() {
    for modifiers in [Modifiers::empty(), Modifiers::SHIFT] {
        let mut harness = Harness::new(mentions_app);
        let textarea = harness.find("oninput", None);

        harness.input(textarea, "Hello @al");
        harness.key(textarea, press(Key::ArrowDown));
        take_log();

        assert!(harness.key(textarea, press(Key::Enter).with(modifiers)));
        let view = mentions_view(&harness);
        assert_eq!(view.value.as_deref(), Some("Hello @alfred "));
        assert_eq!(view.expanded, "false");
        assert!(!view.dismiss_layer);
        assert_eq!(take_log(), ["Hello @alfred "]);
    }
}

#[test]
fn mentions_ignore_shortcut_composing_and_canceled_enter() {
    let mut harness = Harness::new(mentions_app);
    let textarea = harness.find("oninput", None);

    harness.input(textarea, "Hello @al");
    take_log();
    let before = mentions_view(&harness).active;

    for modifiers in [
        Modifiers::ALT,
        Modifiers::CONTROL,
        Modifiers::META,
        Modifiers::SUPER,
    ] {
        assert!(!harness.key(textarea, press(Key::Enter).with(modifiers)));
    }

    assert!(!harness.key(textarea, press(Key::Enter).composing()));
    harness.canceled_key(textarea, press(Key::Enter));

    let view = mentions_view(&harness);
    assert_eq!(view.value.as_deref(), Some("Hello @al"));
    assert_eq!(view.expanded, "true");
    assert_eq!(view.active, before);
    assert_eq!(take_log(), Vec::<String>::new());
}

#[test]
fn mentions_click_inserts_a_mention_without_moving_focus() {
    let mut harness = Harness::new(mentions_app);
    let textarea = harness.find("oninput", None);

    harness.input(textarea, "Hi @b");
    take_log();
    let bob = harness.find("onclick", Some(("data-value", "bob")));

    assert!(harness.mouse_down(bob));
    assert!(harness.click(bob));
    assert_eq!(mentions_view(&harness).value.as_deref(), Some("Hi @bob "));
    assert_eq!(take_log(), ["Hi @bob "]);
}

#[test]
fn mentions_escape_blur_tab_and_outside_clicks_close_the_list() {
    let mut harness = Harness::new(mentions_app);
    let textarea = harness.find("oninput", None);

    harness.input(textarea, "@a");
    assert!(harness.key(textarea, press(Key::Escape)));
    assert_eq!(mentions_view(&harness).expanded, "false");

    harness.input(textarea, "@al");
    harness.blur(textarea);
    assert_eq!(mentions_view(&harness).expanded, "false");

    harness.input(textarea, "@ali");
    assert!(!harness.key(textarea, press(Key::Tab)));
    assert_eq!(mentions_view(&harness).expanded, "false");

    harness.input(textarea, "@alice");
    assert!(harness.has("onclick", ("class", "ui-dioxus-dismiss-layer")));
    let layer = harness.find("onclick", Some(("class", "ui-dioxus-dismiss-layer")));
    harness.click(layer);
    let view = mentions_view(&harness);
    assert_eq!(view.expanded, "false");
    assert_eq!(view.value.as_deref(), Some("@alice"));
}

fn mentions_custom_app() -> Element {
    rsx! {
        Mentions {
            default_value: "Ship it",
            options: vec![
                SelectOption::new("tasks", "Tasks"),
                SelectOption::new("team", "Team").disabled(true),
            ],
            trigger: "#",
        }
    }
}

#[test]
fn mentions_custom_trigger_default_value_and_disabled_options() {
    let mut harness = Harness::new(mentions_custom_app);
    let textarea = harness.find("oninput", None);

    // lumen-react serializes the initial text as textarea content; Dioxus SSR writes the
    // `value` attribute, which sets the same live value in every renderer.
    assert_eq!(mentions_view(&harness).value.as_deref(), Some("Ship it"));

    harness.input(textarea, "Ship it #t");
    assert_eq!(mentions_view(&harness).options, ["tasks"]);
    harness.key(textarea, press(Key::Enter));
    assert_eq!(
        mentions_view(&harness).value.as_deref(),
        Some("Ship it #tasks ")
    );

    // Clearing the field removes the attribute, which empties the field on every renderer.
    harness.input(textarea, "");
    assert_eq!(mentions_view(&harness).value, None);

    // Only disabled options match: nothing is suggested.
    harness.input(textarea, "#te");
    assert_eq!(mentions_view(&harness).expanded, "false");
}

fn mentions_controlled_app() -> Element {
    rsx! {
        Mentions {
            on_value_change: move |next: String| log(next),
            options: vec!["alice".into()],
            value: "@al",
        }
    }
}

#[test]
fn mentions_controlled_insertion_waits_for_the_owner() {
    let mut harness = Harness::new(mentions_controlled_app);
    let textarea = harness.find("oninput", None);

    harness.input(textarea, "@al");
    take_log();
    assert!(harness.key(textarea, press(Key::Enter)));

    assert_eq!(take_log(), ["@alice "]);
    assert_eq!(mentions_view(&harness).value.as_deref(), Some("@al"));
}
