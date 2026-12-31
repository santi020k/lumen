//! The workflow behind a managed [`Form`](crate::Form) and a labelled [`Field`](crate::Field):
//! values, validation, errors, the pending request, reset, and error focus.
//!
//! lumen-react reads every value and constraint from the DOM. lumen-dioxus keeps them in Rust:
//! controls report their values to the enclosing form, and fields register their name, label,
//! `required` flag, and rule. So the same rules run on the web, on desktop and mobile, and on
//! Dioxus Native, which has no DOM to read.

use std::future::Future;
use std::pin::Pin;
use std::rc::Rc;
use std::time::Duration;

use dioxus::prelude::*;

use super::input_form::FormStatus;
use super::{FormErrors, FormFieldError};
use crate::time::sleep;

/// The message a failed request shows by default, like lumen-core's `lumenFormFailureMessage`.
pub(crate) const DEFAULT_FAILURE_MESSAGE: &str = "Something went wrong. Try again.";

/// The message of an empty required field by default, like lumen-core's English `required`.
pub(crate) const DEFAULT_REQUIRED_MESSAGE: &str = "This field is required.";

/// The values a form submitted, like the `FormData` lumen-react passes to `submit`.
///
/// On the web, desktop, and mobile they come from the submit event, in form order. Where a
/// submission has no event values, as on Dioxus Native or through
/// [`FormState::submit`], a [`Form`](crate::Form) uses the values its controls reported instead.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct FormValues(pub(crate) Vec<(String, FormValue)>);

impl FormValues {
    /// Every submitted entry, in form order, files included.
    pub fn entries(&self) -> &[(String, FormValue)] {
        &self.0
    }

    /// The first text value submitted under `name`.
    pub fn get(&self, name: &str) -> Option<&str> {
        self.0.iter().find_map(|(key, value)| match value {
            FormValue::Text(text) if key == name => Some(text.as_str()),
            _ => None,
        })
    }

    /// Every text value submitted under `name`, such as the checked boxes of a group.
    pub fn get_all(&self, name: &str) -> Vec<&str> {
        self.0
            .iter()
            .filter_map(|(key, value)| match value {
                FormValue::Text(text) if key == name => Some(text.as_str()),
                _ => None,
            })
            .collect()
    }

    /// Text values from `(name, value)` pairs, as a test or a Dioxus Native app builds them.
    pub fn from_text<N: Into<String>, V: Into<String>>(
        entries: impl IntoIterator<Item = (N, V)>,
    ) -> Self {
        Self(
            entries
                .into_iter()
                .map(|(name, value)| (name.into(), FormValue::Text(value.into())))
                .collect(),
        )
    }
}

impl From<Vec<(String, FormValue)>> for FormValues {
    fn from(entries: Vec<(String, FormValue)>) -> Self {
        Self(entries)
    }
}

/// A failed [`Form`](crate::Form) request, like a rejected `submit` promise in lumen-react. The
/// form keeps every value and shows its `failure_message`.
///
/// Any [`std::error::Error`] converts into it, so `?` works inside a request.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct FormFailure;

impl<E: std::error::Error> From<E> for FormFailure {
    fn from(_: E) -> Self {
        Self
    }
}

/// What a [`Form`](crate::Form) request resolves to: field and form errors to show, no errors for
/// success, or a [`FormFailure`].
pub type FormResult = Result<FormErrors, FormFailure>;

/// The request a [`Form`](crate::Form)'s `submit` callback starts. Return
/// `Box::pin(async move { ... })` from a closure annotated `-> FormFuture`.
pub type FormFuture = Pin<Box<dyn Future<Output = FormResult>>>;

/// What a managed [`Form`](crate::Form) hands its `render` function and its `on_success` handler,
/// like the state lumen-react passes to a function child.
#[derive(Clone, Debug, PartialEq)]
pub struct FormState {
    /// The errors on show: failed checks, returned errors, or the failure message.
    pub errors: FormErrors,
    /// True while the request runs. Pass it to the submit [`Button`](crate::Button)'s `loading`.
    pub pending: bool,
    /// The status the form shows as `data-status`.
    pub status: FormStatus,
    /// Validates and submits the form with the values its controls reported. Dioxus Native has no
    /// submit events, so call it from the submit button's `onclick` after `prevent_default()`.
    pub submit: Callback<()>,
    /// Clears the errors, drops a pending response, restores the reported values, and remounts the
    /// form's content so uncontrolled controls start over. Controlled values are yours to reset.
    pub reset: Callback<()>,
}

/// Why a single field is checked.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum CheckReason {
    /// The control lost focus.
    Blur,
    /// The value changed while the field showed an error.
    Edit,
}

/// The errors a form shows and where they came from.
#[derive(Clone, Debug, Default, PartialEq)]
pub(crate) struct ErrorState {
    /// Normalized errors, field messages in field order.
    pub(crate) errors: FormErrors,
    /// Fields whose message came from `submit` or `errors`; a blur leaves those in place, because
    /// "That email is taken" stays true while the value hasn't changed.
    returned: Vec<String>,
    /// Form messages that `validate` reported, which an edit can settle.
    validated: Vec<String>,
}

impl ErrorState {
    /// Errors a request or the page returned: they hold until their value changes.
    pub(crate) fn returned(errors: FormErrors) -> Self {
        let returned = errors
            .fields
            .iter()
            .map(|error| error.name.clone())
            .collect();

        Self {
            errors,
            returned,
            validated: Vec::new(),
        }
    }

