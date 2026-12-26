//! `DotShape`, like Lumen's web and Dioxus `DotShape`.

use std::rc::Rc;

use gpui_kit::component::ActiveTheme as _;
use gpui_kit::prelude::FluentBuilder as _;
use gpui_kit::{
    App, AppContext as _, Context, ElementId, FontWeight, HitboxBehavior, InteractiveElement as _,
    IntoElement, ParentElement as _, Pixels, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled, Task, TestSupportExt as _, Window, canvas, div, px,
    relative,
};

use super::DotTone;
use super::field::{wake_on_hover, within};
use super::mask::{Drawing, Mask, Source};
use super::model::{clamp_count, layout_shape, shape_gap};
use super::paint::{Inks, Stage, redraw, run, single};
use super::scene::{Dot, Frame, Pace, Scene, ShapeScene};
use crate::components::non_blank;

const DEFAULT_SIZE: Pixels = px(64.);

/// Text or an SVG drawn in dots. A new value sends the same dots to the new shape.
///
/// Text uses the font around it in bold, and assistive technology reads it as normal text. With
/// the `fonts` feature the dots follow Lumen's bundled fonts; text in another font needs that font
/// installed on the system, or the dots fall back to a similar one.
///
/// With [`App::reduce_motion`] the shape shows at once, in one still frame.
///
/// ```no_run
/// use gpui_kit::px;
/// use lumen_gpui::DotShape;
///
/// let total = DotShape::text("total", "1,204").count(600).size(px(96.));
/// let mark = DotShape::svg(
///     "mark",
///     r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>"#,
/// )
/// .label("Lumen");
/// ```
#[derive(IntoElement)]
pub struct DotShape {
    id: ElementId,
    content: Content,
    label: Option<SharedString>,
    count: Option<usize>,
    size: Pixels,
    tone: DotTone,
    interactive: bool,
}

enum Content {
    Text(SharedString),
    Svg(SharedString),
}

impl DotShape {
    fn new(id: impl Into<ElementId>, content: Content) -> Self {
        Self {
            id: id.into(),
            content,
            label: None,
            count: None,
            size: DEFAULT_SIZE,
            tone: DotTone::default(),
            interactive: true,
        }
    }

    /// One line of text. The `id` keeps the dots between values.
    pub fn text(id: impl Into<ElementId>, text: impl Into<SharedString>) -> Self {
        let text: SharedString = text.into();
        // Dots fill one line, so a line break becomes a space.
        let line = if text.contains(char::is_control) {
            text.replace(char::is_control, " ").into()
        } else {
            text
        };
        Self::new(id, Content::Text(line))
    }

    /// The solid parts of an SVG document, whatever their color. It is decorative without a
    /// [`label`](Self::label). An SVG that can't be read shows nothing.
    pub fn svg(id: impl Into<ElementId>, svg: impl Into<SharedString>) -> Self {
        Self::new(id, Content::Svg(svg.into()))
    }

    /// Names the shape for assistive technology. An SVG needs it when it means something; text
    /// already names itself. Blank text is ignored.
    #[must_use]
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = non_blank(label);
        self
    }

    /// An exact number of dots, from 40 to 5000. The size decides by default. A shape too small
    /// for them gets as many as fit.
    #[must_use]
    pub fn count(mut self, count: usize) -> Self {
        self.count = Some(clamp_count(count));
        self
    }

    /// Text size, or the height of an SVG. It is 64 pixels by default.
    #[must_use]
    pub const fn size(mut self, size: Pixels) -> Self {
        self.size = size;
        self
    }

    /// Color of the dots.
    #[must_use]
    pub const fn tone(mut self, tone: DotTone) -> Self {
        self.tone = tone;
        self
    }

    /// Whether the pointer pushes the dots apart. On by default.
    #[must_use]
    pub const fn interactive(mut self, interactive: bool) -> Self {
        self.interactive = interactive;
        self
    }
}

/// Everything that decides where the dots of a mask go.
#[derive(Clone, Copy, PartialEq)]
struct Place {
    size: (f64, f64),
    count: Option<usize>,
    gap: f64,
}

/// The dots of a shape and the mask they fill.
struct Shape {
    scene: ShapeScene,
    source: Option<Source>,
    /// The mask of `source`, once it is drawn.
    mask: Option<Rc<Mask>>,
    /// Where the dots of `mask` are, once they are placed.
    place: Option<Place>,
    drawing: Option<Task<()>>,
}

impl Scene for Shape {
    fn advance(&mut self, frame: Frame, dots: &mut Vec<Dot>) -> Pace {
        self.scene.advance(frame, dots)
    }
}

