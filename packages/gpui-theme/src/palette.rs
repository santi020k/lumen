//! Pure-Rust custom palette generator and runtime `gpui-component` `ThemeSet` JSON serializer.
//!
//! Mirrors Lumen's contrast-checked palette builder (`packages/core/src/theme-palette.ts`) with
//! zero runtime dependencies so GPUI desktop apps can generate accessible light and dark themes
//! from any brand color at runtime.

use std::fmt::Write as _;

use crate::color::LumenColor;
use crate::theme::{LumenPalette, LumenPreset, LumenScheme};

/// Controls whether primary actions use the brand fill or stay monochrome ink.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
pub enum LumenPaletteActions {
    /// Fill primary actions with the brand color.
    #[default]
    Brand,
    /// Keep primary actions monochrome (`ink` on `canvas`/`surface`).
    Ink,
}

/// WCAG contrast floor enforced for generated text and action pairs.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
pub enum LumenPaletteContrast {
    /// WCAG AA (`4.5:1`).
    #[default]
    Aa,
    /// WCAG AAA (`7.0:1`).
    Aaa,
}

impl LumenPaletteContrast {
    /// Minimum contrast ratio required for text and solid action pairs.
    pub const fn minimum_ratio(self) -> f64 {
        match self {
            Self::Aa => 4.5,
            Self::Aaa => 7.0,
        }
    }
}

/// Runtime-computed sRGB color used by custom palettes.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct LumenOwnedColor {
    /// Red channel (`0..=255`).
    pub r: u8,
    /// Green channel (`0..=255`).
    pub g: u8,
    /// Blue channel (`0..=255`).
    pub b: u8,
    /// Alpha channel (`0..=255`).
    pub a: u8,
}

impl From<LumenColor> for LumenOwnedColor {
    fn from(color: LumenColor) -> Self {
        Self {
            r: color.r,
            g: color.g,
            b: color.b,
            a: color.a,
        }
    }
}

impl LumenOwnedColor {
    /// Creates an opaque runtime sRGB color.
    pub const fn rgb(r: u8, g: u8, b: u8) -> Self {
        Self { r, g, b, a: 255 }
    }

    /// Creates a runtime sRGB color with explicit alpha.
    pub const fn rgba(r: u8, g: u8, b: u8, a: u8) -> Self {
        Self { r, g, b, a }
    }

    /// Returns a copy with a different alpha byte (`0..=255`).
    #[must_use]
    pub const fn with_alpha(self, a: u8) -> Self {
        Self { a, ..self }
    }

    /// Parses `#RGB` or `#RRGGBB` hex strings into an opaque color.
    pub fn from_hex(input: &str) -> Option<Self> {
        let trimmed = input.trim().strip_prefix('#')?;
        match trimmed.len() {
            3 => {
                let mut bytes = trimmed.bytes();
                let r = hex_nibble(bytes.next()?)?;
                let g = hex_nibble(bytes.next()?)?;
                let b = hex_nibble(bytes.next()?)?;
                Some(Self::rgb(r * 17, g * 17, b * 17))
            }
            6 => {
                let r = u8::from_str_radix(&trimmed[0..2], 16).ok()?;
                let g = u8::from_str_radix(&trimmed[2..4], 16).ok()?;
                let b = u8::from_str_radix(&trimmed[4..6], 16).ok()?;
                Some(Self::rgb(r, g, b))
            }
            _ => None,
        }
    }

    /// Constructs an opaque color from HSL degrees (`0..360`) and percentages (`0..=100`).
    pub fn from_hsl(hue_deg: f64, saturation_pct: f64, lightness_pct: f64) -> Self {
        let hue = hue_deg.rem_euclid(360.0);
        let saturation = saturation_pct.clamp(0.0, 100.0) / 100.0;
        let lightness = lightness_pct.clamp(0.0, 100.0) / 100.0;
        let amplitude = saturation * lightness.min(1.0 - lightness);

        let channel = |offset: f64| -> u8 {
            let angle = (offset + hue / 30.0).rem_euclid(12.0);
            let unit = lightness - amplitude * (angle - 3.0).min(9.0 - angle).clamp(-1.0, 1.0);
            float_to_u8(unit * 255.0)
        };

        Self::rgb(channel(0.0), channel(8.0), channel(4.0))
    }

    /// Converts this color to HSL (`hue_deg`, `saturation_pct`, `lightness_pct`).
    pub fn to_hsl_deg(self) -> (f64, f64, f64) {
        let red = f64::from(self.r) / 255.0;
        let green = f64::from(self.g) / 255.0;
        let blue = f64::from(self.b) / 255.0;
        let max = red.max(green).max(blue);
        let min = red.min(green).min(blue);
        let delta = max - min;
        let lightness = f64::midpoint(max, min);

        if delta.abs() < f64::EPSILON {
            return (0.0, 0.0, lightness * 100.0);
        }

        let saturation = if lightness > 0.5 {
            delta / (2.0 - max - min)
        } else {
            delta / (max + min)
        };

        let raw_hue = if (max - red).abs() < f64::EPSILON {
            (green - blue) / delta + if green < blue { 6.0 } else { 0.0 }
        } else if (max - green).abs() < f64::EPSILON {
            (blue - red) / delta + 2.0
        } else {
            (red - green) / delta + 4.0
        };

        (
            (raw_hue * 60.0).rem_euclid(360.0),
            (saturation * 100.0).clamp(0.0, 100.0),
            (lightness * 100.0).clamp(0.0, 100.0),
        )
    }

