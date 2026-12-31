//! `Form`: a form with Lumen's spacing, a submission status, and one look for its fields.

// cspell:words onreset

use dioxus::prelude::*;

use super::FormErrors;
use super::form_workflow::{
    DEFAULT_FAILURE_MESSAGE, DEFAULT_REQUIRED_MESSAGE, ErrorState, FormConfig, FormController,
    FormFailure, FormFuture, FormState, FormValues, failure_errors, managed_status,
};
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

/// `FormPreset` values for the shared web form styles.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum FormPreset {
    /// The default style.
    Default,
    /// The soft style.
    Soft,
    /// The minimal style.
    Minimal,
    /// The elevated style.
    Elevated,
    /// The rounded style.
    Rounded,
}

impl FormPreset {
    /// Value of the corresponding data attribute.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Soft => "soft",
            Self::Minimal => "minimal",
            Self::Elevated => "elevated",
            Self::Rounded => "rounded",
        }
    }
}

/// `FormDensity` values for the shared web form styles.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum FormDensity {
    /// The compact style.
    Compact,
    /// The comfortable style.
    Comfortable,
    /// The spacious style.
    Spacious,
}

impl FormDensity {
    /// Value of the corresponding data attribute.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Compact => "compact",
            Self::Comfortable => "comfortable",
            Self::Spacious => "spacious",
        }
    }
}

/// How form controls draw their frame, set for a whole [`Form`] with `field_variant`.
///
/// To give another container its own look, set `data-ui-field-variant` on it to [`as_str`]. The
/// nearest container wins. Leaving it out keeps the theme's default look, which a style preset
/// may change; `Outline` always draws the box.
///
/// [`as_str`]: Self::as_str
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum FieldVariant {
    /// The box, even where the preset's default look is different.
    #[default]
    Outline,
    /// A tinted field with a full-strength bottom line.
    Filled,
    /// A bottom line without a box.
    Underline,
    /// A frame that shows on hover, focus, and error. Use it to edit content that is already
    /// there, not for a new form.
    Quiet,
    /// A tinted, rounded field without a frame until it has focus or an error.
    Soft,
    /// A recessed surface with an inner shadow.
    Inset,
}

