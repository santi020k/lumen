//! How an [`Input`](super::Input) draws its frame in each [`LumenFieldVariant`].

use gpui::{
    ColorExt as _, Hsla, Pixels, Rgba, black, hsla_to_rgba, px, rgb_to_hsla, transparent_black,
};

use crate::theme::LumenColors;

/// Line under a filled or underlined field.
const LINE: Pixels = px(1.5);
/// Line under an underlined field with focus.
const FOCUSED_LINE: Pixels = px(3.);
/// Border around a boxed field.
const BORDER: Pixels = px(1.);
/// Distance from the outside of a boxed field to its text.
const INSET_X: Pixels = px(12.);
/// Distance from the outside of a quiet field to its text.
const QUIET_INSET: Pixels = px(8.);
/// Distance from the top and bottom of a field to its text.
const INSET_Y: Pixels = px(8.);

/// How a text field draws its frame, like `lumen-gpui`'s `LumenFieldVariant`. Focus and errors
/// stay visible in every look.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LumenFieldVariant {
    /// Bordered box.
    #[default]
    Outline,
    /// Tinted fill with a line along the bottom.
    Filled,
    /// Only a line under the text.
    Underline,
    /// No frame until the field is hovered, focused or invalid.
    Quiet,
    /// Brand-tinted fill with rounder corners and no frame until the field is focused or invalid.
    /// The tint deepens under the pointer.
    Soft,
    /// Bordered box set into the surface by a shade along its top edge.
    Inset,
}

/// Mixes `amount` of `a` into `b` in sRGB, like CSS `color-mix`.
fn mix(a: Hsla, b: Hsla, amount: f32) -> Hsla {
    let (a, b) = (hsla_to_rgba(a), hsla_to_rgba(b));
    let t = amount.clamp(0.0, 1.0);
    let lerp = |x: f32, y: f32| x * t + y * (1.0 - t);
    rgb_to_hsla(Rgba::new(
        lerp(a.red, b.red),
        lerp(a.green, b.green),
        lerp(a.blue, b.blue),
        lerp(a.alpha, b.alpha),
    ))
}

/// The theme colors a field is drawn with.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct FieldColors {
    /// Border of the default box.
    pub line: Hsla,
    /// Resting line of a filled, underlined or inset field, strong enough to find the field by.
    pub edge: Hsla,
    /// Background of a boxed field.
    pub surface: Hsla,
    /// Fill of a filled field, and of a quiet field under the pointer.
    pub fill: Hsla,
    /// Fill of a soft field.
    pub soft: Hsla,
    /// Fill of a soft field under the pointer.
    pub soft_hover: Hsla,
    /// Fill of an inset field.
    pub inset: Hsla,
    /// Shade along the top of an inset field.
    pub well: Hsla,
    /// Border, line and ring of the focused field.
    pub focus: Hsla,
    /// Border, line and ring of an invalid field.
    pub danger: Hsla,
}

impl From<&LumenColors> for FieldColors {
    fn from(colors: &LumenColors) -> Self {
        Self {
            line: colors.line,
            edge: colors.ink_muted,
            surface: colors.surface,
            fill: colors.surface_muted,
            soft: mix(colors.brand_soft, colors.surface_muted, 0.45),
            soft_hover: mix(colors.brand_soft, colors.surface_strong, 0.55),
            inset: mix(colors.surface_muted, colors.canvas, 0.7),
            well: black().opacity(0.1),
            focus: colors.brand,
            danger: colors.danger,
        }
    }
}

/// What the field is doing right now.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub(super) struct FieldState {
    pub focused: bool,
    pub invalid: bool,
    pub disabled: bool,
}

