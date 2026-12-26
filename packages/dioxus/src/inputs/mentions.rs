//! `Mentions`: a textarea that suggests names after a trigger character such as `@`.

// cspell:words onmousedown

use std::rc::Rc;

use dioxus::prelude::*;

use super::SelectOption;
use super::character_count_graphemes::is_mark;
use crate::class::compose;
use crate::hooks::{Controllable, use_controllable, use_unique_id};
use crate::overlay::{DismissLayer, focus_element};

/// Props for [`Mentions`].
#[derive(Props, Clone, PartialEq)]
pub struct MentionsProps {
    /// Controlled text. Leave unset to let the field keep its own text.
    #[props(into)]
    pub value: Option<String>,
    /// Initial text when uncontrolled.
    #[props(default, into)]
    pub default_value: String,
    /// Called with the new text on every edit and after a mention is inserted.
    pub on_value_change: Option<EventHandler<String>>,
    /// Accessible name of the textarea. Defaults to `Mentions`.
    #[props(default = "Mentions".to_string(), into)]
    pub label: String,
    /// Form field name of the textarea.
    #[props(into)]
    pub name: Option<String>,
    /// The people or things that can be mentioned. An option is suggested while its value starts
    /// with the text typed after the trigger, ignoring case; choosing it inserts
    /// `{trigger}{value} `. Disabled options are never suggested.
    #[props(default)]
    pub options: Vec<SelectOption>,
    /// Placeholder text of the textarea.
    #[props(into)]
    pub placeholder: Option<String>,
    /// The text that starts a mention. Defaults to `@`.
    #[props(default = "@".to_string(), into)]
    pub trigger: String,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute, applied to the wrapper.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Whether a character can be part of a mention: a letter, digit, or combining mark of any script,
/// `_`, or `-`.
fn is_mention_character(character: char) -> bool {
    character.is_alphanumeric() || matches!(character, '_' | '-') || is_mark(character)
}

/// Whether a character can come right before the `@` of an email address.
fn is_email_character(character: char) -> bool {
    character.is_ascii_alphanumeric() || matches!(character, '_' | '.' | '%' | '+' | '-')
}

/// Byte index where the mention that ends `text` starts: the leftmost `trigger` followed only by
/// mention characters up to the end, as `matchLumenMention` in lumen-core finds it. An `@` inside
/// an email address such as `ana@example` starts no mention.
///
/// One backward scan finds the trailing run of mention characters; a match must end inside that
/// run, so a single forward substring search from just before it settles the answer in linear time.
fn mention_start(text: &str, trigger: &str) -> Option<usize> {
    if trigger.is_empty() {
        return None;
    }

    let run_start = text
        .char_indices()
        .rev()
        .take_while(|(_, character)| is_mention_character(*character))
        .last()
        .map_or(text.len(), |(index, _)| index);
    let mut from = run_start.saturating_sub(trigger.len());

    while !text.is_char_boundary(from) {
        from += 1;
    }

    let start = from + text[from..].find(trigger)?;
    let in_email = trigger == "@"
        && text[..start]
            .chars()
            .next_back()
            .is_some_and(is_email_character);

    (!in_email).then_some(start)
}

/// The lowercase query typed after the trigger at the end of `text`, or `None` when `text` does
/// not end in a mention. `Some("")` means the trigger was just typed.
pub(crate) fn mentions_query(text: &str, trigger: &str) -> Option<String> {
    mention_start(text, trigger).map(|start| text[start + trigger.len()..].to_lowercase())
}

/// Replaces the mention that ends `text[..caret]` with `{trigger}{mention} ` and returns the new
/// text with the caret position after the inserted space. Text after the caret is kept. When
/// there is no mention before the caret, the text is unchanged.
pub(crate) fn mentions_insert(
    text: &str,
    caret: usize,
    trigger: &str,
    mention: &str,
) -> (String, usize) {
    let mut caret = caret.min(text.len());

    while !text.is_char_boundary(caret) {
        caret -= 1;
    }

    let (before, after) = text.split_at(caret);
    let mut next = String::with_capacity(text.len() + trigger.len() + mention.len() + 1);

    if let Some(start) = mention_start(before, trigger) {
        next.push_str(&before[..start]);
        next.push_str(trigger);
        next.push_str(mention);
        next.push(' ');
    } else {
        next.push_str(before);
    }

    let caret = next.len();
    next.push_str(after);

    (next, caret)
}

/// The enabled options whose value starts with the query, ignoring case; none without a query.
pub(crate) fn mentions_suggestions<'a>(
    options: &'a [SelectOption],
    query: Option<&str>,
) -> Vec<&'a SelectOption> {
    let Some(query) = query else {
        return Vec::new();
    };

    options
        .iter()
        .filter(|option| !option.disabled && option.value.to_lowercase().starts_with(query))
        .collect()
}

