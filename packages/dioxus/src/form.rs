//! Form primitives: `Label`, `Input`, `Textarea`, `Field`, `FieldError`, `Checkbox`, and `Switch`.

use dioxus::prelude::*;

use crate::class::{Glass, compose};
use crate::hooks::next_generated_id;
use crate::inputs::form_workflow::{
    FieldEntry, FormController, text_attribute, use_control_mount, use_form_controller,
    use_report_value,
};
use crate::inputs::number_field_host::{has_flag, use_scripting};

/// Field state shared with the controls and error inside a [`Field`].
#[derive(Clone, Debug, Default, PartialEq)]
struct FieldContext {
    control_id: Option<String>,
    invalid: bool,
    /// The field name the form knows the value by.
    name: Option<String>,
    required: bool,
    hint_id: Option<String>,
    /// A labelled field gives its control `id`, `name`, and `required` when it has none.
    labelled: bool,
}

impl FieldContext {
    fn error_id(&self) -> Option<String> {
        self.control_id.as_ref().map(|id| format!("{id}-error"))
    }
}

fn use_field() -> Option<FieldContext> {
    try_use_context::<Signal<FieldContext>>().map(|field| field.read().clone())
}

/// How a control takes the `required` flag of a labelled [`Field`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum RequiredAttribute {
    /// A native control: `required`.
    Native,
    /// A control drawn with ARIA, such as a checkbox button: `aria-required`.
    Aria,
}

/// What a control inside a [`Field`] and a [`Form`](crate::Form) renders and reports.
#[derive(Clone)]
pub(crate) struct FieldControl {
    pub(crate) aria_invalid: Option<&'static str>,
    pub(crate) aria_describedby: Option<String>,
    /// The name the control's value is reported under.
    pub(crate) name: Option<String>,
    /// The control id, for error focus.
    pub(crate) id: Option<String>,
    pub(crate) form: Option<FormController>,
}

impl FieldControl {
    /// Reports that the control lost focus.
    pub(crate) fn blur(&self) {
        if let (Some(form), Some(name)) = (self.form, self.name.as_deref()) {
            form.blur(name);
        }
    }

    /// Registers the mounted control for error focus.
    pub(crate) fn mount(&self, mounted: CopyValue<Option<String>>, event: &MountedEvent) {
        if let (Some(form), Some(id)) = (self.form, self.id.clone()) {
            form.mount_control(id.clone(), event.data());

            let mut mounted = mounted;

            mounted.set(Some(id));
        }
    }
}

/// Wires a control to its [`Field`] and [`Form`](crate::Form), mirroring what the Lumen web
/// runtime sets after hydration.
///
/// Inside a labelled field the control gets the field's `id`, `name`, and `required` unless it
/// sets its own. `aria-describedby` joins the app's ids, the field's hint, and its error while
/// the field is invalid; `aria-invalid` also follows the form's error for the control's name.
/// `own_name` is a name prop the control renders itself, such as a checkbox's hidden input.
pub(crate) fn use_field_control(
    attributes: &mut Vec<Attribute>,
    own_name: Option<String>,
    required: RequiredAttribute,
) -> FieldControl {
    let field = use_field();
    let form = use_form_controller();
    let mut id = text_attribute(attributes, "id");
    let own_name = own_name.or_else(|| text_attribute(attributes, "name"));
    let mut name = own_name.clone();

    if let Some(field) = field.as_ref() {
        if field.labelled {
            if id.is_none()
                && let Some(control_id) = field.control_id.clone()
            {
                attributes.push(Attribute::new("id", control_id.clone(), None, false));
                id = Some(control_id);
            }

            if own_name.is_none()
                && required == RequiredAttribute::Native
                && let Some(field_name) = field.name.clone()
            {
                attributes.push(Attribute::new("name", field_name, None, false));
            }

            let flag = match required {
                RequiredAttribute::Native => "required",
                RequiredAttribute::Aria => "aria-required",
            };

            // The control's own flag wins, even `required: false`.
            if field.required && !attributes.iter().any(|attribute| attribute.name == flag) {
                attributes.push(Attribute::new(flag, "true", None, false));
            }
        }

        if name.is_none() {
            name.clone_from(&field.name);
        }
    }

    let field_invalid = field.as_ref().is_some_and(|field| field.invalid);
    let form_invalid = match (form, name.as_deref()) {
        (Some(form), Some(name)) => form.field_error(name).is_some(),
        _ => false,
    };
    let field_ids = field
        .as_ref()
        .map(|field| {
            let error_id = field.invalid.then(|| field.error_id()).flatten();

            compose([field.hint_id.as_deref(), error_id.as_deref()])
        })
        .filter(|ids| !ids.is_empty());
    let aria_describedby = merge_described_by(attributes, field_ids.as_deref());

    FieldControl {
        aria_invalid: (field_invalid || form_invalid).then_some("true"),
        aria_describedby,
        name,
        id,
        form,
    }
}

