//! `CopyButton`.

use std::time::Duration;

use dioxus::prelude::*;

use crate::class::compose;
use crate::form::Textarea;
use crate::time::sleep;
use crate::{ButtonSize, ButtonVariant};

use super::web::{read_selector_text, write_clipboard};

/// Feedback state of a [`CopyButton`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum CopyButtonState {
    /// Waiting for a copy.
    #[default]
    Idle,
    /// The last copy succeeded.
    Copied,
    /// The last copy failed.
    Error,
}

impl CopyButtonState {
    /// The `data-state` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Idle => "idle",
            Self::Copied => "copied",
            Self::Error => "error",
        }
    }
}

/// The size class lumen-react's `Button` gives each [`ButtonSize`].
pub(crate) fn button_size_class(size: ButtonSize) -> &'static str {
    match size {
        ButtonSize::Default => "ui-button--default-size",
        ButtonSize::Sm => "ui-button--sm",
        ButtonSize::Lg => "ui-button--lg",
        ButtonSize::Icon => "ui-button--icon",
    }
}

/// Props for [`CopyButton`].
#[derive(Props, Clone, PartialEq)]
pub struct CopyButtonProps {
    /// The text to copy.
    #[props(into)]
    pub value: Option<String>,
    /// A CSS selector whose element's value or text is copied when `value` is unset. Web and
    /// desktop only.
    #[props(into)]
    pub target: Option<String>,
    /// Copies through the app instead of the browser clipboard: called with the text, it returns
    /// whether the copy succeeded. Use it on Dioxus Native, which has no clipboard API, for
    /// example with a platform clipboard crate.
    pub on_copy: Option<Callback<String, bool>>,
    /// Accessible name while idle. Defaults to `Copy to clipboard`.
    #[props(default = "Copy to clipboard".to_string(), into)]
    pub label: String,
    /// Accessible name and default feedback after a copy. Defaults to `Copied to clipboard`.
    #[props(default = "Copied to clipboard".to_string(), into)]
    pub copied_label: String,
    /// Accessible name and default feedback after a failure. Defaults to
    /// `Could not copy to clipboard`.
    #[props(default = "Could not copy to clipboard".to_string(), into)]
    pub error_label: String,
    /// Content shown after a copy. Defaults to `copied_label`.
    pub copied_content: Option<Element>,
    /// Content shown after a failure. Defaults to `error_label`.
    pub error_content: Option<Element>,
    /// When set, failures reveal a read-only field with the text so it can be copied by hand,
    /// and a status region announces the outcome.
    #[props(into)]
    pub recovery_label: Option<String>,
    /// Milliseconds before the feedback returns to idle. Defaults to 2000.
    #[props(default = 2000)]
    pub reset_after: u64,
    /// Button treatment. Defaults to outline.
    #[props(default = ButtonVariant::Outline)]
    pub variant: ButtonVariant,
    /// Button size.
    #[props(default)]
    pub size: ButtonSize,
    /// Disables the button.
    #[props(default)]
    pub disabled: bool,
    /// Called on every activation, before copying.
    pub onclick: Option<EventHandler<MouseEvent>>,
    /// Called with the outcome after each copy.
    pub on_state_change: Option<EventHandler<CopyButtonState>>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<button>` or global attribute.
    #[props(extends = GlobalAttributes, extends = button)]
    pub attributes: Vec<Attribute>,
    /// Idle content. Defaults to `Copy`.
    pub children: Element,
}

/// Copies text and shows copied or failed feedback that resets after a moment.
///
/// It uses the browser clipboard on web and desktop. Dioxus Native has no clipboard API, so a
/// copy there reports an error unless `on_copy` supplies one.
#[component]
pub fn CopyButton(props: CopyButtonProps) -> Element {
    let mut state = use_signal(CopyButtonState::default);
    let mut recovery_value = use_signal(|| None::<String>);
    let mut operation = use_signal(|| 0_u64);
    let variant = format!("ui-button--{}", props.variant.as_str());
    let class = compose([
        Some("ui-button"),
        Some(variant.as_str()),
        Some(button_size_class(props.size)),
        props.disabled.then_some("ui-button--disabled"),
        Some("ui-copy-button"),
        props.class.as_deref(),
    ]);
    let current = state();
    let accessible_label = match current {
        CopyButtonState::Idle => props.label.clone(),
        CopyButtonState::Copied => props.copied_label.clone(),
        CopyButtonState::Error => props.error_label.clone(),
    };
    let idle_content = if super::util::has_content(&props.children) {
        props.children.clone()
    } else {
        rsx! { "Copy" }
    };
    let copied_content = props
        .copied_content
        .clone()
        .unwrap_or_else(|| rsx! { "{props.copied_label}" });
    let error_content = props
        .error_content
        .clone()
        .unwrap_or_else(|| rsx! { "{props.error_label}" });
    let status = match (current, recovery_value()) {
        (CopyButtonState::Idle, _) => String::new(),
        (_, Some(_)) => format!(
            "{accessible_label} {}",
            props.recovery_label.clone().unwrap_or_default()
        ),
        (_, None) => accessible_label.clone(),
    };
    let (value, target, on_copy) = (props.value.clone(), props.target.clone(), props.on_copy);
    let (recovery_label, reset_after) = (props.recovery_label.clone(), props.reset_after);
    let (onclick, on_state_change) = (props.onclick, props.on_state_change);

    rsx! {
        button {
            aria_label: accessible_label.clone(),
            class,
            "data-slot": "copy-button",
            "data-state": current.as_str(),
            "data-ui-copy-button": "true",
            "data-ui-owner": "dioxus",
            disabled: props.disabled,
            r#type: "button",
            onclick: move |event| {
                if let Some(handler) = onclick {
                    handler.call(event);
                }

                let id = *operation.peek() + 1;
                operation.set(id);
                let (value, target, recovery_label) = (value.clone(), target.clone(), recovery_label.clone());

                spawn(async move {
                    let text = match (value, target) {
                        (Some(value), _) => Some(value),
                        (None, Some(selector)) => read_selector_text(selector).await,
                        (None, None) => None,
                    };
                    let copied = match (&text, on_copy) {
                        (None, _) => false,
                        (Some(text), Some(copy)) => copy.call(text.clone()),
                        (Some(text), None) => write_clipboard(text.clone()).await,
                    };

                    if *operation.peek() != id {
                        return;
                    }

                    let next = if copied { CopyButtonState::Copied } else { CopyButtonState::Error };
                    state.set(next);
                    recovery_value.set(if copied { None } else { recovery_label.and(text) });

                    if let Some(handler) = on_state_change {
                        handler.call(next);
                    }

                    sleep(Duration::from_millis(reset_after)).await;

                    if *operation.peek() == id {
                        state.set(CopyButtonState::Idle);
                    }
                });
            },
            ..props.attributes,
            span { class: "ui-button__content",
                span { aria_hidden: "true", "data-slot": "copy-idle", hidden: current != CopyButtonState::Idle, {idle_content} }
                span { aria_hidden: "true", "data-slot": "copy-copied", hidden: current != CopyButtonState::Copied, {copied_content} }
                span { aria_hidden: "true", "data-slot": "copy-error", hidden: current != CopyButtonState::Error, {error_content} }
            }
        }
        if let Some(recovery_label) = props.recovery_label {
            span { aria_live: "polite", class: "ui-sr-only", role: "status", "{status}" }
            if let Some(text) = recovery_value() {
                label { class: "ui-copy-button__recovery",
                    span { "{recovery_label}" }
                    Textarea { aria_label: recovery_label.clone(), readonly: true, rows: 3, value: text }
                }
            }
        }
    }
}
