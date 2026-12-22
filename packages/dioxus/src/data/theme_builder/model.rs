//! Theme token model for `ThemeBuilder`, ported from Lumen core without dependencies.
//!
//! It mirrors `createThemeBuilderTokens` and `exportThemeBuilderCss` from
//! `packages/core/src/theme-builder.ts`, plus `createThemeFromHue`, `exportThemeCss`, and the
//! contrast helpers from `packages/core/src/theme.ts`, so a Dioxus `ThemeBuilder` can edit and
//! export theme tokens without JavaScript. Numbers are parsed, rounded, and printed the way
//! JavaScript does, so the exported CSS matches the TypeScript model byte for byte.
//!
//! Presets, the Figma and design-token JSON exports, and CSS parsing are not ported.

// cspell:words feff fract hexdigit

/// Semantic color token names, in export order (`lumenSemanticColorTokenNames`).
pub const THEME_BUILDER_COLOR_TOKEN_NAMES: &[&str] = &[
    "canvas",
    "surface",
    "surface-muted",
    "surface-strong",
    "line",
    "ink",
    "ink-soft",
    "ink-muted",
    "brand",
    "brand-solid",
    "brand-soft",
    "on-brand",
    "accent",
    "success",
    "warning",
    "danger",
    "on-danger",
];

/// Every token name `ThemeBuilder` exports, in export order (`lumenTokenNames`): the semantic
/// colors, then the glass tokens, then the structure tokens.
pub const THEME_BUILDER_TOKEN_NAMES: &[&str] = &[
    "canvas",
    "surface",
    "surface-muted",
    "surface-strong",
    "line",
    "ink",
    "ink-soft",
    "ink-muted",
    "brand",
    "brand-solid",
    "brand-soft",
    "on-brand",
    "accent",
    "success",
    "warning",
    "danger",
    "on-danger",
    "glass-bg",
    "glass-bg-subtle",
    "glass-bg-strong",
    "glass-border",
    "glass-highlight",
    "glass-blur",
    "glass-saturate",
    "glass-brightness",
    "glass-edge",
    "glass-edge-soft",
    "glass-shade",
    "glass-refraction",
    "glass-shadow",
    "ui-radius-sm",
    "ui-radius",
    "ui-radius-lg",
    "ui-shadow-sm",
    "ui-shadow-md",
    "ui-shadow-lg",
    "ui-font",
    "ui-duration-fast",
    "ui-duration",
    "ui-duration-slow",
    "ui-duration-entrance",
    "ui-duration-scene",
    "ui-ease",
    "ui-ease-emphasized",
    "ui-ease-in-out",
    "ui-ease-accelerate",
    "ui-border-width",
    "ui-space-zero",
    "ui-space-xs",
    "ui-space-sm",
    "ui-space-md",
    "ui-space-lg",
    "ui-space-xl",
    "ui-space-2xl",
    "ui-space-3xl",
    "ui-space-4xl",
    "ui-space-5xl",
];

/// Light color and glass tokens from `createThemeFromHue` and `createGlassThemeTokens`, in their
/// insertion order. `{h}` stands for the brand hue and `{a}` for the accent hue. `brand` only holds
/// its place here: [`fit_brand_text`] fills it from [`LIGHT_BRAND_TEXT`].
const LIGHT_HUE_TOKENS: &[(&str, &str)] = &[
    ("accent", "{a} 70% 40%"),
    ("brand", ""),
    ("brand-soft", "{h} 90% 96%"),
    ("brand-solid", "{h} 85% 45%"),
    ("on-brand", "0 0% 100%"),
    ("canvas", "{h} 20% 99%"),
    ("danger", "0 84% 60%"),
    ("ink", "{h} 40% 11%"),
    ("ink-muted", "{h} 10% 48%"),
    ("ink-soft", "{h} 14% 32%"),
    ("line", "{h} 14% 86%"),
    ("on-danger", "0 0% 0%"),
    ("success", "142 71% 36%"),
    ("surface", "{h} 20% 100%"),
    ("surface-muted", "{h} 16% 96%"),
    ("surface-strong", "{h} 14% 91%"),
    ("warning", "38 92% 50%"),
    ("glass-bg", "0 0% 100% / 0.55"),
    ("glass-bg-strong", "0 0% 100% / 0.72"),
    ("glass-bg-subtle", "0 0% 100% / 0.38"),
    ("glass-blur", "22px"),
    ("glass-border", "{h} 30% 100% / 0.55"),
    ("glass-brightness", "1.05"),
    ("glass-edge", "0 0% 100% / 0.9"),
    ("glass-edge-soft", "0 0% 100% / 0.34"),
    ("glass-highlight", "0 0% 100% / 0.85"),
    ("glass-refraction", "{h} 83% 53% / 0.08"),
    ("glass-saturate", "1.7"),
    ("glass-shade", "{h} 47% 11% / 0.07"),
    (
        "glass-shadow",
        "0 1px 2px hsl({h} 47% 11% / 0.08), 0 12px 32px hsl({h} 47% 11% / 0.12), \
         0 32px 80px hsl({h} 47% 11% / 0.14)",
    ),
];

/// Dark color and glass tokens from `createThemeFromHue` and `createGlassThemeTokens`, in their
/// insertion order. `{h}` stands for the brand hue and `{a}` for the accent hue. `brand` only holds
/// its place here: [`fit_brand_text`] fills it from [`DARK_BRAND_TEXT`].
const DARK_HUE_TOKENS: &[(&str, &str)] = &[
    ("accent", "{a} 70% 48%"),
    ("brand", ""),
    ("brand-soft", "{h} 80% 16%"),
    ("brand-solid", "{h} 88% 46%"),
    ("on-brand", "0 0% 100%"),
    ("canvas", "{h} 24% 8%"),
    ("danger", "0 84% 65%"),
    ("ink", "{h} 20% 96%"),
    ("ink-muted", "{h} 10% 62%"),
    ("ink-soft", "{h} 14% 77%"),
    ("line", "{h} 14% 26%"),
    ("on-danger", "{h} 24% 8%"),
    ("success", "142 69% 45%"),
    ("surface", "{h} 18% 11%"),
    ("surface-muted", "{h} 16% 15%"),
    ("surface-strong", "{h} 14% 22%"),
    ("warning", "38 92% 55%"),
    ("glass-bg", "{h} 20% 13% / 0.78"),
    ("glass-bg-strong", "{h} 20% 13% / 0.9"),
    ("glass-bg-subtle", "{h} 20% 13% / 0.64"),
    ("glass-blur", "22px"),
    ("glass-border", "{h} 30% 92% / 0.24"),
    ("glass-brightness", "1"),
    ("glass-edge", "{h} 40% 98% / 0.24"),
    ("glass-edge-soft", "{h} 40% 98% / 0.08"),
    ("glass-highlight", "{h} 30% 96% / 0.1"),
    ("glass-refraction", "{h} 91% 56% / 0.1"),
    ("glass-saturate", "1.7"),
    ("glass-shade", "{h} 40% 3% / 0.3"),
    (
        "glass-shadow",
        "0 1px 2px hsl(0 0% 0% / 0.3), 0 16px 40px hsl(0 0% 0% / 0.34), \
         0 40px 96px hsl(0 0% 0% / 0.38)",
    ),
];

/// Where `createThemeFromHue` starts the `brand` text color and which way its lightness moves.
///
/// The hue is the brand hue and the saturation stays fixed; lightness steps by `step` from
/// `lightness` until `brand` reaches [`BRAND_TEXT_CONTRAST`] on every [`BRAND_TEXT_BACKGROUNDS`]
/// token, as `fitContrast` in `theme.ts` does.
#[derive(Clone, Copy, Debug)]
struct BrandTextSeed {
    saturation: u8,
    lightness: u8,
    step: i8,
}

/// The light `brand` seed: it darkens until it reads on the light backgrounds.
const LIGHT_BRAND_TEXT: BrandTextSeed = BrandTextSeed {
    saturation: 85,
    lightness: 53,
    step: -1,
};

/// The dark `brand` seed: it lightens until it reads on the dark backgrounds.
const DARK_BRAND_TEXT: BrandTextSeed = BrandTextSeed {
    saturation: 88,
    lightness: 60,
    step: 1,
};

/// The tokens `brand` sits on as link and pressed-state text.
const BRAND_TEXT_BACKGROUNDS: [&str; 4] = ["canvas", "surface", "surface-muted", "brand-soft"];

/// WCAG AA for normal text.
const BRAND_TEXT_CONTRAST: f64 = 4.5;

/// Lumen sizes are authored in px and exported in rem at 16px per rem.
const fn px_to_rem(px: f64) -> f64 {
    px / 16.0
}

/// Radii from `lumenRadii` md, lg, and sm in `foundations.generated.ts`, converted as `lumenRadius`
/// in `tokens.ts` does. Listed in `lumenRadiusTokens` insertion order.
const RADIUS_REM: [(&str, f64); 3] = [
    ("ui-radius", px_to_rem(12.0)),
    ("ui-radius-lg", px_to_rem(16.0)),
    ("ui-radius-sm", px_to_rem(8.0)),
];

/// Light shadows from `createShadowTokens` in `theme.ts`. `{h}` stands for the brand hue.
const LIGHT_SHADOW_TOKENS: [(&str, &str); 3] = [
    ("ui-shadow-lg", "0 24px 64px hsl({h} 47% 11% / 0.14)"),
    ("ui-shadow-md", "0 8px 24px hsl({h} 47% 11% / 0.08)"),
    ("ui-shadow-sm", "0 1px 2px hsl({h} 47% 11% / 0.06)"),
];

/// Dark shadows from `createShadowTokens` in `theme.ts`.
const DARK_SHADOW_TOKENS: [(&str, &str); 3] = [
    ("ui-shadow-lg", "0 28px 80px hsl(0 0% 0% / 0.36)"),
    ("ui-shadow-md", "0 12px 32px hsl(0 0% 0% / 0.24)"),
    ("ui-shadow-sm", "0 1px 2px hsl(0 0% 0% / 0.18)"),
];

/// `lumenFont` from `tokens.ts`, built from `lumenFontFamilies.sans` in `foundations.generated.ts`.
const DEFAULT_FONT: &str = "\"Lumen Inter\", \"Inter\", ui-sans-serif, system-ui, sans-serif";

/// Motion tokens from `lumenMotionTokens` in `theme.ts`, in insertion order.
const MOTION_TOKENS: [(&str, &str); 9] = [
    ("ui-duration", "160ms"),
    ("ui-duration-entrance", "700ms"),
    ("ui-duration-fast", "120ms"),
    ("ui-duration-scene", "1000ms"),
    ("ui-duration-slow", "300ms"),
    ("ui-ease", "cubic-bezier(0.32, 0.72, 0, 1)"),
    ("ui-ease-accelerate", "cubic-bezier(0.4, 0, 1, 1)"),
    ("ui-ease-emphasized", "cubic-bezier(0.22, 1, 0.36, 1)"),
    ("ui-ease-in-out", "cubic-bezier(0.76, 0, 0.24, 1)"),
];

