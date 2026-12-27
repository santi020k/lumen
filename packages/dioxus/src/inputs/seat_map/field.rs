//! The map to choose from: a fieldset with one checkbox per seat.
//!
//! On web and desktop each seat is a native checkbox, and focus roves between them with Dioxus
//! element handles. Dioxus Native can't uncheck a checkbox, move the focus or report it, so there
//! each seat is an ARIA checkbox button, the first free seat keeps the focus and the arrow keys
//! move a drawn ring.

// cspell:words figcaption

use std::rc::Rc;

use dioxus::prelude::*;

use super::SeatMapChange;
use super::bridge::{Bridge, PageEvent, Requirement, use_bridge};
use super::layout::{SeatDirection, find_closest_seat, move_seat};
use super::model::{SeatToggle, SeatToggleResult, toggle_seat};
use super::plan::{
    NativeDot, Plan, PlanElements, RootAttributes, render_key, render_plan, render_summary,
    seat_style, use_plan_elements,
};
use super::view::{SeatMapText, SeatMapView, ViewSeat};
use crate::hooks::use_unique_id;
use crate::inputs::number_field_host::use_scripting;
use crate::inputs::radio_group::is_space;
use crate::overlay::focus_element;

/// A refusal belongs to the selection it was refused for, so any other selection shows its own
/// text again.
#[derive(Clone, PartialEq)]
struct Refusal {
    repeated: bool,
    summary: String,
}

/// What the handlers of the seats need from the latest render.
struct Session {
    /// The seat that a vertical move reached and the column where the move began, so it comes back
    /// to that column after a row without a seat there.
    course: Option<(String, f64)>,
    disabled: bool,
    focused: Option<String>,
    max: Option<usize>,
    native: bool,
    requirement: Requirement,
    tab_stop: Option<String>,
    text: Rc<SeatMapText>,
    view: Rc<SeatMapView>,
}

/// Where a key leads: `None` at an edge.
struct KeyMove {
    column: Option<f64>,
    seat: Option<String>,
}

/// One map's shared state. `Copy` and stable, so choosing one seat renders only the seats that
/// changed.
#[derive(Clone, Copy, PartialEq)]
pub(super) struct SeatSession {
    active: Signal<Option<String>>,
    bridge: Bridge,
    elements: PlanElements,
    on_choose: Callback<SeatMapChange, Vec<String>>,
    on_restore: Callback<(), Vec<String>>,
    refusal: Signal<Option<Refusal>>,
    ringed: Signal<bool>,
    state: CopyValue<Session>,
}

impl SeatSession {
    fn activate(mut self, id: &str) {
        if self.active.peek().as_deref() != Some(id) {
            self.active.set(Some(id.to_string()));
        }
    }

    fn set_ring(mut self, ringed: bool) {
        if *self.ringed.peek() != ringed {
            self.ringed.set(ringed);
        }
    }

    fn view(self) -> Rc<SeatMapView> {
        self.state.peek().view.clone()
    }

    fn toggle(self, selection: &[String], id: &str) -> SeatToggle {
        let state = self.state.peek();

        toggle_seat(&state.view.sections, selection, id, state.max)
    }

    /// Passes a press on, refused ones included, and returns the selection it left.
    fn report(mut self, toggle: SeatToggle) -> Vec<String> {
        let refusal = (toggle.result == SeatToggleResult::Full).then(|| {
            let summary = self.state.peek().text.describe_selection(&toggle.selection);
            let previous = self.refusal.peek();
            let repeated = previous
                .as_ref()
                .is_some_and(|previous| previous.summary == summary && !previous.repeated);

            Refusal { repeated, summary }
        });

        if *self.refusal.peek() != refusal {
            self.refusal.set(refusal);
        }

        self.on_choose.call(SeatMapChange {
            result: toggle.result,
            value: toggle.selection,
        })
    }

    fn choose(self, id: &str) {
        let view = self.view();

        self.report(self.toggle(&view.selected, id));
    }

    /// Follows a checkbox that the browser changed. Safari doesn't focus a pressed one.
    fn press(self, id: &str, checked: bool) {
        self.activate(id);

        if checked != self.view().selected.iter().any(|seat| seat == id) {
            self.choose(id);
        }
    }

