//! The dot components without a window: where every dot sits, how it moves and how big it is at a
//! moment in time. This is a port of `packages/core/src/dot-model.ts`, checked against the numbers
//! the browser draws in `reference.txt`.
//!
//! This file is the same in `lumen-gpui` and `lumen-gpui-ce`; CI compares them.

use std::f64::consts::{PI, TAU};

/// Every still frame shows the same moment, so repainting one never makes it jump.
pub(crate) const STILL_TIME: f64 = 6.;

pub(crate) fn clamp(value: f64) -> f64 {
    value.clamp(0., 1.)
}

/// Smooth 0–1 ramp between two edges.
fn ramp(from: f64, to: f64, value: f64) -> f64 {
    let position = clamp((value - from) / (to - from));
    position * position * (3. - 2. * position)
}

/// Slow start, slow end.
fn ease(value: f64) -> f64 {
    if value < 0.5 {
        4. * value.powi(3)
    } else {
        1. - (2. - 2. * value).powi(3) / 2.
    }
}

/// 1 at zero, falling to nothing on both sides.
fn peak(value: f64) -> f64 {
    (-(value * value)).exp()
}

/// Share of the way to a target that a value covers in `elapsed` seconds.
pub(crate) fn approach(elapsed: f64, still: bool, rate: f64) -> f64 {
    if still {
        1.
    } else {
        1. - (-elapsed * rate).exp()
    }
}

/// Moves a value toward its target; a still frame lands on it at once.
pub(crate) fn follow(value: f64, target: f64, elapsed: f64, still: bool, rate: f64) -> f64 {
    if still || (target - value).abs() < 0.001 {
        target
    } else {
        value + (target - value) * approach(elapsed, still, rate)
    }
}

/// A repeatable random sequence, so a component looks the same after every resize.
pub(crate) struct Random(u32);

impl Random {
    pub(crate) fn new(seed: u32) -> Self {
        Self(seed)
    }

    fn draw(&mut self) -> f64 {
        self.0 = self.0.wrapping_add(0x6d2b_79f5);
        let state = self.0;
        let mut mixed = (state ^ (state >> 15)).wrapping_mul(1 | state);
        mixed ^= mixed.wrapping_add((mixed ^ (mixed >> 7)).wrapping_mul(0x3d | mixed));
        f64::from(mixed ^ (mixed >> 14)) / 4_294_967_296.
    }
}

/// A rounded, non-negative number of rows, columns or steps.
#[allow(
    clippy::cast_possible_truncation,
    clippy::cast_sign_loss,
    reason = "the cast saturates, and callers pass small counts"
)]
fn whole(value: f64) -> u32 {
    value as u32
}

/// A list length for ratios. Every layout stays far below `u32::MAX`.
fn ratio(length: usize) -> f64 {
    f64::from(u32::try_from(length).unwrap_or(u32::MAX))
}

#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub(crate) struct Area {
    pub(crate) left: f64,
    pub(crate) top: f64,
    pub(crate) right: f64,
    pub(crate) bottom: f64,
}

/// Distance from a point to the nearest rectangle; 0 inside one, infinite without any.
fn distance_to(areas: &[Area], x: f64, y: f64) -> f64 {
    areas.iter().fold(f64::INFINITY, |nearest, area| {
        let dx = (area.left - x).max(0.).max(x - area.right);
        let dy = (area.top - y).max(0.).max(y - area.bottom);
        nearest.min(dx.hypot(dy))
    })
}

// Field

/// From this lift on, a dot takes the tone instead of the quiet color.
pub(crate) const FIELD_LIT_LIFT: f64 = 0.3;
/// Pixels a pointer pushes the dots right under it.
pub(crate) const FIELD_PUSH_DISTANCE: f64 = 9.;
pub(crate) const FIELD_PUSH_RATE: f64 = 9.;
const FIELD_PUSH_REACH: f64 = 85.;
/// Ripples that run at once; a new one replaces the oldest.
pub(crate) const RIPPLE_LIMIT: usize = 4;
pub(crate) const RIPPLE_SECONDS: f64 = 2.2;
/// Pixels a second.
const RIPPLE_SPEED: f64 = 340.;
const MAX_FIELD_DOTS: f64 = 6_000.;