/// Spacing from `lumenSpacing` in `foundations.generated.ts`, converted as `createStructureTokens`
/// in `theme.ts` does.
const SPACE_REM: [(&str, f64); 10] = [
    ("ui-space-zero", px_to_rem(0.0)),
    ("ui-space-xs", px_to_rem(4.0)),
    ("ui-space-sm", px_to_rem(8.0)),
    ("ui-space-md", px_to_rem(12.0)),
    ("ui-space-lg", px_to_rem(16.0)),
    ("ui-space-xl", px_to_rem(24.0)),
    ("ui-space-2xl", px_to_rem(32.0)),
    ("ui-space-3xl", px_to_rem(48.0)),
    ("ui-space-4xl", px_to_rem(64.0)),
    ("ui-space-5xl", px_to_rem(96.0)),
];

/// Shadow token names that a flat elevation clears (`lumenShadowTokenNames`).
const SHADOW_TOKEN_NAMES: [&str; 3] = ["ui-shadow-sm", "ui-shadow-md", "ui-shadow-lg"];

/// Black: the fallback foreground in `scoreThemeContrast` and the dark ink suggestion.
const DEFAULT_FOREGROUND: &str = "0 0% 0%";
/// White: the fallback background in `scoreThemeContrast` and the light ink suggestion.
const DEFAULT_BACKGROUND: &str = "0 0% 100%";

/// How `ThemeBuilder` picks colors (`LumenThemeBuilderMode`).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ThemeBuilderMode {
    /// Colors derive from the brand and accent hues.
    #[default]
    Generated,
    /// The primary and secondary hex colors replace the brand and accent colors.
    Manual,
}

impl ThemeBuilderMode {
    /// Reads a mode the way `coerceThemeBuilderMode` does: `"manual"` or else generated.
    pub fn coerce(value: &str) -> Self {
        if value == "manual" {
            Self::Manual
        } else {
            Self::Generated
        }
    }

    /// The mode name used by the JavaScript model.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Generated => "generated",
            Self::Manual => "manual",
        }
    }
}

/// The color scheme a theme targets (`LumenThemeBuilderScheme`).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ThemeBuilderScheme {
    /// Light surfaces with dark ink.
    #[default]
    Light,
    /// Dark surfaces with light ink.
    Dark,
}

impl ThemeBuilderScheme {
    /// Reads a scheme the way `coerceThemeBuilderScheme` does: `"dark"` or else light.
    pub fn coerce(value: &str) -> Self {
        if value == "dark" {
            Self::Dark
        } else {
            Self::Light
        }
    }

    /// The scheme name, as written in the exported `color-scheme` declaration.
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Light => "light",
            Self::Dark => "dark",
        }
    }
}

/// Inputs for [`create_theme_builder_tokens`] (`LumenThemeBuilderOptions` without presets).
///
/// Missing or invalid numbers fall back to the defaults, as in JavaScript. Use
/// [`parse_theme_builder_number`] to read numbers from text inputs.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct ThemeBuilderOptions {
    /// Brand hue in degrees; rounded and wrapped into `0..360`. Defaults to 0.
    pub hue: Option<f64>,
    /// Accent hue in degrees. Defaults to `hue` plus 150, even when a manual primary color sets
    /// the brand hue.
    pub accent_hue: Option<f64>,
    /// Generated or manual colors.
    pub mode: ThemeBuilderMode,
    /// Light or dark tokens.
    pub scheme: ThemeBuilderScheme,
    /// Manual brand color as `#rgb` or `#rrggbb`; used only in manual mode.
    pub primary_color: Option<String>,
    /// Manual accent color as `#rgb` or `#rrggbb`; used only in manual mode.
    pub secondary_color: Option<String>,
    /// `"sans"`, `"serif"`, or `"mono"`; any other value keeps the Lumen font.
    pub font_family: Option<String>,
    /// `"flat"` removes the shadows; any other value keeps them.
    pub elevation: Option<String>,
    /// Multiplier for the radius tokens; must be finite and not negative. Defaults to 1.
    pub radius_scale: Option<f64>,
    /// Multiplier for the spacing tokens; must be finite and not negative. Defaults to 1.
    pub spacing_scale: Option<f64>,
    /// Border width in px; must be finite and not negative. Defaults to 1.
    pub border_width: Option<f64>,
}

/// Theme tokens as ordered `(name, value)` pairs, like a JavaScript object of strings.
///
/// Setting an existing name keeps its position; a new name goes last.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ThemeBuilderTokens {
    entries: Vec<(String, String)>,
}

/// Borrowed `(name, value)` pairs of [`ThemeBuilderTokens`], in insertion order.
type ThemeBuilderTokenPairs<'a> = std::iter::Map<
    std::slice::Iter<'a, (String, String)>,
    fn(&'a (String, String)) -> (&'a str, &'a str),
>;

fn borrow_token_pair(entry: &(String, String)) -> (&str, &str) {
    (entry.0.as_str(), entry.1.as_str())
}

impl ThemeBuilderTokens {
    /// Resolve literal, opaque HSL triples only. Native SVG cannot read the CSS cascade,
    /// and unknown values must leave the matching generated preset color intact.
    pub(crate) fn svg_colors(&self) -> std::collections::BTreeMap<String, [f64; 3]> {
        self.iter()
            .filter_map(|(role, value)| {
                if value.len() > 64 || role.len() > 64 {
                    return None;
                }
                let mut components = value.split_ascii_whitespace();
                let hue = components.next()?.parse::<f64>().ok()?;
                let saturation = components.next()?.strip_suffix('%')?.parse::<f64>().ok()?;
                let lightness = components.next()?.strip_suffix('%')?.parse::<f64>().ok()?;
                if !hue.is_finite()
                    || !(0.0..=100.0).contains(&saturation)
                    || !(0.0..=100.0).contains(&lightness)
                    || components.next().is_some()
                {
                    return None;
                }
                Some((role.to_owned(), hsl_to_rgb(value)))
            })
            .collect()
    }

    /// Creates an empty token set.
    pub const fn new() -> Self {
        Self {
            entries: Vec::new(),
        }
    }

    /// Returns the value of `name`, if set.
    pub fn get(&self, name: &str) -> Option<&str> {
        self.entries
            .iter()
            .find(|(entry_name, _)| entry_name == name)
            .map(|(_, value)| value.as_str())
    }

    /// Sets `name` to `value`, keeping the position of an existing name.
    pub fn set(&mut self, name: &str, value: impl Into<String>) {
        let value = value.into();

        match self
            .entries
            .iter_mut()
            .find(|(entry_name, _)| entry_name == name)
        {
            Some(entry) => entry.1 = value,
            None => self.entries.push((name.to_owned(), value)),
        }
    }

    /// The number of tokens.
    pub fn len(&self) -> usize {
        self.entries.len()
    }

    /// Whether no token is set.
    pub fn is_empty(&self) -> bool {
        self.entries.is_empty()
    }

    /// Iterates over `(name, value)` pairs in insertion order.
    pub fn iter(&self) -> impl ExactSizeIterator<Item = (&str, &str)> {
        self.into_iter()
    }
}

impl<'a> IntoIterator for &'a ThemeBuilderTokens {
    type Item = (&'a str, &'a str);
    type IntoIter = ThemeBuilderTokenPairs<'a>;

    fn into_iter(self) -> Self::IntoIter {
        self.entries
            .iter()
            .map(borrow_token_pair as fn(&'a (String, String)) -> (&'a str, &'a str))
    }
}

impl<N: Into<String>, V: Into<String>> FromIterator<(N, V)> for ThemeBuilderTokens {
    fn from_iter<I: IntoIterator<Item = (N, V)>>(pairs: I) -> Self {
        let mut tokens = Self::new();

        for (name, value) in pairs {
            tokens.set(&name.into(), value);
        }

        tokens
    }
}

/// The output of [`create_theme_builder_tokens`] (`LumenThemeBuilderResult` without presets).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ThemeBuilderResult {
    /// The accent hue the tokens use, after manual colors.
    pub accent_hue: u16,
    /// The brand hue the tokens use, after manual colors.
    pub hue: u16,
    /// The color mode.
    pub mode: ThemeBuilderMode,
    /// The color scheme.
    pub scheme: ThemeBuilderScheme,
    /// The generated tokens.
    pub tokens: ThemeBuilderTokens,
}

/// A WCAG contrast score (`LumenContrastScore`).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ThemeBuilderContrastScore {
    /// Contrast ratio rounded to two decimals.
    pub ratio: f64,
    /// Whether the ratio reaches 4.5, the AA level for body text.
    pub wcag_aa: bool,
    /// Whether the ratio reaches 7, the AAA level for body text.
    pub wcag_aaa: bool,
}

/// A readable ink for a background (`LumenThemeContrastSuggestion`).
#[derive(Clone, Debug, PartialEq)]
pub struct ThemeBuilderContrastSuggestion {
    /// The background color, as given.
    pub background: String,
    /// Black or white, whichever contrasts more.
    pub foreground: String,
    /// Contrast ratio of the suggestion, rounded to two decimals.
    pub ratio: f64,
}

/// Builds `ThemeBuilder` tokens from options (`createThemeBuilderTokens` without presets).
///
/// Generated mode derives every color from the hues. Manual mode uses valid primary and
/// secondary hex colors for the brand and accent colors and their hues. The appearance options
/// then scale radii and spacing, set the border width, and change the font and shadows.
pub fn create_theme_builder_tokens(options: &ThemeBuilderOptions) -> ThemeBuilderResult {
    let hue = options
        .hue
        .map_or(0, |value| normalize_theme_builder_hue(value, 0));
    let default_accent_hue = (hue + 150) % 360;
    let accent_hue = options.accent_hue.map_or(default_accent_hue, |value| {
        normalize_theme_builder_hue(value, default_accent_hue)
    });
    let manual = options.mode == ThemeBuilderMode::Manual;
    let manual_color =
        |color: Option<&str>| color.filter(|_| manual).and_then(theme_builder_hex_to_hsl);
    let primary = manual_color(options.primary_color.as_deref());
    let secondary = manual_color(options.secondary_color.as_deref());
    let base_hue = primary
        .as_ref()
        .map_or(hue, |(primary_hue, _)| *primary_hue);
    let base_accent_hue = secondary
        .as_ref()
        .map_or(accent_hue, |(secondary_hue, _)| *secondary_hue);
    let mut tokens = tokens_for_hues(base_hue, base_accent_hue, options.scheme);

    if let Some((_, value)) = &primary {
        tokens.set("brand", value.as_str());
        tokens.set("brand-solid", value.as_str());
    }

    if let Some((_, value)) = secondary {
        tokens.set("accent", value);
    }

    customize_appearance(&mut tokens, options);

    ThemeBuilderResult {
        accent_hue: base_accent_hue,
        hue: base_hue,
        mode: options.mode,
        scheme: options.scheme,
        tokens,
    }
}

/// Derives a complete token set from a brand hue (`createThemeFromHue`).
///
/// Neutral surfaces pick up a faint tint of the hue, and the accent defaults to the hue plus
/// 150 degrees. Status colors stay fixed. A non-finite hue falls back to 0 and a non-finite
/// accent hue to the default, where JavaScript would print `NaN`.
pub fn theme_builder_tokens_from_hue(
    hue: f64,
    accent_hue: Option<f64>,
    scheme: ThemeBuilderScheme,
) -> ThemeBuilderTokens {
    let hue = normalize_hue(hue).unwrap_or(0);
    let default_accent_hue = (hue + 150) % 360;
    let accent_hue = accent_hue
        .and_then(normalize_hue)
        .unwrap_or(default_accent_hue);

    tokens_for_hues(hue, accent_hue, scheme)
}

/// Exports tokens as a `:root` CSS rule with a `color-scheme` declaration
/// (`exportThemeBuilderCss`).
pub fn export_theme_builder_css(tokens: &ThemeBuilderTokens, scheme: ThemeBuilderScheme) -> String {
    let css = export_theme_builder_selector_css(tokens, ":root");

    match css.find('\n') {
        Some(first_line_end) => {
            let (first_line, rest) = css.split_at(first_line_end + 1);

            format!("{first_line}  color-scheme: {};\n{rest}", scheme.as_str())
        }
        None => css,
    }
}

/// Exports tokens as one CSS rule for `selector` (`exportThemeCss`).
///
/// Declarations follow [`THEME_BUILDER_TOKEN_NAMES`]; unknown names and empty values are skipped.
pub fn export_theme_builder_selector_css(tokens: &ThemeBuilderTokens, selector: &str) -> String {
    let lines: Vec<String> = THEME_BUILDER_TOKEN_NAMES
        .iter()
        .filter_map(|name| {
            tokens
                .get(name)
                .filter(|value| !value.is_empty())
                .map(|value| format!("  --{name}: {value};"))
        })
        .collect();

    format!("{selector} {{\n{}\n}}", lines.join("\n"))
}

/// Rounds a hue to whole degrees and wraps it into `0..360` (`normalizeThemeBuilderHue`).
///
/// Halves round up, as `Math.round` does. Non-finite values return `fallback` unchanged.
pub fn normalize_theme_builder_hue(value: f64, fallback: u16) -> u16 {
    normalize_hue(value).unwrap_or(fallback)
}

/// Normalizes `#rgb` or `#rrggbb` to lowercase `#rrggbb` (`normalizeThemeBuilderHex`).
///
/// Surrounding whitespace and the `#` are optional. Returns `None` for anything else.
pub fn normalize_theme_builder_hex(value: &str) -> Option<String> {
    let trimmed = trim_js_whitespace(value);
    let hex = trimmed.strip_prefix('#').unwrap_or(trimmed);

    if !matches!(hex.len(), 3 | 6) || !hex.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }

    let mut normalized = String::with_capacity(7);

    normalized.push('#');

    for character in hex.chars().map(|character| character.to_ascii_lowercase()) {
        normalized.push(character);

        if hex.len() == 3 {
            normalized.push(character);
        }
    }

    Some(normalized)
}

