//! `SeatMap`: a plan of seats to choose from, and the helpers that build one.
//!
//! The model, the layouts and the keyboard are ports of `@santi020k/lumen-core`, and the markup
//! matches lumen-react's `SeatMap`.

mod bridge;
mod field;
mod layout;
mod model;
mod plan;
#[cfg(test)]
mod tests;
mod view;

use std::rc::Rc;

use dioxus::prelude::*;

use field::{SeatMapField, SeatMapPicture};
pub use layout::SeatMapLayout;
pub use model::{
    Seat, SeatCapacity, SeatCounts, SeatPlanOptions, SeatRow, SeatRowsOptions, SeatSection,
    SeatStatus, SeatTier, SeatTierRange, SeatTierTone, SeatToggleResult, count_seats,
    create_seat_capacity, create_seat_rows, parse_seat_plan, suggest_seats,
};
use plan::RootAttributes;
pub use view::SeatMapLabels;
use view::{SeatMapText, ViewInput, create_view};

use crate::class::compose;
use crate::hooks::use_controllable;

/// The size of the seats in a [`SeatMap`]. The `--ui-seat-size` custom property overrides it.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum SeatMapSize {
    /// Seats of 1.75rem.
    Sm,
    /// Seats of 2.25rem.
    #[default]
    Md,
    /// Seats of 2.75rem.
    Lg,
}

impl SeatMapSize {
    /// The `data-size` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Sm => "sm",
            Self::Md => "md",
            Self::Lg => "lg",
        }
    }
}

/// What [`SeatMapProps::on_value_change`] receives after a press on a seat.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SeatMapChange {
    /// What the press did. With [`SeatToggleResult::Full`] the maximum is reached, so the selection
    /// stayed the same.
    pub result: SeatToggleResult,
    /// Ids of the selected seats, in map order.
    pub value: Vec<String>,
}

/// Props for [`SeatMap`].
#[derive(Props, Clone, PartialEq)]
pub struct SeatMapProps {
    /// Names the map and its scrolling plan.
    #[props(into)]
    pub label: String,
    /// The seats, in sections such as cabin classes or tables. When several of `sections`, `rows`,
    /// `plan` and `capacity` are set, the first one in that order wins.
    pub sections: Option<Vec<SeatSection>>,
    /// The seats of a map with one section. See [`create_seat_rows`].
    pub rows: Option<Vec<SeatRow>>,
    /// The seats drawn as text. See [`parse_seat_plan`].
    #[props(into)]
    pub plan: Option<String>,
    /// A count such as "52 of 80", for a map without individual seats. It is always read-only.
    pub capacity: Option<SeatCapacity>,
    /// The arrangement of the seats.
    #[props(default)]
    pub layout: SeatMapLayout,
    /// Kinds of seats with their own mark, name and price.
    #[props(default)]
    pub tiers: Vec<SeatTier>,
    /// Form field name. Each selected seat submits its id under it.
    #[props(into)]
    pub name: Option<String>,
    /// Id of the form that owns the seats, when the map is outside it.
    #[props(into)]
    pub form: Option<String>,
    /// The most seats a visitor can choose. With `1`, a new seat replaces the old one.
    pub max: Option<usize>,
    /// Shows the map without inputs.
    #[props(default)]
    pub read_only: bool,
    /// Asks for at least one seat before the form submits (web and desktop).
    #[props(default)]
    pub required: bool,
    /// Disables every seat.
    #[props(default)]
    pub disabled: bool,
    /// Text of the stage or the screen. Defaults to the stage label in an arc and to nothing in the
    /// other layouts; an empty string hides it.
    #[props(into)]
    pub stage: Option<String>,
    /// Whether to explain the marks in use. Defaults to `true`.
    pub show_key: Option<bool>,
    /// Whether to show the selection under the plan. Without it the selection is still announced.
    /// Defaults to `true`.
    pub show_summary: Option<bool>,
    /// Localized copy.
    #[props(default)]
    pub labels: SeatMapLabels,
    /// The size of the seats.
    #[props(default)]
    pub size: SeatMapSize,
    /// Ids of the selected seats. Setting it makes the component controlled.
    pub value: Option<Vec<String>>,
    /// Ids of the seats that start selected when `value` is not set. A form reset returns to them.
    #[props(default)]
    pub default_value: Vec<String>,
    /// Called after every press on a seat, refused ones included. A form reset doesn't call it.
    pub on_value_change: Option<EventHandler<SeatMapChange>>,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<fieldset>` or global attribute.
    #[props(extends = GlobalAttributes, extends = fieldset)]
    pub attributes: Vec<Attribute>,
}

/// A plan of seats to choose from: rows, an arc around a stage, a cabin or round tables.
///
/// Each seat is a native checkbox, so the map submits with its form. With `read_only` or
/// `capacity` it is a picture of how full a place is.
///
/// ```
/// use dioxus::prelude::*;
/// use lumen_dioxus::{SeatMap, SeatMapLayout, SeatRowsOptions, create_seat_rows};
///
/// fn app() -> Element {
///     let rows = create_seat_rows(&SeatRowsOptions::new("ABC DEF", 20).with_taken(["1A", "2C"]));
///
///     rsx! {
///         SeatMap { label: "Choose your seats", layout: SeatMapLayout::Cabin, max: 2, name: "seat", rows }
///     }
/// }
/// ```
#[component]
pub fn SeatMap(props: SeatMapProps) -> Element {
    let default_value = props.default_value;
    let on_value_change = props.on_value_change;
    let initial = default_value.clone();
    let selection = use_controllable(props.value, move || initial, None);
    let on_choose = use_callback(move |change: SeatMapChange| {
        selection.select(change.value.clone());

        if let Some(handler) = on_value_change {
            handler.call(change);
        }

        selection.peek()
    });
    let on_restore = use_callback(move |()| {
        selection.select(default_value.clone());

        selection.peek()
    });

    let text = SeatMapText::new(&props.labels);
    let mut view = create_view(
        &ViewInput {
            capacity: props.capacity.as_ref(),
            label: &props.label,
            layout: props.layout,
            plan: props.plan.as_deref(),
            read_only: props.read_only,
            rows: props.rows.as_deref(),
            sections: props.sections.as_deref(),
            selected: &selection.get(),
            stage: props.stage.as_deref(),
            tiers: &props.tiers,
        },
        &text,
    );

    if props.show_key == Some(false) {
        view.key.clear();
    }

    let view = Rc::new(view);
    let root = RootAttributes {
        attributes: props.attributes,
        class: compose([Some("ui-seat-map"), props.class.as_deref()]),
        layout: props.layout.as_str(),
        size: props.size.as_str(),
    };
    let show_summary = props.show_summary.unwrap_or(true);

    if view.read_only {
        return rsx! {
            SeatMapPicture { label: props.label, root, show_summary, view }
        };
    }

    rsx! {
        SeatMapField {
            disabled: props.disabled,
            form: props.form,
            label: props.label,
            max: props.max,
            name: props.name,
            on_choose,
            on_restore,
            required: props.required,
            root,
            show_summary,
            text: Rc::new(text),
            view,
        }
    }
}
