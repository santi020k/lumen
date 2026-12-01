//! `Transfer`: two checkable lists with buttons that move items between them.

use std::collections::HashMap;
use std::rc::Rc;

use dioxus::prelude::*;

use crate::class::compose;
use crate::hooks::{use_controllable, use_unique_id};
use crate::icons::Icon;

/// One movable item.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TransferItem {
    /// Unique key, submitted as the form value when the item is in the target list.
    pub key: String,
    /// Visible label.
    pub label: String,
    /// Keeps the item where it is.
    pub disabled: bool,
}

impl TransferItem {
    /// An enabled item.
    pub fn new(key: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            key: key.into(),
            label: label.into(),
            disabled: false,
        }
    }

    /// The same item, disabled.
    #[must_use]
    pub fn disabled(mut self) -> Self {
        self.disabled = true;
        self
    }
}

/// Items with duplicate keys removed, keeping the first, like `uniqueTransferItems`.
pub(crate) fn unique_transfer_items(items: &[TransferItem]) -> Vec<TransferItem> {
    let mut seen = std::collections::HashSet::new();

    items
        .iter()
        .filter(|item| seen.insert(item.key.clone()))
        .cloned()
        .collect()
}

/// Selected keys that exist in the catalog, deduplicated in order, like `transferTargetKeys`.
pub(crate) fn transfer_target_keys(keys: &[String], catalog: &[TransferItem]) -> Vec<String> {
    let mut seen = std::collections::HashSet::new();

    keys.iter()
        .filter(|key| catalog.iter().any(|item| &item.key == *key) && seen.insert((*key).clone()))
        .cloned()
        .collect()
}

/// The target keys after moving the checked, enabled items of one side.
pub(crate) fn transfer_move(
    target_keys: &[String],
    moved: &[String],
    to_target: bool,
) -> Vec<String> {
    if to_target {
        target_keys.iter().chain(moved).cloned().collect()
    } else {
        target_keys
            .iter()
            .filter(|key| !moved.contains(key))
            .cloned()
            .collect()
    }
}

