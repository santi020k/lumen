//! Installs Lumen presets and custom palettes as `gpui-component`'s light and dark themes.
//!
//! Lumen's light and dark configs replace `Theme::light_theme` and `Theme::dark_theme`, so
//! `Theme::change` and `Theme::sync_system_appearance` keep Lumen's colors when they switch mode.

use std::fmt;
use std::rc::Rc;

use gpui_kit::component::{Theme, ThemeConfig, ThemeMode, ThemeRegistry, ThemeSet};
use gpui_kit::{App, Global, SharedString, Window};
use lumen_gpui_theme::{LumenColor, LumenCustomPalette, LumenPreset, LumenScheme, LumenThemeSpec};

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
    /// Read installed colors and font families from `cx.theme()` for custom palettes,
    /// [brand overrides](apply_brand) and platform font fallbacks.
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
    // Keep this compatible with Rust versions before `map_or_default` stabilized in 1.98.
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

/// An application's primary action and selection colors for one appearance.
///
/// Supply a light and a dark set to [`apply_brand`]. Choose `on_brand` for contrast on all
/// three action fills, and `brand` for contrast on `brand_soft` in the sidebar.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LumenBrandColors {
    /// Primary fill, selected text in navigation, focus ring and text caret.
    pub brand: LumenColor,
    /// Background of selected text and selected navigation items.
    pub brand_soft: LumenColor,
    /// Text and icons on primary actions.
    pub on_brand: LumenColor,
    /// Primary fill under the pointer.
    pub hover: LumenColor,
    /// Primary fill while pressed.
    pub active: LumenColor,
}

impl LumenBrandColors {
    fn apply_to(self, config: &mut ThemeConfig) {
        let token = |color: LumenColor| SharedString::from(format!("#{:08X}", color.to_u32_rgba()));
        let brand = token(self.brand);
        let soft = token(self.brand_soft);
        let on_brand = token(self.on_brand);
        let hover = token(self.hover);
        let active = token(self.active);
        let colors = &mut config.colors;

        colors.primary = Some(brand.clone());
        colors.primary_foreground = Some(on_brand.clone());
        colors.primary_hover = Some(hover.clone());
        colors.primary_active = Some(active.clone());
        colors.button_primary = Some(brand.clone());
        colors.button_primary_foreground = Some(on_brand.clone());
        colors.button_primary_hover = Some(hover);
        colors.button_primary_active = Some(active);
        colors.sidebar_primary = Some(brand.clone());
        colors.sidebar_primary_foreground = Some(on_brand);
        colors.sidebar_accent = Some(soft.clone());
        colors.sidebar_accent_foreground = Some(brand.clone());
        colors.selection = Some(soft);
        colors.accent_foreground = Some(brand.clone());
        colors.ring = Some(brand.clone());
        colors.caret = Some(brand);
    }
}

