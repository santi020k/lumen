//! How a form field draws its frame, shared by [`Input`](super::Input) and
//! [`LumenFieldSet`](super::LumenFieldSet).

use gpui_kit::component::{Size, Theme};
use gpui_kit::{Hsla, Pixels, px};

use super::mix;

/// Line under a filled or underlined field.
const LINE: Pixels = px(1.5);
/// Line under an underlined field with focus.
const FOCUSED_LINE: Pixels = px(3.);
/// Border `gpui-kit` draws around a field.
const BORDER: Pixels = px(1.);
/// Horizontal space inside a quiet field.
const QUIET_INSET: Pixels = px(8.);

/// How a text field draws its frame. Focus and errors stay visible in every look.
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

impl LumenFieldVariant {
    /// The fill of a [`LumenFieldSet`](super::LumenFieldSet) frame in this look: the tinted looks
    /// tint it, and the others keep `surface`.
    pub(super) const fn set_fill(self, colors: &FieldColors, surface: Hsla) -> Hsla {
        match self {
            Self::Filled => colors.fill,
            Self::Soft => colors.soft,
            Self::Inset => colors.inset,
            Self::Outline | Self::Underline | Self::Quiet => surface,
        }
    }
}

/// The theme colors a field is drawn with.
#[derive(Clone, Copy, Debug)]
pub(super) struct FieldColors {
    /// Resting line of every look other than the default box, at least 3:1 on Lumen's surfaces.
    pub edge: Hsla,
    /// Fill of a filled field.
    pub fill: Hsla,
    /// Fill of a quiet field under the pointer.
    pub hover: Hsla,
    /// Fill of a soft field.
    pub soft: Hsla,
    /// Fill of a soft field under the pointer.
    pub soft_hover: Hsla,
    /// Fill of an inset field.
    pub inset: Hsla,
    /// Shade along the top of an inset field.
    pub well: Hsla,
    /// Border, line or ring of the focused field.
    pub focus: Hsla,
    /// Border, line or ring of an invalid field.
    pub danger: Hsla,
}

impl From<&Theme> for FieldColors {
    fn from(theme: &Theme) -> Self {
        Self {
            edge: mix(theme.muted_foreground, theme.border, 0.7),
            // Lumen's themes keep `surface-strong` in the kit's `accent`.
            fill: mix(theme.accent, theme.muted, 0.62),
            hover: theme.muted,
            // And `brand-soft` in `sidebar_accent`, and `canvas` in `background`.
            soft: mix(theme.sidebar_accent, theme.muted, 0.45),
            soft_hover: mix(theme.sidebar_accent, theme.accent, 0.55),
            inset: mix(theme.muted, theme.background, 0.7),
            well: Hsla::black().opacity(0.1),
            focus: theme.ring,
            danger: theme.danger,
        }
    }
}

/// Corner radius of a soft field: halfway between the theme's field and large radii.
pub(super) fn soft_radius(theme: &Theme) -> Pixels {
    (theme.radius + theme.radius_lg) * 0.5
}

/// What the field is doing right now.
#[derive(Clone, Copy, Debug, Default)]
pub(super) struct FieldState {
    pub focused: bool,
    pub invalid: bool,
    pub disabled: bool,
}

/// The visible edge of a field.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) enum FieldEdge {
    /// `gpui-kit`'s own border, with its focus border and ring.
    Kit,
    /// `gpui-kit`'s border in a stronger resting color. Focus still takes the kit's border and ring.
    Rest { color: Hsla },
    /// A border on every side in the danger color, ringed while the field has focus.
    Danger { ring: bool },
    /// A line along the bottom.
    Line { color: Hsla, width: Pixels },
    /// No edge.
    Hidden,
}

/// The frame of one field. Padding makes up for the edge, so the text stays where it is when a
/// look or a state changes the edge width.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct FieldFrame {
    pub edge: FieldEdge,
    /// `None` keeps `gpui-kit`'s background, dimmed while the field is disabled.
    pub background: Option<Hsla>,
    /// Fill behind a clear field, which [`hover`](Self::hover) replaces under the pointer.
    pub underlay: Option<Hsla>,
    /// Fill under the pointer.
    pub hover: Option<Hsla>,
    /// Whether to fade a disabled field that has no background to dim.
    pub dimmed: bool,
    /// Whether the field takes the rounder corners of a soft field.
    pub rounded: bool,
    /// Shade along the top edge, inside the border, that sets an inset field into the surface.
    pub well: Option<Hsla>,
    pub padding_x: Pixels,
    pub padding_top: Pixels,
    pub padding_bottom: Pixels,
}

