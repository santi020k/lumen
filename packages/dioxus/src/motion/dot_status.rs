//! `DotStatus`: a loader whose dots become the check or the cross.
// cspell:words isqrt

use dioxus::prelude::*;

use crate::class::compose;
use crate::icons::{native_foreground, native_role_color};
use crate::inputs::number_field_host::use_scripting;

/// What a [`DotStatus`] reports.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotStatusState {
    /// Runs the loading pattern.
    #[default]
    Pending,
    /// Draws the check.
    Success,
    /// Draws the cross.
    Error,
}

impl DotStatusState {
    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Pending => "pending",
            Self::Success => "success",
            Self::Error => "error",
        }
    }
}

/// How the dots of a [`DotStatus`] move while it is pending.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotStatusPattern {
    /// Rings leave the center.
    #[default]
    Ripple,
    /// One light circles the center.
    Orbit,
    /// A column sweeps across.
    Scan,
}

impl DotStatusPattern {
    /// The `data-pattern` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Ripple => "ripple",
            Self::Orbit => "orbit",
            Self::Scan => "scan",
        }
    }
}

/// Size of a [`DotStatus`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotStatusSize {
    /// Five dots a side, for buttons and text.
    Sm,
    /// Nine dots a side.
    #[default]
    Md,
    /// Nine dots a side, twice as large as `Md`.
    Lg,
}

impl DotStatusSize {
    /// The `data-size` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Sm => "sm",
            Self::Md => "md",
            Self::Lg => "lg",
        }
    }
}

/// Color of a [`DotStatus`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotStatusTone {
    /// The brand, success, and danger colors.
    #[default]
    Semantic,
    /// The text color, for buttons and other colored surfaces.
    Inherit,
}

impl DotStatusTone {
    /// The `data-tone` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Semantic => "semantic",
            Self::Inherit => "inherit",
        }
    }
}

/// Dots that share a step and a role, drawn as one path of round-capped points.
#[derive(Clone, Debug, PartialEq)]
struct DotGroup {
    /// One zero-length segment per dot, centered in its lattice cell.
    path: String,
    /// Position in the loading loop; `-1` rests.
    step: i32,
    /// Whether these dots draw the cross.
    error: bool,
    /// Whether these dots draw the check.
    success: bool,
}

/// The lattice of one pattern and size, ported from `createLumenDotStatusModel` in `lumen-core`.
#[derive(Clone, Debug, PartialEq)]
struct DotModel {
    /// Dots per side; also the side of the square view box.
    grid: i32,
    groups: Vec<DotGroup>,
    /// Steps in one loop.
    steps: i32,
}

