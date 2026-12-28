//! `Combobox`: a text input with a filtered list of suggestions.

// cspell:words feff oncompositionstart oncompositionend onmousedown

use std::collections::HashMap;
use std::rc::Rc;

use dioxus::html::{ScrollBehavior, ScrollLogicalPosition, ScrollToOptions};
use dioxus::prelude::*;

use super::SelectOption;
use crate::class::compose;
use crate::hooks::{Controllable, use_controllable};
use crate::icons::{icon_svg, lucide};
use crate::overlay::{DismissLayer, focus_element, wrap_index};
use crate::{Button, ButtonSize, ButtonVariant};

/// What a [`Combobox`] field holds, like lumen-react's `mode`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ComboboxMode {
    /// Free text: the input submits what it shows, and choosing an option writes its value.
    #[default]
    Text,
    /// A searchable choice: the input shows the chosen option's label, a hidden input submits its
    /// value under `name`, typed text reverts when the list closes, and emptying the text clears
    /// the choice.
    Select,
}

impl ComboboxMode {
    /// The `data-mode` value: `select`, or `None` for text mode.
    pub fn data_mode(self) -> Option<&'static str> {
        match self {
            Self::Text => None,
            Self::Select => Some("select"),
        }
    }
}

/// Props for [`Combobox`].
#[derive(Props, Clone, PartialEq)]
pub struct ComboboxProps {
    /// Id of the suggestion list. Option ids are `{list}-option-{index}`, and the input id
    /// defaults to `{list}-input`.
    #[props(into)]
    pub list: String,
    /// Visible label above the input. It also names the list.
    #[props(into)]
    pub label: Option<String>,
    /// The suggestions. Typing filters them by label or value, ignoring case and surrounding
    /// whitespace; choosing one puts its value in the input. Disabled options stay visible but
    /// are skipped by the arrow keys and ignore clicks.
    #[props(default)]
    pub options: Vec<SelectOption>,
    /// Text mode or select mode. Defaults to [`ComboboxMode::Text`].
    #[props(default)]
    pub mode: ComboboxMode,
    /// Controlled value: the text in text mode, the chosen option's value in select mode. Leave
    /// unset to let the combobox keep its own value.
    #[props(into)]
    pub value: Option<String>,
    /// Initial value when uncontrolled.
    #[props(default, into)]
    pub default_value: String,
    /// Called with the new value: in text mode on every edit and when an option is chosen, in
    /// select mode when the choice changes.
    pub on_value_change: Option<EventHandler<String>>,
    /// Form field name. Text mode puts it on the input; select mode puts it on the hidden input
    /// that submits the chosen value.
    #[props(into)]
    pub name: Option<String>,
    /// Accessible name of an in-field clear button, shown while an editable field has a value. It
    /// empties the text, or the choice in select mode, and returns focus to the input. Leave unset,
    /// or blank, for no button.
    #[props(into)]
    pub clear_label: Option<String>,
    /// Shown in place of the list, and announced politely, while a typed query matches no option.
    /// Leave unset to keep the empty list.
    #[props(into)]
    pub empty_message: Option<String>,
    /// Id of the input. Defaults to `{list}-input`.
    #[props(into)]
    pub id: Option<String>,
    /// The native input type. Defaults to `text`.
    #[props(default = "text".to_string(), into)]
    pub r#type: String,
    /// Disables the input and keeps the list closed.
    #[props(default)]
    pub disabled: bool,
    /// Makes the input read-only and keeps the list closed.
    #[props(default)]
    pub readonly: bool,
    /// Accessible name of the input and the list when there is no visible label.
    #[props(into)]
    pub aria_label: Option<String>,
    /// Id of the element that names the input and the list. Overrides the visible label as the
    /// list's name.
    #[props(into)]
    pub aria_labelledby: Option<String>,
    /// Called on every key press in the input, before the combobox handles it. Call
    /// `prevent_default` to skip the combobox's own handling of that key.
    pub onkeydown: Option<EventHandler<KeyboardEvent>>,
    /// Called when the input gains focus, after the list opens.
    pub onfocus: Option<EventHandler<FocusEvent>>,
    /// Called when the input loses focus, after the list closes.
    pub onblur: Option<EventHandler<FocusEvent>>,
    /// Extra classes appended to the input's `ui-input` class, like lumen-react's `className`.
    #[props(into)]
    pub class: Option<String>,
    /// Extra classes appended to the `ui-combobox` wrapper, like lumen-react's
    /// `wrapperClassName`.
    #[props(into)]
    pub wrapper_class: Option<String>,
    /// Any other `<input>` or global attribute, such as `name`, `placeholder`, or `form`. They go
    /// on the input, like lumen-react.
    #[props(extends = GlobalAttributes, extends = input)]
    pub attributes: Vec<Attribute>,
}

