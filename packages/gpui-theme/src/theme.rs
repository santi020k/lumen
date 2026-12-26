//! Theme presets, color schemes, and typed design token structures for GPUI.

use crate::color::LumenColor;
use crate::generated::tokens::{CONTROL, SPACING, theme_set_json, theme_spec};

/// Color scheme for a Lumen GPUI theme.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
pub enum LumenScheme {
    /// Light mode surfaces with dark ink.
    #[default]
    Light,
    /// Dark mode surfaces with light ink.
    Dark,
}

impl LumenScheme {
    /// Both supported color schemes in display order.
    pub const ALL: [Self; 2] = [Self::Light, Self::Dark];

    /// Returns the opposite color scheme.
    #[must_use]
    pub const fn toggled(self) -> Self {
        match self {
            Self::Light => Self::Dark,
            Self::Dark => Self::Light,
        }
    }

    /// Lowercase scheme name matching `gpui-component`'s `"mode"` field.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Light => "light",
            Self::Dark => "dark",
        }
    }

    /// Returns `true` when this scheme is [`LumenScheme::Dark`].
    pub const fn is_dark(self) -> bool {
        matches!(self, Self::Dark)
    }
}

/// Canonical Lumen appearance presets available for GPUI desktop applications.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LumenPreset {
    /// Lumen 6 default foundation.
    #[default]
    Default,
    /// Dense, quiet pro-tool look with compact spacing and hairline borders.
    Studio,
    /// Compact, square-cornered tools with `JetBrains Mono`.
    Mono,
    /// Warm editorial surfaces with serif heading preference.
    Paper,
    /// High-clarity surfaces with Manrope typography and pill controls.
    Luminous,
    /// High-contrast technical preset with compact density.
    Voltage,
    /// Expressive preset with offset shadows and bolder borders.
    Signal,
    /// Lumen 5 visual continuity with Montserrat typography.
    Classic,
    /// Bright, expressive preset for AI products and developer tools, with Geist typography and
    /// glow elevation. Its web brand gradient falls back to the solid `brand_solid` color here.
    Aura,
    /// Porcelain and near-black surfaces, orange actions and pill controls.
    Dots,
}

impl LumenPreset {
    /// Every built-in Lumen preset in canonical order.
    ///
    /// This is a slice, so a minor release can add presets without changing its type.
    pub const ALL: &[Self] = &[
        Self::Default,
        Self::Studio,
        Self::Mono,
        Self::Paper,
        Self::Luminous,
        Self::Voltage,
        Self::Signal,
        Self::Classic,
        Self::Aura,
        Self::Dots,
    ];

    /// Lowercase preset identifier matching `data-lumen-preset` and theme filenames.
    pub const fn slug(self) -> &'static str {
        match self {
            Self::Default => "default",
            Self::Studio => "studio",
            Self::Mono => "mono",
            Self::Paper => "paper",
            Self::Luminous => "luminous",
            Self::Voltage => "voltage",
            Self::Signal => "signal",
            Self::Classic => "classic",
            Self::Aura => "aura",
            Self::Dots => "dots",
        }
    }

    /// Human-readable preset name.
    pub const fn display_name(self) -> &'static str {
        match self {
            Self::Default => "Default",
            Self::Studio => "Studio",
            Self::Mono => "Mono",
            Self::Paper => "Paper",
            Self::Luminous => "Luminous",
            Self::Voltage => "Voltage",
            Self::Signal => "Signal",
            Self::Classic => "Classic",
            Self::Aura => "Aura",
            Self::Dots => "Dots",
        }
    }

    /// Parses a preset slug (case-insensitive, trimmed).
    pub fn from_slug(slug: &str) -> Option<Self> {
        match slug.trim().to_ascii_lowercase().as_str() {
            "default" => Some(Self::Default),
            "studio" => Some(Self::Studio),
            "mono" => Some(Self::Mono),
            "paper" => Some(Self::Paper),
            "luminous" => Some(Self::Luminous),
            "voltage" => Some(Self::Voltage),
            "signal" => Some(Self::Signal),
            "classic" => Some(Self::Classic),
            "aura" => Some(Self::Aura),
            "dots" => Some(Self::Dots),
            _ => None,
        }
    }

    /// Returns the static theme specification for this preset and scheme.
    pub const fn spec(self, scheme: LumenScheme) -> &'static LumenThemeSpec {
        theme_spec(self, scheme)
    }

    /// Returns the light-mode specification for this preset.
    pub const fn light(self) -> &'static LumenThemeSpec {
        theme_spec(self, LumenScheme::Light)
    }

    /// Returns the dark-mode specification for this preset.
    pub const fn dark(self) -> &'static LumenThemeSpec {
        theme_spec(self, LumenScheme::Dark)
    }

    /// Returns the embedded `gpui-component` `ThemeSet` JSON containing both light and dark modes.
    pub const fn theme_set_json(self) -> &'static str {
        theme_set_json(self)
    }
}

