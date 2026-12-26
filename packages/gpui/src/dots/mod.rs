//! Dot components: a lattice background, a loading surface, a status mark and text drawn in dots.

mod field;
mod mask;
mod model;
mod paint;
mod scene;
mod shape;
mod status;
mod surface;

use gpui_kit::component::{Theme, live_region::LiveRegion};
use gpui_kit::{Hsla, SharedString, Styled as _};

pub use field::{DotDensity, DotField};
pub use shape::DotShape;
pub use status::{DotStatus, DotStatusPattern, DotStatusSize, DotStatusState, DotStatusTone};
pub use surface::{DotSurface, DotSurfaceStatus};

use crate::components::ink_soft;
use paint::Inks;

/// Color of the lit dots in a [`DotField`], [`DotSurface`] or [`DotShape`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum DotTone {
    /// Brand color.
    #[default]
    Brand,
    /// Lumen's accent, which `gpui-component` themes keep as the info color.
    Accent,
    /// Soft text color.
    Neutral,
}

impl DotTone {
    /// The tone's color in `theme`.
    fn color(self, theme: &Theme) -> Hsla {
        match self {
            Self::Brand => theme.primary,
            Self::Accent => theme.info,
            Self::Neutral => ink_soft(theme),
        }
    }

    fn inks(self, theme: &Theme) -> Inks {
        let (second, spark) = match self {
            Self::Brand => (theme.info, ink_soft(theme)),
            Self::Accent => (theme.primary, ink_soft(theme)),
            Self::Neutral => (theme.muted_foreground, theme.primary),
        };
        Inks {
            tone: self.color(theme),
            second,
            spark,
            quiet: theme.muted_foreground,
            danger: theme.danger,
        }
    }
}

/// Text that only assistive technology meets, announced politely whenever it changes.
fn announcement(label: SharedString) -> LiveRegion {
    LiveRegion::new("status", label)
        .absolute()
        .size_0()
        .overflow_hidden()
}