    /// Linearly mixes this color toward `other` by `weight` (`0.0..=1.0`).
    #[must_use]
    pub fn mix(self, other: Self, weight: f64) -> Self {
        let ratio = weight.clamp(0.0, 1.0);
        let red = f64::from(self.r) + (f64::from(other.r) - f64::from(self.r)) * ratio;
        let green = f64::from(self.g) + (f64::from(other.g) - f64::from(self.g)) * ratio;
        let blue = f64::from(self.b) + (f64::from(other.b) - f64::from(self.b)) * ratio;
        Self::rgb(float_to_u8(red), float_to_u8(green), float_to_u8(blue))
    }

    /// Packs RGB channels into `0x00RRGGBB` for `gpui::rgb(...)`.
    pub const fn to_u32_rgb(self) -> u32 {
        u32::from_be_bytes([0, self.r, self.g, self.b])
    }

    /// Packs RGBA channels into `0xRRGGBBAA` for `gpui::rgba(...)`.
    pub const fn to_u32_rgba(self) -> u32 {
        u32::from_be_bytes([self.r, self.g, self.b, self.a])
    }

    /// Formats as `#RRGGBB` uppercase hex.
    pub fn to_hex_string(self) -> String {
        format!("#{:02X}{:02X}{:02X}", self.r, self.g, self.b)
    }

    /// Formats as `#RRGGBBAA` uppercase hex with alpha.
    pub fn to_hex_rgba_string(self, alpha: f64) -> String {
        let alpha_byte = float_to_u8(alpha.clamp(0.0, 1.0) * 255.0);
        format!(
            "#{:02X}{:02X}{:02X}{alpha_byte:02X}",
            self.r, self.g, self.b
        )
    }

    /// WCAG 2.x relative luminance in `0.0..=1.0`.
    pub fn relative_luminance(self) -> f64 {
        fn linear(channel: u8) -> f64 {
            let unit = f64::from(channel) / 255.0;
            if unit <= 0.040_45 {
                unit / 12.92
            } else {
                ((unit + 0.055) / 1.055).powf(2.4)
            }
        }

        0.2126 * linear(self.r) + 0.7152 * linear(self.g) + 0.0722 * linear(self.b)
    }

    /// WCAG 2.x contrast ratio between two opaque colors (`1.0..=21.0`).
    pub fn contrast_ratio(self, other: Self) -> f64 {
        let first = self.relative_luminance();
        let second = other.relative_luminance();
        let lighter = first.max(second);
        let darker = first.min(second);
        (lighter + 0.05) / (darker + 0.05)
    }
}

/// Owned equivalent of [`LumenPalette`] for runtime-generated custom palettes.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LumenOwnedPalette {
    /// Primary application background.
    pub canvas: LumenOwnedColor,
    /// Elevated card and popover surface.
    pub surface: LumenOwnedColor,
    /// Subdued sidebar and secondary surface.
    pub surface_muted: LumenOwnedColor,
    /// Hover and active emphasis surface.
    pub surface_strong: LumenOwnedColor,
    /// Divider and control border.
    pub line: LumenOwnedColor,
    /// Primary text ink.
    pub ink: LumenOwnedColor,
    /// Secondary body ink.
    pub ink_soft: LumenOwnedColor,
    /// Muted helper and placeholder ink.
    pub ink_muted: LumenOwnedColor,
    /// Brand text, link, and focus ring accent.
    pub brand: LumenOwnedColor,
    /// Solid primary action fill.
    pub brand_solid: LumenOwnedColor,
    /// Soft tinted brand selection fill.
    pub brand_soft: LumenOwnedColor,
    /// Foreground ink on `brand_solid`.
    pub on_brand: LumenOwnedColor,
    /// Secondary accent and informational highlight.
    pub accent: LumenOwnedColor,
    /// Positive status color.
    pub success: LumenOwnedColor,
    /// Warning status color.
    pub warning: LumenOwnedColor,
    /// Destructive action and error color.
    pub danger: LumenOwnedColor,
    /// Foreground ink on `danger`.
    pub on_danger: LumenOwnedColor,
}

impl From<LumenPalette> for LumenOwnedPalette {
    fn from(palette: LumenPalette) -> Self {
        Self {
            canvas: palette.canvas.into(),
            surface: palette.surface.into(),
            surface_muted: palette.surface_muted.into(),
            surface_strong: palette.surface_strong.into(),
            line: palette.line.into(),
            ink: palette.ink.into(),
            ink_soft: palette.ink_soft.into(),
            ink_muted: palette.ink_muted.into(),
            brand: palette.brand.into(),
            brand_solid: palette.brand_solid.into(),
            brand_soft: palette.brand_soft.into(),
            on_brand: palette.on_brand.into(),
            accent: palette.accent.into(),
            success: palette.success.into(),
            warning: palette.warning.into(),
            danger: palette.danger.into(),
            on_danger: palette.on_danger.into(),
        }
    }
}