    /// Errors a submit attempt found before sending anything. `validated` lists the form messages
    /// that came from `validate`.
    pub(crate) fn checked(errors: FormErrors, validated: Vec<String>) -> Self {
        Self {
            errors,
            returned: Vec::new(),
            validated,
        }
    }

    /// The message shown for `name`.
    pub(crate) fn field(&self, name: &str) -> Option<&FormFieldError> {
        self.errors.fields.iter().find(|error| error.name == name)
    }
}

/// The message one field shows: an empty required value first, then its own rule.
pub(crate) fn field_message(
    required: bool,
    value: &str,
    rule: Option<String>,
    required_message: &str,
) -> Option<String> {
    if required && value.trim().is_empty() {
        return Some(required_message.to_string());
    }

    rule.map(|message| message.trim().to_string())
        .filter(|message| !message.is_empty())
}

/// Sorts field errors as their fields registered; errors of unknown fields go last, in order.
pub(crate) fn in_field_order(fields: &mut [FormFieldError], order: &[String]) {
    fields.sort_by_key(|error| {
        order
            .iter()
            .position(|name| *name == error.name)
            .unwrap_or(order.len())
    });
}

/// Gives each field error the control id of its field when it has none.
pub(crate) fn link_controls(errors: &mut FormErrors, controls: &[(String, String)]) {
    for error in &mut errors.fields {
        if error.control_id.is_none() {
            error.control_id = controls
                .iter()
                .find(|(name, _)| *name == error.name)
                .map(|(_, id)| id.clone());
        }
    }
}

/// One error per field: the field's own check wins over what `validate` says about it.
pub(crate) fn merge_checks(checks: Vec<FormFieldError>, rules: &FormErrors) -> FormErrors {
    let rules = rules.normalized();
    let mut fields = checks;

    for error in rules.fields {
        if !fields.iter().any(|item| item.name == error.name) {
            fields.push(error);
        }
    }

    FormErrors {
        fields,
        form: rules.form,
    }
}

/// The state after one field was checked again, like lumen-react's `applyCheck`.
pub(crate) fn apply_check(
    state: &ErrorState,
    name: &str,
    reason: CheckReason,
    next: Option<FormFieldError>,
    order: &[String],
) -> ErrorState {
    let current = state.field(name);

    if current.is_none() && next.is_none() {
        return state.clone();
    }

    if current.is_some()
        && next.is_none()
        && reason == CheckReason::Blur
        && state.returned.iter().any(|item| item == name)
    {
        return state.clone();
    }

    let kept_id = current.and_then(|error| error.control_id.clone());
    let mut fields: Vec<FormFieldError> = state
        .errors
        .fields
        .iter()
        .filter(|error| error.name != name)
        .cloned()
        .collect();

    if let Some(mut error) = next {
        if error.control_id.is_none() {
            error.control_id = kept_id;
        }

        fields.push(error);
    }

    in_field_order(&mut fields, order);

    ErrorState {
        errors: FormErrors {
            fields,
            form: state.errors.form.clone(),
        },
        returned: state
            .returned
            .iter()
            .filter(|item| *item != name)
            .cloned()
            .collect(),
        validated: state.validated.clone(),
    }
}

/// Drops the form messages `validate` reported before and no longer reports.
pub(crate) fn settle_form_messages(state: &ErrorState, reported: &[String]) -> ErrorState {
    let settled: Vec<&String> = state
        .validated
        .iter()
        .filter(|message| !reported.contains(message))
        .collect();

    if settled.is_empty() {
        return state.clone();
    }

    ErrorState {
        errors: FormErrors {
            fields: state.errors.fields.clone(),
            form: state
                .errors
                .form
                .iter()
                .filter(|message| !settled.contains(message))
                .cloned()
                .collect(),
        },
        returned: state.returned.clone(),
        validated: state
            .validated
            .iter()
            .filter(|message| reported.contains(message))
            .cloned()
            .collect(),
    }
}

/// The values to validate and submit: the event's entries, then reported values the event lacks.
pub(crate) fn merge_values(event: Vec<(String, FormValue)>, reported: &[ValueEntry]) -> FormValues {
    let mut entries = event;
    let event_len = entries.len();

    for entry in reported {
        let Some(current) = &entry.current else {
            continue;
        };
        // The browser already includes all successful controls for a name it submitted.
        // Preserve repeated names when using the renderer-independent fallback instead.
        if entry.disabled
            || entries[..event_len]
                .iter()
                .any(|(name, _)| *name == entry.name)
        {
            continue;
        }
        entries.push((entry.name.clone(), FormValue::Text(current.clone())));
    }

    FormValues(entries)
}

/// The form-level error a failed request shows; a blank message falls back to the default.
pub(crate) fn failure_errors(message: &str) -> FormErrors {
    let message = message.trim();
    let message = if message.is_empty() {
        DEFAULT_FAILURE_MESSAGE
    } else {
        message
    };

    FormErrors {
        fields: Vec::new(),
        form: vec![message.to_string()],
    }
}

/// The `data-status` of a managed form.
pub(crate) fn managed_status(pending: bool, errors: &FormErrors, succeeded: bool) -> FormStatus {
    if pending {
        FormStatus::Submitting
    } else if !errors.is_empty() {
        FormStatus::Error
    } else if succeeded {
        FormStatus::Success
    } else {
        FormStatus::Idle
    }
}

