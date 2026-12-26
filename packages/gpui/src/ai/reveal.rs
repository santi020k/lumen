//! Expanding bodies fade in as the rows below move. On close, only the measured space
//! shrinks. No interactive descendants remain mounted during the exit.

// cspell:words prepainted

use std::cell::Cell;
use std::rc::Rc;
use std::time::{Duration, Instant};

use gpui_kit::{App, Div, ElementId, ParentElement as _, Pixels, Styled as _, Window, div, px};

/// Time a full reveal takes. A reversal takes the share of it that it undoes.
const DURATION: Duration = Duration::from_millis(160);

pub(super) struct Frame {
    fraction: f32,
    height: Rc<Cell<Pixels>>,
}

impl Frame {
    pub(super) fn visible(&self) -> bool {
        self.fraction > 0.
    }

    pub(super) fn body(self, open: bool, content: impl FnOnce() -> Div) -> Div {
        let mut frame = div().flex().flex_col().w_full();
        if self.fraction < 1. {
            frame = frame.h(self.height.get() * self.fraction).overflow_hidden();
        }
        if !open {
            return frame;
        }
        // The natural height remains available even when the outer frame has zero height.
        frame
            .child(content().flex_none().opacity(self.fraction))
            .on_children_prepainted(move |children, _, _| {
                if let Some(child) = children.first() {
                    self.height.set(child.size.height);
                }
            })
    }
}

/// Where a disclosure's reveal is, on a linear scale from closed (0) to open (1).
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct Reveal {
    /// Progress when the current change began.
    from: f32,
    /// The state the reveal moves toward.
    open: bool,
    /// When the current change began, or `None` once nothing moves.
    since: Option<Instant>,
}

impl Reveal {
    /// A reveal that rests in `open`, so a disclosure that first appears open doesn't animate.
    pub(super) const fn new(open: bool) -> Self {
        Self {
            from: if open { 1. } else { 0. },
            open,
            since: None,
        }
    }

    const fn target(&self) -> f32 {
        if self.open { 1. } else { 0. }
    }

    /// Linear progress at `now`, from 0 to 1.
    pub(super) fn progress(&self, now: Instant) -> f32 {
        let target = self.target();
        let Some(since) = self.since else {
            return target;
        };
        let span = (target - self.from).abs();
        if span <= f32::EPSILON {
            return target;
        }
        let elapsed = now.saturating_duration_since(since).as_secs_f32();
        let share = elapsed / DURATION.mul_f32(span).as_secs_f32();
        if share >= 1. {
            return target;
        }
        (target - self.from).mul_add(share, self.from)
    }

    /// Whether the reveal still moves at `now`.
    pub(super) fn is_moving(&self, now: Instant) -> bool {
        (self.target() - self.progress(now)).abs() > f32::EPSILON
    }

    /// Moves toward `open` from wherever the reveal is at `now`. With `still`, for reduced
    /// motion, it rests in `open` at once, even midway through a change.
    pub(super) fn set_open(&mut self, open: bool, now: Instant, still: bool) {
        if still {
            *self = Self::new(open);
            return;
        }
        if open == self.open {
            if !self.is_moving(now) {
                self.since = None;
            }
            return;
        }
        self.from = self.progress(now);
        self.open = open;
        self.since = Some(now);
    }
}

/// Eases linear progress out, so the body arrives gently. It keeps 0 and 1 in place.
pub(super) fn ease_out(progress: f32) -> f32 {
    let rest = 1. - progress.clamp(0., 1.);
    1. - rest * rest * rest
}

/// Moves the reveal kept under `id` toward `open` and returns how far the body has eased in,
/// from 0 to 1. It asks for the next frame while the reveal moves, on GPUI's clock so tests
/// control it.
pub(super) fn shown(id: &ElementId, open: bool, window: &mut Window, cx: &mut App) -> Frame {
    let now = cx.background_executor().now();
    let still = cx.reduce_motion();
    let state = window.use_keyed_state(id.clone(), cx, |_, _| {
        (Reveal::new(open), Rc::new(Cell::new(px(0.))))
    });
    let (progress, moving, height) = state.update(cx, |(state, height), _| {
        state.set_open(open, now, still);
        (state.progress(now), state.is_moving(now), Rc::clone(height))
    });
    if moving {
        window.request_animation_frame();
    }
    Frame {
        fraction: ease_out(progress),
        height,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: f32, b: f32) -> bool {
        (a - b).abs() < 1e-4
    }

    #[test]
    fn rests_in_its_first_state() {
        let now = Instant::now();
        for open in [false, true] {
            let reveal = Reveal::new(open);
            assert!(close(reveal.progress(now), if open { 1. } else { 0. }));
            assert!(!reveal.is_moving(now));
        }
    }

    #[test]
    fn opens_over_the_full_duration() {
        let start = Instant::now();
        let mut reveal = Reveal::new(false);
        reveal.set_open(true, start, false);

        assert!(close(reveal.progress(start), 0.));
        assert!(reveal.is_moving(start));
        assert!(close(reveal.progress(start + DURATION / 2), 0.5));
        assert!(close(reveal.progress(start + DURATION), 1.));
        assert!(!reveal.is_moving(start + DURATION));
    }

    #[test]
    fn reverses_from_where_it_is() {
        let start = Instant::now();
        let mut reveal = Reveal::new(false);
        reveal.set_open(true, start, false);

        let midway = start + DURATION / 4;
        reveal.set_open(false, midway, false);
        assert!(close(reveal.progress(midway), 0.25));
        // Undoing a quarter of the reveal takes a quarter of the duration.
        assert!(close(reveal.progress(midway + DURATION / 8), 0.125));
        assert!(close(reveal.progress(midway + DURATION / 4), 0.));
        assert!(!reveal.is_moving(midway + DURATION / 4));
    }

    #[test]
    fn asking_for_the_same_state_does_not_restart() {
        let start = Instant::now();
        let mut reveal = Reveal::new(false);
        reveal.set_open(true, start, false);
        reveal.set_open(true, start + DURATION / 2, false);
        assert!(close(reveal.progress(start + DURATION / 2), 0.5));
        assert!(close(reveal.progress(start + DURATION), 1.));
    }

    #[test]
    fn reduced_motion_is_instant_even_midway() {
        let start = Instant::now();
        let mut reveal = Reveal::new(false);
        reveal.set_open(true, start, true);
        assert!(close(reveal.progress(start), 1.));
        assert!(!reveal.is_moving(start));

        reveal.set_open(false, start, false);
        reveal.set_open(false, start + DURATION / 4, true);
        assert!(close(reveal.progress(start + DURATION / 4), 0.));
        assert!(!reveal.is_moving(start + DURATION / 4));
    }

    #[test]
    fn easing_keeps_its_ends_and_rises() {
        assert!(close(ease_out(0.), 0.));
        assert!(close(ease_out(1.), 1.));
        assert!(close(ease_out(-1.), 0.));
        assert!(close(ease_out(2.), 1.));
        let mut last = 0.;
        for step in 1..=10_u8 {
            let eased = ease_out(f32::from(step) / 10.);
            assert!(eased > last);
            last = eased;
        }
    }
}
