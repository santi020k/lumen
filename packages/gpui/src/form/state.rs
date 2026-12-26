//! Form errors and submission state, like Lumen's web form workflow.
//!
//! This file is the same in `lumen-gpui` and `lumen-gpui-ce`. Keep the two copies identical.

/// The whole-form message [`LumenFormState::fail`] shows when it gets no message of its own, the
/// same as Lumen's web `lumenFormFailureMessage`.
pub const LUMEN_FORM_FAILURE_MESSAGE: &str = "Something went wrong. Try again.";

/// One problem with a named field, as the app's validation or server reports it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct LumenFieldError {
    /// The field's name, as the app identifies it.
    pub name: String,
    /// What is wrong, in a sentence the person can act on.
    pub message: String,
    /// Whether the field can take focus. An error summary only moves focus to focusable fields.
    pub focusable: bool,
}

impl LumenFieldError {
    /// `message` about the focusable field `name`.
    pub fn new(name: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            name: name.into(),
            message: message.into(),
            focusable: true,
        }
    }

    /// Whether the field can take focus. Defaults to `true`.
    #[must_use]
    pub const fn focusable(mut self, focusable: bool) -> Self {
        self.focusable = focusable;
        self
    }

    /// The error with its name and message trimmed, or `None` when either is blank.
    fn normalized(self) -> Option<Self> {
        let name = self.name.trim();
        let message = self.message.trim();
        if name.is_empty() || message.is_empty() {
            return None;
        }
        Some(Self {
            name: name.to_owned(),
            message: message.to_owned(),
            focusable: self.focusable,
        })
    }
}

/// Field and whole-form errors, normalized as Lumen's `normalizeLumenFormErrors` does: names and
/// messages are trimmed and blank entries are dropped. A field may appear more than once to carry
/// several messages.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct LumenFormErrors {
    fields: Vec<LumenFieldError>,
    form: Vec<String>,
}

impl LumenFormErrors {
    /// No errors.
    pub fn new() -> Self {
        Self::default()
    }

    /// Adds `message` for the field `name`.
    #[must_use]
    pub fn field(self, name: impl Into<String>, message: impl Into<String>) -> Self {
        self.field_error(LumenFieldError::new(name, message))
    }

    /// Adds a field error.
    #[must_use]
    pub fn field_error(mut self, error: LumenFieldError) -> Self {
        self.fields.extend(error.normalized());
        self
    }

    /// Adds a message about the whole form, such as a failed request.
    #[must_use]
    pub fn form_error(mut self, message: impl Into<String>) -> Self {
        let message = message.into();
        let message = message.trim();
        if !message.is_empty() {
            self.form.push(message.to_owned());
        }
        self
    }

    /// Field errors, in the order they were added.
    pub fn fields(&self) -> &[LumenFieldError] {
        &self.fields
    }

    /// Whole-form messages, in the order they were added.
    pub fn form(&self) -> &[String] {
        &self.form
    }

    /// Whether there are no errors at all.
    pub fn is_empty(&self) -> bool {
        self.fields.is_empty() && self.form.is_empty()
    }

    /// Whether the field `name` has at least one error.
    pub fn has_field(&self, name: &str) -> bool {
        self.field_message(name).is_some()
    }

    /// Every message for the field `name`.
    pub fn field_messages<'a>(&'a self, name: &'a str) -> impl Iterator<Item = &'a str> + 'a {
        let name = name.trim();
        self.fields
            .iter()
            .filter(move |error| error.name == name)
            .map(|error| error.message.as_str())
    }

    /// The first message for the field `name`, which the field shows inline.
    pub fn field_message(&self, name: &str) -> Option<&str> {
        let name = name.trim();
        self.fields
            .iter()
            .find(|error| error.name == name)
            .map(|error| error.message.as_str())
    }

    /// The first message an error summary lists: whole-form messages come before field errors.
    pub fn first_error(&self) -> Option<&str> {
        self.form
            .first()
            .map(String::as_str)
            .or_else(|| self.fields.first().map(|error| error.message.as_str()))
    }

    /// The name of the first field with an error that can take focus, where focus goes after a
    /// failed submit.
    pub fn first_invalid_field(&self) -> Option<&str> {
        self.fields
            .iter()
            .find(|error| error.focusable)
            .map(|error| error.name.as_str())
    }

    /// Removes the errors of the field `name`. Returns whether there were any.
    fn clear_field(&mut self, name: &str) -> bool {
        let name = name.trim();
        let before = self.fields.len();
        self.fields.retain(|error| error.name != name);
        self.fields.len() != before
    }
}

