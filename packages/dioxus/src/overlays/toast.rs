//! Toasts: the static `Toast` and `ToastViewport`, and `ToastProvider` with [`use_toast`].

// cspell:words onfocusin onfocusout

use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;

use dioxus::core::Task;
use dioxus::prelude::*;

use super::shared::surface;
use crate::class::{Glass, compose};
use crate::overlay::is_escape;
use crate::time::sleep;

/// Tone of a [`Toast`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ToastVariant {
    /// Neutral information.
    #[default]
    Default,
    /// Positive outcome.
    Success,
    /// Needs attention.
    Warning,
    /// Error or failure. Announced assertively as an `alert`.
    Destructive,
}

impl ToastVariant {
    /// The class suffix and `data-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Success => "success",
            Self::Warning => "warning",
            Self::Destructive => "destructive",
        }
    }

    fn class(self) -> Option<String> {
        (self != Self::Default).then(|| format!("ui-toast--{}", self.as_str()))
    }

    fn live(self) -> &'static str {
        if self == Self::Destructive {
            "assertive"
        } else {
            "polite"
        }
    }

    fn role(self) -> &'static str {
        if self == Self::Destructive {
            "alert"
        } else {
            "status"
        }
    }
}

/// Corner or edge of the viewport where toasts stack.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum ToastPlacement {
    /// Bottom edge, centered.
    BottomCenter,
    /// Bottom-left corner.
    BottomLeft,
    /// Bottom-right corner.
    #[default]
    BottomRight,
    /// Top edge, centered.
    TopCenter,
    /// Top-left corner.
    TopLeft,
    /// Top-right corner.
    TopRight,
}

impl ToastPlacement {
    /// The `data-placement` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::BottomCenter => "bottom-center",
            Self::BottomLeft => "bottom-left",
            Self::BottomRight => "bottom-right",
            Self::TopCenter => "top-center",
            Self::TopLeft => "top-left",
            Self::TopRight => "top-right",
        }
    }
}

