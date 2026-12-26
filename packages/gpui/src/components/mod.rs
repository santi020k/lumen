//! Lumen's core controls and surfaces for `gpui-kit`.
//!
//! Shared controls follow Lumen's web and Dioxus variants, tones and sizes.
//! Desktop controls use the same `gpui-kit` theme colors and focus behavior.

mod alert;
mod badge;
mod button;
mod card;
mod change_minimap;
mod code_diff;
mod dropdown_menu;
mod empty;
mod field_frame;
mod field_set;
mod filmstrip;
mod form_layout;
mod image_comparison;
mod input;
mod progress;
mod segmented;
mod sidebar_item;
mod spinner;
mod status_dot;
mod step_navigation;
mod switch;
mod text;
mod text_field;
mod tree;

use gpui_kit::component::{Size, Theme};
use gpui_kit::{Hsla, Rgba, SharedString};

pub use alert::{Alert, AlertVariant};
pub use badge::{Badge, BadgeVariant};
pub use button::{Button, ButtonSize, ButtonTone, ButtonVariant};
pub use card::{Card, CardDensity, CardVariant};
pub use change_minimap::{ChangeMarker, ChangeMinimap};
pub use code_diff::{CodeDiff, CodeDiffRow, CodeDiffState};
pub use dropdown_menu::{DropdownMenu, DropdownMenuItem};
pub use empty::{Empty, EmptyVariant};
pub use field_frame::LumenFieldVariant;
pub use field_set::{LumenFieldSet, LumenFieldSetItem, LumenFieldSpan};
pub use filmstrip::{Filmstrip, FilmstripItem};
pub use form_layout::{LumenFormActions, LumenFormSection};
pub use image_comparison::{ImageComparison, ImageComparisonMode};
pub use input::{Input, InputEvent, InputState};
pub use progress::Progress;
pub use segmented::{Segmented, SelectOption};
pub use sidebar_item::SidebarItem;
pub use spinner::Spinner;
pub use status_dot::{StatusDot, StatusDotTone};
pub use step_navigation::StepNavigation;
pub use switch::Switch;
pub use text::{Eyebrow, Kbd};
pub use text_field::LumenTextField;
pub use tree::{Tree, TreeNode};

pub(crate) fn non_blank(text: impl Into<SharedString>) -> Option<SharedString> {
    let text = text.into();
    (!text.trim().is_empty()).then_some(text)
}

/// Height of a form control, like Lumen's `ControlSize`.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ControlSize {
    /// Default control height.
    #[default]
    Default,
    /// Compact control.
    Sm,
    /// Large control.
    Lg,
}

impl ControlSize {
    /// The `gpui-kit` size the control is drawn at.
    pub(crate) const fn kit(self) -> Size {
        match self {
            Self::Sm => Size::Small,
            Self::Lg => Size::Large,
            Self::Default => Size::Medium,
        }
    }
}

/// `amount` of `a` mixed with the rest of `b`, like CSS `color-mix(in srgb, a amount, b)`.
pub(crate) fn mix(a: Hsla, b: Hsla, amount: f32) -> Hsla {
    let (a, b) = (a.to_rgb(), b.to_rgb());
    let t = amount.clamp(0.0, 1.0);
    let lerp = |x: f32, y: f32| x * t + y * (1.0 - t);
    Rgba {
        r: lerp(a.r, b.r),
        g: lerp(a.g, b.g),
        b: lerp(a.b, b.b),
        a: lerp(a.a, b.a),
    }
    .into()
}

/// Lumen's `ink-soft`: body text a step quieter than `ink`.
pub(crate) fn ink_soft(theme: &Theme) -> Hsla {
    mix(theme.foreground, theme.muted_foreground, 0.55)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mix_blends_like_css_color_mix() {
        let (red, blue): (Hsla, Hsla) = (
            gpui_kit::rgb(0xff_00_00).into(),
            gpui_kit::rgb(0x00_00_ff).into(),
        );
        let half = mix(red, blue, 0.5).to_rgb();
        assert!((half.r - 0.5).abs() < 0.01 && half.g.abs() < 0.01 && (half.b - 0.5).abs() < 0.01);
        assert_eq!(mix(red, blue, 1.0).to_rgb(), red.to_rgb());
        assert_eq!(mix(red, blue, 2.0).to_rgb(), red.to_rgb());
    }

    #[test]
    fn control_sizes_map_to_kit_sizes() {
        assert_eq!(ControlSize::default().kit(), Size::Medium);
        assert_eq!(ControlSize::Sm.kit(), Size::Small);
        assert_eq!(ControlSize::Lg.kit(), Size::Large);
    }
}
