//! Dot components: a lattice background, a loading surface, a status mark and text drawn in dots.

mod field;
mod mask;
mod model;
mod paint;
mod scene;
mod shape;
mod status;
mod surface;

use gpui::{
    Hsla, InteractiveElement as _, IntoElement, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, accesskit, div,
};

pub use field::{DotDensity, DotField};
pub use shape::DotShape;
pub use status::{DotStatus, DotStatusPattern, DotStatusSize, DotStatusState, DotStatusTone};
pub use surface::{DotSurface, DotSurfaceStatus};

use crate::theme::LumenTheme;
use paint::Inks;

/// Color of the lit dots in a [`DotField`], [`DotSurface`] or [`DotShape`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum DotTone {
    /// Brand color.
    #[default]
    Brand,
    /// Accent color.
    Accent,
    /// Soft text color.
    Neutral,
}

impl DotTone {
    /// The tone's color in `theme`.
    fn color(self, theme: &LumenTheme) -> Hsla {
        match self {
            Self::Brand => theme.colors.brand,
            Self::Accent => theme.colors.accent,
            Self::Neutral => theme.colors.ink_soft,
        }
    }

    fn inks(self, theme: &LumenTheme) -> Inks {
        let colors = &theme.colors;
        let (second, spark) = match self {
            Self::Brand => (colors.accent, colors.ink_soft),
            Self::Accent => (colors.brand, colors.ink_soft),
            Self::Neutral => (colors.ink_muted, colors.brand),
        };
        Inks {
            tone: self.color(theme),
            second,
            spark,
            quiet: colors.ink_muted,
            danger: colors.danger,
        }
    }
}

/// Text that only assistive technology meets, announced politely whenever it changes.
fn announcement(label: SharedString) -> impl IntoElement {
    div()
        .id("status")
        .role(Role::Status)
        .aria_live(accesskit::Live::Polite)
        // macOS announces the value, and Windows and Linux announce the name.
        .aria_label(label.clone())
        .aria_value(label)
        .absolute()
        .size_0()
}

/// Text worth reading aloud.
fn non_blank(text: impl Into<SharedString>) -> Option<SharedString> {
    let text = text.into();
    (!text.trim().is_empty()).then_some(text)
}