/// Props for [`Transfer`].
#[derive(Props, Clone, PartialEq)]
pub struct TransferProps {
    /// Items that start in the source list.
    #[props(default)]
    pub items: Vec<TransferItem>,
    /// Items that start in the target list.
    #[props(default)]
    pub target_items: Vec<TransferItem>,
    /// Controlled keys of the target list.
    pub value: Option<Vec<String>>,
    /// Initial target keys when uncontrolled. Defaults to the keys of `target_items`.
    pub default_value: Option<Vec<String>>,
    /// Called with the new target keys.
    pub on_value_change: Option<EventHandler<Vec<String>>>,
    /// Disables both lists and buttons.
    #[props(default)]
    pub disabled: bool,
    /// Form field name; each target key is submitted as a hidden input.
    #[props(into)]
    pub name: Option<String>,
    /// Source list heading.
    #[props(default = "Available".to_string(), into)]
    pub source_title: String,
    /// Target list heading.
    #[props(default = "Selected".to_string(), into)]
    pub target_title: String,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

struct MoveButton {
    label: String,
    side: &'static str,
    disabled: bool,
    icon: &'static str,
    on_focus: EventHandler<bool>,
    on_click: EventHandler<()>,
}

/// The markup of an outline icon `Button`, with focus tracking the shared `Button` lacks.
fn move_button(button: MoveButton) -> Element {
    let class = compose([
        Some("ui-button ui-button--outline ui-button--icon"),
        button.disabled.then_some("ui-button--disabled"),
    ]);
    let (on_focus, on_click) = (button.on_focus, button.on_click);

    rsx! {
        button {
            aria_label: button.label,
            class,
            "data-slot": "button",
            "data-ui-transfer-move": button.side,
            disabled: button.disabled,
            r#type: "button",
            onfocus: move |_| on_focus.call(true),
            onblur: move |_| on_focus.call(false),
            onclick: move |_| on_click.call(()),
            span { class: "ui-button__content",
                Icon { name: button.icon }
            }
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum TransferSide {
    Source,
    Target,
}

/// A dual list: check items on one side, then move them with the arrow buttons.
///
/// Moving focuses the first moved item in its new list when the button had focus.
#[component]
pub fn Transfer(props: TransferProps) -> Element {
    let catalog = unique_transfer_items(
        &props
            .items
            .iter()
            .chain(props.target_items.iter())
            .cloned()
            .collect::<Vec<_>>(),
    );
    let value = use_controllable(
        props.value.clone(),
        || {
            props.default_value.clone().unwrap_or_else(|| {
                props
                    .target_items
                    .iter()
                    .map(|item| item.key.clone())
                    .collect()
            })
        },
        props.on_value_change,
    );
    let target_keys = transfer_target_keys(&value.get(), &catalog);
    // `(key, was_in_target)`: a check survives only while its item stays on the same side.
    let mut checks = use_signal(Vec::<(String, bool)>::new);
    let checked_keys: Vec<String> = checks
        .read()
        .iter()
        .filter(|(key, was_target)| target_keys.contains(key) == *was_target)
        .map(|(key, _)| key.clone())
        .collect();

    let source: Vec<TransferItem> = catalog
        .iter()
        .filter(|item| !target_keys.contains(&item.key))
        .cloned()
        .collect();
    let target: Vec<TransferItem> = target_keys
        .iter()
        .filter_map(|key| catalog.iter().find(|item| &item.key == key).cloned())
        .collect();
    let movable = |items: &[TransferItem]| -> Vec<String> {
        items
            .iter()
            .filter(|item| checked_keys.contains(&item.key) && !item.disabled)
            .map(|item| item.key.clone())
            .collect()
    };
    let selected_source = movable(&source);
    let selected_target = movable(&target);
    let disabled = props.disabled;
    let source_title_id = use_unique_id();
    let target_title_id = use_unique_id();
    let mut item_nodes = use_signal(HashMap::<String, Rc<MountedData>>::new);
    let mut pending_focus = use_signal(|| None::<String>);

    let catalog_for_toggle = catalog.clone();
    let target_for_toggle = target_keys.clone();
    let toggle = use_callback(move |(key, is_checked): (String, bool)| {
        if disabled
            || catalog_for_toggle
                .iter()
                .any(|item| item.key == key && item.disabled)
        {
            return;
        }

        let in_target = target_for_toggle.contains(&key);
        let mut list = checks.write();
        list.retain(|(entry, _)| *entry != key);

        if is_checked {
            list.push((key, in_target));
        }
    });

    let target_for_move = target_keys.clone();
    let move_items = move |to_target: bool, moved: Vec<String>, had_focus: bool| {
        if disabled || moved.is_empty() {
            return;
        }

        if had_focus {
            pending_focus.set(moved.first().cloned());
        }

        value.set(transfer_move(&target_for_move, &moved, to_target));
    };

    let class = compose([Some("ui-transfer"), props.class.as_deref()]);
    let move_to_target = format!("Move to {}", props.target_title);
    let move_to_source = format!("Move to {}", props.source_title);
    let hidden_inputs = props.name.clone().map(|name| (name, target_keys.clone()));

    let render_list = move |side: TransferSide,
                            items: Vec<TransferItem>,
                            title: String,
                            title_id: String| {
        let side_name = match side {
            TransferSide::Source => "source",
            TransferSide::Target => "target",
        };
        let checked_now = checked_keys.clone();

        rsx! {
            div { class: "ui-transfer__panel",
                p { class: "ui-transfer__title", id: title_id.clone(), "{title}" }
                ul {
                    aria_labelledby: title_id,
                    class: "ui-transfer__list",
                    "data-side": side_name,
                    "data-ui-transfer-list": "true",
                    for item in items {
                        li { key: "{item.key}", class: "ui-transfer__item",
                            label { class: "ui-transfer__option",
                                button {
                                    aria_checked: if checked_now.contains(&item.key) { "true" } else { "false" },
                                    class: "ui-checkbox",
                                    "data-ui-transfer-item": "true",
                                    disabled: disabled || item.disabled,
                                    role: "checkbox",
                                    r#type: "button",
                                    value: item.key.clone(),
                                    onclick: {
                                        let key = item.key.clone();
                                        let is_checked = checked_now.contains(&item.key);
                                        move |_| toggle((key.clone(), !is_checked))
                                    },
                                    onmounted: {
                                        let key = item.key.clone();
                                        let enabled = !(disabled || item.disabled);
                                        move |event: MountedEvent| {
                                            let node = event.data();
                                            item_nodes.write().insert(key.clone(), node.clone());

                                            if enabled && pending_focus.peek().as_deref() == Some(key.as_str()) {
                                                pending_focus.set(None);
                                                spawn(async move {
                                                    let _ = node.set_focus(true).await;
                                                });
                                            }
                                        }
                                    },
                                }
                                span { "{item.label}" }
                            }
                        }
                    }
                }
            }
        }
    };

    let source_list = render_list(
        TransferSide::Source,
        source,
        props.source_title.clone(),
        source_title_id,
    );
    let target_list = render_list(
        TransferSide::Target,
        target,
        props.target_title.clone(),
        target_title_id,
    );
    let mut move_to_target_items = move_items.clone();
    let mut move_to_source_items = move_items;
    let mut focused_button = use_signal(|| None::<TransferSide>);

    rsx! {
        div {
            class,
            "data-ui-transfer": "true",
            "data-ui-transfer-name": props.name.clone(),
            ..props.attributes,
            {source_list}
            div { class: "ui-transfer__controls",
                {move_button(MoveButton {
                    label: move_to_target,
                    side: "target",
                    disabled: disabled || selected_source.is_empty(),
                    icon: "chevron-right",
                    on_focus: EventHandler::new(move |focused: bool| {
                        focused_button.set(focused.then_some(TransferSide::Source));
                    }),
                    on_click: EventHandler::new({
                        let moved = selected_source.clone();
                        move |()| {
                            let had_focus = focused_button() == Some(TransferSide::Source);
                            move_to_target_items(true, moved.clone(), had_focus);
                        }
                    }),
                })}
                {move_button(MoveButton {
                    label: move_to_source,
                    side: "source",
                    disabled: disabled || selected_target.is_empty(),
                    icon: "chevron-left",
                    on_focus: EventHandler::new(move |focused: bool| {
                        focused_button.set(focused.then_some(TransferSide::Target));
                    }),
                    on_click: EventHandler::new({
                        let moved = selected_target.clone();
                        move |()| {
                            let had_focus = focused_button() == Some(TransferSide::Target);
                            move_to_source_items(false, moved.clone(), had_focus);
                        }
                    }),
                })}
            }
            {target_list}
            if let Some((name, keys)) = hidden_inputs {
                for key in keys {
                    input {
                        key: "{key}",
                        disabled,
                        name: name.clone(),
                        r#type: "hidden",
                        value: key.clone(),
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{TransferItem, transfer_move, transfer_target_keys, unique_transfer_items};

    #[test]
    fn catalog_and_target_keys_are_deduplicated() {
        let catalog = unique_transfer_items(&[
            TransferItem::new("a", "A"),
            TransferItem::new("b", "B"),
            TransferItem::new("a", "Again"),
        ]);
        assert_eq!(catalog.len(), 2);
        assert_eq!(catalog[0].label, "A");

        let keys: Vec<String> = ["b", "x", "b", "a"]
            .iter()
            .map(ToString::to_string)
            .collect();
        assert_eq!(transfer_target_keys(&keys, &catalog), vec!["b", "a"]);
    }

    #[test]
    fn moving_appends_to_target_or_removes_from_it() {
        let target: Vec<String> = vec!["a".into()];
        assert_eq!(
            transfer_move(&target, &["b".into(), "c".into()], true),
            vec!["a", "b", "c"]
        );
        assert_eq!(
            transfer_move(&["a".into(), "b".into()], &["a".into()], false),
            vec!["b"]
        );
    }
}