#[derive(Clone, Copy, Debug)]
pub(crate) struct FieldDot {
    pub(crate) x: f64,
    pub(crate) y: f64,
    /// How visible the dot is, from the calm zone and the edges.
    pub(crate) presence: f64,
    pub(crate) push_x: f64,
    pub(crate) push_y: f64,
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct Ripple {
    /// Seconds since the press.
    pub(crate) age: f64,
    pub(crate) x: f64,
    pub(crate) y: f64,
}

#[derive(Debug, Default)]
pub(crate) struct FieldLayout {
    pub(crate) dots: Vec<FieldDot>,
    pub(crate) gap: f64,
}

/// Places the lattice and fades it out around `quiet` areas, so words stay readable. `spacing` is
/// the smallest gap between dots.
pub(crate) fn layout_field(width: f64, height: f64, spacing: f64, quiet: &[Area]) -> FieldLayout {
    let gap = spacing.max((width * height / MAX_FIELD_DOTS).sqrt());
    let columns = whole((width / gap).ceil());
    let rows = whole((height / gap).ceil());
    let start_x = (width - (f64::from(columns) - 1.) * gap) / 2.;
    let start_y = (height - (f64::from(rows) - 1.) * gap) / 2.;
    let mut dots = Vec::new();
    for row in 0..rows {
        for column in 0..columns {
            let x = start_x + f64::from(column) * gap;
            let y = start_y + f64::from(row) * gap;
            let edge = clamp(x.min(width - x).min(y).min(height - y) / 48. + 0.3);
            let presence = edge * ramp(10., 96., distance_to(quiet, x, y));
            if presence > 0.04 {
                dots.push(FieldDot {
                    x,
                    y,
                    presence,
                    push_x: 0.,
                    push_y: 0.,
                });
            }
        }
    }
    FieldLayout { dots, gap }
}

/// How far the slow wave and the ripples raise a dot; about 0 to 1.7.
pub(crate) fn field_lift(x: f64, y: f64, time: f64, ripples: &[Ripple]) -> f64 {
    let swell = (x * 0.011 + time * 0.55 + 1.6 * (y * 0.013 - time * 0.4).sin()).sin();
    let wave = 0.5 + 0.5 * swell * (y * 0.012 + time * 0.3).cos();
    ripples.iter().fold(wave * wave * 0.85, |lift, ripple| {
        let distance = (x - ripple.x).hypot(y - ripple.y);
        lift + 0.9
            * peak((distance - ripple.age * RIPPLE_SPEED) / 30.)
            * (1. - ripple.age / RIPPLE_SECONDS)
    })
}

/// How strongly a pointer at this distance raises and pushes a dot.
pub(crate) fn field_near(distance: f64) -> f64 {
    peak(distance / FIELD_PUSH_REACH)
}

pub(crate) fn field_alpha(lift: f64) -> f64 {
    if lift > 0.62 { 0.9 } else { 0.3 + 0.35 * lift }
}

pub(crate) fn field_radius(presence: f64, gap: f64, lift: f64) -> f64 {
    presence * gap * (0.07 + 0.27 * lift.min(1.25))
}

// Surface

/// How scattered the lattice rests while pending, ready and after an error, which keeps a slightly
/// loose edge.
pub(crate) const PENDING_SCATTER: f64 = 1.;
pub(crate) const READY_SCATTER: f64 = 0.;
pub(crate) const ERROR_SCATTER: f64 = 0.14;
pub(crate) const FAILURE_RATE: f64 = 5.;
/// Follow rate of the scatter while pending.
pub(crate) const LOOSE_RATE: f64 = 2.6;
/// Follow rate of the scatter toward a result.
pub(crate) const SETTLE_RATE: f64 = 2.2;
/// Below this scatter the finished content shows.
pub(crate) const SETTLED_SCATTER: f64 = 0.2;
const MAX_SURFACE_DOTS: f64 = 3_600.;

#[derive(Clone, Copy, Debug)]
pub(crate) struct SurfaceDot {
    pub(crate) x: f64,
    pub(crate) y: f64,
    /// Distance a stray dot leaves the surface, or 0 for a dot that stays.
    drift: f64,
    /// Below 0.5 the tone, below 0.78 its companion, above that the spark color.
    pub(crate) hue: f64,
    pub(crate) phase: f64,
    scale: f64,
    speed: f64,
}

#[derive(Debug, Default)]
pub(crate) struct SurfaceLayout {
    pub(crate) dots: Vec<SurfaceDot>,
    pub(crate) gap: f64,
}

fn is_outside_corner(x: f64, y: f64, width: f64, height: f64, radius: f64) -> bool {
    let dx = (radius - x).max(x - (width - radius)).max(0.);
    let dy = (radius - y).max(y - (height - radius)).max(0.);
    dx * dx + dy * dy > radius * radius
}

/// A regular lattice over the surface, with seeded variation for size, tumble and stray dust.
pub(crate) fn layout_surface(width: f64, height: f64, radius: f64) -> SurfaceLayout {
    let gap = (width / 60.)
        .clamp(5., 9.)
        .max((width * height / MAX_SURFACE_DOTS).sqrt());
    let columns = whole((width / gap).round()).max(1);
    let rows = whole((height / gap).round()).max(1);
    let corner = radius.min(width / 2.).min(height / 2.);
    let mut random = Random::new(7);
    let mut dots = Vec::new();
    for row in 0..rows {
        for column in 0..columns {
            let x = (f64::from(column) + 0.5) * width / f64::from(columns);
            let y = (f64::from(row) + 0.5) * height / f64::from(rows);
            let dot = SurfaceDot {
                x,
                y,
                drift: if random.draw() < 0.13 {
                    random.draw()
                } else {
                    0.
                },
                hue: random.draw(),
                phase: random.draw() * TAU,
                scale: random.draw(),
                speed: 0.6 + random.draw() * 0.9,
            };
            if corner <= 0. || !is_outside_corner(x, y, width, height, corner) {
                dots.push(dot);
            }
        }
    }
    SurfaceLayout { dots, gap }
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct SurfaceMoment {
    pub(crate) width: f64,
    pub(crate) height: f64,
    pub(crate) gap: f64,
    /// 1 is fully loose, 0 is settled.
    pub(crate) scatter: f64,
    pub(crate) time: f64,
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct SurfacePlacement {
    pub(crate) x: f64,
    pub(crate) y: f64,
    pub(crate) radius: f64,
    /// Height of the tumbling dot as a share of its width.
    pub(crate) flatness: f64,
    pub(crate) alpha: f64,
}

/// How loose a dot is; the right edge of the surface lets go first.
fn surface_looseness(dot: &SurfaceDot, moment: &SurfaceMoment) -> f64 {
    clamp(moment.scatter * 1.7 - (1. - dot.x / moment.width) * 0.7)
}

/// Places one dot for a moment.
pub(crate) fn place_surface_dot(dot: &SurfaceDot, moment: &SurfaceMoment) -> SurfacePlacement {
    let SurfaceMoment {
        width,
        height,
        gap,
        time,
        ..
    } = *moment;
    let loose = surface_looseness(dot, moment);
    let flow = (dot.x * 0.018 + time * 0.8).sin() * (dot.y * 0.022 - time * 0.6).cos();
    let turn = time * dot.speed + dot.phase;
    let mut x = dot.x + loose * gap * (turn.cos() * 0.42 * dot.scale + flow * 0.5);
    let mut y = dot.y + loose * gap * ((turn * 0.9).sin() * 0.42 * dot.scale + flow * 0.35);
    if dot.drift > 0. {
        let from_x = dot.x / width - 0.5;
        let from_y = dot.y / height - 0.5;
        let length = from_x.hypot(from_y);
        let length = if length > 0. { length } else { 1. };
        let reach = width.max(height) * 0.2;
        let sway = 0.75 + 0.25 * (time * 0.7 + dot.phase).sin();
        let away = loose * dot.drift * dot.drift * reach * sway;
        x += from_x / length * away;
        y += from_y / length * away;
    }
    let sweep = (time * 0.42) % 2.3 - 0.4;
    let light = peak(((dot.x + dot.y * 0.45) / width - sweep) * 5.) * loose;
    let twinkle = (0.5 + 0.5 * (time * 1.8 * dot.speed + dot.phase).sin()).powi(2);
    let stray = if dot.drift > 0. { 0.15 } else { 0. };
    SurfacePlacement {
        x,
        y,
        radius: gap
            * (0.4 * (1. - loose) + loose * (0.1 + 0.3 * twinkle * dot.scale + 0.16 * light)),
        flatness: 1. - loose * 0.75 * (time * 1.2 * dot.speed + dot.phase).sin().abs(),
        alpha: (0.35 + 0.35 * twinkle + 0.5 * light - stray).clamp(0.15, 1.),
    }
}

/// Sideways offset of the whole surface while it turns into an error; `failure` runs from 0 to 1.
pub(crate) fn surface_shake(failure: f64, time: f64) -> f64 {
    (time * 34.).sin() * failure * (1. - failure) * 16.
}

// Shape

/// Seconds a new dot takes to appear, so the first shape doesn't start as a box of loose dots.
const APPEAR_SECONDS: f64 = 0.35;
/// Seconds one dot travels.
pub(crate) const FLIGHT_SECONDS: f64 = 0.95;
/// Seconds until the last dot of a change leaves.
pub(crate) const LONGEST_DELAY: f64 = 0.8;
const SHAPE_PUSH_DISTANCE: f64 = 40.;
pub(crate) const SHAPE_PUSH_RATE: f64 = 10.;
const SHAPE_PUSH_REACH: f64 = 96.;
/// Dot radius as a share of the gap.
pub(crate) const SHAPE_RADIUS: f64 = 0.38;
pub(crate) const SHAPE_RESIZE_RATE: f64 = 5.;
const MAX_SHAPE_DOTS: usize = 5_000;
/// Exact dot counts outside these bounds are clamped, so a caller can't request unbounded work.
const COUNT_BOUNDS: (usize, usize) = (40, 5_000);

pub(crate) fn clamp_count(count: usize) -> usize {
    count.clamp(COUNT_BOUNDS.0, COUNT_BOUNDS.1)
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct DotPoint {
    pub(crate) x: f64,
    pub(crate) y: f64,
}

fn hex_points(
    mask: &impl Fn(f64, f64) -> bool,
    width: f64,
    height: f64,
    gap: f64,
    limit: usize,
) -> Vec<DotPoint> {
    let mut points = Vec::new();
    let row_gap = gap * 0.866;
    let mut row = 0_u32;
    while f64::from(row) * row_gap < height && points.len() <= limit {
        let y = f64::from(row) * row_gap + gap / 2.;
        let mut x = if row.is_multiple_of(2) { gap / 2. } else { gap };
        while x < width {
            if mask(x, y) {
                points.push(DotPoint { x, y });
            }
            x += gap;
        }
        row += 1;
    }
    points
}

/// Space between dots for a text size, before a count tightens it.
pub(crate) fn shape_gap(font_size: f64) -> f64 {
    (font_size / 22.).clamp(3.2, 14.)
}

#[derive(Debug)]
pub(crate) struct ShapeLayout {
    pub(crate) points: Vec<DotPoint>,
    pub(crate) gap: f64,
}

/// Fills a shape with a hexagonal lattice. With `count` the lattice tightens until the shape holds
/// exactly that many dots; a shape too small for them gets as many as fit.
pub(crate) fn layout_shape(
    mask: &impl Fn(f64, f64) -> bool,
    width: f64,
    height: f64,
    count: Option<usize>,
    start_gap: f64,
) -> ShapeLayout {
    let Some(count) = count else {
        let mut gap = start_gap;
        let mut points = hex_points(mask, width, height, gap, MAX_SHAPE_DOTS);
        while points.len() > MAX_SHAPE_DOTS {
            gap *= 1.2;
            points = hex_points(mask, width, height, gap, MAX_SHAPE_DOTS);
        }
        return ShapeLayout { points, gap };
    };

    let mut low: f64 = 1.5;
    let mut high = low.max((width * height / ratio(count)).sqrt() * 2.);
    let mut gap = low;
    let mut points = Vec::new();
    for _ in 0..14 {
        let middle = f64::midpoint(low, high);
        let found = hex_points(mask, width, height, middle, MAX_SHAPE_DOTS * 4);
        if found.len() >= count {
            points = found;
            gap = middle;
            low = middle;
        } else {
            high = middle;
        }
    }
    if points.is_empty() {
        points = hex_points(mask, width, height, gap, MAX_SHAPE_DOTS);
    }

    // Remove the few extra dots evenly instead of from one side.
    if points.len() > count {
        let every = ratio(points.len()) / ratio(points.len() - count);
        let mut index = 0_u32;
        points.retain(|_| {
            let kept = whole(f64::from(index + 1) / every) == whole(f64::from(index) / every);
            index += 1;
            kept
        });
        points.truncate(count);
    }
    ShapeLayout { points, gap }
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct ShapeDot {
    bend: f64,
    delay: f64,
    from_x: f64,
    from_y: f64,
    pub(crate) home_x: f64,
    pub(crate) home_y: f64,
    /// Rises from 0 to 1 as a new dot sets off. Dots of an earlier shape keep theirs.
    pub(crate) opacity: f64,
    pub(crate) push_x: f64,
    pub(crate) push_y: f64,
    pub(crate) x: f64,
    pub(crate) y: f64,
}

/// Sends the dots of the previous shape, or loose ones the first time, to the points of a new one.
pub(crate) fn gather_shape(
    mut points: Vec<DotPoint>,
    previous: &[ShapeDot],
    width: f64,
    height: f64,
    random: &mut Random,
) -> Vec<ShapeDot> {
    points.sort_by(|first, second| first.x.total_cmp(&second.x));
    let total = points.len();
    points
        .iter()
        .enumerate()
        .map(|(index, point)| {
            let origin = previous.get(index * previous.len() / total);
            let bend = (random.draw() - 0.5) * height * 0.7;
            let delay = random.draw() * 0.45 + ratio(index) / ratio(total) * 0.35;
            let from_x = origin.map_or_else(|| width * random.draw(), |dot| dot.x);
            let from_y = origin.map_or_else(|| height * (random.draw() * 1.6 - 0.3), |dot| dot.y);
            // A dot waits where it starts, so a second layout before the first frame still finds it
            // loose.
            ShapeDot {
                bend,
                delay,
                from_x,
                from_y,
                home_x: point.x,
                home_y: point.y,
                opacity: origin.map_or(0., |dot| dot.opacity),
                push_x: 0.,
                push_y: 0.,
                x: from_x,
                y: from_y,
            }
        })
        .collect()
}

/// Moves a dot along its curve; `age` is the number of seconds since the shape changed.
pub(crate) fn move_shape_dot(dot: &mut ShapeDot, age: f64) {
    let travel = ease(clamp((age - dot.delay) / FLIGHT_SECONDS));
    // A dot never fades back, so a shape that is laid out again in flight doesn't blink.
    dot.opacity = dot.opacity.max(clamp((age - dot.delay) / APPEAR_SECONDS));
    dot.x = dot.from_x + (dot.home_x - dot.from_x) * travel;
    dot.y = dot.from_y + (dot.home_y - dot.from_y) * travel + (travel * PI).sin() * dot.bend;
}

/// Pixels a pointer at this distance pushes a dot away.
pub(crate) fn shape_push(distance: f64) -> f64 {
    if distance < SHAPE_PUSH_REACH {
        (1. - distance / SHAPE_PUSH_REACH).powi(2) * SHAPE_PUSH_DISTANCE
    } else {
        0.
    }
}

// Status

/// Diameter of a mark dot, in lattice cells.
pub(crate) const MARK_DIAMETER: f64 = 0.92;
/// Seconds of one loading loop.
const PULSE_SECONDS: f64 = 1.6;
/// Diameter of a resting dot, in lattice cells.
pub(crate) const REST_DIAMETER: f64 = 0.2;
pub(crate) const REST_OPACITY: f64 = 0.35;
/// Seconds a dot takes to join or leave a result.
pub(crate) const SETTLE_SECONDS: f64 = 0.45;
/// Seconds each step waits before it settles.
pub(crate) const STEP_DELAY: f64 = 0.016;
/// Steps of the clockwise orbit; the ring dots share them by angle.
const ORBIT_STEPS: u32 = 16;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Pattern {
    Ripple,
    Orbit,
    Scan,
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct LatticeDot {
    pub(crate) column: u32,
    pub(crate) row: u32,
    /// Position in the loading loop; `None` rests.
    pub(crate) step: Option<u32>,
    /// Whether this dot draws the check.
    pub(crate) check: bool,
    /// Whether this dot draws the cross.
    pub(crate) cross: bool,
}

#[derive(Debug)]
pub(crate) struct Lattice {
    pub(crate) dots: Vec<LatticeDot>,
    /// Dots per side.
    pub(crate) grid: u32,
    /// Steps in one loop.
    pub(crate) steps: u32,
}

const SMALL_CHECK: [&str; 5] = [".....", "....#", "#..#.", ".##..", "....."];
const SMALL_CROSS: [&str; 5] = ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"];
const LARGE_CHECK: [&str; 9] = [
    ".........",
    "........#",
    ".......##",
    "......##.",
    "#....##..",
    "##..##...",
    ".####....",
    "..##.....",
    ".........",
];
const LARGE_CROSS: [&str; 9] = [
    ".........",
    ".#.....#.",
    "..#...#..",
    "...#.#...",
    "....#....",
    "...#.#...",
    "..#...#..",
    ".#.....#.",
    ".........",
];

fn pattern_step(pattern: Pattern, column: u32, row: u32, grid: u32) -> Option<u32> {
    let middle = (f64::from(grid) - 1.) / 2.;
    let x = f64::from(column) - middle;
    let y = f64::from(row) - middle;
    let distance = x.hypot(y);
    match pattern {
        Pattern::Scan => Some(column),
        Pattern::Ripple => Some(whole((distance * 2.).round())),
        // The orbit is a ring: its corners and center rest.
        Pattern::Orbit if distance > middle + 0.5 || distance < middle * 0.45 => None,
        Pattern::Orbit => {
            let turn = x.atan2(-y) / TAU;
            let steps = f64::from(ORBIT_STEPS);
            Some(whole((turn + 1. + 0.5 / steps) * steps) % ORBIT_STEPS)
        }
    }
}

/// Lists the lattice row by row. The small size keeps five dots a side so it reads inline.
pub(crate) fn lattice(pattern: Pattern, is_small: bool) -> Lattice {
    let (grid, check, cross): (u32, &[&str], &[&str]) = if is_small {
        (5, &SMALL_CHECK, &SMALL_CROSS)
    } else {
        (9, &LARGE_CHECK, &LARGE_CROSS)
    };
    let mut dots = Vec::new();
    for (row, (check, cross)) in (0..grid).zip(check.iter().zip(cross)) {
        for (column, (check, cross)) in (0..grid).zip(check.bytes().zip(cross.bytes())) {
            dots.push(LatticeDot {
                column,
                row,
                step: pattern_step(pattern, column, row, grid),
                check: check == b'#',
                cross: cross == b'#',
            });
        }
    }
    let side = f64::from(grid - 1);
    let steps = match pattern {
        Pattern::Orbit => ORBIT_STEPS,
        Pattern::Scan => grid,
        Pattern::Ripple => whole(side.hypot(side).round()) + 1,
    };
    Lattice { dots, grid, steps }
}

/// Diameter of a loading dot, in cells. `time` is in seconds.
pub(crate) fn pulse_status(step: Option<u32>, steps: u32, time: f64) -> f64 {
    let Some(step) = step else {
        return REST_DIAMETER;
    };
    let turns = time / PULSE_SECONDS - f64::from(step) / f64::from(steps);
    let phase = turns - turns.floor();
    if phase >= 0.6 {
        return REST_DIAMETER;
    }
    let rise = if phase < 0.22 {
        phase / 0.22
    } else {
        1. - (phase - 0.22) / 0.38
    };
    REST_DIAMETER + (MARK_DIAMETER - REST_DIAMETER) * (0.5 - 0.5 * (rise * PI).cos())
}

/// Diameter of a loading dot under reduced motion, where the pattern reads as a gradient of sizes.
pub(crate) fn still_status(step: Option<u32>, steps: u32) -> f64 {
    0.18 + 0.62 * f64::from(step.unwrap_or(0)) / f64::from(steps)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Tolerance for positions; everything else uses [`EXACT`].
    const PLACE: f64 = 0.01;
    const EXACT: f64 = 0.001;

    fn numbers(list: &str) -> Vec<f64> {
        list.split(',')
            .map(|number| number.parse().expect("reference values are numbers"))
            .collect()
    }

    /// Runs `check` for each case of a name and fails when the reference has none.
    fn each(name: &str, mut check: impl FnMut(&[f64], &[f64])) {
        let mut cases = 0;
        for line in include_str!("reference.txt").lines() {
            let mut parts = line.split('|');
            if parts.next() == Some(name) {
                let input = numbers(parts.next().expect("inputs"));
                let output = numbers(parts.next().expect("outputs"));
                check(&input, &output);
                cases += 1;
            }
        }
        assert!(cases > 0, "no reference case is named {name}");
    }

    #[track_caller]
    fn near(actual: f64, expected: f64, tolerance: f64) {
        assert!(
            (actual - expected).abs() <= tolerance,
            "{actual} is not within {tolerance} of {expected}"
        );
    }

    fn index(value: f64) -> usize {
        usize::try_from(whole(value)).expect("an index fits")
    }

    #[test]
    fn covers_every_reference_case() {
        let known = [
            "random",
            "follow",
            "field-layout",
            "field-lift",
            "field-near",
            "surface-layout",
            "surface-dot",
            "surface-shake",
            "shape-layout",
            "shape-dot",
            "shape-push",
            "status-lattice",
            "status-pulse",
        ];
        for line in include_str!("reference.txt").lines() {
            let name = line.split('|').next().unwrap_or_default();
            assert!(known.contains(&name), "{name} has no test");
        }
    }

    #[test]
    fn random_matches_the_reference() {
        each("random", |input, output| {
            let mut random = Random::new(whole(input[0]));
            for expected in output {
                near(random.draw(), *expected, EXACT);
            }
        });
    }

    #[test]
    fn follow_matches_the_reference() {
        each("follow", |input, output| {
            let next = follow(input[0], input[1], input[2], false, input[3]);
            near(next, output[0], EXACT);
        });
        near(follow(1., 0., 0.016, true, 2.2), 0., 0.);
    }

    #[test]
    fn field_layout_matches_the_reference() {
        each("field-layout", |input, output| {
            let spacing = [22., 16., 12.][index(input[2])];
            let quiet: Vec<Area> = input[3..]
                .as_chunks::<4>()
                .0
                .iter()
                .map(|edges| Area {
                    left: edges[0],
                    top: edges[1],
                    right: edges[2],
                    bottom: edges[3],
                })
                .collect();
            let layout = layout_field(input[0], input[1], spacing, &quiet);
            near(layout.gap, output[0], EXACT);
            assert_eq!(layout.dots.len(), index(output[1]));
            for expected in output[2..].as_chunks::<4>().0 {
                let dot = layout.dots[index(expected[0])];
                near(dot.x, expected[1], PLACE);
                near(dot.y, expected[2], PLACE);
                near(dot.presence, expected[3], EXACT);
            }
        });
    }

    #[test]
    fn field_lift_matches_the_reference() {
        each("field-lift", |input, output| {
            let ripples: Vec<Ripple> = input[3..]
                .as_chunks::<3>()
                .0
                .iter()
                .map(|ripple| Ripple {
                    age: ripple[0],
                    x: ripple[1],
                    y: ripple[2],
                })
                .collect();
            let lift = field_lift(input[0], input[1], input[2], &ripples);
            near(lift, output[0], EXACT);
            near(field_alpha(lift), output[1], EXACT);
            near(field_radius(1., 16., lift), output[2], EXACT);
        });
        each("field-near", |input, output| {
            near(field_near(input[0]), output[0], EXACT);
        });
    }

    #[test]
    fn surface_layout_matches_the_reference() {
        each("surface-layout", |input, output| {
            let layout = layout_surface(input[0], input[1], input[2]);
            near(layout.gap, output[0], EXACT);
            assert_eq!(layout.dots.len(), index(output[1]));
            for expected in output[2..].as_chunks::<8>().0 {
                let dot = layout.dots[index(expected[0])];
                near(dot.x, expected[1], PLACE);
                near(dot.y, expected[2], PLACE);
                near(dot.drift, expected[3], EXACT);
                near(dot.hue, expected[4], EXACT);
                near(dot.phase, expected[5], EXACT);
                near(dot.scale, expected[6], EXACT);
                near(dot.speed, expected[7], EXACT);
            }
        });
    }

    #[test]
    fn surface_motion_matches_the_reference() {
        each("surface-dot", |input, output| {
            let layout = layout_surface(input[0], input[1], input[2]);
            let moment = SurfaceMoment {
                width: input[0],
                height: input[1],
                gap: layout.gap,
                scatter: input[4],
                time: input[5],
            };
            let dot = &layout.dots[index(input[3])];
            let placed = place_surface_dot(dot, &moment);
            near(placed.x, output[0], PLACE);
            near(placed.y, output[1], PLACE);
            near(placed.radius, output[2], EXACT);
            near(placed.flatness, output[3], EXACT);
            near(placed.alpha, output[4], EXACT);
            near(surface_looseness(dot, &moment), output[5], EXACT);
        });
        each("surface-shake", |input, output| {
            near(surface_shake(input[0], input[1]), output[0], EXACT);
        });
    }

    /// The reference mask is a centered circle.
    fn circle(input: &[f64]) -> ShapeLayout {
        let (width, height, radius) = (input[0], input[1], input[2]);
        let count = (input[3] > 0.).then(|| index(input[3]));
        layout_shape(
            &|x, y| (x - width / 2.).hypot(y - height / 2.) <= radius,
            width,
            height,
            count,
            input[4],
        )
    }

    #[test]
    fn shape_layout_matches_the_reference() {
        each("shape-layout", |input, output| {
            let layout = circle(input);
            near(layout.gap, output[0], EXACT);
            assert_eq!(layout.points.len(), index(output[1]));
            for expected in output[2..].as_chunks::<3>().0 {
                let point = layout.points[index(expected[0])];
                near(point.x, expected[1], PLACE);
                near(point.y, expected[2], PLACE);
            }
        });
    }

    #[test]
    fn shape_motion_matches_the_reference() {
        each("shape-dot", |input, output| {
            let points = circle(input).points;
            let mut dots = gather_shape(points, &[], input[0], input[1], &mut Random::new(11));
            let dot = &mut dots[index(input[5])];
            move_shape_dot(dot, input[6]);
            near(dot.bend, output[0], PLACE);
            near(dot.delay, output[1], EXACT);
            near(dot.from_x, output[2], PLACE);
            near(dot.from_y, output[3], PLACE);
            near(dot.x, output[4], PLACE);
            near(dot.y, output[5], PLACE);
        });
        each("shape-push", |input, output| {
            near(shape_push(input[0]), output[0], PLACE);
        });
    }

    #[test]
    fn a_new_shape_starts_where_the_last_dots_are() {
        let line = |count: u32, y: f64| -> Vec<DotPoint> {
            (0..count)
                .map(|x| DotPoint { x: f64::from(x), y })
                .collect()
        };
        let mut random = Random::new(11);
        let mut first = gather_shape(line(10, 0.), &[], 10., 10., &mut random);
        let next = gather_shape(line(20, 5.), &first, 10., 10., &mut random);
        assert_eq!(next.len(), 20);
        near(next[10].x, first[5].x, 0.);
        near(next[10].y, first[5].y, 0.);
        near(next[10].home_y, 5., 0.);
        // Loose dots wait where they start, not at home, and can't be seen yet.
        for dot in &mut first {
            near(dot.x, dot.from_x, 0.);
            near(dot.y, dot.from_y, 0.);
            near(dot.opacity, 0., 0.);
            move_shape_dot(dot, dot.delay + APPEAR_SECONDS / 2.);
            near(dot.opacity, 0.5, 1e-9);
        }
        // The next shape starts with the opacity they reached, and never lowers it.
        for mut dot in gather_shape(line(20, 5.), &first, 10., 10., &mut random) {
            near(dot.opacity, 0.5, 1e-9);
            move_shape_dot(&mut dot, 0.);
            near(dot.opacity, 0.5, 1e-9);
            move_shape_dot(&mut dot, f64::INFINITY);
            near(dot.opacity, 1., 0.);
        }
    }

    #[test]
    fn status_matches_the_reference() {
        let step = |value: f64| (value >= 0.).then(|| whole(value));
        each("status-lattice", |input, output| {
            let pattern = [Pattern::Ripple, Pattern::Orbit, Pattern::Scan][index(input[0])];
            let grid = whole(input[1]);
            let lattice = lattice(pattern, grid == 5);
            assert_eq!(lattice.grid, grid);
            assert_eq!(lattice.steps, whole(output[0]));
            assert_eq!(lattice.dots.len() * 2, output.len() - 1);
            for (dot, expected) in lattice.dots.iter().zip(output[1..].as_chunks::<2>().0) {
                assert_eq!(dot.step, step(expected[0]));
                let mark = u32::from(dot.check) + 2 * u32::from(dot.cross);
                assert_eq!(mark, whole(expected[1]));
            }
        });
        each("status-pulse", |input, output| {
            let (place, steps) = (step(input[0]), whole(input[1]));
            near(pulse_status(place, steps, input[2]), output[0], EXACT);
            near(still_status(place, steps), output[1], EXACT);
        });
    }

    #[test]
    fn counts_and_gaps_stay_in_bounds() {
        assert_eq!(clamp_count(1), 40);
        assert_eq!(clamp_count(usize::MAX), 5_000);
        near(shape_gap(1.), 3.2, 0.);
        near(shape_gap(10_000.), 14., 0.);
        let full = layout_shape(&|_, _| true, 4_000., 4_000., None, 3.2);
        assert!(full.points.len() <= MAX_SHAPE_DOTS);
        let empty = layout_shape(&|_, _| false, 100., 100., Some(100), 3.2);
        assert!(empty.points.is_empty());
    }
}