    /// Takes over what a visitor changed in the server's markup, by the same rules as a press.
    fn adopt(self, early: Vec<(String, bool)>) {
        let view = self.view();
        let mut changes: Vec<(String, bool)> = early
            .into_iter()
            .filter(|(id, checked)| *checked != view.selected.contains(id))
            .collect();

        if changes.is_empty() {
            return;
        }

        // Seats that were unchecked make room for the new ones.
        changes.sort_by_key(|(_, checked)| *checked);

        let mut refused = false;
        let mut next = SeatToggle {
            result: SeatToggleResult::Unavailable,
            selection: view.selected.clone(),
        };

        for (id, _) in changes {
            next = self.toggle(&next.selection, &id);
            refused |= next.result == SeatToggleResult::Full;
        }

        if refused {
            next.result = SeatToggleResult::Full;
        }

        self.bridge.write_checks(&self.report(next));
    }

    /// Follows a form reset, after the browser went back to the checks of the first render. Like
    /// every reset, it doesn't count as a change.
    fn restore(mut self) {
        let selection = self.on_restore.call(());

        self.refusal.set(None);
        self.bridge.write_checks(&selection);
    }

    fn on_page_event(mut self, event: PageEvent) {
        match event {
            PageEvent::Away(id) => self.state.write().focused = Some(id),
            PageEvent::Early(early) => self.adopt(early),
            PageEvent::Reset => self.restore(),
        }
    }

    fn on_focus(mut self, id: &str) {
        {
            let mut state = self.state.write();

            if state.course.as_ref().is_some_and(|(seat, _)| seat != id) {
                state.course = None;
            }

            state.focused = Some(id.to_string());
        }

        self.activate(id);
    }

    fn on_blur(mut self, id: &str) {
        let mut state = self.state.write();

        if state.focused.as_deref() == Some(id) {
            state.focused = None;
        }

        if state.course.as_ref().is_some_and(|(seat, _)| seat == id) {
            state.course = None;
        }
    }

    /// Where a key leads from a seat, or `None` for a key that isn't the map's.
    fn resolve_key(self, key: &Key, id: &str) -> Option<KeyMove> {
        let direction = match key {
            Key::ArrowDown => SeatDirection::Down,
            Key::ArrowLeft => SeatDirection::Left,
            Key::ArrowRight => SeatDirection::Right,
            Key::ArrowUp => SeatDirection::Up,
            Key::Home | Key::End => {
                let view = self.view();
                let row = view
                    .groups
                    .iter()
                    .find(|group| group.seats.iter().any(|seat| seat.id == id))?;
                let mut free = row.seats.iter().filter(|seat| seat.is_free());
                let seat = if *key == Key::Home {
                    free.next()
                } else {
                    free.next_back()
                };

                return Some(KeyMove {
                    column: None,
                    seat: seat.map(|seat| seat.id.clone()),
                });
            }
            _ => return None,
        };
        let state = self.state.peek();
        let geometry = &state.view.geometry;
        let column = if matches!(direction, SeatDirection::Down | SeatDirection::Up) {
            let own = || geometry.seats.iter().find(|seat| seat.id == id);

            state
                .course
                .as_ref()
                .filter(|(seat, _)| seat == id)
                .map(|(_, column)| *column)
                .or_else(|| own().map(|seat| seat.x))
        } else {
            None
        };
        let free = state.view.free_seats();
        let seat = move_seat(geometry, id, direction, |seat| free.contains(seat), column);

        Some(KeyMove {
            column,
            seat: seat.map(str::to_string),
        })
    }

    fn on_key(self, event: &KeyboardEvent, id: &str) {
        let blocked = Modifiers::ALT | Modifiers::CONTROL | Modifiers::META | Modifiers::SHIFT;

        if !event.default_action_enabled()
            || event.is_composing()
            || event.modifiers().intersects(blocked)
        {
            return;
        }

        let Some(KeyMove { column, seat }) = self.resolve_key(&event.key(), id) else {
            return;
        };

        // Also at an edge, where the page would start to scroll under the focused seat.
        event.prevent_default();

        if let Some(seat) = seat {
            self.focus(&seat, column);
        }
    }

    fn focus(mut self, id: &str, column: Option<f64>) {
        let native = {
            let mut state = self.state.write();

            state.course = column.map(|column| (id.to_string(), column));

            // Dioxus Native reports no focus, so the ring stands for it.
            if state.native {
                state.focused = Some(id.to_string());
            }

            state.native
        };

        if native {
            self.set_ring(true);
        }

        self.activate(id);

        if let Some(node) = self.elements.seat(id) {
            spawn(async move {
                let _ = node.set_focus(true).await;
                // Focus alone leaves a seat cut off when part of it is already in view.
                let _ = node
                    .scroll_to_with_options(ScrollToOptions {
                        behavior: ScrollBehavior::Instant,
                        vertical: ScrollLogicalPosition::Nearest,
                        horizontal: ScrollLogicalPosition::Nearest,
                    })
                    .await;
            });
        }
    }