/// Seeds for generating a contrast-checked light and dark Lumen palette at runtime.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LumenPaletteSeeds {
    /// Brand color seed.
    pub brand: LumenOwnedColor,
    /// Optional secondary accent color; defaults to rotating the brand hue by 150 degrees.
    pub accent: Option<LumenOwnedColor>,
    /// Optional neutral tint hue in degrees; defaults to the brand hue.
    pub neutral_hue: Option<f64>,
    /// Neutral tint strength in `0.0..=1.0` (defaults to `0.3`).
    pub neutral_tint: f64,
    /// Primary action fill strategy (defaults to [`LumenPaletteActions::Brand`]).
    pub actions: LumenPaletteActions,
    /// Minimum WCAG contrast floor (defaults to [`LumenPaletteContrast::Aa`]).
    pub contrast: LumenPaletteContrast,
}

impl LumenPaletteSeeds {
    /// Creates default seeds from a brand color.
    pub const fn new(brand: LumenOwnedColor) -> Self {
        Self {
            brand,
            accent: None,
            neutral_hue: None,
            neutral_tint: 0.3,
            actions: LumenPaletteActions::Brand,
            contrast: LumenPaletteContrast::Aa,
        }
    }

    /// Creates default seeds by parsing a `#RGB` or `#RRGGBB` brand hex string.
    pub fn from_hex(brand_hex: &str) -> Option<Self> {
        LumenOwnedColor::from_hex(brand_hex).map(Self::new)
    }

    /// Sets an explicit secondary accent color.
    #[must_use]
    pub const fn with_accent(mut self, accent: LumenOwnedColor) -> Self {
        self.accent = Some(accent);
        self
    }

    /// Sets the neutral tint hue in degrees and tint strength in `0.0..=1.0`.
    #[must_use]
    pub const fn with_neutral(mut self, hue_deg: f64, tint: f64) -> Self {
        self.neutral_hue = Some(hue_deg);
        self.neutral_tint = tint;
        self
    }

    /// Chooses brand-filled or monochrome-ink primary actions.
    #[must_use]
    pub const fn with_actions(mut self, actions: LumenPaletteActions) -> Self {
        self.actions = actions;
        self
    }

    /// Sets the WCAG contrast target (`Aa` = 4.5:1, `Aaa` = 7.0:1).
    #[must_use]
    pub const fn with_contrast(mut self, contrast: LumenPaletteContrast) -> Self {
        self.contrast = contrast;
        self
    }
}

/// Generated light and dark semantic palettes ready for raw GPUI or `gpui-component` JSON export.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LumenCustomPalette {
    /// Light color scheme tokens.
    pub light: LumenOwnedPalette,
    /// Dark color scheme tokens.
    pub dark: LumenOwnedPalette,
}

impl LumenCustomPalette {
    /// Returns the light or dark palette for `scheme`.
    pub const fn for_scheme(&self, scheme: LumenScheme) -> &LumenOwnedPalette {
        match scheme {
            LumenScheme::Light => &self.light,
            LumenScheme::Dark => &self.dark,
        }
    }

    /// Serializes this custom palette into a complete `gpui-component` `ThemeSet` JSON string
    /// (with all 100+ color tokens and harmonized syntax highlighting), inheriting typography,
    /// radii, and shadow settings from `base`.
    pub fn to_gpui_component_theme_set_json(&self, name: &str, base: LumenPreset) -> String {
        render_gpui_component_theme_set_json(name, &self.light, &self.dark, base)
    }
}

/// Curated palette starter seeds matching core's `lumenPaletteStarters`.
pub mod starters {
    use super::{LumenOwnedColor, LumenPaletteActions, LumenPaletteSeeds};

    /// Botanical green and copper on sage neutrals (`field`).
    pub const fn field() -> LumenPaletteSeeds {
        LumenPaletteSeeds::new(LumenOwnedColor::rgb(0x2B, 0x5F, 0x43))
            .with_accent(LumenOwnedColor::rgb(0x91, 0x55, 0x27))
            .with_neutral(104.0, 0.5)
    }

    /// Terracotta and ochre on warm stone neutrals (`clay`).
    pub const fn clay() -> LumenPaletteSeeds {
        LumenPaletteSeeds::new(LumenOwnedColor::rgb(0xA9, 0x47, 0x19))
            .with_accent(LumenOwnedColor::rgb(0x8E, 0x60, 0x10))
            .with_neutral(40.0, 0.45)
    }

    /// Deep teal and amber on warm paper neutrals (`kinjar`).
    pub const fn kinjar() -> LumenPaletteSeeds {
        LumenPaletteSeeds::new(LumenOwnedColor::rgb(0x0B, 0x74, 0x5C))
            .with_accent(LumenOwnedColor::rgb(0x98, 0x59, 0x06))
            .with_neutral(40.0, 0.6)
    }

    /// Pure greys with monochrome ink actions (`studio`).
    pub const fn studio() -> LumenPaletteSeeds {
        LumenPaletteSeeds::new(LumenOwnedColor::rgb(0x17, 0x17, 0x17))
            .with_neutral(0.0, 0.0)
            .with_actions(LumenPaletteActions::Ink)
    }
}

