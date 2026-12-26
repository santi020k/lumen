//! Everything a map draws and speaks, ready to render in this order: positions as CSS numbers,
//! accessible names, the key and the summary. A port of `createLumenSeatMapView` in
//! `packages/core/src/seat-map.ts`.

use std::collections::{HashMap, HashSet};
use std::rc::Rc;

use super::layout::{Geometry, Mark, SeatMapLayout, layout_seat_map, round};
use super::model::{
    MAX_TIERS, Seat, SeatCapacity, SeatCounts, SeatPlanOptions, SeatRow, SeatSection, SeatStatus,
    SeatTier, SeatTierTone, count_rows, create_seat_capacity, normalize_seat_sections,
    parse_seat_plan, trimmed,
};
use crate::inputs::number_field_locale::js_trim;
use crate::navigation::util::format_template;

/// Localized copy for a [`SeatMap`](super::SeatMap). Unset or blank fields keep the English
/// default. The placeholders in braces are filled in.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct SeatMapLabels {
    /// A wheelchair place. Defaults to `Wheelchair place`.
    pub accessible: Option<String>,
    /// The available status. Defaults to `Available`.
    pub available: Option<String>,
    /// The blocked status. Defaults to `Blocked`.
    pub blocked: Option<String>,
    /// How full a read-only map is. Defaults to `{taken} of {total} taken`.
    pub capacity: Option<String>,
    /// The refusal of a seat past the maximum. Defaults to `You can choose up to {max}`.
    pub full: Option<String>,
    /// The held status. Defaults to `Held`.
    pub held: Option<String>,
    /// Held places of a read-only map. Defaults to `{count} held`.
    pub held_count: Option<String>,
    /// The summary of an empty selection. Defaults to `No seats selected`.
    pub none: Option<String>,
    /// The message of a required map with nothing chosen. Defaults to `Choose a seat`.
    pub required: Option<String>,
    /// A row's name. Defaults to `Row {row}, {available} of {total} free`.
    pub row_summary: Option<String>,
    /// A seat's name. Defaults to `Seat {seat}`.
    pub seat: Option<String>,
    /// The summary of a selection. Defaults to `{count} selected: {seats}`.
    pub selected: Option<String>,
    /// The stage of an arc. Defaults to `Stage`.
    pub stage: Option<String>,
    /// A table's name. Defaults to `Table {table}, {available} of {total} free`.
    pub table_summary: Option<String>,
    /// The taken status. Defaults to `Taken`.
    pub taken: Option<String>,
}

/// The labels after the defaults are filled in.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct SeatMapText {
    accessible: Rc<str>,
    available: Rc<str>,
    blocked: Rc<str>,
    capacity: Rc<str>,
    pub(super) full: Rc<str>,
    held: Rc<str>,
    held_count: Rc<str>,
    pub(super) none: Rc<str>,
    pub(super) required: Rc<str>,
    row_summary: Rc<str>,
    seat: Rc<str>,
    pub(super) selected: Rc<str>,
    stage: Rc<str>,
    table_summary: Rc<str>,
    taken: Rc<str>,
}

impl SeatMapText {
    pub(super) fn new(labels: &SeatMapLabels) -> Self {
        let or = |label: &Option<String>, fallback: &str| -> Rc<str> {
            label
                .as_deref()
                .filter(|label| !js_trim(label).is_empty())
                .unwrap_or(fallback)
                .into()
        };

        Self {
            accessible: or(&labels.accessible, "Wheelchair place"),
            available: or(&labels.available, "Available"),
            blocked: or(&labels.blocked, "Blocked"),
            capacity: or(&labels.capacity, "{taken} of {total} taken"),
            full: or(&labels.full, "You can choose up to {max}"),
            held: or(&labels.held, "Held"),
            held_count: or(&labels.held_count, "{count} held"),
            none: or(&labels.none, "No seats selected"),
            required: or(&labels.required, "Choose a seat"),
            row_summary: or(
                &labels.row_summary,
                "Row {row}, {available} of {total} free",
            ),
            seat: or(&labels.seat, "Seat {seat}"),
            selected: or(&labels.selected, "{count} selected: {seats}"),
            stage: or(&labels.stage, "Stage"),
            table_summary: or(
                &labels.table_summary,
                "Table {table}, {available} of {total} free",
            ),
            taken: or(&labels.taken, "Taken"),
        }
    }

