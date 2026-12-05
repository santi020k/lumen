//! `ReorderableList`: a vertical list reordered by keyboard, Move buttons, or dragging a handle.

// cspell:words onfocusout onmousedown onmousemove onmouseup

use std::collections::HashMap;
use std::rc::Rc;

use dioxus::prelude::*;

use super::stat::fill_template;
use crate::class::compose;
use crate::hooks::use_unique_id;
use crate::icons::{IconData, icon_svg, icon_svg_class, lucide};
use crate::overlay::focus_element;

/// Distance in CSS pixels a pointer must travel on a handle before a drag starts.
pub const REORDERABLE_LIST_DRAG_THRESHOLD: f64 = 4.0;

/// Catalog artwork for a grip or move button, with the same classes as lumen-react.
fn control_icon(icon: &'static IconData) -> Element {
    icon_svg(icon, &icon_svg_class(icon))
}

/// One item of a [`ReorderableList`].
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ReorderableListItem {
    /// Stable identity reported in `on_reorder`.
    pub id: String,
    /// Plain-text name used for the handle, buttons, and announcements.
    pub label: String,
    /// Secondary text shown under the label.
    pub description: Option<String>,
    /// Prevents grabbing and cancels a pending or active grab of this item. Other items can still
    /// move around it.
    pub disabled: bool,
}

impl ReorderableListItem {
    /// An item with an id and a label.
    pub fn new(id: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            ..Self::default()
        }
    }

    /// Sets the secondary text.
    #[must_use]
    pub fn with_description(mut self, description: impl Into<String>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// Marks the item disabled.
    #[must_use]
    pub fn disabled(mut self) -> Self {
        self.disabled = true;
        self
    }
}

/// Copy for [`ReorderableList`] controls and announcements. `{item}` is the item label,
/// `{position}` its one-based position, and `{count}` the number of items.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ReorderableListLabels {
    /// Announced when a grab is canceled.
    pub canceled: String,
    /// Announced when an item is dropped.
    pub dropped: String,
    /// Announced when an item is grabbed.
    pub grabbed: String,
    /// Accessible name of a handle.
    pub handle: String,
    /// Keyboard instructions, referenced by every handle.
    pub instructions: String,
    /// Accessible name of a Move down button.
    pub move_down: String,
    /// Accessible name of a Move up button.
    pub move_up: String,
    /// Announced after each move.
    pub moved: String,
}

impl Default for ReorderableListLabels {
    fn default() -> Self {
        Self {
            canceled: "Reorder canceled. {item} returned to position {position} of {count}.".into(),
            dropped: "Dropped {item} at position {position} of {count}.".into(),
            grabbed: "Grabbed {item}. Position {position} of {count}.".into(),
            handle: "Reorder {item}".into(),
            instructions: "Press Space or Enter on a reorder handle to grab an item. Use the up and down arrow keys to move it, Space or Enter to drop it, and Escape to cancel.".into(),
            move_down: "Move {item} down".into(),
            move_up: "Move {item} up".into(),
            moved: "Moved {item} to position {position} of {count}.".into(),
        }
    }
}

/// Details of a committed move.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ReorderableListDetail {
    /// Id of the moved item.
    pub id: String,
    /// Zero-based index the item started from.
    pub from: usize,
    /// Zero-based index the item was dropped at.
    pub to: usize,
    /// Item ids in their new order.
    pub order: Vec<String>,
    /// The items in their new order.
    pub items: Vec<ReorderableListItem>,
}

/// Moves the entry at `from` to `to` and returns the new order. Out-of-range requests return the
/// original order.
pub fn move_reorderable_list_item<T: Clone>(items: &[T], from: usize, to: usize) -> Vec<T> {
    let mut next = items.to_vec();

    if from >= next.len() || to >= next.len() || from == to {
        return next;
    }

    let item = next.remove(from);
    next.insert(to, item);
    next
}