impl Shape {
    fn new() -> Self {
        Self {
            scene: ShapeScene::new(),
            source: None,
            mask: None,
            place: None,
            drawing: None,
        }
    }

    /// Draws the mask of a new source in the background. The dots keep their last shape until then.
    fn show(
        stage: &mut Stage<Self>,
        source: Source,
        window: &Window,
        cx: &mut Context<Stage<Self>>,
    ) {
        if stage.scene.source.as_ref() == Some(&source) {
            return;
        }
        let drawing = Drawing::new(&source, window, cx);
        let mask = cx.background_spawn(async move { drawing.draw() });
        stage.scene.source = Some(source);
        stage.scene.mask = None;
        stage.scene.place = None;
        stage.scene.drawing = Some(cx.spawn(async move |stage, cx| {
            let mask = mask.await;
            // The stage is gone when its element is.
            let _ = stage.update(cx, |stage, cx| {
                if mask.is_none() {
                    stage.scene.scene = ShapeScene::new();
                }
                stage.scene.mask = mask.map(Rc::new);
                cx.notify();
            });
        }));
    }

    /// Sends the dots to a new shape, or puts them in place again when only the size changed.
    fn arrange(&mut self, place: Place) {
        let Some(mask) = self.mask.clone().filter(|_| self.place != Some(place)) else {
            return;
        };
        let (width, height) = place.size;
        let layout = layout_shape(
            &|x, y| mask.contains(x / width, y / height),
            width,
            height,
            place.count,
            place.gap,
        );
        self.scene.place(layout, place.size, self.place.is_none());
        self.place = Some(place);
    }

    /// Whether dots stand in for the text, now or as soon as this frame paints.
    fn covers_text(&self) -> bool {
        !self.scene.is_empty() || (self.mask.is_some() && self.place.is_none())
    }
}

impl RenderOnce for DotShape {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let stage =
            window.use_keyed_state(self.id.clone(), cx, |_, cx| Stage::new(Shape::new(), cx));
        let source = match &self.content {
            Content::Text(text) => Source::Text {
                text: text.clone(),
                family: window.text_style().font_family,
            },
            Content::Svg(svg) => Source::Svg(svg.clone()),
        };
        let (covers_text, aspect) = stage.update(cx, |stage, cx| {
            Shape::show(stage, source, window, cx);
            let shape = &stage.scene;
            let aspect = shape.mask.as_ref().map_or(1., |mask| mask.aspect());
            (shape.covers_text(), aspect)
        });
        let color = self.tone.color(cx.theme());
        let gap = shape_gap(self.size.into());
        let dots = canvas(
            |bounds, window, _| window.insert_hitbox(bounds, HitboxBehavior::Normal),
            move |bounds, hitbox, window, cx| {
                if bounds.is_empty() {
                    return;
                }
                let pointer = (self.interactive && hitbox.is_hovered(window))
                    .then(|| within(window.mouse_position(), bounds));
                let lost_text = stage.update(cx, |stage, _| {
                    let shape = &mut stage.scene;
                    shape.arrange(Place {
                        size: (bounds.size.width.into(), bounds.size.height.into()),
                        count: self.count,
                        gap,
                    });
                    shape.scene.point(pointer);
                    covers_text && !shape.covers_text()
                });
                if lost_text {
                    // The shape is too small for a single dot, so the text comes back.
                    redraw(&stage, cx);
                }
                run(&stage, bounds, &Inks::single(color), window, cx);
                if self.interactive && !cx.reduce_motion() {
                    wake_on_hover(&stage, &hitbox, window);
                }
            },
        )
        .absolute()
        .inset_0()
        .size_full();

        let shape = div().id(self.id).test_support().flex().flex_none();
        let shape = match (self.label, &self.content) {
            (Some(label), _) => shape.role(Role::Image).aria_label(label),
            (None, Content::Text(text)) => shape.role(Role::Label).aria_value(text.clone()),
            (None, Content::Svg(_)) => shape,
        };
        let frame = div()
            .relative()
            .flex_none()
            .map(|frame| match self.content {
                Content::Text(text) => frame
                    .text_size(self.size)
                    .line_height(relative(1.))
                    .font_weight(FontWeight::BOLD)
                    .whitespace_nowrap()
                    .text_color(color)
                    .child(div().when(covers_text, Styled::invisible).child(text)),
                Content::Svg(_) => frame.h(self.size).w(self.size * single(aspect)),
            });
        shape.child(frame.child(dots))
    }
}
