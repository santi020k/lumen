//! Preset helpers and the variable TrueType catalog from the optional `lumen-gpui-fonts` crate.

use std::borrow::Cow;

pub use lumen_gpui_fonts::*;

use crate::theme::LumenPreset;

/// Returns the primary variable UI font face for a Lumen preset.
pub const fn font_for_preset(preset: LumenPreset) -> LumenFontFace {
    match preset {
        LumenPreset::Luminous => MANROPE,
        LumenPreset::Signal => BRICOLAGE_GROTESQUE,
        LumenPreset::Classic => MONTSERRAT,
        LumenPreset::Aura | LumenPreset::Dots => GEIST,
        LumenPreset::Mono => JETBRAINS_MONO,
        LumenPreset::Default | LumenPreset::Studio | LumenPreset::Paper | LumenPreset::Voltage => {
            INTER
        }
    }
}

/// Returns the single primary variable font for `preset` ready for `cx.text_system().add_fonts(...)`.
pub fn preset_font_bytes(preset: LumenPreset) -> Vec<Cow<'static, [u8]>> {
    vec![font_for_preset(preset).as_cow()]
}
