//! Renderer helpers shared by the numeric inputs: a JavaScript capability probe and a value
//! mirror that rewrites a text control after Rust normalizes what the user typed.

use std::cell::Cell;
use std::fmt::Write as _;

use dioxus::core::AttributeValue;
use dioxus::document::{self, EvalError};
use dioxus::prelude::*;

thread_local! {
    /// The probe result, shared by every component rendered on this thread.
    static SCRIPTING: Cell<Option<bool>> = const { Cell::new(None) };
}

/// Whether the renderer runs JavaScript: `Some(true)` on web and desktop webviews,
/// `Some(false)` on Dioxus Native (Blitz), and `None` until the first probe finishes and during
/// server rendering, where components render their lumen-react markup.
///
/// The probe evaluates `return true;` once per thread; Dioxus Native answers
/// [`EvalError::Unsupported`].
pub(crate) fn use_scripting() -> Option<bool> {
    let mut state = use_signal(|| SCRIPTING.with(Cell::get));

    use_hook(move || {
        if state.peek().is_none() {
            spawn(async move {
                let result = document::eval("return true;").await;
                let available = !matches!(result, Err(EvalError::Unsupported));

                SCRIPTING.with(|cell| cell.set(Some(available)));
                state.set(Some(available));
            });
        }
    });

    state()
}

/// Sets the probe result for the current thread, so tests can render the Dioxus Native markup.
#[cfg(test)]
pub(crate) fn set_scripting_for_tests(value: Option<bool>) {
    SCRIPTING.with(|cell| cell.set(value));
}

/// Mirrors the `value` attribute of a text control whose content Rust rewrites.
///
/// Dioxus only writes an attribute when it differs from the previous render, so a correction back
/// to the previously rendered value (a rejected character) would never reach the control. After
/// each user edit the mirror first renders the raw text the control already shows, then renders
/// the corrected value on the next pass, which always produces a write.
#[derive(Clone, Copy)]
pub(crate) struct ValueMirror {
    pending: Signal<Option<String>>,
}

pub(crate) fn use_value_mirror() -> ValueMirror {
    ValueMirror {
        pending: use_signal(|| None),
    }
}

impl ValueMirror {
    /// The `value` attribute to render this pass, given the corrected value.
    pub(crate) fn attribute(&self, corrected: &str) -> String {
        self.pending
            .read()
            .clone()
            .unwrap_or_else(|| corrected.to_string())
    }

    /// Records the text the control shows after a user edit and schedules the correction.
    /// `after` runs once the corrected value has been rendered (for caret placement).
    pub(crate) fn record(&self, raw: String, after: impl FnOnce() + 'static) {
        let mut pending = self.pending;

        pending.set(Some(raw));
        spawn(async move {
            pending.set(None);
            spawn(async move { after() });
        });
    }
}

/// A script that places the caret of the focused control, when it matches `selector`, after
/// `chars` characters of `value`. A web and desktop enhancement: Dioxus Native runs no JavaScript.
pub(crate) fn caret_script(selector: &'static str, value: &str, chars: usize) -> String {
    let position: usize = value.chars().take(chars).map(char::len_utf16).sum();

    format!(
        "const el = document.activeElement; if (el && el.matches('{selector}') && el.setSelectionRange) {{ el.setSelectionRange({position}, {position}); }}"
    )
}

/// A script that sets the custom validity message of the focused control when it matches
/// `selector`.
pub(crate) fn validity_script(selector: &'static str, message: &str) -> String {
    let message = json_string(message);

    format!(
        "const el = document.activeElement; if (el && el.matches('{selector}') && el.setCustomValidity) {{ el.setCustomValidity({message}); }}"
    )
}

/// Runs scripts in order without waiting in the caller; errors (Dioxus Native) are ignored.
pub(crate) fn run_scripts(scripts: Vec<String>) {
    if scripts.is_empty() {
        return;
    }

    spawn(async move {
        for script in scripts {
            let _ = document::eval(&script).await;
        }
    });
}

/// A JavaScript string literal for arbitrary text, escaped with a single linear scan.
pub(crate) fn json_string(value: &str) -> String {
    let mut out = String::with_capacity(value.len() + 2);

    out.push('"');

    for character in value.chars() {
        match character {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '<' => out.push_str("\\u003c"),
            '>' => out.push_str("\\u003e"),
            '\u{2028}' => out.push_str("\\u2028"),
            '\u{2029}' => out.push_str("\\u2029"),
            control if u32::from(control) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", u32::from(control));
            }
            other => out.push(other),
        }
    }

    out.push('"');
    out
}

/// Whether an attribute list sets a boolean attribute such as `readonly` or `disabled`.
pub(crate) fn has_flag(attributes: &[Attribute], name: &str) -> bool {
    attributes.iter().any(|attribute| {
        attribute.name == name
            && match &attribute.value {
                AttributeValue::Bool(value) => *value,
                AttributeValue::Text(value) => value != "false",
                AttributeValue::None => false,
                _ => true,
            }
    })
}

#[cfg(test)]
mod tests {
    use super::json_string;

    #[test]
    fn javascript_strings_escape_quotes_controls_and_markup() {
        assert_eq!(
            json_string("Máximo \"5\"\n</script>"),
            "\"Máximo \\\"5\\\"\\u000a\\u003c/script\\u003e\""
        );
        assert_eq!(json_string(&"\\".repeat(3)), "\"\\\\\\\\\\\\\"");
    }
}