/// A field that registered with its form.
#[derive(Clone, PartialEq)]
pub(crate) struct FieldEntry {
    pub(crate) key: usize,
    pub(crate) name: String,
    pub(crate) control_id: Option<String>,
    pub(crate) label: Option<String>,
    pub(crate) required: bool,
    pub(crate) rule: Option<Callback<String, Option<String>>>,
}

/// The value a control reported under a name: the first one it reported, and the current one.
/// `None` means nothing is submitted, as for an unchecked checkbox.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct ValueEntry {
    key: usize,
    disabled: bool,
    pub(crate) name: String,
    pub(crate) initial: Option<String>,
    pub(crate) current: Option<String>,
}

/// Settings of the form that change between renders.
#[derive(Clone, PartialEq)]
pub(crate) struct FormConfig {
    pub(crate) managed: bool,
    pub(crate) required_message: String,
    pub(crate) validate: Option<Callback<FormValues, FormErrors>>,
}

impl Default for FormConfig {
    fn default() -> Self {
        Self {
            managed: false,
            required_message: DEFAULT_REQUIRED_MESSAGE.to_string(),
            validate: None,
        }
    }
}

/// Shared by a [`Form`](crate::Form) with the fields, controls, and summary inside it.
#[derive(Clone, Copy)]
pub(crate) struct FormController {
    pub(crate) state: Signal<ErrorState>,
    pub(crate) pending: Signal<bool>,
    pub(crate) succeeded: Signal<bool>,
    /// Identifies the draft and pending attempt that can receive a response.
    pub(crate) generation: CopyValue<u64>,
    /// Bumped by a programmatic reset; the form remounts its content with it.
    pub(crate) epoch: Signal<u64>,
    pub(crate) config: CopyValue<FormConfig>,
    fields: CopyValue<Vec<FieldEntry>>,
    values: CopyValue<Vec<ValueEntry>>,
    controls: CopyValue<Vec<(String, Rc<MountedData>)>>,
    summary: CopyValue<Option<Rc<MountedData>>>,
    next_key: CopyValue<usize>,
}

impl FormController {
    /// A new controller showing `initial`, inside a hook.
    pub(crate) fn new(initial: ErrorState) -> Self {
        Self {
            state: Signal::new(initial),
            pending: Signal::new(false),
            succeeded: Signal::new(false),
            generation: CopyValue::new(0),
            epoch: Signal::new(0),
            config: CopyValue::new(FormConfig::default()),
            fields: CopyValue::new(Vec::new()),
            values: CopyValue::new(Vec::new()),
            controls: CopyValue::new(Vec::new()),
            summary: CopyValue::new(None),
            next_key: CopyValue::new(0),
        }
    }

    /// Whether the form runs validation and submission itself.
    pub(crate) fn managed(self) -> bool {
        self.config.peek().managed
    }

    /// The errors on show. Reading them subscribes the component.
    pub(crate) fn errors(self) -> FormErrors {
        self.state.read().errors.clone()
    }

    /// The message shown for a field name. Reading it subscribes the component.
    pub(crate) fn field_error(self, name: &str) -> Option<String> {
        self.state
            .read()
            .field(name)
            .map(|error| error.message.clone())
    }

    /// The generated required message needs the field label in a list of errors.
    /// The inline error stays short, and custom messages keep their own wording.
    pub(crate) fn summary_message(self, error: &FormFieldError) -> Option<String> {
        if error.message != self.config.peek().required_message {
            return None;
        }
        let fields = self.fields.peek();
        let label = fields
            .iter()
            .find(|field| field.name == error.name)?
            .label
            .as_deref()?;
        Some(format!("{label}: {}", error.message))
    }

    /// A key for a new field registration.
    pub(crate) fn next_key(self) -> usize {
        let mut next = self.next_key;
        let key = *next.peek();

        next.set(key + 1);

        key
    }

    /// Adds or replaces a field's registration.
    pub(crate) fn register(self, entry: FieldEntry) {
        let mut fields = self.fields;
        let mut list = fields.write();

        match list.iter().position(|item| item.key == entry.key) {
            Some(index) if list[index] != entry => list[index] = entry,
            Some(_) => {}
            None => list.push(entry),
        }
    }

    /// Removes a field's registration. It may run while the form itself unmounts.
    pub(crate) fn unregister(self, key: usize) {
        let mut fields = self.fields;

        if let Ok(mut list) = fields.try_write() {
            list.retain(|item| item.key != key);
        }
    }

    fn order(self) -> Vec<String> {
        self.fields
            .peek()
            .iter()
            .map(|entry| entry.name.clone())
            .collect()
    }

    fn control_ids(self) -> Vec<(String, String)> {
        self.fields
            .peek()
            .iter()
            .filter_map(|entry| Some((entry.name.clone(), entry.control_id.clone()?)))
            .collect()
    }

    /// Remove just this control, even when other controls have the same name.
    fn forget_value(self, key: usize) {
        let mut values = self.values;
        if let Ok(mut list) = values.try_write() {
            list.retain(|entry| entry.key != key);
        }
    }