impl FromIterator<LumenFieldError> for LumenFormErrors {
    fn from_iter<I: IntoIterator<Item = LumenFieldError>>(errors: I) -> Self {
        errors.into_iter().fold(Self::new(), Self::field_error)
    }
}

impl From<Vec<LumenFieldError>> for LumenFormErrors {
    fn from(errors: Vec<LumenFieldError>) -> Self {
        errors.into_iter().collect()
    }
}

/// One submit that [`LumenFormState::submit`] started. Hand it back with the result, so a result
/// that arrives after a reset or a newer submit is ignored.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct LumenFormSubmission {
    generation: u64,
}

/// What [`LumenFormState::submit`] did.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum LumenFormSubmit {
    /// The values passed validation and the form is pending. Send them, then pass this submission
    /// to [`LumenFormState::finish`] or [`LumenFormState::fail`].
    Started(LumenFormSubmission),
    /// Validation failed; the form shows its errors. Move focus to
    /// [`LumenFormState::first_invalid_field`].
    Invalid,
    /// An earlier submit is still pending, so nothing changed.
    Busy,
}

/// The errors and pending state of one form. It holds no values and runs no validation: the app
/// owns both and hands in the results, so the same state works with any fields and any back end.
///
/// - [`submit`](Self::submit) takes the app's validation result and starts at most one submit at a
///   time.
/// - [`finish`](Self::finish) and [`fail`](Self::fail) end it with the server's result, and ignore
///   a stale one.
/// - [`edit`](Self::edit) clears the errors of a field the person changes.
/// - [`reset`](Self::reset) clears everything and ignores any result still on its way.
///
/// The [module documentation](super) shows a whole submit.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct LumenFormState {
    errors: LumenFormErrors,
    pending: Option<u64>,
    generation: u64,
}

impl LumenFormState {
    /// A form with no errors that isn't pending.
    pub fn new() -> Self {
        Self::default()
    }

    /// The errors the form shows now.
    pub fn errors(&self) -> &LumenFormErrors {
        &self.errors
    }

    /// Whether a submit is waiting for its result. Disable the submit button and show progress
    /// while it is.
    pub fn is_pending(&self) -> bool {
        self.pending.is_some()
    }

    /// Whether a submit can start now.
    pub fn can_submit(&self) -> bool {
        !self.is_pending()
    }

    /// The message the field `name` shows inline.
    pub fn field_error(&self, name: &str) -> Option<&str> {
        self.errors.field_message(name)
    }

    /// See [`LumenFormErrors::first_error`].
    pub fn first_error(&self) -> Option<&str> {
        self.errors.first_error()
    }

    /// See [`LumenFormErrors::first_invalid_field`].
    pub fn first_invalid_field(&self) -> Option<&str> {
        self.errors.first_invalid_field()
    }

    /// Shows the app's `validation` result and, when it is empty, starts a submit. While a submit
    /// is pending it returns [`LumenFormSubmit::Busy`] and changes nothing, so a double press or a
    /// held Enter sends once.
    pub fn submit(&mut self, validation: LumenFormErrors) -> LumenFormSubmit {
        if self.is_pending() {
            return LumenFormSubmit::Busy;
        }
        self.errors = validation;
        if !self.errors.is_empty() {
            return LumenFormSubmit::Invalid;
        }
        self.generation = self.generation.wrapping_add(1);
        self.pending = Some(self.generation);
        LumenFormSubmit::Started(LumenFormSubmission {
            generation: self.generation,
        })
    }

    /// Ends `submission` with the server's `result`: empty for success, or the errors to show.
    /// Returns `false` and changes nothing when the submission is stale, because the form was
    /// reset or another submit started since.
    pub fn finish(&mut self, submission: LumenFormSubmission, result: LumenFormErrors) -> bool {
        if self.pending != Some(submission.generation) {
            return false;
        }
        self.pending = None;
        self.errors = result;
        true
    }

    /// Ends `submission` with a whole-form `message`, such as a network failure. A blank message
    /// shows [`LUMEN_FORM_FAILURE_MESSAGE`]. Returns `false` for a stale submission.
    pub fn fail(&mut self, submission: LumenFormSubmission, message: impl Into<String>) -> bool {
        let message = message.into();
        let message = if message.trim().is_empty() {
            LUMEN_FORM_FAILURE_MESSAGE.to_owned()
        } else {
            message
        };
        self.finish(submission, LumenFormErrors::new().form_error(message))
    }

