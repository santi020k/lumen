//! `RadioGroup` and `RadioGroupItem`: a single-choice fieldset with radios that work on every
//! renderer.
//!
//! lumen-react's `RadioGroup` is a styled `<fieldset>` around native radio inputs. Blitz (Dioxus
//! Native) draws native radios itself, ignores `appearance: none`, has no arrow-key navigation, and
//! cannot keep a controlled radio unchecked, so [`RadioGroupItem`] renders a `role="radio"` button
//! instead. The group owns the selected value, submits it through one hidden input, and gives its
//! radios roving focus with arrow keys that wrap and skip disabled radios.

// cspell:words fieldset

use std::collections::HashMap;
use std::rc::Rc;

use dioxus::prelude::*;

use crate::class::compose;
use crate::overlay::{focus_element, wrap_index};

/// One radio registered with its group.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct RadioEntry {
    order: usize,
    value: String,
    disabled: bool,
}

/// Selection, registration, and focus shared by the radios of a [`RadioGroup`].
#[derive(Clone, Copy)]
pub(crate) struct RadioGroupContext {
    selected: Memo<Option<String>>,
    internal: Signal<Option<String>>,
    controlled: CopyValue<bool>,
    on_change: CopyValue<Option<EventHandler<String>>>,
    disabled: Memo<bool>,
    entries: Signal<Vec<RadioEntry>>,
    next_order: CopyValue<usize>,
    mounted: CopyValue<HashMap<usize, Rc<MountedData>>>,
    /// The radio that last received focus, a click, or an arrow key. Dioxus Native cannot move
    /// focus, so keyboard navigation continues from here instead of from the focused element.
    active: CopyValue<Option<usize>>,
    /// Set after the group's first render, once every radio has registered.
    ready: Signal<bool>,
}

impl RadioGroupContext {
    /// Whether `value` is the selected value. Subscribes the caller.
    pub(crate) fn is_selected(&self, value: &str) -> bool {
        self.selected.read().as_deref() == Some(value)
    }

    /// Whether the whole group is disabled. Subscribes the caller.
    pub(crate) fn is_disabled(&self) -> bool {
        *self.disabled.read()
    }

    /// Requests `value`: stores it while uncontrolled and reports it when it differs from the
    /// current selection.
    pub(crate) fn select(&self, value: &str) {
        if self.selected.peek().as_deref() == Some(value) {
            return;
        }

        if !*self.controlled.peek() {
            let mut internal = self.internal;
            internal.set(Some(value.to_string()));
        }

        if let Some(handler) = *self.on_change.peek() {
            handler.call(value.to_string());
        }
    }

    /// Adds or updates a radio. Writes only when something changed.
    fn register(&self, entry: RadioEntry) {
        if self.entries.peek().contains(&entry) {
            return;
        }

        let mut entries = self.entries;
        let mut list = entries.write();
        list.retain(|existing| existing.order != entry.order);
        list.push(entry);
    }

    fn unregister(&self, order: usize) {
        let mut entries = self.entries;

        if let Ok(mut list) = entries.try_write() {
            list.retain(|entry| entry.order != order);
        }

        let mut mounted = self.mounted;

        if let Ok(mut map) = mounted.try_write() {
            map.remove(&order);
        }
    }

    /// Enabled radios in render order. Empty while the group is disabled.
    fn enabled_entries(&self, subscribe: bool) -> Vec<RadioEntry> {
        let group_disabled = if subscribe {
            *self.disabled.read()
        } else {
            *self.disabled.peek()
        };

        if group_disabled {
            return Vec::new();
        }

        let mut entries = if subscribe {
            self.entries.read().clone()
        } else {
            self.entries.peek().clone()
        };

        entries.retain(|entry| !entry.disabled);
        entries.sort_by_key(|entry| entry.order);
        entries
    }

    /// Whether the radio is the group's single Tab stop: the selected enabled radio, or the first
    /// enabled radio while none is selected (or the selected value matches no enabled radio).
    pub(crate) fn is_tab_stop(&self, order: usize, value: &str, disabled: bool) -> bool {
        if disabled {
            return false;
        }

        let enabled = self.enabled_entries(true);
        let first_enabled = enabled.first().is_none_or(|first| first.order == order);

        match self.selected.read().as_deref() {
            None => first_enabled,
            Some(selected) if enabled.iter().any(|entry| entry.value == selected) => {
                selected == value
            }
            // During the first render, later radios have not registered yet, so a selection that
            // matches none of the radios so far is assumed to come later.
            Some(_) => *self.ready.read() && first_enabled,
        }
    }

    /// Selects a radio after a click and moves focus to it, as a native radio label does.
    pub(crate) fn activate(&self, order: usize, value: &str) {
        if *self.disabled.peek() {
            return;
        }

        let mut active = self.active;
        active.set(Some(order));
        self.select(value);
        focus_element(self.mounted.peek().get(&order).cloned());
    }

