//! `SecretValue`: a masked value, such as an API key, with reveal, hide, and copy actions.

use std::future::Future;
use std::pin::Pin;
use std::rc::Rc;
use std::time::Duration;

use dioxus::prelude::*;

use super::copy::CopyAction;
use crate::class::compose;
use crate::hooks::use_unique_id;
use crate::motion::{DotCanvas, use_dot_canvas};
use crate::{Button, ButtonSize, ButtonVariant, Spinner};

/// What a [`SecretValue`] shows.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum SecretValueState {
    /// The mask.
    #[default]
    Hidden,
    /// Waiting for `load_value`.
    Loading,
    /// The value.
    Revealed,
    /// `load_value` failed.
    Error,
}

impl SecretValueState {
    /// The `data-state` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Hidden => "hidden",
            Self::Loading => "loading",
            Self::Revealed => "revealed",
            Self::Error => "error",
        }
    }
}

/// Text of a [`SecretValue`]. Unset or blank fields keep the English default.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct SecretValueLabels {
    /// Visible copy action text; the accessible name appends the field label. Default: "Copy".
    pub copy: Option<String>,
    /// Feedback after a copy. Default: "Copied".
    pub copied: Option<String>,
    /// Feedback after a failed copy. Default: "Could not copy".
    pub copy_error: Option<String>,
    /// Shown when loading fails. Default: "Could not load the value."
    pub error: Option<String>,
    /// Read for the mask and announced after an automatic hide. Default: "Value hidden".
    pub hidden: Option<String>,
    /// Toggle text while revealed. Default: "Hide".
    pub hide: Option<String>,
    /// Announced while loading. Default: "Loading value".
    pub loading: Option<String>,
    /// Retry action text. Default: "Try again".
    pub retry: Option<String>,
    /// Toggle text while hidden. Default: "Show".
    pub show: Option<String>,
}

/// [`SecretValueLabels`] with the defaults filled in.
#[derive(Clone, Debug, PartialEq, Eq)]
struct ResolvedSecretLabels {
    copy: String,
    copied: String,
    copy_error: String,
    error: String,
    hidden: String,
    hide: String,
    loading: String,
    retry: String,
    show: String,
}

impl SecretValueLabels {
    fn resolve(&self) -> ResolvedSecretLabels {
        let pick = |value: &Option<String>, fallback: &str| {
            value
                .clone()
                .filter(|text| !text.trim().is_empty())
                .unwrap_or_else(|| fallback.to_string())
        };

        ResolvedSecretLabels {
            copy: pick(&self.copy, "Copy"),
            copied: pick(&self.copied, "Copied"),
            copy_error: pick(&self.copy_error, "Could not copy"),
            error: pick(&self.error, "Could not load the value."),
            hidden: pick(&self.hidden, "Value hidden"),
            hide: pick(&self.hide, "Hide"),
            loading: pick(&self.loading, "Loading value"),
            retry: pick(&self.retry, "Try again"),
            show: pick(&self.show, "Show"),
        }
    }
}

const DEFAULT_MASK_LENGTH: u32 = 8;
const MAX_MASK_LENGTH: u32 = 64;

/// The mask text. A fixed length keeps the mask from disclosing the secret's length.
pub(crate) fn secret_value_mask(mask: Option<&str>, mask_length: Option<u32>) -> String {
    if let Some(mask) = mask.filter(|mask| !mask.trim().is_empty()) {
        return mask.to_string();
    }

    let length = mask_length
        .filter(|length| *length > 0)
        .map_or(DEFAULT_MASK_LENGTH, |length| length.min(MAX_MASK_LENGTH));

    "\u{2022}".repeat(length as usize)
}

/// A positive, finite auto-hide delay in whole milliseconds; anything else disables it.
pub(crate) fn secret_value_auto_hide(value: Option<f64>) -> Option<Duration> {
    let millis = value.filter(|value| value.is_finite() && *value > 0.0)?;

    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss,
        reason = "the delay is positive and rounded; f64 to u64 saturates at u64::MAX"
    )]
    let rounded = millis.round() as u64;

    Some(Duration::from_millis(rounded))
}

/// The future `load_value` returns: the secret, or an error message for `on_load_error`.
pub type SecretValueFuture = Pin<Box<dyn Future<Output = Result<String, String>>>>;