const SMALL_ERROR: [&str; 5] = ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"];
const SMALL_SUCCESS: [&str; 5] = [".....", "....#", "#..#.", ".##..", "....."];
const LARGE_ERROR: [&str; 9] = [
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
const LARGE_SUCCESS: [&str; 9] = [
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

/// Steps of the clockwise orbit; the ring dots share them by angle.
const ORBIT_STEPS: i32 = 16;

/// The integer nearest to the square root of a whole number. A tie is impossible, because the
/// square of a half never is whole.
fn rounded_sqrt(value: i32) -> i32 {
    let root = value.isqrt();

    if value > root * root + root {
        root + 1
    } else {
        root
    }
}

/// The orbit step whose direction is nearest to a dot, clockwise from the top.
fn orbit_step(x: i32, y: i32) -> i32 {
    let reach = |step: i32| {
        let angle = std::f64::consts::TAU * f64::from(step) / f64::from(ORBIT_STEPS);

        f64::from(x) * angle.sin() - f64::from(y) * angle.cos()
    };

    (0..ORBIT_STEPS)
        .max_by(|first, second| reach(*first).total_cmp(&reach(*second)))
        .unwrap_or_default()
}

fn pattern_step(pattern: DotStatusPattern, column: i32, row: i32, grid: i32) -> i32 {
    let middle = (grid - 1) / 2;
    let (x, y) = (column - middle, row - middle);
    let distance = x * x + y * y;

    match pattern {
        DotStatusPattern::Scan => column,
        // Rounds twice the distance from the center.
        DotStatusPattern::Ripple => rounded_sqrt(4 * distance),
        // The orbit is a ring from 0.45 to `middle + 0.5`: its corners and center rest.
        DotStatusPattern::Orbit
            if 4 * distance > grid * grid || 400 * distance < 81 * middle * middle =>
        {
            -1
        }
        DotStatusPattern::Orbit => orbit_step(x, y),
    }
}

fn pattern_steps(pattern: DotStatusPattern, grid: i32) -> i32 {
    match pattern {
        DotStatusPattern::Orbit => ORBIT_STEPS,
        DotStatusPattern::Scan => grid,
        DotStatusPattern::Ripple => rounded_sqrt(2 * (grid - 1) * (grid - 1)) + 1,
    }
}

fn dot_model(pattern: DotStatusPattern, size: DotStatusSize) -> DotModel {
    let (grid, error, success): (i32, &[&str], &[&str]) = match size {
        DotStatusSize::Sm => (5, &SMALL_ERROR, &SMALL_SUCCESS),
        DotStatusSize::Md | DotStatusSize::Lg => (9, &LARGE_ERROR, &LARGE_SUCCESS),
    };
    let mut groups: Vec<DotGroup> = Vec::new();

    for (row, (error, success)) in (0..grid).zip(error.iter().zip(success)) {
        for (column, (error, success)) in (0..grid).zip(error.chars().zip(success.chars())) {
            let step = pattern_step(pattern, column, row, grid);
            let (error, success) = (error == '#', success == '#');
            let dot = format!("M{column}.5 {row}.5h.01");
            let group = groups.iter_mut().find(|group| {
                group.step == step && group.error == error && group.success == success
            });

            match group {
                Some(group) => group.path.push_str(&dot),
                None => groups.push(DotGroup {
                    path: dot,
                    step,
                    error,
                    success,
                }),
            }
        }
    }

    DotModel {
        grid,
        groups,
        steps: pattern_steps(pattern, grid),
    }
}

/// The stroke of a resting group, as Lumen's CSS sets it: `stroke-width` and `stroke-opacity`.
/// Dioxus Native draws an SVG without the page's CSS, so the paths need it as attributes.
fn still_stroke(group: &DotGroup, status: DotStatusState, steps: i32) -> (String, &'static str) {
    let drawn = match status {
        DotStatusState::Pending => {
            let share = f64::from(group.step.max(0)) / f64::from(steps);

            return (format!("{:.3}", 0.18 + 0.62 * share), "1");
        }
        DotStatusState::Success => group.success,
        DotStatusState::Error => group.error,
    };

    if drawn {
        ("0.92".to_string(), "1")
    } else {
        ("0.2".to_string(), "0.35")
    }
}

/// Props for [`DotStatus`].
#[derive(Props, Clone, PartialEq)]
pub struct DotStatusProps {
    /// Announced text for the current status. Without it the indicator is decorative.
    #[props(into)]
    pub label: Option<String>,
    /// Movement of the dots while pending.
    #[props(default)]
    pub pattern: DotStatusPattern,
    /// Size of the indicator.
    #[props(default)]
    pub size: DotStatusSize,
    /// The status to show.
    #[props(default)]
    pub status: DotStatusState,
    /// Semantic colors, or the text color.
    #[props(default)]
    pub tone: DotStatusTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<span>` or global attribute.
    #[props(extends = GlobalAttributes, extends = span)]
    pub attributes: Vec<Attribute>,
}

/// A loader whose dots become the check or the cross, so a result replaces the loader without
/// moving anything.
///
/// CSS animates it, so it needs no script. Reduced motion and Dioxus Native show the pattern as
/// dots of different sizes.
#[component]
pub fn DotStatus(props: DotStatusProps) -> Element {
    let model = use_memo(use_reactive(
        (&props.pattern, &props.size),
        |(pattern, size)| dot_model(pattern, size),
    ));
    let still = use_scripting() == Some(false);
    let stroke = still.then(|| {
        match (props.tone, props.status) {
            (DotStatusTone::Inherit, _) => native_foreground(),
            (DotStatusTone::Semantic, DotStatusState::Pending) => native_role_color("brand"),
            (DotStatusTone::Semantic, DotStatusState::Success) => native_role_color("success"),
            (DotStatusTone::Semantic, DotStatusState::Error) => native_role_color("danger"),
        }
        .unwrap_or_else(|| "currentColor".to_string())
    });
    // Blitz sizes an inline block from its content alone, so there the artwork carries the size.
    let size = if still {
        "; width: var(--ui-dot-status-size, 3rem); height: var(--ui-dot-status-size, 3rem)"
    } else {
        ""
    };
    let class = compose([Some("ui-dot-status"), props.class.as_deref()]);
    let DotModel {
        grid,
        groups,
        steps,
    } = model();

    rsx! {
        span {
            class,
            "data-pattern": props.pattern.as_str(),
            "data-size": props.size.as_str(),
            "data-slot": "dot-status",
            "data-status": props.status.as_str(),
            "data-tone": props.tone.as_str(),
            ..props.attributes,
            svg {
                "aria-hidden": "true",
                "focusable": "false",
                style: "--ui-dot-steps: {steps}{size}",
                "viewBox": "0 0 {grid} {grid}",
                stroke,
                stroke_linecap: still.then_some("round"),
                for group in groups {
                    {
                        let (width, opacity) = still
                            .then(|| still_stroke(&group, props.status, steps))
                            .unzip();

                        rsx! {
                            path {
                                key: "{group.step}-{group.error}-{group.success}",
                                d: group.path,
                                "data-error": group.error.then_some(""),
                                "data-rest": (group.step < 0).then_some(""),
                                "data-success": group.success.then_some(""),
                                stroke_opacity: opacity,
                                stroke_width: width,
                                style: "--ui-dot-step: {group.step}",
                            }
                        }
                    }
                }
            }
            if let Some(label) = props.label {
                span { class: "ui-sr-only", role: "status", "{label}" }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{
        DotStatus, DotStatusPattern, DotStatusSize, DotStatusState, dot_model, rounded_sqrt,
    };
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use dioxus::prelude::*;

    const PATTERNS: [DotStatusPattern; 3] = [
        DotStatusPattern::Ripple,
        DotStatusPattern::Orbit,
        DotStatusPattern::Scan,
    ];

    #[test]
    fn square_roots_round_to_the_nearest_integer() {
        let rounded = [0, 1, 2, 3, 6, 7, 32, 128].map(rounded_sqrt);

        assert_eq!(rounded, [0, 1, 1, 2, 2, 3, 6, 11]);
    }

    #[test]
    fn every_dot_belongs_to_one_group_with_a_step_inside_the_loop() {
        for pattern in PATTERNS {
            for size in [DotStatusSize::Sm, DotStatusSize::Md, DotStatusSize::Lg] {
                let model = dot_model(pattern, size);
                let dots: usize = model
                    .groups
                    .iter()
                    .map(|group| group.path.matches('M').count())
                    .sum();

                assert_eq!(i32::try_from(dots), Ok(model.grid * model.grid));
                assert!(
                    model
                        .groups
                        .iter()
                        .all(|group| (-1..model.steps).contains(&group.step))
                );
            }
        }
    }

    #[test]
    fn the_orbit_runs_clockwise_from_the_top_and_rests_at_its_center_and_corners() {
        let model = dot_model(DotStatusPattern::Orbit, DotStatusSize::Md);
        let step = |dot: &str| {
            model
                .groups
                .iter()
                .find(|group| group.path.contains(dot))
                .map(|group| group.step)
        };

        assert_eq!(step("M4.5 0.5h"), Some(0));
        assert_eq!(step("M8.5 4.5h"), Some(4));
        assert_eq!(step("M4.5 8.5h"), Some(8));
        assert_eq!(step("M0.5 4.5h"), Some(12));
        assert_eq!(step("M4.5 4.5h"), Some(-1));
        assert_eq!(step("M0.5 0.5h"), Some(-1));
    }

    #[test]
    fn native_artwork_carries_its_own_size_and_stroke() {
        let render = |scripting, status| {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! { DotStatus { status } });
            set_scripting_for_tests(None);
            html
        };

        for scripting in [None, Some(true)] {
            let html = render(scripting, DotStatusState::Success);
            assert!(!html.contains("stroke"));
            assert!(!html.contains("--ui-dot-status-size"));
        }

        let pending = render(Some(false), DotStatusState::Pending);
        let success = render(Some(false), DotStatusState::Success);

        assert!(pending.contains("width: var(--ui-dot-status-size, 3rem)"));
        assert!(pending.contains(r#"stroke="currentColor""#));
        assert!(pending.contains(r#"stroke-width="0.180""#));
        assert!(!pending.contains(r#"stroke-opacity="0.35""#));
        assert_eq!(
            success.matches(r#"stroke-width="0.92""#).count(),
            success.matches("data-success").count()
        );
        assert!(success.contains(r#"stroke-opacity="0.35""#));
    }
}