    fn set_value(self, key: usize, name: &str, value: Option<String>, disabled: bool) {
        let mut values = self.values;
        let mut list = values.write();
        if let Some(entry) = list
            .iter_mut()
            .find(|entry| entry.key == key && entry.name == name)
        {
            entry.current = value;
            entry.disabled = disabled;
        } else {
            list.retain(|entry| entry.key != key);
            list.push(ValueEntry {
                key,
                name: name.to_owned(),
                initial: value.clone(),
                current: value,
                disabled,
            });
        }
    }

    /// Disables or enables a reported control and keeps the value the user may have edited since.
    fn set_disabled(self, key: usize, name: &str, value: Option<String>, disabled: bool) {
        let mut values = self.values;
        let mut list = values.write();
        if let Some(entry) = list
            .iter_mut()
            .find(|entry| entry.key == key && entry.name == name)
        {
            entry.disabled = disabled;
        } else {
            drop(list);
            self.set_value(key, name, value, disabled);
        }
    }

    /// Ignore any pending response for a draft the user has since changed.
    pub(crate) fn invalidate_request(self) {
        let mut pending = self.pending;
        if *pending.peek() {
            let mut generation = self.generation;
            let next = generation.peek().wrapping_add(1);
            generation.set(next);
            pending.set(false);
        }
    }

    fn edit(self, key: usize, name: &str, value: Option<String>, disabled: bool) {
        self.set_value(key, name, value, disabled);
        self.invalidate_request();
        let mut succeeded = self.succeeded;

        if *succeeded.peek() {
            succeeded.set(false);
        }

        if !self.managed() {
            return;
        }

        let shown = self.state.peek().field(name).is_some();

        if shown {
            self.check(name, CheckReason::Edit);
        }

        if !self.state.peek().validated.is_empty() {
            let reported = self.run_rules(&self.reported_values()).form;
            let next = settle_form_messages(&self.state.peek(), &reported);
            let mut state = self.state;

            if *state.peek() != next {
                state.set(next);
            }
        }
    }

    /// The control under `name` lost focus.
    pub(crate) fn blur(self, name: &str) {
        if self.managed() {
            self.check(name, CheckReason::Blur);
        }
    }

    /// Checks one field again and applies the result.
    fn check(self, name: &str, reason: CheckReason) {
        let values = self.reported_values();
        let next = self.check_field(name, &values).or_else(|| {
            self.run_rules(&values)
                .fields
                .into_iter()
                .find(|error| error.name == name)
        });
        let next = next.map(|mut error| {
            if error.control_id.is_none() {
                error.control_id = self
                    .control_ids()
                    .into_iter()
                    .find(|(field, _)| field == name)
                    .map(|(_, id)| id);
            }

            error
        });
        let updated = apply_check(&self.state.peek(), name, reason, next, &self.order());
        let mut state = self.state;

        if *state.peek() != updated {
            state.set(updated);
        }
    }

    /// The registered field's own check: `required`, then its rule.
    fn check_field(self, name: &str, values: &FormValues) -> Option<FormFieldError> {
        let entry = self
            .fields
            .peek()
            .iter()
            .find(|entry| entry.name == name)
            .cloned()?;
        let controls = self.values.peek();
        let mut named = controls
            .iter()
            .filter(|control| control.name == name)
            .peekable();
        if named.peek().is_some() && named.all(|control| control.disabled) {
            return None;
        }
        drop(controls);
        let value = values.get(name).unwrap_or_default().to_string();
        let rule = if entry.required && value.trim().is_empty() {
            None
        } else {
            entry.rule.and_then(|rule| rule.call(value.clone()))
        };
        let message = field_message(
            entry.required,
            &value,
            rule,
            &self.config.peek().required_message,
        )?;
        let mut error = FormFieldError::new(name, message);

        error.control_id = entry.control_id;

        Some(error)
    }

    /// What the form's `validate` reports, normalized.
    fn run_rules(self, values: &FormValues) -> FormErrors {
        let validate = self.config.peek().validate;

        validate
            .map(|validate| validate.call(values.clone()).normalized())
            .unwrap_or_default()
    }

    /// The values the controls reported.
    pub(crate) fn reported_values(self) -> FormValues {
        merge_values(Vec::new(), &self.values.peek())
    }

    /// The event's values completed with reported ones.
    pub(crate) fn submitted_values(self, event: Vec<(String, FormValue)>) -> FormValues {
        merge_values(event, &self.values.peek())
    }

    /// Every field's check and the form's rules, as the errors to show.
    pub(crate) fn validate_all(self, values: &FormValues) -> (FormErrors, Vec<String>) {
        let names = self.order();
        let checks = names
            .iter()
            .filter_map(|name| self.check_field(name, values))
            .collect();
        let rules = self.run_rules(values);
        let validated = rules.form.clone();
        let mut errors = merge_checks(checks, &rules);

        in_field_order(&mut errors.fields, &names);
        link_controls(&mut errors, &self.control_ids());

        (errors, validated)
    }

    /// Shows errors that a request or the page returned.
    pub(crate) fn receive(self, errors: &FormErrors) -> FormErrors {
        self.invalidate_request();
        let mut errors = errors.normalized();

        in_field_order(&mut errors.fields, &self.order());
        link_controls(&mut errors, &self.control_ids());

        let mut state = self.state;

        state.set(ErrorState::returned(errors.clone()));

        errors
    }

    /// Shows errors a submit attempt found.
    pub(crate) fn show_checked(self, errors: FormErrors, validated: Vec<String>) {
        let mut state = self.state;

        state.set(ErrorState::checked(errors, validated));
    }