impl FieldVariant {
    /// The `data-ui-field-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Outline => "outline",
            Self::Filled => "filled",
            Self::Underline => "underline",
            Self::Quiet => "quiet",
            Self::Soft => "soft",
            Self::Inset => "inset",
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
    /// A managed form shows its own status while this is `Idle`.
    #[props(default)]
    pub status: FormStatus,
    /// Receives the values and starts the request. It resolves to field or form errors to show
    /// them, to no errors for success, or to a [`FormFailure`](crate::FormFailure). Setting it, or
    /// `validate` or `errors`, makes the form run validation and submission itself.
    pub submit: Option<Callback<FormValues, FormFuture>>,
    /// Rules across fields. Receives the values and returns field or form errors, or none. Runs
    /// on submit, when a field it reports on is checked, and on edits that may settle its form
    /// messages.
    pub validate: Option<Callback<FormValues, FormErrors>>,
    /// Errors the page received, such as a server function's result. They show like returned
    /// errors: each stays until its value changes.
    pub errors: Option<FormErrors>,
    /// Shown as a form error when the request fails; entered values stay. Defaults to
    /// `Something went wrong. Try again.`
    #[props(default = DEFAULT_FAILURE_MESSAGE.to_string(), into)]
    pub failure_message: String,
    /// The message of an empty required field. Defaults to `This field is required.`
    #[props(default = DEFAULT_REQUIRED_MESSAGE.to_string(), into)]
    pub required_message: String,
    /// Called after a request resolves without errors. Call `reset` on the state to start over.
    pub on_success: Option<EventHandler<FormState>>,
    /// Renders the content with the form's errors, pending state, and submit and reset handles,
    /// like lumen-react's function child. It wins over `children`.
    pub render: Option<Callback<FormState, Element>>,
    /// Adds `data-ui-form`, which opts the form into Lumen's web runtime enhancements.
    #[props(default)]
    pub enhance: bool,
    /// Coordinated field and button appearance.
    pub preset: Option<FormPreset>,
    /// Shared control sizing and spacing.
    pub density: Option<FormDensity>,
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
///
/// With `submit`, `validate`, or `errors`, the form runs itself, like lumen-react's managed
/// `Form`: a labelled [`Field`](crate::Field) validates when its control loses focus and, once
/// its error shows, on every edit. An invalid submit shows every error, fills the
/// [`ErrorSummary`](crate::ErrorSummary) and focuses it, or the first invalid control without a
/// summary. `submit` runs with the values; returned field errors stay until their value changes,
/// and a failure shows `failure_message` and keeps every value. Repeated submits do nothing
/// while a request is pending, and an edit or reset drops a pending response.
#[component]
pub fn Form(props: FormProps) -> Element {
    let native = super::number_field_host::use_scripting() == Some(false);
    let mut signals = use_context_provider(|| Signal::new(FormSignals::default()));
    let initial_errors = props.errors.clone();
    let form = use_context_provider(move || {
        FormController::new(
            initial_errors
                .map(|errors| ErrorState::returned(errors.normalized()))
                .unwrap_or_default(),
        )
    });
    let managed = props.submit.is_some() || props.validate.is_some() || props.errors.is_some();
    let config = FormConfig {
        managed,
        required_message: props.required_message.clone(),
        validate: props.validate,
    };
    let mut stored_config = form.config;

    if *stored_config.peek() != config {
        stored_config.set(config);
    }

    let pending = (form.pending)();
    let errors = form.errors();
    let succeeded = (form.succeeded)();
    let status = if managed && props.status == FormStatus::Idle {
        managed_status(pending, &errors, succeeded)
    } else {
        props.status
    };
    let mut last_status = use_hook(|| CopyValue::new(status));

    // Count transitions into `Success` (not a form that mounts as successful), like lumen-react's
    // observer on `data-status`.
    use_effect(use_reactive((&status,), move |(status,)| {
        if *last_status.peek() == status {
            return;
        }

        last_status.set(status);

        if status == FormStatus::Success {
            signals.write().successes += 1;
        }
    }));

    // Errors from the page replace the current ones when they change. The first ones render
    // with the form; the effect links them to the controls once the fields have registered.
    let mut received = use_hook(|| CopyValue::new((false, props.errors.clone())));
    use_effect(use_reactive((&props.errors,), move |(next,)| {
        let (mounted, last) = received.peek().clone();

        if mounted && last == next {
            return;
        }

        received.set((true, next.clone()));

        match next {
            Some(next) => {
                let shown = form.receive(&next);

                if mounted && !shown.is_empty() {
                    form.focus_errors(&shown);
                }
            }
            None if last.is_some() => {
                form.receive(&FormErrors::default());
            }
            None => {}
        }
    }));

    let reset = use_callback(move |()| {
        form.reset(true);
        signals.write().resets += 1;
    });
    let mut submit_handle = use_hook(|| CopyValue::new(None::<Callback<()>>));
    let failure_message = props.failure_message.clone();
    let (submit, on_success) = (props.submit, props.on_success);
    // Returns whether the form handled the submission, so the native one must not run.
    let run = use_callback(move |values: FormValues| -> bool {
        let (mut pending, mut succeeded, mut generation) =
            (form.pending, form.succeeded, form.generation);

        if *pending.peek() {
            return true;
        }

        let (invalid, validated) = form.validate_all(&values);

        if !invalid.is_empty() {
            form.show_checked(invalid.clone(), validated);
            form.focus_errors(&invalid);

            return true;
        }

        if !form.state.peek().errors.is_empty() {
            form.show_checked(FormErrors::default(), Vec::new());
        }

        // Valid without a request: the browser submits natively.
        let Some(submit) = submit else {
            return false;
        };

        let attempt = *generation.peek() + 1;

        generation.set(attempt);
        pending.set(true);

        if *succeeded.peek() {
            succeeded.set(false);
        }

        let request = submit.call(values);
        let failure = failure_errors(&failure_message);

        spawn(async move {
            let result = request.await;

            // An edit, reset or newer attempt makes this response stale.
            if *form.generation.peek() != attempt {
                return;
            }

            pending.set(false);

            let next = match result {
                Ok(next) => next.normalized(),
                Err(FormFailure) => failure,
            };

            if !next.is_empty() {
                let shown = form.receive(&next);

                form.focus_errors(&shown);

                return;
            }

            form.show_checked(FormErrors::default(), Vec::new());
            succeeded.set(true);

            if let (Some(on_success), Some(submit)) = (on_success, *submit_handle.peek()) {
                on_success.call(FormState {
                    errors: FormErrors::default(),
                    pending: false,
                    status: FormStatus::Success,
                    submit,
                    reset,
                });
            }
        });

        true
    });
    let submit_now = use_callback(move |()| {
        run.call(form.reported_values());
    });

    if *submit_handle.peek() != Some(submit_now) {
        submit_handle.set(Some(submit_now));
    }

    let class = compose([Some("ui-form"), props.class.as_deref()]);
    let aria_busy = props
        .aria_busy
        .or((status == FormStatus::Submitting).then_some(true))
        .map(|busy| if busy { "true" } else { "false" });
    let (onsubmit, onreset, oninput, onchange) =
        (props.onsubmit, props.onreset, props.oninput, props.onchange);
    // Native constraints such as `type="email"`, `pattern`, or `min` still run before the submit
    // event, like `DialogForm`. Pass `novalidate: true` to validate only in Rust.
    let attributes = props.attributes;

    let content = match props.render {
        Some(render) => render.call(FormState {
            errors,
            pending,
            status,
            submit: submit_now,
            reset,
        }),
        None => props.children,
    };
    let epoch = (form.epoch)();
    // `rsx!` reads a key only from a template root, so the keyed fragment gets its own template.
    // A new epoch then changes the key of the form's single child, and the diff remounts it.
    let content = rsx! {
        Fragment { key: "{epoch}", {content} }
    };

    rsx! {
        form {
            aria_busy,
            class,
            "data-status": status.as_str(),
            "data-ui-dioxus-native": native.then_some("true"),
            "data-ui-form-preset": props.preset.map(FormPreset::as_str),
            "data-ui-density": props.density.map(FormDensity::as_str),
            "data-ui-field-variant": props.field_variant.map(FieldVariant::as_str),
            "data-ui-form": props.enhance.then_some("true"),
            "data-ui-label-placement": props.label_placement.map(LabelPlacement::as_str),
            onsubmit: move |event: FormEvent| {
                if let Some(handler) = onsubmit {
                    handler.call(event.clone());
                }

                // An `onsubmit` that prevents the default handles the form itself.
                if !managed || !event.default_action_enabled() {
                    return;
                }

                if run.call(form.submitted_values(event.values())) {
                    event.prevent_default();
                }
            },
            onreset: move |event: FormEvent| {
                if let Some(handler) = onreset {
                    handler.call(event.clone());
                }

                // The browser cannot reset the internal state of custom controls.
                if event.default_action_enabled() {
                    signals.write().resets += 1;
                    form.reset(managed);
                }
            },
            oninput: move |event| {
                form.invalidate_request();
                if let Some(handler) = oninput {
                    handler.call(event);
                }
            },
            onchange: move |event| {
                if let Some(handler) = onchange {
                    handler.call(event);
                }
            },
            ..attributes,
            {content}
        }
    }
}
