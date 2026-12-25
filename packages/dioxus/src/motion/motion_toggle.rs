//! `MotionToggle`: a button that pauses Lumen's motion on the whole page.

use dioxus::core::provide_root_context;
use dioxus::document::{self, Eval};
use dioxus::prelude::*;

use crate::class::compose;
use crate::icons::{Icon, lucide};
use crate::inputs::number_field_host::use_scripting;

/// The localStorage key a toggle remembers a pause under unless it names its own, shared with
/// every other Lumen adapter.
const MOTION_STORAGE_KEY: &str = "lumen-motion";

/// The pause every toggle in an app shares, so they agree on renderers without a document too.
#[derive(Clone, Copy)]
struct SharedPause(Signal<bool>);

/// Reads and changes the motion pause every [`MotionToggle`] shares. Returned by
/// [`use_motion_toggle`].
#[derive(Clone, Copy, PartialEq)]
pub struct MotionToggleController {
    paused: Signal<bool>,
    watcher: CopyValue<Option<Eval>>,
}

impl MotionToggleController {
    /// Whether motion is paused. Reading it subscribes the caller to changes.
    pub fn paused(self) -> bool {
        (self.paused)()
    }

    /// Pauses or resumes motion. In a browser or webview this also saves the choice, sets
    /// `data-ui-motion` on the document root, and dispatches `ui:motion-change` from it.
    pub fn set_paused(self, paused: bool) {
        let mut current = self.paused;

        if *current.peek() != paused {
            current.set(paused);
        }

        if let Some(watcher) = *self.watcher.peek() {
            let _ = watcher.send(paused);
        }
    }
}

/// Keeps the page-wide motion pause that every [`MotionToggle`] shares, for a control of your own.
///
/// In a browser or webview it restores a saved pause after mount and follows `data-ui-motion` on
/// the document root, the attribute every Lumen adapter reads. Dioxus Native has no document
/// root: there, put `data-ui-motion="reduce"` on your app's root element while
/// [`MotionToggleController::paused`] is true. `storage_key` defaults to `lumen-motion`.
pub fn use_motion_toggle(storage_key: Option<&str>) -> MotionToggleController {
    let mut paused = use_hook(|| {
        try_consume_context::<SharedPause>().unwrap_or_else(|| {
            provide_root_context(SharedPause(Signal::new_in_scope(false, ScopeId::ROOT)))
        })
    })
    .0;
    let mut watcher = use_hook(|| CopyValue::new(None::<Eval>));
    let storage_key = storage_key
        .filter(|key| !key.is_empty())
        .unwrap_or(MOTION_STORAGE_KEY)
        .to_string();

    use_effect(use_reactive((&storage_key,), move |(storage_key,)| {
        if let Some(previous) = watcher.write().take() {
            let _ = previous.send("stop");
        }

        let mut eval = document::eval(WATCH_MOTION);

        if eval.send(storage_key).is_err() {
            return;
        }

        watcher.set(Some(eval));
        spawn(async move {
            while let Ok(next) = eval.recv::<bool>().await {
                if *paused.peek() != next {
                    paused.set(next);
                }
            }
        });
    }));

    use_drop(move || {
        if let Some(previous) = watcher.write().take() {
            let _ = previous.send("stop");
        }
    });

    MotionToggleController { paused, watcher }
}

// The same contract as `motion-pause.ts` in lumen-core: the root attribute is the source of
// truth, and an earlier intensity such as `calm` comes back when motion resumes.
const WATCH_MOTION: &str = r"
const storageKey = await dioxus.recv();
const root = document.documentElement;
const isPaused = () => root.getAttribute('data-ui-motion') === 'reduce';
const apply = paused => {
  if (isPaused() === paused) return;
  if (paused) {
    root.setAttribute('data-ui-motion-previous', root.getAttribute('data-ui-motion') ?? '');
    root.setAttribute('data-ui-motion', 'reduce');
    return;
  }
  const previous = root.getAttribute('data-ui-motion-previous');
  if (previous) root.setAttribute('data-ui-motion', previous);
  else root.removeAttribute('data-ui-motion');
  root.removeAttribute('data-ui-motion-previous');
};
// Storage can be blocked in privacy modes; the pause still applies to this page.
try { if (localStorage.getItem(storageKey) === 'paused') apply(true); } catch {}
let reported;
const report = () => {
  const paused = isPaused();
  if (paused !== reported) dioxus.send(paused);
  reported = paused;
};
const observer = new MutationObserver(report);
observer.observe(root, { attributeFilter: ['data-ui-motion'] });
report();
try {
  for (let next = await dioxus.recv(); next !== 'stop'; next = await dioxus.recv()) {
    apply(next);
    try {
      if (next) localStorage.setItem(storageKey, 'paused');
      else localStorage.removeItem(storageKey);
    } catch {}
    const detail = { paused: next, storageKey };
    root.dispatchEvent(new CustomEvent('ui:motion-change', { bubbles: true, composed: true, detail }));
  }
} finally {
  observer.disconnect();
}
";

/// Props for [`MotionToggle`].
#[derive(Props, Clone, PartialEq)]
pub struct MotionToggleProps {
    /// Accessible name. It stays the same in both states, because the pressed state carries the
    /// change. Defaults to `Pause motion`.
    #[props(default = "Pause motion".to_string(), into)]
    pub label: String,
    /// localStorage key for the visitor's choice. Defaults to `lumen-motion`, which toggles of
    /// every Lumen adapter share.
    #[props(into)]
    pub storage_key: Option<String>,
    /// Click handler, called before the pause changes. `prevent_default` keeps it as it is.
    pub onclick: Option<EventHandler<MouseEvent>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<button>` or global attribute.
    #[props(extends = GlobalAttributes, extends = button)]
    pub attributes: Vec<Attribute>,
}

/// Pauses every Lumen animation on the page and remembers the choice.
///
/// Lumen hides it when the system already asks for reduced motion. On Dioxus Native, use
/// [`use_motion_toggle`] to apply the pause to your app's root element.
#[component]
pub fn MotionToggle(props: MotionToggleProps) -> Element {
    let motion = use_motion_toggle(props.storage_key.as_deref());
    let paused = motion.paused();
    let class = compose([Some("ui-motion-toggle"), props.class.as_deref()]);
    let onclick = props.onclick;
    // CSS swaps the icons from the document root, which Dioxus Native cannot change.
    let resting = if paused && use_scripting() == Some(false) {
        &lucide::PLAY
    } else {
        &lucide::PAUSE
    };

    rsx! {
        button {
            aria_pressed: if paused { "true" } else { "false" },
            class,
            "data-slot": "motion-toggle",
            r#type: "button",
            onclick: move |event: MouseEvent| {
                if let Some(handler) = onclick {
                    handler.call(event.clone());
                }

                if event.default_action_enabled() {
                    motion.set_paused(!paused);
                }
            },
            ..props.attributes,
            span { class: "ui-sr-only", "{props.label}" }
            Icon { class: "ui-motion-toggle__pause", "data-slot": "motion-toggle-pause", icon: resting }
            Icon { class: "ui-motion-toggle__play", "data-slot": "motion-toggle-play", icon: &lucide::PLAY }
        }
    }
}
