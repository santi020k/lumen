//! `Button`.

use dioxus::prelude::*;

use crate::class::compose;
use crate::liquid::{WebBehavior, use_web_behavior};

/// Visual treatment of a [`Button`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ButtonVariant {
    /// Solid brand button for the primary action.
    #[default]
    Default,
    /// Quiet filled button.
    Secondary,
    /// Bordered button.
    Outline,
    /// Button without a border or fill.
    Ghost,
    /// Destructive action.
    Destructive,
    /// Text link styled as a button.
    Link,
    /// Tinted brand fill for a prominent action that is not the primary one.
    Soft,
    /// Dashed border, for adding or dropping content.
    Dashed,
    /// Elevated button with a shadow.
    Raised,
    /// Outlined surface button that fills with the brand on hover.
    Wave,
    /// Solid brand button that inverts to the surface on hover.
    Iris,
    /// Surface button with ink text and a rotating gradient border.
    Orbit,
    /// Solid brand button with a diagonal glint.
    Shine,
    /// Tinted brand fill whose trailing Lumen icon moves forward.
    Launch,
}

impl ButtonVariant {
    /// The class suffix and `data-variant` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Secondary => "secondary",
            Self::Outline => "outline",
            Self::Ghost => "ghost",
            Self::Destructive => "destructive",
            Self::Link => "link",
            Self::Soft => "soft",
            Self::Dashed => "dashed",
            Self::Raised => "raised",
            Self::Wave => "wave",
            Self::Iris => "iris",
            Self::Orbit => "orbit",
            Self::Shine => "shine",
            Self::Launch => "launch",
        }
    }
}

/// Corner treatment of a [`Button`]. Omit it to keep the theme's button radius.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum ButtonShape {
    /// Fully rounded ends.
    Pill,
}

impl ButtonShape {
    fn class(self) -> &'static str {
        match self {
            Self::Pill => "ui-button--pill",
        }
    }
}

/// Semantic color, independent of button prominence.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum ButtonTone {
    /// A destructive action.
    Danger,
    /// A positive action.
    Success,
}

impl ButtonTone {
    fn class(self) -> &'static str {
        match self {
            Self::Danger => "ui-button--tone-danger",
            Self::Success => "ui-button--tone-success",
        }
    }
}

/// Size of a [`Button`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum ButtonSize {
    /// Default control height.
    #[default]
    Default,
    /// Compact control.
    Sm,
    /// Large control.
    Lg,
    /// Square icon-only control. Give it an `aria_label`.
    Icon,
}

impl ButtonSize {
    /// The size modifier class, such as `ui-button--sm`.
    pub(crate) fn class(self) -> &'static str {
        match self {
            Self::Default => "ui-button--default-size",
            Self::Sm => "ui-button--sm",
            Self::Lg => "ui-button--lg",
            Self::Icon => "ui-button--icon",
        }
    }
}

/// Props for [`Button`].
#[derive(Props, Clone, PartialEq)]
#[expect(
    clippy::struct_excessive_bools,
    reason = "Independent public Button effects compose with loading and disabled. Revisit with the next major props review."
)]
pub struct ButtonProps {
    /// Visual treatment.
    #[props(default)]
    pub variant: ButtonVariant,
    /// Optional semantic color. Omit to preserve the variant color.
    pub tone: Option<ButtonTone>,
    /// Control size.
    #[props(default)]
    pub size: ButtonSize,
    /// Optional corner treatment. Omit to keep the theme's button radius.
    pub shape: Option<ButtonShape>,
    /// Disables the button.
    #[props(default)]
    pub disabled: bool,
    /// Shows a spinner and sets `aria-busy` and `aria-disabled`. The button stays focusable, so
    /// keyboard focus survives the request, and ignores clicks until loading ends.
    #[props(default)]
    pub loading: bool,
    /// Opts into the liquid press highlight and sets `data-ui-liquid="true"`. Browsers and
    /// webviews start the highlight at a primary pointer press, or in the center for Enter and
    /// Space; Dioxus Native keeps the static style. Events and semantics are unchanged.
    #[props(default)]
    pub liquid: bool,
    /// Adds the rotating gradient border (`ui-button--effect-orbit`). Combines with any variant
    /// and the other effects.
    #[props(default)]
    pub orbit: bool,
    /// Adds the diagonal glint (`ui-button--effect-shine`). Combines with any variant and the
    /// other effects.
    #[props(default)]
    pub shine: bool,
    /// Adds the trailing Lumen icon motion (`ui-button--effect-launch`). Combines with any
    /// variant and the other effects.
    #[props(default)]
    pub launch: bool,
    /// The native button type. Defaults to `button`, so it never submits a form by accident.
    #[props(default = "button".to_string(), into)]
    pub r#type: String,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Click handler.
    pub onclick: Option<EventHandler<MouseEvent>>,
    /// Any other `<button>` or global attribute.
    #[props(extends = GlobalAttributes, extends = button)]
    pub attributes: Vec<Attribute>,
    /// Button label and icons.
    pub children: Element,
}

/// A button with Lumen's variants, sizes, and loading state.
///
/// Renders the same markup as `Button` in `@santi020k/lumen-react`.
#[component]
pub fn Button(props: ButtonProps) -> Element {
    let loading = props.loading;
    crate::icons::use_button_foreground(props.variant, props.tone, props.disabled && !loading);
    let variant = format!("ui-button--{}", props.variant.as_str());
    let class = compose([
        Some("ui-button"),
        props.tone.map(ButtonTone::class),
        Some(variant.as_str()),
        Some(props.size.class()),
        props.shape.map(ButtonShape::class),
        props.orbit.then_some("ui-button--effect-orbit"),
        props.shine.then_some("ui-button--effect-shine"),
        props.launch.then_some("ui-button--effect-launch"),
        loading.then_some("ui-button--loading"),
        props.class.as_deref(),
    ]);
    let onclick = props.onclick;
    let liquid = props.liquid;
    let behavior = use_web_behavior(liquid.then_some(WebBehavior::LiquidPress));

    // Loading uses `aria-disabled` rather than the native attribute, which would drop keyboard
    // focus mid-request. Canceling the click also cancels a submit button's form submission.
    rsx! {
        button {
            aria_busy: loading.then_some("true"),
            aria_disabled: loading.then_some("true"),
            class,
            "data-slot": "button",
            "data-ui-liquid": liquid.then_some("true"),
            "data-ui-dioxus-behavior": behavior,
            disabled: props.disabled.then_some(true),
            r#type: props.r#type,
            onclick: move |event| {
                if loading {
                    event.prevent_default();
                    event.stop_propagation();
                } else if let Some(handler) = onclick {
                    handler.call(event);
                }
            },
            ..props.attributes,
            if loading {
                span { aria_hidden: "true", class: "ui-spinner" }
            }
            span { class: "ui-button__content", {props.children} }
        }
    }
}
