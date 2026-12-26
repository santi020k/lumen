//! QR code designs: module shapes, corners, colors, gradients, and room for a logo.
//!
//! A port of `packages/core/src/qr-code.ts`. Every coordinate is a whole number, so both produce the
//! same SVG byte for byte, and the parity fixtures compare them.

use std::collections::HashSet;
use std::fmt::Write as _;

use super::qr_encoder::{QrErrorCorrection, QrMatrix, encode_text};

/// Drawing units per module.
const UNIT: i32 = 40;

/// Widest quiet zone, in modules.
const MAX_QUIET_ZONE: u32 = 32;

/// Lowest contrast scanners read reliably.
const MIN_CONTRAST: f64 = 3.0;

/// Module color when none is set, or when the requested one can't be scanned.
const DEFAULT_COLOR: &str = "#000000";

/// Background when none is set, or when the requested one can't be scanned.
const DEFAULT_BACKGROUND: &str = "#ffffff";

/// Share of a QR code that can be damaged and still scan.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum QRCodeCorrection {
    /// About 7%.
    #[default]
    Low,
    /// About 15%.
    Medium,
    /// About 25%.
    Quartile,
    /// About 30%.
    High,
}

impl QRCodeCorrection {
    /// The encoder's name for this level.
    const fn level(self) -> QrErrorCorrection {
        match self {
            Self::Low => QrErrorCorrection::Low,
            Self::Medium => QrErrorCorrection::Medium,
            Self::Quartile => QrErrorCorrection::Quartile,
            Self::High => QrErrorCorrection::High,
        }
    }
}

/// How a QR code draws its data modules.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum QRCodeShape {
    /// Solid squares that join their neighbors.
    #[default]
    Square,
    /// Separate squares with rounded corners.
    Rounded,
    /// Circles.
    Dots,
    /// Joined modules with rounded edges.
    Fluid,
    /// Rounded vertical bars.
    Bars,
    /// Separate modules with two opposite corners rounded.
    Leaf,
}

/// How a QR code draws its three position markers and its alignment marks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[non_exhaustive]
pub enum QRCodeCorners {
    /// Square rings.
    Square,
    /// Rings with rounded corners.
    Rounded,
    /// Circles.
    Circle,
    /// Rounded rings with one sharp corner.
    Leaf,
}

/// Direction of a QR code's color blend.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum QRCodeGradient {
    /// From the top left corner to the bottom right one.
    #[default]
    Linear,
    /// From the center out.
    Radial,
}

/// Drawing options, with colors as `#rgb` or `#rrggbb`.
#[derive(Clone, Copy, Debug, Default)]
pub(crate) struct QrDesign<'a> {
    pub(crate) correction: QRCodeCorrection,
    pub(crate) quiet_zone: u32,
    pub(crate) shape: QRCodeShape,
    pub(crate) corners: Option<QRCodeCorners>,
    pub(crate) color: Option<&'a str>,
    pub(crate) gradient_color: Option<&'a str>,
    pub(crate) gradient: QRCodeGradient,
    pub(crate) corner_color: Option<&'a str>,
    pub(crate) background: Option<&'a str>,
    /// Whether to leave room for a logo in the center.
    pub(crate) logo: bool,
    /// Logo width as a share of the code.
    pub(crate) logo_size: Option<f64>,
}

/// A drawn QR code.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct QrDrawing {
    /// SVG markup without the logo.
    pub(crate) svg: String,
    /// Resolved background color.
    pub(crate) background: String,
    /// Logo width as a percentage of the drawing.
    pub(crate) logo_width: Option<f64>,
}

/// Red, green, and blue from 0 to 255. Opaque hex colors only, so the text is safe in markup.
fn parse_hex_color(color: &str) -> Option<[u8; 3]> {
    let digits = color.strip_prefix('#')?;

    if !matches!(digits.len(), 3 | 6) || !digits.bytes().all(|byte| byte.is_ascii_hexdigit()) {
        return None;
    }

    let step = digits.len() / 3;
    let channel = |index: usize| {
        let value = u8::from_str_radix(&digits[index * step..(index + 1) * step], 16).ok()?;

        Some(if step == 1 { value * 17 } else { value })
    };

    Some([channel(0)?, channel(1)?, channel(2)?])
}