    /// Clears the errors and drops a pending response; `remount` also starts the content over.
    pub(crate) fn reset(self, remount: bool) {
        let mut generation = self.generation;
        let next = *generation.peek() + 1;

        generation.set(next);

        let (mut state, mut pending, mut succeeded) = (self.state, self.pending, self.succeeded);

        if *state.peek() != ErrorState::default() {
            state.set(ErrorState::default());
        }

        if *pending.peek() {
            pending.set(false);
        }

        if *succeeded.peek() {
            succeeded.set(false);
        }

        let mut values = self.values;

        for entry in values.write().iter_mut() {
            entry.current = entry.initial.clone();
        }

        if remount {
            let mut epoch = self.epoch;
            let next = *epoch.peek() + 1;

            epoch.set(next);
        }
    }

    /// Remembers a mounted control so error focus can reach it.
    pub(crate) fn mount_control(self, id: String, data: Rc<MountedData>) {
        let mut controls = self.controls;
        let mut list = controls.write();

        list.retain(|(known, _)| *known != id);
        list.push((id, data));
    }

    /// Forgets an unmounted control. It may run while the form itself unmounts.
    pub(crate) fn unmount_control(self, id: &str) {
        let mut controls = self.controls;

        if let Ok(mut list) = controls.try_write() {
            list.retain(|(known, _)| known != id);
        }
    }

    /// The mounted control with this id.
    pub(crate) fn control(self, id: &str) -> Option<Rc<MountedData>> {
        self.controls
            .peek()
            .iter()
            .find(|(known, _)| known == id)
            .map(|(_, data)| Rc::clone(data))
    }

    /// Remembers the mounted `ErrorSummary` that focus goes to first.
    pub(crate) fn set_summary(self, summary: Option<Rc<MountedData>>) {
        let mut stored = self.summary;

        stored.set(summary);
    }

    /// Forgets an unmounted `ErrorSummary`. It may run while the form itself unmounts.
    pub(crate) fn clear_summary(self) {
        let mut stored = self.summary;

        if let Ok(mut summary) = stored.try_write() {
            *summary = None;
        }
    }

    /// After the errors render, focuses the `ErrorSummary`, else the first error's control.
    pub(crate) fn focus_errors(self, errors: &FormErrors) {
        let target = errors
            .fields
            .iter()
            .find_map(|error| self.control(error.control_id.as_deref()?));
        let summary = Option::clone(&*self.summary.peek());

        spawn(async move {
            // Let the summary and the re-enabled actions render before moving focus.
            sleep(Duration::ZERO).await;

            if let Some(summary) = summary
                && summary.set_focus(true).await.is_ok()
            {
                return;
            }

            if let Some(control) = target {
                let _ = control.set_focus(true).await;
            }
        });
    }
}

/// The enclosing [`Form`](crate::Form)'s controller, or `None` outside a form.
pub(crate) fn use_form_controller() -> Option<FormController> {
    try_use_context::<FormController>()
}

/// Whether an enclosing disabled [`FieldGroup`](crate::FieldGroup) disables the controls in it,
/// as a disabled `<fieldset>` does. Renderers without a DOM need it to leave them out too.
#[derive(Clone, Copy)]
struct InheritedDisabled(Memo<bool>);

/// Shares `disabled`, or a disabled enclosing group, with the controls inside.
pub(crate) fn use_inherited_disabled_provider(disabled: bool) {
    let parent = try_use_context::<InheritedDisabled>();
    let inherited = use_memo(use_reactive((&disabled,), move |(disabled,)| {
        disabled || parent.is_some_and(|parent| *parent.0.read())
    }));

    use_context_provider(|| InheritedDisabled(inherited));
}

/// Whether an enclosing group disables this control. Reading it subscribes the component.
fn use_inherited_disabled() -> bool {
    try_use_context::<InheritedDisabled>().is_some_and(|inherited| *inherited.0.read())
}

/// Reports a control's value to its form under `name`: the starting value once, then each value
/// the app passes while it is controlled. With `edits`, a later value counts as an edit by the
/// user, for a [`Field`](crate::Field) `value` that mirrors a control that doesn't report itself.
pub(crate) fn use_report_value(
    form: Option<&FormController>,
    name: Option<String>,
    value: Option<String>,
    edits: bool,
    disabled: bool,
) -> Callback<Option<String>> {
    let form = form.copied();
    // Always call the hook, so toggling `disabled` keeps the hook order.
    let inherited = use_inherited_disabled();
    let disabled = disabled || inherited;
    let key = use_hook(move || form.map(FormController::next_key));
    let mut last = use_hook(|| CopyValue::new(None::<(String, Option<String>, bool)>));
    let mut mounted = use_hook(|| CopyValue::new(false));
    use_drop(move || {
        if let (Some(form), Some(key)) = (form, key) {
            form.forget_value(key);
        }
    });
    let mut edit = None;
    if let (Some(form), Some(key)) = (form, key) {
        let previous = last.peek().clone();
        let next = name.clone().map(|name| (name, value, disabled));
        if previous != next {
            if let Some((name, value, disabled)) = &next {
                // A picker may have no value on mount. Its first selection is still an edit.
                // Disabling or enabling the control alone is not.
                if edits
                    && *mounted.peek()
                    && previous
                        .as_ref()
                        .is_none_or(|(known, known_value, _)| known == name && known_value != value)
                {
                    edit = Some((name.clone(), value.clone(), *disabled));
                } else if previous
                    .as_ref()
                    .is_some_and(|(known, known_value, _)| known == name && known_value == value)
                {
                    // Only `disabled` changed. An uncontrolled control keeps what the user typed.
                    form.set_disabled(key, name, value.clone(), *disabled);
                } else {
                    form.set_value(key, name, value.clone(), *disabled);
                }
            } else if edits && let Some((name, _, _)) = previous {
                edit = Some((name, None, disabled));
            } else {
                form.forget_value(key);
            }
            last.set(next);
        }
        mounted.set(true);
    }
    // An edit may show or clear errors, which must not happen while rendering.
    use_effect(use_reactive((&edit,), move |(edit,)| {
        if let (Some(form), Some(key), Some((name, value, disabled))) = (form, key, edit) {
            form.edit(key, &name, value, disabled);
        }
    }));
    use_callback(move |value| {
        if !disabled && let (Some(form), Some(key), Some(name)) = (form, key, name.as_deref()) {
            form.edit(key, name, value, disabled);
        }
    })
}