/// Removes the app's own `aria-describedby` from spread attributes and joins it with the field
/// error id, so a control inside an invalid [`Field`] renders one attribute listing both.
pub(crate) fn merge_described_by(
    attributes: &mut Vec<Attribute>,
    field_error: Option<&str>,
) -> Option<String> {
    let own = attributes
        .iter()
        .position(|attribute| attribute.name == "aria-describedby")
        .and_then(|index| match attributes.remove(index).value {
            dioxus::dioxus_core::AttributeValue::Text(text) => Some(text),
            _ => None,
        });
    let mut ids: Vec<&str> = Vec::new();

    for id in own
        .as_deref()
        .into_iter()
        .chain(field_error)
        .flat_map(str::split_whitespace)
    {
        if !ids.contains(&id) {
            ids.push(id);
        }
    }

    (!ids.is_empty()).then(|| ids.join(" "))
}

/// Props for [`Label`].
#[derive(Props, Clone, PartialEq)]
pub struct LabelProps {
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<label>` or global attribute, such as `r#for`.
    #[props(extends = GlobalAttributes, extends = label)]
    pub attributes: Vec<Attribute>,
    /// Label text.
    pub children: Element,
}

/// A form label.
#[component]
pub fn Label(props: LabelProps) -> Element {
    let class = compose([Some("ui-label"), props.class.as_deref()]);

    rsx! {
        label { class, ..props.attributes, {props.children} }
    }
}

/// Height of a text control.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ControlSize {
    /// Default control height.
    #[default]
    Default,
    /// Compact control.
    Sm,
    /// Large control.
    Lg,
}

impl ControlSize {
    fn input_class(self) -> Option<&'static str> {
        match self {
            Self::Default => None,
            Self::Sm => Some("ui-input--sm"),
            Self::Lg => Some("ui-input--lg"),
        }
    }
}

/// Props for [`Input`].
#[derive(Props, Clone, PartialEq)]
pub struct InputProps {
    /// The native input type. Defaults to `text`.
    #[props(default = "text".to_string(), into)]
    pub r#type: String,
    /// Control height.
    #[props(default)]
    pub visual_size: ControlSize,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Fires on every edit.
    pub oninput: Option<EventHandler<FormEvent>>,
    /// Fires when the value is committed.
    pub onchange: Option<EventHandler<FormEvent>>,
    /// Any other `<input>` or global attribute, such as `id`, `value`, or `placeholder`.
    #[props(extends = GlobalAttributes, extends = input)]
    pub attributes: Vec<Attribute>,
}

/// A single-line text input.
///
/// Inside a managed [`Form`](crate::Form) it reports its value, edits, and lost focus under its
/// `name`, or the name of its [`Field`].
#[component]
pub fn Input(mut props: InputProps) -> Element {
    let control = use_field_control(&mut props.attributes, None, RequiredAttribute::Native);
    let mounted = use_control_mount(control.form.as_ref());

    let report_value = use_report_value(
        control.form.as_ref(),
        control.name.clone(),
        text_attribute(&props.attributes, "value"),
        false,
        has_flag(&props.attributes, "disabled"),
    );

    let class = compose([
        Some("ui-input"),
        props.visual_size.input_class(),
        props.class.as_deref(),
    ]);
    let (oninput, onchange) = (props.oninput, props.onchange);
    let (on_blur, on_mount) = (control.clone(), control.clone());

    rsx! {
        input {
            aria_describedby: control.aria_describedby,
            aria_invalid: control.aria_invalid,
            class,
            r#type: props.r#type,
            oninput: move |event: FormEvent| {
                report_value.call(Some(event.value()));

                if let Some(handler) = oninput {
                    handler.call(event);
                }
            },
            onchange: move |event| {
                if let Some(handler) = onchange {
                    handler.call(event);
                }
            },
            onblur: move |_| on_blur.blur(),
            onmounted: move |event: MountedEvent| on_mount.mount(mounted, &event),
            ..props.attributes,
        }
    }
}

