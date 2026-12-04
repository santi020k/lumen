//! Color values and GPUI-ready conversion helpers.

/// A canonical sRGB color generated from `tokens/lumen.tokens.json`.
///
/// The helpers match GPUI's constructors (`gpui::rgb(color.to_u32_rgb())`,
/// `gpui::rgba(color.to_u32_rgba())`, and `let [h, s, l, a] = color.to_hsla(); gpui::hsla(h, s, l, a)`)
/// without requiring a direct Cargo dependency on a specific pre-1.0 `gpui` release.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub struct LumenColor {
    /// Uppercase `#RRGGBB` hex string from the canonical token source.
    pub hex: &'static str,
    /// Red channel (`0..=255`).
    pub r: u8,
    /// Green channel (`0..=255`).
    pub g: u8,
    /// Blue channel (`0..=255`).
    pub b: u8,
    /// Alpha channel (`0..=255`).
    pub a: u8,
}

impl LumenColor {
    /// Creates an opaque sRGB color.
    pub const fn rgb(hex: &'static str, r: u8, g: u8, b: u8) -> Self {
        Self {
            hex,
            r,
            g,
            b,
            a: 255,
        }
    }

    /// Creates an sRGB color with an explicit alpha byte.
    pub const fn rgba(hex: &'static str, r: u8, g: u8, b: u8, a: u8) -> Self {
        Self { hex, r, g, b, a }
    }

    /// Returns a copy of this color with a different alpha byte (`0..=255`).
    #[must_use]
    pub const fn with_alpha(self, a: u8) -> Self {
        Self { a, ..self }
    }

    /// Packs RGB channels into `0x00RRGGBB` for `gpui::rgb(...)`.
    pub const fn to_u32_rgb(self) -> u32 {
        u32::from_be_bytes([0, self.r, self.g, self.b])
    }

    /// Packs RGBA channels into `0xRRGGBBAA` for `gpui::rgba(...)`.
    pub const fn to_u32_rgba(self) -> u32 {
        u32::from_be_bytes([self.r, self.g, self.b, self.a])
    }

    /// Normalized `[r, g, b, a]` channels in `0.0..=1.0`.
    pub fn to_rgba_f32(self) -> [f32; 4] {
        [
            f32::from(self.r) / 255.0,
            f32::from(self.g) / 255.0,
            f32::from(self.b) / 255.0,
            f32::from(self.a) / 255.0,
        ]
    }

    /// Normalized `[h, s, l, a]` channels in `0.0..=1.0` matching `gpui::hsla(h, s, l, a)`.
    pub fn to_hsla(self) -> [f32; 4] {
        let [red, green, blue, alpha] = self.to_rgba_f32();
        let max = red.max(green).max(blue);
        let min = red.min(green).min(blue);
        let delta = max - min;
        let lightness = f32::midpoint(max, min);

        if delta.abs() < f32::EPSILON {
            return [0.0, 0.0, lightness, alpha];
        }

        let saturation = if lightness > 0.5 {
            delta / (2.0 - max - min)
        } else {
            delta / (max + min)
        };

        let raw_hue = if (max - red).abs() < f32::EPSILON {
            (green - blue) / delta + if green < blue { 6.0 } else { 0.0 }
        } else if (max - green).abs() < f32::EPSILON {
            (blue - red) / delta + 2.0
        } else {
            (red - green) / delta + 4.0
        };

        let hue = (raw_hue / 6.0).rem_euclid(1.0);
        [
            hue,
            saturation.clamp(0.0, 1.0),
            lightness.clamp(0.0, 1.0),
            alpha,
        ]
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