    /// Remembers the focused radio.
    pub(crate) fn remember(&self, order: usize) {
        let mut active = self.active;
        active.set(Some(order));
    }

    /// Stores a mounted radio so arrow keys can focus it.
    pub(crate) fn set_mounted(&self, order: usize, element: Rc<MountedData>) {
        let mut mounted = self.mounted;
        mounted.write().insert(order, element);
    }

    /// Arrow keys move the selection and focus to the next or previous enabled radio, wrapping;
    /// Space selects the current radio.
    pub(crate) fn handle_key(&self, order: usize, event: &KeyboardEvent) {
        let enabled = self.enabled_entries(false);
        let current_order = self
            .active
            .peek()
            .filter(|active| enabled.iter().any(|entry| entry.order == *active))
            .unwrap_or(order);
        let current = enabled
            .iter()
            .position(|entry| entry.order == current_order);

        let Some(target) = radio_key_target(&event.key(), current, enabled.len()) else {
            return;
        };

        event.prevent_default();

        let Some(entry) = enabled.get(target) else {
            return;
        };
        let mut active = self.active;
        active.set(Some(entry.order));
        self.select(&entry.value);
        focus_element(self.mounted.peek().get(&entry.order).cloned());
    }
}

/// The enclosing [`RadioGroup`], if any.
pub(crate) fn use_radio_group_context() -> Option<RadioGroupContext> {
    try_use_context::<RadioGroupContext>()
}

/// Registers a radio with its group, when there is one, and returns its render order.
///
/// Always calls the same hooks, so components can call it whether or not they are in a group.
pub(crate) fn use_radio_registration(
    group: Option<&RadioGroupContext>,
    value: &str,
    disabled: bool,
) -> usize {
    let group = group.copied();
    let order = use_hook(|| {
        group.map_or(0, |group| {
            let mut next = group.next_order;
            let order = *next.peek();
            next.set(order + 1);
            order
        })
    });

    if let Some(group) = group {
        group.register(RadioEntry {
            order,
            value: value.to_string(),
            disabled,
        });
    }

    use_drop(move || {
        if let Some(group) = group {
            group.unregister(order);
        }
    });

    order
}

/// Whether a key is the Space bar.
pub(crate) fn is_space(key: &Key) -> bool {
    matches!(key, Key::Character(text) if text == " ")
}

/// The arrow-key step of a radio group: right and down move forward, left and up move back.
fn arrow_step(key: &Key) -> Option<isize> {
    match key {
        Key::ArrowRight | Key::ArrowDown => Some(1),
        Key::ArrowLeft | Key::ArrowUp => Some(-1),
        _ => None,
    }
}

/// The index, within the `len` enabled radios, that a key selects: the current radio for Space,
/// or the next or previous one (wrapping) for an arrow key. `None` when the key does nothing.
pub(crate) fn radio_key_target(key: &Key, current: Option<usize>, len: usize) -> Option<usize> {
    if len == 0 {
        return None;
    }

    if is_space(key) {
        return current.filter(|index| *index < len);
    }

    wrap_index(current, arrow_step(key)?, len)
}

/// Props for [`RadioGroup`].
#[derive(Props, Clone, PartialEq)]
pub struct RadioGroupProps {
    /// Controlled selected value. Leave unset to let the group manage its selection.
    #[props(into)]
    pub value: Option<String>,
    /// Initially selected value when uncontrolled.
    #[props(into)]
    pub default_value: Option<String>,
    /// Called with the value the user selects.
    pub on_value_change: Option<EventHandler<String>>,
    /// Form field name. When set, a hidden input submits the selected value.
    #[props(into)]
    pub name: Option<String>,
    /// Disables the fieldset and every radio in it.
    #[props(default)]
    pub disabled: bool,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<fieldset>` or global attribute.
    #[props(extends = GlobalAttributes, extends = fieldset)]
    pub attributes: Vec<Attribute>,
    /// A `legend` and the [`RadioGroupItem`]s or [`RadioCard`](crate::RadioCard)s.
    pub children: Element,
}

/// A fieldset without a frame, for one choice among several.
///
/// Put [`RadioGroupItem`]s or [`RadioCard`](crate::RadioCard)s inside, with a `legend` first. The
/// group owns the selected value (`value`, `default_value`, `on_value_change`), submits it under
/// `name`, and gives its radios one Tab stop with arrow-key navigation, like native radios.
#[component]
pub fn RadioGroup(props: RadioGroupProps) -> Element {
    let internal = use_signal(|| props.default_value.clone());
    let selected = use_memo(use_reactive((&props.value,), move |(value,)| {
        value.or_else(|| internal.cloned())
    }));
    let disabled = use_memo(use_reactive((&props.disabled,), |(disabled,)| disabled));
    let mut ready = use_signal(|| false);
    let mut controlled = use_hook(|| CopyValue::new(false));
    let mut on_change = use_hook(|| CopyValue::new(None::<EventHandler<String>>));

    controlled.set(props.value.is_some());
    on_change.set(props.on_value_change);

    let context = use_context_provider(|| RadioGroupContext {
        selected,
        internal,
        controlled,
        on_change,
        disabled,
        entries: Signal::new(Vec::new()),
        next_order: CopyValue::new(0),
        mounted: CopyValue::new(HashMap::new()),
        active: CopyValue::new(None),
        ready,
    });

    use_effect(move || {
        if !*ready.peek() {
            ready.set(true);
        }
    });

    let selected_value = selected.read().clone();
    let selected_disabled = context
        .entries
        .read()
        .iter()
        .any(|entry| entry.disabled && Some(entry.value.as_str()) == selected_value.as_deref());
    let submitted = props
        .name
        .clone()
        .zip(selected_value)
        .filter(|_| !props.disabled && !selected_disabled);
    let class = compose([Some("ui-radio-group"), props.class.as_deref()]);

    rsx! {
        fieldset {
            class,
            "data-ui-radio-group": "true",
            disabled: props.disabled,
            ..props.attributes,
            {props.children}
            if let Some((name, value)) = submitted {
                input { r#type: "hidden", name, value }
            }
        }
    }
}

/// Props for [`RadioGroupItem`].
#[derive(Props, Clone, PartialEq)]
pub struct RadioGroupItemProps {
    /// The value this radio selects.
    #[props(into)]
    pub value: String,
    /// Makes the radio unavailable and skips it during keyboard navigation.
    #[props(default)]
    pub disabled: bool,
    /// Extra classes appended to the row `<label>`.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<button>` or global attribute, applied to the radio control.
    #[props(extends = GlobalAttributes, extends = button)]
    pub attributes: Vec<Attribute>,
    /// The visible label.
    pub children: Element,
}

