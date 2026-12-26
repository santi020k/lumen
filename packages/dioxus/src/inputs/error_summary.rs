//! `ErrorSummary`: a focusable list of a form's validation errors.

use dioxus::prelude::*;

use super::FormErrors;
use super::form_workflow::use_form_controller;
use crate::class::compose;
use crate::overlay::focus_element;
use crate::overlays::DialogFormContext;

/// The id lumen-react gives a summary without an `id`.
const DEFAULT_ID: &str = "ui-error-summary";

/// Props for [`ErrorSummary`].
#[derive(Props, Clone, PartialEq)]
pub struct ErrorSummaryProps {
    /// The errors to list: form-level messages first, then field messages. Field messages with a
    /// `control_id` link to their control. The summary is hidden while there are none.
    #[props(default, into)]
    pub errors: FormErrors,
    /// Heading text. Defaults to `There is a problem`.
    #[props(default = "There is a problem".to_string(), into)]
    pub heading: String,
    /// Id of the summary; the heading id is `{id}-heading`. Defaults to `ui-error-summary`, so
    /// give each summary on a page its own id.
    #[props(into)]
    pub id: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<section>` or global attribute.
    #[props(extends = GlobalAttributes, extends = section)]
    pub attributes: Vec<Attribute>,
}

/// One rendered line: the message and the control it links to.
struct Line {
    message: String,
    /// `#` and the control id.
    href: Option<String>,
    control_id: Option<String>,
}

/// Lists a form's errors under a heading, each linked to its control, so keyboard users can
/// jump straight to the field. Focus it after a failed submission; it has `tabindex="-1"`. Inside
/// a [`DialogForm`](crate::DialogForm), the form focuses it when no error control can take focus.
///
/// Inside a managed [`Form`](crate::Form), it lists the form's errors while `errors` is empty,
/// the form focuses it after a failed attempt, and a link moves focus to its control.
#[component]
pub fn ErrorSummary(props: ErrorSummaryProps) -> Element {
    let dialog_form = try_use_context::<DialogFormContext>();
    let form = use_form_controller();

    use_drop(move || {
        if let Some(form) = form {
            form.clear_summary();
        }
    });

    let own = props.errors.normalized();
    let errors = match form {
        Some(form) if own.is_empty() => form.errors(),
        _ => own,
    };
    let lines: Vec<Line> = errors
        .form
        .into_iter()
        .map(|message| Line {
            message,
            href: None,
            control_id: None,
        })
        .chain(errors.fields.into_iter().map(|error| {
            Line {
                message: form
                    .and_then(|form| form.summary_message(&error))
                    .unwrap_or(error.message),
                href: error.control_id.as_ref().map(|id| format!("#{id}")),
                control_id: error.control_id,
            }
        }))
        .collect();
    let id = props.id.unwrap_or_else(|| DEFAULT_ID.to_string());
    let heading_id = format!("{id}-heading");
    let class = compose([Some("ui-error-summary"), props.class.as_deref()]);
    let hidden = lines.is_empty();

    rsx! {
        section {
            aria_labelledby: heading_id.clone(),
            class,
            "data-ui-error-summary": "true",
            hidden,
            id,
            tabindex: "-1",
            onmounted: move |event: MountedEvent| {
                if let Some(dialog_form) = dialog_form {
                    dialog_form.set_summary(event.data());
                }

                if let Some(form) = form {
                    form.set_summary(Some(event.data()));
                }
            },
            ..props.attributes,
            h2 { id: heading_id, "{props.heading}" }
            ul {
                for line in lines {
                    li {
                        if let (Some(href), Some(control_id)) = (line.href, line.control_id) {
                            a {
                                href,
                                onclick: move |event: MouseEvent| {
                                    // The fragment link scrolls but doesn't focus the control,
                                    // and Dioxus Native follows no fragment links at all.
                                    let target = form.and_then(|form| form.control(&control_id));

                                    if let Some(control) = target {
                                        event.prevent_default();
                                        focus_element(Some(control));
                                    }
                                },
                                "{line.message}"
                            }
                        } else {
                            "{line.message}"
                        }
                    }
                }
            }
        }
    }
}