/// Props for [`Textarea`].
#[derive(Props, Clone, PartialEq)]
pub struct TextareaProps {
    /// Visible rows. Defaults to 4.
    #[props(default = 4)]
    pub rows: u32,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Fires on every edit.
    pub oninput: Option<EventHandler<FormEvent>>,
    /// Any other `<textarea>` or global attribute, such as `id` or `value`.
    #[props(extends = GlobalAttributes, extends = textarea)]
    pub attributes: Vec<Attribute>,
}

/// A multi-line text input. Inside a managed [`Form`](crate::Form) it reports to the form like
/// [`Input`].
#[component]
pub fn Textarea(mut props: TextareaProps) -> Element {
    let control = use_field_control(&mut props.attributes, None, RequiredAttribute::Native);
    let mounted = use_control_mount(control.form.as_ref());

    let report_value = use_report_value(
        control.form.as_ref(),
        control.name.clone(),
        text_attribute(&props.attributes, "value"),
        false,
        has_flag(&props.attributes, "disabled"),
    );

    let class = compose([Some("ui-textarea"), props.class.as_deref()]);
    let oninput = props.oninput;
    let (on_blur, on_mount) = (control.clone(), control.clone());

    rsx! {
        textarea {
            aria_describedby: control.aria_describedby,
            aria_invalid: control.aria_invalid,
            class,
            rows: "{props.rows}",
            oninput: move |event: FormEvent| {
                report_value.call(Some(event.value()));

                if let Some(handler) = oninput {
                    handler.call(event);
                }
            },
            onblur: move |_| on_blur.blur(),
            onmounted: move |event: MountedEvent| on_mount.mount(mounted, &event),
            ..props.attributes,
        }
    }
}

/// Share of a [`FieldGroup`](crate::FieldGroup) row that a [`Field`] takes.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum FieldSpan {
    /// The whole row.
    #[default]
    Full,
    /// Half of the row.
    Half,
    /// A third of the row.
    Third,
}

impl FieldSpan {
    /// The `data-ui-field-span` value. A full-width field needs no attribute.
    fn attribute(self) -> Option<&'static str> {
        match self {
            Self::Full => None,
            Self::Half => Some("half"),
            Self::Third => Some("third"),
        }
    }
}

/// Props for [`Field`].
#[derive(Props, Clone, PartialEq)]
pub struct FieldProps {
    /// Id of the control this field labels and validates. A labelled field generates one when
    /// it is not set.
    #[props(into)]
    pub control_id: Option<String>,
    /// Ids of descriptions for the control, added to `data-ui-field-describedby`.
    #[props(into)]
    pub described_by: Option<String>,
    /// `aria-describedby` of the field element itself; also added to `data-ui-field-describedby`.
    #[props(into)]
    pub aria_describedby: Option<String>,
    /// Marks the field and its control as invalid.
    #[props(default)]
    pub invalid: bool,
    /// Visible label. With one, the field renders its label, required mark, hint, and error,
    /// and gives its control the `id`, `name`, `required`, and `aria-describedby` they need.
    #[props(into)]
    pub label: Option<String>,
    /// Help text under the control of a labelled field, linked with `aria-describedby`.
    #[props(into)]
    pub hint: Option<String>,
    /// An explicit error message. A non-empty message marks the field invalid and wins over the
    /// form's error for this field.
    #[props(into)]
    pub error: Option<String>,
    /// Field name. Inside a [`Form`](crate::Form) the field shows the form's error for it and
    /// registers its checks under it; a labelled field also names its control.
    #[props(into)]
    pub name: Option<String>,
    /// The value must not be empty. A labelled field shows a required mark and marks its control.
    /// A managed [`Form`](crate::Form) checks it with its `required_message`.
    #[props(default)]
    pub required: bool,
    /// The field's own rule inside a managed [`Form`](crate::Form): it receives the value and
    /// returns a message, or `None` when the value is valid. Runs after the `required` check.
    pub validate: Option<Callback<String, Option<String>>>,
    /// The controlled value of a control that doesn't report to the form by itself, such as a
    /// [`Select`](crate::Select) or a date picker. A change counts as an edit.
    #[props(into)]
    pub value: Option<String>,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Share of the row inside a [`FieldGroup`](crate::FieldGroup).
    #[props(default)]
    pub span: FieldSpan,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The control, or a label, control, description, and error without `label`.
    pub children: Element,
}

