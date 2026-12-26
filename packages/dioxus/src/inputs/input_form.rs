//! `Form`: a form with Lumen's spacing, a submission status, and one look for its fields.

// cspell:words onreset

use dioxus::prelude::*;

use crate::class::compose;

/// Where a [`Form`] is in its submission, also its `data-status` value.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum FormStatus {
    /// Nothing is happening.
    #[default]
    Idle,
    /// The values are being checked.
    Validating,
    /// The values are being sent. The form sets `aria-busy="true"`.
    Submitting,
    /// The submission succeeded. Password fields in the form hide their text again.
    Success,
    /// The submission failed.
    Error,
}

impl FormStatus {
    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Idle => "idle",
            Self::Validating => "validating",
            Self::Submitting => "submitting",
            Self::Success => "success",
            Self::Error => "error",
        }
    }
}

/// How form controls draw their frame, set for a whole [`Form`] with `field_variant`.
///
/// To give another container its own look, set `data-ui-field-variant` on it to [`as_str`]. The
/// nearest container wins.
///
/// [`as_str`]: Self::as_str
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum FieldVariant {
    /// The default box.
    #[default]
    Outline,
    /// A tinted field with a full-strength bottom line.
    Filled,
    /// A bottom line without a box.
    Underline,
    /// A frame that shows on hover, focus, and error. Use it to edit content that is already
    /// there, not for a new form.
    Quiet,
}

impl FieldVariant {
    /// The `data-ui-field-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Outline => "outline",
            Self::Filled => "filled",
            Self::Underline => "underline",
            Self::Quiet => "quiet",
        }
    }
}

/// Where the visible label of a [`Field`](crate::Field) sits, set for a whole [`Form`] with
/// `label_placement`.
///
/// To place the labels of another container, set `data-ui-label-placement` on it to [`as_str`].
///
/// [`as_str`]: Self::as_str
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum LabelPlacement {
    /// Above the control.
    #[default]
    Top,
    /// Inside the frame, above the value. Controls without a single frame, such as checkboxes,
    /// keep the label on top.
    Inside,
    /// Beside the control on the start side, and above it in narrow containers.
    Start,
}

impl LabelPlacement {
    /// The `data-ui-label-placement` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Top => "top",
            Self::Inside => "inside",
            Self::Start => "start",
        }
    }
}

/// Events a [`Form`] shares with the controls inside it: how many times the status became
/// `Success` and how many times the form was reset. A [`PasswordField`](crate::PasswordField)
/// hides its text when either changes.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub(crate) struct FormSignals {
    pub(crate) successes: u64,
    pub(crate) resets: u64,
}

/// The counters of the enclosing [`Form`], read reactively, or `None` outside a form.
pub(crate) fn use_form_signals() -> Option<FormSignals> {
    try_use_context::<Signal<FormSignals>>().map(|signals| *signals.read())
}

/// Props for [`Form`].
#[derive(Props, Clone, PartialEq)]
pub struct FormProps {
    /// Submission status, exposed as `data-status`. `Submitting` also sets `aria-busy="true"`.
    #[props(default)]
    pub status: FormStatus,
    /// Adds `data-ui-form`, which opts the form into Lumen's web runtime enhancements.
    #[props(default)]
    pub enhance: bool,
    /// Look of every field in the form. Leave it out to inherit the nearest container's look.
    pub field_variant: Option<FieldVariant>,
    /// Label position of every field in the form. Leave it out to inherit it.
    pub label_placement: Option<LabelPlacement>,
    /// Overrides the `aria-busy` value that `status` implies.
    pub aria_busy: Option<bool>,
    /// Fires when the form is submitted. Call `prevent_default` to handle it in the app.
    pub onsubmit: Option<EventHandler<FormEvent>>,
    /// Fires when the form is reset.
    pub onreset: Option<EventHandler<FormEvent>>,
    /// Fires on every edit inside the form.
    pub oninput: Option<EventHandler<FormEvent>>,
    /// Fires when a control inside the form commits a change.
    pub onchange: Option<EventHandler<FormEvent>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<form>` or global attribute, such as `action`, `method`, or `novalidate`.
    #[props(extends = GlobalAttributes, extends = form)]
    pub attributes: Vec<Attribute>,
    /// Fields and actions.
    pub children: Element,
}

/// A form with Lumen's vertical rhythm and a `data-status` hook for submission states.
#[component]
pub fn Form(props: FormProps) -> Element {
    let mut signals = use_context_provider(|| Signal::new(FormSignals::default()));
    let mut last_status = use_hook(|| CopyValue::new(props.status));

    // Count transitions into `Success` (not a form that mounts as successful), like lumen-react's
    // observer on `data-status`.
    use_effect(use_reactive((&props.status,), move |(status,)| {
        if *last_status.peek() == status {
            return;
        }

        last_status.set(status);

        if status == FormStatus::Success {
            signals.write().successes += 1;
        }
    }));

    let class = compose([Some("ui-form"), props.class.as_deref()]);
    let aria_busy = props
        .aria_busy
        .or((props.status == FormStatus::Submitting).then_some(true))
        .map(|busy| if busy { "true" } else { "false" });
    let (onsubmit, onreset, oninput, onchange) =
        (props.onsubmit, props.onreset, props.oninput, props.onchange);

    rsx! {
        form {
            aria_busy,
            class,
            "data-status": props.status.as_str(),
            "data-ui-field-variant": props.field_variant.map(FieldVariant::as_str),
            "data-ui-form": props.enhance.then_some("true"),
            "data-ui-label-placement": props.label_placement.map(LabelPlacement::as_str),
            onsubmit: move |event| {
                if let Some(handler) = onsubmit {
                    handler.call(event);
                }
            },
            onreset: move |event| {
                signals.write().resets += 1;

                if let Some(handler) = onreset {
                    handler.call(event);
                }
            },
            oninput: move |event| {
                if let Some(handler) = oninput {
                    handler.call(event);
                }
            },
            onchange: move |event| {
                if let Some(handler) = onchange {
                    handler.call(event);
                }
            },
            ..props.attributes,
            {props.children}
        }
    }
}