/// Props for [`SecretValue`].
#[derive(Props, Clone, PartialEq)]
pub struct SecretValueProps {
    /// Visible label that names the group.
    #[props(into)]
    pub label: String,
    /// A value already available to the app. It is rendered only while revealed.
    #[props(into)]
    pub value: Option<String>,
    /// Loads the value on reveal, for values that should stay on the server until requested.
    /// Return `Box::pin(async move { ... })`.
    pub load_value: Option<Callback<(), SecretValueFuture>>,
    /// Keeps a loaded value in memory after hiding, so the next reveal skips `load_value`.
    #[props(default)]
    pub cache_on_hide: bool,
    /// Offers a copy action while revealed. On by default.
    #[props(default = true)]
    pub copy: bool,
    /// Hides a revealed value after this many milliseconds.
    pub auto_hide_after: Option<f64>,
    /// Custom mask text.
    #[props(into)]
    pub mask: Option<String>,
    /// Number of mask characters, 1 to 64. Defaults to 8.
    pub mask_length: Option<u32>,
    /// Draws the mask as loose dots that clear when the value is revealed. They cover the mask
    /// characters, so they say nothing about the value. Dioxus Native shows the characters.
    #[props(default)]
    pub dots: bool,
    /// Text of the actions and announcements.
    #[props(default)]
    pub labels: SecretValueLabels,
    /// Receives load failures. Lumen never logs them, because they may contain sensitive output.
    pub on_load_error: Option<EventHandler<String>>,
    /// Called when the state changes.
    pub on_state_change: Option<EventHandler<SecretValueState>>,
    /// Copies through the app instead of the browser clipboard. Use it on Dioxus Native.
    pub on_copy: Option<Callback<String, bool>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// A masked secret with Show and Hide, an optional copy action, and an optional automatic hide.
///
/// While masked, the value is not in the markup, so neither the accessibility tree nor text
/// selection can reach it.
#[component]
pub fn SecretValue(props: SecretValueProps) -> Element {
    let canvas = use_dot_canvas(props.dots.then_some(DotCanvas::Secret));
    let id = use_unique_id();
    let label_id = format!("{id}-label");
    let display_id = format!("{id}-display");
    let toggle_label_id = format!("{id}-toggle-label");
    let labels = props.labels.resolve();
    let mut state = use_signal(SecretValueState::default);
    let mut loaded = use_signal(|| None::<String>);
    let mut status = use_signal(String::new);
    let mut cache = use_hook(|| CopyValue::new(None::<String>));
    let mut operation = use_signal(|| 0_u64);
    let mut toggle = use_signal(|| None::<Rc<MountedData>>);
    let mut reported = use_signal(SecretValueState::default);
    let auto_hide = secret_value_auto_hide(props.auto_hide_after);
    let cache_on_hide = props.cache_on_hide;
    let (value, load_value, on_load_error) =
        (props.value.clone(), props.load_value, props.on_load_error);
    let on_state_change = props.on_state_change;
    let (hidden_label, loading_label) = (labels.hidden.clone(), labels.loading.clone());
    let current = state();

    let mut hide = move |automatic: bool| {
        operation += 1;

        if !cache_on_hide {
            cache.set(None);
        }

        loaded.set(None);
        status.set(if automatic {
            hidden_label.clone()
        } else {
            String::new()
        });
        state.set(SecretValueState::Hidden);
    };

    let reveal = move || {
        operation += 1;
        let request = *operation.peek();

        status.set(String::new());

        if value.is_some() {
            state.set(SecretValueState::Revealed);
            return;
        }

        if let Some(cached) = cache.read().clone() {
            loaded.set(Some(cached));
            state.set(SecretValueState::Revealed);
            return;
        }

        state.set(SecretValueState::Loading);
        status.set(loading_label.clone());

        spawn(async move {
            let result = match load_value {
                Some(load) => load.call(()).await,
                None => Err("SecretValue needs a value or load_value.".to_string()),
            };

            if *operation.peek() != request {
                return;
            }

            status.set(String::new());

            match result {
                Ok(next) => {
                    if cache_on_hide {
                        cache.set(Some(next.clone()));
                    }

                    loaded.set(Some(next));
                    state.set(SecretValueState::Revealed);
                }
                Err(error) => {
                    state.set(SecretValueState::Error);

                    if let Some(handler) = on_load_error {
                        handler.call(error);
                    }
                }
            }
        });
    };

    use_effect(move || {
        let next = state();

        if *reported.peek() != next {
            reported.set(next);

            if let Some(handler) = on_state_change {
                handler.call(next);
            }
        }
    });

    // Hide automatically after the delay, unless another action happened in between.
    let hide_later = hide.clone();
    use_effect(use_reactive(
        (&current, &auto_hide),
        move |(current, auto_hide)| {
            if current != SecretValueState::Revealed {
                return;
            }

            let Some(delay) = auto_hide else { return };
            let request = *operation.peek();
            let mut hide = hide_later.clone();

            spawn(async move {
                crate::time::sleep(delay).await;

                if *operation.peek() == request && *state.peek() == SecretValueState::Revealed {
                    hide(true);
                }
            });
        },
    ));

    let revealed = current == SecretValueState::Revealed;
    let secret = if revealed {
        props.value.clone().or_else(|| loaded.cloned())
    } else {
        None
    };
    let expanded = current != SecretValueState::Hidden;
    let class = compose([Some("ui-secret-value"), props.class.as_deref()]);
    let copy_label = format!("{} {}", labels.copy, props.label)
        .trim()
        .to_string();
    let mut reveal_from_toggle = reveal.clone();
    let mut reveal_from_retry = reveal.clone();

    rsx! {
        div {
            aria_busy: (current == SecretValueState::Loading).then_some("true"),
            aria_labelledby: label_id.clone(),
            class,
            "data-mask": props.dots.then_some("dots"),
            "data-slot": "secret-value",
            "data-state": current.as_str(),
            "data-ui-dots-root": canvas,
            "data-ui-owner": "dioxus",
            "data-ui-secret-value": "",
            role: "group",
            ..props.attributes,
            span { class: "ui-secret-value__label", "data-slot": "secret-value-label", id: label_id.clone(), {props.label.clone()} }
            span { class: "ui-secret-value__display", "data-slot": "secret-value-display", id: display_id.clone(),
                span {
                    aria_hidden: "true",
                    class: "ui-secret-value__mask",
                    "data-slot": "secret-value-mask",
                    hidden: revealed,
                    {secret_value_mask(props.mask.as_deref(), props.mask_length)}
                }
                span { class: "ui-sr-only", "data-slot": "secret-value-hidden-text", hidden: revealed, {labels.hidden.clone()} }
                Spinner {
                    hidden: current != SecretValueState::Loading,
                    attributes: vec![Attribute::new("data-slot", "secret-value-spinner", None, false)],
                }
                span { class: "ui-secret-value__text", "data-slot": "secret-value-text", hidden: !revealed,
                    if let Some(secret) = secret.clone() {
                        {secret}
                    }
                }
            }
            span { class: "ui-secret-value__actions", "data-slot": "secret-value-actions",
                button {
                    aria_controls: display_id,
                    aria_expanded: if expanded { "true" } else { "false" },
                    aria_labelledby: format!("{toggle_label_id} {label_id}"),
                    class: "ui-button ui-button--outline ui-button--sm",
                    "data-slot": "button",
                    "data-ui-secret-value-toggle": "",
                    r#type: "button",
                    onmounted: move |event| toggle.set(Some(event.data())),
                    onclick: move |_| {
                        if *state.peek() == SecretValueState::Hidden {
                            reveal_from_toggle();
                        } else {
                            hide(false);
                        }
                    },
                    span { class: "ui-button__content",
                        span { "data-slot": "secret-value-toggle-label", id: toggle_label_id,
                            if expanded { {labels.hide.clone()} } else { {labels.show.clone()} }
                        }
                    }
                }
                if let Some(secret) = secret.filter(|_| props.copy) {
                    span { "data-slot": "secret-value-copy",
                        CopyAction {
                            value: secret,
                            label: copy_label,
                            copied_label: labels.copied.clone(),
                            error_label: labels.copy_error.clone(),
                            class: "",
                            variant_class: "ui-button--outline",
                            on_copy: props.on_copy,
                            {labels.copy.clone()}
                        }
                    }
                }
            }
            span {
                aria_atomic: "true",
                aria_live: "polite",
                class: "ui-sr-only",
                "data-slot": "secret-value-status",
                role: "status",
                {status()}
            }
            div {
                class: "ui-secret-value__error",
                "data-slot": "secret-value-error",
                hidden: current != SecretValueState::Error,
                role: "alert",
                if current == SecretValueState::Error {
                    span { "data-slot": "secret-value-error-message", {labels.error.clone()} }
                    Button {
                        size: ButtonSize::Sm,
                        variant: ButtonVariant::Outline,
                        onclick: move |_| {
                            if let Some(node) = toggle.peek().clone() {
                                spawn(async move {
                                    let _ = node.set_focus(true).await;
                                });
                            }

                            reveal_from_retry();
                        },
                        attributes: vec![Attribute::new("data-ui-secret-value-retry", "", None, false)],
                        {labels.retry.clone()}
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::{SecretValueLabels, secret_value_auto_hide, secret_value_mask};

    #[test]
    fn masks_have_a_fixed_length() {
        assert_eq!(secret_value_mask(None, None), "\u{2022}".repeat(8));
        assert_eq!(secret_value_mask(None, Some(4)), "\u{2022}".repeat(4));
        assert_eq!(secret_value_mask(None, Some(0)), "\u{2022}".repeat(8));
        assert_eq!(secret_value_mask(None, Some(500)), "\u{2022}".repeat(64));
        assert_eq!(secret_value_mask(Some("****"), Some(2)), "****");
        assert_eq!(secret_value_mask(Some("  "), Some(2)), "\u{2022}".repeat(2));
    }

    #[test]
    fn auto_hide_needs_a_positive_delay() {
        assert_eq!(
            secret_value_auto_hide(Some(1500.4)),
            Some(Duration::from_millis(1500))
        );
        assert_eq!(secret_value_auto_hide(Some(0.0)), None);
        assert_eq!(secret_value_auto_hide(Some(-5.0)), None);
        assert_eq!(secret_value_auto_hide(Some(f64::NAN)), None);
        assert_eq!(secret_value_auto_hide(None), None);
    }

    #[test]
    fn labels_ignore_blank_overrides() {
        let labels = SecretValueLabels {
            show: Some("Reveal".into()),
            hide: Some("  ".into()),
            ..SecretValueLabels::default()
        }
        .resolve();

        assert_eq!(labels.show, "Reveal");
        assert_eq!(labels.hide, "Hide");
        assert_eq!(labels.copy_error, "Could not copy");
    }
}