    fn status(&self, status: SeatStatus) -> &str {
        match status {
            SeatStatus::Available => &self.available,
            SeatStatus::Held => &self.held,
            SeatStatus::Taken => &self.taken,
            SeatStatus::Blocked => &self.blocked,
        }
    }

    /// A seat's accessible name, such as `Seat A, Window, Extra legroom, $24, Taken`. The status is
    /// named only when the seat can't be chosen. The row note is for a map where no row name speaks
    /// it already.
    fn describe_seat(
        &self,
        seat: &Seat,
        row_note: Option<&str>,
        tier: Option<&SeatTier>,
    ) -> String {
        join_parts([
            Some(format_template(&self.seat, &[("seat", seat.text())]).as_str()),
            seat.accessible.then_some(&*self.accessible),
            seat.note.as_deref(),
            row_note,
            tier.map(|tier| tier.label.as_str()),
            tier.and_then(|tier| tier.price.as_deref()),
            (seat.status != SeatStatus::Available).then(|| self.status(seat.status)),
        ])
    }

    /// A row's accessible name with its note, such as `Row 12, 3 of 6 free, Exit`.
    fn describe_row(&self, row: &SeatRow, name: &str) -> String {
        let counts = count_rows([row]);

        join_parts([
            Some(
                format_template(
                    &self.row_summary,
                    &[
                        ("available", &counts.available.to_string()),
                        ("row", name),
                        ("total", &counts.total.to_string()),
                    ],
                )
                .as_str(),
            ),
            row.note.as_deref(),
        ])
    }

    /// The summary of a selection, such as `2 selected: 12A, 12B`.
    pub(super) fn describe_selection(&self, selection: &[String]) -> String {
        if selection.is_empty() {
            return self.none.to_string();
        }

        format_template(
            &self.selected,
            &[
                ("count", &selection.len().to_string()),
                ("seats", &selection.join(", ")),
            ],
        )
    }

    fn describe_capacity(&self, counts: SeatCounts) -> String {
        let taken = format_template(
            &self.capacity,
            &[
                ("taken", &counts.taken.to_string()),
                ("total", &counts.total.to_string()),
            ],
        );
        let held = (counts.held > 0)
            .then(|| format_template(&self.held_count, &[("count", &counts.held.to_string())]));

        join_parts([Some(taken.as_str()), held.as_deref()])
    }

    /// The refusal of a seat past the maximum.
    pub(super) fn describe_full(&self, max: usize) -> String {
        format_template(&self.full, &[("max", &max.to_string())])
    }
}

fn join_parts<'a>(parts: impl IntoIterator<Item = Option<&'a str>>) -> String {
    parts
        .into_iter()
        .flatten()
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join(", ")
}

/// Text with its center as CSS numbers.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct ViewMark {
    pub(super) text: String,
    pub(super) x: String,
    pub(super) y: String,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct ViewSeat {
    pub(super) accessible: bool,
    pub(super) checked: bool,
    pub(super) id: String,
    /// Accessible name.
    pub(super) name: String,
    pub(super) status: SeatStatus,
    /// The `data-tier-tone` value. The brand tone is the plain ring, so it has none.
    pub(super) tone: Option<&'static str>,
    pub(super) x: String,
    pub(super) y: String,
}

impl ViewSeat {
    pub(super) fn is_free(&self) -> bool {
        self.status == SeatStatus::Available
    }
}

/// A row, or a whole table.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct ViewGroup {
    pub(super) key: String,
    pub(super) label: Option<ViewMark>,
    /// Accessible name.
    pub(super) name: String,
    pub(super) notes: Vec<ViewMark>,
    pub(super) seats: Vec<ViewSeat>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct ViewKeyItem {
    pub(super) accessible: bool,
    pub(super) status: SeatStatus,
    pub(super) text: String,
    pub(super) tone: Option<&'static str>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct ViewTable {
    pub(super) mark: ViewMark,
    pub(super) radius: String,
}

