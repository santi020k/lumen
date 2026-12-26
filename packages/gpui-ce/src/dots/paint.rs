//! Runs a dot scene in a window: its clock, its next frame and its paint.

use std::time::Duration;

use gpui::{
    App, Bounds, ColorExt as _, Context, Entity, Hsla, Pixels, Point, SharedString, Task,
    TransformationMatrix, Window, point, px, size,
};

use super::scene::{Clock, Dot, Frame, Ink, Pace, Scene};

/// Wait before the next slow frame. It is a little under 1/30 s, so the frame still makes the
/// second display refresh at 60 Hz and the fourth at 120 Hz.
const DRIFT_INTERVAL: Duration = Duration::from_millis(25);
/// Room around the window's visible area in which a scene already moves.
const NEARBY: Pixels = px(64.);

/// The theme colors of a scene.
#[derive(Clone, Copy)]
pub(super) struct Inks {
    pub(super) tone: Hsla,
    pub(super) second: Hsla,
    pub(super) spark: Hsla,
    pub(super) quiet: Hsla,
    pub(super) danger: Hsla,
}

impl Inks {
    /// The same color for every dot.
    pub(super) fn single(color: Hsla) -> Self {
        Self {
            tone: color,
            second: color,
            spark: color,
            quiet: color,
            danger: color,
        }
    }

    fn color(&self, ink: Ink) -> Hsla {
        match ink {
            Ink::Tone => self.tone,
            Ink::Second => self.second,
            Ink::Spark => self.spark,
            Ink::Quiet => self.quiet,
            Ink::Danger => self.danger,
        }
    }
}

/// A scene and what a window needs to run it, kept between frames by the element's id.
pub(super) struct Stage<S> {
    pub(super) scene: S,
    clock: Clock,
    /// Time since the stage appeared, on GPUI's clock so tests control it.
    now: Box<dyn Fn(&App) -> Duration>,
    /// Reused every frame, so a frame of thousands allocates nothing.
    dots: Vec<Dot>,
    next_drift: Option<Task<()>>,
}

impl<S: 'static> Stage<S> {
    pub(super) fn new(scene: S, cx: &App) -> Self {
        let start = cx.background_executor().now();
        Self {
            scene,
            clock: Clock::new(),
            now: Box::new(move |cx| {
                cx.background_executor()
                    .now()
                    .saturating_duration_since(start)
            }),
            dots: Vec::new(),
            next_drift: None,
        }
    }

    /// Starts the next frame and moves the scene to it.
    pub(super) fn step(&mut self, cx: &App, step: impl FnOnce(&mut S, Frame) -> Pace) -> Pace {
        let still = cx.reduce_motion();
        let frame = self.clock.tick((self.now)(cx), still);
        let pace = step(&mut self.scene, frame);
        self.clock.set_pace(pace, still)
    }

    /// Asks for the next slow frame. Each frame starts the wait again, so the scenes of a view keep
    /// sharing their frames instead of drawing it once each.
    fn drift(&mut self, cx: &mut Context<Self>) {
        self.next_drift = Some(cx.spawn(async move |stage, cx| {
            cx.background_executor().timer(DRIFT_INTERVAL).await;
            // The stage is gone when its element is.
            let _ = stage.update(cx, |_, cx| cx.notify());
        }));
    }
}

/// Whether part of `bounds`, or something close to it, is inside the area the window draws.
/// Nothing asks for frames outside it; scrolling back draws the window, which starts them again.
pub(super) fn is_nearby(bounds: Bounds<Pixels>, window: &Window) -> bool {
    let visible = window.content_mask().bounds;
    !bounds.is_empty() && !visible.is_empty() && visible.dilate(NEARBY).intersects(&bounds)
}

