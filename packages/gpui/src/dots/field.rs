//! `DotField`, like Lumen's web and Dioxus `DotField`.

use std::cell::RefCell;
use std::rc::Rc;

use gpui_kit::component::ActiveTheme as _;
use gpui_kit::component::StyledExt as _;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    AnyElement, App, Bounds, DispatchPhase, ElementId, Entity, Hitbox, HitboxBehavior,
    InteractiveElement as _, IntoElement, MouseButton, MouseDownEvent, MouseMoveEvent,
    ParentElement, Pixels, Point, RenderOnce, StyleRefinement, Styled, TestSupportExt as _, Window,
    canvas, div, px,
};

use super::DotTone;
use super::model::Area;
use super::paint::{Stage, run};
use super::scene::FieldScene;

/// Space between the dots of a [`DotField`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum DotDensity {
    /// 22 pixels.
    Low,
    /// 16 pixels.
    #[default]
    Medium,
    /// 12 pixels.
    High,
}

impl DotDensity {
    const fn spacing(self) -> f64 {
        match self {
            Self::Low => 22.,
            Self::Medium => 16.,
            Self::High => 12.,
        }
    }
}

/// A lattice of dots with a slow wave through it, for welcome screens and empty areas.
///
/// The dots fade out around its content, a pointer pushes them, and a press sends a ripple.
/// Neither takes a press or a scroll from the content. Content keeps its natural size in a column;
/// style the field like a `div` to place it. Without content the field fills its parent, so
/// `.absolute().inset_0()` makes it a background.
///
/// With [`App::reduce_motion`] it shows one still frame. The dots are decorative, so assistive
/// technology meets only the content.
///
/// ```no_run
/// use gpui_kit::{ParentElement as _, Styled as _, px};
/// use lumen_gpui::{DotDensity, DotField};
///
/// let welcome = DotField::new("welcome")
///     .density(DotDensity::High)
///     .h(px(320.))
///     .items_center()
///     .justify_center()
///     .child("Open a folder to start");
/// ```
#[derive(IntoElement)]
pub struct DotField {
    id: ElementId,
    density: DotDensity,
    tone: DotTone,
    calm: bool,
    interactive: bool,
    style: StyleRefinement,
    children: Vec<AnyElement>,
}

impl DotField {
    /// A medium field in the brand color. The `id` keeps its motion between frames.
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            density: DotDensity::default(),
            tone: DotTone::default(),
            calm: true,
            interactive: true,
            style: StyleRefinement::default(),
            children: Vec::new(),
        }
    }

    /// Space between dots. A very large field spreads them further apart to limit its work.
    #[must_use]
    pub const fn density(mut self, density: DotDensity) -> Self {
        self.density = density;
        self
    }

    /// Color of the raised dots. The others use the muted text color.
    #[must_use]
    pub const fn tone(mut self, tone: DotTone) -> Self {
        self.tone = tone;
        self
    }

    /// Whether dots stay away from the content. On by default.
    #[must_use]
    pub const fn calm(mut self, calm: bool) -> Self {
        self.calm = calm;
        self
    }

    /// Whether the pointer pushes dots and presses send ripples. On by default.
    #[must_use]
    pub const fn interactive(mut self, interactive: bool) -> Self {
        self.interactive = interactive;
        self
    }
}

impl Styled for DotField {
    fn style(&mut self) -> &mut StyleRefinement {
        &mut self.style
    }
}

impl ParentElement for DotField {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for DotField {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let stage = window.use_keyed_state(self.id.clone(), cx, |_, cx| {
            Stage::new(FieldScene::default(), cx)
        });
        let theme = cx.theme();
        let inks = self.tone.inks(theme);
        let spacing = self.density.spacing();
        // The canvas comes before the content, so it paints below, and reads where the content
        // ended up when it paints.
        let quiet = Rc::new(RefCell::new(Vec::new()));
        let lattice = canvas(
            |bounds, window, _| window.insert_hitbox(bounds, HitboxBehavior::Normal),
            {
                let quiet = quiet.clone();
                move |bounds, hitbox: Hitbox, window, cx| {
                    let pointer = (self.interactive && hitbox.is_hovered(window))
                        .then(|| within(window.mouse_position(), bounds));
                    stage.update(cx, |stage, _| {
                        stage.scene.place(
                            (bounds.size.width.into(), bounds.size.height.into()),
                            spacing,
                            quiet.take(),
                        );
                        stage.scene.point(pointer);
                    });
                    run(&stage, bounds, &inks, window, cx);
                    if self.interactive && !cx.reduce_motion() {
                        listen(&stage, &hitbox, window);
                    }
                }
            },
        )
        .absolute()
        .inset_0()
        .size_full();

        div()
            .on_children_prepainted(move |children, _, _| {
                if self.calm {
                    let origin = children
                        .first()
                        .map_or_else(Point::default, |canvas| canvas.origin);
                    *quiet.borrow_mut() = children
                        .iter()
                        .skip(1)
                        .map(|child| area(*child, origin))
                        .collect();
                }
            })
            .id(self.id)
            .test_support()
            .relative()
            .flex()
            .flex_col()
            .items_start()
            .overflow_hidden()
            .rounded(theme.radius_lg)
            .map(|field| {
                if self.children.is_empty() {
                    field.size_full()
                } else {
                    field.w_full().min_h(px(192.))
                }
            })
            .refine_style(&self.style)
            .child(lattice)
            .children(self.children)
    }
}

/// A window position, measured from the corner of `bounds`.
pub(super) fn within(position: Point<Pixels>, bounds: Bounds<Pixels>) -> (f64, f64) {
    let local = position - bounds.origin;
    (local.x.into(), local.y.into())
}

fn area(bounds: Bounds<Pixels>, origin: Point<Pixels>) -> Area {
    let from = bounds.origin - origin;
    let to = bounds.bottom_right() - origin;
    Area {
        left: from.x.into(),
        top: from.y.into(),
        right: to.x.into(),
        bottom: to.y.into(),
    }
}

/// Follows the pointer without taking its events: the content and everything around the field get
/// every press and scroll.
fn listen(stage: &Entity<Stage<FieldScene>>, hitbox: &Hitbox, window: &mut Window) {
    wake_on_hover(stage, hitbox, window);
    let (stage, hitbox) = (stage.clone(), hitbox.clone());
    // Content may stop a press on its way up, so the ripple starts on the way down.
    window.on_mouse_event(move |press: &MouseDownEvent, phase, window, cx| {
        if phase == DispatchPhase::Capture
            && press.button == MouseButton::Left
            && hitbox.is_hovered(window)
        {
            let (x, y) = within(press.position, hitbox.bounds);
            stage.update(cx, |stage, cx| {
                stage.scene.ripple(x, y);
                cx.notify();
            });
        }
    });
}

/// Draws a frame when the pointer arrives. From then on a hovered scene moves by itself and reads
/// the pointer in every frame, including the one that sees it leave.
pub(super) fn wake_on_hover<S: 'static>(
    stage: &Entity<Stage<S>>,
    hitbox: &Hitbox,
    window: &mut Window,
) {
    if !hitbox.is_hovered(window) {
        let (stage, hitbox) = (stage.clone(), hitbox.clone());
        window.on_mouse_event(move |_: &MouseMoveEvent, phase, window, cx| {
            if phase == DispatchPhase::Capture && hitbox.is_hovered(window) {
                stage.update(cx, |_, cx| cx.notify());
            }
        });
    }
}