/// One labelled radio in a [`RadioGroup`].
///
/// Renders `<label class="ui-label">` around a `<button role="radio" class="ui-dioxus-radio">` and
/// the label text. A click anywhere on the row selects it; arrow keys move and select, and Space
/// selects, on every renderer.
///
/// # Panics
///
/// Panics when it is not inside a [`RadioGroup`].
#[component]
pub fn RadioGroupItem(props: RadioGroupItemProps) -> Element {
    let group = use_radio_group_context()
        .unwrap_or_else(|| panic!("RadioGroupItem must be used inside a Lumen RadioGroup."));
    let order = use_radio_registration(Some(&group), &props.value, props.disabled);
    let disabled = props.disabled || group.is_disabled();
    let checked = group.is_selected(&props.value);
    let tab_stop = group.is_tab_stop(order, &props.value, props.disabled);
    let class = compose([Some("ui-label"), props.class.as_deref()]);
    let click_value = props.value.clone();

    rsx! {
        label {
            class,
            onclick: move |event| {
                // The row handles the click itself, so the browser must not forward it to the radio.
                event.prevent_default();

                if !disabled {
                    group.activate(order, &click_value);
                }
            },
            button {
                aria_checked: if checked { "true" } else { "false" },
                class: "ui-dioxus-radio",
                disabled,
                role: "radio",
                tabindex: if tab_stop { "0" } else { "-1" },
                r#type: "button",
                value: props.value,
                onkeydown: move |event| group.handle_key(order, &event),
                onfocus: move |_| group.remember(order),
                onmounted: move |event| group.set_mounted(order, event.data()),
                ..props.attributes,
            }
            {props.children}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{Key, is_space, radio_key_target};

    #[test]
    fn arrow_keys_wrap_through_enabled_radios() {
        assert_eq!(radio_key_target(&Key::ArrowRight, Some(0), 3), Some(1));
        assert_eq!(radio_key_target(&Key::ArrowDown, Some(2), 3), Some(0));
        assert_eq!(radio_key_target(&Key::ArrowLeft, Some(0), 3), Some(2));
        assert_eq!(radio_key_target(&Key::ArrowUp, Some(1), 3), Some(0));
    }

    #[test]
    fn arrows_without_a_current_radio_start_at_an_end() {
        assert_eq!(radio_key_target(&Key::ArrowRight, None, 3), Some(0));
        assert_eq!(radio_key_target(&Key::ArrowLeft, None, 3), Some(2));
    }

    #[test]
    fn space_selects_the_current_radio_only() {
        let space = Key::Character(" ".to_string());

        assert!(is_space(&space));
        assert_eq!(radio_key_target(&space, Some(1), 3), Some(1));
        assert_eq!(radio_key_target(&space, None, 3), None);
        assert_eq!(radio_key_target(&space, Some(5), 3), None);
    }

    #[test]
    fn other_keys_and_empty_groups_do_nothing() {
        assert_eq!(radio_key_target(&Key::Enter, Some(0), 3), None);
        assert_eq!(radio_key_target(&Key::Home, Some(1), 3), None);
        assert_eq!(radio_key_target(&Key::ArrowRight, Some(0), 0), None);
        assert!(!is_space(&Key::Character("a".to_string())));
    }
}
