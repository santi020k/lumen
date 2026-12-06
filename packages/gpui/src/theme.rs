//! Installs Lumen presets and custom palettes as `gpui-component`'s light and dark themes.
//!
//! Lumen's light and dark configs replace `Theme::light_theme` and `Theme::dark_theme`, so
//! `Theme::change` and `Theme::sync_system_appearance` keep Lumen's colors when they switch mode.

use std::fmt;
use std::rc::Rc;

use gpui_kit::component::{Theme, ThemeConfig, ThemeMode, ThemeRegistry, ThemeSet};
use gpui_kit::{App, Global, SharedString, Window};
use lumen_gpui_theme::{LumenCustomPalette, LumenPreset, LumenScheme, LumenThemeSpec};

/// Why a Lumen theme could not be installed.
#[derive(Debug)]
#[non_exhaustive]
pub enum LumenThemeError {
    /// The `ThemeSet` JSON did not parse.
    InvalidThemeSet(serde_json::Error),
    /// The `ThemeSet` has no theme for the requested scheme.
    MissingScheme {
        /// The theme set's name.
        set: String,
        /// The scheme it lacks.
        scheme: LumenScheme,
    },
}

impl fmt::Display for LumenThemeError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidThemeSet(error) => write!(formatter, "invalid ThemeSet JSON: {error}"),
            Self::MissingScheme { set, scheme } => write!(
                formatter,
                "the {set} theme set has no {} theme",
                scheme.as_str()
            ),
        }
    }
}

impl std::error::Error for LumenThemeError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Self::InvalidThemeSet(error) => Some(error),
            Self::MissingScheme { .. } => None,
        }
    }
}

impl From<serde_json::Error> for LumenThemeError {
    fn from(error: serde_json::Error) -> Self {
        Self::InvalidThemeSet(error)
    }
}

/// The Lumen theme an application is showing.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct LumenThemeSelection {
    /// The preset, or the preset a custom palette inherits typography, radii, and shadows from.
    pub preset: LumenPreset,
    /// Light or dark.
    pub scheme: LumenScheme,
    /// The custom palette's name, when one is installed instead of the preset's colors.
    pub custom: Option<SharedString>,
}

impl LumenThemeSelection {
    /// The token spec of [`preset`](Self::preset) in [`scheme`](Self::scheme).
    ///
    /// With a custom palette, its typography, radii, and shadows still match this spec, but read
    /// colors from `cx.theme()` instead.
    pub const fn spec(&self) -> &'static LumenThemeSpec {
        self.preset.spec(self.scheme)
    }
}

impl Default for LumenThemeSelection {
    fn default() -> Self {
        Self {
            preset: LumenPreset::Default,
            scheme: LumenScheme::Light,
            custom: None,
        }
    }
}

#[derive(Clone, Debug, Default)]
struct LumenThemeGlobal(LumenThemeSelection);

impl Global for LumenThemeGlobal {}

/// The Lumen theme the application is showing, or the default preset in light mode before
/// [`init`](crate::init) or any `apply_*` call.
pub fn current_theme(cx: &App) -> LumenThemeSelection {
    // `map_or_default` needs Rust 1.98; the crate supports Rust 1.91 (see the README).
    cx.try_global::<LumenThemeGlobal>()
        .map_or_else(LumenThemeSelection::default, |global| global.0.clone())
}

/// Installs a built-in preset and shows it in `scheme`.
///
/// # Errors
///
/// Fails only if the embedded theme data is corrupt, which the crate's tests rule out.
pub fn apply_preset(
    preset: LumenPreset,
    scheme: LumenScheme,
    cx: &mut App,
) -> Result<(), LumenThemeError> {
    install(preset.theme_set_json(), scheme, cx)?;
    set_selection(
        LumenThemeSelection {
            preset,
            scheme,
            custom: None,
        },
        cx,
    );
    Ok(())
}

/// Installs a palette from [`create_palette`](lumen_gpui_theme::create_palette), named `name`,
/// with `base`'s typography, radii, and shadows, and shows it in `scheme`.
///
/// # Errors
///
/// Fails only if the generated theme data is corrupt, which the crate's tests rule out.
pub fn apply_palette(
    name: &str,
    palette: &LumenCustomPalette,
    base: LumenPreset,
    scheme: LumenScheme,
    cx: &mut App,
) -> Result<(), LumenThemeError> {
    let json = palette.to_gpui_component_theme_set_json(name, base);
    let set_name = install(&json, scheme, cx)?;
    set_selection(
        LumenThemeSelection {
            preset: base,
            scheme,
            custom: Some(set_name),
        },
        cx,
    );
    Ok(())
}

/// Shows the installed Lumen theme in `scheme`.
pub fn set_scheme(scheme: LumenScheme, cx: &mut App) {
    Theme::change(theme_mode(scheme), None, cx);
    let mut selection = current_theme(cx);
    selection.scheme = scheme;
    set_selection(selection, cx);
}

/// Switches between light and dark.
pub fn toggle_scheme(cx: &mut App) {
    set_scheme(current_theme(cx).scheme.toggled(), cx);
}

