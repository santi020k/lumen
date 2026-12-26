//! Form errors and submission state for any fields, like Lumen's web form workflow.
//!
//! [`LumenFormState`] holds a form's errors and whether a submit is pending. The app owns the
//! values, the validation, and the request, and hands in their results:
//!
//! 1. On submit, validate the values and pass the result to [`LumenFormState::submit`]. It shows
//!    the errors, or starts one submit and refuses another until it ends.
//! 2. When the request answers, pass its errors, or none, to [`LumenFormState::finish`], or a
//!    message to [`LumenFormState::fail`]. A result for a submit the form no longer waits for is
//!    ignored.
//! 3. When the person edits a field, [`LumenFormState::edit`] clears that field's errors.
//!
//! Show each field's error with [`LumenTextField`](crate::LumenTextField), and the first error in
//! [`LumenFormActions`](crate::LumenFormActions):
//!
//! ```no_run
//! use gpui_kit::{
//!     AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Styled as _,
//!     Window, div,
//! };
//! use lumen_gpui::prelude::*;
//!
//! struct Signup {
//!     email: Entity<InputState>,
//!     form: LumenFormState,
//! }
//!
//! impl Signup {
//!     fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
//!         let email = cx.new(|cx| InputState::new(window, cx));
//!         cx.subscribe(&email, |signup, _, event: &InputEvent, cx| match event {
//!             // Editing a field clears its error.
//!             InputEvent::Change => {
//!                 if signup.form.edit("email") {
//!                     cx.notify();
//!                 }
//!             }
//!             InputEvent::PressEnter { .. } => signup.submit(cx),
//!             _ => {}
//!         })
//!         .detach();
//!         Self {
//!             email,
//!             form: LumenFormState::new(),
//!         }
//!     }
//!
//!     fn submit(&mut self, cx: &mut Context<Self>) {
//!         let email = self.email.read(cx).value().trim().to_owned();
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
//!         div()
//!             .flex()
//!             .flex_col()
//!             .gap_4()
//!             .child(
//!                 LumenTextField::new("email", "Email", Input::new(&self.email))
//!                     .required(true)
//!                     .hint("We send one message a month.")
//!                     .error(self.form.field_error("email")),
//!             )
//!             .child(
//!                 LumenFormActions::new("actions")
//!                     .status(self.form.first_error().unwrap_or_default().to_owned())
//!                     .child(
//!                         Button::new("subscribe")
//!                             .label("Subscribe")
//!                             .loading(self.form.is_pending())
//!                             .on_click(cx.listener(|signup, _, _, cx| signup.submit(cx))),
//!                     ),
//!             )
//!     }
//! }
//! ```

mod state;

pub(crate) use state::field_description;
pub use state::{
    LUMEN_FORM_FAILURE_MESSAGE, LumenFieldError, LumenFormErrors, LumenFormState,
    LumenFormSubmission, LumenFormSubmit,
};
