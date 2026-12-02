//! `LumenTheme`: the color scheme and appearance preset for a subtree.

use dioxus::prelude::*;

use crate::class::compose;

/// Light or dark color scheme.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum LumenScheme {
    /// Lumen light.
    #[default]
    Light,
    /// Lumen dark.
    Dark,
}

impl LumenScheme {
    /// The `data-theme` and `data-lumen-scheme` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Light => "light",
            Self::Dark => "dark",
        }
    }

    /// The other scheme, for theme toggles.
    #[must_use]
    pub fn toggled(self) -> Self {
        match self {
            Self::Light => Self::Dark,
            Self::Dark => Self::Light,
        }
    }
}

/// An optional Lumen appearance preset. Every preset has light and dark variants.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum LumenPreset {
    /// The default Lumen 6 appearance.
    #[default]
    Default,
    /// The Lumen 5 look.
    Classic,
    /// Warm ivory surfaces with burgundy actions and serif headings.
    Paper,
    /// Sage surfaces with pine actions and rounded controls.
    Field,
    /// Cream canvas with terracotta actions and an amber accent.
    Clay,
    /// Cool neutrals with cyan-teal actions and soft brand-tinted shadows.
    Luminous,
    /// Dense product UI: graphite neutrals, electric indigo actions, and a lime accent.
    Voltage,
    /// Expressive and graphic: vermilion actions, ink borders, and solid offset shadows.
    Signal,
    /// Warm family and education look: oat canvas and sprout-green actions.
    KinJar,
    /// Neutral surfaces, monochrome actions, and restrained elevation.
    Studio,
}

impl LumenPreset {
    /// The `data-lumen-preset` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Classic => "classic",
            Self::Paper => "paper",
            Self::Field => "field",
            Self::Clay => "clay",
            Self::Luminous => "luminous",
            Self::Voltage => "voltage",
            Self::Signal => "signal",
            Self::KinJar => "kinjar",
            Self::Studio => "studio",
        }
    }
}

/// Props for [`LumenTheme`].
#[derive(Props, Clone, PartialEq)]
pub struct LumenThemeProps {
    /// Color scheme for this subtree.
    #[props(default)]
    pub scheme: LumenScheme,
    /// Appearance preset for this subtree.
    #[props(default)]
    pub preset: LumenPreset,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// The themed content, usually the whole app.
    pub children: Element,
}

/// Applies a Lumen color scheme and appearance preset to its children, and paints the canvas
/// background, text color, and font.
///
/// Lumen's stylesheet reads `data-theme`, `data-lumen-scheme`, and `data-lumen-preset` from any
/// ancestor, so this works on every renderer, including Dioxus Native, where an app cannot set
/// attributes on `<html>`. Nest it to theme a section differently.
#[component]
pub fn LumenTheme(props: LumenThemeProps) -> Element {
    let scheme = props.scheme.as_str();
    let class = compose([Some("ui-dioxus-theme"), props.class.as_deref()]);

    rsx! {
        div {
            class,
            "data-theme": scheme,
            "data-lumen-scheme": scheme,
            "data-lumen-preset": props.preset.as_str(),
            ..props.attributes,
            {props.children}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{LumenPreset, LumenScheme};

    #[test]
    fn scheme_toggles_and_serializes() {
        assert_eq!(LumenScheme::Light.toggled(), LumenScheme::Dark);
        assert_eq!(LumenScheme::Dark.as_str(), "dark");
        assert_eq!(LumenPreset::KinJar.as_str(), "kinjar");
    }
}
