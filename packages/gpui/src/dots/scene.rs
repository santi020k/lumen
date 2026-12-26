//! What each dot component remembers between frames, and the dots it shows in one. A scene knows
//! nothing about windows: its component places it, tells it what changed and draws what it returns.
//!
//! This file is the same in `lumen-gpui` and `lumen-gpui-ce`; CI compares them.

use std::time::Duration;

use super::model::{
    self, Area, ERROR_SCATTER, FAILURE_RATE, FIELD_LIT_LIFT, FIELD_PUSH_DISTANCE, FIELD_PUSH_RATE,
    FLIGHT_SECONDS, FieldLayout, LONGEST_DELAY, LOOSE_RATE, Lattice, LatticeDot, MARK_DIAMETER,
    PENDING_SCATTER, Pattern, READY_SCATTER, REST_DIAMETER, REST_OPACITY, RIPPLE_LIMIT,
    RIPPLE_SECONDS, Random, Ripple, SETTLE_RATE, SETTLE_SECONDS, SETTLED_SCATTER, SHAPE_PUSH_RATE,
    SHAPE_RADIUS, SHAPE_RESIZE_RATE, STEP_DELAY, STILL_TIME, ShapeDot, ShapeLayout, SurfaceLayout,
    SurfaceMoment,
};

/// Longest step between two frames, so a window that was hidden doesn't jump.
const MAX_ELAPSED: f64 = 0.05;
/// Seconds a status dot takes to change its opacity.
const FADE_SECONDS: f64 = 0.3;
/// Seconds the finished content of a surface takes to appear.
const REVEAL_SECONDS: f64 = 0.35;
/// The CSS `ease` curve.
const EASE: [f64; 4] = [0.25, 0.1, 0.25, 1.];

/// The part of the theme that colors a dot.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Ink {
    Tone,
    /// The companion color of loose surface dots.
    Second,
    /// The rare spark color of loose surface dots.
    Spark,
    Quiet,
    Danger,
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct Dot {
    pub(crate) ink: Ink,
    pub(crate) x: f64,
    pub(crate) y: f64,
    pub(crate) radius: f64,
    pub(crate) alpha: f64,
    /// Height of a tumbling dot as a share of its width.
    pub(crate) flatness: f64,
    /// Turn of a flat dot, in radians.
    pub(crate) angle: f64,
}

impl Dot {
    fn round(ink: Ink, x: f64, y: f64, radius: f64, alpha: f64) -> Self {
        Self {
            ink,
            x,
            y,
            radius,
            alpha,
            flatness: 1.,
            angle: 0.,
        }
    }

    /// Whether the dot is large and opaque enough to see.
    fn is_visible(&self) -> bool {
        self.radius >= 0.15 && self.alpha >= 0.025
    }
}

/// Adds a dot that can be seen.
fn show(dots: &mut Vec<Dot>, dot: Dot) {
    if dot.is_visible() {
        dots.push(dot);
    }
}

/// How soon a scene needs its next frame.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Pace {
    /// Nothing moves until an input changes.
    Rest,
    /// Slow motion, fine at about 30 frames a second.
    Drift,
    /// Fast motion, at the full frame rate.
    Move,
}

#[derive(Clone, Copy, Debug)]
pub(crate) struct Frame {
    /// Seconds since the previous frame; 0 when still.
    pub(crate) elapsed: f64,
    /// Seconds on the scene's clock.
    pub(crate) time: f64,
    /// Show the finished state instead of moving toward it.
    pub(crate) still: bool,
}

/// A scene that moves and draws in one go.
pub(crate) trait Scene {
    /// Moves the scene to `frame` and fills `dots`, which starts empty.
    fn advance(&mut self, frame: Frame, dots: &mut Vec<Dot>) -> Pace;
}

/// Time as a scene sees it. It stops while the scene rests, so painting the same window again
/// doesn't move a settled dot.
#[derive(Debug)]
pub(crate) struct Clock {
    time: f64,
    last: Duration,
    pace: Pace,
}

impl Clock {
    pub(crate) fn new() -> Self {
        Self {
            time: STILL_TIME,
            last: Duration::ZERO,
            pace: Pace::Rest,
        }
    }

