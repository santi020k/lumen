//! The parts of a map that only the page itself knows: checks made before hydration, a form reset,
//! constraint validation, and focus that must not scroll the page. They run through
//! `document::eval`, so they work on web and desktop but not on Dioxus Native.

use dioxus::core::Task;
use dioxus::document::{self, Eval, EvalError};
use dioxus::prelude::*;

/// Receives the id in the root's `data-ui-seat-map`, then commands until `stop`. Values travel
/// through the eval channel, never through the script text.
const SEAT_MAP_SCRIPT: &str = r#"
const id = await dioxus.recv();
const find = () => document.querySelector(`[data-ui-seat-map="${id}"]`);
// A desktop webview can still be committing the renderer's batched edits.
if (!find()) await new Promise(requestAnimationFrame);
const root = find();
if (!root) return;
const readSeats = () => Array.from(root.querySelectorAll('.ui-seat-map__input'));
const findSeat = value => readSeats().find(seat => seat.value === value);
const pendingResets = new Set();
let requiredSeat;
let resetTimer;
const onReset = event => {
  if (!root.form || event.target !== root.form) return;
  pendingResets.add(event);
  // The browser restores the controls after this event, unless another listener cancels it.
  resetTimer ??= setTimeout(() => {
    resetTimer = undefined;
    const accepted = [...pendingResets].some(reset => !reset.defaultPrevented && reset.target === root.form);
    pendingResets.clear();
    if (accepted && root.isConnected) dioxus.send(['reset', []]);
  });
};
// Leaving the window also blurs a seat, and then the seat still has the document's focus.
const onBlur = ({ target }) => {
  if (target === document.activeElement && readSeats().includes(target)) dioxus.send(['away', [[target.value, true]]]);
};
document.addEventListener('reset', onReset, true);
root.addEventListener('blur', onBlur, true);
try {
  const early = readSeats().filter(seat => seat.checked !== seat.defaultChecked);
  if (early.length > 0) dioxus.send(['early', early.map(seat => [seat.value, seat.checked])]);
  for (;;) {
    const [command, value] = await dioxus.recv();
    if (command === 'stop') break;
    if (command === 'checks') {
      const chosen = new Set(value);
      for (const seat of readSeats()) seat.checked = !seat.disabled && chosen.has(seat.value);
    } else if (command === 'require') {
      const next = value ? findSeat(value[0]) : undefined;
      if (requiredSeat !== next) requiredSeat?.setCustomValidity('');
      next?.setCustomValidity(value[1]);
      requiredSeat = next;
    } else if (command === 'focus') {
      const seat = value === null ? undefined : findSeat(value);
      (seat ?? root.querySelector('.ui-seat-map__viewport'))?.focus({ preventScroll: true });
    }
  }
} finally {
  clearTimeout(resetTimer);
  document.removeEventListener('reset', onReset, true);
  root.removeEventListener('blur', onBlur, true);
}
"#;

/// What the page tells the map.
pub(super) enum PageEvent {
    /// The window lost focus while this seat had it.
    Away(String),
    /// Seats whose check differs from the one in the markup, from before the map was live.
    Early(Vec<(String, bool)>),
    /// The form that owns the map was reset.
    Reset,
}

/// The seat that carries the message of a required map with nothing chosen, and the message.
pub(super) type Requirement = Option<(String, String)>;

/// A running script. `Copy`, so event handlers can use it; every command returns whether the page
/// got it.
#[derive(Clone, Copy, PartialEq)]
pub(super) struct Bridge {
    link: CopyValue<Option<(Eval, Task)>>,
}

pub(super) fn use_bridge() -> Bridge {
    let bridge = Bridge {
        link: use_hook(|| CopyValue::new(None)),
    };

    use_drop(move || bridge.stop());

    bridge
}

impl Bridge {
    /// Starts the script for the root with this id. Call it after the root is rendered.
    pub(super) fn start(self, id: String, on_event: Callback<PageEvent>) {
        self.stop();

        let mut eval = document::eval(SEAT_MAP_SCRIPT);

        if eval.send(id).is_err() {
            return;
        }

        let receiver = spawn(async move {
            while let Ok((kind, seats)) = eval.recv::<(String, Vec<(String, bool)>)>().await {
                match kind.as_str() {
                    "away" => {
                        if let Some((seat, _)) = seats.into_iter().next() {
                            on_event.call(PageEvent::Away(seat));
                        }
                    }
                    "early" => on_event.call(PageEvent::Early(seats)),
                    "reset" => on_event.call(PageEvent::Reset),
                    _ => {}
                }
            }
        });
        let mut link = self.link;

        link.set(Some((eval, receiver)));
    }

    fn stop(self) {
        let mut link = self.link;

        if let Some((eval, receiver)) = link.write().take() {
            let _ = eval.send(("stop", ()));
            receiver.cancel();
        }
    }

    fn deliver(self, send: impl FnOnce(&Eval) -> Result<(), EvalError>) -> bool {
        self.link
            .peek()
            .as_ref()
            .is_some_and(|(eval, _)| send(eval).is_ok())
    }

    /// Writes every check. A form reset, or a check from before hydration, changes them without
    /// Dioxus knowing.
    pub(super) fn write_checks(self, selection: &[String]) -> bool {
        self.deliver(|eval| eval.send(("checks", selection)))
    }

    /// Native checkboxes can't require one of a group, so one seat carries the message.
    pub(super) fn require(self, requirement: &Requirement) -> bool {
        self.deliver(|eval| eval.send(("require", requirement)))
    }

    /// Focuses a seat, or the plan, without scrolling the page.
    pub(super) fn focus(self, seat: Option<&str>) -> bool {
        self.deliver(|eval| eval.send(("focus", seat)))
    }
}
