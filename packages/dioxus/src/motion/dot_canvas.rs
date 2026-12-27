//! The canvas behind the dot components, and the SVG line of `Thread`, in browsers and webviews.
//! Without a script engine, as on Dioxus Native, the CSS lattice, the text, or the finished content
//! stays in place.

use std::rc::Rc;

use dioxus::document::{Document, Eval};
use dioxus::prelude::*;

use crate::hooks::use_unique_id;

/// The canvas code of `lumen-core`, bundled by `scripts/generate-dioxus-dots.mjs`.
const DOT_ENGINE: &str = include_str!("../../assets/lumen-dots.generated.js");

/// Which component a canvas belongs to.
#[derive(Clone, Copy, PartialEq)]
pub(crate) enum DotCanvas {
    Chart,
    Cursor,
    Effect,
    Field,
    Flow,
    Globe,
    Image,
    Map,
    Progress,
    Secret,
    Shape,
    Surface,
    Thread,
    Veil,
    Voice,
    Wave,
}

impl DotCanvas {
    /// The key in the engine's `lumenDioxusDots` object.
    fn as_str(self) -> &'static str {
        match self {
            Self::Chart => "chart",
            Self::Cursor => "cursor",
            Self::Effect => "effect",
            Self::Field => "field",
            Self::Flow => "flow",
            Self::Globe => "globe",
            Self::Image => "image",
            Self::Map => "map",
            Self::Progress => "progress",
            Self::Secret => "secret",
            Self::Shape => "shape",
            Self::Surface => "surface",
            Self::Thread => "thread",
            Self::Veil => "veil",
            Self::Voice => "voice",
            Self::Wave => "wave",
        }
    }
}

/// Runs the canvas of a dot component while it is mounted and `canvas` is set. Put the returned
/// value on the component's root as `data-ui-dots-root`; it stays `None` until a document mounts,
/// so the first render matches lumen-react. The script follows later attribute and content
/// changes by itself.
pub(crate) fn use_dot_canvas(canvas: Option<DotCanvas>) -> Option<String> {
    let id = use_unique_id();
    let document = try_use_context::<Rc<dyn Document>>();
    let mut mounted = use_signal(|| false);
    let marker = (canvas.is_some() && mounted()).then_some(id);
    let mut running = use_hook(|| CopyValue::new(None::<Eval>));

    let has_document = document.is_some();
    use_effect(move || {
        if has_document {
            mounted.set(true);
        }
    });

    use_effect(use_reactive((&marker, &canvas), move |(marker, canvas)| {
        if let Some(previous) = running.write().take() {
            let _ = previous.send("stop");
        }

        if let (Some(id), Some(canvas), Some(document)) = (marker, canvas, document.clone()) {
            let mut eval = document.eval(BIND_DOTS.to_string());

            if eval.send((id, canvas.as_str())).is_err() {
                mounted.set(false);
                return;
            }

            running.set(Some(eval));
            spawn(async move {
                // The script only asks for the engine when its document has none yet.
                if eval.recv::<bool>().await.is_ok() {
                    document.eval(DOT_ENGINE.to_string());
                    let _ = eval.send("ready");
                }
            });
        }
    }));

    use_drop(move || {
        if let Some(previous) = running.write().take() {
            let _ = previous.send("stop");
        }
    });

    marker
}

const BIND_DOTS: &str = r#"
const [id, kind] = await dioxus.recv();
if (!globalThis.lumenDioxusDots) {
  dioxus.send(true);
  if ((await dioxus.recv()) === 'stop') return;
}
const selector = '[data-ui-dots-root="' + id + '"]';
// A desktop webview can still be committing the renderer's batched edits.
if (!document.querySelector(selector)) await new Promise(requestAnimationFrame);
const root = document.querySelector(selector);
const bind = globalThis.lumenDioxusDots?.[kind];
if (!root || !bind) return;
const cleanup = bind(root);
try {
  await dioxus.recv();
} finally {
  cleanup();
}
"#;