    /// The frame for `now`, which counts from any fixed moment.
    pub(crate) fn tick(&mut self, now: Duration, still: bool) -> Frame {
        let elapsed = if still || self.pace == Pace::Rest {
            0.
        } else {
            now.saturating_sub(self.last).as_secs_f64().min(MAX_ELAPSED)
        };
        self.last = now;
        self.time += elapsed;
        Frame {
            elapsed,
            time: if still { STILL_TIME } else { self.time },
            still,
        }
    }

    /// Records what the scene asked for. Reduced motion always rests.
    pub(crate) fn set_pace(&mut self, pace: Pace, still: bool) -> Pace {
        self.pace = if still { Pace::Rest } else { pace };
        self.pace
    }
}

/// Moves a push toward the offset a pointer asks for.
fn push_toward(
    (push_x, push_y): (&mut f64, &mut f64),
    (away_x, away_y): (f64, f64),
    strength: f64,
    settle: f64,
) {
    *push_x += (away_x * strength - *push_x) * settle;
    *push_y += (away_y * strength - *push_y) * settle;
}

/// The direction from a pointer to a dot, and the distance between them.
fn away(x: f64, y: f64, pointer: (f64, f64)) -> ((f64, f64), f64) {
    let (dx, dy) = (x - pointer.0, y - pointer.1);
    let distance = dx.hypot(dy);
    let distance = if distance > 0. { distance } else { 1. };
    ((dx / distance, dy / distance), distance)
}

/// The lattice behind a `DotField`.
#[derive(Debug, Default)]
pub(crate) struct FieldScene {
    layout: FieldLayout,
    size: (f64, f64),
    spacing: f64,
    quiet: Vec<Area>,
    ripples: Vec<Ripple>,
    pointer: Option<(f64, f64)>,
}

impl FieldScene {
    /// Places the dots again when the size, the spacing or the quiet areas changed.
    pub(crate) fn place(&mut self, size: (f64, f64), spacing: f64, quiet: Vec<Area>) {
        if (self.size, self.spacing) != (size, spacing) || self.quiet != quiet {
            self.layout = model::layout_field(size.0, size.1, spacing, &quiet);
            self.size = size;
            self.spacing = spacing;
            self.quiet = quiet;
        }
    }

    pub(crate) fn point(&mut self, pointer: Option<(f64, f64)>) {
        self.pointer = pointer;
    }

    pub(crate) fn ripple(&mut self, x: f64, y: f64) {
        if self.ripples.len() >= RIPPLE_LIMIT {
            self.ripples.remove(0);
        }
        self.ripples.push(Ripple { age: 0., x, y });
    }
}

impl Scene for FieldScene {
    fn advance(&mut self, frame: Frame, dots: &mut Vec<Dot>) -> Pace {
        if frame.still {
            self.ripples.clear();
        }
        for ripple in &mut self.ripples {
            ripple.age += frame.elapsed;
        }
        self.ripples.retain(|ripple| ripple.age < RIPPLE_SECONDS);

        let pointer = self.pointer.filter(|_| !frame.still);
        let settle = model::approach(frame.elapsed, frame.still, FIELD_PUSH_RATE);
        let mut moving = pointer.is_some() || !self.ripples.is_empty();
        for dot in &mut self.layout.dots {
            let mut lift = model::field_lift(dot.x, dot.y, frame.time, &self.ripples);
            let mut push = ((0., 0.), 0.);
            if let Some(pointer) = pointer {
                let (direction, distance) = away(dot.x, dot.y, pointer);
                let near = model::field_near(distance);
                push = (direction, near * FIELD_PUSH_DISTANCE);
                lift += near * 0.7;
            }
            push_toward((&mut dot.push_x, &mut dot.push_y), push.0, push.1, settle);
            moving |= dot.push_x.abs() + dot.push_y.abs() > 0.2;

            let ink = if lift > FIELD_LIT_LIFT {
                Ink::Tone
            } else {
                Ink::Quiet
            };
            show(
                dots,
                Dot::round(
                    ink,
                    dot.x + dot.push_x,
                    dot.y + dot.push_y,
                    model::field_radius(dot.presence, self.layout.gap, lift),
                    model::field_alpha(lift),
                ),
            );
        }
        if moving { Pace::Move } else { Pace::Drift }
    }
}

