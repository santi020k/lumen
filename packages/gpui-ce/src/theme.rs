//! Lumen's presets and custom palettes as a resolved GPUI theme.
//!
//! `gpui-ce` has no component library and no theme model, so Lumen keeps its own: a
//! [`LumenTheme`] global with the active preset's colors, radii, typography, and control tokens,
//! ready for `gpui-ce`'s style methods.

use std::sync::LazyLock;

use gpui::{
    App, Global, Hsla, Pixels, SharedString, Window, WindowAppearance, px, rgb_to_hsla, rgba,
};
use lumen_gpui_theme::{
    LumenAppearance, LumenColor, LumenControlShape, LumenControlTokens, LumenCustomPalette,
    LumenOwnedColor, LumenOwnedPalette, LumenPalette, LumenPreset, LumenRadii, LumenScheme,
    LumenThemeSpec, LumenTypography,
};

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
    /// colors from [`LumenTheme::colors`] instead.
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

/// Lumen's semantic color roles as GPUI colors.
///
/// The names match Lumen's tokens on every platform: `canvas` is the window background, `surface`
/// a card, `ink` body text, `brand_solid` a primary button's fill, and so on.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LumenColors {
    /// Window background.
    pub canvas: Hsla,
    /// Card and control background.
    pub surface: Hsla,
    /// Quiet background, such as a code block or a hovered row.
    pub surface_muted: Hsla,
    /// Strong background, such as a pressed row.
    pub surface_strong: Hsla,
    /// Borders and dividers.
    pub line: Hsla,
    /// Body text.
    pub ink: Hsla,
    /// Secondary text.
    pub ink_soft: Hsla,
    /// Muted text, such as captions.
    pub ink_muted: Hsla,
    /// Brand color for links, icons, and accents.
    pub brand: Hsla,
    /// Fill of primary buttons.
    pub brand_solid: Hsla,
    /// Tinted brand background.
    pub brand_soft: Hsla,
    /// Text on `brand_solid`.
    pub on_brand: Hsla,
    /// Informational accent.
    pub accent: Hsla,
    /// Positive status.
    pub success: Hsla,
    /// Status that needs attention.
    pub warning: Hsla,
    /// Negative status and destructive actions.
    pub danger: Hsla,
    /// Text on `danger`.
    pub on_danger: Hsla,
    /// Text on `success`.
    pub on_success: Hsla,
    /// Text on `warning`.
    pub on_warning: Hsla,
}

fn color(token: LumenColor) -> Hsla {
    rgb_to_hsla(rgba(token.to_u32_rgba()))
}

fn owned(token: LumenOwnedColor) -> Hsla {
    rgb_to_hsla(rgba(token.to_u32_rgba()))
}

/// The black or white ink that reads best on `background`, for custom palettes, which don't
/// carry `on_success` and `on_warning`.
fn readable_on(background: LumenOwnedColor) -> Hsla {
    let black = LumenOwnedColor::rgb(0, 0, 0);
    let white = LumenOwnedColor::rgb(255, 255, 255);

    if background.contrast_ratio(black) >= background.contrast_ratio(white) {
        owned(black)
    } else {
        owned(white)
    }
}

impl LumenColors {
    fn from_spec(spec: &LumenThemeSpec) -> Self {
        let LumenPalette {
            canvas,
            surface,
            surface_muted,
            surface_strong,
            line,
            ink,
            ink_soft,
            ink_muted,
            brand,
            brand_solid,
            brand_soft,
            on_brand,
            accent,
            success,
            warning,
            danger,
            on_danger,
        } = spec.palette;

        Self {
            canvas: color(canvas),
            surface: color(surface),
            surface_muted: color(surface_muted),
            surface_strong: color(surface_strong),
            line: color(line),
            ink: color(ink),
            ink_soft: color(ink_soft),
            ink_muted: color(ink_muted),
            brand: color(brand),
            brand_solid: color(brand_solid),
            brand_soft: color(brand_soft),
            on_brand: color(on_brand),
            accent: color(accent),
            success: color(success),
            warning: color(warning),
            danger: color(danger),
            on_danger: color(on_danger),
            on_success: color(spec.on_success),
            on_warning: color(spec.on_warning),
        }
    }

    fn from_palette(palette: &LumenOwnedPalette) -> Self {
        Self {
            canvas: owned(palette.canvas),
            surface: owned(palette.surface),
            surface_muted: owned(palette.surface_muted),
            surface_strong: owned(palette.surface_strong),
            line: owned(palette.line),
            ink: owned(palette.ink),
            ink_soft: owned(palette.ink_soft),
            ink_muted: owned(palette.ink_muted),
            brand: owned(palette.brand),
            brand_solid: owned(palette.brand_solid),
            brand_soft: owned(palette.brand_soft),
            on_brand: owned(palette.on_brand),
            accent: owned(palette.accent),
            success: owned(palette.success),
            warning: owned(palette.warning),
            danger: owned(palette.danger),
            on_danger: owned(palette.on_danger),
            on_success: readable_on(palette.success),
            on_warning: readable_on(palette.warning),
        }
    }
}