/// WCAG relative luminance.
fn luminance(color: [u8; 3]) -> f64 {
    let [red, green, blue] = color.map(|value| {
        let share = f64::from(value) / 255.0;

        if share <= 0.04045 {
            share / 12.92
        } else {
            ((share + 0.055) / 1.055).powf(2.4)
        }
    });

    0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/// Whether scanners can tell `color` from `background`: dark on light, at least 3:1.
fn is_readable(color: &str, background: &str) -> bool {
    let (Some(dark), Some(light)) = (parse_hex_color(color), parse_hex_color(background)) else {
        return false;
    };

    (luminance(light) + 0.05) / (luminance(dark) + 0.05) >= MIN_CONTRAST
}

/// Appends a clockwise rectangle with one radius per corner, from the top left one.
fn push_rect(path: &mut String, x: i32, y: i32, width: i32, height: i32, radii: [i32; 4]) {
    let [top_left, top_right, bottom_right, bottom_left] = radii;
    let arc = |radius: i32, dx: i32, dy: i32| {
        if radius > 0 {
            format!("a{radius} {radius} 0 0 1 {} {}", dx * radius, dy * radius)
        } else {
            String::new()
        }
    };

    let _ = write!(
        path,
        "M{} {y}h{}{}v{}{}h{}{}v{}{}z",
        x + top_left,
        width - top_left - top_right,
        arc(top_right, 1, 1),
        height - top_right - bottom_right,
        arc(bottom_right, -1, 1),
        bottom_right + bottom_left - width,
        arc(bottom_left, -1, -1),
        bottom_left + top_left - height,
        arc(top_left, 1, -1),
    );
}

/// Appends one shape for each dark module.
fn push_tiles(
    path: &mut String,
    is_dark: &impl Fn(i32, i32) -> bool,
    side: i32,
    inset: i32,
    radii: [i32; 4],
) {
    for y in 0..side {
        for x in 0..side {
            if is_dark(x, y) {
                let length = UNIT - inset * 2;

                push_rect(
                    path,
                    x * UNIT + inset,
                    y * UNIT + inset,
                    length,
                    length,
                    radii,
                );
            }
        }
    }
}

/// Appends one rounded bar for each vertical run of dark modules.
fn push_bars(path: &mut String, is_dark: &impl Fn(i32, i32) -> bool, side: i32) {
    for x in 0..side {
        let mut start = 0;

        while start < side {
            let mut end = start;

            while end < side && is_dark(x, end) {
                end += 1;
            }

            if end > start {
                push_rect(
                    path,
                    x * UNIT + 2,
                    start * UNIT + 1,
                    36,
                    (end - start) * UNIT - 2,
                    [18; 4],
                );
            }

            start = end + 1;
        }
    }
}

/// Appends the outline of each connected group of modules, so neighbors meet without hairline gaps.
/// Groups that touch only at a corner stay separate.
fn push_outlines(path: &mut String, is_dark: &impl Fn(i32, i32) -> bool, side: i32, radius: i32) {
    let mut visited = HashSet::new();

    for start_y in 0..side {
        for start_x in 0..side {
            if !is_dark(start_x, start_y)
                || is_dark(start_x, start_y - 1)
                || visited.contains(&(start_x, start_y))
            {
                continue;
            }

            let _ = write!(path, "M{} {}", start_x * UNIT + radius, start_y * UNIT);
            let (mut x, mut y, mut dx, mut dy, mut length) = (start_x, start_y, 1, 0, 0);

            // Walk the edge with the dark side on the right until it closes.
            loop {
                if dx == 1 {
                    visited.insert((x, y));
                }

                x += dx;
                y += dy;
                length += 1;

                // The two modules ahead: one continues the group, the other sits across the edge.
                let ahead_x = if dx == 1 || dy == -1 { x } else { x - 1 };
                let ahead_y = if dx == 1 || dy == 1 { y } else { y - 1 };
                let across_x = if dx == 1 || dy == 1 { x } else { x - 1 };
                let across_y = if dx == -1 || dy == 1 { y } else { y - 1 };
                let clockwise = !is_dark(ahead_x, ahead_y);

                if clockwise || is_dark(across_x, across_y) {
                    let turn = if clockwise { 1 } else { -1 };
                    let distance = length * UNIT - radius * 2;

                    if distance > 0 {
                        let _ = if dy == 0 {
                            write!(path, "h{}", dx * distance)
                        } else {
                            write!(path, "v{}", dy * distance)
                        };
                    }

                    if radius > 0 {
                        let _ = write!(
                            path,
                            "a{radius} {radius} 0 0 {} {} {}",
                            i32::from(clockwise),
                            (dx - dy * turn) * radius,
                            (dy + dx * turn) * radius,
                        );
                    }

                    (dx, dy) = (-dy * turn, dx * turn);
                    length = 0;
                }

                if x == start_x && y == start_y && dx == 1 {
                    break;
                }
            }

            path.push('z');
        }
    }
}

/// A position marker or alignment mark, with its top left module inside the quiet zone.
#[derive(Clone, Copy)]
struct Marker {
    x: i32,
    y: i32,
    /// Modules per side: 7 for a position marker, 5 for an alignment mark.
    size: i32,
    /// Corner that [`QRCodeCorners::Leaf`] keeps sharp, clockwise from the top left.
    sharp: usize,
}

impl Marker {
    /// Whether the marker covers the module at (`x`, `y`).
    const fn covers(self, x: i32, y: i32) -> bool {
        x >= self.x && x < self.x + self.size && y >= self.y && y < self.y + self.size
    }

    /// Appends a ring with a solid center. The hole relies on the even-odd fill rule.
    fn push(self, path: &mut String, corners: QRCodeCorners) {
        let radii = match (corners, self.size) {
            (QRCodeCorners::Square, _) => [0, 0, 0],
            (QRCodeCorners::Rounded, 7) => [88, 52, 32],
            (QRCodeCorners::Rounded, _) | (QRCodeCorners::Leaf, 5) => [56, 24, 12],
            (QRCodeCorners::Circle, 7) => [140, 100, 60],
            (QRCodeCorners::Circle, _) => [100, 60, 20],
            (QRCodeCorners::Leaf, _) => [80, 44, 28],
        };

        for (inset, radius) in (0..).zip(radii) {
            let side = (self.size - inset * 2) * UNIT;
            let mut corner_radii = [radius; 4];

            if corners == QRCodeCorners::Leaf {
                corner_radii[self.sharp] = 0;
            }

            push_rect(
                path,
                (self.x + inset) * UNIT,
                (self.y + inset) * UNIT,
                side,
                side,
                corner_radii,
            );
        }
    }
}

/// Position markers, then alignment marks from the top left.
fn find_markers(matrix: &QrMatrix, side: i32, quiet_zone: i32) -> Vec<Marker> {
    let far = side - quiet_zone - 7;
    let mut markers = vec![
        Marker {
            sharp: 2,
            size: 7,
            x: quiet_zone,
            y: quiet_zone,
        },
        Marker {
            sharp: 3,
            size: 7,
            x: far,
            y: quiet_zone,
        },
        Marker {
            sharp: 1,
            size: 7,
            x: quiet_zone,
            y: far,
        },
    ];
    let positions = matrix.alignment_positions();
    let last = positions.len().saturating_sub(1);

    for (row, &y) in positions.iter().enumerate() {
        for (column, &x) in positions.iter().enumerate() {
            // The position markers take these three places.
            if matches!((row, column), (0, 0))
                || (row, column) == (0, last)
                || (row, column) == (last, 0)
            {
                continue;
            }

            markers.push(Marker {
                sharp: 0,
                size: 5,
                x: quiet_zone + x - 2,
                y: quiet_zone + y - 2,
            });
        }
    }

    markers
}

/// Modules per side left out for the logo: an odd number, so it stays centered, with half a module of
/// margin on each side. At most 22% of the width, which spends under three quarters of the highest
/// error correction level in every version.
#[allow(clippy::cast_possible_truncation)]
fn logo_clearing(code_size: i32, logo_size: Option<f64>) -> i32 {
    let share = logo_size
        .filter(|size| size.is_finite())
        .map_or(0.2, |size| size.clamp(0.1, 0.22));
    let modules = (f64::from(code_size) * share + 1.0).ceil() as i32;

    if modules % 2 == 0 {
        modules + 1
    } else {
        modules
    }
}

/// Defines a gradient across the whole drawing and returns the fill that uses it.
fn push_gradient(
    svg: &mut String,
    gradient: QRCodeGradient,
    start: &str,
    end: &str,
    extent: i32,
) -> String {
    let (name, element, line) = match gradient {
        QRCodeGradient::Linear => (
            "linear",
            "linearGradient",
            format!(r#"x1="0" y1="0" x2="{extent}" y2="{extent}""#),
        ),
        QRCodeGradient::Radial => (
            "radial",
            "radialGradient",
            format!(r#"cx="{0}" cy="{0}" r="{0}""#, extent / 2),
        ),
    };
    let id = format!("lumen-qr-{name}-{}-{}-{extent}", &start[1..], &end[1..]);

    let _ = write!(
        svg,
        r#"<defs><{element} id="{id}" gradientUnits="userSpaceOnUse" {line}><stop stop-color="{start}"/><stop offset="1" stop-color="{end}"/></{element}></defs>"#
    );

    format!("url(#{id})")
}

/// Encodes and draws `value`. Returns `None` when it does not fit in a QR code.
pub(crate) fn draw_qr_code(value: &str, design: &QrDesign<'_>) -> Option<QrDrawing> {
    let quiet_zone = if design.quiet_zone > MAX_QUIET_ZONE {
        4
    } else {
        design.quiet_zone
    };
    // Version 3 is the smallest code that keeps a comfortable margin of error correction under a logo.
    let (level, min_version) = if design.logo {
        (QrErrorCorrection::High, 3)
    } else {
        (design.correction.level(), 1)
    };
    let matrix = encode_text(value, level, true, quiet_zone as usize, min_version).ok()?;
    let side = i32::try_from(matrix.size).ok()?;
    let quiet_zone = i32::try_from(quiet_zone).ok()?;
    let code_size = side - quiet_zone * 2;
    let clearing = if design.logo {
        logo_clearing(code_size, design.logo_size)
    } else {
        0
    };
    let clear_start = (side - clearing) / 2;
    let clear_end = clear_start + clearing;
    let is_cleared = |x: i32, y: i32| x.min(y) >= clear_start && x.max(y) < clear_end;

    // An alignment mark the logo cuts into is drawn as ordinary modules, so what is left still helps.
    let mut markers = find_markers(&matrix, side, quiet_zone);

    markers.retain(|marker| {
        clearing == 0
            || marker.x >= clear_end
            || marker.y >= clear_end
            || marker.x + marker.size <= clear_start
            || marker.y + marker.size <= clear_start
    });

    let is_dark = |x: i32, y: i32| {
        let (Ok(column), Ok(row)) = (usize::try_from(x), usize::try_from(y)) else {
            return false;
        };

        matrix.modules.get(row).and_then(|cells| cells.get(column)) == Some(&true)
            && !markers.iter().any(|marker| marker.covers(x, y))
            && !(clearing > 0 && is_cleared(x, y))
    };

    let background = design
        .background
        .filter(|background| is_readable(DEFAULT_COLOR, background))
        .unwrap_or(DEFAULT_BACKGROUND);
    let readable = |color: Option<&'_ str>| -> Option<String> {
        color
            .filter(|color| is_readable(color, background))
            .map(str::to_string)
    };
    let color = readable(design.color).unwrap_or_else(|| DEFAULT_COLOR.to_string());
    let extent = side * UNIT;
    let mut svg =
        format!(r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {extent} {extent}">"#);

    let fill = match readable(design.gradient_color) {
        Some(end) => push_gradient(&mut svg, design.gradient, &color, &end, extent),
        None => color,
    };

    let _ = write!(
        svg,
        r#"<rect fill="{background}" width="{extent}" height="{extent}"/><path fill="{fill}" d=""#
    );

    match design.shape {
        QRCodeShape::Square => push_outlines(&mut svg, &is_dark, side, 0),
        QRCodeShape::Fluid => push_outlines(&mut svg, &is_dark, side, 20),
        QRCodeShape::Bars => push_bars(&mut svg, &is_dark, side),
        QRCodeShape::Rounded => push_tiles(&mut svg, &is_dark, side, 1, [12; 4]),
        QRCodeShape::Dots => push_tiles(&mut svg, &is_dark, side, 0, [20; 4]),
        QRCodeShape::Leaf => push_tiles(&mut svg, &is_dark, side, 1, [18, 0, 18, 0]),
    }

    let corners = design.corners.unwrap_or(match design.shape {
        QRCodeShape::Square => QRCodeCorners::Square,
        QRCodeShape::Dots => QRCodeCorners::Circle,
        QRCodeShape::Leaf => QRCodeCorners::Leaf,
        QRCodeShape::Rounded | QRCodeShape::Fluid | QRCodeShape::Bars => QRCodeCorners::Rounded,
    });
    let corner_fill = readable(design.corner_color).unwrap_or(fill);

    let _ = write!(
        svg,
        r#""/><path fill="{corner_fill}" fill-rule="evenodd" d=""#
    );

    for marker in markers {
        marker.push(&mut svg, corners);
    }

    svg.push_str(r#""/></svg>"#);

    Some(QrDrawing {
        svg,
        background: background.to_string(),
        logo_width: design
            .logo
            .then(|| (f64::from(clearing - 1) / f64::from(side) * 10000.0).round() / 100.0),
    })
}
