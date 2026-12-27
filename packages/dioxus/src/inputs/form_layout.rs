//! `FieldGroup`, `ChoiceList`, `FormSection`, and `FormActions`: layout for the parts of a form.
//!
//! The markup matches lumen-react. `ChoiceList` also shares its `disabled` state with the cards
//! inside it, because [`CheckboxCard`](crate::CheckboxCard) and [`RadioCard`](crate::RadioCard)
//! handle clicks on the whole row themselves.

// cspell:words fieldset

use dioxus::prelude::*;

use super::checkbox_group::use_checkbox_group_provider;
use super::form_workflow::use_inherited_disabled_provider;
use super::number_field_host::has_flag;
use crate::class::compose;
use crate::hooks::use_id_or;
use crate::layout::{attr, heading, heading_level};

/// Props for [`FieldGroup`].
#[derive(Props, Clone, PartialEq)]
pub struct FieldGroupProps {
    /// Visible name of the group, rendered as its `<legend>`. Without one, pass `aria_label` or
    /// `aria_labelledby`.
    #[props(into)]
    pub legend: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<fieldset>` or global attribute.
    #[props(extends = GlobalAttributes, extends = fieldset)]
    pub attributes: Vec<Attribute>,
    /// The [`Field`](crate::Field)s to join.
    pub children: Element,
}

/// Related fields in one frame, such as a card number, its expiry, and its code.
///
/// Give a [`Field`](crate::Field) `span: FieldSpan::Half` or `span: FieldSpan::Third` to share a
/// row.
#[component]
pub fn FieldGroup(props: FieldGroupProps) -> Element {
    // A disabled fieldset leaves its controls out of submission and validation.
    use_inherited_disabled_provider(has_flag(&props.attributes, "disabled"));

    let class = compose([Some("ui-field-group"), props.class.as_deref()]);
    let legend = props.legend.filter(|legend| !legend.is_empty());

    rsx! {
        fieldset { class, "data-slot": "field-group", ..props.attributes,
            if let Some(legend) = legend {
                legend { "data-slot": "field-group-legend", "{legend}" }
            }
            div { "data-slot": "field-group-fields", {props.children} }
        }
    }
}

/// Props for [`ChoiceList`].
#[derive(Props, Clone, PartialEq)]
pub struct ChoiceListProps {
    /// Visible question or name of the choices, rendered as the `<legend>`. Without one, pass
    /// `aria_label` or `aria_labelledby`.
    #[props(into)]
    pub legend: Option<String>,
    /// Disables the fieldset and the cards in it. For radio cards, set `disabled` on the
    /// [`RadioGroup`](crate::RadioGroup) instead, so it doesn't submit its value either.
    #[props(default)]
    pub disabled: bool,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<fieldset>` or global attribute.
    #[props(extends = GlobalAttributes, extends = fieldset)]
    pub attributes: Vec<Attribute>,
    /// [`CheckboxCard`](crate::CheckboxCard)s or [`RadioCard`](crate::RadioCard)s, one per row.
    pub children: Element,
}

/// Choices as rows in one frame, with the control at the end of each row.
///
/// Put [`CheckboxCard`](crate::CheckboxCard)s inside it directly. For
/// [`RadioCard`](crate::RadioCard)s, wrap the list in a [`RadioGroup`](crate::RadioGroup), which
/// owns the selected value.
#[component]
pub fn ChoiceList(props: ChoiceListProps) -> Element {
    use_checkbox_group_provider(props.disabled);

    let class = compose([Some("ui-choice-list"), props.class.as_deref()]);
    let legend = props.legend.filter(|legend| !legend.is_empty());

    rsx! {
        fieldset {
            class,
            "data-slot": "choice-list",
            disabled: props.disabled,
            ..props.attributes,
            if let Some(legend) = legend {
                legend { "data-slot": "choice-list-legend", "{legend}" }
            }
            div { "data-slot": "choice-list-items", {props.children} }
        }
    }
}

/// Props for [`FormSection`].
#[derive(Props, Clone, PartialEq)]
pub struct FormSectionProps {
    /// The section title. It also names the section.
    #[props(into)]
    pub title: String,
    /// Supporting sentence under the title.
    #[props(into)]
    pub description: Option<String>,
    /// Heading level for the title. Defaults to 2; values outside 1-6 clamp.
    pub heading_level: Option<i64>,
    /// Section id. The title id is `{id}-title`; generated when unset.
    #[props(into)]
    pub id: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<section>` or global attribute.
    #[props(extends = GlobalAttributes, extends = section)]
    pub attributes: Vec<Attribute>,
    /// The fields of this section.
    pub children: Element,
}

/// A titled part of a form. Its text sits beside the fields in wide containers and above them in
/// narrow ones.
#[component]
pub fn FormSection(props: FormSectionProps) -> Element {
    let base_id = use_id_or(props.id.as_deref());
    let title_id = format!("{base_id}-title");
    let class = compose([Some("ui-form-section"), props.class.as_deref()]);
    let title_attributes = vec![
        attr("data-slot", "form-section-title"),
        attr("id", title_id.clone()),
    ];
    let title = props.title;
    let title = heading(
        heading_level(props.heading_level, 2),
        title_attributes,
        rsx! { "{title}" },
    );
    let description = props
        .description
        .filter(|description| !description.is_empty());

    rsx! {
        section {
            aria_labelledby: title_id,
            class,
            "data-slot": "form-section",
            id: props.id,
            ..props.attributes,
            div { "data-slot": "form-section-header",
                {title}
                if let Some(description) = description {
                    p { "data-slot": "form-section-description", "{description}" }
                }
            }
            div { "data-slot": "form-section-fields", {props.children} }
        }
    }
}

/// Props for [`FormActions`].
#[derive(Props, Clone, PartialEq)]
pub struct FormActionsProps {
    /// Short state before the actions, such as "Unsaved changes". Changes are announced politely;
    /// pass an empty string while there is nothing to say, so the live region already exists.
    #[props(into)]
    pub status: Option<String>,
    /// Keeps the actions at the bottom of the viewport while the form scrolls.
    #[props(default)]
    pub sticky: bool,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The buttons, with the primary one last.
    pub children: Element,
}

/// The form's closing row: an optional status, then its buttons.
#[component]
pub fn FormActions(props: FormActionsProps) -> Element {
    let class = compose([
        Some("ui-form-actions"),
        props.sticky.then_some("ui-form-actions--sticky"),
        props.class.as_deref(),
    ]);

    rsx! {
        div { class, "data-slot": "form-actions", ..props.attributes,
            if let Some(status) = props.status {
                p { "data-slot": "form-actions-status", role: "status", "{status}" }
            }
            {props.children}
        }
    }
}