/// Returns the exact `"name"` field inside the embedded `gpui-component` `ThemeSet` JSON.
pub const fn gpui_component_theme_name(preset: LumenPreset, scheme: LumenScheme) -> &'static str {
    theme_spec(preset, scheme).name
}

/// Control corner silhouette for a preset.
///
/// New shapes can be added in a minor release, so match this enum with a wildcard arm.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LumenControlShape {
    /// Standard rounded control corners (`radii.md`).
    Rounded,
    /// Full pill-shaped controls (`radii.full`).
    Pill,
}

/// Elevation treatment for cards and floating layers.
///
/// New treatments can be added in a minor release, so match this enum with a wildcard arm.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LumenElevation {
    /// Soft ambient shadow.
    Soft,
    /// Hairline ring border with restrained shadow.
    Ring,
    /// Crisp hard offset shadow.
    Offset,
    /// Brand-tinted hairline and soft brand bloom on raised layers. `gpui-component` keeps its
    /// standard shadows; the tint is metadata for apps that draw their own elevation.
    Glow,
}

/// Layout density profile.
///
/// New profiles can be added in a minor release, so match this enum with a wildcard arm.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LumenDensity {
    /// Standard breathing room.
    Comfortable,
    /// Compact spacing for dense desktop tools.
    Compact,
}

/// Canonical 17 semantic color roles shared across every Lumen adapter.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LumenPalette {
    /// Primary application background.
    pub canvas: LumenColor,
    /// Elevated card, popover, and panel surface.
    pub surface: LumenColor,
    /// Subdued surface for sidebars, table headers, and secondary controls.
    pub surface_muted: LumenColor,
    /// Hover and active emphasis surface.
    pub surface_strong: LumenColor,
    /// Default divider and control border color.
    pub line: LumenColor,
    /// Primary text and icon ink.
    pub ink: LumenColor,
    /// Secondary body ink.
    pub ink_soft: LumenColor,
    /// Muted helper, caption, and placeholder ink.
    pub ink_muted: LumenColor,
    /// Brand link, focus ring, and text accent.
    pub brand: LumenColor,
    /// Solid primary action fill.
    pub brand_solid: LumenColor,
    /// Soft tinted brand highlight and selection background.
    pub brand_soft: LumenColor,
    /// Foreground ink rendered on top of `brand_solid`.
    pub on_brand: LumenColor,
    /// Secondary accent and informational highlight.
    pub accent: LumenColor,
    /// Positive status fill and accent.
    pub success: LumenColor,
    /// Warning status fill and accent.
    pub warning: LumenColor,
    /// Destructive action and error fill.
    pub danger: LumenColor,
    /// Foreground ink rendered on top of `danger`.
    pub on_danger: LumenColor,
}

/// Data-visualization palette generated from `tokens/lumen.tokens.json`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LumenChartPalette {
    /// Axis line and tick stroke.
    pub axis: LumenColor,
    /// Subtle chart gridline.
    pub grid: LumenColor,
    /// Reference line or threshold marker.
    pub reference: LumenColor,
    /// Interactive chart brush or selection highlight.
    pub selection: LumenColor,
    /// Chart tooltip background surface.
    pub tooltip_background: LumenColor,
    /// Chart tooltip foreground ink.
    pub tooltip_foreground: LumenColor,
    /// Low end of the sequential ramp.
    pub sequential_low: LumenColor,
    /// Midpoint of the sequential ramp.
    pub sequential_mid: LumenColor,
    /// High end of the sequential ramp.
    pub sequential_high: LumenColor,
    /// Negative end of the diverging ramp.
    pub diverging_negative: LumenColor,
    /// Neutral midpoint of the diverging ramp.
    pub diverging_mid: LumenColor,
    /// Positive end of the diverging ramp.
    pub diverging_positive: LumenColor,
    /// Eight ordered categorical series colors (`series-1` through `series-8`).
    pub series: [LumenColor; 8],
}