/// Where the work behind a component stands.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Phase {
    Pending,
    Done,
    Failed,
}

/// The dots a `DotSurface` comes apart into.
#[derive(Debug)]
pub(crate) struct SurfaceScene {
    layout: SurfaceLayout,
    size: (f64, f64),
    corner: f64,
    phase: Phase,
    scatter: f64,
    failure: f64,
    /// How far the content has faded in, from 0 to 1.
    reveal: f64,
    /// Sideways offset while the surface turns into an error.
    shake: f64,
    time: f64,
}

impl SurfaceScene {
    /// Starts settled in `phase`, so finished content never animates in on its first frame.
    pub(crate) fn new(phase: Phase) -> Self {
        Self {
            layout: SurfaceLayout::default(),
            size: (0., 0.),
            corner: 0.,
            phase,
            scatter: Self::resting(phase),
            failure: Self::failing(phase),
            reveal: if phase == Phase::Done { 1. } else { 0. },
            shake: 0.,
            time: STILL_TIME,
        }
    }

    fn resting(phase: Phase) -> f64 {
        match phase {
            Phase::Pending => PENDING_SCATTER,
            Phase::Done => READY_SCATTER,
            Phase::Failed => ERROR_SCATTER,
        }
    }

    fn failing(phase: Phase) -> f64 {
        if phase == Phase::Failed { 1. } else { 0. }
    }

    pub(crate) fn set_phase(&mut self, phase: Phase) {
        self.phase = phase;
    }

    pub(crate) fn place(&mut self, size: (f64, f64), corner: f64) {
        if (self.size, self.corner) != (size, corner) {
            self.layout = model::layout_surface(size.0, size.1, corner);
            self.size = size;
            self.corner = corner;
        }
    }

    /// Whether the content shows, takes input and reaches assistive technology.
    pub(crate) fn shows_content(&self) -> bool {
        self.phase == Phase::Done && self.scatter < SETTLED_SCATTER
    }

    pub(crate) fn content_opacity(&self) -> f64 {
        bezier(EASE, self.reveal)
    }

    /// Lands at once, for a surface nobody can see: finished content must not wait for someone to
    /// scroll to it. Returns whether that changed anything.
    pub(crate) fn finish(&mut self) -> bool {
        let is_early = self.phase == Phase::Done && (self.scatter > 0. || self.reveal < 1.);
        if is_early {
            self.scatter = READY_SCATTER;
            self.failure = 0.;
            self.reveal = 1.;
        }
        is_early
    }

    /// Moves toward the phase. It needs no size, so it can run before the surface is laid out.
    pub(crate) fn step(&mut self, frame: Frame) -> Pace {
        let Frame {
            elapsed,
            time,
            still,
        } = frame;
        let scatter = Self::resting(self.phase);
        let failure = Self::failing(self.phase);
        let rate = if self.phase == Phase::Pending {
            LOOSE_RATE
        } else {
            SETTLE_RATE
        };
        self.time = time;
        self.scatter = model::follow(self.scatter, scatter, elapsed, still, rate);
        self.failure = model::follow(self.failure, failure, elapsed, still, FAILURE_RATE);
        self.shake = if still {
            0.
        } else {
            model::surface_shake(self.failure, time)
        };
        self.reveal = match self.shows_content() {
            false => 0.,
            true if still => 1.,
            true => (self.reveal + elapsed / REVEAL_SECONDS).min(1.),
        };

        // Both followers land on their target exactly.
        let has_landed = (self.scatter - scatter).abs() < f64::EPSILON
            && (self.failure - failure).abs() < f64::EPSILON;
        match self.phase {
            Phase::Pending if self.scatter > 0.98 => Pace::Drift,
            Phase::Done | Phase::Failed if has_landed => Pace::Rest,
            _ => Pace::Move,
        }
    }