/// The frame of one field. Padding makes up for the edge, so the text stays where it is when a
/// look or a state changes the edge width.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct FieldFrame {
    /// Border width at the top and sides. A side is either as wide as the bottom or absent, so one
    /// edge color is enough.
    pub side: Pixels,
    /// Border width at the bottom.
    pub bottom: Pixels,
    pub edge: Hsla,
    pub background: Hsla,
    /// Fill under the pointer.
    pub hover: Option<Hsla>,
    /// Color of the focus ring.
    pub ring: Option<Hsla>,
    /// Whether the corners are square, for a line under the text.
    pub square: bool,
    /// Whether the field takes the rounder corners of a soft field.
    pub rounded: bool,
    /// Shade along the top edge, inside the border, that sets an inset field into the surface.
    pub well: Option<Hsla>,
    pub padding_x: Pixels,
    pub padding_top: Pixels,
    pub padding_bottom: Pixels,
}

impl FieldFrame {
    pub fn new(variant: LumenFieldVariant, colors: &FieldColors, state: FieldState) -> Self {
        let FieldState {
            invalid, disabled, ..
        } = state;
        let focused = state.focused && !disabled;
        let framed = focused || invalid;
        let active = if invalid { colors.danger } else { colors.focus };
        let clear = transparent_black();
        let boxed = |background: Hsla, inset: Pixels| Self {
            side: BORDER,
            bottom: BORDER,
            edge: if framed { active } else { colors.line },
            background,
            hover: None,
            ring: focused.then_some(active),
            square: false,
            rounded: false,
            well: None,
            padding_x: inset,
            padding_top: INSET_Y,
            padding_bottom: INSET_Y,
        };
        let line = |color: Hsla, width: Pixels, background: Hsla, inset: Pixels| Self {
            side: px(0.),
            bottom: width,
            edge: color,
            background,
            hover: None,
            ring: None,
            square: false,
            rounded: false,
            well: None,
            padding_x: inset,
            padding_top: INSET_Y,
            padding_bottom: INSET_Y,
        };

        let frame = match variant {
            LumenFieldVariant::Outline => boxed(colors.surface, INSET_X),
            LumenFieldVariant::Filled if framed => boxed(colors.fill, INSET_X),
            LumenFieldVariant::Filled => line(colors.edge, LINE, colors.fill, INSET_X),
            LumenFieldVariant::Underline => Self {
                square: true,
                ..line(
                    if framed { active } else { colors.edge },
                    if focused { FOCUSED_LINE } else { LINE },
                    clear,
                    px(0.),
                )
            },
            LumenFieldVariant::Quiet if framed => boxed(colors.surface, QUIET_INSET),
            LumenFieldVariant::Quiet => Self {
                hover: (!disabled).then_some(colors.fill),
                ..line(clear, px(0.), clear, QUIET_INSET)
            },
            LumenFieldVariant::Soft if framed => Self {
                rounded: true,
                ..boxed(colors.soft, INSET_X)
            },
            LumenFieldVariant::Soft => Self {
                rounded: true,
                hover: (!disabled).then_some(colors.soft_hover),
                ..line(clear, px(0.), colors.soft, INSET_X)
            },
            LumenFieldVariant::Inset => Self {
                edge: if framed { active } else { colors.edge },
                // Focus keeps the well under the ring, as on the web.
                well: (!disabled).then_some(colors.well),
                ..boxed(colors.inset, INSET_X)
            },
        };

        // The inset counts from the outer edge, so take the edge off the padding.
        Self {
            padding_x: frame.padding_x - frame.side,
            padding_top: frame.padding_top + BORDER - frame.side,
            padding_bottom: frame.padding_bottom + BORDER - frame.bottom,
            ..frame
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::theme::LumenTheme;
    use gpui::rgb;
    use lumen_gpui_theme::{LumenPreset, LumenScheme};

    const VARIANTS: [LumenFieldVariant; 6] = [
        LumenFieldVariant::Outline,
        LumenFieldVariant::Filled,
        LumenFieldVariant::Underline,
        LumenFieldVariant::Quiet,
        LumenFieldVariant::Soft,
        LumenFieldVariant::Inset,
    ];
    const REST: FieldState = FieldState {
        focused: false,
        invalid: false,
        disabled: false,
    };
    const FOCUSED: FieldState = FieldState {
        focused: true,
        ..REST
    };
    const INVALID: FieldState = FieldState {
        invalid: true,
        ..REST
    };
    const DISABLED: FieldState = FieldState {
        disabled: true,
        ..REST
    };

    fn colors() -> FieldColors {
        let color = |hex| rgb_to_hsla(rgb(hex));
        FieldColors {
            line: color(0xd4_d4_dc),
            edge: color(0x83_83_8e),
            surface: color(0xff_ff_ff),
            fill: color(0xe8_e8_ed),
            soft: color(0xef_ee_f8),
            soft_hover: color(0xea_e8_f3),
            inset: color(0xf3_f3_f6),
            well: black().opacity(0.1),
            focus: color(0x4a_2c_dd),
            danger: color(0xbf_2a_22),
        }
    }

    fn frame(variant: LumenFieldVariant, state: FieldState) -> FieldFrame {
        FieldFrame::new(variant, &colors(), state)
    }

    #[test]
    fn outline_is_the_default_box() {
        assert_eq!(LumenFieldVariant::default(), LumenFieldVariant::Outline);
        let rest = frame(LumenFieldVariant::Outline, REST);
        assert_eq!((rest.side, rest.bottom), (BORDER, BORDER));
        assert_eq!(rest.edge, colors().line);
        assert_eq!(rest.background, colors().surface);
        assert_eq!(rest.ring, None);
        let focused = frame(LumenFieldVariant::Outline, FOCUSED);
        assert_eq!(focused.edge, colors().focus);
        assert_eq!(focused.ring, Some(colors().focus));
    }

    #[test]
    fn filled_rests_on_a_line_and_takes_the_full_box_when_active() {
        let rest = frame(LumenFieldVariant::Filled, REST);
        assert_eq!((rest.side, rest.bottom), (px(0.), LINE));
        assert_eq!(rest.edge, colors().edge);
        assert_eq!(rest.background, colors().fill);
        let focused = frame(LumenFieldVariant::Filled, FOCUSED);
        assert_eq!((focused.side, focused.edge), (BORDER, colors().focus));
        assert_eq!(focused.background, colors().fill);
    }

    #[test]
    fn underline_thickens_on_focus_and_starts_at_the_edge() {
        let line = |state| {
            let frame = frame(LumenFieldVariant::Underline, state);
            assert_eq!(frame.side, px(0.));
            assert!(frame.square);
            assert_eq!(frame.ring, None);
            (frame.edge, frame.bottom)
        };
        assert_eq!(line(REST), (colors().edge, LINE));
        assert_eq!(line(FOCUSED), (colors().focus, FOCUSED_LINE));
        assert_eq!(line(INVALID), (colors().danger, LINE));
        assert_eq!(
            line(FieldState {
                focused: true,
                ..INVALID
            }),
            (colors().danger, FOCUSED_LINE)
        );
        assert_eq!(frame(LumenFieldVariant::Underline, REST).padding_x, px(0.));
    }

    #[test]
    fn quiet_only_fills_under_the_pointer_until_it_is_active() {
        let rest = frame(LumenFieldVariant::Quiet, REST);
        assert_eq!((rest.side, rest.bottom), (px(0.), px(0.)));
        assert_eq!(rest.hover, Some(colors().fill));
        assert_eq!(rest.padding_x, QUIET_INSET);
        for state in [FOCUSED, INVALID, DISABLED] {
            assert_eq!(frame(LumenFieldVariant::Quiet, state).hover, None);
        }
        assert_eq!(frame(LumenFieldVariant::Quiet, FOCUSED).side, BORDER);
    }

    #[test]
    fn soft_rests_on_a_tint_that_deepens_under_the_pointer() {
        let rest = frame(LumenFieldVariant::Soft, REST);
        assert_eq!((rest.side, rest.bottom), (px(0.), px(0.)));
        assert_eq!(rest.background, colors().soft);
        assert_eq!(rest.hover, Some(colors().soft_hover));
        assert!(rest.rounded);
        assert!(!rest.square);
        assert_eq!(rest.well, None);
        assert_eq!(rest.padding_x, INSET_X);

        // Focus and errors take the full box on the tint, and stop following the pointer.
        let focused = frame(LumenFieldVariant::Soft, FOCUSED);
        assert_eq!((focused.side, focused.edge), (BORDER, colors().focus));
        assert_eq!(focused.background, colors().soft);
        assert_eq!(focused.ring, Some(colors().focus));
        assert_eq!(focused.hover, None);
        assert!(focused.rounded);
        assert_eq!(frame(LumenFieldVariant::Soft, DISABLED).hover, None);
    }

    #[test]
    fn inset_keeps_a_strong_edge_and_a_well() {
        let rest = frame(LumenFieldVariant::Inset, REST);
        assert_eq!((rest.side, rest.bottom), (BORDER, BORDER));
        assert_eq!(rest.edge, colors().edge);
        assert_eq!(rest.background, colors().inset);
        assert_eq!(rest.well, Some(colors().well));
        assert_eq!(rest.hover, None);
        assert!(!rest.rounded);

        // Focus keeps the well under the ring.
        let focused = frame(LumenFieldVariant::Inset, FOCUSED);
        assert_eq!(focused.edge, colors().focus);
        assert_eq!(focused.ring, Some(colors().focus));
        assert_eq!(focused.well, Some(colors().well));
        assert_eq!(frame(LumenFieldVariant::Inset, DISABLED).well, None);
    }

    #[test]
    fn soft_and_inset_colors_follow_the_theme() {
        for scheme in [LumenScheme::Light, LumenScheme::Dark] {
            let colors = LumenTheme::preset(LumenPreset::Studio, scheme).colors;
            let field = FieldColors::from(&colors);
            assert_eq!(
                field.soft,
                mix(colors.brand_soft, colors.surface_muted, 0.45)
            );
            assert_eq!(
                field.soft_hover,
                mix(colors.brand_soft, colors.surface_strong, 0.55)
            );
            assert_eq!(field.inset, mix(colors.surface_muted, colors.canvas, 0.7));
            assert_ne!(field.soft, colors.surface);
            assert_ne!(field.soft_hover, field.soft);
        }
    }

    #[test]
    fn errors_show_in_every_look_and_rings_follow_focus() {
        for variant in VARIANTS {
            let invalid = frame(variant, INVALID);
            assert_eq!(invalid.edge, colors().danger, "{variant:?}");
            assert!(invalid.bottom > px(0.), "{variant:?}");
            assert_eq!(invalid.ring, None);
            let focused = frame(
                variant,
                FieldState {
                    focused: true,
                    ..INVALID
                },
            );
            if variant != LumenFieldVariant::Underline {
                assert_eq!(focused.ring, Some(colors().danger), "{variant:?}");
            }
            // A disabled field takes no focus ring.
            let disabled = frame(
                variant,
                FieldState {
                    focused: true,
                    ..DISABLED
                },
            );
            assert_eq!(disabled.ring, None, "{variant:?}");
        }
    }

    #[test]
    fn text_keeps_its_place_when_the_state_changes() {
        let place = |variant, state| {
            let frame = frame(variant, state);
            assert!(frame.padding_bottom >= px(0.));
            assert!(frame.padding_x >= px(0.));
            (
                frame.padding_x + frame.side,
                frame.padding_top + frame.side,
                frame.padding_bottom + frame.bottom,
            )
        };
        for variant in VARIANTS {
            let rest = place(variant, REST);
            assert_eq!(rest.1, rest.2, "{variant:?}");
            for state in [FOCUSED, INVALID, DISABLED] {
                assert_eq!(place(variant, state), rest, "{variant:?} {state:?}");
            }
        }
    }
}