/// Props for [`Toast`].
#[derive(Props, Clone, PartialEq)]
pub struct ToastProps {
    /// Tone.
    #[props(default)]
    pub variant: ToastVariant,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Overrides the role: `alert` for destructive toasts, otherwise `status`.
    #[props(into)]
    pub role: Option<String>,
    /// Overrides the live-region politeness: `assertive` for destructive toasts, otherwise
    /// `polite`.
    #[props(into)]
    pub aria_live: Option<String>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<aside>` or global attribute.
    #[props(extends = GlobalAttributes, extends = aside)]
    pub attributes: Vec<Attribute>,
    /// Toast content, usually a `strong` title and a short paragraph.
    pub children: Element,
}

/// A static notification surface. For timed toasts, use [`ToastProvider`] and [`use_toast`].
#[component]
pub fn Toast(props: ToastProps) -> Element {
    let variant = props.variant.class();
    let glass = props.glass.class("ui-toast");
    let class = compose([
        Some("ui-toast"),
        variant.as_deref(),
        glass.as_deref(),
        props.class.as_deref(),
    ]);
    let aria_live = props
        .aria_live
        .unwrap_or_else(|| props.variant.live().to_string());
    let role = props
        .role
        .unwrap_or_else(|| props.variant.role().to_string());

    rsx! {
        aside {
            aria_live,
            class,
            "data-surface": surface(props.glass),
            "data-ui-toast": "true",
            "data-variant": props.variant.as_str(),
            role,
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`ToastViewport`].
#[derive(Props, Clone, PartialEq)]
pub struct ToastViewportProps {
    /// Where the stack sits.
    #[props(default)]
    pub placement: ToastPlacement,
    /// The most toasts the stack shows. Defaults to 3.
    #[props(default = 3)]
    pub max_count: usize,
    /// Accessible name. Defaults to "Notifications".
    #[props(default = "Notifications".to_string(), into)]
    pub aria_label: String,
    /// Live-region politeness. Defaults to `polite`.
    #[props(default = "polite".to_string(), into)]
    pub aria_live: String,
    /// Whether the region is read as a whole. Defaults to `false`.
    #[props(default = "false".to_string(), into)]
    pub aria_atomic: String,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// [`Toast`]s.
    pub children: Element,
}

/// A fixed live region that stacks static [`Toast`]s. [`ToastProvider`] renders its own.
#[component]
pub fn ToastViewport(props: ToastViewportProps) -> Element {
    let class = compose([Some("ui-tvp"), props.class.as_deref()]);

    rsx! {
        div {
            aria_atomic: props.aria_atomic,
            aria_label: props.aria_label,
            aria_live: props.aria_live,
            class,
            "data-placement": props.placement.as_str(),
            "data-ui-toast-viewport": "true",
            "data-ui-toast-max": "{props.max_count}",
            role: "region",
            ..props.attributes,
            {props.children}
        }
    }
}

const TOAST_DURATION: Duration = Duration::from_millis(5000);
const TOAST_MAX: usize = 5;
const TOAST_CLOSE_DELAY: Duration = Duration::from_millis(240);
const TOAST_TICK: Duration = Duration::from_millis(100);

static NEXT_TOAST_ID: AtomicUsize = AtomicUsize::new(0);

/// An action button inside a toast.
#[derive(Clone, PartialEq)]
pub struct ToastAction {
    /// Button label.
    pub label: String,
    /// Called with the toast id before the toast is dismissed.
    pub on_click: Option<EventHandler<String>>,
}

impl ToastAction {
    /// An action with a label and a click handler. Call it inside a component or event handler.
    pub fn new(label: impl Into<String>, on_click: impl FnMut(String) + 'static) -> Self {
        Self {
            label: label.into(),
            on_click: Some(EventHandler::new(on_click)),
        }
    }
}

/// What to show in a toast, passed to [`ToastApi::create`] and [`ToastApi::update`].
#[derive(Clone, Default, PartialEq)]
pub struct ToastDetail {
    /// Heading. Defaults to "Notification".
    pub title: Option<String>,
    /// Supporting text.
    pub description: Option<String>,
    /// Tone. Defaults to [`ToastVariant::Default`].
    pub variant: Option<ToastVariant>,
    /// Time before the toast dismisses itself. Defaults to 5 seconds; `Duration::ZERO` or
    /// `Duration::MAX` keeps it until dismissed.
    pub duration: Option<Duration>,
    /// A stable id, so a later create or update replaces the same toast.
    pub id: Option<String>,
    /// The most open toasts in this toast's stack.
    pub max: Option<usize>,
    /// Stack placement. Defaults to the provider placement.
    pub placement: Option<ToastPlacement>,
    /// An action button.
    pub action: Option<ToastAction>,
}

impl ToastDetail {
    /// A toast with a title.
    pub fn new(title: impl Into<String>) -> Self {
        Self {
            title: Some(title.into()),
            ..Self::default()
        }
    }

    /// Sets the supporting text.
    #[must_use]
    pub fn with_description(mut self, description: impl Into<String>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// Sets the tone.
    #[must_use]
    pub fn with_variant(mut self, variant: ToastVariant) -> Self {
        self.variant = Some(variant);
        self
    }

    /// Sets the time before the toast dismisses itself.
    #[must_use]
    pub fn with_duration(mut self, duration: Duration) -> Self {
        self.duration = Some(duration);
        self
    }

    /// Sets the stack placement.
    #[must_use]
    pub fn with_placement(mut self, placement: ToastPlacement) -> Self {
        self.placement = Some(placement);
        self
    }

    /// Sets the action button.
    #[must_use]
    pub fn with_action(mut self, action: ToastAction) -> Self {
        self.action = Some(action);
        self
    }

    /// Sets a stable id.
    #[must_use]
    pub fn with_id(mut self, id: impl Into<String>) -> Self {
        self.id = Some(id.into());
        self
    }
}

/// A toast held by a [`ToastProvider`].
#[derive(Clone, PartialEq)]
pub struct ToastRecord {
    /// Element id, `ui-toast-N` unless the detail set one.
    pub id: String,
    /// Heading.
    pub title: String,
    /// Supporting text.
    pub description: Option<String>,
    /// Tone.
    pub variant: ToastVariant,
    /// Time before the toast dismisses itself.
    pub duration: Option<Duration>,
    /// Stack placement.
    pub placement: ToastPlacement,
    /// False while the toast plays its exit before removal.
    pub open: bool,
    /// The most open toasts in this toast's stack.
    pub max: Option<usize>,
    /// Action button.
    pub action: Option<ToastAction>,
}

fn create_toast_record(detail: ToastDetail, placement: ToastPlacement) -> ToastRecord {
    let id = detail
        .id
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| format!("ui-toast-{}", NEXT_TOAST_ID.fetch_add(1, Ordering::Relaxed)));

    ToastRecord {
        id,
        title: detail.title.unwrap_or_else(|| "Notification".to_string()),
        description: detail.description,
        variant: detail.variant.unwrap_or_default(),
        duration: detail.duration,
        placement: detail.placement.unwrap_or(placement),
        open: true,
        max: detail.max,
        action: detail.action,
    }
}

/// Closes the oldest open toasts of a placement beyond `max`, like `limitToastPlacement`.
fn limit_toast_placement(toasts: &mut [ToastRecord], placement: ToastPlacement, max: usize) {
    let open = toasts
        .iter()
        .filter(|toast| toast.open && toast.placement == placement)
        .count();
    let mut excess = open.saturating_sub(max);

    for toast in toasts.iter_mut() {
        if excess == 0 {
            break;
        }

        if toast.open && toast.placement == placement {
            toast.open = false;
            excess -= 1;
        }
    }
}

fn apply_create(toasts: &mut Vec<ToastRecord>, record: ToastRecord, max: usize) {
    let placement = record.placement;
    toasts.retain(|toast| toast.id != record.id);
    toasts.push(record);
    limit_toast_placement(toasts, placement, max);
}

fn apply_dismiss(toasts: &mut [ToastRecord], id: Option<&str>) {
    let target = match id {
        Some(id) => Some(id.to_string()),
        None => toasts
            .iter()
            .rev()
            .find(|toast| toast.open)
            .map(|toast| toast.id.clone()),
    };

    if let Some(target) = target {
        for toast in toasts.iter_mut().filter(|toast| toast.id == target) {
            toast.open = false;
        }
    }
}

fn apply_update(toasts: &mut Vec<ToastRecord>, id: &str, detail: ToastDetail, max: usize) {
    let Some(index) = toasts.iter().position(|toast| toast.id == id) else {
        return;
    };
    let current = toasts[index].clone();
    let record = ToastRecord {
        id: id.to_string(),
        title: detail.title.unwrap_or(current.title),
        description: detail.description.or(current.description),
        variant: detail.variant.unwrap_or(current.variant),
        duration: detail.duration.or(current.duration),
        placement: detail.placement.unwrap_or(current.placement),
        open: true,
        max: detail.max.or(current.max),
        action: detail.action.or(current.action),
    };
    let limit = record.max.unwrap_or(max);
    let placement = record.placement;

    if !current.open || placement != current.placement {
        toasts.remove(index);
        toasts.push(record);
    } else {
        toasts[index] = record;
    }

    limit_toast_placement(toasts, placement, limit);
}

/// Creates, updates, and dismisses the toasts of the nearest [`ToastProvider`].
///
/// It is `Copy`, so event handlers can capture it.
#[derive(Clone, Copy)]
pub struct ToastApi {
    toasts: Signal<Vec<ToastRecord>>,
    placement: CopyValue<ToastPlacement>,
    max_count: CopyValue<usize>,
}

impl ToastApi {
    /// Shows a toast and returns its id. Creating a toast with an existing id replaces it.
    pub fn create(&self, detail: ToastDetail) -> String {
        let max = detail.max.unwrap_or(*self.max_count.peek());
        let record = create_toast_record(detail, *self.placement.peek());
        let id = record.id.clone();
        let mut toasts = self.toasts;
        apply_create(&mut toasts.write(), record, max);
        id
    }

    /// Starts closing a toast, or the newest open toast when `id` is `None`.
    pub fn dismiss(&self, id: Option<&str>) {
        let mut toasts = self.toasts;
        apply_dismiss(&mut toasts.write(), id);
    }

    /// Changes a toast and reopens it if it was closing.
    pub fn update(&self, id: &str, detail: ToastDetail) {
        let max = *self.max_count.peek();
        let mut toasts = self.toasts;
        apply_update(&mut toasts.write(), id, detail, max);
    }

    /// The current toasts, oldest first. Reading subscribes the component.
    pub fn toasts(&self) -> Vec<ToastRecord> {
        self.toasts.read().clone()
    }

    fn remove(&self, id: &str) {
        let mut toasts = self.toasts;
        toasts.write().retain(|toast| toast.id != id);
    }
}

/// The toast API of the nearest [`ToastProvider`].
///
/// # Panics
///
/// Panics when no `ToastProvider` wraps the calling component.
pub fn use_toast() -> ToastApi {
    try_use_context::<ToastApi>()
        .unwrap_or_else(|| panic!("use_toast must be used inside a ToastProvider."))
}

/// Props for [`ToastProvider`].
#[derive(Props, Clone, PartialEq)]
pub struct ToastProviderProps {
    /// The most open toasts per stack. Defaults to 5.
    #[props(default = TOAST_MAX)]
    pub max_count: usize,
    /// Default stack placement.
    #[props(default)]
    pub placement: ToastPlacement,
    /// The app. Components inside can call [`use_toast`].
    pub children: Element,
}

/// Provides [`use_toast`] to its children and renders one live region per stack placement.
///
/// Toasts dismiss themselves after their duration, pause while hovered or focused (web and
/// desktop), and close on Escape or their dismiss button.
#[component]
pub fn ToastProvider(props: ToastProviderProps) -> Element {
    let api = use_context_provider(|| ToastApi {
        toasts: Signal::new(Vec::new()),
        placement: CopyValue::new(props.placement),
        max_count: CopyValue::new(props.max_count),
    });
    let (mut placement, mut max_count) = (api.placement, api.max_count);
    placement.set(props.placement);
    max_count.set(props.max_count);

    let toasts = api.toasts.read().clone();
    let mut placements = vec![props.placement];

    for toast in &toasts {
        if !placements.contains(&toast.placement) {
            placements.push(toast.placement);
        }
    }

    let max = props.max_count;

    rsx! {
        {props.children}
        for stack in placements {
            div {
                key: "{stack.as_str()}",
                aria_atomic: "false",
                aria_label: "Notifications",
                aria_live: "polite",
                class: "ui-tvp",
                "data-placement": stack.as_str(),
                "data-ui-toast-viewport": "true",
                "data-ui-toast-max": "{max}",
                role: "region",
                for toast in toasts.iter().filter(|toast| toast.placement == stack).cloned() {
                    ToastItem { key: "{toast.id}", record: toast }
                }
            }
        }
    }
}

const PAUSE_HOVER: u8 = 1;
const PAUSE_FOCUS: u8 = 2;

/// Timer state of one provider toast. Time is counted in short ticks, so pausing keeps the
/// remaining duration without a wall clock (which the web target lacks).
#[derive(Clone, Copy)]
struct ToastTimer {
    remaining: CopyValue<Duration>,
    paused: CopyValue<u8>,
    task: CopyValue<Option<Task>>,
}

impl ToastTimer {
    fn clear(self) {
        let mut task = self.task;

        if let Some(task) = task.write().take() {
            task.cancel();
        }
    }

    fn start(self, api: ToastApi, id: String) {
        self.clear();
        let remaining = *self.remaining.peek();

        if remaining.is_zero() || remaining == Duration::MAX || *self.paused.peek() != 0 {
            return;
        }

        let mut left = self.remaining;
        let task = spawn(async move {
            loop {
                let current = *left.peek();
                let step = current.min(TOAST_TICK);
                sleep(step).await;
                let next = current.saturating_sub(step);
                left.set(next);

                if next.is_zero() {
                    api.dismiss(Some(&id));
                    break;
                }
            }
        });
        let mut slot = self.task;
        slot.set(Some(task));
    }

    fn pause(self, reason: u8) {
        let mut paused = self.paused;
        let current = *paused.peek();
        paused.set(current | reason);
        self.clear();
    }

    fn resume(self, reason: u8, api: ToastApi, id: String) {
        let mut paused = self.paused;
        let current = *paused.peek();

        if current & reason == 0 {
            return;
        }

        paused.set(current & !reason);

        if current & !reason == 0 {
            self.start(api, id);
        }
    }
}

#[component]
fn ToastItem(record: ToastRecord) -> Element {
    let api = use_toast();
    let timer = use_hook(|| ToastTimer {
        remaining: CopyValue::new(TOAST_DURATION),
        paused: CopyValue::new(0),
        task: CopyValue::new(None),
    });
    let id = record.id.clone();

    use_effect(use_reactive(
        (&record.open, &record.duration, &id),
        move |(open, duration, id)| {
            timer.clear();
            let mut remaining = timer.remaining;
            remaining.set(duration.unwrap_or(TOAST_DURATION));

            if open {
                timer.start(api, id);
            } else {
                let task = spawn(async move {
                    sleep(TOAST_CLOSE_DELAY).await;
                    api.remove(&id);
                });
                let mut slot = timer.task;
                slot.set(Some(task));
            }
        },
    ));

    let variant = record.variant;
    let class = compose([Some("ui-toast"), variant.class().as_deref()]);
    let description = record.description.clone().unwrap_or_default();
    let (leave_id, blur_id, key_id, action_id, dismiss_id) =
        (id.clone(), id.clone(), id.clone(), id.clone(), id.clone());
    let action = record
        .action
        .clone()
        .filter(|action| !action.label.is_empty());

    rsx! {
        aside {
            aria_live: variant.live(),
            class,
            "data-description": description.clone(),
            "data-state": if record.open { "open" } else { "closed" },
            "data-title": record.title.clone(),
            "data-ui-toast": "true",
            "data-variant": variant.as_str(),
            id: id.clone(),
            role: variant.role(),
            onmouseenter: move |_| timer.pause(PAUSE_HOVER),
            onmouseleave: move |_| timer.resume(PAUSE_HOVER, api, leave_id.clone()),
            onfocusin: move |_| timer.pause(PAUSE_FOCUS),
            onfocusout: move |_| timer.resume(PAUSE_FOCUS, api, blur_id.clone()),
            onkeydown: move |event| {
                if !event.default_action_enabled() || !is_escape(&event) {
                    return;
                }

                event.prevent_default();
                api.dismiss(Some(&key_id));
            },
            div { class: "ui-toast__body",
                strong { {record.title.clone()} }
                if !description.is_empty() {
                    p { {description.clone()} }
                }
            }
            if let Some(action) = action {
                button {
                    class: "ui-button ui-button--secondary ui-button--sm ui-toast__action",
                    r#type: "button",
                    onclick: move |_| {
                        if let Some(handler) = action.on_click {
                            handler.call(action_id.clone());
                        }

                        api.dismiss(Some(&action_id));
                    },
                    {action.label.clone()}
                }
            }
            button {
                aria_label: "Dismiss notification",
                class: "ui-toast__dismiss",
                r#type: "button",
                onclick: move |_| api.dismiss(Some(&dismiss_id)),
                "Dismiss"
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::{
        ToastDetail, ToastPlacement, ToastRecord, ToastVariant, apply_create, apply_dismiss,
        apply_update, create_toast_record, limit_toast_placement,
    };

    fn record(id: &str, placement: ToastPlacement) -> ToastRecord {
        create_toast_record(
            ToastDetail::new(id).with_id(id).with_placement(placement),
            placement,
        )
    }

    fn open_ids(toasts: &[ToastRecord]) -> Vec<&str> {
        toasts
            .iter()
            .filter(|toast| toast.open)
            .map(|toast| toast.id.as_str())
            .collect()
    }

    #[test]
    fn records_take_defaults() {
        let toast = create_toast_record(ToastDetail::default(), ToastPlacement::TopLeft);
        assert!(toast.id.starts_with("ui-toast-"));
        assert_eq!(toast.title, "Notification");
        assert_eq!(toast.variant, ToastVariant::Default);
        assert_eq!(toast.placement, ToastPlacement::TopLeft);
        assert!(toast.open);
        let empty_id =
            create_toast_record(ToastDetail::default().with_id(""), ToastPlacement::TopLeft);
        assert!(empty_id.id.starts_with("ui-toast-"));
    }

    #[test]
    fn stacks_close_the_oldest_beyond_the_limit() {
        let mut toasts = Vec::new();
        for id in ["a", "b", "c"] {
            apply_create(&mut toasts, record(id, ToastPlacement::BottomRight), 2);
        }
        apply_create(&mut toasts, record("top", ToastPlacement::TopLeft), 2);
        assert_eq!(open_ids(&toasts), vec!["b", "c", "top"]);

        limit_toast_placement(&mut toasts, ToastPlacement::BottomRight, 0);
        assert_eq!(open_ids(&toasts), vec!["top"]);
    }

    #[test]
    fn creating_an_existing_id_replaces_it() {
        let mut toasts = Vec::new();
        apply_create(&mut toasts, record("a", ToastPlacement::BottomRight), 5);
        apply_create(&mut toasts, record("b", ToastPlacement::BottomRight), 5);
        apply_create(&mut toasts, record("a", ToastPlacement::BottomRight), 5);
        let ids: Vec<&str> = toasts.iter().map(|toast| toast.id.as_str()).collect();
        assert_eq!(ids, vec!["b", "a"]);
    }

    #[test]
    fn dismiss_targets_an_id_or_the_newest_open_toast() {
        let mut toasts = Vec::new();
        for id in ["a", "b", "c"] {
            apply_create(&mut toasts, record(id, ToastPlacement::BottomRight), 5);
        }
        apply_dismiss(&mut toasts, Some("a"));
        apply_dismiss(&mut toasts, None);
        assert_eq!(open_ids(&toasts), vec!["b"]);
        apply_dismiss(&mut toasts, Some("missing"));
        assert_eq!(open_ids(&toasts), vec!["b"]);
    }

    #[test]
    fn update_reopens_and_moves_closed_toasts() {
        let mut toasts = Vec::new();
        for id in ["a", "b"] {
            apply_create(&mut toasts, record(id, ToastPlacement::BottomRight), 5);
        }
        apply_dismiss(&mut toasts, Some("a"));
        apply_update(
            &mut toasts,
            "a",
            ToastDetail::default()
                .with_description("Retried")
                .with_duration(Duration::ZERO),
            5,
        );
        let ids: Vec<&str> = toasts.iter().map(|toast| toast.id.as_str()).collect();
        assert_eq!(ids, vec!["b", "a"]);
        assert!(toasts[1].open);
        assert_eq!(toasts[1].title, "a");
        assert_eq!(toasts[1].description.as_deref(), Some("Retried"));
        assert_eq!(toasts[1].duration, Some(Duration::ZERO));

        apply_update(&mut toasts, "b", ToastDetail::new("Saved"), 5);
        assert_eq!(toasts[0].title, "Saved");
        apply_update(&mut toasts, "missing", ToastDetail::new("x"), 5);
        assert_eq!(toasts.len(), 2);
    }
}