/// The active-option change for a navigation key, like lumen-react: Home and End jump to the
/// ends, and the arrows wrap. `current` is the stored index, which may be stale.
pub(crate) fn mentions_next_active(key: &Key, current: i64, len: usize) -> Option<i64> {
    let len = i64::try_from(len).ok().filter(|len| *len > 0)?;

    match key {
        Key::Home => Some(0),
        Key::End => Some(len - 1),
        Key::ArrowDown => Some((current + 1).rem_euclid(len)),
        Key::ArrowUp => Some((current - 1 + len).rem_euclid(len)),
        _ => None,
    }
}

/// The stored active index clamped to the visible suggestions, or `None` when there are none.
fn resolved_active(active: i64, len: usize) -> Option<usize> {
    let last = len.checked_sub(1)?;

    Some(usize::try_from(active.max(0)).map_or(last, |index| index.min(last)))
}

/// Alt, Ctrl, and Meta (Command) shortcuts belong to the platform, not the suggestions.
fn has_shortcut_modifier(event: &KeyboardEvent) -> bool {
    let modifiers = event.modifiers();

    modifiers.contains(Modifiers::ALT)
        || modifiers.contains(Modifiers::CONTROL)
        || modifiers.contains(Modifiers::META)
        || modifiers.contains(Modifiers::SUPER)
}

/// State shared by the event handlers. Every field is `Copy`.
#[derive(Clone, Copy)]
struct MentionsState {
    value: Controllable<String>,
    query: Signal<Option<String>>,
    active: Signal<i64>,
    textarea: Signal<Option<Rc<MountedData>>>,
}

impl MentionsState {
    fn close(mut self) {
        if self.query.peek().is_some() {
            self.query.set(None);
        }

        if *self.active.peek() != -1 {
            self.active.set(-1);
        }
    }

    /// Inserts a mention at the caret. Dioxus cannot read the caret position, so the caret is
    /// taken to be at the end of the text.
    fn insert(self, trigger: &str, mention: &str) {
        let text = self.value.peek();
        let (next, _caret) = mentions_insert(&text, text.len(), trigger, mention);

        self.value.set(next);
        self.close();
        focus_element(self.textarea.peek().clone());
    }
}