    /// Moves the focus away from a seat that can't keep it. Its closest free seat gets it, or else
    /// the plan.
    fn rescue(mut self, lost: &str) {
        let (next, native) = {
            let state = self.state.peek();
            let free = state.view.free_seats();
            let next = find_closest_seat(&state.view.geometry, lost, |id| free.contains(id))
                .map(str::to_string)
                .or_else(|| state.tab_stop.clone())
                .filter(|_| !state.disabled);

            (next, state.native)
        };

        if native {
            self.state.write().focused.clone_from(&next);
            self.active.set(next);

            return;
        }

        self.state.write().focused = None;

        if !self.bridge.focus(next.as_deref()) {
            let seat = next.and_then(|id| self.elements.seat(&id));

            focus_element(seat.or_else(|| self.elements.viewport()));
        }
    }

    /// The seat that keys act on in Dioxus Native, where the first free seat keeps the focus.
    fn native_seat(self, id: &str) -> String {
        self.state
            .peek()
            .tab_stop
            .clone()
            .unwrap_or_else(|| id.to_string())
    }

    fn on_native_click(mut self, id: &str) {
        {
            let mut state = self.state.write();

            state.course = None;
            state.focused = Some(id.to_string());
        }

        self.set_ring(false);
        self.activate(id);
        self.choose(id);
    }

    fn on_native_key_down(self, event: &KeyboardEvent, id: &str) {
        if event.key() == Key::Tab {
            // Tab moves on before it is released, so its key up reaches the next element.
            self.set_ring(false);
        } else {
            self.on_key(event, &self.native_seat(id));
        }
    }

    fn on_native_key_up(self, event: &KeyboardEvent, id: &str) {
        let key = event.key();

        if key == Key::Tab {
            self.set_ring(true);
        } else if (key == Key::Enter || is_space(&key)) && event.modifiers().is_empty() {
            self.choose(&self.native_seat(id));
        }
    }
}

/// Props for [`SeatMapField`].
#[derive(Props, Clone, PartialEq)]
pub(super) struct SeatMapFieldProps {
    disabled: bool,
    form: Option<String>,
    label: String,
    max: Option<usize>,
    name: Option<String>,
    on_choose: Callback<SeatMapChange, Vec<String>>,
    /// Returns to the selection a form reset asks for, and gives its ids.
    on_restore: Callback<(), Vec<String>>,
    required: bool,
    root: RootAttributes,
    show_summary: bool,
    text: Rc<SeatMapText>,
    view: Rc<SeatMapView>,
}

fn use_seat_session(props: &SeatMapFieldProps, native: bool) -> SeatSession {
    let mut session = SeatSession {
        active: use_signal(|| None),
        bridge: use_bridge(),
        elements: use_plan_elements(),
        on_choose: props.on_choose,
        on_restore: props.on_restore,
        refusal: use_signal(|| None),
        ringed: use_signal(|| false),
        state: use_hook(|| {
            CopyValue::new(Session {
                course: None,
                disabled: props.disabled,
                focused: None,
                max: props.max,
                native,
                requirement: None,
                tab_stop: None,
                text: props.text.clone(),
                view: props.view.clone(),
            })
        }),
    };
    let view = &props.view;
    let tab_stop = session
        .active
        .read()
        .clone()
        .filter(|active| view.is_free(active))
        .or_else(|| view.selected.first().cloned())
        .or_else(|| view.first_free().map(str::to_string));
    let requirement = view
        .first_free()
        .filter(|_| props.required && view.selected.is_empty())
        .map(|id| (id.to_string(), props.text.required.to_string()));
    let mut state = session.state.write();

    state.disabled = props.disabled;
    state.max = props.max;
    state.native = native;
    state.requirement = requirement;
    state.tab_stop = tab_stop;
    state.text = props.text.clone();
    state.view = props.view.clone();
    drop(state);

    session
}