/// Moves a scene to the current moment, paints it from the top left corner of `bounds`, and asks
/// for the frame it needs next.
pub(super) fn run<S: Scene + 'static>(
    stage: &Entity<Stage<S>>,
    bounds: Bounds<Pixels>,
    inks: &Inks,
    window: &mut Window,
    cx: &mut App,
) {
    if !is_nearby(bounds, window) {
        return;
    }
    let mut pace = Pace::Rest;
    paint(stage, bounds, inks, window, cx, |stage, dots, cx| {
        pace = stage.step(cx, |scene, frame| scene.advance(frame, dots));
    });
    request(stage, pace, window, cx);
}

/// Asks for the next frame of a scene.
pub(super) fn request<S: 'static>(
    stage: &Entity<Stage<S>>,
    pace: Pace,
    window: &mut Window,
    cx: &mut App,
) {
    match pace {
        Pace::Rest => {}
        Pace::Drift => stage.update(cx, Stage::drift),
        // GPUI delivers these with the display, so a hidden window asks for nothing.
        Pace::Move => window.request_animation_frame(),
    }
}

/// Draws the view again after the current frame. GPUI ignores a plain notification while it draws.
pub(super) fn redraw<S: 'static>(stage: &Entity<Stage<S>>, cx: &mut App) {
    let stage = stage.clone();
    cx.defer(move |cx| stage.update(cx, |_, cx| cx.notify()));
}

/// Paints the dots that `fill` adds to an empty list.
pub(super) fn paint<S: 'static>(
    stage: &Entity<Stage<S>>,
    bounds: Bounds<Pixels>,
    inks: &Inks,
    window: &mut Window,
    cx: &mut App,
    fill: impl FnOnce(&mut Stage<S>, &mut Vec<Dot>, &App),
) {
    let dots = stage.update(cx, |stage, cx| {
        let mut dots = std::mem::take(&mut stage.dots);
        dots.clear();
        fill(stage, &mut dots, cx);
        dots
    });
    let device = Device {
        scale: f64::from(window.scale_factor()),
        origin: bounds.origin,
    };
    window.paint_layer(device.reach(&dots), |window| {
        for dot in &dots {
            // Painting fails only when the renderer can't store the tile, which shows no dots.
            let _ = device.paint(dot, inks.color(dot.ink), window, cx);
        }
    });
    stage.update(cx, |stage, _| stage.dots = dots);
}

/// A white disk with two texels of room around it. GPUI keeps one copy of each in its atlas, so a
/// dot is one instance of a sprite: it can sit between pixels, stretch and turn, which a quad
/// can't, and thousands of them take a single draw call.
struct Tile {
    /// Width in texels. GPUI samples two texels for each device pixel.
    texels: i16,
    key: &'static str,
    svg: &'static str,
}

macro_rules! tiles {
    ($($texels:literal $middle:literal $radius:literal),+ $(,)?) => {
        [$(Tile {
            texels: $texels,
            key: concat!("lumen-dot-", $texels),
            svg: concat!(
                r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 "#, $texels, " ", $texels,
                r#""><circle cx=""#, $middle, r#"" cy=""#, $middle, r#"" r=""#, $radius,
                r#""/></svg>"#
            ),
        }),+]
    };
}

const TILES: [Tile; 9] = tiles![
    8 4 2,
    12 6 4,
    16 8 6,
    24 12 10,
    32 16 14,
    48 24 22,
    64 32 30,
    128 64 62,
    256 128 126,
];
/// Furthest a tile grows before the next one takes over.
const LARGEST_STRETCH: f64 = 1.4;
/// Smallest radius of a dot in device pixels. A smaller one keeps this size and gets paler, so it
/// covers the same amount of light without flickering between pixels.
const SMALLEST_RADIUS: f64 = 0.75;

impl Tile {
    /// Width in device pixels.
    fn width(&self) -> f64 {
        f64::from(self.texels) / 2.
    }

    /// Radius of the disk in device pixels.
    fn radius(&self) -> f64 {
        self.width() / 2. - 1.
    }

    fn for_radius(radius: f64) -> &'static Self {
        TILES
            .iter()
            .find(|tile| tile.radius() * LARGEST_STRETCH >= radius)
            .unwrap_or(&TILES[TILES.len() - 1])
    }
}