/// Overrides primary actions, focus and selection in both modes of the installed theme.
///
/// Call after [`init`](crate::init), [`apply_preset`] or [`apply_palette`]. The override survives
/// system appearance changes and [`set_scheme`]. Installing a new preset or palette replaces it.
/// The preset and custom palette name in [`current_theme`] stay the same.
pub fn apply_brand(light: LumenBrandColors, dark: LumenBrandColors, cx: &mut App) {
    Theme::update(cx, |theme| {
        light.apply_to(Rc::make_mut(&mut theme.light_theme));
        dark.apply_to(Rc::make_mut(&mut theme.dark_theme));
        let active = if theme.is_dark() {
            theme.dark_theme.clone()
        } else {
            theme.light_theme.clone()
        };
        theme.apply_config(&active);
    });
    if cx.has_global::<PendingInstall>() {
        remember_install(cx);
    }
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

#[cfg(target_os = "macos")]
struct FontFamilies(Vec<String>);

#[cfg(target_os = "macos")]
impl Global for FontFamilies {}

// Lumen's bundled fonts cover the UI families. A missing mono family would otherwise
// render code in GPUI's proportional fallback. Keep the request if the host lists no match.
#[cfg(any(target_os = "macos", test))]
fn resolve_macos_mono(mut config: Rc<ThemeConfig>, installed: &[String]) -> Rc<ThemeConfig> {
    let available = |family: &str| installed.iter().any(|name| name == family);
    if let Some(requested) = config.mono_font_family.as_deref()
        && !available(requested)
        && let Some(fallback) = ["SF Mono", "Menlo", "Monaco", "Courier New"]
            .into_iter()
            .find(|family| available(family))
    {
        Rc::make_mut(&mut config).mono_font_family = Some(fallback.into());
    }
    config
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

    #[cfg(target_os = "macos")]
    let (light, dark) = {
        // Enumerating Core Text families is expensive. Share one lookup across presets.
        if !cx.has_global::<FontFamilies>() {
            cx.set_global(FontFamilies(cx.text_system().all_font_names()));
        }
        let installed = &cx.global::<FontFamilies>().0;
        (
            resolve_macos_mono(light, installed),
            resolve_macos_mono(dark, installed),
        )
    };

    use_configs(light, dark, scheme, cx);
    // Registering lets gpui-component's own theme lists offer the Lumen themes too. The set
    // already parsed above, so a failure here would only skip that listing.
    if cx.has_global::<ThemeRegistry>() {
        let _ = ThemeRegistry::global_mut(cx).load_themes_from_str(json);
        remember_install(cx);
    }
    Ok(name)
}

struct PendingInstall(Rc<ThemeConfig>, Rc<ThemeConfig>);

impl Global for PendingInstall {}

// Registering a theme queues a reload of the original configs by name. Retain this update's
// final pair only until that reload, including any brand applied immediately after install.
fn remember_install(cx: &mut App) {
    if !cx.has_global::<PendingInstall>() {
        cx.defer(|cx| {
            let PendingInstall(light, dark) = cx.remove_global::<PendingInstall>();
            let theme = Theme::global(cx);
            let registered = ThemeRegistry::global(cx).themes();
            let reloaded = |config: &Rc<ThemeConfig>| {
                registered
                    .get(&config.name)
                    .is_some_and(|entry| Rc::ptr_eq(entry, config))
            };
            if theme.light_theme.name == light.name
                && theme.dark_theme.name == dark.name
                && reloaded(&theme.light_theme)
                && reloaded(&theme.dark_theme)
            {
                use_configs(light, dark, scheme_for(theme.mode), cx);
            }
        });
    }
    let theme = Theme::global(cx);
    cx.set_global(PendingInstall(
        theme.light_theme.clone(),
        theme.dark_theme.clone(),
    ));
}

fn use_configs(light: Rc<ThemeConfig>, dark: Rc<ThemeConfig>, scheme: LumenScheme, cx: &mut App) {
    Theme::update(cx, |theme| {
        let active = if scheme.is_dark() {
            dark.clone()
        } else {
            light.clone()
        };
        theme.light_theme = light;
        theme.dark_theme = dark;
        theme.apply_config(&active);
    });
}

#[cfg(test)]
mod tests {
    use gpui_kit::component::ActiveTheme as _;
    use gpui_kit::{Hsla, TestAppContext, rgba};
    use lumen_gpui_theme::{create_palette, gpui_component_theme_name, palette::starters};

    use super::*;

    #[test]
    fn macos_keeps_the_requested_family_or_uses_an_installed_monospace() {
        let (_, light, _) = parse_theme_set(LumenPreset::Studio.theme_set_json())
            .expect("the Studio preset parses");
        let requested = light.mono_font_family.clone().expect("a code font");
        let resolve = |names: &[&str]| {
            let names = names
                .iter()
                .map(|name| (*name).to_owned())
                .collect::<Vec<_>>();
            resolve_macos_mono(light.clone(), &names)
                .mono_font_family
                .clone()
                .expect("the resolved code font")
        };
        assert_eq!(resolve(&["Menlo", &requested]), requested);
        assert_eq!(resolve(&["Menlo", "SF Mono"]), "SF Mono");
        assert_eq!(resolve(&["Monaco", "Menlo"]), "Menlo");
        assert_eq!(resolve(&["Courier New", "Monaco"]), "Monaco");
        assert_eq!(resolve(&["Inter"]), requested);
        assert_eq!(resolve(&[]), requested);
    }

    #[cfg(target_os = "macos")]
    #[gpui_kit::test]
    fn macos_uses_the_same_mono_family_after_palette_and_mode_changes(cx: &mut TestAppContext) {
        cx.update(|cx| {
            cx.set_global(FontFamilies(vec!["SF Mono".into()]));
            crate::init(cx);
        });
        cx.update(|cx| {
            let palette = create_palette(starters::clay());
            apply_palette(
                "Editor",
                &palette,
                LumenPreset::Studio,
                LumenScheme::Light,
                cx,
            )
            .expect("a generated palette installs");
        });
        for mode in [ThemeMode::Light, ThemeMode::Dark] {
            cx.update(|cx| Theme::change(mode, None, cx));
            cx.read(|cx| {
                let theme = cx.theme();
                assert_eq!(
                    theme.light_theme.mono_font_family.as_deref(),
                    Some("SF Mono")
                );
                assert_eq!(
                    theme.dark_theme.mono_font_family.as_deref(),
                    Some("SF Mono")
                );
                assert_eq!(theme.mono_font_family, "SF Mono");
            });
        }
    }

    fn assert_brand(theme: &Theme, expected: LumenBrandColors) {
        let hsla = |color: LumenColor| Hsla::from(rgba(color.to_u32_rgba()));
        assert_eq!(theme.primary, hsla(expected.brand));
        assert_eq!(theme.primary_foreground, hsla(expected.on_brand));
        assert_eq!(theme.button_primary, theme.primary);
        assert_eq!(theme.button_primary_foreground, theme.primary_foreground);
        assert_eq!(theme.button_primary_hover, hsla(expected.hover));
        assert_eq!(theme.button_primary_active, hsla(expected.active));
        assert_eq!(theme.ring, theme.primary);
        assert_eq!(theme.caret, theme.primary);
        assert_eq!(theme.sidebar_accent, hsla(expected.brand_soft));
        assert_eq!(theme.sidebar_accent_foreground, theme.primary);
        assert_eq!(theme.selection, hsla(expected.brand_soft));
    }

    #[gpui_kit::test]
    fn brand_colors_follow_mode_changes_until_the_next_preset(cx: &mut TestAppContext) {
        let light = LumenBrandColors {
            brand: LumenColor::rgb(0x7c, 0x3a, 0xed),
            brand_soft: LumenColor::rgb(0xed, 0xe9, 0xfe),
            on_brand: LumenColor::rgb(0xff, 0xff, 0xff),
            hover: LumenColor::rgb(0x6d, 0x28, 0xd9),
            active: LumenColor::rgb(0x5b, 0x21, 0xb6),
        };
        let dark = LumenBrandColors {
            brand: LumenColor::rgb(0xb8, 0x9a, 0xff),
            brand_soft: LumenColor::rgba(0x30, 0x23, 0x47, 0xcc),
            on_brand: LumenColor::rgb(0x1e, 0x10, 0x3c),
            hover: LumenColor::rgb(0xc9, 0xb4, 0xff),
            active: LumenColor::rgb(0xac, 0x87, 0xff),
        };
        cx.update(crate::init);
        let original = cx.update(|cx| {
            apply_preset(LumenPreset::Studio, LumenScheme::Dark, cx)
                .expect("the Studio preset installs");
            let original = cx.theme().clone();
            apply_brand(light, dark, cx);
            assert_brand(cx.theme(), dark);
            original
        });
        cx.read(|cx| {
            let theme = cx.theme();
            assert_brand(theme, dark);
            assert_eq!(theme.background, original.background);
            assert_eq!(theme.danger, original.danger);
            assert_eq!(theme.font_family, original.font_family);
            assert_eq!(theme.radius, original.radius);
            assert_eq!(current_theme(cx).preset, LumenPreset::Studio);
        });
        cx.update(|cx| set_scheme(LumenScheme::Light, cx));
        cx.read(|cx| assert_brand(cx.theme(), light));
        cx.update(|cx| Theme::change(ThemeMode::Dark, None, cx));
        cx.read(|cx| assert_brand(cx.theme(), dark));
        cx.update(|cx| apply_preset(LumenPreset::Studio, LumenScheme::Dark, cx))
            .expect("replacing the branded theme restores its original colors");
        cx.read(|cx| assert_eq!(cx.theme().primary, original.primary));
    }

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