/// Everything the component draws and speaks.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct SeatMapView {
    pub(super) column_labels: Vec<ViewMark>,
    /// Positions as numbers, for the arrow keys.
    pub(super) geometry: Geometry,
    pub(super) groups: Vec<ViewGroup>,
    pub(super) height: String,
    /// Only the tiers and statuses in use.
    pub(super) key: Vec<ViewKeyItem>,
    /// The accessible name of a read-only plan, such as `Main hall, 52 of 80 taken, 8 held`.
    pub(super) plan_name: String,
    /// Asked for, or a map from a capacity.
    pub(super) read_only: bool,
    /// The clean sections, for `toggle_seat`.
    pub(super) sections: Vec<SeatSection>,
    /// Available seats of the selection, in map order.
    pub(super) selected: Vec<String>,
    pub(super) stage: Option<String>,
    /// The selection, or how many places are taken in a read-only map.
    pub(super) summary: String,
    pub(super) tables: Vec<ViewTable>,
    pub(super) width: String,
}

impl SeatMapView {
    /// Every seat in reading order.
    pub(super) fn seats(&self) -> impl Iterator<Item = &ViewSeat> {
        self.groups.iter().flat_map(|group| &group.seats)
    }

    /// The first seat that can be chosen.
    pub(super) fn first_free(&self) -> Option<&str> {
        self.seats()
            .find(|seat| seat.is_free())
            .map(|seat| seat.id.as_str())
    }

    /// Every seat that can be chosen.
    pub(super) fn free_seats(&self) -> HashSet<&str> {
        self.seats()
            .filter(|seat| seat.is_free())
            .map(|seat| seat.id.as_str())
            .collect()
    }

    /// Whether this seat exists and can be chosen.
    pub(super) fn is_free(&self, id: &str) -> bool {
        self.seats().any(|seat| seat.id == id && seat.is_free())
    }
}

/// What a view is made from. The seats come from the first of `sections`, `rows`, `plan` and
/// `capacity` that is given.
pub(super) struct ViewInput<'a> {
    pub(super) capacity: Option<&'a SeatCapacity>,
    pub(super) label: &'a str,
    pub(super) layout: SeatMapLayout,
    pub(super) plan: Option<&'a str>,
    pub(super) read_only: bool,
    pub(super) rows: Option<&'a [SeatRow]>,
    pub(super) sections: Option<&'a [SeatSection]>,
    pub(super) selected: &'a [String],
    pub(super) stage: Option<&'a str>,
    pub(super) tiers: &'a [SeatTier],
}

struct Source {
    counts: SeatCounts,
    read_only: bool,
    sections: Vec<SeatSection>,
}

fn read_source(input: &ViewInput<'_>) -> Source {
    let main = |rows: Vec<SeatRow>| normalize_seat_sections(&[SeatSection::new("main", rows)]);
    let sections = if let Some(sections) = input.sections {
        normalize_seat_sections(sections)
    } else if let Some(rows) = input.rows {
        main(rows.to_vec())
    } else if let Some(plan) = input.plan {
        main(parse_seat_plan(plan, &SeatPlanOptions::default()))
    } else if let Some(capacity) = input.capacity {
        // A large total is drawn to scale, and its text keeps the real numbers.
        return Source {
            counts: capacity.counts(),
            read_only: true,
            sections: normalize_seat_sections(&[create_seat_capacity(capacity)]),
        };
    } else {
        Vec::new()
    };

    Source {
        counts: count_rows(sections.iter().flat_map(|section| &section.rows)),
        read_only: input.read_only,
        sections,
    }
}