/// The device pixels under a scene.
struct Device {
    scale: f64,
    origin: Point<Pixels>,
}

impl Device {
    /// The area the dots cover, which is where their layer paints.
    fn reach(&self, dots: &[Dot]) -> Bounds<Pixels> {
        let mut area: Option<(f64, f64, f64, f64)> = None;
        for dot in dots {
            let reach = dot.radius + 2.;
            let (left, top) = (dot.x - reach, dot.y - reach);
            let (right, bottom) = (dot.x + reach, dot.y + reach);
            area = Some(area.map_or((left, top, right, bottom), |area| {
                (
                    area.0.min(left),
                    area.1.min(top),
                    area.2.max(right),
                    area.3.max(bottom),
                )
            }));
        }
        let (left, top, right, bottom) = area.unwrap_or_default();
        Bounds::new(
            self.origin + point(px(single(left)), px(single(top))),
            size(px(single(right - left)), px(single(bottom - top))),
        )
    }

    fn paint(&self, dot: &Dot, color: Hsla, window: &mut Window, cx: &App) -> gpui::Result<()> {
        let radius = dot.radius * self.scale;
        let (wide, tall) = (
            radius.max(SMALLEST_RADIUS),
            (radius * dot.flatness).max(SMALLEST_RADIUS),
        );
        let coverage = radius / wide * (radius * dot.flatness / tall);
        let tile = Tile::for_radius(wide);
        let (stretch_x, stretch_y) = (wide / tile.radius(), tall / tile.radius());

        // GPUI places the tile on whole pixels; the matrix moves it the rest of the way.
        let x = (f64::from(self.origin.x) + dot.x) * self.scale;
        let y = (f64::from(self.origin.y) + dot.y) * self.scale;
        let half = tile.width() / 2.;
        let (left, top) = ((x - half).round(), (y - half).round());
        let (sin, cos) = dot.angle.sin_cos();
        let matrix = [
            [cos * stretch_x, -sin * stretch_y],
            [sin * stretch_x, cos * stretch_y],
        ];
        let (middle_x, middle_y) = (left + half, top + half);
        let moved = [
            x - matrix[0][0] * middle_x - matrix[0][1] * middle_y,
            y - matrix[1][0] * middle_x - matrix[1][1] * middle_y,
        ];
        let side = px(single(tile.width() / self.scale));
        window.paint_svg(
            Bounds::new(
                point(px(single(left / self.scale)), px(single(top / self.scale))),
                size(side, side),
            ),
            SharedString::new_static(tile.key),
            Some(tile.svg.as_bytes()),
            TransformationMatrix {
                rotation_scale: matrix.map(|row| row.map(single)),
                translation: moved.map(single),
            },
            color.opacity(single(dot.alpha * coverage)),
            cx,
        )
    }
}

/// GPUI paints with `f32`, and window coordinates fit it.
#[allow(
    clippy::cast_possible_truncation,
    reason = "a rounding error is far below a pixel"
)]
pub(super) fn single(value: f64) -> f32 {
    value as f32
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tiles_cover_every_radius_without_a_large_stretch() {
        for tenths in 8_u32..400 {
            let radius = f64::from(tenths) / 10.;
            let stretch = radius / Tile::for_radius(radius).radius();
            assert!(stretch <= LARGEST_STRETCH, "{radius} stretches {stretch}");
            assert!(
                stretch > 0.6 || radius < 1.,
                "{radius} shrinks to {stretch}"
            );
        }
        assert_eq!(Tile::for_radius(5_000.).texels, 256);
    }

    #[test]
    fn tiles_are_drawn_from_their_own_size() {
        for tile in &TILES {
            assert!(tile.key.ends_with(&tile.texels.to_string()));
            assert!(tile.svg.contains(&format!("0 0 {0} {0}", tile.texels)));
            assert!(tile.svg.contains(&format!("r=\"{}\"", tile.texels / 2 - 2)));
        }
    }
}