/// The resolved Lumen theme: the selection plus the colors and tokens widgets draw with.
///
/// Read it with [`ActiveTheme::theme`], as in `cx.theme().colors.ink`.
#[derive(Clone, Debug, PartialEq)]
pub struct LumenTheme {
    /// What is installed.
    pub selection: LumenThemeSelection,
    /// The color roles, from the preset or the custom palette.
    pub colors: LumenColors,
    /// The preset's corner radii, in pixels.
    pub radii: LumenRadii,
    /// The preset's typography.
    pub typography: LumenTypography,
    /// Control heights, focus ring, and disabled opacity.
    pub control: LumenControlTokens,
    /// Control shape, elevation, border width, and density.
    pub appearance: LumenAppearance,
    palette: Option<LumenCustomPalette>,
}

impl LumenTheme {
    /// A built-in preset in `scheme`.
    pub fn preset(preset: LumenPreset, scheme: LumenScheme) -> Self {
        let spec = preset.spec(scheme);

        Self {
            selection: LumenThemeSelection {
                preset,
                scheme,
                custom: None,
            },
            colors: LumenColors::from_spec(spec),
            radii: spec.radii,
            typography: spec.typography,
            control: *spec.control(),
            appearance: spec.appearance,
            palette: None,
        }
    }

    /// A palette from [`create_palette`](lumen_gpui_theme::create_palette), named `name`, with
    /// `base`'s typography, radii, and control tokens, in `scheme`.
    pub fn palette(
        name: impl Into<SharedString>,
        palette: &LumenCustomPalette,
        base: LumenPreset,
        scheme: LumenScheme,
    ) -> Self {
        let name: SharedString = name.into();
        let trimmed = name.trim();
        let name = if trimmed.len() == name.len() {
            name
        } else {
            SharedString::from(trimmed.to_string())
        };
        let mut theme = Self::preset(base, scheme);
        theme.colors = LumenColors::from_palette(palette.for_scheme(scheme));
        theme.selection.custom = Some(name);
        theme.palette = Some(*palette);
        theme
    }

    /// The same preset or palette in `scheme`.
    #[must_use]
    pub fn with_scheme(&self, scheme: LumenScheme) -> Self {
        match (&self.selection.custom, &self.palette) {
            (Some(name), Some(palette)) => {
                Self::palette(name.clone(), palette, self.selection.preset, scheme)
            }
            _ => Self::preset(self.selection.preset, scheme),
        }
    }

    /// The preset's sans-serif family, such as `Inter`. Register Lumen's fonts with the `fonts`
    /// feature so it resolves.
    pub fn font_family(&self) -> SharedString {
        SharedString::new_static(self.typography.sans_family)
    }

    /// The preset's monospace family.
    pub fn mono_font_family(&self) -> SharedString {
        SharedString::new_static(self.typography.mono_family)
    }

    /// Base text size.
    pub fn text_size(&self) -> Pixels {
        px(self.typography.font_size_base)
    }

    /// Monospace text size.
    pub fn mono_text_size(&self) -> Pixels {
        px(self.typography.mono_font_size)
    }

    /// Corner radius of buttons and inputs: fully round for pill-shaped presets.
    pub fn control_radius(&self) -> Pixels {
        match self.appearance.control_shape {
            LumenControlShape::Pill => px(self.radii.full),
            _ => px(self.radii.md),
        }
    }

    /// Corner radius of cards.
    pub fn card_radius(&self) -> Pixels {
        px(self.radii.lg)
    }

    /// Border width of cards and controls.
    pub fn border_width(&self) -> Pixels {
        px(self.appearance.border_width)
    }
}

impl Default for LumenTheme {
    fn default() -> Self {
        Self::preset(LumenPreset::Default, LumenScheme::Light)
    }
}

impl Global for LumenTheme {}

static DEFAULT_THEME: LazyLock<LumenTheme> = LazyLock::new(LumenTheme::default);

/// Reads the active [`LumenTheme`].
pub trait ActiveTheme {
    /// The installed theme, or the Default preset in light mode before [`init`](crate::init).
    fn theme(&self) -> &LumenTheme;
}

impl ActiveTheme for App {
    fn theme(&self) -> &LumenTheme {
        self.try_global::<LumenTheme>().unwrap_or(&DEFAULT_THEME)
    }
}

/// The Lumen theme the application is showing, or the Default preset in light mode before
/// [`init`](crate::init) or any `apply_*` call.
pub fn current_theme(cx: &App) -> LumenThemeSelection {
    cx.theme().selection.clone()
}

/// Installs `theme` and redraws every window.
pub fn set_theme(theme: LumenTheme, cx: &mut App) {
    cx.set_global(theme);
    cx.refresh_windows();
}