/// `String.prototype.trim` from JavaScript: Unicode whitespace plus the byte order mark, without
/// the next-line control that Rust's `trim` also removes.
fn js_trim(text: &str) -> &str {
    text.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
}

/// The filter query for the typed text: trimmed and lowercase, like lumen-react.
pub(crate) fn combobox_query(text: &str) -> String {
    js_trim(text).to_lowercase()
}

/// Whether an option stays visible for a query from [`combobox_query`]: an empty query keeps
/// every option, otherwise the label or the value must contain the query, ignoring case.
pub(crate) fn combobox_matches(option: &SelectOption, query: &str) -> bool {
    query.is_empty()
        || option.label.to_lowercase().contains(query)
        || option.value.to_lowercase().contains(query)
}

/// The label shown for a chosen value in select mode: the option's label, the value itself when
/// no option carries it, or nothing for an empty value.
pub(crate) fn combobox_label_for(options: &[SelectOption], value: &str) -> String {
    if value.is_empty() {
        return String::new();
    }

    options
        .iter()
        .find(|option| option.value == value)
        .map_or_else(|| value.to_string(), |option| option.label.clone())
}

/// The options that stay visible for the typed text, in order.
pub(crate) fn combobox_visible<'a>(
    options: &'a [SelectOption],
    text: &str,
) -> Vec<&'a SelectOption> {
    let query = combobox_query(text);

    options
        .iter()
        .filter(|option| combobox_matches(option, &query))
        .collect()
}

/// Index of the active option among `visible`, or `None` when nothing is active or the active
/// value is no longer visible and enabled.
pub(crate) fn combobox_active_index(
    visible: &[&SelectOption],
    active: Option<&str>,
) -> Option<usize> {
    let active = active?;

    visible
        .iter()
        .position(|option| option.value == active)
        .filter(|index| !visible[*index].disabled)
}

/// The option that `ArrowDown` (`forward`) or `ArrowUp` makes active, skipping disabled options
/// and wrapping at both ends. With no current option, `ArrowDown` starts at the first enabled
/// option and `ArrowUp` at the last, like lumen-react.
pub(crate) fn combobox_step(
    visible: &[&SelectOption],
    current: Option<usize>,
    forward: bool,
) -> Option<usize> {
    let enabled: Vec<usize> = visible
        .iter()
        .enumerate()
        .filter(|(_, option)| !option.disabled)
        .map(|(index, _)| index)
        .collect();
    let position = current.and_then(|index| enabled.iter().position(|entry| *entry == index));

    wrap_index(position, if forward { 1 } else { -1 }, enabled.len()).map(|next| enabled[next])
}

/// Alt, Ctrl, and Meta (Command) shortcuts belong to the platform, not the combobox.
fn has_shortcut_modifier(event: &KeyboardEvent) -> bool {
    let modifiers = event.modifiers();

    modifiers.contains(Modifiers::ALT)
        || modifiers.contains(Modifiers::CONTROL)
        || modifiers.contains(Modifiers::META)
        || modifiers.contains(Modifiers::SUPER)
}