impl FieldFrame {
    pub fn new(
        variant: LumenFieldVariant,
        colors: &FieldColors,
        state: FieldState,
        size: Size,
    ) -> Self {
        let FieldState {
            invalid, disabled, ..
        } = state;
        let focused = state.focused && !disabled;
        let boxed = if invalid {
            FieldEdge::Danger { ring: focused }
        } else {
            FieldEdge::Kit
        };
        let framed = focused || invalid;
        // The distance from the outside of the field to its text.
        let inset = size.input_px() + BORDER;
        let clear = Hsla::transparent_black();

        let (edge, background, inset) = match variant {
            LumenFieldVariant::Outline => (boxed, None, inset),
            LumenFieldVariant::Filled if framed => {
                (boxed, (!disabled).then_some(colors.fill), inset)
            }
            LumenFieldVariant::Filled if disabled => (FieldEdge::Hidden, None, inset),
            LumenFieldVariant::Filled => (
                FieldEdge::Line {
                    color: colors.edge,
                    width: LINE,
                },
                Some(colors.fill),
                inset,
            ),
            LumenFieldVariant::Underline => (
                FieldEdge::Line {
                    color: if invalid {
                        colors.danger
                    } else if focused {
                        colors.focus
                    } else {
                        colors.edge
                    },
                    width: if focused { FOCUSED_LINE } else { LINE },
                },
                Some(clear),
                px(0.),
            ),
            LumenFieldVariant::Quiet if framed => (boxed, None, QUIET_INSET),
            LumenFieldVariant::Quiet => {
                (FieldEdge::Hidden, (!disabled).then_some(clear), QUIET_INSET)
            }
            LumenFieldVariant::Soft if framed => (boxed, (!disabled).then_some(colors.soft), inset),
            LumenFieldVariant::Soft if disabled => (FieldEdge::Hidden, None, inset),
            // The tint sits behind the field, where the pointer can deepen it.
            LumenFieldVariant::Soft => (FieldEdge::Hidden, Some(clear), inset),
            LumenFieldVariant::Inset if invalid => {
                (boxed, (!disabled).then_some(colors.inset), inset)
            }
            LumenFieldVariant::Inset => (
                FieldEdge::Rest { color: colors.edge },
                (!disabled).then_some(colors.inset),
                inset,
            ),
        };
        let (side_border, bottom_border) = match edge {
            FieldEdge::Kit | FieldEdge::Rest { .. } | FieldEdge::Danger { .. } => (BORDER, BORDER),
            FieldEdge::Line { width, .. } => (px(0.), width),
            FieldEdge::Hidden => (px(0.), px(0.)),
        };
        let at_rest = !framed && !disabled;
        let hover = match variant {
            LumenFieldVariant::Quiet if at_rest => Some(colors.hover),
            LumenFieldVariant::Soft if at_rest => Some(colors.soft_hover),
            _ => None,
        };
        let soft_at_rest = variant == LumenFieldVariant::Soft && at_rest;

        Self {
            edge,
            background,
            underlay: soft_at_rest.then_some(colors.soft),
            hover,
            dimmed: variant == LumenFieldVariant::Underline && disabled,
            rounded: variant == LumenFieldVariant::Soft,
            well: (variant == LumenFieldVariant::Inset && !disabled).then_some(colors.well),
            padding_x: inset - side_border,
            padding_top: size.input_py() + BORDER - side_border,
            padding_bottom: size.input_py() + BORDER - bottom_border,
        }
    }
}