fn non_empty(text: Option<String>) -> Option<String> {
    text.filter(|text| !text.trim().is_empty())
}

/// Groups a label, a control, and its validation message.
///
/// Controls inside an invalid field get `aria-invalid="true"` and point `aria-describedby`
/// at the [`FieldError`], which is what the web runtime does after hydration.
///
/// With a `label`, the field renders the label, a required mark, the `hint`, and the error
/// itself, like lumen-react's labelled `Field`. Its error is `error`, else the enclosing
/// [`Form`](crate::Form)'s error for its `name`.
#[component]
pub fn Field(props: FieldProps) -> Element {
    let form = use_form_controller();
    let label = non_empty(props.label.clone());
    let labelled = label.is_some();
    let mut generated = use_hook(|| CopyValue::new(None::<String>));
    let control_id = if labelled && props.control_id.as_deref().is_none_or(str::is_empty) {
        if generated.peek().is_none() {
            generated.set(Some(next_generated_id()));
        }

        generated.peek().clone()
    } else {
        props.control_id.clone()
    };
    let name = non_empty(props.name.clone());
    let required = props.required;
    let hint = non_empty(props.hint.clone()).filter(|_| labelled);
    let hint_id = hint
        .as_ref()
        .and(control_id.as_ref())
        .map(|id| format!("{id}-hint"));
    let form_message = match (form, name.as_deref()) {
        (Some(form), Some(name)) => form.field_error(name),
        _ => None,
    };
    let message = non_empty(props.error.clone()).or(form_message);
    let invalid = props.invalid || message.is_some();

    // The field's checks, for a managed form's whole-form validation.
    let key = use_hook(move || form.map(FormController::next_key));

    use_drop(move || {
        if let (Some(form), Some(key)) = (form, key) {
            form.unregister(key);
        }
    });

    if let (Some(form), Some(key)) = (form, key) {
        match name.clone() {
            Some(name) => form.register(FieldEntry {
                key,
                name,
                control_id: control_id.clone(),
                label: label.clone(),
                required,
                rule: props.validate,
            }),
            None => form.unregister(key),
        }
    }

    let _ = use_report_value(
        form.as_ref(),
        name.clone().filter(|_| props.value.is_some()),
        props.value.clone(),
        true,
        false,
    );

    let context = FieldContext {
        control_id: control_id.clone(),
        invalid,
        name,
        required,
        hint_id: hint_id.clone(),
        labelled,
    };
    let mut shared = use_context_provider(|| Signal::new(context.clone()));

    use_effect(use_reactive((&context,), move |(context,)| {
        if *shared.peek() != context {
            shared.set(context);
        }
    }));

    let glass = props.glass.class("ui-field");
    let class = compose([Some("ui-field"), glass.as_deref(), props.class.as_deref()]);
    let field_described_by = Some(compose([
        props.aria_describedby.as_deref(),
        props.described_by.as_deref(),
    ]))
    .filter(|ids| !ids.is_empty());

    if let Some(label) = label {
        let id = control_id.unwrap_or_default();
        let field_control = id.clone();

        return rsx! {
            div {
                aria_describedby: props.aria_describedby,
                class,
                "data-invalid": invalid.then_some("true"),
                "data-ui-field": "true",
                "data-ui-field-control": field_control,
                "data-ui-field-describedby": field_described_by,
                "data-ui-field-span": props.span.attribute(),
                ..props.attributes,
                Label { r#for: id,
                    "{label}"
                    if required {
                        span { aria_hidden: "true", class: "ui-field__required", "*" }
                    }
                }
                {props.children}
                if let Some(hint) = hint {
                    p {
                        class: "ui-field__hint",
                        "data-ui-field-hint": "true",
                        id: hint_id,
                        "{hint}"
                    }
                }
                FieldError { message }
            }
        };
    }

    rsx! {
        div {
            aria_describedby: props.aria_describedby,
            class,
            "data-invalid": invalid.then_some("true"),
            "data-ui-field": "true",
            "data-ui-field-control": control_id,
            "data-ui-field-describedby": field_described_by,
            "data-ui-field-span": props.span.attribute(),
            ..props.attributes,
            {props.children}
        }
    }
}