/// Converts a hex color to its hue and an HSL token value such as `"217 91% 60%"`
/// (`themeBuilderHexToHsl`). Returns `None` when the color isn't valid hex.
pub fn theme_builder_hex_to_hsl(value: &str) -> Option<(u16, String)> {
    let normalized = normalize_theme_builder_hex(value)?;
    let channel = |start: usize| {
        normalized
            .get(start..start + 2)
            .and_then(|pair| u8::from_str_radix(pair, 16).ok())
    };
    let (red_level, green_level, blue_level) = (channel(1)?, channel(3)?, channel(5)?);
    let red = f64::from(red_level) / 255.0;
    let green = f64::from(green_level) / 255.0;
    let blue = f64::from(blue_level) / 255.0;
    // Dividing by 255 keeps the order of the channels, so comparing the integer levels matches
    // the JavaScript comparisons of the divided values exactly.
    let max_level = red_level.max(green_level).max(blue_level);
    let min_level = red_level.min(green_level).min(blue_level);
    let max = f64::from(max_level) / 255.0;
    let min = f64::from(min_level) / 255.0;
    // For values in 0..=1, `midpoint` computes exactly `(max + min) / 2`.
    let lightness = f64::midpoint(max, min);
    let delta = max - min;
    let (hue, saturation) = if max_level == min_level {
        (0.0, 0.0)
    } else {
        let saturation = delta / (1.0 - (2.0 * lightness - 1.0).abs());
        let hue = if max_level == red_level {
            60.0 * (((green - blue) / delta) % 6.0)
        } else if max_level == green_level {
            60.0 * ((blue - red) / delta + 2.0)
        } else {
            60.0 * ((red - green) / delta + 4.0)
        };

        (hue, saturation)
    };
    let hue = normalize_theme_builder_hue(hue, 0);

    Some((
        hue,
        format!(
            "{hue} {}% {}%",
            js_number(js_round(saturation * 100.0)),
            js_number(js_round(lightness * 100.0))
        ),
    ))
}

/// Reads a number from text the way JavaScript's `Number()` does, for option fields.
///
/// Returns `None` for blank text, which the builder treats as missing, and for text that isn't
/// a number. Decimal, exponent, `Infinity`, and `0x`, `0o`, and `0b` forms are accepted.
pub fn parse_theme_builder_number(value: &str) -> Option<f64> {
    if trim_js_whitespace(value).is_empty() {
        return None;
    }

    let number = js_string_to_number(value);

    (!number.is_nan()).then_some(number)
}

/// The WCAG contrast ratio of two HSL token values, rounded to two decimals
/// (`getContrastRatio`).
///
/// Values are read like `"220 14% 96%"`; an alpha after `/` is ignored and unreadable parts
/// count as 0.
pub fn theme_builder_contrast_ratio(foreground: &str, background: &str) -> f64 {
    round_like_to_fixed_two(unrounded_contrast_ratio(foreground, background))
}

/// Scores the contrast of two tokens (`scoreThemeContrast`), such as `"ink"` on `"canvas"`.
///
/// A missing foreground counts as black and a missing background as white.
pub fn score_theme_builder_contrast(
    tokens: &ThemeBuilderTokens,
    foreground: &str,
    background: &str,
) -> ThemeBuilderContrastScore {
    let ratio = theme_builder_contrast_ratio(
        tokens.get(foreground).unwrap_or(DEFAULT_FOREGROUND),
        tokens.get(background).unwrap_or(DEFAULT_BACKGROUND),
    );

    ThemeBuilderContrastScore {
        ratio,
        wcag_aa: ratio >= 4.5,
        wcag_aaa: ratio >= 7.0,
    }
}

/// Picks black or white ink for a background, preferring black on ties (`suggestReadableInk`).
pub fn suggest_theme_builder_readable_ink(background: &str) -> ThemeBuilderContrastSuggestion {
    let dark_ratio = theme_builder_contrast_ratio(DEFAULT_FOREGROUND, background);
    let light_ratio = theme_builder_contrast_ratio(DEFAULT_BACKGROUND, background);
    let (foreground, ratio) = if dark_ratio >= light_ratio {
        (DEFAULT_FOREGROUND, dark_ratio)
    } else {
        (DEFAULT_BACKGROUND, light_ratio)
    };

    ThemeBuilderContrastSuggestion {
        background: background.to_owned(),
        foreground: foreground.to_owned(),
        ratio,
    }
}

/// Returns a copy of the tokens whose `foreground` token reaches WCAG AA on `background`
/// (`tuneThemeContrast`).
///
/// Tokens that already pass are returned unchanged; otherwise the foreground becomes black or
/// white, whichever contrasts more.
pub fn tune_theme_builder_contrast(
    tokens: &ThemeBuilderTokens,
    foreground: &str,
    background: &str,
) -> ThemeBuilderTokens {
    let mut tuned = tokens.clone();

    if !score_theme_builder_contrast(tokens, foreground, background).wcag_aa {
        let suggestion = suggest_theme_builder_readable_ink(
            tokens.get(background).unwrap_or(DEFAULT_BACKGROUND),
        );

        tuned.set(foreground, suggestion.foreground);
    }

    tuned
}

/// Builds the `createThemeFromHue` tokens for normalized hues, in JavaScript insertion order.
fn tokens_for_hues(hue: u16, accent_hue: u16, scheme: ThemeBuilderScheme) -> ThemeBuilderTokens {
    let hue = hue.to_string();
    let accent_hue = accent_hue.to_string();
    let fill = |template: &str| template.replace("{h}", &hue).replace("{a}", &accent_hue);
    let (hue_tokens, brand_text, shadow_tokens) = match scheme {
        ThemeBuilderScheme::Light => (LIGHT_HUE_TOKENS, LIGHT_BRAND_TEXT, &LIGHT_SHADOW_TOKENS),
        ThemeBuilderScheme::Dark => (DARK_HUE_TOKENS, DARK_BRAND_TEXT, &DARK_SHADOW_TOKENS),
    };
    let mut tokens = ThemeBuilderTokens {
        entries: Vec::with_capacity(THEME_BUILDER_TOKEN_NAMES.len()),
    };

    for (name, template) in hue_tokens {
        tokens.set(name, fill(template));
    }

    let brand = fit_brand_text(&hue, brand_text, &tokens);

    tokens.set("brand", brand);

    for (name, rem) in RADIUS_REM {
        tokens.set(name, rem_value(rem));
    }

    for (name, template) in shadow_tokens {
        tokens.set(name, fill(template));
    }

    tokens.set("ui-font", DEFAULT_FONT);

    for (name, value) in MOTION_TOKENS {
        tokens.set(name, value);
    }

    tokens.set("ui-border-width", "1px");

    for (name, rem) in SPACE_REM {
        tokens.set(name, rem_value(rem));
    }

    tokens
}

/// The `brand` text color for a hue (`fitBrandText` in `theme.ts`): the first lightness from the
/// seed whose unrounded ratio reaches [`BRAND_TEXT_CONTRAST`] on every [`BRAND_TEXT_BACKGROUNDS`]
/// token, or 0% or 100% when none does.
fn fit_brand_text(hue: &str, seed: BrandTextSeed, tokens: &ThemeBuilderTokens) -> String {
    let saturation = seed.saturation;
    let mut lightness = seed.lightness;

    loop {
        let candidate = format!("{hue} {saturation}% {lightness}%");
        let readable = BRAND_TEXT_BACKGROUNDS.iter().all(|name| {
            unrounded_contrast_ratio(&candidate, tokens.get(name).unwrap_or_default())
                >= BRAND_TEXT_CONTRAST
        });

        match lightness.checked_add_signed(seed.step) {
            Some(next) if !readable && next <= 100 => lightness = next,
            _ => return candidate,
        }
    }
}

/// Applies the appearance options (`customizeAppearance` in `theme-builder.ts`).
fn customize_appearance(tokens: &mut ThemeBuilderTokens, options: &ThemeBuilderOptions) {
    scale_dimensions(tokens, &RADIUS_REM, options.radius_scale);
    scale_dimensions(tokens, &SPACE_REM, options.spacing_scale);
    tokens.set(
        "ui-border-width",
        format!(
            "{}px",
            js_number(appearance_number(options.border_width, 1.0))
        ),
    );

    let font = match options.font_family.as_deref() {
        Some("sans") => Some("ui-sans-serif, system-ui, sans-serif"),
        Some("serif") => Some("ui-serif, Georgia, serif"),
        Some("mono") => Some("ui-monospace, monospace"),
        _ => None,
    };

    if let Some(font) = font {
        tokens.set("ui-font", font);
    }

    if options.elevation.as_deref() == Some("flat") {
        for name in SHADOW_TOKEN_NAMES {
            tokens.set(name, "none");
        }
    }
}