/// Remembers the id under which a control registered for error focus, and forgets it when the
/// control unmounts.
pub(crate) fn use_control_mount(form: Option<&FormController>) -> CopyValue<Option<String>> {
    let form = form.copied();
    let mounted = use_hook(|| CopyValue::new(None::<String>));

    use_drop(move || {
        let id = mounted.try_peek().ok().and_then(|id| id.clone());

        if let (Some(form), Some(id)) = (form, id) {
            form.unmount_control(&id);
        }
    });

    mounted
}

/// The value of a text attribute among spread attributes, such as `name` or `value`.
pub(crate) fn text_attribute(attributes: &[Attribute], name: &str) -> Option<String> {
    attributes
        .iter()
        .find(|attribute| attribute.name == name)
        .and_then(|attribute| match &attribute.value {
            dioxus::dioxus_core::AttributeValue::Text(text) => Some(text.clone()),
            dioxus::dioxus_core::AttributeValue::Int(value) => Some(value.to_string()),
            dioxus::dioxus_core::AttributeValue::Float(value) => Some(value.to_string()),
            _ => None,
        })
}

#[cfg(test)]
mod tests {
    use std::cell::RefCell;

    use super::{
        CheckReason, ErrorState, FormController, FormFuture, FormState, FormValues, ValueEntry,
        apply_check, field_message, in_field_order, link_controls, managed_status, merge_checks,
        merge_values, settle_form_messages, use_form_controller,
    };
    use crate::{Field, FieldGroup, Form, FormErrors, FormFieldError, FormStatus, Input, Textarea};
    use dioxus::dioxus_core::NoOpMutations;
    use dioxus::prelude::*;

    fn order() -> Vec<String> {
        vec!["name".to_string(), "email".to_string()]
    }

    thread_local! {
        static SUBMITTED: RefCell<Vec<FormValues>> = const { RefCell::new(Vec::new()) };
        static STATE: RefCell<Option<FormState>> = const { RefCell::new(None) };
    }

    fn locked_group_form() -> Element {
        let locked = use_context::<Signal<bool>>();

        rsx! {
            Form {
                submit: move |values: FormValues| -> FormFuture {
                    SUBMITTED.with(|submitted| submitted.borrow_mut().push(values));
                    Box::pin(async { Ok(FormErrors::default()) })
                },
                render: move |state: FormState| {
                    STATE.with(|stored| *stored.borrow_mut() = Some(state));
                    rsx! {
                        FieldGroup { disabled: locked(), legend: "Card",
                            FieldGroup { legend: "Details",
                                Field { label: "Code", name: "code", required: true, Input {} }
                                Input { name: "token", value: "secret" }
                            }
                        }
                        Input { name: "topic", value: "one" }
                        Input { name: "topic", value: "two" }
                    }
                },
            }
        }
    }

    thread_local! {
        static CONTROLLER: RefCell<Option<FormController>> = const { RefCell::new(None) };
    }

    #[component]
    fn ControllerProbe() -> Element {
        let form = use_form_controller();
        CONTROLLER.with(|stored| *stored.borrow_mut() = form);
        rsx! {}
    }

    fn edited_form() -> Element {
        let locked = use_context::<Signal<bool>>();

        rsx! {
            Form {
                submit: move |values: FormValues| -> FormFuture {
                    SUBMITTED.with(|submitted| submitted.borrow_mut().push(values));
                    Box::pin(async { Ok(FormErrors::default()) })
                },
                render: move |state: FormState| {
                    STATE.with(|stored| *stored.borrow_mut() = Some(state));
                    rsx! {
                        ControllerProbe {}
                        FieldGroup { disabled: locked(), legend: "Card",
                            Input { name: "note" }
                            Textarea { name: "bio" }
                        }
                        Input { name: "own", disabled: locked() }
                    }
                },
            }
        }
    }

    /// Types `value` into the reported control under `name`, as its input handler does.
    fn type_into(dom: &mut VirtualDom, name: &str, value: &str) {
        let form = CONTROLLER
            .with(|stored| *stored.borrow())
            .expect("the form rendered");
        dom.in_scope(ScopeId::ROOT, || {
            let key = form
                .values
                .peek()
                .iter()
                .find(|entry| entry.name == name)
                .map(|entry| entry.key)
                .expect("the control reported a value");
            form.edit(key, name, Some(value.to_string()), false);
        });
        settle(dom);
    }

