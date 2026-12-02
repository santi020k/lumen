//! `Timer`: a live countdown or elapsed time that ticks each second without announcing every tick.

mod model;

pub use model::*;

use std::time::Duration;

use dioxus::prelude::*;

use crate::class::compose;

/// The ECMAScript `Date` range: 100,000,000 days either side of the epoch.
const MAX_EPOCH_MS: i64 = 8_640_000_000_000_000;

/// An instant a [`Timer`] counts to or from.
#[derive(Clone, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum TimerInstant {
    /// ISO 8601 text (`2026-12-01`, or a date-time with `Z` or an offset) or integer epoch
    /// milliseconds as text. Offset-less date-times are rejected because they resolve to
    /// different instants on different machines.
    Text(String),
    /// Epoch milliseconds.
    Millis(i64),
}

impl TimerInstant {
    /// Epoch milliseconds, or `None` when the instant is invalid or out of range.
    pub fn to_millis(&self) -> Option<i64> {
        match self {
            Self::Text(text) => parse_timer_instant(text),
            Self::Millis(millis) => {
                Some(*millis).filter(|ms| (-MAX_EPOCH_MS..=MAX_EPOCH_MS).contains(ms))
            }
        }
    }
}

impl Default for TimerInstant {
    /// No instant: an empty text that renders the invalid placeholder.
    fn default() -> Self {
        Self::Text(String::new())
    }
}

impl From<&str> for TimerInstant {
    fn from(value: &str) -> Self {
        Self::Text(value.to_string())
    }
}

impl From<String> for TimerInstant {
    fn from(value: String) -> Self {
        Self::Text(value)
    }
}

impl From<i64> for TimerInstant {
    fn from(value: i64) -> Self {
        Self::Millis(value)
    }
}

impl From<std::time::SystemTime> for TimerInstant {
    fn from(value: std::time::SystemTime) -> Self {
        let millis = match value.duration_since(std::time::UNIX_EPOCH) {
            Ok(after) => i64::try_from(after.as_millis()).unwrap_or(i64::MAX),
            Err(before) => i64::try_from(before.duration().as_millis()).map_or(i64::MIN, |ms| -ms),
        };

        Self::Millis(millis)
    }
}

/// The current time in epoch milliseconds, read synchronously where the platform allows it.
#[cfg_attr(
    not(target_family = "wasm"),
    allow(
        clippy::unnecessary_wraps,
        reason = "the web build has no synchronous clock"
    )
)]
fn now_sync() -> Option<i64> {
    #[cfg(not(target_family = "wasm"))]
    {
        Some(
            TimerInstant::from(std::time::SystemTime::now())
                .to_millis()
                .unwrap_or(0),
        )
    }

    #[cfg(target_family = "wasm")]
    {
        None
    }
}

/// The current time in epoch milliseconds. The browser has no synchronous clock without
/// JavaScript bindings, so the web renderer asks `Date.now()` through `document::eval`.
#[cfg_attr(
    not(target_family = "wasm"),
    allow(clippy::unused_async, reason = "only the web build awaits the clock")
)]
async fn now_async() -> Option<i64> {
    #[cfg(not(target_family = "wasm"))]
    {
        now_sync()
    }

    #[cfg(target_family = "wasm")]
    {
        let value = document::eval("return Date.now()").await.ok()?;

        value.as_f64().and_then(|ms| {
            if ms.is_finite() {
                format!("{ms:.0}").parse::<i64>().ok()
            } else {
                None
            }
        })
    }
}

/// Props for [`Timer`].
#[derive(Props, Clone, PartialEq)]
pub struct TimerProps {
    /// Countdown (default) or elapsed time.
    #[props(default)]
    pub mode: TimerMode,
    /// Countdown target. Unset or invalid targets render the `--:--` placeholder.
    #[props(default, into)]
    pub to: TimerInstant,
    /// Elapsed-time start.
    #[props(default, into)]
    pub from: TimerInstant,
    /// `Clock` renders `01:02:03`; `Units` renders `1h 2m 3s`.
    #[props(default)]
    pub format: TimerFormat,
    /// Polite live-region updates: at most once per minute, only at completion, or never.
    #[props(default)]
    pub announce: TimerAnnounce,
    /// Announced when a countdown reaches zero. Defaults to `Timer complete`.
    #[props(into)]
    pub complete_label: Option<String>,
    /// Displayed units, largest first. Defaults to days through seconds for a countdown and
    /// hours through seconds for elapsed time.
    #[props(default)]
    pub units: Vec<TimerUnit>,
    /// Clock for the first render, in epoch milliseconds, for deterministic server rendering
    /// and tests. Later ticks read the system clock.
    pub now: Option<i64>,
    /// Called once when a running countdown reaches zero.
    pub on_complete: Option<EventHandler<()>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// A live countdown or elapsed time.
///
/// It ticks on whole-second boundaries with [`crate::time::sleep`], renders the value in a
/// `<time datetime>` element, and only announces what `announce` allows. Text is English.
#[component]
pub fn Timer(props: TimerProps) -> Element {
    let instant = match props.mode {
        TimerMode::Countdown => props.to.to_millis(),
        TimerMode::Elapsed => props.from.to_millis(),
    };
    let config = resolve_timer_config(
        props.mode,
        props.format,
        props.announce,
        props.complete_label.as_deref(),
        instant,
        &props.units,
    );
    let initial = props.now;
    let mut clock = use_signal(|| initial.or_else(now_sync));
    let mut announcement = use_signal(String::new);
    let mut on_complete = use_signal(|| props.on_complete);
    let mut task = use_signal(|| None::<dioxus::core::Task>);

    if *on_complete.peek() != props.on_complete {
        on_complete.set(props.on_complete);
    }

    use_effect(use_reactive((&config,), move |(config,)| {
        let start = *clock.peek();

        if let Some(previous) = task.write().take() {
            previous.cancel();
        }

        let ticker = spawn(async move {
            let mut previous = start.map(|now| timer_snapshot(&config, now));

            loop {
                let Some(now) = now_async().await else {
                    break;
                };
                let next = timer_snapshot(&config, now);

                clock.set(Some(now));

                if let Some(message) = timer_announcement(&config, previous.as_ref(), &next) {
                    announcement.set(message);
                }

                if is_timer_completion(previous.as_ref(), &next)
                    && let Some(handler) = *on_complete.peek()
                {
                    handler.call(());
                }

                let running = next.state == TimerState::Running;
                previous = Some(next);

                let (true, Some(instant)) = (running, config.instant) else {
                    break;
                };
                let now = now_async().await.unwrap_or(now);

                crate::time::sleep(Duration::from_millis(timer_tick_delay(instant, now))).await;
            }
        });

        task.set(Some(ticker));
    }));

    let snapshot = match *clock.read() {
        Some(now) => timer_snapshot(&config, now),
        None => timer_snapshot(
            &TimerConfig {
                instant: None,
                ..config.clone()
            },
            0,
        ),
    };
    let class = compose([Some("ui-timer"), props.class.as_deref()]);

    rsx! {
        span {
            aria_live: "off",
            class,
            "data-slot": "timer",
            "data-state": snapshot.state.as_str(),
            "data-ui-owner": "dioxus",
            "data-ui-timer": "true",
            role: "timer",
            ..props.attributes,
            time {
                class: "ui-timer__value",
                "data-slot": "timer-value",
                datetime: snapshot.date_time,
                "{snapshot.text}"
            }
            span {
                aria_atomic: "true",
                aria_live: "polite",
                class: "ui-sr-only",
                "data-slot": "timer-announcer",
                "{announcement}"
            }
        }
    }
}
