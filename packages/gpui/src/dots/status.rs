//! `DotStatus`, like Lumen's web and Dioxus `DotStatus`.

use gpui::{
    App, ElementId, InteractiveElement as _, IntoElement, ParentElement as _, Pixels, RenderOnce,
    SharedString, Styled as _, Window, canvas, div, px,
};
use gpui_base::TestSupportExt as _;
use gpui_component::ActiveTheme as _;

use super::announcement;
use super::model::Pattern;
use super::paint::{Inks, Stage, run};
use super::scene::{Phase, StatusScene};
use crate::components::non_blank;

/// What a [`DotStatus`] shows.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum DotStatusState {
    /// Work is running.
    #[default]
    Pending,
    /// Work finished; the dots draw a check.
    Success,
    /// Work failed; the dots draw a cross.
    Error,
}

/// The loading pattern of a [`DotStatus`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum DotStatusPattern {
    /// Rings from the center.
    #[default]
    Ripple,
    /// A clockwise turn.
    Orbit,
    /// Columns from left to right.
    Scan,
}

impl DotStatusPattern {
    const fn pattern(self) -> Pattern {
        match self {
            Self::Ripple => Pattern::Ripple,
            Self::Orbit => Pattern::Orbit,
            Self::Scan => Pattern::Scan,
        }
    }
}

/// Size of a [`DotStatus`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum DotStatusSize {
    /// 20 pixels, with five dots a side. It fits a line of text or a button.
    Sm,
    /// 48 pixels, with nine dots a side.
    #[default]
    Md,
    /// 96 pixels, with nine dots a side.
    Lg,
}

impl DotStatusSize {
    const fn side(self) -> Pixels {
        px(match self {
            Self::Sm => 20.,
            Self::Md => 48.,
            Self::Lg => 96.,
        })
    }
}

/// Where a [`DotStatus`] takes its color from.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum DotStatusTone {
    /// Brand while pending, then the success or danger color.
    #[default]
    Semantic,
    /// The text color around it, such as a button's.
    Inherit,
}

/// A dot-matrix mark that loads, then settles into a check or a cross.
///
/// It is decorative without a [`label`](Self::label): keep one when no nearby text states the
/// status. For a plain colored dot that shows presence or health, use
/// [`StatusDot`](crate::StatusDot).
///
/// With [`App::reduce_motion`] the pattern shows as still dots of different sizes, and a result
/// shows at once.
///
/// ```no_run
/// use lumen_gpui::{DotStatus, DotStatusState};
///
/// let status = DotStatus::new("upload")
///     .status(DotStatusState::Success)
///     .label("Upload finished");
/// ```
#[derive(IntoElement)]
pub struct DotStatus {
    id: ElementId,
    status: DotStatusState,
    pattern: DotStatusPattern,
    size: DotStatusSize,
    tone: DotStatusTone,
    label: Option<SharedString>,
}

impl DotStatus {
    /// A pending ripple of 48 pixels. The `id` keeps its motion between frames.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            status: DotStatusState::default(),
            pattern: DotStatusPattern::default(),
            size: DotStatusSize::default(),
            tone: DotStatusTone::default(),
            label: None,
        }
    }

    /// What the dots show. A result settles from the dots on screen.
    #[must_use]
    pub const fn status(mut self, status: DotStatusState) -> Self {
        self.status = status;
        self
    }

    /// The loading pattern.
    #[must_use]
    pub const fn pattern(mut self, pattern: DotStatusPattern) -> Self {
        self.pattern = pattern;
        self
    }

    /// Width and height.
    #[must_use]
    pub const fn size(mut self, size: DotStatusSize) -> Self {
        self.size = size;
        self
    }

    /// Where the color comes from.
    #[must_use]
    pub const fn tone(mut self, tone: DotStatusTone) -> Self {
        self.tone = tone;
        self
    }

    /// Text for assistive technology, announced politely when it changes. Blank text is ignored.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = non_blank(label);
        self
    }
}

impl RenderOnce for DotStatus {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let pattern = self.pattern.pattern();
        let is_small = self.size == DotStatusSize::Sm;
        let theme = cx.theme();
        let (phase, color) = match self.status {
            DotStatusState::Pending => (Phase::Pending, theme.primary),
            DotStatusState::Success => (Phase::Done, theme.success),
            DotStatusState::Error => (Phase::Failed, theme.danger),
        };
        let stage = window.use_keyed_state(self.id.clone(), cx, |_, cx| {
            Stage::new(StatusScene::new(pattern, is_small, phase), cx)
        });
        stage.update(cx, |stage, _| {
            stage.scene.set(pattern, is_small, phase);
            stage.scene.place(self.size.side().into());
        });

        div()
            .id(self.id)
            .test_support()
            .relative()
            .flex_none()
            .size(self.size.side())
            .child(
                canvas(
                    |_, _, _| (),
                    move |bounds, (), window, cx| {
                        // Read here, so a color that changes on hover reaches the dots.
                        let color = match self.tone {
                            DotStatusTone::Semantic => color,
                            DotStatusTone::Inherit => window.text_style().color,
                        };
                        run(&stage, bounds, &Inks::single(color), window, cx);
                    },
                )
                .size_full(),
            )
            .children(self.label.map(announcement))
    }
}