    #[tokio::test]
    async fn toggling_disabled_keeps_values_typed_into_uncontrolled_controls() {
        SUBMITTED.with(|submitted| submitted.borrow_mut().clear());
        let mut dom = VirtualDom::new(edited_form);
        let mut locked = dom.in_scope(ScopeId::ROOT, || Signal::new(false));
        dom.provide_root_context(locked);
        dom.rebuild_in_place();
        settle(&mut dom);
        type_into(&mut dom, "note", "typed note");
        type_into(&mut dom, "bio", "typed bio");
        type_into(&mut dom, "own", "typed own");

        // Disabled directly or through the group, the controls stay out of the request.
        dom.in_scope(ScopeId::ROOT, || locked.set(true));
        settle(&mut dom);
        let (_, values) = submit(&mut dom);
        let values = values.expect("the request ran");
        assert_eq!(values.get("note"), None);
        assert_eq!(values.get("bio"), None);
        assert_eq!(values.get("own"), None);

        // Enabled again, they submit what the user typed rather than their starting value.
        dom.in_scope(ScopeId::ROOT, || locked.set(false));
        settle(&mut dom);
        let (_, values) = submit(&mut dom);
        let values = values.expect("the request ran");
        assert_eq!(values.get("note"), Some("typed note"));
        assert_eq!(values.get("bio"), Some("typed bio"));
        assert_eq!(values.get("own"), Some("typed own"));
    }

    fn latest_state() -> FormState {
        STATE
            .with(|stored| stored.borrow().clone())
            .expect("the form rendered")
    }

    /// Renders and runs ready tasks until the form settles, as the integration harness does.
    fn settle(dom: &mut VirtualDom) {
        for _ in 0..8 {
            dom.render_immediate(&mut NoOpMutations);
            dom.process_events();
        }
        dom.render_immediate(&mut NoOpMutations);
    }

    /// Submits the form and returns the fields with errors and the request's values, if it ran.
    fn submit(dom: &mut VirtualDom) -> (Vec<String>, Option<FormValues>) {
        let submit = latest_state().submit;
        dom.in_scope(ScopeId::ROOT, || submit.call(()));
        settle(dom);
        let names = latest_state()
            .errors
            .fields
            .into_iter()
            .map(|error| error.name)
            .collect();
        (
            names,
            SUBMITTED.with(|submitted| submitted.borrow_mut().pop()),
        )
    }

    /// A disabled group skips its nested controls and keeps repeated values outside it.
    fn assert_locked_submission(dom: &mut VirtualDom) {
        let (names, values) = submit(dom);
        let values = values.expect("the request ran");
        assert_eq!(names, Vec::<String>::new());
        assert_eq!(values.get("token"), None);
        assert_eq!(values.get("code"), None);
        assert_eq!(values.get_all("topic"), ["one", "two"]);
    }

    #[tokio::test]
    async fn a_disabled_field_group_leaves_its_controls_out_of_submission_and_validation() {
        SUBMITTED.with(|submitted| submitted.borrow_mut().clear());
        let mut dom = VirtualDom::new(locked_group_form);
        let mut locked = dom.in_scope(ScopeId::ROOT, || Signal::new(true));
        dom.provide_root_context(locked);
        dom.rebuild_in_place();
        settle(&mut dom);
        assert_locked_submission(&mut dom);

        // Enabled, the nested required field is checked and blocks the request.
        dom.in_scope(ScopeId::ROOT, || locked.set(false));
        settle(&mut dom);
        let (names, values) = submit(&mut dom);
        assert_eq!(names, ["code"]);
        assert!(values.is_none());

        // Disabling the outer group again reaches the nested controls without an event.
        dom.in_scope(ScopeId::ROOT, || locked.set(true));
        settle(&mut dom);
        assert_locked_submission(&mut dom);
    }

    #[test]
    fn required_comes_before_the_rule() {
        assert_eq!(
            field_message(true, "  ", Some("Too short".into()), "Required"),
            Some("Required".to_string())
        );
        assert_eq!(
            field_message(true, "a", Some(" Too short ".into()), "Required"),
            Some("Too short".to_string())
        );
        assert_eq!(
            field_message(false, "", Some("   ".into()), "Required"),
            None
        );
        assert_eq!(field_message(false, "", None, "Required"), None);
    }

    #[test]
    fn a_blur_keeps_returned_errors_and_an_edit_replaces_them() {
        let state = ErrorState::returned(FormErrors::from(vec![
            FormFieldError::new("email", "That email is taken.").control_id("email"),
        ]));

        let blurred = apply_check(&state, "email", CheckReason::Blur, None, &order());

        assert_eq!(blurred, state);

        let edited = apply_check(&state, "email", CheckReason::Edit, None, &order());

        assert!(edited.errors.is_empty());

        // Once edited, the message is a local one, so a later blur may clear it.
        let local = apply_check(
            &edited,
            "email",
            CheckReason::Edit,
            Some(FormFieldError::new("email", "Enter an email.")),
            &order(),
        );

        assert_eq!(
            local.field("email").map(|error| error.message.as_str()),
            Some("Enter an email.")
        );
        assert!(
            apply_check(&local, "email", CheckReason::Blur, None, &order())
                .errors
                .is_empty()
        );
    }