/// What a key does while an item is grabbed.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum ReorderKey {
    Previous,
    Next,
    First,
    Last,
    Cancel,
}

pub(crate) fn reorder_key(key: &Key) -> Option<ReorderKey> {
    match key {
        Key::ArrowUp => Some(ReorderKey::Previous),
        Key::ArrowDown => Some(ReorderKey::Next),
        Key::Home => Some(ReorderKey::First),
        Key::End => Some(ReorderKey::Last),
        Key::Escape => Some(ReorderKey::Cancel),
        _ => None,
    }
}

/// Target index of a keyboard move, clamped to the list.
pub(crate) fn reorder_key_target(action: ReorderKey, index: usize, count: usize) -> usize {
    let last = count.saturating_sub(1);

    match action {
        ReorderKey::First => 0,
        ReorderKey::Last => last,
        ReorderKey::Previous => index.saturating_sub(1),
        ReorderKey::Next => (index + 1).min(last),
        ReorderKey::Cancel => index,
    }
}

/// Index a dragged item takes for a pointer at `position`, given the vertical midpoints of the
/// other items in display order. Non-finite positions keep the item where it is.
pub fn reorderable_list_pointer_index(midpoints: &[f64], position: f64, current: usize) -> usize {
    if !position.is_finite() {
        return current;
    }

    midpoints
        .iter()
        .filter(|midpoint| midpoint.is_finite() && position > **midpoint)
        .count()
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Input {
    Keyboard,
    Pointer,
}

#[derive(Clone, Debug, PartialEq, Eq)]
struct Session {
    id: String,
    input: Input,
    initial_order: Vec<String>,
    order: Vec<String>,
    origin: usize,
}

#[derive(Clone, Debug, PartialEq)]
struct PointerState {
    active: bool,
    epoch: u64,
    id: String,
    initial_order: Vec<String>,
    start_y: f64,
}

fn matches_item_order(order: &[String], items: &[ReorderableListItem]) -> bool {
    order.len() == items.len() && order.iter().zip(items).all(|(id, item)| *id == item.id)
}

fn can_reorder(id: &str, order: &[String], items: &[ReorderableListItem]) -> bool {
    matches_item_order(order, items) && items.iter().any(|item| item.id == id && !item.disabled)
}

fn committed_ids(items: &[ReorderableListItem]) -> Vec<String> {
    items.iter().map(|item| item.id.clone()).collect()
}

fn reorder_detail(
    order: Vec<String>,
    id: &str,
    origin: usize,
    initial_order: &[String],
    committed: &[ReorderableListItem],
) -> Option<ReorderableListDetail> {
    if !can_reorder(id, initial_order, committed) {
        return None;
    }

    let to = order.iter().position(|entry| entry == id)?;

    if to == origin {
        return None;
    }

    let items: Option<Vec<ReorderableListItem>> = order
        .iter()
        .map(|entry| committed.iter().find(|item| item.id == *entry).cloned())
        .collect();

    Some(ReorderableListDetail {
        id: id.to_string(),
        from: origin,
        to,
        order,
        items: items?,
    })
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
enum Slot {
    Handle,
    MoveUp,
    MoveDown,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Message {
    Canceled,
    Dropped,
    Grabbed,
    Moved,
}

/// Commits `order` for the item `id`, given its origin index and the order it was grabbed from.
type CommitFn = dyn Fn(Vec<String>, &str, usize, &[String]);

/// Announces `message` for the item `id` at its position in `order`.
type AnnounceFn = dyn Fn(Message, &str, &[String]);

fn format_message(
    labels: &ReorderableListLabels,
    message: Message,
    item: &str,
    index: usize,
    count: usize,
) -> String {
    let template = match message {
        Message::Canceled => &labels.canceled,
        Message::Dropped => &labels.dropped,
        Message::Grabbed => &labels.grabbed,
        Message::Moved => &labels.moved,
    };

    fill_template(
        template,
        &[
            ("count", &count.to_string()),
            ("item", item),
            ("position", &(index + 1).to_string()),
        ],
    )
}

/// Props for [`ReorderableList`].
#[derive(Props, Clone, PartialEq)]
pub struct ReorderableListProps {
    /// Items in display order. Pass with `on_reorder` to control the order. Changing their ids or
    /// order, or disabling the grabbed item, cancels the grab. Updates to labels and descriptions
    /// preserve it, as does disabling another item.
    pub items: Option<Vec<ReorderableListItem>>,
    /// Initial items for an uncontrolled list.
    #[props(default)]
    pub default_items: Vec<ReorderableListItem>,
    /// Accessible name of the list.
    #[props(into)]
    pub label: Option<String>,
    /// Localized copy.
    #[props(default)]
    pub labels: ReorderableListLabels,
    /// Shows Move up and Move down buttons beside each item.
    #[props(default)]
    pub move_buttons: bool,
    /// Called after an item is dropped at a new position.
    pub on_reorder: Option<EventHandler<ReorderableListDetail>>,
    /// Renders an item's content. Defaults to its label and description.
    pub render_item: Option<Callback<ReorderableListItem, Element>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// A vertical list whose items reorder by keyboard (Space or Enter on a handle to grab, arrow
/// keys, Home, and End to move, Space or Enter to drop, Escape to cancel), with optional Move up
/// and Move down buttons, or by dragging a handle where the renderer reports pointer events.
///
/// Like lumen-react, the first render is the no-script state (hidden controls); the controls
/// appear once the component is mounted.
#[component]
#[allow(clippy::too_many_lines)]
pub fn ReorderableList(props: ReorderableListProps) -> Element {
    let unique = use_unique_id();
    let instructions_id = format!("ui-reorderable-list-{unique}-instructions");
    let uncontrolled = use_signal(|| props.default_items.clone());
    let mut session = use_signal(|| None::<Session>);
    let announcement = use_signal(String::new);
    let mut enhanced = use_signal(|| false);
    let mut pointer = use_signal(|| None::<PointerState>);
    let mut pointer_epoch = use_signal(|| 0_u64);
    let mut slots = use_signal(Vec::<f64>::new);
    let mut suppress_click = use_signal(|| false);
    let mut moving = use_signal(|| false);
    let mut focus_request = use_signal(|| None::<(String, Slot)>);
    let mut controls = use_signal(HashMap::<(String, Slot), Rc<MountedData>>::new);
    let mut rows = use_signal(HashMap::<String, Rc<MountedData>>::new);

    use_effect(move || enhanced.set(true));

    use_effect(move || {
        let Some((id, slot)) = focus_request() else {
            return;
        };

        focus_element(controls.peek().get(&(id, slot)).cloned());
        focus_request.set(None);
        moving.set(false);
    });

    let controlled = props.items.is_some();
    let committed: Rc<[ReorderableListItem]> = Rc::from(
        props
            .items
            .clone()
            .unwrap_or_else(|| uncontrolled.read().clone()),
    );
    let labels = Rc::new(props.labels.clone());
    let on_reorder = props.on_reorder;
    let stale_session = session
        .peek()
        .as_ref()
        .is_some_and(|active| !can_reorder(&active.id, &active.initial_order, &committed));

    // A refresh owns the current membership and order. Clear the old grab before rendering it,
    // while leaving content-only updates available to the eventual reorder callback.
    if stale_session {
        session.set(None);
        focus_request.set(None);
        moving.set(false);
    }

    let stale_pointer = pointer
        .peek()
        .as_ref()
        .filter(|state| !can_reorder(&state.id, &state.initial_order, &committed))
        .map(|state| {
            state.active
                && committed
                    .iter()
                    .any(|item| item.id == state.id && !item.disabled)
        });

    if let Some(active) = stale_pointer {
        suppress_click.set(active);
        pointer.set(None);
        slots.set(Vec::new());
    }

    let active = session();
    let by_id: HashMap<&str, &ReorderableListItem> = committed
        .iter()
        .map(|item| (item.id.as_str(), item))
        .collect();
    let displayed: Vec<ReorderableListItem> = match &active {
        Some(active)
            if active.order.len() == committed.len()
                && active
                    .order
                    .iter()
                    .all(|id| by_id.contains_key(id.as_str())) =>
        {
            active
                .order
                .iter()
                .filter_map(|id| by_id.get(id.as_str()).map(|item| (*item).clone()))
                .collect()
        }
        _ => committed.to_vec(),
    };

    let announce = {
        let committed = committed.clone();
        let labels = labels.clone();

        move |message: Message, id: &str, order: &[String]| {
            let mut announcement = announcement;

            if let Some(item) = committed.iter().find(|item| item.id == id) {
                let index = order.iter().position(|entry| entry == id).unwrap_or(0);
                announcement.set(format_message(
                    &labels,
                    message,
                    &item.label,
                    index,
                    order.len(),
                ));
            }
        }
    };

    let commit = {
        let committed = committed.clone();

        move |order: Vec<String>, id: &str, origin: usize, initial_order: &[String]| {
            let mut uncontrolled = uncontrolled;
            let Some(detail) = reorder_detail(order, id, origin, initial_order, &committed) else {
                return;
            };

            if !controlled {
                uncontrolled.set(detail.items.clone());
            }

            if let Some(handler) = on_reorder {
                handler.call(detail);
            }
        }
    };

    let drop_active = {
        let commit = commit.clone();
        let announce = announce.clone();
        let committed = committed.clone();

        move || {
            let mut session = session;
            let Some(active) = session.peek().clone() else {
                return;
            };

            session.set(None);

            if !can_reorder(&active.id, &active.initial_order, &committed) {
                return;
            }

            commit(
                active.order.clone(),
                &active.id,
                active.origin,
                &active.initial_order,
            );
            announce(Message::Dropped, &active.id, &active.order);
        }
    };

    let cancel = {
        let announce = announce.clone();
        let committed = committed.clone();

        move || {
            let (mut pointer, mut session, mut slots) = (pointer, session, slots);
            pointer.set(None);
            slots.set(Vec::new());

            let Some(active) = session.peek().clone() else {
                return;
            };

            session.set(None);
            announce(Message::Canceled, &active.id, &committed_ids(&committed));
        }
    };

    let move_to = {
        let announce = announce.clone();

        move |active: Session, target: usize| {
            let (mut moving, mut focus_request, mut session) = (moving, focus_request, session);
            let Some(current) = active.order.iter().position(|id| *id == active.id) else {
                return;
            };

            if target == current {
                return;
            }

            let order = move_reorderable_list_item(&active.order, current, target);

            if active.input == Input::Keyboard {
                moving.set(true);
                focus_request.set(Some((active.id.clone(), Slot::Handle)));
                announce(Message::Moved, &active.id, &order);
            }

            session.set(Some(Session { order, ..active }));
        }
    };

    let onkeydown = {
        let cancel = cancel.clone();
        let move_to = move_to.clone();

        move |event: KeyboardEvent| {
            let Some(active) = session.peek().clone() else {
                return;
            };
            let Some(action) = reorder_key(&event.key()) else {
                return;
            };

            if event.is_composing() {
                return;
            }

            event.prevent_default();

            if action == ReorderKey::Cancel {
                cancel();
                return;
            }

            if active.input == Input::Keyboard {
                let index = active
                    .order
                    .iter()
                    .position(|id| *id == active.id)
                    .unwrap_or(0);
                let target = reorder_key_target(action, index, active.order.len());
                move_to(active, target);
            }
        }
    };

    let onmousemove = {
        let cancel = cancel.clone();
        let move_to = move_to.clone();
        let committed = committed.clone();

        move |event: MouseEvent| {
            let (mut pointer, mut session, mut slots) = (pointer, session, slots);
            let Some(mut state) = pointer.peek().clone() else {
                return;
            };

            if !can_reorder(&state.id, &state.initial_order, &committed) {
                cancel();
                return;
            }

            let y = event.client_coordinates().y;

            if !state.active {
                if (y - state.start_y).abs() < REORDERABLE_LIST_DRAG_THRESHOLD {
                    return;
                }

                state.active = true;

                if session.peek().is_some() {
                    cancel();
                }

                let order = committed_ids(&committed);
                let origin = order.iter().position(|id| *id == state.id).unwrap_or(0);

                pointer.set(Some(state.clone()));
                slots.set(Vec::new());
                session.set(Some(Session {
                    id: state.id.clone(),
                    input: Input::Pointer,
                    initial_order: order.clone(),
                    order: order.clone(),
                    origin,
                }));

                // Slot midpoints are read once per drag; rows keep their slots while items move.
                let mounted: Vec<Option<Rc<MountedData>>> = order
                    .iter()
                    .map(|id| rows.peek().get(id).cloned())
                    .collect();

                spawn(async move {
                    let mut midpoints = Vec::with_capacity(mounted.len());

                    for row in mounted {
                        let midpoint = match row {
                            Some(row) => row
                                .get_client_rect()
                                .await
                                .map_or(f64::NAN, |rect| rect.min_y() + rect.height() / 2.0),
                            None => f64::NAN,
                        };
                        midpoints.push(midpoint);
                    }

                    // The renderer may finish an old measurement after a cancel and a new grab
                    // of the same item. Only this pointer interaction may publish its geometry.
                    let current_pointer = pointer
                        .peek()
                        .as_ref()
                        .is_some_and(|current| current.active && current.epoch == state.epoch);
                    let current_session = session.peek().as_ref().is_some_and(|current| {
                        current.input == Input::Pointer
                            && current.id == state.id
                            && current.initial_order == state.initial_order
                    });

                    if current_pointer && current_session {
                        slots.set(midpoints);
                    }
                });

                return;
            }

            event.prevent_default();

            let Some(active) = session.peek().clone() else {
                return;
            };
            let current = active
                .order
                .iter()
                .position(|id| *id == active.id)
                .unwrap_or(0);
            let slot_midpoints = slots.peek();

            if slot_midpoints.len() != active.order.len() {
                return;
            }

            // Midpoints of the other items where they sit now: every slot except the dragged one.
            let others: Vec<f64> = (0..active.order.len())
                .filter(|slot| *slot != current)
                .map(|slot| slot_midpoints[slot])
                .collect();
            drop(slot_midpoints);

            move_to(active, reorderable_list_pointer_index(&others, y, current));
        }
    };

    let finish_pointer = {
        let drop_active = drop_active.clone();
        let cancel = cancel.clone();

        move |commit_move: bool| {
            let (mut pointer, mut slots, mut suppress_click) = (pointer, slots, suppress_click);
            let Some(state) = pointer.peek().clone() else {
                return;
            };

            pointer.set(None);
            slots.set(Vec::new());

            if !state.active {
                return;
            }

            suppress_click.set(commit_move);

            if commit_move {
                drop_active();
            } else {
                cancel();
            }
        }
    };
    let finish_leave = finish_pointer.clone();

    let root_state = active.as_ref().map(|active| match active.input {
        Input::Pointer => "dragging",
        Input::Keyboard => "grabbed",
    });
    let class = compose([Some("ui-reorderable-list"), props.class.as_deref()]);
    let show = enhanced();
    let count = displayed.len();
    let move_buttons = props.move_buttons;

    rsx! {
        div {
            class,
            "data-enhanced": show.then_some("true"),
            "data-move-buttons": move_buttons.then_some(""),
            "data-slot": "reorderable-list",
            "data-state": root_state,
            "data-ui-owner": "dioxus",
            "data-ui-reorderable-list": "",
            onkeydown,
            onmousemove,
            onmouseup: move |_| finish_pointer(true),
            // Mouse events stop at the list edge, so leaving it drops the item where it is.
            onmouseleave: move |_| finish_leave(true),
            ..props.attributes,
            ol {
                aria_label: props.label.clone(),
                class: "ui-reorderable-list__items",
                "data-slot": "reorderable-list-items",
                // Map to the keyed rows themselves. A `for` body that is a block wraps each row in
                // a node without a key, so a reorder would replace rows (and their focused handle)
                // instead of moving them.
                {displayed.into_iter().enumerate().map(|(index, item)| {
                        let grabbed = active.as_ref().is_some_and(|active| active.id == item.id);
                        let disabled = item.disabled;
                        let handle_label = fill_template(&labels.handle, &[("item", &item.label)]);
                        let up_label = fill_template(&labels.move_up, &[("item", &item.label)]);
                        let down_label = fill_template(&labels.move_down, &[("item", &item.label)]);
                        let (row_id, handle_id, up_id, down_id) = (item.id.clone(), item.id.clone(), item.id.clone(), item.id.clone());
                        let click_item = item.clone();
                        let (click_drop, click_cancel, click_announce) = (drop_active.clone(), cancel.clone(), announce.clone());
                        let click_committed = committed.clone();
                        let pointer_committed = committed.clone();
                        let pointer_id = item.id.clone();
                        let (up_item, down_item) = (item.id.clone(), item.id.clone());
                        let (up_commit, down_commit) = (commit.clone(), commit.clone());
                        let (up_announce, down_announce) = (announce.clone(), announce.clone());
                        let (up_committed, down_committed) = (committed.clone(), committed.clone());
                        let blur_cancel = cancel.clone();
                        let blur_id = item.id.clone();
                        let content = match props.render_item {
                            Some(render) => render.call(item.clone()),
                            None => rsx! {
                                "{item.label}"
                                if let Some(description) = item.description.clone() {
                                    span {
                                        class: "ui-reorderable-list__description",
                                        "data-slot": "reorderable-list-description",
                                        "{description}"
                                    }
                                }
                            },
                        };
                        let move_by = move |id: &str, direction: isize, committed: &[ReorderableListItem], commit: &CommitFn, announce: &AnnounceFn| {
                            let mut focus_request = focus_request;

                            if session.peek().is_some() {
                                return;
                            }

                            let order = committed_ids(committed);
                            let Some(from) = order.iter().position(|entry| entry == id) else {
                                return;
                            };
                            let Some(to) = from.checked_add_signed(direction).filter(|to| *to < order.len()) else {
                                return;
                            };

                            if committed.get(from).is_some_and(|item| item.disabled) {
                                return;
                            }

                            let next = move_reorderable_list_item(&order, from, to);
                            let slot = if direction < 0 { Slot::MoveUp } else { Slot::MoveDown };

                            focus_request.set(Some((id.to_string(), slot)));
                            commit(next.clone(), id, from, &order);
                            announce(Message::Moved, id, &next);
                        };

                        rsx! {
                            li {
                                key: "{item.id}",
                                class: "ui-reorderable-list__item",
                                "data-disabled": disabled.then_some(""),
                                "data-label": "{item.label}",
                                "data-slot": "reorderable-list-item",
                                "data-state": if grabbed { root_state } else { None },
                                "data-value": "{item.id}",
                                onmounted: move |event| {
                                    rows.write().insert(row_id.clone(), event.data());
                                },
                                button {
                                    aria_describedby: "{instructions_id}",
                                    aria_label: "{handle_label}",
                                    aria_pressed: if grabbed { "true" } else { "false" },
                                    class: "ui-reorderable-list__handle",
                                    "data-slot": "reorderable-list-handle",
                                    disabled,
                                    hidden: !show,
                                    r#type: "button",
                                    onmounted: move |event| {
                                        controls.write().insert((handle_id.clone(), Slot::Handle), event.data());
                                    },
                                    onclick: move |_| {
                                        if suppress_click() {
                                            suppress_click.set(false);
                                            return;
                                        }

                                        if click_item.disabled {
                                            return;
                                        }

                                        let current = session.peek().clone();

                                        if current.as_ref().is_some_and(|active| active.id == click_item.id) {
                                            click_drop();
                                            return;
                                        }

                                        if current.is_some() {
                                            click_cancel();
                                        }

                                        let order = committed_ids(&click_committed);
                                        let origin = order.iter().position(|id| *id == click_item.id).unwrap_or(0);

                                        session.set(Some(Session { id: click_item.id.clone(), input: Input::Keyboard, initial_order: order.clone(), order: order.clone(), origin }));
                                        click_announce(Message::Grabbed, &click_item.id, &order);
                                    },
                                    onfocusout: move |_| {
                                        let keyboard = session.peek().as_ref().is_some_and(|active| active.input == Input::Keyboard && active.id == blur_id);

                                        if keyboard && !*moving.peek() {
                                            blur_cancel();
                                        }
                                    },
                                    onmousedown: move |event| {
                                        let primary = event.trigger_button().is_none_or(|button| button == dioxus::html::input_data::MouseButton::Primary);

                                        if disabled || !primary {
                                            return;
                                        }

                                        suppress_click.set(false);
                                        let epoch = pointer_epoch.peek().wrapping_add(1);
                                        pointer_epoch.set(epoch);
                                        pointer.set(Some(PointerState {
                                            active: false,
                                            epoch,
                                            id: pointer_id.clone(),
                                            initial_order: committed_ids(&pointer_committed),
                                            start_y: event.client_coordinates().y,
                                        }));
                                    },
                                    {control_icon(&lucide::GRIP_VERTICAL)}
                                }
                                div { class: "ui-reorderable-list__content", "data-slot": "reorderable-list-content", {content} }
                                div {
                                    class: "ui-reorderable-list__moves",
                                    "data-slot": "reorderable-list-moves",
                                    hidden: !show || !move_buttons,
                                    button {
                                        aria_disabled: if disabled || index == 0 { "true" } else { "false" },
                                        aria_label: "{up_label}",
                                        class: "ui-reorderable-list__move",
                                        "data-slot": "reorderable-list-move-up",
                                        r#type: "button",
                                        onmounted: move |event| {
                                            controls.write().insert((up_id.clone(), Slot::MoveUp), event.data());
                                        },
                                        onclick: move |_| move_by(&up_item, -1, &up_committed, &up_commit, &up_announce),
                                        {control_icon(&lucide::CHEVRON_UP)}
                                    }
                                    button {
                                        aria_disabled: if disabled || index + 1 == count { "true" } else { "false" },
                                        aria_label: "{down_label}",
                                        class: "ui-reorderable-list__move",
                                        "data-slot": "reorderable-list-move-down",
                                        r#type: "button",
                                        onmounted: move |event| {
                                            controls.write().insert((down_id.clone(), Slot::MoveDown), event.data());
                                        },
                                        onclick: move |_| move_by(&down_item, 1, &down_committed, &down_commit, &down_announce),
                                        {control_icon(&lucide::CHEVRON_DOWN)}
                                    }
                                }
                            }
                        }
                })}
            }
            p {
                class: "ui-reorderable-list__instructions",
                "data-slot": "reorderable-list-instructions",
                id: "{instructions_id}",
                "{labels.instructions}"
            }
            span {
                aria_atomic: "true",
                aria_live: "polite",
                class: "ui-reorderable-list__status",
                "data-slot": "reorderable-list-status",
                role: "status",
                "{announcement}"
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{
        Key, ReorderKey, ReorderableListItem, committed_ids, move_reorderable_list_item,
        reorder_detail, reorder_key, reorder_key_target, reorderable_list_pointer_index,
    };

    #[test]
    fn moves_keep_out_of_range_requests_unchanged() {
        assert_eq!(
            move_reorderable_list_item(&["a", "b", "c"], 0, 2),
            ["b", "c", "a"]
        );
        assert_eq!(
            move_reorderable_list_item(&["a", "b", "c"], 2, 0),
            ["c", "a", "b"]
        );
        assert_eq!(move_reorderable_list_item(&["a", "b"], 5, 0), ["a", "b"]);
    }

    #[test]
    fn keyboard_targets_clamp_to_the_list() {
        assert_eq!(reorder_key(&Key::ArrowUp), Some(ReorderKey::Previous));
        assert_eq!(reorder_key(&Key::Enter), None);
        assert_eq!(reorder_key_target(ReorderKey::Previous, 0, 3), 0);
        assert_eq!(reorder_key_target(ReorderKey::Next, 2, 3), 2);
        assert_eq!(reorder_key_target(ReorderKey::Last, 0, 3), 2);
        assert_eq!(reorder_key_target(ReorderKey::First, 2, 3), 0);
    }

    #[test]
    fn pointer_index_counts_midpoints_above_the_pointer() {
        assert_eq!(reorderable_list_pointer_index(&[10.0, 30.0], 5.0, 1), 0);
        assert_eq!(reorderable_list_pointer_index(&[10.0, 30.0], 20.0, 0), 1);
        assert_eq!(
            reorderable_list_pointer_index(&[10.0, f64::NAN, 30.0], 40.0, 0),
            2
        );
        assert_eq!(reorderable_list_pointer_index(&[10.0], f64::NAN, 1), 1);
    }

    #[test]
    fn commit_rejects_orders_captured_before_membership_or_order_changes() {
        let initial = vec![
            ReorderableListItem::new("a", "Alpha"),
            ReorderableListItem::new("b", "Beta"),
            ReorderableListItem::new("c", "Gamma"),
        ];
        let initial_order = committed_ids(&initial);
        let moved = move_reorderable_list_item(&initial_order, 0, 2);
        let mut appended = initial.clone();
        appended.push(ReorderableListItem::new("d", "Delta"));
        let mut replaced = initial.clone();
        replaced[2] = ReorderableListItem::new("d", "Delta");

        for current in [
            appended,
            initial[..2].to_vec(),
            initial[1..].to_vec(),
            replaced,
            move_reorderable_list_item(&initial, 1, 2),
        ] {
            assert!(reorder_detail(moved.clone(), "a", 0, &initial_order, &current).is_none());
        }
    }

    #[test]
    fn commit_uses_current_content_when_item_identities_are_unchanged() {
        let initial = vec![
            ReorderableListItem::new("a", "Alpha"),
            ReorderableListItem::new("b", "Beta"),
        ];
        let initial_order = committed_ids(&initial);
        let mut updated = initial;
        updated[0].label = "Updated alpha".into();
        let detail = reorder_detail(
            vec!["b".into(), "a".into()],
            "a",
            0,
            &initial_order,
            &updated,
        )
        .expect("content updates preserve a valid reorder");

        assert_eq!(detail.items, vec![updated[1].clone(), updated[0].clone()]);
    }

    #[test]
    fn commit_rejects_a_disabled_grab_but_allows_other_disabled_items() {
        let mut items = vec![
            ReorderableListItem::new("a", "Alpha"),
            ReorderableListItem::new("b", "Beta"),
        ];
        let initial_order = committed_ids(&items);
        let moved = vec!["b".into(), "a".into()];
        items[0].disabled = true;

        assert!(reorder_detail(moved.clone(), "a", 0, &initial_order, &items).is_none());

        items[0].disabled = false;
        items[1].disabled = true;
        let detail = reorder_detail(moved, "a", 0, &initial_order, &items)
            .expect("another disabled item does not prevent this reorder");

        assert_eq!(detail.items, vec![items[1].clone(), items[0].clone()]);
    }
}
