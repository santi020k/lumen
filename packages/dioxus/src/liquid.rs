//! Opt-in liquid interactions: the press highlight of [`Button`](crate::Button) and the moving
//! underline of [`Tabs`](crate::Tabs). Browsers and webviews run a small script per root; Dioxus
//! Native runs none, so the CSS-only look stays in place.

use std::rc::Rc;
use std::sync::atomic::{AtomicUsize, Ordering};

use dioxus::document::{Document, Eval};
use dioxus::prelude::*;

/// Its own counter, so enabling a behavior never shifts the ids other components generate.
static NEXT_BEHAVIOR: AtomicUsize = AtomicUsize::new(0);

/// A script behavior: a JavaScript function expression that receives the root element and
/// returns its cleanup.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum WebBehavior {
    /// Moves `--ui-liquid-x`/`--ui-liquid-y` to the press and retriggers `data-ui-liquid-press`.
    LiquidPress,
    /// Draws `.ui-tabs__moving-indicator` under the selected tab.
    TabIndicator,
}

impl WebBehavior {
    fn key(self) -> &'static str {
        match self {
            Self::LiquidPress => "press",
            Self::TabIndicator => "tabs",
        }
    }
}

const LIQUID: &str = include_str!("../assets/lumen-liquid.generated.js");

/// Runs `behavior` on the calling component's root while it is mounted in a browser or webview.
///
/// Put the returned value on the root as `data-ui-dioxus-behavior`. It stays `None` with no
/// behavior, during server rendering, and on the first client render, so markup matches
/// lumen-react until the script binds. On Dioxus Native the evaluator fails and the marker is
/// withdrawn. The hook costs no render and no id while `behavior` is `None`.
pub(crate) fn use_web_behavior(behavior: Option<WebBehavior>) -> Option<String> {
    let document = try_use_context::<Rc<dyn Document>>();
    let mut mounted = use_signal(|| false);
    let mut id = use_hook(|| CopyValue::new(None::<String>));
    let mut running = use_hook(|| CopyValue::new(None::<Eval>));

    let has_document = document.is_some();
    use_effect(use_reactive((&behavior,), move |(behavior,)| {
        if behavior.is_some() && has_document && !*mounted.peek() {
            mounted.set(true);
        }
    }));

    let marker = match (behavior, mounted()) {
        (Some(_), true) => Some(
            id.write()
                .get_or_insert_with(|| {
                    format!(
                        "ui-dioxus-behavior-{}",
                        NEXT_BEHAVIOR.fetch_add(1, Ordering::Relaxed)
                    )
                })
                .clone(),
        ),
        _ => None,
    };

    use_effect(use_reactive(
        (&marker, &behavior),
        move |(marker, behavior)| {
            if let Some(previous) = running.write().take() {
                let _ = previous.send("stop");
            }

            let (Some(marker), Some(behavior), Some(document)) =
                (marker, behavior, document.clone())
            else {
                return;
            };
            let eval = document.eval(format!("{LIQUID}\n{RUN_BEHAVIOR}"));

            if eval.send((marker, behavior.key())).is_err() {
                mounted.set(false);
                return;
            }

            running.set(Some(eval));
        },
    ));

    use_drop(move || {
        if let Some(previous) = running.write().take() {
            let _ = previous.send("stop");
        }
    });

    marker
}

/// Shared runner. Any message after the id, including the drop, removes the behavior.
const RUN_BEHAVIOR: &str = r#"
const [id, key] = await dioxus.recv();
const bind = globalThis.lumenDioxusLiquid[key];
const selector = '[data-ui-dioxus-behavior="' + id + '"]';
// A desktop webview can still be committing the renderer's batched edits.
if (!document.querySelector(selector)) await new Promise(requestAnimationFrame);
const root = document.querySelector(selector);
if (!root) return;
const cleanup = bind(root);
try {
  await dioxus.recv();
} finally {
  cleanup();
}
"#;