/// Props for [`FieldError`].
#[derive(Props, Clone, PartialEq)]
pub struct FieldErrorProps {
    /// The validation message. The element is hidden while there is no message. Inside a
    /// [`Field`] with a `name`, it defaults to the form's error for that name.
    #[props(into)]
    pub message: Option<String>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<p>` or global attribute.
    #[props(extends = GlobalAttributes, extends = p)]
    pub attributes: Vec<Attribute>,
}

/// The validation message of a [`Field`].
#[component]
pub fn FieldError(props: FieldErrorProps) -> Element {
    let field = use_field();
    let form = use_form_controller();
    let id = field.as_ref().and_then(FieldContext::error_id);
    let fallback = match (form, field.as_ref().and_then(|field| field.name.as_deref())) {
        (Some(form), Some(name)) => form.field_error(name),
        _ => None,
    };
    let message = props
        .message
        .filter(|message| !message.is_empty())
        .or(fallback);
    let class = compose([Some("ui-field-error"), props.class.as_deref()]);
    let hidden = message.is_none();

    rsx! {
        p {
            class,
            "data-ui-field-error": "true",
            hidden,
            id,
            ..props.attributes,
            if let Some(message) = message {
                "{message}"
            }
        }
    }
}

/// Props for [`Checkbox`] and [`Switch`].
#[derive(Props, Clone, PartialEq)]
pub struct CheckboxProps {
    /// Controlled state. Leave unset to let the control manage itself.
    pub checked: Option<bool>,
    /// Initial state when uncontrolled.
    #[props(default)]
    pub default_checked: bool,
    /// Shows the mixed state (`aria-checked="mixed"`), as for a "select all" row. Activating the
    /// control still reports `true`; clear this prop when the app resolves the mix.
    #[props(default)]
    pub indeterminate: bool,
    /// Disables the control.
    #[props(default)]
    pub disabled: bool,
    /// Form field name. When set and checked, a hidden input submits `value`. Inside a labelled
    /// [`Field`], it defaults to the field's name.
    #[props(into)]
    pub name: Option<String>,
    /// Submitted value when checked. Defaults to `on`, like a native checkbox.
    #[props(default = "on".to_string(), into)]
    pub value: String,
    /// Called with the new checked state.
    pub onchange: Option<EventHandler<bool>>,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<button>` or global attribute. Name the control with `aria_label`,
    /// `aria_labelledby`, a wrapping `<label>`, or a labelled [`Field`].
    #[props(extends = GlobalAttributes, extends = button)]
    pub attributes: Vec<Attribute>,
}

/// Blitz 0.2 skips the pseudo-elements used for these indicators in browsers.
pub(crate) fn native_check_indicator(role: &str, state: &str) -> Element {
    match (role, state) {
        ("switch", _) => rsx! { span { aria_hidden: "true", class: "ui-dioxus-switch-thumb" } },
        ("checkbox", "true" | "mixed") => {
            let mark = if state == "mixed" { "−" } else { "✓" };
            rsx! { span { aria_hidden: "true", class: "ui-dioxus-check-mark", "{mark}" } }
        }
        _ => rsx! {},
    }
}