    /// Fills `dots`, which starts empty, for the last step.
    pub(crate) fn draw(&self, dots: &mut Vec<Dot>) {
        if self.phase == Phase::Done && self.scatter <= 0. {
            return;
        }
        let has_failed = self.failure > 0.5;
        // The last dots fade away over the content that replaces them.
        let opacity = if self.phase == Phase::Done {
            model::clamp(self.scatter * 6.)
        } else {
            1.
        };
        let moment = SurfaceMoment {
            width: self.size.0,
            height: self.size.1,
            gap: self.layout.gap,
            scatter: self.scatter,
            time: self.time,
        };
        for dot in &self.layout.dots {
            let placed = model::place_surface_dot(dot, &moment);
            let ink = match dot.hue {
                _ if has_failed => Ink::Danger,
                hue if hue >= 0.78 => Ink::Spark,
                hue if hue >= 0.5 => Ink::Second,
                _ => Ink::Tone,
            };
            let alpha = if has_failed { 0.85 } else { placed.alpha };
            show(
                dots,
                Dot {
                    ink,
                    x: placed.x + self.shake,
                    y: placed.y,
                    radius: placed.radius,
                    alpha: alpha * opacity,
                    flatness: placed.flatness,
                    angle: dot.phase,
                },
            );
        }
    }
}

/// A CSS `cubic-bezier` curve, whose control points stay between 0 and 1 on the time axis.
fn bezier(points: [f64; 4], progress: f64) -> f64 {
    let progress = model::clamp(progress);
    let curve = |first: f64, second: f64, at: f64| {
        let rest = 1. - at;
        3. * rest * rest * at * first + 3. * rest * at * at * second + at * at * at
    };
    let (mut low, mut high) = (0., 1.);
    for _ in 0..16 {
        let middle = f64::midpoint(low, high);
        if curve(points[0], points[2], middle) < progress {
            low = middle;
        } else {
            high = middle;
        }
    }
    curve(points[1], points[3], f64::midpoint(low, high))
}

/// Diameter in cells and opacity of a status dot.
#[derive(Clone, Copy, Debug)]
struct Mark {
    diameter: f64,
    opacity: f64,
}

/// The lattice of a `DotStatus`.
#[derive(Debug)]
pub(crate) struct StatusScene {
    pattern: Pattern,
    is_small: bool,
    phase: Phase,
    lattice: Lattice,
    side: f64,
    /// Seconds since the phase changed.
    age: f64,
    /// What every dot looked like when the phase changed.
    from: Vec<Mark>,
    /// What every dot looks like now.
    shown: Vec<Mark>,
}

impl StatusScene {
    pub(crate) fn new(pattern: Pattern, is_small: bool, phase: Phase) -> Self {
        Self {
            pattern,
            is_small,
            phase,
            lattice: model::lattice(pattern, is_small),
            side: 0.,
            age: f64::INFINITY,
            from: Vec::new(),
            shown: Vec::new(),
        }
    }

    pub(crate) fn place(&mut self, side: f64) {
        self.side = side;
    }

    /// Applies new options. A new phase starts from the dots on screen.
    pub(crate) fn set(&mut self, pattern: Pattern, is_small: bool, phase: Phase) {
        if (self.pattern, self.is_small) != (pattern, is_small) {
            *self = Self::new(pattern, is_small, phase);
        } else if self.phase != phase {
            self.phase = phase;
            self.age = 0.;
            self.from.clone_from(&self.shown);
        }
    }

    fn target(&self, dot: &LatticeDot, frame: Frame) -> Mark {
        let steps = self.lattice.steps;
        let is_mark = match self.phase {
            Phase::Pending => {
                let diameter = if frame.still {
                    model::still_status(dot.step, steps)
                } else {
                    model::pulse_status(dot.step, steps, frame.time)
                };
                return Mark {
                    diameter,
                    opacity: 1.,
                };
            }
            Phase::Done => dot.check,
            Phase::Failed => dot.cross,
        };
        if is_mark {
            Mark {
                diameter: MARK_DIAMETER,
                opacity: 1.,
            }
        } else {
            Mark {
                diameter: REST_DIAMETER,
                opacity: REST_OPACITY,
            }
        }
    }