/// Generates WCAG-verified light and dark semantic palettes from [`LumenPaletteSeeds`].
pub fn create_palette(seeds: LumenPaletteSeeds) -> LumenCustomPalette {
    let (brand_h, brand_s, brand_l) = seeds.brand.to_hsl_deg();
    let (accent_h, accent_s, accent_l) = match seeds.accent {
        Some(accent) => accent.to_hsl_deg(),
        None => ((brand_h + 150.0).rem_euclid(360.0), brand_s, brand_l),
    };
    let neutral_h = seeds.neutral_hue.unwrap_or(brand_h).rem_euclid(360.0);
    let tint = seeds.neutral_tint.clamp(0.0, 1.0);
    let minimum = seeds.contrast.minimum_ratio();

    LumenCustomPalette {
        light: build_light_palette(
            (brand_h, brand_s, brand_l),
            (accent_h, accent_s, accent_l),
            neutral_h,
            tint,
            seeds.actions,
            minimum,
        ),
        dark: build_dark_palette(
            (brand_h, brand_s, brand_l),
            (accent_h, accent_s, accent_l),
            neutral_h,
            tint,
            seeds.actions,
            minimum,
        ),
    }
}

/// Serializes any light and dark [`LumenOwnedPalette`] pair into a complete `gpui-component`
/// `ThemeSet` JSON string containing all 100+ color keys and harmonized syntax highlighting.
pub fn render_gpui_component_theme_set_json(
    name: &str,
    light: &LumenOwnedPalette,
    dark: &LumenOwnedPalette,
    base: LumenPreset,
) -> String {
    let safe_name = if name.trim().is_empty() {
        "Lumen Custom"
    } else {
        name.trim()
    };

    let mut out = String::with_capacity(8192);
    out.push_str("{\n");
    out.push_str("  \"$schema\": \"https://github.com/longbridge/gpui-kit/raw/refs/heads/main/.theme-schema.json\",\n");
    out.push_str("  \"author\": \"Lumen UI\",\n");
    out.push_str("  \"name\": ");
    push_json_string(&mut out, safe_name);
    out.push_str(",\n  \"themes\": [\n");
    write_theme_config_json(&mut out, safe_name, light, base, LumenScheme::Light);
    out.push_str(",\n");
    write_theme_config_json(&mut out, safe_name, dark, base, LumenScheme::Dark);
    out.push_str("\n  ],\n");
    out.push_str("  \"url\": \"https://lumen.santi020k.com/docs/frameworks/gpui\"\n");
    out.push_str("}\n");
    out
}

fn hex_nibble(byte: u8) -> Option<u8> {
    match byte {
        b'0'..=b'9' => Some(byte - b'0'),
        b'a'..=b'f' => Some(byte - b'a' + 10),
        b'A'..=b'F' => Some(byte - b'A' + 10),
        _ => None,
    }
}

#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn float_to_u8(value: f64) -> u8 {
    value.round().clamp(0.0, 255.0) as u8
}

#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn float_to_usize(value: f32) -> usize {
    value.round().max(0.0) as usize
}

fn fit_contrast(
    hue: f64,
    saturation: f64,
    start_lightness: f64,
    backgrounds: &[LumenOwnedColor],
    step: i32,
    minimum: f64,
) -> (LumenOwnedColor, f64) {
    #[allow(clippy::cast_possible_truncation)]
    let mut lightness = start_lightness.round().clamp(0.0, 100.0) as i32;
    while (0..=100).contains(&lightness) {
        let candidate = LumenOwnedColor::from_hsl(hue, saturation, f64::from(lightness));
        if backgrounds
            .iter()
            .all(|bg| candidate.contrast_ratio(*bg) >= minimum)
        {
            return (candidate, f64::from(lightness));
        }
        lightness += step;
    }
    let fallback_l = if step > 0 { 100.0 } else { 0.0 };
    (
        LumenOwnedColor::from_hsl(hue, saturation, fallback_l),
        fallback_l,
    )
}

fn fill_with_label(
    brand: (f64, f64, f64),
    dark_label: LumenOwnedColor,
    minimum: f64,
) -> (LumenOwnedColor, LumenOwnedColor) {
    let white = LumenOwnedColor::rgb(255, 255, 255);
    let (light_fill, light_l) = fit_contrast(brand.0, brand.1, brand.2, &[white], -1, minimum);
    let (dark_fill, dark_l) = fit_contrast(brand.0, brand.1, brand.2, &[dark_label], 1, minimum);

    if (light_l - brand.2).abs() <= (dark_l - brand.2).abs() {
        (light_fill, white)
    } else {
        (dark_fill, dark_label)
    }
}

fn highest_contrast_ink(background: LumenOwnedColor) -> LumenOwnedColor {
    let white = LumenOwnedColor::rgb(255, 255, 255);
    let dark = LumenOwnedColor::rgb(9, 9, 11);
    if background.contrast_ratio(white) >= background.contrast_ratio(dark) {
        white
    } else {
        dark
    }
}