/// State shared by the combobox's event handlers. Every field is `Copy`.
#[derive(Clone, Copy)]
struct ComboboxState {
    value: Controllable<String>,
    /// Select mode: the text typed since the list last closed, or `None` while the input shows the
    /// chosen label.
    draft: Signal<Option<String>>,
    selecting: bool,
    open: Signal<bool>,
    active: Signal<Option<String>>,
    composing: Signal<bool>,
    input: Signal<Option<Rc<MountedData>>>,
    locked: bool,
}

impl ComboboxState {
    fn close(mut self) {
        if *self.open.peek() {
            self.open.set(false);
        }

        if self.active.peek().is_some() {
            self.active.set(None);
        }

        if !self.selecting {
            return;
        }

        // Select mode: emptied text clears the choice; any other typed text reverts to the label.
        let Some(draft) = self.draft.peek().clone() else {
            return;
        };

        self.draft.set(None);

        if js_trim(&draft).is_empty() {
            self.value.set(String::new());
        }
    }

    fn open_list(mut self) {
        if !self.locked && !*self.open.peek() {
            self.open.set(true);
        }
    }

    fn select(self, option: &SelectOption) {
        if self.locked || option.disabled {
            return;
        }

        self.value.set(option.value.clone());

        if self.selecting && self.draft.peek().is_some() {
            let mut draft = self.draft;
            draft.set(None);
        }

        focus_element(self.input.peek().clone());
        self.close();
    }

    /// Empties the text in text mode, or the choice in select mode, like lumen-react's clear
    /// button.
    fn clear(self) {
        if self.locked {
            return;
        }

        self.value.set(String::new());

        if self.selecting && self.draft.peek().is_some() {
            let mut draft = self.draft;
            draft.set(None);
        }

        focus_element(self.input.peek().clone());
        self.close();
    }
}

