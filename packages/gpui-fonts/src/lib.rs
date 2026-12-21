//! Variable TrueType faces for Lumen applications, with the original OFL notices in
//! `FONT_NOTICES.md`. The catalog does not depend on a specific GPUI renderer.

use std::borrow::Cow;

mod catalog;
pub use catalog::*;

/// One bundled variable TrueType font face shipped under SIL Open Font License 1.1.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LumenFontFace {
    /// Canonical catalog identifier from `fonts/lumen.fonts.json`.
    pub id: &'static str,
    /// Font family name used for registration.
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

/// Returns every bundled variable font, ready to pass to `cx.text_system().add_fonts(...)`.
pub fn all_font_bytes() -> Vec<Cow<'static, [u8]>> {
    ALL.iter().copied().map(LumenFontFace::as_cow).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_faces_are_unique_borrowed_truetype_files() {
        let mut ids = std::collections::BTreeSet::new();
        assert_eq!(
            ALL.iter().map(|face| face.id).collect::<Vec<_>>(),
            [
                "inter",
                "manrope",
                "bricolage-grotesque",
                "montserrat",
                "geist",
                "jetbrains-mono"
            ]
        );
        for (face, bytes) in ALL.iter().zip(all_font_bytes()) {
            assert!(ids.insert(face.id));
            assert!(matches!(bytes, Cow::Borrowed(_)));
            assert!(bytes.starts_with(&[0, 1, 0, 0]));
            assert_eq!(bytes.as_ref(), face.bytes);
        }
    }
}
