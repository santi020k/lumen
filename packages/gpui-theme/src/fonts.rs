//! Bundled variable TrueType fonts generated from `fonts/lumen.fonts.json`.
//!
//! Enable the optional `fonts` feature in `Cargo.toml` to embed Lumen's five SIL Open Font License
//! variable typefaces (`Inter`, `Manrope`, `Bricolage Grotesque`, `Montserrat`, and `Geist`) and
//! register them directly with GPUI's `cx.text_system().add_fonts(...)`.

use std::borrow::Cow;

use crate::theme::LumenPreset;

/// One bundled variable TrueType font face shipped under SIL Open Font License 1.1.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LumenFontFace {
    /// Canonical catalog identifier from `fonts/lumen.fonts.json`.
    pub id: &'static str,
    /// Font family name referenced by `LumenTypography::sans_family` and `gpui-component` JSON.
    pub family: &'static str,
    /// Bundled TrueType filename.
    pub file_name: &'static str,
    /// Unmodified variable TrueType bytes.
    pub bytes: &'static [u8],
}

impl LumenFontFace {
    /// Returns a zero-copy `Cow::Borrowed` slice ready for GPUI's `text_system().add_fonts(...)`.
    pub const fn as_cow(self) -> Cow<'static, [u8]> {
        Cow::Borrowed(self.bytes)
    }
}

/// Inter variable font (used by `Default`, `Studio`, `Paper`, and `Voltage`).
pub const INTER: LumenFontFace = LumenFontFace {
    id: "inter",
    family: "Inter",
    file_name: "Inter.ttf",
    bytes: include_bytes!("../fonts/Inter.ttf"),
};

/// Manrope variable font (used by `Luminous`).
pub const MANROPE: LumenFontFace = LumenFontFace {
    id: "manrope",
    family: "Manrope",
    file_name: "Manrope.ttf",
    bytes: include_bytes!("../fonts/Manrope.ttf"),
};

/// Bricolage Grotesque variable font (used by `Signal`).
pub const BRICOLAGE_GROTESQUE: LumenFontFace = LumenFontFace {
    id: "bricolage-grotesque",
    family: "Bricolage Grotesque",
    file_name: "BricolageGrotesque.ttf",
    bytes: include_bytes!("../fonts/BricolageGrotesque.ttf"),
};

/// Montserrat variable font (used by `Classic`).
pub const MONTSERRAT: LumenFontFace = LumenFontFace {
    id: "montserrat",
    family: "Montserrat",
    file_name: "Montserrat.ttf",
    bytes: include_bytes!("../fonts/Montserrat.ttf"),
};

/// Geist variable font (used by `Aura`).
pub const GEIST: LumenFontFace = LumenFontFace {
    id: "geist",
    family: "Geist",
    file_name: "Geist.ttf",
    bytes: include_bytes!("../fonts/Geist.ttf"),
};

/// Every variable TrueType font face bundled by Lumen.
///
/// This is a slice, so a minor release can add fonts without changing its type.
pub const ALL: &[LumenFontFace] = &[INTER, MANROPE, BRICOLAGE_GROTESQUE, MONTSERRAT, GEIST];

/// Returns the primary variable UI font face for a Lumen preset.
pub const fn font_for_preset(preset: LumenPreset) -> LumenFontFace {
    match preset {
        LumenPreset::Luminous => MANROPE,
        LumenPreset::Signal => BRICOLAGE_GROTESQUE,
        LumenPreset::Classic => MONTSERRAT,
        LumenPreset::Aura => GEIST,
        LumenPreset::Default | LumenPreset::Studio | LumenPreset::Paper | LumenPreset::Voltage => {
            INTER
        }
    }
}

/// Returns every bundled variable font, ready to pass to `cx.text_system().add_fonts(...)`.
pub fn all_font_bytes() -> Vec<Cow<'static, [u8]>> {
    ALL.iter().copied().map(LumenFontFace::as_cow).collect()
}

/// Returns the single primary variable font for `preset` ready for `cx.text_system().add_fonts(...)`.
pub fn preset_font_bytes(preset: LumenPreset) -> Vec<Cow<'static, [u8]>> {
    vec![font_for_preset(preset).as_cow()]
}
