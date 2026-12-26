//! The plan that both kinds of map draw, with its key and summary.

use std::collections::HashMap;
use std::rc::Rc;

use dioxus::html::geometry::PixelsVector2D;
use dioxus::prelude::*;

use super::model::SeatStatus;
use super::view::{SeatMapView, ViewKeyItem, ViewMark, ViewSeat, ViewTable};
use crate::class::compose;
use crate::form::native_check_indicator;

/// Attributes that the fieldset and the figure share.
#[derive(Clone, PartialEq)]
pub(super) struct RootAttributes {
    pub(super) attributes: Vec<Attribute>,
    pub(super) class: String,
    pub(super) layout: &'static str,
    pub(super) size: &'static str,
}

#[derive(Default)]
struct PlanNodes {
    /// The first chosen seat, where a wide plan opens.
    chosen: Option<String>,
    /// The plan opened, or somebody scrolled it first.
    opened: bool,
    plan: Option<Rc<MountedData>>,
    seats: HashMap<String, Rc<MountedData>>,
    viewport: Option<Rc<MountedData>>,
}

/// The mounted elements of one map. Dioxus Native mounts none, so nothing here acts there.
#[derive(Clone, Copy, PartialEq)]
pub(super) struct PlanElements {
    nodes: CopyValue<PlanNodes>,
}

pub(super) fn use_plan_elements() -> PlanElements {
    PlanElements {
        nodes: use_hook(|| CopyValue::new(PlanNodes::default())),
    }
}

impl PlanElements {
    pub(super) fn mount_seat(mut self, id: String, node: Rc<MountedData>) {
        self.nodes.write().seats.insert(id, node);
    }

    pub(super) fn unmount_seat(mut self, id: &str) {
        // The map can be gone before its seats.
        if let Ok(mut nodes) = self.nodes.try_write() {
            nodes.seats.remove(id);
        }
    }

    pub(super) fn seat(self, id: &str) -> Option<Rc<MountedData>> {
        self.nodes.peek().seats.get(id).cloned()
    }

    pub(super) fn viewport(self) -> Option<Rc<MountedData>> {
        self.nodes.peek().viewport.clone()
    }

    /// Opens a plan that is wider than its viewport at its first chosen seat, or else at its
    /// center. A hidden plan, or one that fits, may still need it after a resize.
    fn open(mut self) {
        let (viewport, target) = {
            let nodes = self.nodes.peek();

            if nodes.opened {
                return;
            }

            let chosen = nodes.chosen.as_ref().and_then(|id| nodes.seats.get(id));

            (
                nodes.viewport.clone(),
                chosen.or(nodes.plan.as_ref()).cloned(),
            )
        };
        let (Some(viewport), Some(target)) = (viewport, target) else {
            return;
        };

        self.nodes.write().opened = true;
        spawn(async move {
            // A renderer that can't measure can't open the plan later either.
            let opened = center(&viewport, &target).await.unwrap_or(true);

            if let Ok(mut nodes) = self.nodes.try_write() {
                nodes.opened = opened;
            }
        });
    }
}

/// Scrolls the target to the middle of the viewport, and returns whether that is settled.
async fn center(viewport: &MountedData, target: &MountedData) -> MountedResult<bool> {
    let offset = viewport.get_scroll_offset().await?;

    // Someone who scrolled earlier keeps their place.
    if offset.x != 0.0 {
        return Ok(true);
    }

    let frame = viewport.get_client_rect().await?;
    let content = viewport.get_scroll_size().await?;

    // The scroll width is a rounded number, so a pixel more isn't an overflow yet.
    if frame.width() <= 0.0 || content.width <= frame.width() + 1.0 {
        return Ok(false);
    }

    // A distance on the screen works in both writing directions, and the browser keeps it inside
    // the range.
    let distance = target.get_client_rect().await?.center().x - frame.center().x;

    viewport
        .scroll(
            PixelsVector2D::new(offset.x + distance, offset.y),
            ScrollBehavior::Instant,
        )
        .await?;

    Ok(true)
}