/// Clean tiers without repeated ids.
fn read_tiers(tiers: &[SeatTier]) -> Vec<SeatTier> {
    let mut ids = HashSet::new();

    tiers
        .iter()
        .take(MAX_TIERS)
        .filter(|tier| !tier.id.is_empty() && ids.insert(tier.id.as_str()))
        .map(|tier| SeatTier {
            id: tier.id.clone(),
            label: trimmed(Some(&tier.label)).unwrap_or_else(|| tier.id.clone()),
            price: trimmed(tier.price.as_deref()),
            tone: tier.tone,
        })
        .collect()
}

fn view_tone(tier: Option<&SeatTier>) -> Option<&'static str> {
    tier.map(|tier| tier.tone)
        .filter(|tone| *tone != SeatTierTone::Brand)
        .map(SeatTierTone::as_str)
}

/// Tiers with a seat left to choose, then the statuses, then the wheelchair mark.
fn read_key(
    sections: &[SeatSection],
    tiers: &[SeatTier],
    by_id: &HashMap<&str, &SeatTier>,
    text: &SeatMapText,
) -> Vec<ViewKeyItem> {
    let mut statuses = HashSet::new();
    let mut used = HashSet::new();
    let mut has_accessible = false;

    let seats = sections
        .iter()
        .flat_map(|section| &section.rows)
        .flat_map(|row| row.seats.iter().flatten());

    for seat in seats {
        let tier = seat
            .tier
            .as_deref()
            .filter(|_| seat.status == SeatStatus::Available)
            .and_then(|tier| by_id.get(tier));

        if let Some(tier) = tier {
            used.insert(tier.id.as_str());
        } else {
            statuses.insert(seat.status);
        }

        has_accessible |= seat.accessible;
    }

    let tiers = tiers
        .iter()
        .filter(|tier| used.contains(tier.id.as_str()))
        .map(|tier| ViewKeyItem {
            accessible: false,
            status: SeatStatus::Available,
            text: join_parts([Some(tier.label.as_str()), tier.price.as_deref()]),
            tone: view_tone(Some(tier)),
        });
    let statuses = SeatStatus::ALL
        .into_iter()
        .filter(|status| statuses.contains(status))
        .map(|status| ViewKeyItem {
            accessible: false,
            status,
            text: text.status(status).to_string(),
            tone: None,
        });
    let accessible = has_accessible.then(|| ViewKeyItem {
        accessible: true,
        status: SeatStatus::Available,
        text: text.accessible.to_string(),
        tone: None,
    });

    tiers.chain(statuses).chain(accessible).collect()
}

fn css_number(value: f64) -> String {
    round(value).to_string()
}

fn view_mark(mark: &Mark) -> ViewMark {
    ViewMark {
        text: mark.text.clone(),
        x: css_number(mark.x),
        y: css_number(mark.y),
    }
}

fn read_stage(input: &ViewInput<'_>, text: &SeatMapText) -> Option<String> {
    match input.stage {
        Some(stage) => trimmed(Some(stage)),
        None => (input.layout == SeatMapLayout::Arc).then(|| text.stage.to_string()),
    }
}

/// Builds the groups of a view and collects its selection on the way.
struct GroupReader<'a> {
    chosen: HashSet<&'a str>,
    places: HashMap<&'a str, (f64, f64)>,
    selected: Vec<String>,
    text: &'a SeatMapText,
    tiers: &'a HashMap<&'a str, &'a SeatTier>,
}