    /// Follows the CSS transitions of the web component.
    fn settle(&self, index: usize, dot: &LatticeDot, target: Mark) -> Mark {
        let Some(from) = self.from.get(index).filter(|_| self.age.is_finite()) else {
            return target;
        };
        let age = self.age - f64::from(dot.step.unwrap_or(0)) * STEP_DELAY;
        let grown = bezier([0.34, 1.56, 0.64, 1.], age / SETTLE_SECONDS);
        let faded = bezier(EASE, age / FADE_SECONDS);
        Mark {
            diameter: from.diameter + (target.diameter - from.diameter) * grown,
            opacity: from.opacity + (target.opacity - from.opacity) * faded,
        }
    }
}

impl Scene for StatusScene {
    fn advance(&mut self, frame: Frame, dots: &mut Vec<Dot>) -> Pace {
        self.age += frame.elapsed;
        if frame.still || self.age > SETTLE_SECONDS + f64::from(self.lattice.steps) * STEP_DELAY {
            self.age = f64::INFINITY;
        }
        let cell = self.side / f64::from(self.lattice.grid);
        let mut shown = std::mem::take(&mut self.shown);
        shown.clear();
        for (index, dot) in self.lattice.dots.iter().enumerate() {
            let mark = self.settle(index, dot, self.target(dot, frame));
            shown.push(mark);
            show(
                dots,
                Dot::round(
                    Ink::Tone,
                    (f64::from(dot.column) + 0.5) * cell,
                    (f64::from(dot.row) + 0.5) * cell,
                    mark.diameter / 2. * cell,
                    mark.opacity,
                ),
            );
        }
        self.shown = shown;
        match self.phase {
            _ if self.age.is_finite() => Pace::Move,
            Phase::Pending => Pace::Drift,
            Phase::Done | Phase::Failed => Pace::Rest,
        }
    }
}

/// The dots of a `DotShape`.
pub(crate) struct ShapeScene {
    dots: Vec<ShapeDot>,
    gap: f64,
    radius: f64,
    /// Seconds since the shape changed.
    age: f64,
    random: Random,
    pointer: Option<(f64, f64)>,
}

impl ShapeScene {
    pub(crate) fn new() -> Self {
        Self {
            dots: Vec::new(),
            gap: 0.,
            radius: 0.,
            age: f64::INFINITY,
            random: Random::new(11),
            pointer: None,
        }
    }

    pub(crate) fn is_empty(&self) -> bool {
        self.dots.is_empty()
    }

    /// Gives the dots new places. A new shape gathers them from where they are now, and so does one
    /// that is laid out again in flight. Dots that landed stay in place through a resize.
    pub(crate) fn place(&mut self, layout: ShapeLayout, size: (f64, f64), is_new: bool) {
        self.gap = layout.gap;
        self.age = if is_new || self.is_flying() {
            0.
        } else {
            f64::INFINITY
        };
        self.dots =
            model::gather_shape(layout.points, &self.dots, size.0, size.1, &mut self.random);
    }

    pub(crate) fn point(&mut self, pointer: Option<(f64, f64)>) {
        self.pointer = pointer;
    }

    fn is_flying(&self) -> bool {
        self.age < FLIGHT_SECONDS + LONGEST_DELAY
    }
}

