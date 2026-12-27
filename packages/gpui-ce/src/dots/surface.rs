//! `DotSurface`, like Lumen's web and Dioxus `DotSurface`.

use gpui::prelude::FluentBuilder as _;
use gpui::{
    AnyElement, App, Bounds, Element, ElementId, Entity, GlobalElementId, InspectorElementId,
    InteractiveElement as _, IntoElement, LayoutId, ParentElement, Pixels, RenderOnce,
    SharedString, Styled as _, Window, div,
};

use super::paint::{Inks, Stage, is_nearby, paint, redraw, request, single};
use super::scene::{Pace, Phase, SurfaceScene};
use super::{DotTone, announcement, non_blank};
use crate::theme::ActiveTheme as _;

/// What the work behind a [`DotSurface`] is doing.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum DotSurfaceStatus {
    /// The surface is loose dots and its content is hidden.
    #[default]
    Pending,
    /// The dots settle and the content takes their place.
    Ready,
    /// The dots settle in the danger color, with a short shake. The content stays hidden.
    Error,
}

impl DotSurfaceStatus {
    const fn phase(self) -> Phase {
        match self {
            Self::Pending => Phase::Pending,
            Self::Ready => Phase::Done,
            Self::Error => Phase::Failed,
        }
    }
}

/// A surface that comes apart into dots while its content is pending and settles into it.
///
/// It always has the size of its content. Until the surface is ready the content is laid out but
/// can't be seen, pressed, focused or read by assistive technology, so describe the work with a
/// [`label`](Self::label). Show what went wrong next to a surface that failed.
///
/// With [`App::reduce_motion`] each status shows at once, in one still frame.
///
/// ```no_run
/// use gpui::{ParentElement as _, px};
/// use lumen_gpui_ce::{DotSurface, DotSurfaceStatus};
///
/// let is_added = false;
/// let card = DotSurface::new("payment-card")
///     .status(if is_added { DotSurfaceStatus::Ready } else { DotSurfaceStatus::Pending })
///     .label(if is_added { "Card added" } else { "Adding card" })
///     .radius(px(12.))
///     .child("Visa ending in 4242");
/// ```
#[derive(IntoElement)]
pub struct DotSurface {
    id: ElementId,
    status: DotSurfaceStatus,
    tone: DotTone,
    label: Option<SharedString>,
    radius: Option<Pixels>,
    children: Vec<AnyElement>,
}

impl DotSurface {
    /// A pending surface in the brand color. The `id` keeps its motion between frames.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            status: DotSurfaceStatus::default(),
            tone: DotTone::default(),
            label: None,
            radius: None,
            children: Vec::new(),
        }
    }

    /// What the work behind the surface is doing.
    #[must_use]
    pub const fn status(mut self, status: DotSurfaceStatus) -> Self {
        self.status = status;
        self
    }

    /// Color of most dots; a few take its companion colors while they are loose.
    #[must_use]
    pub const fn tone(mut self, tone: DotTone) -> Self {
        self.tone = tone;
        self
    }

    /// Text for assistive technology that says what the surface is doing, such as `Adding card`.
    /// It is announced politely when it changes. Blank text is ignored.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = non_blank(label);
        self
    }

    /// Corner radius of the content, so no dot settles outside it. It is the theme's large radius
    /// by default.
    #[must_use]
    pub const fn radius(mut self, radius: Pixels) -> Self {
        self.radius = Some(radius);
        self
    }
}

impl ParentElement for DotSurface {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for DotSurface {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let phase = self.status.phase();
        let stage = window.use_keyed_state(self.id.clone(), cx, |_, cx| {
            Stage::new(SurfaceScene::new(phase), cx)
        });
        let (pace, shows_content, opacity) = stage.update(cx, |stage, cx| {
            stage.scene.set_phase(phase);
            let pace = stage.step(cx, SurfaceScene::step);
            let scene = &stage.scene;
            (pace, scene.shows_content(), scene.content_opacity())
        });
        let theme = cx.theme();

        div()
            .id(self.id)
            .relative()
            .child(SurfaceContent {
                content: div()
                    .when(opacity < 1., |content| content.opacity(single(opacity)))
                    .children(self.children)
                    .into_any_element(),
                shows_content,
                stage,
                pace,
                radius: self.radius.unwrap_or(theme.card_radius()),
                inks: self.tone.inks(theme),
            })
            .children(self.label.map(announcement))
    }
}

/// Lays the content out in every status, and gives it the rest of a frame only when it shows.
/// Content that is not prepainted has no hitboxes, focus stops or accessibility nodes.
struct SurfaceContent {
    content: AnyElement,
    shows_content: bool,
    stage: Entity<Stage<SurfaceScene>>,
    pace: Pace,
    radius: Pixels,
    inks: Inks,
}

impl IntoElement for SurfaceContent {
    type Element = Self;

    fn into_element(self) -> Self {
        self
    }
}

impl Element for SurfaceContent {
    type RequestLayoutState = ();
    type PrepaintState = ();

    fn id(&self) -> Option<ElementId> {
        None
    }

    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }

    fn request_layout(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        window: &mut Window,
        cx: &mut App,
    ) -> (LayoutId, ()) {
        (self.content.request_layout(window, cx), ())
    }

    fn prepaint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        _: Bounds<Pixels>,
        (): &mut (),
        window: &mut Window,
        cx: &mut App,
    ) {
        if self.shows_content {
            self.content.prepaint(window, cx);
        }
    }

    fn paint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        bounds: Bounds<Pixels>,
        (): &mut (),
        (): &mut (),
        window: &mut Window,
        cx: &mut App,
    ) {
        if self.shows_content {
            self.content.paint(window, cx);
        }
        if !is_nearby(bounds, window) {
            if self.stage.update(cx, |stage, _| stage.scene.finish()) {
                redraw(&self.stage, cx);
            }
            return;
        }
        let size = (bounds.size.width.into(), bounds.size.height.into());
        let radius = self.radius.into();
        paint(
            &self.stage,
            bounds,
            &self.inks,
            window,
            cx,
            |stage, dots, _| {
                stage.scene.place(size, radius);
                stage.scene.draw(dots);
            },
        );
        request(&self.stage, self.pace, window, cx);
    }
}
