//! The shapes a `DotShape` fills: words in the theme's font, or an SVG.

use gpui_kit::{
    App, DevicePixels, FontWeight, SharedString, SvgRenderer, SvgSize, Window, px, size,
};

/// Text size in the mask, in texels. The mask is stretched over the text on screen, so one mask
/// serves every size.
const FONT_SIZE: f32 = 128.;
/// Widest mask of a long text, in texels.
const MAX_WIDTH: f32 = 4_096.;
/// Width of the mask of an SVG, in texels.
const SVG_WIDTH: i32 = 512;

#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) enum Source {
    Text {
        text: SharedString,
        family: SharedString,
    },
    Svg(SharedString),
}

/// A source with what it takes to draw it away from the window.
pub(super) struct Drawing {
    svg: String,
    /// Texels across the mask.
    width: i32,
    /// Texels across the line of text, which sits in the middle of the mask.
    line: Option<f64>,
    renderer: SvgRenderer,
}

impl Drawing {
    pub(super) fn new(source: &Source, window: &Window, cx: &App) -> Self {
        match source {
            Source::Svg(svg) => Self {
                svg: svg.to_string(),
                width: SVG_WIDTH,
                line: None,
                renderer: cx.svg_renderer(),
            },
            Source::Text { text, family } => {
                let line = Line::measure(text, window);
                // Another font may be wider than the one GPUI measured.
                let width = (line.width * 1.3 + line.size).ceil();
                Self {
                    svg: line.svg(text, family, width),
                    width: whole(width),
                    line: Some(line.width.into()),
                    renderer: renderer(family, cx),
                }
            }
        }
    }

    /// Draws the mask. It can take a while the first time, when the system's fonts are read.
    pub(super) fn draw(&self) -> Option<Mask> {
        let side = DevicePixels(self.width);
        let parsed = self.renderer.parse_svg(self.svg.as_bytes()).ok()?;
        let image = self
            .renderer
            .render_parsed(&parsed, SvgSize::Size(size(side, side)))
            .ok()?;
        let columns = usize::try_from(image.size(0).width.0).ok()?;
        let solid: Vec<bool> = image
            .as_bytes(0)?
            .as_chunks::<4>()
            .0
            .iter()
            .map(|pixel| pixel[3] > 127)
            .collect();
        Mask::new(solid, columns, self.line)
    }
}

/// How GPUI sets a line of text, so the mask puts its letters in the same place.
struct Line {
    size: f32,
    width: f32,
    /// From the middle of the line to the baseline.
    baseline: f32,
}

impl Line {
    fn measure(text: &SharedString, window: &Window) -> Self {
        let mut run = window.text_style().to_run(text.len());
        run.font.weight = FontWeight::BOLD;
        let shaped = window
            .text_system()
            .shape_line(text.clone(), px(FONT_SIZE), &[run], None);
        let width = f32::from(shaped.width).max(1.);
        let scale = (MAX_WIDTH / width).min(1.);
        Self {
            size: FONT_SIZE * scale,
            width: width * scale,
            baseline: f32::from(shaped.ascent - shaped.descent) / 2. * scale,
        }
    }

    fn svg(&self, text: &str, family: &str, width: f32) -> String {
        let height = self.size;
        let mut svg = format!(
            r#"<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}"><text x="{}" y="{}" text-anchor="middle" font-size="{height}" font-weight="700" font-family=""#,
            width / 2.,
            height / 2. + self.baseline,
        );
        escape(&mut svg, family);
        svg.push_str(r#"">"#);
        escape(&mut svg, text);
        svg.push_str("</text></svg>");
        svg
    }
}

/// Adds text that XML can hold. Control characters are not allowed in it.
fn escape(svg: &mut String, text: &str) {
    for letter in text.chars() {
        match letter {
            '&' => svg.push_str("&amp;"),
            '<' => svg.push_str("&lt;"),
            '>' => svg.push_str("&gt;"),
            '"' => svg.push_str("&quot;"),
            _ if letter.is_control() || matches!(letter, '\u{fffe}' | '\u{ffff}') => svg.push(' '),
            _ => svg.push(letter),
        }
    }
}

/// Draws text with the font the theme bundles, or with the app's and the system's fonts.
fn renderer(family: &str, cx: &App) -> SvgRenderer {
    #[cfg(feature = "fonts")]
    if let Some(renderer) = bundled::renderer(family) {
        return renderer;
    }
    #[cfg(not(feature = "fonts"))]
    let _ = family;
    cx.svg_renderer()
}

/// GPUI's SVG renderer knows the system's fonts and two that it asks an asset source for. These
/// renderers answer with a font from the theme.
#[cfg(feature = "fonts")]
mod bundled {
    use std::borrow::Cow;
    use std::collections::HashMap;
    use std::sync::{Arc, LazyLock, Mutex, PoisonError};

    use gpui_kit::{AssetSource, Result, SharedString, SvgRenderer};
    use lumen_gpui_theme::LumenPreset;
    use lumen_gpui_theme::fonts::{LumenFontFace, font_for_preset};

    /// One renderer for each font family of a preset.
    static RENDERERS: LazyLock<Mutex<HashMap<&'static str, SvgRenderer>>> =
        LazyLock::new(Mutex::default);

    struct Face(LumenFontFace);

    impl AssetSource for Face {
        fn load(&self, _: &str) -> Result<Option<Cow<'static, [u8]>>> {
            Ok(Some(self.0.as_cow()))
        }

        fn list(&self, _: &str) -> Result<Vec<SharedString>> {
            Ok(Vec::new())
        }
    }