impl GroupReader<'_> {
    fn seats(&mut self, row: &SeatRow, row_note: Option<&str>) -> Vec<ViewSeat> {
        row.seats
            .iter()
            .flatten()
            .filter_map(|seat| {
                let (x, y) = self.places.get(seat.id.as_str()).copied()?;
                let tier = seat
                    .tier
                    .as_deref()
                    .and_then(|tier| self.tiers.get(tier))
                    .copied();
                let checked =
                    seat.status == SeatStatus::Available && self.chosen.contains(seat.id.as_str());

                if checked {
                    self.selected.push(seat.id.clone());
                }

                Some(ViewSeat {
                    accessible: seat.accessible,
                    checked,
                    id: seat.id.clone(),
                    name: self.text.describe_seat(seat, row_note, tier),
                    status: seat.status,
                    tone: view_tone(tier),
                    x: css_number(x),
                    y: css_number(y),
                })
            })
            .collect()
    }

    fn table(&mut self, section: &SeatSection, name: &str) -> ViewGroup {
        let counts = count_rows(&section.rows);

        ViewGroup {
            key: section.id.clone(),
            label: None,
            name: format_template(
                &self.text.table_summary,
                &[
                    ("available", &counts.available.to_string()),
                    ("table", name),
                    ("total", &counts.total.to_string()),
                ],
            ),
            notes: Vec::new(),
            seats: section
                .rows
                .iter()
                .flat_map(|row| self.seats(row, row.note.as_deref()))
                .collect(),
        }
    }

    fn row(&mut self, section: &SeatSection, index: usize, row: &SeatRow) -> ViewGroup {
        let number = (index + 1).to_string();
        let name = self.text.describe_row(
            row,
            if row.label.is_empty() {
                &number
            } else {
                &row.label
            },
        );

        ViewGroup {
            key: format!("{}-{index}", section.id),
            label: None,
            // Two sections can both have a row A, so a named section is spoken too.
            name: join_parts([section.label.as_deref(), Some(name.as_str())]),
            notes: Vec::new(),
            seats: self.seats(row, None),
        }
    }
}

/// Turns any input into what the component draws, so every framework shows and speaks the same map.
/// Seats that can't be chosen are never checked.
pub(super) fn create_view(input: &ViewInput<'_>, text: &SeatMapText) -> SeatMapView {
    let Source {
        counts,
        read_only,
        sections,
    } = read_source(input);
    let geometry = layout_seat_map(&sections, input.layout);
    let tiers = read_tiers(input.tiers);
    let by_id: HashMap<&str, &SeatTier> =
        tiers.iter().map(|tier| (tier.id.as_str(), tier)).collect();
    let is_tables = input.layout == SeatMapLayout::Tables;
    let table_name = |index: usize| {
        sections
            .get(index)
            .and_then(|section| section.label.clone())
            .unwrap_or_else(|| (index + 1).to_string())
    };
    let mut reader = GroupReader {
        chosen: input.selected.iter().map(String::as_str).collect(),
        places: geometry
            .seats
            .iter()
            .map(|seat| (seat.id.as_str(), (seat.x, seat.y)))
            .collect(),
        selected: Vec::new(),
        text,
        tiers: &by_id,
    };
    let mut groups = Vec::new();
    let mut positions: HashMap<(usize, usize), usize> = HashMap::new();

    for (index, section) in sections.iter().enumerate() {
        if is_tables {
            groups.push(reader.table(section, &table_name(index)));

            continue;
        }

        for (position, row) in section.rows.iter().enumerate() {
            positions.insert((index, position), groups.len());
            groups.push(reader.row(section, position, row));
        }
    }

    let selected = reader.selected;

    for row in &geometry.row_labels {
        if let Some(position) = positions.get(&(row.section, row.row)) {
            groups[*position].label = Some(view_mark(&row.mark));
        }
    }

    for row in &geometry.row_notes {
        if let Some(position) = positions.get(&(row.section, row.row)) {
            groups[*position].notes.push(view_mark(&row.mark));
        }
    }

    let capacity = text.describe_capacity(counts);

    SeatMapView {
        column_labels: geometry.column_labels.iter().map(view_mark).collect(),
        groups,
        height: css_number(geometry.height),
        key: read_key(&sections, &tiers, &by_id, text),
        plan_name: join_parts([Some(js_trim(input.label)), Some(capacity.as_str())]),
        read_only,
        stage: read_stage(input, text),
        summary: if read_only {
            capacity
        } else {
            text.describe_selection(&selected)
        },
        selected,
        tables: geometry
            .tables
            .iter()
            .map(|table| ViewTable {
                mark: ViewMark {
                    text: table_name(table.section),
                    x: css_number(table.x),
                    y: css_number(table.y),
                },
                radius: css_number(table.radius),
            })
            .collect(),
        width: css_number(geometry.width),
        geometry,
        sections,
    }
}