/// Corner radius scale in logical pixels.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LumenRadii {
    /// Small radius for badges, tags, and compact chips.
    pub sm: f32,
    /// Default radius for buttons, inputs, and controls.
    pub md: f32,
    /// Large radius for cards, dialogs, and popovers.
    pub lg: f32,
    /// Extra-large container radius.
    pub xl: f32,
    /// 2xl container radius.
    pub xl2: f32,
    /// 3xl hero/panel radius.
    pub xl3: f32,
    /// Full pill/circle radius.
    pub full: f32,
}

/// Shared spacing scale in logical pixels.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LumenSpacing {
    /// `0px`.
    pub zero: f32,
    /// `4px`.
    pub xs: f32,
    /// `8px`.
    pub sm: f32,
    /// `12px`.
    pub md: f32,
    /// `16px`.
    pub lg: f32,
    /// `24px`.
    pub xl: f32,
    /// `32px`.
    pub xl2: f32,
    /// `48px`.
    pub xl3: f32,
}

/// Interactive control geometry and focus metrics shared across adapters.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LumenControlTokens {
    /// Small control height in logical pixels.
    pub height_sm: f32,
    /// Default control height in logical pixels.
    pub height_md: f32,
    /// Large control height in logical pixels.
    pub height_lg: f32,
    /// Focus border thickness in logical pixels.
    pub focus_ring_width: f32,
    /// Outer focus halo thickness in logical pixels.
    pub focus_halo_width: f32,
    /// Outer focus halo alpha (`0.0..=1.0`).
    pub focus_halo_opacity: f32,
    /// Disabled control opacity (`0.0..=1.0`).
    pub disabled_opacity: f32,
}

/// Typography tokens for a Lumen GPUI preset.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LumenTypography {
    /// Primary UI font family name.
    pub sans_family: &'static str,
    /// Monospace font family name for editors, code, and terminals.
    pub mono_family: &'static str,
    /// Whether display headings prefer a serif face (true for `Paper`).
    pub serif_headings: bool,
    /// Numeric heading font weight (`400..=900`).
    pub heading_weight: u16,
    /// Heading letter-spacing in `em`.
    pub heading_tracking: f32,
    /// Base UI font size in logical pixels.
    pub font_size_base: f32,
    /// Base monospace font size in logical pixels.
    pub mono_font_size: f32,
}

/// Structural appearance traits for a Lumen GPUI preset.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LumenAppearance {
    /// Control corner silhouette.
    pub control_shape: LumenControlShape,
    /// Shadow/ring elevation model.
    pub elevation: LumenElevation,
    /// Default border width in logical pixels.
    pub border_width: f32,
    /// Layout density preference.
    pub density: LumenDensity,
    /// Whether cards stay flat without drop shadows.
    pub flat_cards: bool,
    /// Whether `gpui-component` global shadows are enabled.
    pub shadows_enabled: bool,
}

/// Complete static theme bundle for one Lumen preset and color scheme.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LumenThemeSpec {
    /// Preset identifier.
    pub preset: LumenPreset,
    /// Color scheme (`Light` or `Dark`).
    pub scheme: LumenScheme,
    /// Theme display name matching the embedded `gpui-component` JSON `"name"` field.
    pub name: &'static str,
    /// Core 17 semantic color roles.
    pub palette: LumenPalette,
    /// Visualization and chart color roles.
    pub chart: LumenChartPalette,
    /// Accessible foreground ink for `palette.success`.
    pub on_success: LumenColor,
    /// Accessible foreground ink for `palette.warning`.
    pub on_warning: LumenColor,
    /// Accessible foreground ink for `palette.accent` (info).
    pub on_info: LumenColor,
    /// Preset corner radii.
    pub radii: LumenRadii,
    /// Preset typography tokens.
    pub typography: LumenTypography,
    /// Structural appearance flags.
    pub appearance: LumenAppearance,
}

impl LumenThemeSpec {
    /// Returns the embedded `gpui-component` `ThemeSet` JSON for this preset.
    pub const fn theme_set_json(&self) -> &'static str {
        self.preset.theme_set_json()
    }

    /// Returns the shared spacing scale.
    pub const fn spacing(&self) -> &'static LumenSpacing {
        &SPACING
    }

    /// Returns the shared control geometry and focus tokens.
    pub const fn control(&self) -> &'static LumenControlTokens {
        &CONTROL
    }
}