/// Scales rem dimensions (`scaleAppearanceDimensions`), keeping scale 1 when any product
/// overflows.
///
/// The JavaScript reads each value back with `parseFloat`; when this runs the tokens always hold
/// the base values, so the constants are used directly.
fn scale_dimensions(
    tokens: &mut ThemeBuilderTokens,
    dimensions: &[(&str, f64)],
    requested: Option<f64>,
) {
    let scale = appearance_number(requested, 1.0);
    let safe_scale = if dimensions
        .iter()
        .all(|(_, base)| (base * scale).is_finite())
    {
        scale
    } else {
        1.0
    };

    for (name, base) in dimensions {
        tokens.set(name, rem_value(base * safe_scale));
    }
}

/// A finite, non-negative appearance number, or `fallback` (`appearanceNumber`).
fn appearance_number(value: Option<f64>, fallback: f64) -> f64 {
    value
        .filter(|number| number.is_finite() && *number >= 0.0)
        .unwrap_or(fallback)
}

fn rem_value(value: f64) -> String {
    format!("{}rem", js_number(value))
}

/// `((Math.round(hue) % 360) + 360) % 360` as a whole degree, or `None` when not finite.
fn normalize_hue(value: f64) -> Option<u16> {
    if !value.is_finite() {
        return None;
    }

    whole_number_to_u16(((js_round(value) % 360.0) + 360.0) % 360.0)
}

/// Converts a whole number in the `u16` range without an `as` cast, which would saturate
/// silently. std has no checked float-to-integer conversion, so this searches the range.
fn whole_number_to_u16(value: f64) -> Option<u16> {
    if !(0.0..=f64::from(u16::MAX)).contains(&value) || value.fract() != 0.0 {
        return None;
    }

    let (mut low, mut high) = (0_u16, u16::MAX);

    while low < high {
        let middle = low + (high - low) / 2;

        if f64::from(middle) < value {
            low = middle + 1;
        } else {
            high = middle;
        }
    }

    Some(low)
}

/// JavaScript `Math.round`: halves round toward positive infinity and the sign of zero is kept.
fn js_round(value: f64) -> f64 {
    if !value.is_finite() {
        return value;
    }

    let floor = value.floor();
    let rounded = if value - floor >= 0.5 {
        floor + 1.0
    } else {
        floor
    };

    if rounded == 0.0 && value.is_sign_negative() {
        -0.0
    } else {
        rounded
    }
}

/// `Number(value.toFixed(2))` for a non-negative value below `2^52 / 100`.
///
/// `toFixed` rounds the exact binary value half up. `mul_add` recovers the rounding error of
/// `value * 100`, so ties are judged on the exact product.
fn round_like_to_fixed_two(value: f64) -> f64 {
    let scaled = value * 100.0;
    let error = value.mul_add(100.0, -scaled);
    let floor = scaled.floor();
    let rounded = if scaled - floor - 0.5 >= -error {
        floor + 1.0
    } else {
        floor
    };

    rounded / 100.0
}

/// Formats a number the way JavaScript's `String(number)` does.
fn js_number(value: f64) -> String {
    if value.is_nan() {
        return "NaN".to_owned();
    }

    if value.is_infinite() {
        let text = if value > 0.0 { "Infinity" } else { "-Infinity" };

        return text.to_owned();
    }

    if value == 0.0 {
        return "0".to_owned();
    }

    // `{:e}` prints the shortest digits that round-trip, the same digits JavaScript picks.
    let scientific = format!("{:e}", value.abs());
    let (mantissa, exponent) = scientific
        .split_once('e')
        .unwrap_or((scientific.as_str(), "0"));
    let digits: String = mantissa.chars().filter(char::is_ascii_digit).collect();
    let digit_count = i32::try_from(digits.len()).unwrap_or(i32::MAX);
    // `point` is the position of the decimal point relative to the first digit.
    let point = exponent.parse::<i32>().unwrap_or(0) + 1;
    let zeros = |count: i32| "0".repeat(usize::try_from(count).unwrap_or(0));
    let body = if digit_count <= point && point <= 21 {
        format!("{digits}{}", zeros(point - digit_count))
    } else if (1..=21).contains(&point) {
        let split = usize::try_from(point).unwrap_or(0);
        let (whole, fraction) = digits
            .split_at_checked(split)
            .unwrap_or((digits.as_str(), ""));

        format!("{whole}.{fraction}")
    } else if (-5..=0).contains(&point) {
        format!("0.{}{digits}", zeros(-point))
    } else {
        let (first, rest) = digits.split_at_checked(1).unwrap_or((digits.as_str(), ""));
        let exponent_sign = if point > 0 { '+' } else { '-' };
        let magnitude = (point - 1).abs();

        if rest.is_empty() {
            format!("{first}e{exponent_sign}{magnitude}")
        } else {
            format!("{first}.{rest}e{exponent_sign}{magnitude}")
        }
    };
    let sign = if value < 0.0 { "-" } else { "" };

    format!("{sign}{body}")
}

/// JavaScript `WhiteSpace` and `LineTerminator`, the set `trim()` and `\s` use.
fn is_js_whitespace(character: char) -> bool {
    matches!(
        character,
        '\u{9}'..='\u{d}'
            | ' '
            | '\u{a0}'
            | '\u{1680}'
            | '\u{2000}'..='\u{200a}'
            | '\u{2028}'
            | '\u{2029}'
            | '\u{202f}'
            | '\u{205f}'
            | '\u{3000}'
            | '\u{feff}'
    )
}

fn trim_js_whitespace(value: &str) -> &str {
    value.trim_matches(is_js_whitespace)
}

/// JavaScript `text.split(/\s+/)`: whitespace runs separate pieces, and leading or trailing
/// whitespace yields one empty piece at that end.
fn split_js_whitespace(text: &str) -> impl Iterator<Item = &str> {
    let leading = (text.is_empty() || text.starts_with(is_js_whitespace)).then_some("");
    let trailing = text.ends_with(is_js_whitespace).then_some("");

    leading
        .into_iter()
        .chain(
            text.split(is_js_whitespace)
                .filter(|piece| !piece.is_empty()),
        )
        .chain(trailing)
}

/// JavaScript `Number(text)`: `NaN` for text that isn't a number, 0 for blank text.
fn js_string_to_number(text: &str) -> f64 {
    let trimmed = trim_js_whitespace(text);

    if trimmed.is_empty() {
        return 0.0;
    }

    if let Some(number) = non_decimal_integer(trimmed) {
        return number;
    }

    let unsigned = trimmed.strip_prefix(['+', '-']).unwrap_or(trimmed);

    if unsigned == "Infinity" {
        return if trimmed.starts_with('-') {
            f64::NEG_INFINITY
        } else {
            f64::INFINITY
        };
    }

    if !is_js_decimal_literal(unsigned) {
        return f64::NAN;
    }

    // Rust's float grammar accepts every JavaScript decimal literal and rounds correctly too.
    trimmed.parse().unwrap_or(f64::NAN)
}

/// `0x`, `0o`, and `0b` literals without a sign. Returns `Some(NaN)` for a prefix without valid
/// digits and `None` for text without such a prefix.
///
/// Digits accumulate in `f64`, which is exact up to `2^53`.
fn non_decimal_integer(text: &str) -> Option<f64> {
    let mut characters = text.chars();
    let radix = match (characters.next(), characters.next()) {
        (Some('0'), Some('x' | 'X')) => 16,
        (Some('0'), Some('o' | 'O')) => 8,
        (Some('0'), Some('b' | 'B')) => 2,
        _ => return None,
    };
    let digits = characters.as_str();

    if digits.is_empty() {
        return Some(f64::NAN);
    }

    let mut number = 0.0;

    for character in digits.chars() {
        let Some(digit) = character.to_digit(radix) else {
            return Some(f64::NAN);
        };

        number = number * f64::from(radix) + f64::from(digit);
    }

    Some(number)
}

/// Checks an unsigned JavaScript `StrUnsignedDecimalLiteral` without `Infinity`: digits with an
/// optional fraction and exponent, such as `12`, `1.5`, `.5`, `5.`, or `1e-3`.
fn is_js_decimal_literal(text: &str) -> bool {
    let bytes = text.as_bytes();
    let digits_from = |start: usize| {
        bytes.get(start..).map_or(0, |rest| {
            rest.iter().take_while(|byte| byte.is_ascii_digit()).count()
        })
    };
    let integer_digits = digits_from(0);
    let mut index = integer_digits;
    let mut fraction_digits = 0;

    if bytes.get(index) == Some(&b'.') {
        fraction_digits = digits_from(index + 1);
        index += 1 + fraction_digits;
    }

    if integer_digits == 0 && fraction_digits == 0 {
        return false;
    }

    if matches!(bytes.get(index), Some(b'e' | b'E')) {
        index += 1;

        if matches!(bytes.get(index), Some(b'+' | b'-')) {
            index += 1;
        }

        let exponent_digits = digits_from(index);

        if exponent_digits == 0 {
            return false;
        }

        index += exponent_digits;
    }

    index == bytes.len()
}

/// Reads an HSL token value into rounded RGB channels (`hslToRgb` in `theme.ts`).
fn hsl_to_rgb(value: &str) -> [f64; 3] {
    let color_part = trim_js_whitespace(value.split('/').next().unwrap_or_default());
    let without_percent = color_part.replace('%', "");
    let mut parts = split_js_whitespace(&without_percent).map(js_string_to_number);
    let raw_hue = parts.next().unwrap_or(0.0);
    let raw_saturation = parts.next().unwrap_or(0.0);
    let raw_lightness = parts.next().unwrap_or(0.0);
    let hue = if raw_hue.is_finite() {
        ((raw_hue % 360.0) + 360.0) % 360.0
    } else {
        0.0
    };
    let saturation = clamp_percentage(raw_saturation) / 100.0;
    let lightness = clamp_percentage(raw_lightness) / 100.0;
    let chroma = (1.0 - (2.0 * lightness - 1.0).abs()) * saturation;
    let secondary = chroma * (1.0 - (((hue / 60.0) % 2.0) - 1.0).abs());
    let offset = lightness - chroma / 2.0;
    let (red, green, blue) = if hue < 60.0 {
        (chroma, secondary, 0.0)
    } else if hue < 120.0 {
        (secondary, chroma, 0.0)
    } else if hue < 180.0 {
        (0.0, chroma, secondary)
    } else if hue < 240.0 {
        (0.0, secondary, chroma)
    } else if hue < 300.0 {
        (secondary, 0.0, chroma)
    } else {
        (chroma, 0.0, secondary)
    };

    [red, green, blue].map(|channel| js_round((channel + offset) * 255.0))
}

/// `clampHslPercentage`: a finite value clamped to `0..=100`, or 0.
fn clamp_percentage(value: f64) -> f64 {
    if value.is_finite() {
        value.clamp(0.0, 100.0)
    } else {
        0.0
    }
}

/// The WCAG contrast ratio before [`theme_builder_contrast_ratio`] rounds it, as axe compares it
/// (`getUnroundedContrastRatio`).
fn unrounded_contrast_ratio(foreground: &str, background: &str) -> f64 {
    let foreground_luminance = relative_luminance(hsl_to_rgb(foreground));
    let background_luminance = relative_luminance(hsl_to_rgb(background));
    let lighter = foreground_luminance.max(background_luminance);
    let darker = foreground_luminance.min(background_luminance);

    (lighter + 0.05) / (darker + 0.05)
}