fn build_light_palette(
    brand: (f64, f64, f64),
    accent: (f64, f64, f64),
    neutral_h: f64,
    tint: f64,
    actions: LumenPaletteActions,
    minimum: f64,
) -> LumenOwnedPalette {
    let white = LumenOwnedColor::rgb(255, 255, 255);
    let canvas = LumenOwnedColor::from_hsl(neutral_h, 40.0 * tint, 97.0);
    let surface = LumenOwnedColor::from_hsl(neutral_h, 60.0 * tint, 99.0);
    let surface_muted = LumenOwnedColor::from_hsl(neutral_h, 30.0 * tint, 94.0);
    let surface_strong = LumenOwnedColor::from_hsl(neutral_h, 25.0 * tint, 88.0);
    let line = LumenOwnedColor::from_hsl(neutral_h, 14.0 * tint, 80.0);
    let reading = [canvas, surface, surface_muted];
    let reading_strong = [canvas, surface, surface_muted, surface_strong];
    let (ink, _) = fit_contrast(neutral_h, 25.0 * tint, 12.0, &reading_strong, -1, minimum);
    let (ink_soft, _) = fit_contrast(neutral_h, 16.0 * tint, 32.0, &reading, -1, minimum);
    let (ink_muted, _) = fit_contrast(neutral_h, 12.0 * tint, 42.0, &reading, -1, minimum);
    let (danger, _) = fit_contrast(
        3.0,
        72.0,
        44.0,
        &[canvas, surface, surface_muted, white],
        -1,
        minimum,
    );
    let (success, _) = fit_contrast(152.0, 62.0, 30.0, &reading, -1, minimum);
    let (warning, _) = fit_contrast(32.0, 85.0, 34.0, &reading, -1, minimum);

    let (brand_color, brand_solid, brand_soft, on_brand, accent_color) = match actions {
        LumenPaletteActions::Ink => (
            ink,
            ink,
            LumenOwnedColor::from_hsl(neutral_h, 25.0 * tint, 92.0),
            surface,
            ink,
        ),
        LumenPaletteActions::Brand => {
            let soft = LumenOwnedColor::from_hsl(brand.0, brand.1.min(70.0), 94.0);
            let (solid, label) = fill_with_label(brand, ink, minimum);
            let (brand_text, _) = fit_contrast(
                brand.0,
                brand.1,
                brand.2,
                &[canvas, surface, surface_muted, soft],
                -1,
                minimum,
            );
            let (accent_text, _) =
                fit_contrast(accent.0, accent.1, accent.2, &reading, -1, minimum);
            (brand_text, solid, soft, label, accent_text)
        }
    };

    LumenOwnedPalette {
        canvas,
        surface,
        surface_muted,
        surface_strong,
        line,
        ink,
        ink_soft,
        ink_muted,
        brand: brand_color,
        brand_solid,
        brand_soft,
        on_brand,
        accent: accent_color,
        success,
        warning,
        danger,
        on_danger: white,
    }
}

fn build_dark_palette(
    brand: (f64, f64, f64),
    accent: (f64, f64, f64),
    neutral_h: f64,
    tint: f64,
    actions: LumenPaletteActions,
    minimum: f64,
) -> LumenOwnedPalette {
    let canvas = LumenOwnedColor::from_hsl(neutral_h, 22.0 * tint, 8.0);
    let surface = LumenOwnedColor::from_hsl(neutral_h, 20.0 * tint, 11.0);
    let surface_muted = LumenOwnedColor::from_hsl(neutral_h, 16.0 * tint, 15.0);
    let surface_strong = LumenOwnedColor::from_hsl(neutral_h, 14.0 * tint, 21.0);
    let line = LumenOwnedColor::from_hsl(neutral_h, 12.0 * tint, 30.0);
    let reading = [canvas, surface, surface_muted];
    let reading_strong = [canvas, surface, surface_muted, surface_strong];
    let (ink, _) = fit_contrast(neutral_h, 20.0 * tint, 95.0, &reading_strong, 1, minimum);
    let (ink_soft, _) = fit_contrast(neutral_h, 14.0 * tint, 78.0, &reading, 1, minimum);
    let (ink_muted, _) = fit_contrast(neutral_h, 10.0 * tint, 66.0, &reading, 1, minimum);
    let (danger, _) = fit_contrast(4.0, 85.0, 70.0, &reading, 1, minimum);
    let (success, _) = fit_contrast(150.0, 50.0, 58.0, &reading, 1, minimum);
    let (warning, _) = fit_contrast(38.0, 88.0, 60.0, &reading, 1, minimum);

    let (brand_color, brand_solid, brand_soft, on_brand, accent_color) = match actions {
        LumenPaletteActions::Ink => (
            ink,
            ink,
            LumenOwnedColor::from_hsl(neutral_h, 14.0 * tint, 18.0),
            canvas,
            ink,
        ),
        LumenPaletteActions::Brand => {
            let soft = LumenOwnedColor::from_hsl(brand.0, brand.1.min(45.0), 18.0);
            let (solid, solid_l) = fit_contrast(
                brand.0,
                brand.1.min(85.0),
                brand.2.max(62.0),
                &[canvas],
                1,
                minimum,
            );
            let (brand_text, _) = fit_contrast(
                brand.0,
                brand.1.min(85.0),
                solid_l.max(68.0),
                &[canvas, surface, surface_muted, soft],
                1,
                minimum,
            );
            let (label, _) = fit_contrast(brand.0, brand.1.min(40.0), 10.0, &[solid], -1, minimum);
            let (accent_text, _) = fit_contrast(
                accent.0,
                accent.1.min(85.0),
                accent.2.max(68.0),
                &reading,
                1,
                minimum,
            );
            (brand_text, solid, soft, label, accent_text)
        }
    };

    LumenOwnedPalette {
        canvas,
        surface,
        surface_muted,
        surface_strong,
        line,
        ink,
        ink_soft,
        ink_muted,
        brand: brand_color,
        brand_solid,
        brand_soft,
        on_brand,
        accent: accent_color,
        success,
        warning,
        danger,
        on_danger: canvas,
    }
}

