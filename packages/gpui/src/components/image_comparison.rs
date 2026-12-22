//! A before-and-after comparison for images and tiled captures.

use std::cell::Cell;
use std::rc::Rc;

use gpui_kit::accesskit::ActionData;
use gpui_kit::base::{
    A11yDisabledExt as _, ElementExt as _, LayoutDirection, LogicalStyledExt as _,
};
use gpui_kit::component::ActiveTheme as _;
use gpui_kit::{
    AccessibleAction, AnyElement, App, AppContext as _, Bounds, ContentMask, Div, DragMoveEvent,
    Element, ElementId, EntityId, GlobalElementId, InspectorElementId, InteractiveElement as _,
    IntoElement, LayoutId, MouseButton, Orientation, ParentElement, Pixels, RenderOnce, Role,
    SharedString, StatefulInteractiveElement, Styled, TestSupportExt as _, Window, div, px,
    relative,
};

use super::non_blank;

/// How to show the two layers. Only reveal and overlay accept input.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum ImageComparisonMode {
    /// Reveal the after layer from the start edge up to the divider.
    #[default]
    Reveal,
    /// Use the percentage as the opacity of the after layer.
    Overlay,
    /// Give each layer half of the frame, in reading order.
    SideBySide,
    /// Show only the original.
    Before,
    /// Show only the result.
    After,
}

type Change = Rc<dyn Fn(&f64, &mut Window, &mut App)>;

/// A controlled comparison that fills its parent. Supply two noninteractive elements sized
/// for the frame, such as images or columns of image tiles. The application owns the media,
/// captions, frame dimensions and current percentage.
///
/// ```no_run
/// # use gpui_kit::{Styled as _, div};
/// # use lumen_gpui::ImageComparison;
/// let comparison = ImageComparison::new("preview", div().size_full(), div().size_full())
///     .aria_label("Compare revisions")
///     .value(35.0)
///     .on_value_change(|percent, _, _| println!("{percent}% after"));
/// ```
#[derive(IntoElement)]
pub struct ImageComparison {
    id: ElementId,
    before: AnyElement,
    after: AnyElement,
    mode: ImageComparisonMode,
    label: SharedString,
    value_label: Option<SharedString>,
    value: f64,
    disabled: bool,
    on_change: Option<Change>,
}

impl ImageComparison {
    /// Starts in reveal mode at 50%. Give each comparison a stable, unique ID.
    pub fn new(
        id: impl Into<ElementId>,
        before: impl IntoElement,
        after: impl IntoElement,
    ) -> Self {
        Self {
            id: id.into(),
            before: before.into_any_element(),
            after: after.into_any_element(),
            mode: ImageComparisonMode::default(),
            label: "Compare images".into(),
            value_label: None,
            value: 50.0,
            disabled: false,
            on_change: None,
        }
    }

    /// Changes the presentation while keeping the same percentage.
    #[must_use]
    pub const fn mode(mut self, mode: ImageComparisonMode) -> Self {
        self.mode = mode;
        self
    }

    /// The after layer's percentage, rounded to a whole step from 0 to 100.
    /// Non-finite values fall back to 50.
    #[must_use]
    pub fn value(mut self, value: f64) -> Self {
        self.value = normalize(value);
        self
    }

    /// Names the comparison for assistive technology.
    #[must_use]
    pub fn aria_label(mut self, label: impl Into<SharedString>) -> Self {
        if let Some(label) = non_blank(label) {
            self.label = label;
        }
        self
    }

    /// Localizes the spoken percentage, for example "35% revised".
    #[must_use]
    pub fn value_label(mut self, label: impl Into<SharedString>) -> Self {
        self.value_label = non_blank(label);
        self
    }

    /// Keeps the current view visible and disables input.
    #[must_use]
    pub const fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    /// Reports a changed percentage. Pass it back through [`value`](Self::value) on the next
    /// render. Without a handler the slider is disabled.
    #[must_use]
    pub fn on_value_change(
        mut self,
        handler: impl Fn(&f64, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_change = Some(Rc::new(handler));
        self
    }
}

fn normalize(value: f64) -> f64 {
    if !value.is_finite() {
        50.0
    } else if value <= 0.0 {
        0.0
    } else {
        value.min(100.0).round()
    }
}

// Keep the layer at full width during layout. Only its visible area changes, so images and
// columns of tiles stay registered as the divider moves, even inside a scrolled viewport.
struct Reveal {
    layer: AnyElement,
    fraction: f32,
    rtl: bool,
}

impl Element for Reveal {
    type RequestLayoutState = ();
    type PrepaintState = ContentMask<Pixels>;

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
        (self.layer.request_layout(window, cx), ())
    }