/// Blitz has no `translate` property and resolves no percentage in `transform`, so an element
/// moves back by half its size with margins. A mark gets the size of a seat for that.
const NATIVE_SEAT: &str =
    "margin:calc(var(--_ui-seat-size) * -0.5) 0 0 calc(var(--_ui-seat-size) * -0.5)";
const NATIVE_MARK: &str = "display:flex;align-items:center;justify-content:center;\
     width:var(--_ui-seat-size);height:var(--_ui-seat-size);\
     margin:calc(var(--_ui-seat-size) * -0.5) 0 0 calc(var(--_ui-seat-size) * -0.5)";
const NATIVE_TABLE: &str = "height:calc(var(--ui-seat-radius) * 2 * var(--_ui-seat-size));\
     margin:calc(var(--ui-seat-radius) * var(--_ui-seat-size) * -1) 0 0 \
     calc(var(--ui-seat-radius) * var(--_ui-seat-size) * -1)";

/// Joins the declarations that every renderer gets with the ones for Dioxus Native.
fn style(base: String, native: bool, extra: &str) -> String {
    if native && !extra.is_empty() {
        format!("{base};{extra}")
    } else {
        base
    }
}

fn place_style(x: &str, y: &str) -> String {
    format!("--ui-seat-x:{x};--ui-seat-y:{y}")
}

/// Where a seat is.
pub(super) fn seat_style(seat: &ViewSeat, native: bool) -> String {
    style(place_style(&seat.x, &seat.y), native, NATIVE_SEAT)
}

/// The size of the plan. Blitz knows neither `:has()` nor container units, and fills a box with
/// its inset shadow, so the rules that use them are replaced.
fn plan_style(view: &SeatMapView, layout: &str, native: bool) -> String {
    let mut extra = String::from("--_ui-seat-size:var(--_ui-seat-size-min)");

    if layout == "cabin" {
        extra.push_str(";border:1px solid hsl(var(--line));box-shadow:none");
    } else if layout != "arc" && view.stage.is_some() {
        extra.push_str(";--_ui-seat-map-top:1.6");
    }

    style(
        format!(
            "--ui-seat-map-width:{};--ui-seat-map-height:{}",
            view.width, view.height
        ),
        native,
        &extra,
    )
}

/// What a dot shows on Dioxus Native, where the pseudo-elements, the `:checked` state and the inset
/// ring of the stylesheet don't work.
#[derive(Clone, Copy, Default, PartialEq)]
pub(super) struct NativeDot {
    pub(super) checked: bool,
    pub(super) status: SeatStatus,
    pub(super) tone: Option<&'static str>,
    /// Draws the focus ring.
    pub(super) ringed: bool,
}

impl NativeDot {
    fn style(self) -> Option<String> {
        let mut style = String::new();

        if self.checked {
            style.push_str(
                "width:82%;border-style:none;background-color:hsl(var(--brand-solid));box-shadow:none",
            );
        } else if self.status == SeatStatus::Available {
            // Blitz draws a dashed border as a solid one, so the neutral ring is thinner instead.
            style.push_str(if self.tone == Some("neutral") {
                "border:1px solid hsl(var(--_ui-seat-tone));box-shadow:none"
            } else {
                "border:2px solid hsl(var(--_ui-seat-tone) / 0.75);box-shadow:none"
            });
        }

        if self.ringed {
            style.push_str(";outline:2px solid hsl(var(--ink));outline-offset:2px");
        }

        (!style.is_empty()).then_some(style)
    }

    pub(super) fn render(self) -> Element {
        let has_center =
            !self.checked && self.status == SeatStatus::Available && self.tone == Some("accent");

        rsx! {
            span { aria_hidden: "true", class: "ui-seat-map__dot", style: self.style(),
                if self.checked {
                    {native_check_indicator("checkbox", "true")}
                }
                if has_center {
                    span { style: "position:absolute;inset:32%;border-radius:50%;background-color:hsl(var(--_ui-seat-tone))" }
                }
            }
        }
    }
}

fn render_mark(class: &'static str, mark: &ViewMark, native: bool) -> Element {
    let style = style(place_style(&mark.x, &mark.y), native, NATIVE_MARK);

    rsx! {
        span { key: "{class}-{mark.x}-{mark.y}", aria_hidden: "true", class, style, "{mark.text}" }
    }
}