fn checked_control(base: &'static str, role: &'static str, mut props: CheckboxProps) -> Element {
    let native = use_scripting() == Some(false);
    let mut internal = use_signal(|| props.default_checked);
    let controlled = props.checked;
    let checked = controlled.unwrap_or_else(|| *internal.read());
    let aria_checked = match (props.indeterminate, checked) {
        (true, _) => "mixed",
        (false, true) => "true",
        (false, false) => "false",
    };
    let control = use_field_control(
        &mut props.attributes,
        props.name.clone(),
        RequiredAttribute::Aria,
    );
    let mounted = use_control_mount(control.form.as_ref());
    let indeterminate = props.indeterminate;
    let submitted_value = props.value.clone();

    let report_value = use_report_value(
        control.form.as_ref(),
        control.name.clone(),
        (checked && !indeterminate).then(|| submitted_value.clone()),
        false,
        props.disabled,
    );

    let report =
        use_callback(move |next: bool| report_value.call(next.then(|| submitted_value.clone())));
    let class = compose([Some(base), props.class.as_deref()]);
    let onchange = props.onchange;
    let disabled = props.disabled;
    let submitted = control
        .name
        .clone()
        .filter(|_| checked && !indeterminate && !disabled);
    let mut toggle = move || {
        if disabled {
            return;
        }
        let next = indeterminate || !checked;
        if controlled.is_none() {
            internal.set(next);
        }
        report.call(next);
        if let Some(handler) = onchange {
            handler.call(next);
        }
    };
    let (on_blur, on_mount) = (control.clone(), control.clone());

    rsx! {
        button {
            aria_checked,
            aria_describedby: control.aria_describedby,
            aria_invalid: control.aria_invalid,
            class,
            disabled,
            role,
            r#type: "button",
            "data-ui-dioxus-native": native.then_some("true"),
            onclick: move |_| toggle(),
            onkeyup: move |event| {
                // Blitz does not synthesize button clicks for keyboard activation.
                if native && (event.key() == Key::Enter || matches!(event.key(), Key::Character(key) if key == " ")) {
                    event.prevent_default();
                    toggle();
                }
            },
            onblur: move |_| on_blur.blur(),
            onmounted: move |event: MountedEvent| on_mount.mount(mounted, &event),
            ..props.attributes,
            if native {
                {native_check_indicator(role, aria_checked)}
            }
        }
        if let Some(name) = submitted {
            input { r#type: "hidden", name, value: props.value }
        }
    }
}

/// Props for [`Switch`]; the same as [`CheckboxProps`].
pub type SwitchProps = CheckboxProps;

/// A checkbox that renders the same in browsers and in Dioxus Native.
///
/// It is a `<button role="checkbox">` with `aria-checked`, because Blitz does not yet support
/// `appearance: none` on native inputs. Space and click toggle it.
#[component]
pub fn Checkbox(props: CheckboxProps) -> Element {
    checked_control("ui-checkbox", "checkbox", props)
}

/// An on/off switch, rendered as `<button role="switch">` for the same reason as [`Checkbox`].
#[component]
pub fn Switch(props: SwitchProps) -> Element {
    checked_control("ui-switch", "switch", props)
}

#[cfg(test)]
mod tests {
    use super::{Checkbox, Field, Input, Switch, Textarea};
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use crate::{CheckboxCard, CheckboxGroupItem, Tabs, TabsList, TabsTrigger};
    use dioxus::prelude::*;

    #[test]
    fn native_form_fallback_styles_are_renderer_specific() {
        for scripting in [None, Some(true), Some(false)] {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! {
                crate::Form {
                    preset: crate::FormPreset::Rounded,
                    density: crate::FormDensity::Compact,
                    field_variant: crate::FieldVariant::Filled,
                    label_placement: crate::LabelPlacement::Inside,
                    Field { label: "City", Input {} }
                }
            });
            set_scripting_for_tests(None);
            assert_eq!(
                html.contains("data-ui-dioxus-native"),
                scripting == Some(false)
            );
            assert!(html.contains("data-ui-form-preset=\"rounded\""));
            assert!(html.contains("data-ui-density=\"compact\""));
            assert!(html.contains("data-ui-field-variant=\"filled\""));
            assert!(html.contains("data-ui-label-placement=\"inside\""));
        }
    }

    #[test]
    fn every_field_variant_renders_its_web_value() {
        use crate::FieldVariant;

        for (variant, value) in [
            (FieldVariant::Outline, "outline"),
            (FieldVariant::Filled, "filled"),
            (FieldVariant::Underline, "underline"),
            (FieldVariant::Quiet, "quiet"),
            (FieldVariant::Soft, "soft"),
            (FieldVariant::Inset, "inset"),
        ] {
            assert_eq!(variant.as_str(), value);
            let html = dioxus_ssr::render_element(rsx! {
                crate::Form { field_variant: variant, Field { label: "City", Input {} } }
            });
            assert!(
                html.contains(&format!("data-ui-field-variant=\"{value}\"")),
                "{value}: {html}"
            );
        }

        let html = dioxus_ssr::render_element(rsx! {
            crate::Form { Field { label: "City", Input {} } }
        });
        assert!(!html.contains("data-ui-field-variant"));
    }

    #[test]
    fn native_indicators_are_decorative_and_leave_submitted_values_intact() {
        for scripting in [None, Some(true), Some(false)] {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! {
                Checkbox { checked: true, name: "consent", value: "yes" }
                Checkbox { indeterminate: true }
                Checkbox { checked: false }
                CheckboxCard { checked: true, label: "News", value: "news" }
                CheckboxGroupItem { checked: true, "All" }
                Switch { checked: true, aria_label: "Alerts" }
                Switch { checked: false, aria_label: "Updates" }
                Tabs { default_value: "first",
                    TabsList {
                        TabsTrigger { value: "first", "First" }
                    }
                }
            });
            set_scripting_for_tests(None);
            assert!(html.contains("name=\"consent\""));
            assert!(html.contains("value=\"yes\""));
            assert!(html.contains("aria-checked=\"mixed\""));
            if scripting == Some(false) {
                assert_eq!(html.matches("ui-dioxus-check-mark").count(), 4);
                assert_eq!(html.matches("ui-dioxus-switch-thumb").count(), 2);
                assert!(html.contains('−'));
                assert!(html.contains('✓'));
                assert!(html.contains("aria-hidden=\"true\""));
            } else {
                assert!(!html.contains("data-ui-dioxus-native"));
                assert!(!html.contains("ui-dioxus-check-mark"));
                assert!(!html.contains("ui-dioxus-switch-thumb"));
            }
        }
    }

    #[test]
    fn a_labelled_field_wires_its_label_hint_error_and_control() {
        let html = dioxus_ssr::render_element(rsx! {
            Field {
                control_id: "email",
                error: "Enter an email address.",
                hint: "We send the invite here.",
                label: "Email",
                name: "email",
                required: true,
                Input { r#type: "email" }
            }
        });

        assert!(html.contains("for=\"email\""));
        assert!(html.contains(">Email<"));
        assert!(html.contains("class=\"ui-field__required\""));
        assert!(html.contains("id=\"email-hint\""));
        assert!(html.contains("We send the invite here."));
        assert!(html.contains("id=\"email-error\""));
        assert!(html.contains("Enter an email address."));
        assert!(html.contains("data-invalid=\"true\""));
        assert!(html.contains("aria-invalid=\"true\""));
        assert!(html.contains("aria-describedby=\"email-hint email-error\""));
        assert!(html.contains("name=\"email\""));
        assert!(html.contains("required=\"true\""));
    }

    #[test]
    fn a_labelled_field_generates_an_id_and_its_control_keeps_its_own_props() {
        let html = dioxus_ssr::render_element(rsx! {
            Field { label: "Bio", name: "bio",
                Textarea { aria_describedby: "bio-count", name: "about" }
            }
        });

        assert!(html.contains("for=\"lumen-uid-"));
        assert!(html.contains("id=\"lumen-uid-"));
        assert!(html.contains("name=\"about\""));
        assert!(!html.contains("name=\"bio\""));
        assert!(!html.contains("aria-invalid"));
        assert!(!html.contains("ui-field__required"));
        // No hint and no error: only the app's own description.
        assert!(html.contains("aria-describedby=\"bio-count\""));
    }

    #[test]
    fn a_checkbox_in_a_labelled_field_takes_its_id_name_and_aria_required() {
        let html = dioxus_ssr::render_element(rsx! {
            Field { control_id: "terms", label: "I accept the terms", name: "terms", required: true,
                Checkbox { default_checked: true }
            }
        });

        assert!(html.contains("id=\"terms\""));
        assert!(html.contains("aria-required=\"true\""));
        assert!(html.contains("name=\"terms\""));
        assert!(html.contains("value=\"on\""));
    }

    #[test]
    fn a_plain_field_renders_as_before() {
        let html = dioxus_ssr::render_element(rsx! {
            Field { control_id: "name", invalid: true,
                Input { id: "name" }
            }
        });

        assert!(!html.contains("<label"));
        assert!(!html.contains("required"));
        assert!(html.contains("aria-describedby=\"name-error\""));
        assert!(html.contains("aria-invalid=\"true\""));
    }
}