    pub(super) fn renderer(family: &str) -> Option<SvgRenderer> {
        let face = LumenPreset::ALL
            .iter()
            .copied()
            .map(font_for_preset)
            .find(|face| face.family == family)?;
        let mut renderers = RENDERERS.lock().unwrap_or_else(PoisonError::into_inner);
        let renderer = renderers
            .entry(face.family)
            .or_insert_with(|| SvgRenderer::new(Arc::new(Face(face))));
        Some(renderer.clone())
    }
}

/// Which parts of a shape are solid.
#[derive(Debug)]
pub(super) struct Mask {
    solid: Vec<bool>,
    columns: usize,
    rows: usize,
    /// First column and number of columns that stretch over the shape on screen.
    from: f64,
    span: f64,
}

impl Mask {
    /// Reads a drawing row by row. With `line`, only that many columns in the middle belong to the
    /// shape, unless the letters turned out wider.
    fn new(solid: Vec<bool>, columns: usize, line: Option<f64>) -> Option<Self> {
        let rows = solid.len().checked_div(columns)?;
        if rows == 0 {
            return None;
        }
        let total = f64::from(u32::try_from(columns).ok()?);
        let mut mask = Self {
            solid,
            columns,
            rows,
            from: 0.,
            span: total,
        };
        if let Some(line) = line {
            let (left, right) = mask.edges()?;
            let widest = (total / 2. - left).max(right - total / 2.) * 2.;
            // A slanted letter may lean out of its line a little.
            mask.span = if widest > line * 1.04 { widest } else { line };
            mask.from = (total - mask.span) / 2.;
        }
        Some(mask)
    }

    /// The first and the last solid column, or nothing for a blank drawing.
    fn edges(&self) -> Option<(f64, f64)> {
        let is_solid = |column: &usize| {
            self.solid
                .iter()
                .skip(*column)
                .step_by(self.columns)
                .any(|solid| *solid)
        };
        let left = (0..self.columns).find(is_solid)?;
        let right = (0..self.columns).rev().find(is_solid)?;
        Some((
            f64::from(u32::try_from(left).ok()?),
            f64::from(u32::try_from(right + 1).ok()?),
        ))
    }

    /// Whether a point is solid. Both sides of the shape run from 0 to 1.
    pub(super) fn contains(&self, x: f64, y: f64) -> bool {
        let rows = f64::from(u32::try_from(self.rows).unwrap_or(u32::MAX));
        let (column, row) = (index(self.from + x * self.span), index(y * rows));
        column < self.columns
            && self
                .solid
                .get(row * self.columns + column)
                .copied()
                .unwrap_or(false)
    }

    /// Width of the shape as a share of its height.
    pub(super) fn aspect(&self) -> f64 {
        self.span / f64::from(u32::try_from(self.rows).unwrap_or(u32::MAX))
    }
}

/// The texel under a position. Positions before the first one land on it.
#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "the cast saturates, and callers check the upper bound"
)]
fn index(position: f64) -> usize {
    position as usize
}

#[allow(
    clippy::cast_possible_truncation,
    reason = "a mask is at most a few thousand texels wide"
)]
fn whole(width: f32) -> i32 {
    width as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rows(drawing: &[&str]) -> Vec<bool> {
        drawing
            .iter()
            .flat_map(|row| row.bytes().map(|byte| byte == b'#'))
            .collect()
    }

    #[test]
    fn a_mask_stretches_over_its_shape() {
        let mask = Mask::new(rows(&["##..", "...."]), 4, None).expect("a mask");
        assert!(mask.contains(0.1, 0.1));
        assert!(!mask.contains(0.9, 0.1));
        assert!(!mask.contains(0.1, 0.9));
        assert!(!mask.contains(1.5, 0.1));
        assert!((mask.aspect() - 2.).abs() < f64::EPSILON);
    }

    #[test]
    fn a_text_mask_leaves_the_margins_out_unless_letters_reach_them() {
        let mask = Mask::new(rows(&["..#..#.."]), 8, Some(4.)).expect("a mask");
        assert!(mask.contains(0.1, 0.5));
        assert!(mask.contains(0.9, 0.5));
        assert!(!mask.contains(0.5, 0.5));

        let wide = Mask::new(rows(&["#......#"]), 8, Some(4.)).expect("a mask");
        assert!(wide.contains(0.05, 0.5));
        assert!(wide.contains(0.95, 0.5));
    }

    #[test]
    fn a_blank_or_broken_drawing_has_no_mask() {
        assert!(Mask::new(rows(&["...."]), 4, Some(4.)).is_none());
        assert!(Mask::new(Vec::new(), 4, None).is_none());
        assert!(Mask::new(Vec::new(), 0, None).is_none());
    }

    #[test]
    fn text_is_escaped() {
        let mut svg = String::new();
        escape(&mut svg, "<a & \"b\">\u{0}\n");
        assert_eq!(svg, "&lt;a &amp; &quot;b&quot;&gt;  ");
    }

    #[cfg(feature = "fonts")]
    #[test]
    fn text_is_drawn_with_the_bundled_font() {
        use super::bundled::renderer;

        let mask = |family: &str| {
            let line = Line {
                size: FONT_SIZE,
                width: 400.,
                baseline: 45.,
            };
            let drawing = Drawing {
                svg: line.svg("Lumen", family, 600.),
                width: 600,
                line: Some(400.),
                renderer: renderer(family).expect("a bundled family"),
            };
            drawing.draw().expect("a mask").solid
        };
        let sans = mask("Inter");
        assert!(sans.iter().any(|solid| *solid));
        assert_ne!(sans, mask("JetBrains Mono"));
        assert!(renderer("Papyrus").is_none());
    }
}