/// A textarea that suggests mentions: typing the trigger (`@` by default) followed by letters,
/// digits, underscores, or hyphens in any script lists the matching options.
///
/// `ArrowDown` and `ArrowUp` move through the suggestions (wrapping), `Home` and `End` jump to the
/// ends, `Enter` or a click inserts `{trigger}{value} `, and `Escape` closes the list, as in
/// `@santi020k/lumen-react`.
///
/// Dioxus cannot read the caret position, so the mention is always the text at the end of the
/// field: typing a trigger in the middle of existing text does not open suggestions.
#[component]
pub fn Mentions(props: MentionsProps) -> Element {
    let unique = use_unique_id();
    let value = use_controllable(
        props.value.clone(),
        || props.default_value.clone(),
        props.on_value_change,
    );
    let query = use_signal(|| None::<String>);
    let active = use_signal(|| -1_i64);
    let textarea = use_signal(|| None::<Rc<MountedData>>);
    let state = MentionsState {
        value,
        query,
        active,
        textarea,
    };

    let list_id = format!("ui-mentions-{unique}-list");
    let current = value.get();
    let visible = mentions_suggestions(&props.options, query.read().as_deref());
    let expanded = !visible.is_empty();
    let resolved = resolved_active(*active.read(), visible.len());
    let active_id = resolved.map(|index| format!("{list_id}-option-{index}"));
    let class = compose([Some("ui-mentions"), props.class.as_deref()]);
    let options = props.options.clone();
    let input_trigger = props.trigger.clone();
    let key_trigger = props.trigger.clone();

    rsx! {
        div {
            class,
            "data-ui-mentions": "true",
            "data-ui-mentions-trigger": props.trigger.clone(),
            ..props.attributes,
            if expanded {
                DismissLayer { on_dismiss: move |()| state.close() }
            }
            textarea {
                aria_activedescendant: active_id,
                aria_autocomplete: "list",
                aria_controls: list_id.clone(),
                aria_expanded: if expanded { "true" } else { "false" },
                aria_label: props.label,
                class: "ui-textarea ui-mentions__input",
                "data-ui-mentions-input": "true",
                name: props.name,
                placeholder: props.placeholder,
                role: "combobox",
                rows: "3",
                // An absent attribute is an empty field, which keeps server-rendered markup equal
                // to lumen-react's; removing `value` also clears the field on every renderer.
                value: (!current.is_empty()).then_some(current),
                oninput: move |event: FormEvent| {
                    let next = event.value();
                    let next_query = mentions_query(&next, &input_trigger);
                    let mut query = state.query;
                    let mut active = state.active;

                    state.value.set(next);
                    active.set(if next_query.is_some() { 0 } else { -1 });
                    query.set(next_query);
                },
                onkeydown: move |event: KeyboardEvent| {
                    if !event.default_action_enabled()
                        || event.is_composing()
                        || has_shortcut_modifier(&event)
                    {
                        return;
                    }

                    let query = state.query.peek().clone();
                    let visible = mentions_suggestions(&options, query.as_deref());
                    let expanded = !visible.is_empty();
                    let key = event.key();

                    if key == Key::Escape && expanded {
                        event.prevent_default();
                        event.stop_propagation();
                        state.close();

                        return;
                    }

                    if expanded {
                        let current = *state.active.peek();

                        if let Some(next) = mentions_next_active(&key, current, visible.len()) {
                            event.prevent_default();

                            let mut active = state.active;
                            active.set(next);

                            return;
                        }
                    }

                    if key == Key::Enter {
                        let index = resolved_active(*state.active.peek(), visible.len());

                        if let Some(option) = index.map(|index| visible[index]) {
                            event.prevent_default();
                            state.insert(&key_trigger, &option.value);
                        }
                    } else if key == Key::Tab {
                        // Dioxus Native has no blur events; leaving with Tab closes the list.
                        state.close();
                    }
                },
                onblur: move |_| state.close(),
                onmounted: move |event| {
                    let mut textarea = state.textarea;
                    textarea.set(Some(event.data()));
                },
            }
            ul {
                class: "ui-mentions__list",
                "data-ui-mentions-list": "true",
                hidden: !expanded,
                id: list_id.clone(),
                role: "listbox",
                for (index, option) in visible.into_iter().enumerate() {
                    li { key: "{index}",
                        button {
                            aria_selected: if resolved == Some(index) { "true" } else { "false" },
                            class: "ui-mentions__option",
                            "data-ui-mentions-option": "true",
                            "data-value": option.value.clone(),
                            id: "{list_id}-option-{index}",
                            role: "option",
                            tabindex: "-1",
                            r#type: "button",
                            onclick: {
                                let trigger = props.trigger.clone();
                                let mention = option.value.clone();
                                move |event: MouseEvent| {
                                    // Keeps focus in the textarea on Dioxus Native, which would
                                    // otherwise clear it after a click on a button.
                                    event.prevent_default();
                                    state.insert(&trigger, &mention);
                                }
                            },
                            onmousedown: move |event: MouseEvent| event.prevent_default(),
                            "{option.label}"
                        }
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{
        Key, SelectOption, mention_start, mentions_insert, mentions_next_active, mentions_query,
        mentions_suggestions, resolved_active,
    };

    #[test]
    fn queries_follow_the_trailing_trigger() {
        assert_eq!(mentions_query("Hello @Al", "@").as_deref(), Some("al"));
        assert_eq!(mentions_query("Hello @", "@").as_deref(), Some(""));
        assert_eq!(mentions_query("@a_1", "@").as_deref(), Some("a_1"));
        assert_eq!(mentions_query("Hello @al ", "@"), None);
        assert_eq!(mentions_query("Hello @al-x", "@").as_deref(), Some("al-x"));
        assert_eq!(mentions_query("Hello", "@"), None);
        assert_eq!(mentions_query("", "@"), None);
        assert_eq!(mentions_query("#topic", "#").as_deref(), Some("topic"));
        assert_eq!(mentions_query("@topic", "#"), None);
    }

    #[test]
    fn mentions_accept_letters_and_marks_of_any_script() {
        assert_eq!(mentions_query("@CAFÉ", "@").as_deref(), Some("café"));
        assert_eq!(
            mentions_query("@jose\u{301}", "@").as_deref(),
            Some("jose\u{301}")
        );
        assert_eq!(mentions_query("@मीरा", "@").as_deref(), Some("मीरा"));
        assert_eq!(mentions_query("@प्रिया", "@").as_deref(), Some("प्रिया"));
        assert_eq!(mentions_query("你好@小明", "@").as_deref(), Some("小明"));
        assert_eq!(mentions_query("@ana😀", "@"), None);
        assert_eq!(mentions_query("café @jo", "@").as_deref(), Some("jo"));
        assert_eq!(mentions_query("→@x", "@").as_deref(), Some("x"));
    }

    #[test]
    fn email_addresses_are_not_mentions() {
        assert_eq!(mentions_query("write to ana@example", "@"), None);
        assert_eq!(mentions_query("a@b@cd", "@"), None);
        assert_eq!(mentions_query("(@ana", "@").as_deref(), Some("ana"));
        assert_eq!(mentions_query("a#topic", "#").as_deref(), Some("topic"));
    }

    #[test]
    fn multi_character_and_word_triggers_match_the_leftmost_occurrence() {
        // `@@@abc` with trigger `@@`: the regex fails at 0 (the third `@` is not a word
        // character) and matches at 1.
        assert_eq!(mention_start("@@@abc", "@@"), Some(1));
        assert_eq!(mentions_query("@@@abc", "@@").as_deref(), Some("abc"));
        // A word-character trigger can start inside the trailing word run.
        assert_eq!(mention_start("zoo", "o"), Some(1));
        assert_eq!(mentions_query("zoo", "o").as_deref(), Some("o"));
        // An empty trigger never starts a mention.
        assert_eq!(mentions_query("hi there", ""), None);
        // A multi-byte trigger.
        assert_eq!(mentions_query("ping ＠ana", "＠").as_deref(), Some("ana"));
        assert_eq!(mentions_query("é＠", "＠").as_deref(), Some(""));
    }

    #[test]
    fn inserting_replaces_the_query_and_keeps_text_after_the_caret() {
        assert_eq!(
            mentions_insert("Hello @al", 9, "@", "alice"),
            ("Hello @alice ".to_string(), 13)
        );
        assert_eq!(
            mentions_insert("Hello @al tail", 9, "@", "alice"),
            ("Hello @alice  tail".to_string(), 13)
        );
        assert_eq!(
            mentions_insert("@", 1, "@", "bob"),
            ("@bob ".to_string(), 5)
        );
        assert_eq!(
            mentions_insert("#ta", 3, "#", "tasks"),
            ("#tasks ".to_string(), 7)
        );
        assert_eq!(
            mentions_insert("no mention", 10, "@", "bob"),
            ("no mention".to_string(), 10)
        );
        // An out-of-range or mid-character caret is clamped to a character boundary.
        assert_eq!(
            mentions_insert("@al", 99, "@", "alice"),
            ("@alice ".to_string(), 7)
        );
        assert_eq!(mentions_insert("é@a", 1, "@", "x"), ("é@a".to_string(), 0));
    }

    #[test]
    fn suggestions_start_with_the_query_and_skip_disabled_options() {
        let options = vec![
            SelectOption::from("alice"),
            SelectOption::new("Alfred", "Alfred P."),
            SelectOption::from("albert").disabled(true),
            SelectOption::from("bob"),
        ];
        let values = |query: Option<&str>| -> Vec<String> {
            mentions_suggestions(&options, query)
                .into_iter()
                .map(|option| option.value.clone())
                .collect()
        };

        assert_eq!(values(None), Vec::<String>::new());
        assert_eq!(values(Some("")), ["alice", "Alfred", "bob"]);
        assert_eq!(values(Some("al")), ["alice", "Alfred"]);
        assert_eq!(values(Some("lice")), Vec::<String>::new());
    }

    #[test]
    fn navigation_keys_wrap_and_jump_like_lumen_react() {
        assert_eq!(mentions_next_active(&Key::ArrowDown, 0, 3), Some(1));
        assert_eq!(mentions_next_active(&Key::ArrowDown, 2, 3), Some(0));
        assert_eq!(mentions_next_active(&Key::ArrowUp, 0, 3), Some(2));
        assert_eq!(mentions_next_active(&Key::Home, 2, 3), Some(0));
        assert_eq!(mentions_next_active(&Key::End, 0, 3), Some(2));
        assert_eq!(mentions_next_active(&Key::ArrowDown, 7, 3), Some(2));
        assert_eq!(mentions_next_active(&Key::Enter, 0, 3), None);
        assert_eq!(mentions_next_active(&Key::ArrowDown, 0, 0), None);
    }

    #[test]
    fn the_active_index_is_clamped_to_the_suggestions() {
        assert_eq!(resolved_active(-1, 3), Some(0));
        assert_eq!(resolved_active(1, 3), Some(1));
        assert_eq!(resolved_active(9, 3), Some(2));
        assert_eq!(resolved_active(0, 0), None);
    }

    #[test]
    fn adversarial_input_is_parsed_in_linear_time() {
        let words = "a".repeat(200_000);
        let triggers = "@".repeat(200_000);
        let mixed = "@a ".repeat(100_000);

        assert_eq!(mentions_query(&words, "@"), None);
        assert_eq!(
            mentions_query(&format!("@{words}"), "@").map(|query| query.len()),
            Some(200_000)
        );
        assert_eq!(mentions_query(&triggers, "@").as_deref(), Some(""));
        assert_eq!(mentions_query(&mixed, "@"), None);
        assert_eq!(
            mentions_query(&words, &"a".repeat(1_000)).map(|query| query.len()),
            Some(199_000)
        );
        assert_eq!(
            mentions_query(&triggers, &"@".repeat(5_000)).as_deref(),
            Some("")
        );

        let (next, caret) = mentions_insert(&format!("{mixed}@b"), usize::MAX, "@", "bob");
        assert!(next.ends_with("@bob "));
        assert_eq!(caret, next.len());
    }
}
