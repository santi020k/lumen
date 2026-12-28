//! `Progress`, like Lumen's web and Dioxus `Progress`.

use gpui::prelude::FluentBuilder as _;
use gpui::{
    App, InteractiveElement as _, IntoElement, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement, Styled as _, Window, div, px, relative,
};
use gpui_base::{LogicalStyledExt as _, TestSupportExt as _};
use gpui_component::{ActiveTheme as _, h_flex};

/// A determinate progress bar, such as captures taken of those planned.
///
/// ```no_run
/// # use lumen_gpui::Progress;
/// let progress = Progress::new(12.0).max(40.0).show_value(true).value_label("12 of 40").aria_label("Captures");
/// ```
#[derive(IntoElement)]
pub struct Progress {
    value: f64,
    max: f64,
    segments: u8,
    show_value: bool,
    value_label: Option<SharedString>,
    aria_label: Option<SharedString>,
}

impl Progress {
    /// A bar at `value` of 100.
    pub const fn new(value: f64) -> Self {
        Self {
            value,
            max: 100.0,
            segments: 1,
            show_value: false,
            value_label: None,
            aria_label: None,
        }
    }

    /// The value that fills the bar. Defaults to 100.
    #[must_use]
    pub const fn max(mut self, max: f64) -> Self {
        self.max = max;
        self
    }

    /// Split the bar into 1 to 24 equal cells. A partially filled cell preserves the exact value.
    #[must_use]
    pub fn segments(mut self, count: u8) -> Self {
        self.segments = count.clamp(1, 24);
        self
    }

    fn cell_fraction(&self, index: u8) -> f32 {
        (self.fraction() * f32::from(self.segments) - f32::from(index)).clamp(0., 1.)
    }

    /// Shows the value beside the bar.
    #[must_use]
    pub const fn show_value(mut self, show: bool) -> Self {
        self.show_value = show;
        self
    }

    /// The visible value, also announced. Defaults to the rounded percentage, such as `62%`.
    #[must_use]
    pub fn value_label(mut self, label: impl Into<SharedString>) -> Self {
        self.value_label = Some(label.into());
        self
    }

    /// Names the bar for assistive technology.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        self.aria_label = Some(label.into());
        self
    }

    /// The share of the bar that is filled, from 0 to 1.
    #[allow(
        clippy::cast_possible_truncation,
        reason = "a share from 0 to 1 fits in f32"
    )]
    pub fn fraction(&self) -> f32 {
        if self.max.is_finite() && self.max > 0.0 && self.value.is_finite() {
            (self.value / self.max).clamp(0.0, 1.0) as f32
        } else {
            0.0
        }
    }
}

impl RenderOnce for Progress {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = cx.theme();
        let fraction = self.fraction();
        let text = self
            .value_label
            .clone()
            .unwrap_or_else(|| format!("{}%", (fraction * 100.0).round()).into());
        let id = SharedString::from(format!(
            "progress-{}",
            self.aria_label.clone().unwrap_or_default()
        ));
        let cells = (0..self.segments)
            .map(|index| {
                h_flex()
                    .flex_row_dir(cx)
                    .flex_1()
                    .min_w_0()
                    .h_full()
                    .rounded_full()
                    .bg(theme.accent)
                    .overflow_hidden()
                    .child(
                        div()
                            .h_full()
                            .w(relative(self.cell_fraction(index)))
                            .rounded_full()
                            .bg(theme.primary),
                    )
            })
            .collect::<Vec<_>>();
        h_flex()
            .flex_row_dir(cx)
            .id(id)
            .test_support()
            .role(Role::ProgressIndicator)
            .when_some(self.aria_label, StatefulInteractiveElement::aria_label)
            .aria_value(text.clone())
            .w_full()
            .gap_2()
            .child(
                h_flex()
                    .flex_row_dir(cx)
                    .flex_1()
                    .min_w_0()
                    .h(px(6.))
                    .gap(px(2.))
                    .children(cells),
            )
            .when(self.show_value, |this| {
                this.child(
                    div()
                        .flex_none()
                        .text_xs()
                        .text_color(theme.muted_foreground)
                        .child(text),
                )
            })
    }
}

#[cfg(test)]
mod tests {
    use super::Progress;

    #[test]
    fn partial_cells_and_limits() {
        let progress = Progress::new(37.5).segments(4);
        let cells = [0, 1, 2, 3].map(|index| progress.cell_fraction(index));
        for (actual, expected) in cells.into_iter().zip([1., 0.5, 0., 0.]) {
            assert!((actual - expected).abs() < f32::EPSILON);
        }
        assert_eq!(Progress::new(1.).segments(0).segments, 1);
        assert_eq!(Progress::new(1.).segments(255).segments, 24);
    }
}