    fn prepaint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        mut bounds: Bounds<Pixels>,
        (): &mut (),
        window: &mut Window,
        cx: &mut App,
    ) -> ContentMask<Pixels> {
        let width = bounds.size.width * self.fraction;
        if self.rtl {
            bounds.origin.x += bounds.size.width - width;
        }
        bounds.size.width = width;
        let mask = ContentMask { bounds };
        window.with_content_mask(Some(mask), |window| {
            self.layer.prepaint(window, cx);
        });
        mask
    }

    fn paint(
        &mut self,
        _: Option<&GlobalElementId>,
        _: Option<&InspectorElementId>,
        _: Bounds<Pixels>,
        (): &mut (),
        mask: &mut ContentMask<Pixels>,
        window: &mut Window,
        cx: &mut App,
    ) {
        window.with_content_mask(Some(*mask), |window| self.layer.paint(window, cx));
    }
}

fn layers(
    before: AnyElement,
    after: AnyElement,
    mode: ImageComparisonMode,
    fraction: f32,
    cx: &App,
) -> Div {
    let frame = div()
        .relative()
        .size_full()
        .overflow_hidden()
        .bg(cx.theme().muted);
    let layer = |media| div().absolute().inset_0().child(media);
    match mode {
        ImageComparisonMode::Before => frame.child(layer(before)),
        ImageComparisonMode::After => frame.child(layer(after)),
        ImageComparisonMode::SideBySide => {
            let half = |media| {
                div()
                    .flex_1()
                    .min_w_0()
                    .h_full()
                    .overflow_hidden()
                    .child(media)
            };
            frame
                .flex()
                .flex_row_dir(cx)
                .child(half(before))
                .child(half(after))
        }
        ImageComparisonMode::Overlay => frame
            .child(layer(before))
            .child(layer(after).opacity(fraction)),
        ImageComparisonMode::Reveal => {
            let rtl = LayoutDirection::global(cx).is_rtl();
            let divider = div()
                .absolute()
                .top_0()
                .left(relative(if rtl { 1.0 - fraction } else { fraction }))
                .ml(px(-2.))
                .w(px(4.))
                .h_full()
                .bg(cx.theme().primary)
                .border_x_1()
                .border_color(cx.theme().background);
            frame
                .child(layer(before))
                .child(Reveal {
                    layer: layer(after).bg(cx.theme().muted).into_any_element(),
                    fraction,
                    rtl,
                })
                .child(divider)
        }
    }
}

struct ComparisonDrag(EntityId);

#[derive(Clone)]
struct Input {
    value: f64,
    rtl: bool,
    change: Change,
}