/// What only a live page needs: the script for forms and the rescue of a lost focus.
fn use_live_page(session: SeatSession, id: Option<&str>) {
    let id = id.map(str::to_string);
    let bridge = session.bridge;
    let on_event = use_callback(move |event| session.on_page_event(event));
    let (requirement, lost) = {
        let state = session.state.peek();
        let lost = state
            .focused
            .clone()
            .filter(|id| state.disabled || !state.view.is_free(id));

        (state.requirement.clone(), lost)
    };

    use_effect(use_reactive((&id,), move |(id,)| {
        if let Some(id) = id {
            bridge.start(id, on_event);
            // The effect below can run before this one.
            bridge.require(&session.state.peek().requirement);
        }
    }));

    use_effect(use_reactive((&requirement,), move |(requirement,)| {
        bridge.require(&requirement);
    }));

    use_effect(use_reactive((&lost,), move |(lost,)| {
        if let Some(lost) = lost {
            session.rescue(&lost);
        }
    }));
}

/// The fieldset with the seats, the key and the summary.
#[component]
pub(super) fn SeatMapField(props: SeatMapFieldProps) -> Element {
    let scripting = use_scripting();
    let native = scripting == Some(false);
    // False for the server render: without script every seat stays a tab stop.
    let mut enhanced = use_signal(|| false);
    let id = use_unique_id();
    let session = use_seat_session(&props, native);
    // The script finds its map by this attribute, which stays empty in the server's markup.
    let script_id = (scripting == Some(true)).then_some(id);

    use_effect(move || enhanced.set(true));
    use_live_page(session, script_id.as_deref());

    let SeatMapFieldProps {
        disabled,
        form,
        label,
        max,
        name,
        required,
        root,
        show_summary,
        text,
        view,
        ..
    } = props;
    let tab_stop = if native {
        view.first_free().map(str::to_string)
    } else {
        session.state.peek().tab_stop.clone()
    };
    let ring = (native && *session.ringed.read())
        .then(|| session.state.peek().tab_stop.clone())
        .flatten();
    let refusal = session.refusal.read().clone();
    let summary = match refusal.filter(|refusal| refusal.summary == view.summary) {
        // A live region stays silent when its text doesn't change, so a second refusal differs by a
        // space.
        Some(refusal) => {
            let space = if refusal.repeated { "\u{a0}" } else { "" };

            format!("{}{space}", text.describe_full(max.unwrap_or_default()))
        }
        None => view.summary.clone(),
    };
    let submitted = name.clone().filter(|_| native && !disabled);
    let is_enhanced = enhanced();
    let plan = Plan {
        elements: session.elements,
        label: &label,
        layout: root.layout,
        native,
        view: &view,
    };
    let seats = render_plan(&plan, |seat| {
        let id = seat.id.as_str();
        let tab_index = is_enhanced.then(|| {
            if tab_stop.as_deref() == Some(id) {
                "0"
            } else {
                "-1"
            }
        });

        if native {
            rsx! {
                NativeSeat {
                    key: "{id}",
                    disabled: disabled || !seat.is_free(),
                    ringed: ring.as_deref() == Some(id),
                    seat: seat.clone(),
                    session,
                    tab_index,
                }
            }
        } else {
            rsx! {
                SeatCheckbox {
                    key: "{id}",
                    form: form.clone(),
                    name: name.clone(),
                    seat: seat.clone(),
                    session,
                    tab_index,
                }
            }
        }
    });

    rsx! {
        fieldset {
            class: root.class,
            "data-full-label": &*text.full,
            "data-layout": root.layout,
            "data-max": max.map(|max| max.to_string()),
            "data-none-label": &*text.none,
            "data-required": required.then_some(""),
            "data-required-label": &*text.required,
            "data-selected-label": &*text.selected,
            "data-size": root.size,
            "data-slot": "seat-map",
            "data-ui-owner": "dioxus",
            "data-ui-seat-map": script_id.unwrap_or_default(),
            disabled,
            form: form.clone(),
            ..root.attributes,
            legend { class: "ui-seat-map__legend", "{label}" }
            {seats}
            {render_key(&view.key, native)}
            {render_summary(&summary, show_summary)}
            if let Some(name) = submitted {
                for id in &view.selected {
                    input { key: "{id}", form: form.clone(), name: "{name}", r#type: "hidden", value: "{id}" }
                }
            }
        }
    }
}

/// One seat on web, desktop and the server: a native checkbox that submits with its form.
#[component]
fn SeatCheckbox(
    seat: ViewSeat,
    session: SeatSession,
    form: Option<String>,
    name: Option<String>,
    tab_index: Option<&'static str>,
) -> Element {
    // Each seat is keyed by its id, so a component never gets another one.
    let id = use_hook(|| CopyValue::new(seat.id.clone()));
    // What the checkbox shows after a press, until the selection answers. Rendering it first makes
    // the answer a change that Dioxus writes, also when the press was refused.
    let mut pressed = use_signal(|| None::<bool>);

    use_drop(move || session.elements.unmount_seat(&id.peek()));

    let checked = pressed().unwrap_or(seat.checked);

    rsx! {
        label {
            class: "ui-seat-map__seat",
            "data-accessible": seat.accessible.then_some(""),
            "data-seat": "{seat.id}",
            "data-status": seat.status.as_str(),
            "data-tier-tone": seat.tone,
            style: seat_style(&seat, false),
            input {
                aria_label: "{seat.name}",
                checked,
                class: "ui-seat-map__input",
                disabled: !seat.is_free(),
                form,
                name,
                tabindex: tab_index,
                r#type: "checkbox",
                value: "{seat.id}",
                onblur: move |_| session.on_blur(&id.peek()),
                onfocus: move |_| session.on_focus(&id.peek()),
                oninput: move |event| {
                    let checked = event.checked();

                    pressed.set(Some(checked));
                    spawn(async move { pressed.set(None) });
                    session.press(&id.peek(), checked);
                },
                onkeydown: move |event| session.on_key(&event, &id.peek()),
                onmounted: move |event| session.elements.mount_seat(id.peek().clone(), event.data()),
            }
            span { aria_hidden: "true", class: "ui-seat-map__dot" }
        }
    }
}

/// One seat on Dioxus Native: an ARIA checkbox over a dot that is drawn with inline styles.
#[component]
fn NativeSeat(
    seat: ViewSeat,
    session: SeatSession,
    disabled: bool,
    ringed: bool,
    tab_index: Option<&'static str>,
) -> Element {
    let id = use_hook(|| CopyValue::new(seat.id.clone()));
    let dot = NativeDot {
        checked: seat.checked,
        status: seat.status,
        tone: seat.tone,
        ringed,
    };

    rsx! {
        span {
            class: "ui-seat-map__seat",
            "data-accessible": seat.accessible.then_some(""),
            "data-seat": "{seat.id}",
            "data-status": seat.status.as_str(),
            "data-tier-tone": seat.tone,
            style: seat_style(&seat, true),
            button {
                aria_checked: if seat.checked { "true" } else { "false" },
                aria_label: "{seat.name}",
                class: "ui-seat-map__input",
                "data-ui-dioxus-native": "true",
                disabled,
                role: "checkbox",
                tabindex: tab_index,
                r#type: "button",
                onclick: move |_| session.on_native_click(&id.peek()),
                onkeydown: move |event| session.on_native_key_down(&event, &id.peek()),
                onkeyup: move |event| session.on_native_key_up(&event, &id.peek()),
            }
            {dot.render()}
        }
    }
}

/// A picture of how full a place is, without inputs.
#[component]
pub(super) fn SeatMapPicture(
    view: Rc<SeatMapView>,
    label: String,
    root: RootAttributes,
    show_summary: bool,
) -> Element {
    let native = use_scripting() == Some(false);
    let elements = use_plan_elements();
    let plan = Plan {
        elements,
        label: &label,
        layout: root.layout,
        native,
        view: &view,
    };
    let seats = render_plan(&plan, |seat| {
        let dot = NativeDot {
            checked: false,
            status: seat.status,
            tone: seat.tone,
            ringed: false,
        };

        rsx! {
            span {
                key: "{seat.id}",
                class: "ui-seat-map__seat",
                "data-accessible": seat.accessible.then_some(""),
                "data-seat": "{seat.id}",
                "data-status": seat.status.as_str(),
                "data-tier-tone": seat.tone,
                style: seat_style(seat, native),
                if native {
                    {dot.render()}
                } else {
                    span { aria_hidden: "true", class: "ui-seat-map__dot" }
                }
            }
        }
    });

    rsx! {
        figure {
            class: root.class,
            "data-layout": root.layout,
            "data-readonly": "",
            "data-size": root.size,
            "data-slot": "seat-map",
            ..root.attributes,
            figcaption { class: "ui-seat-map__legend", "{label}" }
            {seats}
            {render_key(&view.key, native)}
            {render_summary(&view.summary, show_summary)}
        }
    }
}