    #[test]
    fn checks_keep_field_order_and_the_known_control() {
        let state = ErrorState::returned(FormErrors::from(vec![
            FormFieldError::new("email", "Taken").control_id("email-input"),
        ]));
        let next = apply_check(
            &state,
            "email",
            CheckReason::Edit,
            Some(FormFieldError::new("email", "Enter an email.")),
            &order(),
        );
        let next = apply_check(
            &next,
            "name",
            CheckReason::Blur,
            Some(FormFieldError::new("name", "Enter your name.")),
            &order(),
        );
        let names: Vec<&str> = next
            .errors
            .fields
            .iter()
            .map(|error| error.name.as_str())
            .collect();

        assert_eq!(names, vec!["name", "email"]);
        assert_eq!(
            next.field("email")
                .and_then(|error| error.control_id.as_deref()),
            Some("email-input")
        );
        assert_eq!(
            apply_check(
                &ErrorState::default(),
                "x",
                CheckReason::Blur,
                None,
                &order()
            ),
            ErrorState::default()
        );
    }

    #[test]
    fn field_checks_win_over_rules_and_rules_add_form_messages() {
        let errors = merge_checks(
            vec![FormFieldError::new("end", "This field is required.")],
            &FormErrors::from(vec![
                ("end", "Choose an end after the start."),
                ("start", "Choose a start."),
                ("form", " Check the dates. "),
            ]),
        );

        assert_eq!(errors.fields.len(), 2);
        assert_eq!(errors.fields[0].message, "This field is required.");
        assert_eq!(errors.fields[1].name, "start");
        assert_eq!(errors.form, vec!["Check the dates.".to_string()]);
    }

    #[test]
    fn ordering_and_links_follow_the_registered_fields() {
        let mut errors = FormErrors::from(vec![
            FormFieldError::new("other", "Unknown"),
            FormFieldError::new("email", "Email"),
            FormFieldError::new("name", "Name").control_id("own"),
        ]);

        in_field_order(&mut errors.fields, &order());
        link_controls(
            &mut errors,
            &[
                ("name".to_string(), "name-id".to_string()),
                ("email".to_string(), "email-id".to_string()),
            ],
        );

        let shown: Vec<(&str, Option<&str>)> = errors
            .fields
            .iter()
            .map(|error| (error.name.as_str(), error.control_id.as_deref()))
            .collect();

        assert_eq!(
            shown,
            vec![
                ("name", Some("own")),
                ("email", Some("email-id")),
                ("other", None)
            ]
        );
    }

    #[test]
    fn an_edit_settles_only_the_form_messages_validate_stopped_reporting() {
        let mut errors = FormErrors::from(vec![("form", "Check the dates.")]);

        errors.form.push("Server said no.".to_string());

        let state = ErrorState::checked(errors, vec!["Check the dates.".to_string()]);
        let kept = settle_form_messages(&state, &["Check the dates.".to_string()]);

        assert_eq!(kept, state);

        let settled = settle_form_messages(&state, &[]);

        assert_eq!(settled.errors.form, vec!["Server said no.".to_string()]);
    }

    #[test]
    fn event_values_come_first_and_reported_ones_fill_the_gaps() {
        let reported = vec![
            ValueEntry {
                key: 0,
                disabled: false,
                name: "name".into(),
                initial: None,
                current: Some("Typed".into()),
            },
            ValueEntry {
                key: 1,
                disabled: false,
                name: "email".into(),
                initial: None,
                current: Some("ada@example.com".into()),
            },
            ValueEntry {
                key: 2,
                disabled: false,
                name: "terms".into(),
                initial: None,
                current: None,
            },
        ];
        let values = merge_values(
            vec![("name".to_string(), FormValue::Text("From event".into()))],
            &reported,
        );

        assert_eq!(values.get("name"), Some("From event"));
        assert_eq!(values.get("email"), Some("ada@example.com"));
        assert_eq!(values.get("terms"), None);
        assert_eq!(values.entries().len(), 2);
    }

    #[test]
    fn fallback_preserves_repeated_values_and_skips_disabled_controls() {
        let entries = ["one", "two", "three"]
            .into_iter()
            .enumerate()
            .map(|(key, text)| ValueEntry {
                key,
                name: "topic".into(),
                initial: None,
                current: Some(text.into()),
                disabled: key == 1,
            })
            .collect::<Vec<_>>();
        assert_eq!(
            merge_values(vec![], &entries).get_all("topic"),
            ["one", "three"]
        );
        let event = vec![("topic".into(), FormValue::Text("browser".into()))];
        assert_eq!(merge_values(event, &entries).get_all("topic"), ["browser"]);
    }

    #[test]
    fn values_read_text_entries() {
        let values = FormValues::from_text([("topic", "a"), ("topic", "b"), ("name", "Ada")]);

        assert_eq!(values.get("topic"), Some("a"));
        assert_eq!(values.get_all("topic"), vec!["a", "b"]);
        assert_eq!(values.get("missing"), None);
    }

    #[test]
    fn status_prefers_pending_then_errors_then_success() {
        let errors = FormErrors::from(vec![("form", "Try again.")]);

        assert_eq!(managed_status(true, &errors, true), FormStatus::Submitting);
        assert_eq!(managed_status(false, &errors, true), FormStatus::Error);
        assert_eq!(
            managed_status(false, &FormErrors::default(), true),
            FormStatus::Success
        );
        assert_eq!(
            managed_status(false, &FormErrors::default(), false),
            FormStatus::Idle
        );
    }
}