/// Switches to a preset and keeps the current scheme, replacing any custom palette.
///
/// # Errors
///
/// Fails only if the embedded theme data is corrupt, which the crate's tests rule out.
pub fn set_preset(preset: LumenPreset, cx: &mut App) -> Result<(), LumenThemeError> {
    apply_preset(preset, current_theme(cx).scheme, cx)
}

/// Follows the window's (or else the system's) light or dark appearance.
pub fn follow_system_appearance(window: Option<&mut Window>, cx: &mut App) {
    let appearance = window.map_or_else(|| cx.window_appearance(), |window| window.appearance());
    set_scheme(scheme_for(ThemeMode::from(appearance)), cx);
}

/// The scheme of the current system appearance.
pub fn system_scheme(cx: &App) -> LumenScheme {
    scheme_for(ThemeMode::from(cx.window_appearance()))
}

/// Converts a Lumen scheme to `gpui-component`'s theme mode.
pub const fn theme_mode(scheme: LumenScheme) -> ThemeMode {
    match scheme {
        LumenScheme::Light => ThemeMode::Light,
        LumenScheme::Dark => ThemeMode::Dark,
    }
}

const fn scheme_for(mode: ThemeMode) -> LumenScheme {
    match mode {
        ThemeMode::Dark => LumenScheme::Dark,
        ThemeMode::Light => LumenScheme::Light,
    }
}

fn set_selection(selection: LumenThemeSelection, cx: &mut App) {
    cx.set_global(LumenThemeGlobal(selection));
}

/// Parses a two-mode `ThemeSet`, finds its light and dark configs.
pub(crate) fn parse_theme_set(
    json: &str,
) -> Result<(SharedString, Rc<ThemeConfig>, Rc<ThemeConfig>), LumenThemeError> {
    let set: ThemeSet = serde_json::from_str(json)?;
    let mut light = None;
    let mut dark = None;

    for config in set.themes {
        let slot = if config.mode.is_dark() {
            &mut dark
        } else {
            &mut light
        };

        if slot.is_none() {
            *slot = Some(Rc::new(config));
        }
    }

    let missing = |scheme| LumenThemeError::MissingScheme {
        set: set.name.to_string(),
        scheme,
    };
    let light = light.ok_or_else(|| missing(LumenScheme::Light))?;
    let dark = dark.ok_or_else(|| missing(LumenScheme::Dark))?;

    Ok((set.name, light, dark))
}

/// Installs a `ThemeSet` as the light and dark themes and shows `scheme`. Returns the set name.
fn install(json: &str, scheme: LumenScheme, cx: &mut App) -> Result<SharedString, LumenThemeError> {
    let (name, light, dark) = parse_theme_set(json)?;

    // Registering lets gpui-component's own theme lists offer the Lumen themes too. The set
    // already parsed above, so a failure here would only skip that listing.
    if cx.has_global::<ThemeRegistry>() {
        let _ = ThemeRegistry::global_mut(cx).load_themes_from_str(json);
    }

    Theme::update(cx, |theme| {
        theme.light_theme = light.clone();
        theme.dark_theme = dark.clone();
        theme.apply_config(if scheme.is_dark() { &dark } else { &light });
    });

    Ok(name)
}

#[cfg(test)]
mod tests {
    use lumen_gpui_theme::{create_palette, gpui_component_theme_name, palette::starters};

    use super::*;

    #[test]
    fn every_preset_has_a_light_and_a_dark_theme() {
        for &preset in LumenPreset::ALL {
            let (_, light, dark) = parse_theme_set(preset.theme_set_json())
                .unwrap_or_else(|error| panic!("{}: {error}", preset.slug()));

            assert_eq!(
                light.name.as_ref(),
                gpui_component_theme_name(preset, LumenScheme::Light)
            );
            assert_eq!(
                dark.name.as_ref(),
                gpui_component_theme_name(preset, LumenScheme::Dark)
            );
            assert!(!light.mode.is_dark());
            assert!(dark.mode.is_dark());
        }
    }

    #[test]
    fn custom_palettes_parse_under_their_name() {
        let json = create_palette(starters::kinjar())
            .to_gpui_component_theme_set_json("  Kin \"Jar\"  ", LumenPreset::Luminous);
        let (name, light, dark) = parse_theme_set(&json).expect("a generated palette parses");

        assert_eq!(name.as_ref(), "Kin \"Jar\"");
        assert_eq!(light.name.as_ref(), "Kin \"Jar\" Light");
        assert_eq!(dark.name.as_ref(), "Kin \"Jar\" Dark");
    }

    #[test]
    fn broken_theme_sets_report_why() {
        assert!(matches!(
            parse_theme_set("{"),
            Err(LumenThemeError::InvalidThemeSet(_))
        ));

        let light_only = r#"{"name":"Half","themes":[{"name":"Half Light","mode":"light"}]}"#;
        let error = parse_theme_set(light_only).expect_err("the dark theme is missing");
        assert!(matches!(
            error,
            LumenThemeError::MissingScheme {
                scheme: LumenScheme::Dark,
                ..
            }
        ));
        assert_eq!(error.to_string(), "the Half theme set has no dark theme");
    }
}