/// Installs a built-in preset and shows it in `scheme`.
pub fn apply_preset(preset: LumenPreset, scheme: LumenScheme, cx: &mut App) {
    set_theme(LumenTheme::preset(preset, scheme), cx);
}

/// Installs a palette from [`create_palette`](lumen_gpui_theme::create_palette), named `name`,
/// with `base`'s typography, radii, and control tokens, and shows it in `scheme`.
pub fn apply_palette(
    name: impl Into<SharedString>,
    palette: &LumenCustomPalette,
    base: LumenPreset,
    scheme: LumenScheme,
    cx: &mut App,
) {
    set_theme(LumenTheme::palette(name, palette, base, scheme), cx);
}

/// Shows the installed preset or palette in `scheme`.
pub fn set_scheme(scheme: LumenScheme, cx: &mut App) {
    let theme = cx.theme().with_scheme(scheme);
    set_theme(theme, cx);
}

/// Switches between light and dark.
pub fn toggle_scheme(cx: &mut App) {
    set_scheme(current_theme(cx).scheme.toggled(), cx);
}

/// Switches to a preset and keeps the current scheme, replacing any custom palette.
pub fn set_preset(preset: LumenPreset, cx: &mut App) {
    apply_preset(preset, current_theme(cx).scheme, cx);
}

/// Follows the window's (or else the system's) light or dark appearance.
pub fn follow_system_appearance(window: Option<&Window>, cx: &mut App) {
    let appearance = window.map_or_else(|| cx.window_appearance(), Window::appearance);
    set_scheme(scheme_for(appearance), cx);
}

/// The scheme of the current system appearance.
pub fn system_scheme(cx: &App) -> LumenScheme {
    scheme_for(cx.window_appearance())
}

/// The Lumen scheme for a window appearance.
pub const fn scheme_for(appearance: WindowAppearance) -> LumenScheme {
    match appearance {
        WindowAppearance::Dark | WindowAppearance::VibrantDark => LumenScheme::Dark,
        _ => LumenScheme::Light,
    }
}

#[cfg(test)]
mod tests {
    use lumen_gpui_theme::{create_palette, palette::starters};

    use super::*;

    #[test]
    fn presets_resolve_their_tokens() {
        for &preset in LumenPreset::ALL {
            for scheme in LumenScheme::ALL {
                let theme = LumenTheme::preset(preset, scheme);
                let spec = preset.spec(scheme);

                assert_eq!(theme.selection.preset, preset);
                assert_eq!(theme.selection.scheme, scheme);
                assert_eq!(theme.colors.ink, color(spec.palette.ink));
                assert_eq!(theme.colors.on_warning, color(spec.on_warning));
                assert_eq!(theme.radii, spec.radii);
                assert_eq!(theme.typography.sans_family, spec.typography.sans_family);
                assert!(theme.selection.custom.is_none());
            }
        }
    }

    #[test]
    fn dark_presets_read_light_on_dark() {
        for &preset in LumenPreset::ALL {
            let dark = LumenTheme::preset(preset, LumenScheme::Dark);
            assert!(
                dark.colors.ink.lightness > dark.colors.canvas.lightness,
                "{} dark ink must be lighter than its canvas",
                preset.slug()
            );
        }
    }

    #[test]
    fn palettes_keep_their_name_and_switch_scheme() {
        let palette = create_palette(starters::kinjar());
        let theme = LumenTheme::palette(
            "  Kin Jar  ",
            &palette,
            LumenPreset::Luminous,
            LumenScheme::Light,
        );

        assert_eq!(theme.selection.custom.as_deref(), Some("Kin Jar"));
        assert_eq!(theme.selection.preset, LumenPreset::Luminous);
        assert_eq!(theme.colors.brand, owned(palette.light.brand));
        assert_eq!(theme.typography, LumenPreset::Luminous.light().typography);

        let dark = theme.with_scheme(LumenScheme::Dark);
        assert_eq!(dark.selection.custom.as_deref(), Some("Kin Jar"));
        assert_eq!(dark.selection.scheme, LumenScheme::Dark);
        assert_eq!(dark.colors.brand, owned(palette.dark.brand));
    }

    #[test]
    fn readable_ink_follows_contrast() {
        assert_eq!(
            readable_on(LumenOwnedColor::rgb(250, 204, 21)),
            owned(LumenOwnedColor::rgb(0, 0, 0))
        );
        assert_eq!(
            readable_on(LumenOwnedColor::rgb(22, 101, 52)),
            owned(LumenOwnedColor::rgb(255, 255, 255))
        );
    }

    #[test]
    fn appearances_map_to_schemes() {
        assert_eq!(scheme_for(WindowAppearance::Dark), LumenScheme::Dark);
        assert_eq!(scheme_for(WindowAppearance::VibrantDark), LumenScheme::Dark);
        assert_eq!(scheme_for(WindowAppearance::Light), LumenScheme::Light);
        assert_eq!(
            scheme_for(WindowAppearance::VibrantLight),
            LumenScheme::Light
        );
    }
}