impl Scene for ShapeScene {
    fn advance(&mut self, frame: Frame, dots: &mut Vec<Dot>) -> Pace {
        let pointer = self.pointer.filter(|_| !frame.still);
        let settle = model::approach(frame.elapsed, frame.still, SHAPE_PUSH_RATE);
        let mut moving = pointer.is_some();
        self.age = if frame.still {
            f64::INFINITY
        } else {
            self.age + frame.elapsed
        };
        let grow = model::approach(
            frame.elapsed,
            frame.still || self.radius <= 0.,
            SHAPE_RESIZE_RATE,
        );
        let radius = self.gap * SHAPE_RADIUS;
        self.radius += (radius - self.radius) * grow;
        // The first frame after a rest has no elapsed time, so the dots may still have to grow.
        moving |= (radius - self.radius).abs() > 0.01;

        for dot in &mut self.dots {
            model::move_shape_dot(dot, self.age);
            let push = pointer.map_or(((0., 0.), 0.), |pointer| {
                let (direction, distance) = away(dot.home_x, dot.home_y, pointer);
                (direction, model::shape_push(distance))
            });
            push_toward((&mut dot.push_x, &mut dot.push_y), push.0, push.1, settle);
            moving |= dot.push_x.abs() + dot.push_y.abs() > 0.1;
            show(
                dots,
                Dot::round(
                    Ink::Tone,
                    dot.x + dot.push_x,
                    dot.y + dot.push_y,
                    self.radius,
                    dot.opacity,
                ),
            );
        }
        if moving || self.is_flying() {
            Pace::Move
        } else {
            Pace::Rest
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Runs a scene like a window does, one 60 Hz frame at a time.
    struct Stage<S> {
        scene: S,
        clock: Clock,
        now: Duration,
        still: bool,
    }

    impl<S: Scene> Stage<S> {
        fn new(scene: S) -> Self {
            Self {
                scene,
                clock: Clock::new(),
                now: Duration::ZERO,
                still: false,
            }
        }

        fn frame(&mut self) -> (Vec<Dot>, Pace) {
            self.now += Duration::from_millis(16);
            let frame = self.clock.tick(self.now, self.still);
            let mut dots = Vec::new();
            let pace = self.scene.advance(frame, &mut dots);
            (dots, self.clock.set_pace(pace, self.still))
        }

        fn run(&mut self, seconds: u32) -> (Vec<Dot>, Pace) {
            for _ in 1..seconds * 63 {
                self.frame();
            }
            self.frame()
        }
    }

    impl Scene for SurfaceScene {
        fn advance(&mut self, frame: Frame, dots: &mut Vec<Dot>) -> Pace {
            let pace = self.step(frame);
            self.draw(dots);
            pace
        }
    }

    fn surface(phase: Phase) -> Stage<SurfaceScene> {
        let mut scene = SurfaceScene::new(phase);
        scene.place((200., 100.), 8.);
        Stage::new(scene)
    }

    fn grid(count: u32, y: f64) -> ShapeLayout {
        ShapeLayout {
            points: (0..count)
                .map(|x| model::DotPoint { x: f64::from(x), y })
                .collect(),
            gap: 6.,
        }
    }

    #[test]
    fn a_field_drifts_and_runs_faster_for_input() {
        let mut stage = Stage::new(FieldScene::default());
        stage.scene.place((300., 200.), 16., Vec::new());
        assert_eq!(stage.frame().1, Pace::Drift);

        stage.scene.ripple(100., 100.);
        assert_eq!(stage.frame().1, Pace::Move);
        assert_eq!(stage.run(3).1, Pace::Drift);

        stage.scene.point(Some((100., 100.)));
        assert_eq!(stage.frame().1, Pace::Move);
        stage.scene.point(None);
        assert_eq!(stage.run(2).1, Pace::Drift);
    }

    #[test]
    fn a_field_keeps_the_newest_ripples() {
        let mut scene = FieldScene::default();
        for x in 0..10 {
            scene.ripple(f64::from(x), 0.);
        }
        assert_eq!(scene.ripples.len(), RIPPLE_LIMIT);
        assert!((scene.ripples[0].x - 6.).abs() < f64::EPSILON);
    }

    #[test]
    fn a_still_field_shows_one_moment() {
        let mut stage = Stage::new(FieldScene::default());
        stage.scene.place((300., 200.), 16., Vec::new());
        stage.scene.point(Some((100., 100.)));
        stage.scene.ripple(100., 100.);
        stage.still = true;
        let (first, pace) = stage.frame();
        assert_eq!(pace, Pace::Rest);
        let (second, _) = stage.run(1);
        assert_eq!(first.len(), second.len());
        for (first, second) in first.iter().zip(&second) {
            assert!((first.x - second.x).abs() < f64::EPSILON);
            assert!((first.radius - second.radius).abs() < f64::EPSILON);
        }
        assert!(stage.scene.ripples.is_empty());
    }

    #[test]
    fn a_surface_shows_content_only_once_it_settles() {
        let mut stage = surface(Phase::Pending);
        assert_eq!(stage.frame().1, Pace::Drift);
        assert!(!stage.scene.shows_content());

        stage.scene.set_phase(Phase::Done);
        assert_eq!(stage.frame().1, Pace::Move);
        assert!(!stage.scene.shows_content());
        let (dots, pace) = stage.run(4);
        assert!(stage.scene.shows_content());
        assert_eq!(pace, Pace::Rest);
        assert!(dots.is_empty());

        stage.scene.set_phase(Phase::Pending);
        assert!(!stage.scene.shows_content());
    }

    #[test]
    fn a_failed_surface_turns_to_danger_and_rests() {
        let mut stage = surface(Phase::Pending);
        stage.frame();
        stage.scene.set_phase(Phase::Failed);
        let (dots, pace) = stage.run(5);
        assert_eq!(pace, Pace::Rest);
        assert!(!dots.is_empty());
        assert!(dots.iter().all(|dot| dot.ink == Ink::Danger));
        assert!(!stage.scene.shows_content());
    }

    #[test]
    fn a_still_or_unseen_surface_finishes_at_once() {
        let mut stage = surface(Phase::Pending);
        stage.still = true;
        stage.scene.set_phase(Phase::Done);
        assert_eq!(stage.frame().1, Pace::Rest);
        assert!(stage.scene.shows_content());

        assert!(stage.scene.content_opacity() > 0.999);

        let mut scene = SurfaceScene::new(Phase::Pending);
        assert!(!scene.finish());
        scene.set_phase(Phase::Done);
        assert!(!scene.shows_content());
        assert!(scene.finish());
        assert!(scene.shows_content());
        assert!(!scene.finish());
    }

    #[test]
    fn a_status_overshoots_then_rests_on_its_mark() {
        let mut scene = StatusScene::new(Pattern::Scan, true, Phase::Pending);
        scene.place(50.);
        let mut stage = Stage::new(scene);
        assert_eq!(stage.frame().1, Pace::Drift);

        stage.scene.set(Pattern::Scan, true, Phase::Done);
        let mut widest: f64 = 0.;
        for _ in 0..120 {
            let (dots, _) = stage.frame();
            widest = dots
                .iter()
                .fold(widest, |widest, dot| widest.max(dot.radius));
        }
        let (dots, pace) = stage.frame();
        assert_eq!(pace, Pace::Rest);
        assert!(widest > MARK_DIAMETER * 5. + 0.1);
        let marks = dots.iter().filter(|dot| dot.radius > 4.).count();
        assert_eq!(marks, 5);
    }

    #[test]
    fn a_first_result_does_not_animate() {
        let mut scene = StatusScene::new(Pattern::Ripple, false, Phase::Failed);
        scene.place(90.);
        assert_eq!(Stage::new(scene).frame().1, Pace::Rest);
    }

    #[test]
    fn a_new_shape_moves_the_same_dots_and_a_resize_does_not() {
        let mut stage = Stage::new(ShapeScene::new());
        assert!(stage.scene.is_empty());
        stage.scene.place(grid(40, 10.), (100., 100.), true);
        assert_eq!(stage.frame().1, Pace::Move);
        let (settled, pace) = stage.run(3);
        assert_eq!(pace, Pace::Rest);

        stage.scene.place(grid(40, 60.), (100., 100.), true);
        let (leaving, pace) = stage.frame();
        assert_eq!(pace, Pace::Move);
        for (before, after) in settled.iter().zip(&leaving) {
            assert!((before.x - after.x).abs() + (before.y - after.y).abs() < 0.01);
        }

        stage.run(3);
        stage.scene.place(grid(40, 20.), (100., 50.), false);
        let (resized, pace) = stage.frame();
        assert_eq!(pace, Pace::Rest);
        assert!(resized.iter().all(|dot| (dot.y - 20.).abs() < 0.001));
    }

    #[test]
    fn landed_dots_grow_with_their_shape() {
        let square = |side: f64| model::layout_shape(&|_, _| true, side, side, Some(100), 6.);
        let mut stage = Stage::new(ShapeScene::new());
        stage.scene.place(square(100.), (100., 100.), true);
        let (small, pace) = stage.run(3);
        assert_eq!(pace, Pace::Rest);

        stage.scene.place(square(200.), (200., 200.), false);
        let mut frames = 0;
        let large = loop {
            frames += 1;
            let (dots, pace) = stage.frame();
            if pace == Pace::Rest {
                break dots;
            }
        };
        assert!((10..200).contains(&frames), "{frames} frames");
        assert_eq!(large.len(), small.len());
        for (before, after) in small.iter().zip(&large) {
            assert!((after.radius / before.radius - 2.).abs() < 0.05);
        }
    }

    #[test]
    fn only_the_first_dots_of_a_shape_fade_in() {
        let is_full = |dots: &[Dot]| dots.len() == 100 && dots.iter().all(|dot| dot.alpha >= 1.);
        let mut stage = Stage::new(ShapeScene::new());
        // Frames without dots don't matter, as while a drawing loads.
        stage.run(3);
        stage.scene.place(grid(100, 50.), (100., 100.), true);
        assert!(stage.frame().0.is_empty());
        for _ in 0..30 {
            stage.frame();
        }
        let (some, _) = stage.frame();
        assert!((1..100).contains(&some.len()), "{} dots", some.len());
        assert!(some.iter().any(|dot| dot.alpha < 1.));
        assert!(is_full(&stage.run(3).0));

        stage.scene.place(grid(100, 80.), (100., 100.), true);
        assert!(is_full(&stage.frame().0));

        let mut still = Stage::new(ShapeScene::new());
        still.still = true;
        still.scene.place(grid(100, 50.), (100., 100.), true);
        assert!(is_full(&still.frame().0));
    }

    #[test]
    fn a_shape_laid_out_again_in_flight_still_flies() {
        let far = |stage: &Stage<ShapeScene>| {
            let dots = stage.scene.dots.iter();
            dots.filter(|dot| (dot.y - dot.home_y).abs() > 5.).count()
        };
        // Twice before the first frame, as when the size settles while the window opens.
        let mut stage = Stage::new(ShapeScene::new());
        stage.scene.place(grid(100, 50.), (100., 100.), true);
        stage.scene.place(grid(100, 50.), (100., 100.), false);
        assert_eq!(stage.frame().1, Pace::Move);
        assert!(far(&stage) > 70, "{} dots fly", far(&stage));

        // Again on the way, from where the dots are.
        for _ in 0..30 {
            stage.frame();
        }
        stage.frame();
        assert!(far(&stage) > 10);
        let flying = stage.scene.dots.clone();
        assert!(flying.iter().any(|dot| dot.opacity >= 1.));
        stage.scene.place(grid(100, 80.), (100., 160.), false);
        assert_eq!(stage.frame().1, Pace::Move);
        for (before, after) in flying.iter().zip(&stage.scene.dots) {
            assert!((before.x - after.x).abs() + (before.y - after.y).abs() < 0.01);
            assert!(after.opacity >= before.opacity);
        }

        let (landed, pace) = stage.run(3);
        assert_eq!(pace, Pace::Rest);
        assert_eq!(landed.len(), 100);
        assert!(landed.iter().all(|dot| (dot.y - 80.).abs() < 0.001));
    }

    #[test]
    fn a_hidden_window_does_not_jump_and_a_resting_scene_keeps_its_moment() {
        let mut clock = Clock::new();
        assert!(clock.tick(Duration::from_secs(1), false).elapsed <= 0.);
        clock.set_pace(Pace::Move, false);
        let frame = clock.tick(Duration::from_secs(60), false);
        assert!((frame.elapsed - MAX_ELAPSED).abs() < f64::EPSILON);

        clock.set_pace(Pace::Rest, false);
        let rested = clock.tick(Duration::from_secs(61), false);
        assert!((rested.time - frame.time).abs() < f64::EPSILON);
        assert_eq!(clock.set_pace(Pace::Move, true), Pace::Rest);
    }

    #[test]
    fn bezier_matches_css() {
        let spring = [0.34, 1.56, 0.64, 1.];
        assert!(bezier(spring, 0.).abs() < 0.001);
        assert!((bezier(spring, 1.) - 1.).abs() < 0.001);
        assert!(bezier(spring, 0.6) > 1.05);
        // The CSS `ease` curve is about 0.8024 halfway.
        assert!((bezier(EASE, 0.5) - 0.8024).abs() < 0.001);
    }
}