/// An editable combobox: a text input with a list of suggestions that filters as you type.
///
/// Focusing, clicking, or typing in the input opens the list. `ArrowDown` and `ArrowUp` open it
/// and move the active option (wrapping, skipping disabled options) while focus stays in the
/// input; `Enter` chooses the active option, `Escape` closes the list, and `Tab` or a click
/// outside closes it too. The input keeps `aria-expanded`, `aria-controls`, and
/// `aria-activedescendant` in sync, as in `@santi020k/lumen-react`.
///
/// The input submits its text with a form when you pass `name`. The open list renders in place,
/// without the `popover` attribute, after a [`DismissLayer`] that closes it on an outside click.
/// `clear_label` adds an in-field clear button while an editable field has a value, and
/// `empty_message` replaces the list with a polite status while a typed query matches nothing.
#[component]
pub fn Combobox(props: ComboboxProps) -> Element {
    let value = use_controllable(
        props.value.clone(),
        || props.default_value.clone(),
        props.on_value_change,
    );
    let draft = use_signal(|| None::<String>);
    let selecting = props.mode == ComboboxMode::Select;
    let open = use_signal(|| false);
    let active = use_signal(|| None::<String>);
    let composing = use_signal(|| false);
    let input = use_signal(|| None::<Rc<MountedData>>);
    let mut option_nodes = use_signal(HashMap::<usize, Rc<MountedData>>::new);
    let locked = props.disabled || props.readonly;
    let state = ComboboxState {
        value,
        draft,
        selecting,
        open,
        active,
        composing,
        input,
        locked,
    };

    let list = props.list.clone();
    let input_id = props.id.clone().unwrap_or_else(|| format!("{list}-input"));
    let label = props.label.clone().filter(|label| !label.is_empty());
    let current = value.get();
    // Select mode filters by the typed text only, so opening the list shows every option.
    let query_text = if selecting {
        draft.read().clone().unwrap_or_default()
    } else {
        current.clone()
    };
    let shown = if selecting {
        draft
            .read()
            .clone()
            .unwrap_or_else(|| combobox_label_for(&props.options, &current))
    } else {
        current.clone()
    };
    let visible = combobox_visible(&props.options, &query_text);
    let expanded = *open.read() && !locked;
    let empty_message = props
        .empty_message
        .clone()
        .filter(|message| !message.is_empty());
    // With a message, a typed query that matches nothing swaps the list for a status popup.
    let show_empty = empty_message.is_some()
        && expanded
        && !combobox_query(&query_text).is_empty()
        && visible.is_empty();
    let list_open = expanded && !show_empty;
    let clear_label = props
        .clear_label
        .clone()
        .filter(|label| !js_trim(label).is_empty() && !shown.is_empty() && !locked);
    let active_index = combobox_active_index(&visible, active.read().as_deref());
    // The active option only counts while the list is open, like lumen-react's `activeId`.
    let selected = active_index.filter(|_| expanded);
    let active_id = selected.map(|index| format!("{list}-option-{index}"));
    let list_labelledby = props
        .aria_labelledby
        .clone()
        .or_else(|| label.as_ref().map(|_| format!("{input_id}-label")));

    // Keep the active option scrolled into view (web and desktop; Native has no element handles).
    use_effect(use_reactive((&selected,), move |(target,)| {
        let Some(node) = target.and_then(|index| option_nodes.peek().get(&index).cloned()) else {
            return;
        };

        spawn(async move {
            let _ = node
                .scroll_to_with_options(ScrollToOptions {
                    behavior: ScrollBehavior::Instant,
                    vertical: ScrollLogicalPosition::Nearest,
                    horizontal: ScrollLogicalPosition::Nearest,
                })
                .await;
        });
    }));

    let options = props.options.clone();
    let user_keydown = props.onkeydown;
    let user_focus = props.onfocus;
    let user_blur = props.onblur;
    let input_class = compose([Some("ui-input"), props.class.as_deref()]);
    let wrapper_class = compose([Some("ui-combobox"), props.wrapper_class.as_deref()]);

    rsx! {
        div {
            class: wrapper_class,
            "data-mode": props.mode.data_mode(),
            "data-ui-combobox": "true",
            "data-ui-owner": "dioxus",
            if expanded {
                DismissLayer { on_dismiss: move |()| state.close() }
            }
            if let Some(label) = label {
                label {
                    class: "ui-label",
                    r#for: input_id.clone(),
                    id: "{input_id}-label",
                    "{label}"
                }
            }
            input {
                aria_activedescendant: active_id,
                aria_autocomplete: "list",
                aria_controls: list.clone(),
                aria_expanded: if list_open { "true" } else { "false" },
                aria_label: props.aria_label.clone(),
                aria_labelledby: props.aria_labelledby.clone(),
                autocomplete: selecting.then_some("off"),
                class: input_class,
                disabled: props.disabled,
                id: input_id.clone(),
                name: if selecting { None } else { props.name.clone() },
                readonly: props.readonly,
                role: "combobox",
                r#type: props.r#type.clone(),
                value: shown,
                oninput: move |event: FormEvent| {
                    let mut active = state.active;
                    let mut open = state.open;

                    if state.selecting {
                        let mut draft = state.draft;
                        draft.set(Some(event.value()));
                    } else {
                        state.value.set(event.value());
                    }

                    active.set(None);
                    open.set(true);
                },
                onfocus: move |event: FocusEvent| {
                    state.open_list();

                    if let Some(handler) = user_focus {
                        handler.call(event);
                    }
                },
                onclick: move |_| state.open_list(),
                onblur: move |event: FocusEvent| {
                    state.close();

                    if let Some(handler) = user_blur {
                        handler.call(event);
                    }
                },
                oncompositionstart: move |_| {
                    let mut composing = state.composing;
                    composing.set(true);
                },
                oncompositionend: move |_| {
                    let mut composing = state.composing;
                    composing.set(false);
                },
                onkeydown: move |event: KeyboardEvent| {
                    if let Some(handler) = user_keydown {
                        handler.call(event.clone());
                    }

                    if !event.default_action_enabled()
                        || event.is_composing()
                        || *state.composing.peek()
                        || has_shortcut_modifier(&event)
                        || state.locked
                    {
                        return;
                    }

                    let text = if state.selecting {
                        state.draft.peek().clone().unwrap_or_default()
                    } else {
                        state.value.peek()
                    };
                    let visible = combobox_visible(&options, &text);
                    let expanded = *state.open.peek();
                    let current = combobox_active_index(&visible, state.active.peek().as_deref())
                        .filter(|_| expanded);

                    match event.key() {
                        Key::Escape => {
                            if !expanded {
                                return;
                            }

                            event.prevent_default();
                            event.stop_propagation();
                            state.close();
                        }
                        Key::ArrowDown | Key::ArrowUp => {
                            event.prevent_default();

                            let forward = event.key() == Key::ArrowDown;
                            let next = combobox_step(&visible, current, forward)
                                .map(|index| visible[index].value.clone());
                            let mut open = state.open;
                            let mut active = state.active;

                            open.set(true);
                            active.set(next);
                        }
                        Key::Enter => {
                            if let Some(index) = current {
                                event.prevent_default();
                                state.select(visible[index]);
                            } else if expanded && state.selecting {
                                // Reverts typed text and keeps Enter's default action, like
                                // lumen-react.
                                state.close();
                            }
                        }
                        // Dioxus Native has no blur events; leaving with Tab closes the list.
                        Key::Tab => state.close(),
                        _ => {}
                    }
                },
                onmounted: move |event| {
                    let mut input = state.input;
                    input.set(Some(event.data()));
                },
                ..props.attributes,
            }
            if let Some(clear_label) = clear_label {
                Button {
                    aria_label: clear_label,
                    class: "ui-combobox__clear",
                    "data-ui-combobox-clear": "true",
                    size: ButtonSize::Icon,
                    variant: ButtonVariant::Ghost,
                    onclick: move |event: MouseEvent| {
                        // Keeps focus in the input on Dioxus Native, like the options.
                        event.prevent_default();
                        state.clear();
                    },
                    {icon_svg(&lucide::X, "ui-combobox__clear-icon")}
                }
            }
            if selecting {
                input {
                    "data-ui-combobox-value": "true",
                    disabled: props.disabled,
                    name: props.name.clone(),
                    r#type: "hidden",
                    value: current.clone(),
                }
            }
            div {
                aria_label: props.aria_label.clone(),
                aria_labelledby: list_labelledby,
                class: "ui-combobox__list",
                "data-state": if list_open { "open" } else { "closed" },
                hidden: !list_open,
                id: list.clone(),
                role: "listbox",
                for (index, option) in visible.into_iter().enumerate() {
                    button {
                        key: "{index}",
                        aria_disabled: option.disabled.then_some("true"),
                        aria_selected: if selected == Some(index) { "true" } else { "false" },
                        "data-ui-combobox-option": "true",
                        "data-value": option.value.clone(),
                        disabled: option.disabled,
                        id: "{list}-option-{index}",
                        role: "option",
                        tabindex: "-1",
                        r#type: "button",
                        onclick: {
                            let option = option.clone();
                            move |event: MouseEvent| {
                                // Keeps focus in the input on Dioxus Native, which would otherwise
                                // clear it after a click on a button.
                                event.prevent_default();
                                state.select(&option);
                            }
                        },
                        onmousedown: move |event: MouseEvent| event.prevent_default(),
                        onmounted: move |event| {
                            option_nodes.write().insert(index, event.data());
                        },
                        "{option.label}"
                    }
                }
            }
            if let Some(message) = empty_message {
                div {
                    class: "ui-combobox__empty",
                    "data-state": if show_empty { "open" } else { "closed" },
                    role: "status",
                    if show_empty {
                        "{message}"
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{
        ComboboxMode, SelectOption, combobox_active_index, combobox_label_for, combobox_matches,
        combobox_query, combobox_step, combobox_visible, js_trim,
    };

    fn options() -> Vec<SelectOption> {
        vec![
            "Astro".into(),
            SelectOption::new("react", "React"),
            SelectOption::new("wc", "Web Components").disabled(true),
            "Svelte".into(),
        ]
    }

    #[test]
    fn the_query_is_trimmed_and_lowercase() {
        assert_eq!(combobox_query("  ReA \n"), "rea");
        assert_eq!(combobox_query("\u{feff}Astro\u{a0}"), "astro");
        assert_eq!(js_trim("\u{85}a"), "\u{85}a");
        assert_eq!(combobox_query(""), "");
    }

    #[test]
    fn options_match_by_label_or_value() {
        let option = SelectOption::new("wc", "Web Components");

        assert!(combobox_matches(&option, ""));
        assert!(combobox_matches(&option, "comp"));
        assert!(combobox_matches(&option, "wc"));
        assert!(!combobox_matches(&option, "react"));
    }

    #[test]
    fn visible_options_follow_the_typed_text() {
        let options = options();
        let labels = |text: &str| -> Vec<String> {
            combobox_visible(&options, text)
                .into_iter()
                .map(|option| option.label.clone())
                .collect()
        };

        assert_eq!(labels(""), ["Astro", "React", "Web Components", "Svelte"]);
        assert_eq!(labels(" RE "), ["React"]);
        assert_eq!(labels("e"), ["React", "Web Components", "Svelte"]);
        assert_eq!(labels("zzz"), Vec::<String>::new());
    }

    #[test]
    fn arrow_keys_wrap_and_skip_disabled_options() {
        let options = options();
        let visible = combobox_visible(&options, "");

        assert_eq!(combobox_step(&visible, None, true), Some(0));
        assert_eq!(combobox_step(&visible, None, false), Some(3));
        assert_eq!(combobox_step(&visible, Some(1), true), Some(3));
        assert_eq!(combobox_step(&visible, Some(3), true), Some(0));
        assert_eq!(combobox_step(&visible, Some(3), false), Some(1));
        assert_eq!(combobox_step(&visible, Some(0), false), Some(3));
        assert_eq!(combobox_step(&[], None, true), None);

        let only_disabled = [SelectOption::from("x").disabled(true)];
        let visible: Vec<&SelectOption> = only_disabled.iter().collect();
        assert_eq!(combobox_step(&visible, None, true), None);
    }

    #[test]
    fn the_active_option_must_stay_visible_and_enabled() {
        let options = options();
        let visible = combobox_visible(&options, "");

        assert_eq!(combobox_active_index(&visible, Some("react")), Some(1));
        assert_eq!(combobox_active_index(&visible, Some("wc")), None);
        assert_eq!(combobox_active_index(&visible, Some("gone")), None);
        assert_eq!(combobox_active_index(&visible, None), None);

        let filtered = combobox_visible(&options, "sv");
        assert_eq!(combobox_active_index(&filtered, Some("Svelte")), Some(0));
        assert_eq!(combobox_active_index(&filtered, Some("react")), None);
    }

    #[test]
    fn select_mode_shows_the_label_of_the_chosen_value() {
        let options = options();

        assert_eq!(combobox_label_for(&options, "react"), "React");
        assert_eq!(combobox_label_for(&options, "Astro"), "Astro");
        assert_eq!(combobox_label_for(&options, "missing"), "missing");
        assert_eq!(combobox_label_for(&options, ""), "");
        assert_eq!(ComboboxMode::default(), ComboboxMode::Text);
        assert_eq!(ComboboxMode::Select.data_mode(), Some("select"));
        assert_eq!(ComboboxMode::Text.data_mode(), None);
    }

    #[test]
    fn filtering_long_input_stays_linear() {
        let options: Vec<SelectOption> = (0..200)
            .map(|index| format!("option {index}").into())
            .collect();
        let text = "a".repeat(100_000);

        assert_eq!(
            combobox_visible(&options, &text),
            Vec::<&SelectOption>::new()
        );
        assert_eq!(
            combobox_query(&format!("{}x{}", " ".repeat(50_000), " ".repeat(50_000))),
            "x"
        );
    }
}