fn push_json_string(out: &mut String, value: &str) {
    out.push('"');
    for ch in value.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", c as u32);
            }
            c => out.push(c),
        }
    }
    out.push('"');
}

#[allow(clippy::too_many_lines)]
fn write_theme_config_json(
    out: &mut String,
    base_name: &str,
    p: &LumenOwnedPalette,
    base: LumenPreset,
    scheme: LumenScheme,
) {
    let spec = base.spec(scheme);
    let hover_target = if scheme.is_dark() {
        p.canvas
    } else {
        p.surface
    };
    let primary_hover = p.brand_solid.mix(hover_target, 0.14);
    let primary_active = p.brand_solid.mix(hover_target, 0.24);
    let secondary_hover = p.surface_muted.mix(p.surface_strong, 0.6);
    let secondary_active = p.surface_strong;
    let danger_hover = p.danger.mix(hover_target, 0.14);
    let danger_active = p.danger.mix(hover_target, 0.24);
    let success_hover = p.success.mix(hover_target, 0.14);
    let success_active = p.success.mix(hover_target, 0.24);
    let warning_hover = p.warning.mix(hover_target, 0.14);
    let warning_active = p.warning.mix(hover_target, 0.24);
    let info_hover = p.accent.mix(hover_target, 0.14);
    let info_active = p.accent.mix(hover_target, 0.24);
    let on_success = highest_contrast_ink(p.success);
    let on_warning = highest_contrast_ink(p.warning);
    let on_info = highest_contrast_ink(p.accent);
    let link_hover = p.brand.mix(p.ink, 0.18);
    let link_active = p.brand.mix(p.ink, 0.3);
    let list_active_bg = p
        .brand
        .to_hex_rgba_string(if scheme.is_dark() { 0.18 } else { 0.12 });
    let drop_target_bg = p.brand.to_hex_rgba_string(0.22);
    let row_border = p
        .line
        .to_hex_rgba_string(if scheme.is_dark() { 0.55 } else { 0.65 });
    let even_row = p.surface.mix(p.surface_muted, 0.45);
    let chart_series: [LumenOwnedColor; 5] = [
        p.brand,
        spec.chart.series[1].into(),
        spec.chart.series[2].into(),
        spec.chart.series[3].into(),
        spec.chart.series[4].into(),
    ];
    let chart_grid = LumenOwnedColor::from(spec.chart.grid).to_hex_rgba_string(0.7);

    let pairs: Vec<(&str, String)> = vec![
        ("accent.background", p.surface_strong.to_hex_string()),
        ("accent.foreground", p.ink.to_hex_string()),
        ("accordion.background", p.surface.to_hex_string()),
        ("background", p.canvas.to_hex_string()),
        ("border", p.line.to_hex_string()),
        ("button.active.background", secondary_active.to_hex_string()),
        ("button.background", p.surface.to_hex_string()),
        (
            "button.danger.active.background",
            danger_active.to_hex_string(),
        ),
        ("button.danger.background", p.danger.to_hex_string()),
        ("button.danger.foreground", p.on_danger.to_hex_string()),
        (
            "button.danger.hover.background",
            danger_hover.to_hex_string(),
        ),
        ("button.foreground", p.ink.to_hex_string()),
        ("button.hover.background", secondary_hover.to_hex_string()),
        ("button.info.active.background", info_active.to_hex_string()),
        ("button.info.background", p.accent.to_hex_string()),
        ("button.info.foreground", on_info.to_hex_string()),
        ("button.info.hover.background", info_hover.to_hex_string()),
        (
            "button.primary.active.background",
            primary_active.to_hex_string(),
        ),
        ("button.primary.background", p.brand_solid.to_hex_string()),
        ("button.primary.foreground", p.on_brand.to_hex_string()),
        (
            "button.primary.hover.background",
            primary_hover.to_hex_string(),
        ),
        (
            "button.secondary.active.background",
            secondary_active.to_hex_string(),
        ),
        (
            "button.secondary.background",
            p.surface_muted.to_hex_string(),
        ),
        ("button.secondary.foreground", p.ink.to_hex_string()),
        (
            "button.secondary.hover.background",
            secondary_hover.to_hex_string(),
        ),
        (
            "button.success.active.background",
            success_active.to_hex_string(),
        ),
        ("button.success.background", p.success.to_hex_string()),
        ("button.success.foreground", on_success.to_hex_string()),
        (
            "button.success.hover.background",
            success_hover.to_hex_string(),
        ),
        (
            "button.warning.active.background",
            warning_active.to_hex_string(),
        ),
        ("button.warning.background", p.warning.to_hex_string()),
        ("button.warning.foreground", on_warning.to_hex_string()),
        (
            "button.warning.hover.background",
            warning_hover.to_hex_string(),
        ),
        ("caret", p.brand.to_hex_string()),
        ("chart.1", chart_series[0].to_hex_string()),
        ("chart.2", chart_series[1].to_hex_string()),
        ("chart.3", chart_series[2].to_hex_string()),
        ("chart.4", chart_series[3].to_hex_string()),
        ("chart.5", chart_series[4].to_hex_string()),
        ("chart.bearish", p.danger.to_hex_string()),
        ("chart.bullish", p.success.to_hex_string()),
        ("chart.grid", chart_grid),
        ("danger.active.background", danger_active.to_hex_string()),
        ("danger.background", p.danger.to_hex_string()),
        ("danger.foreground", p.on_danger.to_hex_string()),
        ("danger.hover.background", danger_hover.to_hex_string()),
        (
            "description_list.label.background",
            p.surface_muted.to_hex_string(),
        ),
        (
            "description_list.label.foreground",
            p.ink_soft.to_hex_string(),
        ),
        ("drag.border", p.brand.to_hex_string()),
        ("drop_target.background", drop_target_bg),
        ("foreground", p.ink.to_hex_string()),
        ("group_box.background", p.surface_muted.to_hex_string()),
        ("group_box.foreground", p.ink.to_hex_string()),
        ("group_box.title.foreground", p.ink_soft.to_hex_string()),
        ("info.active.background", info_active.to_hex_string()),
        ("info.background", p.accent.to_hex_string()),
        ("info.foreground", on_info.to_hex_string()),
        ("info.hover.background", info_hover.to_hex_string()),
        ("input.border", p.line.to_hex_string()),
        ("link", p.brand.to_hex_string()),
        ("link.active", link_active.to_hex_string()),
        ("link.hover", link_hover.to_hex_string()),
        ("list.active.background", list_active_bg.clone()),
        ("list.active.border", p.brand.to_hex_string()),
        ("list.background", p.surface.to_hex_string()),
        ("list.even.background", even_row.to_hex_string()),
        ("list.head.background", p.surface_muted.to_hex_string()),
        ("list.highlight.foreground", p.brand.to_hex_string()),
        ("list.hover.background", p.surface_muted.to_hex_string()),
        ("muted.background", p.surface_muted.to_hex_string()),
        ("muted.foreground", p.ink_muted.to_hex_string()),
        ("popover.background", p.surface.to_hex_string()),
        ("popover.foreground", p.ink.to_hex_string()),
        ("primary.active.background", primary_active.to_hex_string()),
        ("primary.background", p.brand_solid.to_hex_string()),
        ("primary.foreground", p.on_brand.to_hex_string()),
        ("primary.hover.background", primary_hover.to_hex_string()),
        ("progress.bar.background", p.brand_solid.to_hex_string()),
        ("ring", p.brand.to_hex_string()),
        ("scrollbar.background", p.canvas.to_hex_rgba_string(0.0)),
        (
            "scrollbar.thumb.background",
            p.ink_muted.to_hex_rgba_string(0.45),
        ),
        (
            "scrollbar.thumb.hover.background",
            p.ink_muted.to_hex_rgba_string(0.75),
        ),
        (
            "secondary.active.background",
            secondary_active.to_hex_string(),
        ),
        ("secondary.background", p.surface_muted.to_hex_string()),
        ("secondary.foreground", p.ink.to_hex_string()),
        (
            "secondary.hover.background",
            secondary_hover.to_hex_string(),
        ),
        ("selection.background", p.brand_soft.to_hex_string()),
        (
            "sidebar.accent.background",
            p.surface_strong.to_hex_string(),
        ),
        ("sidebar.accent.foreground", p.ink.to_hex_string()),
        ("sidebar.background", p.surface_muted.to_hex_string()),
        ("sidebar.border", p.line.to_hex_string()),
        ("sidebar.foreground", p.ink.to_hex_string()),
        ("sidebar.primary.background", p.brand_solid.to_hex_string()),
        ("sidebar.primary.foreground", p.on_brand.to_hex_string()),
        ("skeleton.background", p.surface_strong.to_hex_string()),
        ("slider.background", p.brand_solid.to_hex_string()),
        ("slider.thumb.background", p.surface.to_hex_string()),
        ("status_bar.background", p.surface_muted.to_hex_string()),
        ("status_bar.border", p.line.to_hex_string()),
        ("success.active.background", success_active.to_hex_string()),
        ("success.background", p.success.to_hex_string()),
        ("success.foreground", on_success.to_hex_string()),
        ("success.hover.background", success_hover.to_hex_string()),
        ("switch.background", p.surface_strong.to_hex_string()),
        ("switch.thumb.background", p.surface.to_hex_string()),
        ("tab.active.background", p.surface.to_hex_string()),
        ("tab.active.foreground", p.ink.to_hex_string()),
        ("tab.background", p.canvas.to_hex_rgba_string(0.0)),
        ("tab.foreground", p.ink_soft.to_hex_string()),
        ("tab_bar.background", p.surface_muted.to_hex_string()),
        (
            "tab_bar.segmented.background",
            p.surface_muted.to_hex_string(),
        ),
        ("table.active.background", list_active_bg),
        ("table.active.border", p.brand.to_hex_string()),
        ("table.background", p.surface.to_hex_string()),
        ("table.even.background", even_row.to_hex_string()),
        ("table.foot.background", p.surface_muted.to_hex_string()),
        ("table.foot.foreground", p.ink_soft.to_hex_string()),
        ("table.head.background", p.surface_muted.to_hex_string()),
        ("table.head.foreground", p.ink_muted.to_hex_string()),
        ("table.hover.background", p.surface_muted.to_hex_string()),
        ("table.row.border", row_border),
        ("title_bar.background", p.canvas.to_hex_string()),
        ("title_bar.border", p.line.to_hex_string()),
        ("warning.active.background", warning_active.to_hex_string()),
        ("warning.background", p.warning.to_hex_string()),
        ("warning.foreground", on_warning.to_hex_string()),
        ("warning.hover.background", warning_hover.to_hex_string()),
    ];

    let full_name = format!(
        "{base_name} {}",
        if scheme.is_dark() { "Dark" } else { "Light" }
    );
    let active_line = if scheme.is_dark() {
        p.surface.mix(p.surface_muted, 0.5)
    } else {
        p.surface_muted
    };

    out.push_str("    {\n      \"colors\": {\n");
    for (index, (key, value)) in pairs.iter().enumerate() {
        let comma = if index + 1 < pairs.len() { "," } else { "" };
        let _ = writeln!(out, "        \"{key}\": \"{value}\"{comma}");
    }
    out.push_str("      },\n");
    let _ = writeln!(
        out,
        "      \"font.family\": \"{}\",",
        spec.typography.sans_family
    );
    let _ = writeln!(
        out,
        "      \"font.size\": {},",
        spec.typography.font_size_base
    );
    out.push_str("      \"highlight\": {\n");
    let _ = writeln!(
        out,
        "        \"conflict\": \"{}\",",
        p.danger.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"created\": \"{}\",",
        p.success.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"deleted\": \"{}\",",
        p.danger.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"editor.active_line.background\": \"{}\",",
        active_line.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"editor.active_line_number\": \"{}\",",
        p.ink.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"editor.background\": \"{}\",",
        p.surface.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"editor.foreground\": \"{}\",",
        p.ink.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"editor.gutter.background\": \"{}\",",
        p.canvas.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"editor.invisible\": \"{}\",",
        p.line.to_hex_rgba_string(0.45)
    );
    let _ = writeln!(
        out,
        "        \"editor.line_number\": \"{}\",",
        p.ink_muted.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"hidden\": \"{}\",",
        p.ink_muted.to_hex_string()
    );
    let _ = writeln!(out, "        \"hint\": \"{}\",", p.accent.to_hex_string());
    let _ = writeln!(
        out,
        "        \"modified\": \"{}\",",
        p.warning.to_hex_string()
    );
    let _ = writeln!(
        out,
        "        \"predictive\": \"{}\",",
        p.ink_muted.to_hex_string()
    );
    out.push_str("        \"syntax\": {\n");
    let _ = writeln!(
        out,
        "          \"comment\": {{ \"color\": \"{}\", \"font_style\": \"italic\" }},",
        p.ink_muted.to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"constant\": {{ \"color\": \"{}\" }},",
        chart_series[4].to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"function\": {{ \"color\": \"{}\" }},",
        p.brand.to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"keyword\": {{ \"color\": \"{}\", \"font_weight\": 600 }},",
        p.accent.to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"number\": {{ \"color\": \"{}\" }},",
        p.warning.to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"operator\": {{ \"color\": \"{}\" }},",
        p.ink_soft.to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"property\": {{ \"color\": \"{}\" }},",
        chart_series[3].to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"string\": {{ \"color\": \"{}\" }},",
        p.success.to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"type\": {{ \"color\": \"{}\" }},",
        chart_series[3].to_hex_string()
    );
    let _ = writeln!(
        out,
        "          \"variable\": {{ \"color\": \"{}\" }}",
        p.ink.to_hex_string()
    );
    out.push_str("        },\n");
    let _ = writeln!(
        out,
        "        \"warning\": \"{}\"",
        p.warning.to_hex_string()
    );
    out.push_str("      },\n");
    let _ = writeln!(out, "      \"mode\": \"{}\",", scheme.as_str());
    let _ = writeln!(
        out,
        "      \"mono_font.family\": \"{}\",",
        spec.typography.mono_family
    );
    let _ = writeln!(
        out,
        "      \"mono_font.size\": {},",
        spec.typography.mono_font_size
    );
    out.push_str("      \"name\": ");
    push_json_string(out, &full_name);
    out.push_str(",\n");
    let _ = writeln!(out, "      \"radius\": {},", float_to_usize(spec.radii.md));
    let _ = writeln!(
        out,
        "      \"radius.lg\": {},",
        float_to_usize(spec.radii.lg)
    );
    let _ = writeln!(out, "      \"shadow\": {}", spec.appearance.shadows_enabled);
    out.push_str("    }");
}