    /// Replaces the errors without submitting, for example after validating a field when it loses
    /// focus. A pending submit stays pending.
    pub fn set_errors(&mut self, errors: LumenFormErrors) {
        self.errors = errors;
    }

    /// Clears the edited field and discards a pending response for the old draft.
    /// Whole-form messages stay until the next submit. Returns whether to redraw.
    pub fn edit(&mut self, name: &str) -> bool {
        let was_pending = self.pending.take().is_some();
        self.errors.clear_field(name) || was_pending
    }

    /// Clears every error and the pending state. A result that arrives later for a submit started
    /// before the reset is ignored.
    pub fn reset(&mut self) {
        self.errors = LumenFormErrors::new();
        self.pending = None;
        self.generation = self.generation.wrapping_add(1);
    }
}

/// What assistive technology reads after a labelled field's name: the error, then the hint, then
/// `required`, each as its own sentence. `None` when there is nothing to read.
pub(crate) fn field_description(
    error: Option<&str>,
    hint: Option<&str>,
    required: Option<&str>,
) -> Option<String> {
    let sentences: Vec<String> = [error, hint, required]
        .into_iter()
        .flatten()
        .map(str::trim)
        .filter(|part| !part.is_empty())
        .map(|part| {
            if part.ends_with(['.', '!', '?', '…', '。']) {
                part.to_owned()
            } else {
                format!("{part}.")
            }
        })
        .collect();
    (!sentences.is_empty()).then(|| sentences.join(" "))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn field_descriptions_read_the_error_then_the_hint_then_required() {
        assert_eq!(field_description(None, None, None), None);
        assert_eq!(field_description(Some("  "), Some(""), None), None);
        assert_eq!(
            field_description(
                Some("Enter an email address"),
                Some("We never share it."),
                Some("Required"),
            )
            .as_deref(),
            Some("Enter an email address. We never share it. Required.")
        );
        assert_eq!(
            field_description(None, Some(" Use 8 or more characters "), None).as_deref(),
            Some("Use 8 or more characters.")
        );
        assert_eq!(
            field_description(Some("Is this right?"), None, None).as_deref(),
            Some("Is this right?")
        );
    }

    fn started(form: &mut LumenFormState) -> LumenFormSubmission {
        match form.submit(LumenFormErrors::new()) {
            LumenFormSubmit::Started(submission) => submission,
            other => panic!("expected a started submit, got {other:?}"),
        }
    }

    #[test]
    fn errors_are_trimmed_and_blank_entries_dropped() {
        let errors = LumenFormErrors::new()
            .field("  email ", "  Enter an email address.  ")
            .field("", "No name")
            .field("name", "   ")
            .form_error("")
            .form_error(" Try again later. ");
        assert_eq!(
            errors.fields(),
            [LumenFieldError::new("email", "Enter an email address.")]
        );
        assert_eq!(errors.form(), ["Try again later."]);
        assert_eq!(
            errors.field_message(" email "),
            Some("Enter an email address.")
        );
        assert!(LumenFormErrors::new().field(" ", " ").is_empty());
    }

    #[test]
    fn a_field_can_carry_several_messages() {
        let errors: LumenFormErrors = vec![
            LumenFieldError::new("password", "Use at least 12 characters."),
            LumenFieldError::new("password", "Add a number."),
        ]
        .into();
        assert_eq!(
            errors.field_messages("password").collect::<Vec<_>>(),
            ["Use at least 12 characters.", "Add a number."]
        );
        assert_eq!(
            errors.field_message("password"),
            Some("Use at least 12 characters.")
        );
        assert!(!errors.has_field("email"));
    }

    #[test]
    fn whole_form_messages_come_first_and_focus_skips_disabled_targets() {
        let errors = LumenFormErrors::new()
            .field_error(LumenFieldError::new("terms", "Accept the terms.").focusable(false))
            .field("email", "Enter an email address.")
            .form_error("Fix the highlighted fields.");
        assert_eq!(errors.first_error(), Some("Fix the highlighted fields."));
        assert_eq!(errors.first_invalid_field(), Some("email"));

        let fields_only = LumenFormErrors::new().field("name", "Enter a name.");
        assert_eq!(fields_only.first_error(), Some("Enter a name."));
        assert_eq!(LumenFormErrors::new().first_error(), None);
        assert_eq!(LumenFormErrors::new().first_invalid_field(), None);
    }

    #[test]
    fn invalid_values_never_start_a_submit() {
        let mut form = LumenFormState::new();
        let validation = LumenFormErrors::new().field("email", "Enter an email address.");
        assert_eq!(form.submit(validation.clone()), LumenFormSubmit::Invalid);
        assert!(!form.is_pending());
        assert_eq!(form.errors(), &validation);
    }

    #[test]
    fn only_one_submit_runs_at_a_time() {
        let mut form = LumenFormState::new();
        let submission = started(&mut form);
        assert!(form.is_pending());
        assert!(!form.can_submit());
        let invalid = LumenFormErrors::new().field("email", "Enter an email address.");
        assert_eq!(form.submit(invalid), LumenFormSubmit::Busy);
        assert!(form.errors().is_empty(), "a busy submit changes nothing");

        assert!(form.finish(submission, LumenFormErrors::new()));
        assert!(!form.is_pending());
        assert!(form.can_submit());
    }

    #[test]
    fn server_errors_replace_the_shown_errors() {
        let mut form = LumenFormState::new();
        let submission = started(&mut form);
        let server = LumenFormErrors::new()
            .field("email", "That address is taken.")
            .form_error("Nothing was saved.");
        assert!(form.finish(submission, server));
        assert_eq!(form.field_error("email"), Some("That address is taken."));
        assert_eq!(form.first_error(), Some("Nothing was saved."));
    }

    #[test]
    fn a_failure_shows_a_whole_form_message() {
        let mut form = LumenFormState::new();
        let submission = started(&mut form);
        assert!(form.fail(submission, "  "));
        assert_eq!(form.errors().form(), [LUMEN_FORM_FAILURE_MESSAGE]);
        assert!(!form.is_pending());

        let submission = started(&mut form);
        assert!(form.fail(submission, "The server is offline."));
        assert_eq!(form.first_error(), Some("The server is offline."));
    }

    #[test]
    fn stale_results_are_ignored() {
        let mut form = LumenFormState::new();
        let first = started(&mut form);
        form.reset();
        assert!(!form.is_pending());

        let late = LumenFormErrors::new().field("email", "That address is taken.");
        assert!(!form.finish(first, late.clone()));
        assert!(!form.fail(first, "Offline"));
        assert!(form.errors().is_empty());

        let second = started(&mut form);
        assert!(
            !form.finish(first, late),
            "an older submit can't end a newer one"
        );
        assert!(form.is_pending());
        assert!(form.finish(second, LumenFormErrors::new()));
        assert!(
            !form.finish(second, LumenFormErrors::new()),
            "a result counts once"
        );
    }

    #[test]
    fn editing_clears_only_that_fields_errors() {
        let mut form = LumenFormState::new();
        let errors = LumenFormErrors::new()
            .field("email", "Enter an email address.")
            .field("email", "Use your work address.")
            .field("name", "Enter a name.")
            .form_error("Fix the highlighted fields.");
        assert_eq!(form.submit(errors), LumenFormSubmit::Invalid);

        assert!(form.edit(" email "));
        assert_eq!(form.field_error("email"), None);
        assert_eq!(form.field_error("name"), Some("Enter a name."));
        assert_eq!(form.errors().form(), ["Fix the highlighted fields."]);
        assert!(!form.edit("email"), "nothing left to clear");
    }

    #[test]
    fn set_errors_keeps_a_pending_submit() {
        let mut form = LumenFormState::new();
        let submission = started(&mut form);
        form.set_errors(LumenFormErrors::new().field("name", "Enter a name."));
        assert!(form.is_pending());
        assert_eq!(form.field_error("name"), Some("Enter a name."));
        assert!(form.finish(submission, LumenFormErrors::new()));
        assert!(form.errors().is_empty());
    }

    #[test]
    fn an_edit_discards_the_old_request_without_unlocking_a_newer_save() {
        let mut form = LumenFormState::new();
        let old = started(&mut form);
        assert!(form.edit("email"));
        let current = started(&mut form);
        assert!(!form.fail(old, "Stale"));
        assert!(form.is_pending());
        assert!(form.finish(current, LumenFormErrors::new()));
        assert!(form.errors().is_empty());
    }

    #[test]
    fn reset_clears_errors_and_pending() {
        let mut form = LumenFormState::new();
        assert_eq!(
            form.submit(LumenFormErrors::new().form_error("Offline")),
            LumenFormSubmit::Invalid
        );
        form.reset();
        assert_eq!(form.errors(), &LumenFormErrors::new());
        let _ = started(&mut form);
        form.reset();
        assert!(form.can_submit());
    }
}