impl Input {
    fn bind<E>(
        self,
        control: E,
        key: ElementId,
        bounds: Rc<Cell<Bounds<Pixels>>>,
        window: &mut Window,
        cx: &mut App,
    ) -> E
    where
        E: StatefulInteractiveElement + Styled,
    {
        let state = window.use_keyed_state(key, cx, |_, cx| cx.focus_handle().tab_stop(true));
        let id = state.entity_id();
        let focus = state.read(cx).clone();
        let first_bounds = bounds.clone();
        let start = self.clone();
        let (press, drag, keys) = (self.clone(), self.clone(), self.clone());
        let (increment, decrement) = (self.clone(), self.clone());
        let ring = cx.theme().ring;
        control
            .key_context("LumenImageComparison")
            .track_focus(&focus)
            .cursor_col_resize()
            .block_mouse_except_scroll()
            .focus_visible(move |s| s.border_2().border_color(ring))
            .on_mouse_down(MouseButton::Left, move |event, window, cx| {
                focus.focus(window, cx);
                if event.click_count == 2 {
                    press.set(50.0, window, cx);
                } else {
                    press.point(event.position.x, bounds.get(), window, cx);
                }
            })
            .on_drag(ComparisonDrag(id), move |_, _, window, cx| {
                // The movement that starts the drag precedes the first drag-move event.
                start.point(window.mouse_position().x, first_bounds.get(), window, cx);
                cx.stop_propagation();
                cx.new(|_| gpui_kit::Empty)
            })
            .on_drag_move(move |event: &DragMoveEvent<ComparisonDrag>, window, cx| {
                if event.drag(cx).0 == id {
                    drag.point(event.event.position.x, event.bounds, window, cx);
                }
            })
            .on_key_down(move |event, window, cx| {
                if !event.keystroke.modifiers.modified() {
                    keys.key(&event.keystroke.key, window, cx);
                }
            })
            .on_a11y_action(AccessibleAction::Increment, move |_, window, cx| {
                increment.set(increment.value + 1.0, window, cx);
            })
            .on_a11y_action(AccessibleAction::Decrement, move |_, window, cx| {
                decrement.set(decrement.value - 1.0, window, cx);
            })
            .on_a11y_action(AccessibleAction::SetValue, move |data, window, cx| {
                if let Some(ActionData::NumericValue(value)) = data
                    && value.is_finite()
                {
                    self.set(*value, window, cx);
                }
            })
    }

    fn set(&self, value: f64, window: &mut Window, cx: &mut App) {
        let next = normalize(value);
        if (self.value - next).abs() >= 1.0 {
            (self.change)(&next, window, cx);
        }
    }

    fn point(&self, x: Pixels, bounds: Bounds<Pixels>, window: &mut Window, cx: &mut App) {
        if bounds.size.width > px(0.) {
            let offset = if self.rtl {
                bounds.right() - x
            } else {
                x - bounds.left()
            };
            self.set(
                f64::from(offset) * 100.0 / f64::from(bounds.size.width),
                window,
                cx,
            );
        }
    }

    fn key(&self, key: &str, window: &mut Window, cx: &mut App) {
        let right = if self.rtl { -1.0 } else { 1.0 };
        let next = match key {
            "right" => self.value + right,
            "left" => self.value - right,
            "up" => self.value + 1.0,
            "down" => self.value - 1.0,
            "pageup" => self.value + 10.0,
            "pagedown" => self.value - 10.0,
            "home" => 0.0,
            "end" => 100.0,
            _ => return,
        };
        cx.stop_propagation();
        self.set(next, window, cx);
    }
}

impl RenderOnce for ImageComparison {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        #[allow(
            clippy::cast_possible_truncation,
            reason = "whole percentages from 0 to 100 fit in f32"
        )]
        let fraction = self.value as f32 / 100.0;
        let media = layers(self.before, self.after, self.mode, fraction, cx);
        let surface = div()
            .id(self.id.clone())
            .test_support()
            .aria_label(self.label);
        if !matches!(
            self.mode,
            ImageComparisonMode::Reveal | ImageComparisonMode::Overlay
        ) {
            return surface
                .role(Role::Image)
                .size_full()
                .child(media)
                .into_any_element();
        }

        // An independent input layer keeps the focus ring out of the image layout.
        let frame = div().relative().size_full().child(media);
        let control = surface
            .absolute()
            .inset_0()
            .role(Role::Slider)
            .aria_orientation(Orientation::Horizontal)
            .aria_numeric_value(self.value)
            .aria_min_numeric_value(0.0)
            .aria_max_numeric_value(100.0)
            .aria_numeric_value_step(1.0)
            .aria_value(
                self.value_label
                    .unwrap_or_else(|| format!("{}% After", self.value).into()),
            );
        let Some(change) = self.on_change.filter(|_| !self.disabled) else {
            return frame.child(control.a11y_disabled(true)).into_any_element();
        };

        // Measure the image frame so the focus border cannot change the pointer scale.
        let bounds = Rc::new(Cell::new(Bounds::default()));
        let input = Input {
            value: self.value,
            rtl: LayoutDirection::global(cx).is_rtl(),
            change,
        };
        let control = input.bind(control, self.id, bounds.clone(), window, cx);
        frame
            .on_prepaint(move |frame, _, _| bounds.set(frame))
            .child(control.a11y_disabled(false))
            .into_any_element()
    }
}