/// Color and width of the ring inside a [`LumenFieldSet`](super::LumenFieldSet) cell, where the
/// field has no frame of its own.
pub(super) fn cell_ring(colors: &FieldColors, state: FieldState) -> Option<(Hsla, Pixels)> {
    let color = if state.invalid {
        colors.danger
    } else {
        colors.focus
    };
    if state.focused && !state.disabled {
        Some((color, px(2.)))
    } else {
        state.invalid.then_some((color, LINE))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use gpui_kit::rgb;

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
        FieldColors {
            edge: rgb(0x83_83_8e).into(),
            fill: rgb(0xe8_e8_ed).into(),
            hover: rgb(0xf0_f0_f4).into(),
            soft: rgb(0xef_ee_f8).into(),
            soft_hover: rgb(0xea_e8_f3).into(),
            inset: rgb(0xf3_f3_f6).into(),
            well: Hsla::black().opacity(0.1),
            focus: rgb(0x4a_2c_dd).into(),
            danger: rgb(0xbf_2a_22).into(),
        }
    }

    fn frame(variant: LumenFieldVariant, state: FieldState) -> FieldFrame {
        FieldFrame::new(variant, &colors(), state, Size::Medium)
    }

    #[test]
    fn outline_is_the_default_and_keeps_the_kit_frame() {
        assert_eq!(LumenFieldVariant::default(), LumenFieldVariant::Outline);
        for state in [REST, FOCUSED, DISABLED] {
            let frame = frame(LumenFieldVariant::Outline, state);
            assert_eq!(frame.edge, FieldEdge::Kit);
            assert_eq!(frame.background, None);
            assert_eq!(frame.hover, None);
            assert_eq!(frame.padding_x, Size::Medium.input_px());
            assert_eq!(frame.padding_top, Size::Medium.input_py());
            assert_eq!(frame.padding_bottom, Size::Medium.input_py());
        }
    }

    #[test]
    fn filled_rests_on_a_line_and_takes_the_full_frame_when_active() {
        let rest = frame(LumenFieldVariant::Filled, REST);
        assert_eq!(rest.background, Some(colors().fill));
        assert_eq!(
            rest.edge,
            FieldEdge::Line {
                color: colors().edge,
                width: LINE,
            }
        );
        let focused = frame(LumenFieldVariant::Filled, FOCUSED);
        assert_eq!(focused.edge, FieldEdge::Kit);
        assert_eq!(focused.background, Some(colors().fill));
        // The kit's own dimmed fill marks a disabled field.
        let disabled = frame(LumenFieldVariant::Filled, DISABLED);
        assert_eq!(disabled.edge, FieldEdge::Hidden);
        assert_eq!(disabled.background, None);
    }

    #[test]
    fn underline_thickens_on_focus_and_starts_at_the_edge() {
        let line = |state| match frame(LumenFieldVariant::Underline, state).edge {
            FieldEdge::Line { color, width } => (color, width),
            edge => panic!("expected a line, got {edge:?}"),
        };
        assert_eq!(line(REST), (colors().edge, px(1.5)));
        assert_eq!(line(FOCUSED), (colors().focus, px(3.)));
        assert_eq!(line(INVALID), (colors().danger, px(1.5)));
        assert_eq!(
            line(FieldState {
                focused: true,
                ..INVALID
            }),
            (colors().danger, px(3.))
        );
        assert_eq!(frame(LumenFieldVariant::Underline, REST).padding_x, px(0.));
        assert!(frame(LumenFieldVariant::Underline, DISABLED).dimmed);
    }

    #[test]
    fn quiet_only_fills_under_the_pointer_until_it_is_active() {
        let rest = frame(LumenFieldVariant::Quiet, REST);
        assert_eq!(rest.edge, FieldEdge::Hidden);
        assert_eq!(rest.hover, Some(colors().hover));
        assert_eq!(rest.padding_x, px(8.));
        for state in [FOCUSED, INVALID, DISABLED] {
            assert_eq!(frame(LumenFieldVariant::Quiet, state).hover, None);
        }
        assert_eq!(
            frame(LumenFieldVariant::Quiet, FOCUSED).edge,
            FieldEdge::Kit
        );
    }

    #[test]
    fn soft_rests_on_a_tint_that_deepens_under_the_pointer() {
        let rest = frame(LumenFieldVariant::Soft, REST);
        assert_eq!(rest.edge, FieldEdge::Hidden);
        // The tint sits behind a clear field, so the pointer can replace it.
        assert_eq!(rest.background, Some(Hsla::transparent_black()));
        assert_eq!(rest.underlay, Some(colors().soft));
        assert_eq!(rest.hover, Some(colors().soft_hover));
        assert!(rest.rounded);
        assert_eq!(rest.well, None);
        assert_eq!(rest.padding_x, Size::Medium.input_px() + BORDER);

        // Focus and errors take the full frame on the tint, and stop following the pointer.
        let focused = frame(LumenFieldVariant::Soft, FOCUSED);
        assert_eq!(focused.edge, FieldEdge::Kit);
        assert_eq!(focused.background, Some(colors().soft));
        assert_eq!(focused.underlay, None);
        assert_eq!(focused.hover, None);
        assert!(focused.rounded);

        let disabled = frame(LumenFieldVariant::Soft, DISABLED);
        assert_eq!(disabled.edge, FieldEdge::Hidden);
        assert_eq!(disabled.background, None);
        assert_eq!(disabled.hover, None);
        assert_eq!(disabled.underlay, None);
    }

    #[test]
    fn inset_keeps_a_strong_edge_and_a_well() {
        let rest = frame(LumenFieldVariant::Inset, REST);
        assert_eq!(
            rest.edge,
            FieldEdge::Rest {
                color: colors().edge
            }
        );
        assert_eq!(rest.background, Some(colors().inset));
        assert_eq!(rest.well, Some(colors().well));
        assert_eq!(rest.hover, None);
        assert!(!rest.rounded);
        assert_eq!(rest.padding_x, Size::Medium.input_px());

        // Focus keeps the well under the kit's own focus border and ring.
        let focused = frame(LumenFieldVariant::Inset, FOCUSED);
        assert_eq!(
            focused.edge,
            FieldEdge::Rest {
                color: colors().edge
            }
        );
        assert_eq!(focused.well, Some(colors().well));

        // The kit's dimmed fill marks a disabled field, without the well.
        let disabled = frame(LumenFieldVariant::Inset, DISABLED);
        assert_eq!(disabled.background, None);
        assert_eq!(disabled.well, None);
    }

    #[test]
    fn only_the_tinted_looks_tint_a_field_set() {
        let surface: Hsla = rgb(0xff_ff_ff).into();
        let fills: Vec<Hsla> = VARIANTS
            .iter()
            .map(|variant| variant.set_fill(&colors(), surface))
            .collect();
        assert_eq!(
            fills,
            vec![
                surface,
                colors().fill,
                surface,
                surface,
                colors().soft,
                colors().inset,
            ]
        );
    }

    #[test]
    fn errors_show_in_every_look() {
        let focused = FieldState {
            focused: true,
            ..INVALID
        };
        for variant in VARIANTS {
            if variant == LumenFieldVariant::Underline {
                continue;
            }
            assert_eq!(
                frame(variant, INVALID).edge,
                FieldEdge::Danger { ring: false }
            );
            assert_eq!(
                frame(variant, focused).edge,
                FieldEdge::Danger { ring: true }
            );
        }
    }

    #[test]
    fn text_keeps_its_place_when_the_state_changes() {
        // Distance from the outer edges of the field to its text.
        let place = |variant, state, size: Size| {
            let frame = FieldFrame::new(variant, &colors(), state, size);
            let (side, bottom) = match frame.edge {
                FieldEdge::Kit | FieldEdge::Rest { .. } | FieldEdge::Danger { .. } => {
                    (BORDER, BORDER)
                }
                FieldEdge::Line { width, .. } => (px(0.), width),
                FieldEdge::Hidden => (px(0.), px(0.)),
            };
            assert!(frame.padding_bottom >= px(0.));
            (
                frame.padding_x + side,
                frame.padding_top + side,
                frame.padding_bottom + bottom,
            )
        };
        for size in [Size::Small, Size::Medium, Size::Large] {
            for variant in VARIANTS {
                let rest = place(variant, REST, size);
                assert_eq!(rest.1, rest.2);
                for state in [FOCUSED, INVALID, DISABLED] {
                    assert_eq!(place(variant, state, size), rest);
                }
            }
        }
    }

    #[test]
    fn cells_ring_focus_and_errors() {
        assert_eq!(cell_ring(&colors(), REST), None);
        assert_eq!(cell_ring(&colors(), DISABLED), None);
        assert_eq!(
            cell_ring(&colors(), FOCUSED),
            Some((colors().focus, px(2.)))
        );
        assert_eq!(
            cell_ring(&colors(), INVALID),
            Some((colors().danger, px(1.5)))
        );
        assert_eq!(
            cell_ring(
                &colors(),
                FieldState {
                    focused: true,
                    ..INVALID
                }
            ),
            Some((colors().danger, px(2.)))
        );
    }
}