fn render_table(table: &ViewTable, native: bool) -> Element {
    let ViewMark { text, x, y } = &table.mark;
    let place = format!("{};--ui-seat-radius:{}", place_style(x, y), table.radius);
    let style = style(place, native, NATIVE_TABLE);

    rsx! {
        span { key: "table-{x}-{y}", aria_hidden: "true", class: "ui-seat-map__table", style, "{text}" }
    }
}

/// What [`render_plan`] draws besides the seats.
pub(super) struct Plan<'a> {
    pub(super) elements: PlanElements,
    pub(super) label: &'a str,
    pub(super) layout: &'static str,
    pub(super) native: bool,
    pub(super) view: &'a SeatMapView,
}

/// The scrolling viewport with the plan in it. `seat` renders one seat and gives it its id as key.
pub(super) fn render_plan(plan: &Plan<'_>, seat: impl Fn(&ViewSeat) -> Element) -> Element {
    let Plan {
        mut elements,
        label,
        layout,
        native,
        view,
    } = *plan;
    let plan_name = view.read_only.then(|| view.plan_name.clone());
    let plan_role = view.read_only.then_some("img");

    elements.nodes.write().chosen = view.selected.first().cloned();

    rsx! {
        div {
            aria_label: label,
            class: "ui-seat-map__viewport",
            "data-slot": "seat-map-viewport",
            role: "region",
            // A wide plan scrolls, so a keyboard has to reach it.
            tabindex: "0",
            onmounted: move |event| elements.nodes.write().viewport = Some(event.data()),
            onresize: move |_| elements.open(),
            div {
                aria_label: plan_name,
                class: "ui-seat-map__plan",
                "data-slot": "seat-map-plan",
                role: plan_role,
                style: plan_style(view, layout, native),
                onmounted: move |event| elements.nodes.write().plan = Some(event.data()),
                onresize: move |_| elements.open(),
                if let Some(stage) = &view.stage {
                    span { aria_hidden: "true", class: "ui-seat-map__stage", "{stage}" }
                }
                for mark in &view.column_labels {
                    {render_mark("ui-seat-map__column-label", mark, native)}
                }
                for table in &view.tables {
                    {render_table(table, native)}
                }
                for group in &view.groups {
                    div {
                        key: "{group.key}",
                        aria_label: "{group.name}",
                        class: "ui-seat-map__row",
                        role: "group",
                        if let Some(mark) = &group.label {
                            {render_mark("ui-seat-map__row-label", mark, native)}
                        }
                        for mark in &group.notes {
                            {render_mark("ui-seat-map__note", mark, native)}
                        }
                        for item in &group.seats {
                            {seat(item)}
                        }
                    }
                }
            }
        }
    }
}

/// The marks in use and what they mean. A seat's own name says the same, so it stays silent.
pub(super) fn render_key(items: &[ViewKeyItem], native: bool) -> Element {
    if items.is_empty() {
        return rsx! {};
    }

    rsx! {
        div { aria_hidden: "true", class: "ui-seat-map__key", "data-slot": "seat-map-key",
            for item in items {
                span {
                    key: "{item.status.as_str()}-{item.tone.unwrap_or_default()}-{item.accessible}-{item.text}",
                    class: "ui-seat-map__key-item",
                    span {
                        class: "ui-seat-map__seat",
                        "data-accessible": item.accessible.then_some(""),
                        "data-status": item.status.as_str(),
                        "data-tier-tone": item.tone,
                        if native {
                            {NativeDot { status: item.status, tone: item.tone, ..NativeDot::default() }.render()}
                        } else {
                            span { class: "ui-seat-map__dot" }
                        }
                    }
                    "{item.text}"
                }
            }
        }
    }
}

/// The live text under the plan. Without `show` it is still announced.
pub(super) fn render_summary(text: &str, show: bool) -> Element {
    let class = compose([
        Some("ui-seat-map__summary"),
        (!show).then_some("ui-sr-only"),
    ]);

    rsx! {
        output { class, "data-slot": "seat-map-summary", "{text}" }
    }
}
