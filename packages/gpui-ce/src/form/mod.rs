//! Single-line text fields, labelled fields, and form errors and submission state, like Lumen's web
//! form workflow and `lumen-gpui`'s form module.
//!
//! - [`Input`] edits the text of an [`InputState`] in one of four [`LumenFieldVariant`] looks.
//! - [`LumenTextField`] gives it a visible label, hint, required mark and inline error.
//! - [`LumenFormState`] holds a form's errors and whether a submit is pending. The app owns the
//!   values, the validation, and the request, and hands in their results.
//!
//! 1. On submit, validate the values and pass the result to [`LumenFormState::submit`]. It shows
//!    the errors, or starts one submit and refuses another until it ends.
//! 2. When the request answers, pass its errors, or none, to [`LumenFormState::finish`], or a
//!    message to [`LumenFormState::fail`]. A result for a submit the form no longer waits for is
//!    ignored.
//! 3. When the person edits a field, [`LumenFormState::edit`] clears that field's errors.
//!
//! ```no_run
//! use gpui::{AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Window};
//! use lumen_gpui_ce::prelude::*;
//!
//! struct Signup {
//!     email: Entity<InputState>,
//!     form: LumenFormState,
//! }
//!
//! impl Signup {
//!     fn new(cx: &mut Context<Self>) -> Self {
//!         let email = cx.new(|cx| InputState::new(cx).placeholder("you@example.com"));
//!         cx.subscribe(&email, |signup, _, event: &InputEvent, cx| match event {
//!             // Editing a field clears its error.
//!             InputEvent::Change => {
//!                 if signup.form.edit("email") {
//!                     cx.notify();
//!                 }
//!             }
//!             InputEvent::PressEnter => signup.submit(cx),
//!         })
//!         .detach();
//!         Self {
//!             email,
//!             form: LumenFormState::new(),
//!         }
//!     }
//!
//!     fn submit(&mut self, cx: &mut Context<Self>) {
//!         let email = self.email.read(cx).value(cx).trim().to_owned();
//!         let mut validation = LumenFormErrors::new();
//!         if !email.contains('@') {
//!             validation = validation.field("email", "Enter an email address.");
//!         }
//!         if let LumenFormSubmit::Started(submission) = self.form.submit(validation) {
//!             cx.spawn(async move |signup, cx| {
//!                 let result = subscribe(&email).await;
//!                 signup
//!                     .update(cx, |signup, cx| {
//!                         // `false` means the form was reset while the request ran.
//!                         signup.form.finish(submission, result);
//!                         cx.notify();
//!                     })
//!                     .ok();
//!             })
//!             .detach();
//!         }
//!         cx.notify();
//!     }
//! }
//!
//! /// The app's request: no errors on success, or the server's field and form errors.
//! async fn subscribe(_email: &str) -> LumenFormErrors {
//!     LumenFormErrors::new().field("email", "That address is already subscribed.")
//! }
//!
//! impl Render for Signup {
//!     fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
//!         lumen_gpui_ce::root(cx)
//!             .child(
//!                 LumenTextField::new("email", "Email", Input::new(&self.email))
//!                     .required(true)
//!                     .hint("We send one message a month.")
//!                     .error(self.form.field_error("email")),
//!             )
//!             .child(
//!                 Button::new("subscribe")
//!                     .primary()
//!                     .label("Subscribe")
//!                     .loading(self.form.is_pending())
//!                     .on_click(cx.listener(|signup, _, _, cx| signup.submit(cx))),
//!             )
//!     }
//! }
//! ```

mod field_frame;
mod input;
mod state;
mod text_field;

pub use field_frame::LumenFieldVariant;
pub use input::{Input, InputEvent, InputState};
pub use state::{
    LUMEN_FORM_FAILURE_MESSAGE, LumenFieldError, LumenFormErrors, LumenFormState,
    LumenFormSubmission, LumenFormSubmit,
};
pub use text_field::LumenTextField;