/// WCAG relative luminance of RGB channels in `0..=255` (`getRelativeLuminance`).
fn relative_luminance(channels: [f64; 3]) -> f64 {
    let [red, green, blue] = channels.map(|channel| {
        let value = channel / 255.0;

        if value <= 0.039_28 {
            value / 12.92
        } else {
            ((value + 0.055) / 1.055).powf(2.4)
        }
    });

    0.2126 * red + 0.7152 * green + 0.0722 * blue
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{Duration, Instant};

    // Expected values below were printed by the built `@santi020k/lumen-core` JavaScript.

    // `exportThemeBuilderCss` output. Default options: light scheme, hue 0.
    const DEFAULT_LIGHT_CSS: &str = r#":root {
  color-scheme: light;
  --canvas: 0 20% 99%;
  --surface: 0 20% 100%;
  --surface-muted: 0 16% 96%;
  --surface-strong: 0 14% 91%;
  --line: 0 14% 86%;
  --ink: 0 40% 11%;
  --ink-soft: 0 14% 32%;
  --ink-muted: 0 10% 48%;
  --brand: 0 85% 46%;
  --brand-solid: 0 85% 45%;
  --brand-soft: 0 90% 96%;
  --on-brand: 0 0% 100%;
  --accent: 150 70% 40%;
  --success: 142 71% 36%;
  --warning: 38 92% 50%;
  --danger: 0 84% 60%;
  --on-danger: 0 0% 0%;
  --glass-bg: 0 0% 100% / 0.55;
  --glass-bg-subtle: 0 0% 100% / 0.38;
  --glass-bg-strong: 0 0% 100% / 0.72;
  --glass-border: 0 30% 100% / 0.55;
  --glass-highlight: 0 0% 100% / 0.85;
  --glass-blur: 22px;
  --glass-saturate: 1.7;
  --glass-brightness: 1.05;
  --glass-edge: 0 0% 100% / 0.9;
  --glass-edge-soft: 0 0% 100% / 0.34;
  --glass-shade: 0 47% 11% / 0.07;
  --glass-refraction: 0 83% 53% / 0.08;
  --glass-shadow: 0 1px 2px hsl(0 47% 11% / 0.08), 0 12px 32px hsl(0 47% 11% / 0.12), 0 32px 80px hsl(0 47% 11% / 0.14);
  --ui-radius-sm: 0.5rem;
  --ui-radius: 0.75rem;
  --ui-radius-lg: 1rem;
  --ui-shadow-sm: 0 1px 2px hsl(0 47% 11% / 0.06);
  --ui-shadow-md: 0 8px 24px hsl(0 47% 11% / 0.08);
  --ui-shadow-lg: 0 24px 64px hsl(0 47% 11% / 0.14);
  --ui-font: "Lumen Inter", "Inter", ui-sans-serif, system-ui, sans-serif;
  --ui-duration-fast: 120ms;
  --ui-duration: 160ms;
  --ui-duration-slow: 300ms;
  --ui-duration-entrance: 700ms;
  --ui-duration-scene: 1000ms;
  --ui-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --ui-ease-emphasized: cubic-bezier(0.22, 1, 0.36, 1);
  --ui-ease-in-out: cubic-bezier(0.76, 0, 0.24, 1);
  --ui-ease-accelerate: cubic-bezier(0.4, 0, 1, 1);
  --ui-border-width: 1px;
  --ui-space-zero: 0rem;
  --ui-space-xs: 0.25rem;
  --ui-space-sm: 0.5rem;
  --ui-space-md: 0.75rem;
  --ui-space-lg: 1rem;
  --ui-space-xl: 1.5rem;
  --ui-space-2xl: 2rem;
  --ui-space-3xl: 3rem;
  --ui-space-4xl: 4rem;
  --ui-space-5xl: 6rem;
}"#;

    // `exportThemeBuilderCss` output. Generated dark scheme at hue 221.
    const DARK_221_CSS: &str = r#":root {
  color-scheme: dark;
  --canvas: 221 24% 8%;
  --surface: 221 18% 11%;
  --surface-muted: 221 16% 15%;
  --surface-strong: 221 14% 22%;
  --line: 221 14% 26%;
  --ink: 221 20% 96%;
  --ink-soft: 221 14% 77%;
  --ink-muted: 221 10% 62%;
  --brand: 221 88% 65%;
  --brand-solid: 221 88% 46%;
  --brand-soft: 221 80% 16%;
  --on-brand: 0 0% 100%;
  --accent: 11 70% 48%;
  --success: 142 69% 45%;
  --warning: 38 92% 55%;
  --danger: 0 84% 65%;
  --on-danger: 221 24% 8%;
  --glass-bg: 221 20% 13% / 0.78;
  --glass-bg-subtle: 221 20% 13% / 0.64;
  --glass-bg-strong: 221 20% 13% / 0.9;
  --glass-border: 221 30% 92% / 0.24;
  --glass-highlight: 221 30% 96% / 0.1;
  --glass-blur: 22px;
  --glass-saturate: 1.7;
  --glass-brightness: 1;
  --glass-edge: 221 40% 98% / 0.24;
  --glass-edge-soft: 221 40% 98% / 0.08;
  --glass-shade: 221 40% 3% / 0.3;
  --glass-refraction: 221 91% 56% / 0.1;
  --glass-shadow: 0 1px 2px hsl(0 0% 0% / 0.3), 0 16px 40px hsl(0 0% 0% / 0.34), 0 40px 96px hsl(0 0% 0% / 0.38);
  --ui-radius-sm: 0.5rem;
  --ui-radius: 0.75rem;
  --ui-radius-lg: 1rem;
  --ui-shadow-sm: 0 1px 2px hsl(0 0% 0% / 0.18);
  --ui-shadow-md: 0 12px 32px hsl(0 0% 0% / 0.24);
  --ui-shadow-lg: 0 28px 80px hsl(0 0% 0% / 0.36);
  --ui-font: "Lumen Inter", "Inter", ui-sans-serif, system-ui, sans-serif;
  --ui-duration-fast: 120ms;
  --ui-duration: 160ms;
  --ui-duration-slow: 300ms;
  --ui-duration-entrance: 700ms;
  --ui-duration-scene: 1000ms;
  --ui-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --ui-ease-emphasized: cubic-bezier(0.22, 1, 0.36, 1);
  --ui-ease-in-out: cubic-bezier(0.76, 0, 0.24, 1);
  --ui-ease-accelerate: cubic-bezier(0.4, 0, 1, 1);
  --ui-border-width: 1px;
  --ui-space-zero: 0rem;
  --ui-space-xs: 0.25rem;
  --ui-space-sm: 0.5rem;
  --ui-space-md: 0.75rem;
  --ui-space-lg: 1rem;
  --ui-space-xl: 1.5rem;
  --ui-space-2xl: 2rem;
  --ui-space-3xl: 3rem;
  --ui-space-4xl: 4rem;
  --ui-space-5xl: 6rem;
}"#;

    // `exportThemeBuilderCss` output. Manual dark scheme with a 3-digit primary, a secondary,
    // and appearance changes.
    const MANUAL_DARK_CSS: &str = r":root {
  color-scheme: dark;
  --canvas: 210 24% 8%;
  --surface: 210 18% 11%;
  --surface-muted: 210 16% 15%;
  --surface-strong: 210 14% 22%;
  --line: 210 14% 26%;
  --ink: 210 20% 96%;
  --ink-soft: 210 14% 77%;
  --ink-muted: 210 10% 62%;
  --brand: 210 25% 73%;
  --brand-solid: 210 25% 73%;
  --brand-soft: 210 80% 16%;
  --on-brand: 0 0% 100%;
  --accent: 25 95% 53%;
  --success: 142 69% 45%;
  --warning: 38 92% 55%;
  --danger: 0 84% 65%;
  --on-danger: 210 24% 8%;
  --glass-bg: 210 20% 13% / 0.78;
  --glass-bg-subtle: 210 20% 13% / 0.64;
  --glass-bg-strong: 210 20% 13% / 0.9;
  --glass-border: 210 30% 92% / 0.24;
  --glass-highlight: 210 30% 96% / 0.1;
  --glass-blur: 22px;
  --glass-saturate: 1.7;
  --glass-brightness: 1;
  --glass-edge: 210 40% 98% / 0.24;
  --glass-edge-soft: 210 40% 98% / 0.08;
  --glass-shade: 210 40% 3% / 0.3;
  --glass-refraction: 210 91% 56% / 0.1;
  --glass-shadow: 0 1px 2px hsl(0 0% 0% / 0.3), 0 16px 40px hsl(0 0% 0% / 0.34), 0 40px 96px hsl(0 0% 0% / 0.38);
  --ui-radius-sm: 0.625rem;
  --ui-radius: 0.9375rem;
  --ui-radius-lg: 1.25rem;
  --ui-shadow-sm: none;
  --ui-shadow-md: none;
  --ui-shadow-lg: none;
  --ui-font: ui-serif, Georgia, serif;
  --ui-duration-fast: 120ms;
  --ui-duration: 160ms;
  --ui-duration-slow: 300ms;
  --ui-duration-entrance: 700ms;
  --ui-duration-scene: 1000ms;
  --ui-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --ui-ease-emphasized: cubic-bezier(0.22, 1, 0.36, 1);
  --ui-ease-in-out: cubic-bezier(0.76, 0, 0.24, 1);
  --ui-ease-accelerate: cubic-bezier(0.4, 0, 1, 1);
  --ui-border-width: 2px;
  --ui-space-zero: 0rem;
  --ui-space-xs: 0.125rem;
  --ui-space-sm: 0.25rem;
  --ui-space-md: 0.375rem;
  --ui-space-lg: 0.5rem;
  --ui-space-xl: 0.75rem;
  --ui-space-2xl: 1rem;
  --ui-space-3xl: 1.5rem;
  --ui-space-4xl: 2rem;
  --ui-space-5xl: 3rem;
}";

    // `exportThemeBuilderCss` output. Light scheme with a fractional hue, a negative accent
    // hue, and appearance changes.
    const LIGHT_CUSTOM_CSS: &str = r":root {
  color-scheme: light;
  --canvas: 124 20% 99%;
  --surface: 124 20% 100%;
  --surface-muted: 124 16% 96%;
  --surface-strong: 124 14% 91%;
  --line: 124 14% 86%;
  --ink: 124 40% 11%;
  --ink-soft: 124 14% 32%;
  --ink-muted: 124 10% 48%;
  --brand: 124 85% 27%;
  --brand-solid: 124 85% 45%;
  --brand-soft: 124 90% 96%;
  --on-brand: 0 0% 100%;
  --accent: 330 70% 40%;
  --success: 142 71% 36%;
  --warning: 38 92% 50%;
  --danger: 0 84% 60%;
  --on-danger: 0 0% 0%;
  --glass-bg: 0 0% 100% / 0.55;
  --glass-bg-subtle: 0 0% 100% / 0.38;
  --glass-bg-strong: 0 0% 100% / 0.72;
  --glass-border: 124 30% 100% / 0.55;
  --glass-highlight: 0 0% 100% / 0.85;
  --glass-blur: 22px;
  --glass-saturate: 1.7;
  --glass-brightness: 1.05;
  --glass-edge: 0 0% 100% / 0.9;
  --glass-edge-soft: 0 0% 100% / 0.34;
  --glass-shade: 124 47% 11% / 0.07;
  --glass-refraction: 124 83% 53% / 0.08;
  --glass-shadow: 0 1px 2px hsl(124 47% 11% / 0.08), 0 12px 32px hsl(124 47% 11% / 0.12), 0 32px 80px hsl(124 47% 11% / 0.14);
  --ui-radius-sm: 0rem;
  --ui-radius: 0rem;
  --ui-radius-lg: 0rem;
  --ui-shadow-sm: 0 1px 2px hsl(124 47% 11% / 0.06);
  --ui-shadow-md: 0 8px 24px hsl(124 47% 11% / 0.08);
  --ui-shadow-lg: 0 24px 64px hsl(124 47% 11% / 0.14);
  --ui-font: ui-monospace, monospace;
  --ui-duration-fast: 120ms;
  --ui-duration: 160ms;
  --ui-duration-slow: 300ms;
  --ui-duration-entrance: 700ms;
  --ui-duration-scene: 1000ms;
  --ui-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --ui-ease-emphasized: cubic-bezier(0.22, 1, 0.36, 1);
  --ui-ease-in-out: cubic-bezier(0.76, 0, 0.24, 1);
  --ui-ease-accelerate: cubic-bezier(0.4, 0, 1, 1);
  --ui-border-width: 0px;
  --ui-space-zero: 0rem;
  --ui-space-xs: 0.5rem;
  --ui-space-sm: 1rem;
  --ui-space-md: 1.5rem;
  --ui-space-lg: 2rem;
  --ui-space-xl: 3rem;
  --ui-space-2xl: 4rem;
  --ui-space-3xl: 6rem;
  --ui-space-4xl: 8rem;
  --ui-space-5xl: 12rem;
}";

    /// `Object.keys(createThemeBuilderTokens().tokens)` in JavaScript.
    const JAVASCRIPT_KEY_ORDER: [&str; 57] = [
        "accent",
        "brand",
        "brand-soft",
        "brand-solid",
        "on-brand",
        "canvas",
        "danger",
        "ink",
        "ink-muted",
        "ink-soft",
        "line",
        "on-danger",
        "success",
        "surface",
        "surface-muted",
        "surface-strong",
        "warning",
        "glass-bg",
        "glass-bg-strong",
        "glass-bg-subtle",
        "glass-blur",
        "glass-border",
        "glass-brightness",
        "glass-edge",
        "glass-edge-soft",
        "glass-highlight",
        "glass-refraction",
        "glass-saturate",
        "glass-shade",
        "glass-shadow",
        "ui-radius",
        "ui-radius-lg",
        "ui-radius-sm",
        "ui-shadow-lg",
        "ui-shadow-md",
        "ui-shadow-sm",
        "ui-font",
        "ui-duration",
        "ui-duration-entrance",
        "ui-duration-fast",
        "ui-duration-scene",
        "ui-duration-slow",
        "ui-ease",
        "ui-ease-accelerate",
        "ui-ease-emphasized",
        "ui-ease-in-out",
        "ui-border-width",
        "ui-space-zero",
        "ui-space-xs",
        "ui-space-sm",
        "ui-space-md",
        "ui-space-lg",
        "ui-space-xl",
        "ui-space-2xl",
        "ui-space-3xl",
        "ui-space-4xl",
        "ui-space-5xl",
    ];

    fn build(options: &ThemeBuilderOptions) -> ThemeBuilderResult {
        create_theme_builder_tokens(options)
    }

    fn css(options: &ThemeBuilderOptions) -> String {
        let result = build(options);

        export_theme_builder_css(&result.tokens, result.scheme)
    }

    fn token(result: &ThemeBuilderResult, name: &str) -> String {
        result.tokens.get(name).unwrap_or_default().to_owned()
    }

    fn joined(result: &ThemeBuilderResult, names: &[&str]) -> String {
        names
            .iter()
            .map(|name| token(result, name))
            .collect::<Vec<_>>()
            .join(" ")
    }

    #[test]
    fn token_names_follow_the_lumen_lists() {
        let mut names = THEME_BUILDER_TOKEN_NAMES.to_vec();

        assert_eq!(names.len(), 57);
        assert!(names.starts_with(THEME_BUILDER_COLOR_TOKEN_NAMES));
        assert_eq!(names[17], "glass-bg");
        assert_eq!(names[30], "ui-radius-sm");

        names.sort_unstable();
        names.dedup();

        let mut generated: Vec<&str> = JAVASCRIPT_KEY_ORDER.to_vec();

        generated.sort_unstable();

        assert_eq!(names, generated);
    }

    #[test]
    fn tokens_keep_the_javascript_insertion_order() {
        for scheme in [ThemeBuilderScheme::Light, ThemeBuilderScheme::Dark] {
            let result = build(&ThemeBuilderOptions {
                scheme,
                mode: ThemeBuilderMode::Manual,
                primary_color: Some("#3b82f6".to_owned()),
                elevation: Some("flat".to_owned()),
                font_family: Some("mono".to_owned()),
                ..ThemeBuilderOptions::default()
            });
            let keys: Vec<&str> = result.tokens.iter().map(|(name, _)| name).collect();

            assert_eq!(keys, JAVASCRIPT_KEY_ORDER);
        }
    }

    #[test]
    fn exported_css_matches_javascript() {
        assert_eq!(css(&ThemeBuilderOptions::default()), DEFAULT_LIGHT_CSS);
        assert_eq!(
            css(&ThemeBuilderOptions {
                hue: Some(221.0),
                scheme: ThemeBuilderScheme::Dark,
                ..ThemeBuilderOptions::default()
            }),
            DARK_221_CSS
        );
        assert_eq!(
            css(&ThemeBuilderOptions {
                mode: ThemeBuilderMode::Manual,
                scheme: ThemeBuilderScheme::Dark,
                primary_color: Some("#abc".to_owned()),
                secondary_color: Some("#F97316".to_owned()),
                accent_hue: Some(10.0),
                radius_scale: Some(1.25),
                spacing_scale: Some(0.5),
                border_width: Some(2.0),
                font_family: Some("serif".to_owned()),
                elevation: Some("flat".to_owned()),
                ..ThemeBuilderOptions::default()
            }),
            MANUAL_DARK_CSS
        );
        assert_eq!(
            css(&ThemeBuilderOptions {
                hue: Some(123.6),
                accent_hue: Some(-30.0),
                radius_scale: Some(0.0),
                spacing_scale: Some(2.0),
                border_width: Some(0.0),
                font_family: Some("mono".to_owned()),
                elevation: Some("raised".to_owned()),
                ..ThemeBuilderOptions::default()
            }),
            LIGHT_CUSTOM_CSS
        );
    }

    #[test]
    fn selector_export_matches_export_theme_css() {
        let tokens = build(&ThemeBuilderOptions::default()).tokens;

        assert_eq!(
            export_theme_builder_selector_css(&tokens, ".preview"),
            DEFAULT_LIGHT_CSS.replace(":root {\n  color-scheme: light;\n", ".preview {\n")
        );

        let empty = ThemeBuilderTokens::new();

        assert_eq!(
            export_theme_builder_selector_css(&empty, ":root"),
            ":root {\n\n}"
        );
        assert_eq!(
            export_theme_builder_css(&empty, ThemeBuilderScheme::Dark),
            ":root {\n  color-scheme: dark;\n\n}"
        );

        let sparse: ThemeBuilderTokens = [("brand", ""), ("x-custom", "1"), ("ink", "0 0% 0%")]
            .into_iter()
            .collect();

        assert_eq!(
            export_theme_builder_selector_css(&sparse, ":root"),
            ":root {\n  --ink: 0 0% 0%;\n}"
        );
    }

    #[test]
    fn hues_round_and_wrap_like_javascript() {
        // The last value is the `brand` lightness that reads on the light backgrounds.
        let cases = [
            (0.0, 0, 150, 46),
            (359.0, 359, 149, 46),
            (360.0, 0, 150, 46),
            (-30.0, 330, 120, 44),
            (123.6, 124, 274, 27),
            (0.5, 1, 151, 46),
            (-0.5, 0, 150, 46),
            (359.5, 0, 150, 46),
            (-180.5, 180, 330, 26),
            (1e21, 280, 70, 52),
            (f64::NAN, 0, 150, 46),
            (f64::INFINITY, 0, 150, 46),
        ];

        for (hue, expected_hue, expected_accent, brand_lightness) in cases {
            let result = build(&ThemeBuilderOptions {
                hue: Some(hue),
                ..ThemeBuilderOptions::default()
            });

            assert_eq!(
                (result.hue, result.accent_hue),
                (expected_hue, expected_accent),
                "{hue}"
            );
            assert_eq!(
                token(&result, "brand"),
                format!("{expected_hue} 85% {brand_lightness}%")
            );
            assert_eq!(
                token(&result, "accent"),
                format!("{expected_accent} 70% 40%")
            );
        }
    }

    #[test]
    fn accent_hues_override_the_default() {
        for (accent_hue, expected) in [(10.0, 10), (-1.0, 359), (720.4, 0), (f64::NAN, 350)] {
            let result = build(&ThemeBuilderOptions {
                hue: Some(200.0),
                accent_hue: Some(accent_hue),
                ..ThemeBuilderOptions::default()
            });

            assert_eq!(result.accent_hue, expected, "{accent_hue}");
            assert_eq!(token(&result, "accent"), format!("{expected} 70% 40%"));
        }
    }

    #[test]
    fn manual_colors_replace_the_brand_and_accent() {
        let manual = |primary: &str, secondary: Option<&str>, scheme| ThemeBuilderOptions {
            mode: ThemeBuilderMode::Manual,
            scheme,
            hue: Some(40.0),
            primary_color: Some(primary.to_owned()),
            secondary_color: secondary.map(str::to_owned),
            ..ThemeBuilderOptions::default()
        };
        let light = ThemeBuilderScheme::Light;
        let cases = [
            (
                manual("#3b82f6", Some("#F97316"), light),
                (217, 25),
                ["217 91% 60%", "217 91% 60%", "25 95% 53%", "217 90% 96%"],
            ),
            // Without a secondary color the accent still derives from the hue option, not from
            // the primary color.
            (
                manual("#abc", None, ThemeBuilderScheme::Dark),
                (210, 190),
                ["210 25% 73%", "210 25% 73%", "190 70% 48%", "210 80% 16%"],
            ),
            (
                manual("zzz", Some("#0f0"), light),
                (40, 120),
                ["40 85% 31%", "40 85% 45%", "120 100% 50%", "40 90% 96%"],
            ),
            (
                manual("", Some("  #FFF  "), light),
                (40, 0),
                ["40 85% 31%", "40 85% 45%", "0 0% 100%", "40 90% 96%"],
            ),
            (
                ThemeBuilderOptions {
                    mode: ThemeBuilderMode::Generated,
                    ..manual("#3b82f6", Some("#F97316"), light)
                },
                (40, 190),
                ["40 85% 31%", "40 85% 45%", "190 70% 40%", "40 90% 96%"],
            ),
        ];

        for (options, hues, [brand, brand_solid, accent, brand_soft]) in cases {
            let result = build(&options);

            assert_eq!((result.hue, result.accent_hue), hues);
            assert_eq!(token(&result, "brand"), brand);
            assert_eq!(token(&result, "brand-solid"), brand_solid);
            assert_eq!(token(&result, "accent"), accent);
            assert_eq!(token(&result, "brand-soft"), brand_soft);
        }
    }

    #[test]
    fn appearance_scales_radii_and_spacing_like_javascript() {
        let radius_names = ["ui-radius-sm", "ui-radius", "ui-radius-lg"];
        let space_names = SPACE_REM.map(|(name, _)| name);
        let cases = [
            (
                0.0,
                "0rem 0rem 0rem",
                "0rem 0rem 0rem 0rem 0rem 0rem 0rem 0rem 0rem 0rem",
            ),
            (
                0.5,
                "0.25rem 0.375rem 0.5rem",
                "0rem 0.125rem 0.25rem 0.375rem 0.5rem 0.75rem 1rem 1.5rem 2rem 3rem",
            ),
            (
                1.25,
                "0.625rem 0.9375rem 1.25rem",
                "0rem 0.3125rem 0.625rem 0.9375rem 1.25rem 1.875rem 2.5rem 3.75rem 5rem \
                 7.5rem",
            ),
            (
                2.0,
                "1rem 1.5rem 2rem",
                "0rem 0.5rem 1rem 1.5rem 2rem 3rem 4rem 6rem 8rem 12rem",
            ),
            (
                0.1,
                "0.05rem 0.07500000000000001rem 0.1rem",
                "0rem 0.025rem 0.05rem 0.07500000000000001rem 0.1rem 0.15000000000000002rem \
                 0.2rem 0.30000000000000004rem 0.4rem 0.6000000000000001rem",
            ),
            (
                -1.0,
                "0.5rem 0.75rem 1rem",
                "0rem 0.25rem 0.5rem 0.75rem 1rem 1.5rem 2rem 3rem 4rem 6rem",
            ),
            (
                f64::NAN,
                "0.5rem 0.75rem 1rem",
                "0rem 0.25rem 0.5rem 0.75rem 1rem 1.5rem 2rem 3rem 4rem 6rem",
            ),
            (
                1e-7,
                "5e-8rem 7.5e-8rem 1e-7rem",
                "0rem 2.5e-8rem 5e-8rem 7.5e-8rem 1e-7rem 1.5e-7rem 2e-7rem 3e-7rem 4e-7rem 6e-7rem",
            ),
            // Spacing overflows at this scale, so it keeps scale 1; radii still fit.
            (
                1e308,
                "5e+307rem 7.5e+307rem 1e+308rem",
                "0rem 0.25rem 0.5rem 0.75rem 1rem 1.5rem 2rem 3rem 4rem 6rem",
            ),
        ];

        for (scale, radii, spacing) in cases {
            let result = build(&ThemeBuilderOptions {
                radius_scale: Some(scale),
                spacing_scale: Some(scale),
                ..ThemeBuilderOptions::default()
            });

            assert_eq!(joined(&result, &radius_names), radii, "{scale}");
            assert_eq!(joined(&result, &space_names), spacing, "{scale}");
        }
    }

    #[test]
    fn appearance_sets_border_font_and_elevation_like_javascript() {
        let borders = [
            (0.0, "0px"),
            (-0.0, "0px"),
            (2.0, "2px"),
            (1.5, "1.5px"),
            (0.25, "0.25px"),
            (-1.0, "1px"),
            (f64::NAN, "1px"),
            (1e21, "1e+21px"),
            (1e-7, "1e-7px"),
        ];

        for (border_width, expected) in borders {
            let result = build(&ThemeBuilderOptions {
                border_width: Some(border_width),
                ..ThemeBuilderOptions::default()
            });

            assert_eq!(
                token(&result, "ui-border-width"),
                expected,
                "{border_width}"
            );
        }

        let fonts = [
            ("sans", "ui-sans-serif, system-ui, sans-serif"),
            ("serif", "ui-serif, Georgia, serif"),
            ("mono", "ui-monospace, monospace"),
            ("comic", DEFAULT_FONT),
            ("constructor", DEFAULT_FONT),
            ("", DEFAULT_FONT),
        ];

        for (font_family, expected) in fonts {
            let result = build(&ThemeBuilderOptions {
                font_family: Some(font_family.to_owned()),
                ..ThemeBuilderOptions::default()
            });

            assert_eq!(token(&result, "ui-font"), expected, "{font_family}");
        }

        let shadows = ["ui-shadow-sm", "ui-shadow-md", "ui-shadow-lg"];
        let elevation = |value: &str| {
            build(&ThemeBuilderOptions {
                hue: Some(10.0),
                elevation: Some(value.to_owned()),
                ..ThemeBuilderOptions::default()
            })
        };

        assert_eq!(joined(&elevation("flat"), &shadows), "none none none");
        assert_eq!(
            token(&elevation("raised"), "ui-shadow-sm"),
            "0 1px 2px hsl(10 47% 11% / 0.06)"
        );
    }

    #[test]
    fn text_inputs_parse_like_the_javascript_options() {
        let parsed = build(&ThemeBuilderOptions {
            hue: parse_theme_builder_number(" 123.6 "),
            accent_hue: parse_theme_builder_number("0x10"),
            radius_scale: parse_theme_builder_number("1.25"),
            spacing_scale: parse_theme_builder_number(""),
            border_width: parse_theme_builder_number("abc"),
            ..ThemeBuilderOptions::default()
        });

        assert_eq!((parsed.hue, parsed.accent_hue), (124, 16));
        assert_eq!(token(&parsed, "ui-radius"), "0.9375rem");
        assert_eq!(token(&parsed, "ui-space-md"), "0.75rem");
        assert_eq!(token(&parsed, "ui-border-width"), "1px");
    }

    #[test]
    fn brand_text_reads_on_every_background_for_every_hue() {
        for scheme in [ThemeBuilderScheme::Light, ThemeBuilderScheme::Dark] {
            for hue in 0..360_u16 {
                let tokens = theme_builder_tokens_from_hue(f64::from(hue), None, scheme);
                let brand = tokens.get("brand").unwrap_or_default();

                for background in BRAND_TEXT_BACKGROUNDS {
                    // axe compares the unrounded ratio, so a rounded 4.5 is not enough.
                    let ratio =
                        unrounded_contrast_ratio(brand, tokens.get(background).unwrap_or_default());

                    assert!(
                        ratio >= BRAND_TEXT_CONTRAST,
                        "{scheme:?} {hue}: {brand} on {background} is {ratio}"
                    );
                }
            }
        }

        let brand = |hue: f64, scheme| {
            theme_builder_tokens_from_hue(hue, None, scheme)
                .get("brand")
                .map(str::to_owned)
        };

        // Expected values printed by `createThemeFromHue` in `@santi020k/lumen-core`.
        assert_eq!(
            brand(264.0, ThemeBuilderScheme::Dark).as_deref(),
            Some("264 88% 70%")
        );
        assert_eq!(
            brand(240.0, ThemeBuilderScheme::Dark).as_deref(),
            Some("240 88% 72%")
        );
        // `221 88% 64%` rounds to 4.5:1 on `surface-muted` but is 4.4996:1 unrounded.
        assert_eq!(
            brand(221.0, ThemeBuilderScheme::Dark).as_deref(),
            Some("221 88% 65%")
        );
        assert_eq!(
            theme_builder_contrast_ratio("221 88% 64%", "221 16% 15%").to_bits(),
            4.5_f64.to_bits()
        );
        assert!(unrounded_contrast_ratio("221 88% 64%", "221 16% 15%") < 4.5);
        assert_eq!(
            brand(150.0, ThemeBuilderScheme::Dark).as_deref(),
            Some("150 88% 60%")
        );
        assert_eq!(
            brand(264.0, ThemeBuilderScheme::Light).as_deref(),
            Some("264 85% 53%")
        );
        assert_eq!(
            brand(120.0, ThemeBuilderScheme::Light).as_deref(),
            Some("120 85% 27%")
        );
    }

    #[test]
    fn tokens_from_hue_fall_back_for_non_finite_hues() {
        assert_eq!(
            theme_builder_tokens_from_hue(f64::NAN, Some(f64::INFINITY), ThemeBuilderScheme::Dark),
            theme_builder_tokens_from_hue(0.0, None, ThemeBuilderScheme::Dark)
        );
        assert_eq!(
            theme_builder_tokens_from_hue(-30.4, Some(725.0), ThemeBuilderScheme::Light)
                .get("accent"),
            Some("5 70% 40%")
        );
    }

    #[test]
    fn hex_colors_normalize_like_javascript() {
        let cases = [
            ("#abc", Some("#aabbcc")),
            ("ABC", Some("#aabbcc")),
            ("#AbCdEf", Some("#abcdef")),
            ("  #123456 ", Some("#123456")),
            ("abcdef", Some("#abcdef")),
            ("#abc\n", Some("#aabbcc")),
            ("\u{feff}#abc", Some("#aabbcc")),
            ("\u{a0}abc\u{3000}", Some("#aabbcc")),
            ("\u{85}#abc", None),
            ("##abc", None),
            ("#abcd", None),
            ("#12345g", None),
            ("#\u{ff41}\u{ff42}\u{ff43}", None),
            ("", None),
            ("#", None),
        ];

        for (value, expected) in cases {
            assert_eq!(
                normalize_theme_builder_hex(value).as_deref(),
                expected,
                "{value:?}"
            );
        }
    }

    #[test]
    fn hex_colors_convert_to_hsl_like_javascript() {
        let cases = [
            ("#3b82f6", 217, "217 91% 60%"),
            ("#000", 0, "0 0% 0%"),
            ("#fff", 0, "0 0% 100%"),
            ("#f00", 0, "0 100% 50%"),
            ("#ff0080", 330, "330 100% 50%"),
            ("#808080", 0, "0 0% 50%"),
            ("#0f0", 120, "120 100% 50%"),
            ("#00f", 240, "240 100% 50%"),
            ("#f0f", 300, "300 100% 50%"),
            ("#7f7f80", 240, "240 0% 50%"),
            ("#F97316", 25, "25 95% 53%"),
        ];

        for (hex, hue, value) in cases {
            assert_eq!(
                theme_builder_hex_to_hsl(hex),
                Some((hue, value.to_owned())),
                "{hex}"
            );
        }

        assert_eq!(theme_builder_hex_to_hsl("nope"), None);
    }

    #[test]
    fn parsers_handle_adversarial_lengths() {
        let started = Instant::now();
        let long_hex = "a".repeat(100_000);
        let padded = format!("{}#abc{}", " ".repeat(100_000), "\t".repeat(100_000));

        assert_eq!(normalize_theme_builder_hex(&long_hex), None);
        assert_eq!(normalize_theme_builder_hex(&format!("#{long_hex}")), None);
        assert_eq!(normalize_theme_builder_hex(&" ".repeat(100_000)), None);
        assert_eq!(
            normalize_theme_builder_hex(&padded).as_deref(),
            Some("#aabbcc")
        );
        assert_eq!(theme_builder_hex_to_hsl(&long_hex), None);
        assert_eq!(
            parse_theme_builder_number(&format!("0x{}", "f".repeat(100_000))),
            Some(f64::INFINITY)
        );
        assert_eq!(
            parse_theme_builder_number(&format!("1{}", "0".repeat(99_999))),
            Some(f64::INFINITY)
        );
        assert_eq!(
            parse_theme_builder_number(&format!("0.{}1", "0".repeat(99_998))).map(f64::to_bits),
            Some(0.0_f64.to_bits())
        );
        assert_eq!(parse_theme_builder_number(&"1.".repeat(50_000)), None);
        assert_eq!(
            theme_builder_contrast_ratio(&"1".repeat(100_000), &" ".repeat(100_000)).to_bits(),
            1.0_f64.to_bits()
        );
        assert!(started.elapsed() < Duration::from_secs(2));
    }

    #[test]
    fn hues_normalize_like_javascript() {
        let cases = [
            (123.6, 0, 124),
            (-30.0, 0, 330),
            (720.5, 0, 1),
            (-0.5, 0, 0),
            (f64::NAN, 77, 77),
            (f64::INFINITY, 500, 500),
            (1e300, 0, 0),
            (-1e300, 0, 0),
            (4_503_599_627_370_495.5, 0, 16),
            (-4_503_599_627_370_495.5, 0, 345),
        ];

        for (value, fallback, expected) in cases {
            assert_eq!(
                normalize_theme_builder_hue(value, fallback),
                expected,
                "{value}"
            );
        }
    }

    #[test]
    fn contrast_ratios_match_javascript() {
        let cases = [
            ("222 47% 11%", "0 0% 100%", 17.87),
            ("0 0% 0%", "0 0% 100%", 21.0),
            ("0 0% 50%", "0 0% 50%", 1.0),
            ("  220 14% 96% / 0.5", "222 47% 11%", 16.24),
            ("% 50% 50%", "0 0% 100%", 5.22),
            ("abc", "", 1.0),
            ("0x10 50% 50%", "0 0% 100%", 4.17),
            ("-30 120% -5%", "60 100% 50%", 19.56),
            ("Infinity 50% 50%", "0 0% 100%", 5.22),
            ("400 50% 50%", "40 50% 50%", 1.0),
            ("221 85% 53%", "0 0% 100%", 5.2),
            ("142 71% 36%", "0 0% 100%", 3.52),
        ];

        for (foreground, background, expected) in cases {
            assert_eq!(
                theme_builder_contrast_ratio(foreground, background).to_bits(),
                f64::to_bits(expected),
                "{foreground:?} on {background:?}"
            );
        }
    }

    #[test]
    fn contrast_scores_suggestions_and_tuning_match_javascript() {
        let dark = build(&ThemeBuilderOptions {
            hue: Some(221.0),
            scheme: ThemeBuilderScheme::Dark,
            ..ThemeBuilderOptions::default()
        })
        .tokens;
        let mut low_ink = dark.clone();

        low_ink.set("ink", "221 24% 12%");

        assert_eq!(
            score_theme_builder_contrast(&low_ink, "ink", "canvas"),
            ThemeBuilderContrastScore {
                ratio: 1.09,
                wcag_aa: false,
                wcag_aaa: false,
            }
        );
        assert_eq!(
            tune_theme_builder_contrast(&low_ink, "ink", "canvas").get("ink"),
            Some("0 0% 100%")
        );
        assert_eq!(tune_theme_builder_contrast(&dark, "ink", "canvas"), dark);

        let light = build(&ThemeBuilderOptions {
            hue: Some(60.0),
            ..ThemeBuilderOptions::default()
        })
        .tokens;

        assert_eq!(
            score_theme_builder_contrast(&light, "on-brand", "brand-solid")
                .ratio
                .to_bits(),
            1.59_f64.to_bits()
        );
        assert_eq!(
            tune_theme_builder_contrast(&light, "on-brand", "brand-solid").get("on-brand"),
            Some("0 0% 0%")
        );

        let pairs = |tokens: &ThemeBuilderTokens| {
            tokens
                .iter()
                .map(|(name, value)| format!("{name}={value}"))
                .collect::<Vec<_>>()
        };
        let canvas_only: ThemeBuilderTokens = [("canvas", "0 0% 100%")].into_iter().collect();
        let dark_canvas: ThemeBuilderTokens = [("canvas", "0 0% 10%")].into_iter().collect();
        let ink_only: ThemeBuilderTokens = [("ink", "0 0% 90%")].into_iter().collect();

        assert_eq!(
            pairs(&tune_theme_builder_contrast(&canvas_only, "ink", "canvas")),
            ["canvas=0 0% 100%"]
        );
        assert_eq!(
            pairs(&tune_theme_builder_contrast(&dark_canvas, "ink", "canvas")),
            ["canvas=0 0% 10%", "ink=0 0% 100%"]
        );
        assert_eq!(
            pairs(&tune_theme_builder_contrast(&ink_only, "ink", "canvas")),
            ["ink=0 0% 0%"]
        );

        assert_eq!(
            suggest_theme_builder_readable_ink("221 24% 8%"),
            ThemeBuilderContrastSuggestion {
                background: "221 24% 8%".to_owned(),
                foreground: "0 0% 100%".to_owned(),
                ratio: 18.6,
            }
        );
        assert_eq!(
            suggest_theme_builder_readable_ink("0 0% 46%")
                .ratio
                .to_bits(),
            4.61_f64.to_bits()
        );
    }

    #[test]
    fn numbers_print_like_javascript() {
        let cases = [
            (0.0, "0"),
            (-0.0, "0"),
            (1.0, "1"),
            (-1.5, "-1.5"),
            (0.1, "0.1"),
            (0.075_000_000_000_000_01, "0.07500000000000001"),
            (0.1 + 0.2, "0.30000000000000004"),
            (1e21, "1e+21"),
            (1e20, "100000000000000000000"),
            (123_456_789_012_345_680_000.0, "123456789012345680000"),
            (1e-7, "1e-7"),
            (-1e-7, "-1e-7"),
            (1.5e-7, "1.5e-7"),
            (0.000_001, "0.000001"),
            (0.000_001_234, "0.000001234"),
            (5e-324, "5e-324"),
            (f64::MAX, "1.7976931348623157e+308"),
            (9_007_199_254_740_992.0, "9007199254740992"),
            (100.0, "100"),
            (1.0 / 3.0, "0.3333333333333333"),
            (1e100, "1e+100"),
            (f64::NAN, "NaN"),
            (f64::INFINITY, "Infinity"),
            (f64::NEG_INFINITY, "-Infinity"),
        ];

        for (value, expected) in cases {
            assert_eq!(js_number(value), expected);
        }
    }

    #[test]
    fn rounding_matches_math_round() {
        let cases = [
            (0.5, 1.0),
            (-0.5, -0.0),
            (2.5, 3.0),
            (-2.5, -2.0),
            (-0.4, -0.0),
            (-0.0, -0.0),
            (0.499_999_999_999_999_94, 0.0),
            (1.499_999_999_999_999_8, 1.0),
            (4_503_599_627_370_495.5, 4_503_599_627_370_496.0),
            (-4_503_599_627_370_495.5, -4_503_599_627_370_495.0),
        ];

        for (value, expected) in cases {
            assert_eq!(js_round(value).to_bits(), f64::to_bits(expected), "{value}");
        }
    }

    #[test]
    fn to_fixed_rounding_matches_javascript() {
        let cases = [
            (1.125, 1.13),
            (1.005, 1.0),
            (2.675, 2.67),
            (1.375, 1.38),
            (20.995, 21.0),
            (4.495, 4.5),
            (4.494_999_999_999_9, 4.49),
        ];

        for (value, expected) in cases {
            assert_eq!(
                round_like_to_fixed_two(value).to_bits(),
                f64::to_bits(expected),
                "{value}"
            );
        }
    }

    #[test]
    fn strings_convert_like_javascript_number() {
        let cases = [
            ("", "0"),
            ("  ", "0"),
            ("12", "12"),
            (" 12 ", "12"),
            ("1e3", "1000"),
            (".5", "0.5"),
            ("5.", "5"),
            ("+5", "5"),
            ("1.e5", "100000"),
            ("+.5e-3", "0.0005"),
            ("00012", "12"),
            ("0x1F", "31"),
            ("0X1f", "31"),
            ("0b101", "5"),
            ("0o17", "15"),
            ("Infinity", "Infinity"),
            ("+Infinity", "Infinity"),
            ("-Infinity", "-Infinity"),
            ("1e400", "Infinity"),
            ("\u{feff}7", "7"),
            ("\u{2028}7\u{2029}", "7"),
            ("-0x10", "NaN"),
            ("0x", "NaN"),
            ("0x1g", "NaN"),
            ("infinity", "NaN"),
            ("inf", "NaN"),
            ("NaN", "NaN"),
            ("1_000", "NaN"),
            ("12px", "NaN"),
            ("1e", "NaN"),
            ("e5", "NaN"),
            (".", "NaN"),
            ("+", "NaN"),
            ("\u{85}7", "NaN"),
        ];

        for (text, expected) in cases {
            assert_eq!(js_number(js_string_to_number(text)), expected, "{text:?}");
        }

        assert!(js_string_to_number("-0").is_sign_negative());
        assert!(js_string_to_number("-1e-400").is_sign_negative());
        assert_eq!(parse_theme_builder_number(" \t"), None);
        assert_eq!(parse_theme_builder_number("12px"), None);
        assert_eq!(parse_theme_builder_number("1e400"), Some(f64::INFINITY));
        assert_eq!(
            parse_theme_builder_number(" 0.5 ").map(f64::to_bits),
            Some(0.5_f64.to_bits())
        );
    }

    #[test]
    fn modes_and_schemes_coerce_like_javascript() {
        assert_eq!(ThemeBuilderMode::coerce("manual"), ThemeBuilderMode::Manual);
        assert_eq!(
            ThemeBuilderMode::coerce("Manual"),
            ThemeBuilderMode::Generated
        );
        assert_eq!(ThemeBuilderMode::coerce(""), ThemeBuilderMode::Generated);
        assert_eq!(ThemeBuilderScheme::coerce("dark"), ThemeBuilderScheme::Dark);
        assert_eq!(
            ThemeBuilderScheme::coerce("system"),
            ThemeBuilderScheme::Light
        );
        assert_eq!(ThemeBuilderMode::Manual.as_str(), "manual");
        assert_eq!(ThemeBuilderMode::default().as_str(), "generated");
        assert_eq!(ThemeBuilderScheme::Dark.as_str(), "dark");
        assert_eq!(ThemeBuilderScheme::default().as_str(), "light");
    }

    #[test]
    fn token_sets_behave_like_ordered_objects() {
        let mut tokens: ThemeBuilderTokens = [("brand", "1"), ("ink", "2"), ("brand", "3")]
            .into_iter()
            .collect();

        assert_eq!(tokens.len(), 2);
        assert_eq!(tokens.get("brand"), Some("3"));

        tokens.set("canvas", String::from("4"));
        tokens.set("brand", "5");

        let pairs: Vec<(&str, &str)> = (&tokens).into_iter().collect();

        assert_eq!(pairs, [("brand", "5"), ("ink", "2"), ("canvas", "4")]);
        assert_eq!(tokens.get("missing"), None);
        assert!(!tokens.is_empty());
        assert!(ThemeBuilderTokens::new().is_empty());
        assert_eq!(ThemeBuilderTokens::default(), ThemeBuilderTokens::new());
    }
}
