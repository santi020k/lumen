//! Seats, rows and sections: the types an app describes a map with, the helpers that build them
//! and the selection rules. A port of `packages/core/src/seat-map.ts`.
//!
//! Sections, plans and counts often come from outside the app, so every function bounds and cleans
//! what it reads instead of failing.

use std::collections::{HashMap, HashSet};
use std::ops::RangeInclusive;

use crate::inputs::number_field_locale::{is_js_whitespace, js_trim};

/// Seats in one map. Anything past it is dropped.
pub(super) const MAX_SEATS: usize = 2000;

/// Cells in one row, gaps included. Anything past it is dropped.
pub(super) const MAX_ROW_SEATS: usize = 80;

/// Tiers and tier ranges past this many are ignored, so a long list can't multiply the work of
/// every row.
pub(super) const MAX_TIERS: usize = 100;

/// Every seat id repeats its row's label, so a label's length is bounded too.
const MAX_ROW_LABEL: usize = 64;

/// The largest number of a first row.
const MAX_START: usize = 1_000_000;

/// A count as a number. Every count that reaches it is far below `u32::MAX`.
pub(super) fn units(count: usize) -> f64 {
    f64::from(u32::try_from(count).unwrap_or(u32::MAX))
}

/// Whether a seat can be chosen, and how it is drawn when it can't.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum SeatStatus {
    /// Free to choose.
    #[default]
    Available,
    /// Kept for someone else for a while.
    Held,
    /// Sold or occupied.
    Taken,
    /// Not for use.
    Blocked,
}

impl SeatStatus {
    /// Every status, in the order of the key.
    pub(super) const ALL: [Self; 4] = [Self::Available, Self::Held, Self::Taken, Self::Blocked];

    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Available => "available",
            Self::Held => "held",
            Self::Taken => "taken",
            Self::Blocked => "blocked",
        }
    }
}

/// How a [`SeatTier`] is drawn. Tiers differ by their mark as well as their color.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum SeatTierTone {
    /// A plain ring.
    #[default]
    Brand,
    /// A ring with a center dot.
    Accent,
    /// A dashed ring.
    Neutral,
}

impl SeatTierTone {
    /// The tone's name.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Brand => "brand",
            Self::Accent => "accent",
            Self::Neutral => "neutral",
        }
    }
}

/// One seat of a [`SeatMap`](super::SeatMap).
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Seat {
    /// Submitted value, unique in the map, such as `12A`.
    pub id: String,
    /// Shown and spoken seat name inside its row, such as `A`. Defaults to the id.
    pub label: Option<String>,
    /// Whether the seat can be chosen.
    pub status: SeatStatus,
    /// Id of a [`SeatTier`].
    pub tier: Option<String>,
    /// Spoken detail, such as `Window`.
    pub note: Option<String>,
    /// Marks a wheelchair place.
    pub accessible: bool,
}

impl Seat {
    /// An available seat named after its id.
    pub fn new(id: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            ..Self::default()
        }
    }

    /// Names the seat inside its row.
    #[must_use]
    pub fn with_label(mut self, label: impl Into<String>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// Sets the status.
    #[must_use]
    pub fn with_status(mut self, status: SeatStatus) -> Self {
        self.status = status;
        self
    }

    /// Puts the seat in the tier with this id.
    #[must_use]
    pub fn with_tier(mut self, tier: impl Into<String>) -> Self {
        self.tier = Some(tier.into());
        self
    }

    /// Adds a spoken detail.
    #[must_use]
    pub fn with_note(mut self, note: impl Into<String>) -> Self {
        self.note = Some(note.into());
        self
    }

    /// Sets whether the seat is a wheelchair place.
    #[must_use]
    pub fn accessible(mut self, accessible: bool) -> Self {
        self.accessible = accessible;
        self
    }

    /// The seat's own label, or its id.
    pub(super) fn text(&self) -> &str {
        self.label.as_deref().unwrap_or(&self.id)
    }

    pub(super) fn is_available(&self) -> bool {
        self.status == SeatStatus::Available
    }
}

/// One row of a [`SeatSection`].
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct SeatRow {
    /// Row name, such as `12`. Empty for a row without one.
    pub label: String,
    /// Drawn at both outer sides of the row and spoken with its name, such as `Exit`.
    pub note: Option<String>,
    /// The seats from left to right. `None` is a gap: an aisle or a missing seat.
    pub seats: Vec<Option<Seat>>,
    /// Leaves a walkway in front of this row.
    pub space_before: bool,
}

impl SeatRow {
    /// A row with these seats and gaps.
    pub fn new(label: impl Into<String>, seats: impl IntoIterator<Item = Option<Seat>>) -> Self {
        Self {
            label: label.into(),
            seats: seats.into_iter().collect(),
            ..Self::default()
        }
    }

    /// Adds a note, such as `Exit`.
    #[must_use]
    pub fn with_note(mut self, note: impl Into<String>) -> Self {
        self.note = Some(note.into());
        self
    }

    /// Sets whether a walkway is in front of this row.
    #[must_use]
    pub fn space_before(mut self, space_before: bool) -> Self {
        self.space_before = space_before;
        self
    }
}

/// A part of a map: a cabin class, a balcony, or one table in [`SeatMapLayout::Tables`].
///
/// [`SeatMapLayout::Tables`]: super::SeatMapLayout::Tables
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct SeatSection {
    /// Unique id. A repeated or empty one is replaced instead of losing its seats.
    pub id: String,
    /// Spoken before each row name, and drawn on a table. A table without one is numbered.
    pub label: Option<String>,
    /// The rows from front to back.
    pub rows: Vec<SeatRow>,
}

impl SeatSection {
    /// A section without a label.
    pub fn new(id: impl Into<String>, rows: Vec<SeatRow>) -> Self {
        Self {
            id: id.into(),
            label: None,
            rows,
        }
    }

    /// Names the section.
    #[must_use]
    pub fn with_label(mut self, label: impl Into<String>) -> Self {
        self.label = Some(label.into());
        self
    }
}

/// A kind of seat with its own mark, name and price.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct SeatTier {
    /// The id that seats refer to.
    pub id: String,
    /// Name in the key and in each seat's accessible name.
    pub label: String,
    /// Already formatted text, so the app localizes money itself.
    pub price: Option<String>,
    /// How its seats are drawn.
    pub tone: SeatTierTone,
}

impl SeatTier {
    /// A tier with the plain ring and no price.
    pub fn new(id: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            ..Self::default()
        }
    }

    /// Adds a formatted price, such as `$24`.
    #[must_use]
    pub fn with_price(mut self, price: impl Into<String>) -> Self {
        self.price = Some(price.into());
        self
    }

    /// Sets the mark of its seats.
    #[must_use]
    pub fn with_tone(mut self, tone: SeatTierTone) -> Self {
        self.tone = tone;
        self
    }
}

/// Rows that share a tier.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SeatTierRange {
    /// Id of the [`SeatTier`].
    pub id: String,
    /// Row numbers, inclusive at both ends.
    pub rows: RangeInclusive<usize>,
}

impl SeatTierRange {
    /// Puts these rows in the tier with this id.
    pub fn new(id: impl Into<String>, rows: RangeInclusive<usize>) -> Self {
        Self {
            id: id.into(),
            rows,
        }
    }
}

fn find_tier(ranges: &[SeatTierRange], row: usize) -> Option<String> {
    ranges
        .iter()
        .take(MAX_TIERS)
        .find(|range| range.rows.contains(&row))
        .map(|range| range.id.clone())
}

/// Trimmed text, or `None` when nothing is left.
pub(super) fn trimmed(text: Option<&str>) -> Option<String> {
    text.map(js_trim)
        .filter(|text| !text.is_empty())
        .map(str::to_string)
}

fn is_blank(text: &str) -> bool {
    js_trim(text).is_empty()
}

fn normalize_seat<'a>(seat: Option<&'a Seat>, ids: &mut HashSet<&'a str>) -> Option<Seat> {
    let seat = seat.filter(|seat| ids.len() < MAX_SEATS && !is_blank(&seat.id))?;

    if !ids.insert(&seat.id) {
        return None;
    }

    Some(Seat {
        id: seat.id.clone(),
        label: Some(trimmed(seat.label.as_deref()).unwrap_or_else(|| seat.id.clone())),
        status: seat.status,
        tier: seat.tier.clone().filter(|tier| !tier.is_empty()),
        note: trimmed(seat.note.as_deref()),
        accessible: seat.accessible,
    })
}

/// A row that has no seat left draws nothing, so it leaves a walkway in front of the next one.
fn normalize_rows<'a>(rows: &'a [SeatRow], ids: &mut HashSet<&'a str>) -> Vec<SeatRow> {
    let mut result = Vec::new();
    let mut walkway = false;

    for row in rows {
        if ids.len() >= MAX_SEATS {
            break;
        }

        let seats: Vec<Option<Seat>> = row
            .seats
            .iter()
            .take(MAX_ROW_SEATS)
            .map(|seat| normalize_seat(seat.as_ref(), ids))
            .collect();

        walkway |= row.space_before;

        if seats.iter().all(Option::is_none) {
            walkway = true;

            continue;
        }

        result.push(SeatRow {
            label: js_trim(&row.label).to_string(),
            note: trimmed(row.note.as_deref()),
            seats,
            space_before: walkway,
        });

        walkway = false;
    }

    result
}

/// Cleans untrusted sections. A seat with an empty or repeated id becomes a gap, so its neighbors
/// keep their places. Sections without seats are dropped, and a section with an empty or repeated
/// id gets `section-1`, `section-2` and so on instead of losing its seats.
pub(super) fn normalize_seat_sections(sections: &[SeatSection]) -> Vec<SeatSection> {
    let mut ids = HashSet::new();
    let mut section_ids = HashSet::new();
    let mut result = Vec::new();
    let mut generated = 0_usize;

    for section in sections {
        if ids.len() >= MAX_SEATS {
            break;
        }

        let rows = normalize_rows(&section.rows, &mut ids);

        if rows.is_empty() {
            continue;
        }

        let mut id = section.id.clone();

        while is_blank(&id) || section_ids.contains(&id) {
            generated += 1;
            id = format!("section-{generated}");
        }

        section_ids.insert(id.clone());
        result.push(SeatSection {
            id,
            label: trimmed(section.label.as_deref()),
            rows,
        });
    }

    result
}

/// What [`create_seat_rows`] builds rows from. An id in several lists is blocked before taken, and
/// taken before held.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SeatRowsOptions {
    /// Seat letters with spaces for aisles, such as `ABC DEF`. `_` and `.` are gaps too.
    pub pattern: String,
    /// How many rows to build.
    pub rows: usize,
    /// Number of the first row. Defaults to 1.
    pub start: usize,
    /// Ids of taken seats, such as `12A`.
    pub taken: Vec<String>,
    /// Ids of held seats.
    pub held: Vec<String>,
    /// Ids of blocked seats.
    pub blocked: Vec<String>,
    /// Ids of wheelchair places.
    pub accessible: Vec<String>,
    /// Ids that don't exist, such as seats beside an exit.
    pub skip: Vec<String>,
    /// Row notes by row number, such as `(12, "Exit")`. The last one for a row wins.
    pub notes: Vec<(usize, String)>,
    /// Numbers of the rows with a walkway in front of them.
    pub space_before: Vec<usize>,
    /// Tiers by row number.
    pub tiers: Vec<SeatTierRange>,
}

impl Default for SeatRowsOptions {
    fn default() -> Self {
        Self {
            pattern: String::new(),
            rows: 0,
            start: 1,
            taken: Vec::new(),
            held: Vec::new(),
            blocked: Vec::new(),
            accessible: Vec::new(),
            skip: Vec::new(),
            notes: Vec::new(),
            space_before: Vec::new(),
            tiers: Vec::new(),
        }
    }
}

fn texts<T: Into<String>>(values: impl IntoIterator<Item = T>) -> Vec<String> {
    values.into_iter().map(Into::into).collect()
}

impl SeatRowsOptions {
    /// Rows of one pattern, numbered from 1.
    pub fn new(pattern: impl Into<String>, rows: usize) -> Self {
        Self {
            pattern: pattern.into(),
            rows,
            ..Self::default()
        }
    }

    /// Sets the number of the first row.
    #[must_use]
    pub fn with_start(mut self, start: usize) -> Self {
        self.start = start;
        self
    }

    /// Sets the ids of the taken seats.
    #[must_use]
    pub fn with_taken<T: Into<String>>(mut self, ids: impl IntoIterator<Item = T>) -> Self {
        self.taken = texts(ids);
        self
    }

    /// Sets the ids of the held seats.
    #[must_use]
    pub fn with_held<T: Into<String>>(mut self, ids: impl IntoIterator<Item = T>) -> Self {
        self.held = texts(ids);
        self
    }

    /// Sets the ids of the blocked seats.
    #[must_use]
    pub fn with_blocked<T: Into<String>>(mut self, ids: impl IntoIterator<Item = T>) -> Self {
        self.blocked = texts(ids);
        self
    }

    /// Sets the ids of the wheelchair places.
    #[must_use]
    pub fn with_accessible<T: Into<String>>(mut self, ids: impl IntoIterator<Item = T>) -> Self {
        self.accessible = texts(ids);
        self
    }

    /// Sets the ids that don't exist.
    #[must_use]
    pub fn with_skip<T: Into<String>>(mut self, ids: impl IntoIterator<Item = T>) -> Self {
        self.skip = texts(ids);
        self
    }

    /// Adds a note to the row with this number.
    #[must_use]
    pub fn with_note(mut self, row: usize, note: impl Into<String>) -> Self {
        self.notes.push((row, note.into()));
        self
    }

    /// Sets the numbers of the rows with a walkway in front of them.
    #[must_use]
    pub fn with_space_before(mut self, rows: impl IntoIterator<Item = usize>) -> Self {
        self.space_before = rows.into_iter().collect();
        self
    }

    /// Puts the rows with these numbers in a tier.
    #[must_use]
    pub fn with_tier(mut self, id: impl Into<String>, rows: RangeInclusive<usize>) -> Self {
        self.tiers.push(SeatTierRange::new(id, rows));
        self
    }
}

fn is_gap(character: char) -> bool {
    matches!(character, '_' | '.') || is_js_whitespace(character)
}

fn id_set(ids: &[String]) -> HashSet<&str> {
    ids.iter().map(String::as_str).collect()
}

/// Builds numbered rows from one pattern of letters. An id is the row number and the letter, such
/// as `12A`.
///
/// ```
/// use lumen_dioxus::{SeatRowsOptions, create_seat_rows};
///
/// let rows = create_seat_rows(&SeatRowsOptions::new("ABC DEF", 30).with_taken(["1A", "1B"]));
///
/// assert_eq!(rows.len(), 30);
/// ```
pub fn create_seat_rows(options: &SeatRowsOptions) -> Vec<SeatRow> {
    let cells: Vec<char> = options.pattern.chars().take(MAX_ROW_SEATS).collect();
    let seats_in_row = cells.iter().filter(|cell| !is_gap(**cell)).count();

    if seats_in_row == 0 {
        return Vec::new();
    }

    let count = options.rows.min(MAX_SEATS.div_ceil(seats_in_row));
    let start = options.start.min(MAX_START);
    let accessible = id_set(&options.accessible);
    let blocked = id_set(&options.blocked);
    let held = id_set(&options.held);
    let skip = id_set(&options.skip);
    let taken = id_set(&options.taken);
    let space_before: HashSet<usize> = options.space_before.iter().copied().collect();
    let notes: HashMap<usize, &str> = options
        .notes
        .iter()
        .map(|(row, note)| (*row, note.as_str()))
        .collect();
    let status_of = |id: &str| {
        if blocked.contains(id) {
            SeatStatus::Blocked
        } else if taken.contains(id) {
            SeatStatus::Taken
        } else if held.contains(id) {
            SeatStatus::Held
        } else {
            SeatStatus::Available
        }
    };

    (start..start + count)
        .map(|row| {
            let tier = find_tier(&options.tiers, row);
            let seats = cells
                .iter()
                .map(|cell| {
                    let id = format!("{row}{cell}");

                    if is_gap(*cell) || skip.contains(id.as_str()) {
                        return None;
                    }

                    Some(Seat {
                        label: Some(cell.to_string()),
                        status: status_of(&id),
                        tier: tier.clone(),
                        note: None,
                        accessible: accessible.contains(id.as_str()),
                        id,
                    })
                })
                .collect();

            SeatRow {
                label: row.to_string(),
                note: notes
                    .get(&row)
                    .filter(|note| !note.is_empty())
                    .map(|note| (*note).to_string()),
                seats,
                space_before: space_before.contains(&row),
            }
        })
        .collect()
}

/// Row letters: A to Z, then AA, AB and so on.
fn row_letters(index: usize) -> String {
    let mut rest = index + 1;
    let mut letters = Vec::new();

    while rest > 0 {
        rest -= 1;
        letters.push(char::from(b"ABCDEFGHIJKLMNOPQRSTUVWXYZ"[rest % 26]));
        rest /= 26;
    }

    letters.iter().rev().collect()
}

/// A row that ends in a digit needs a separator: row 1 seat 12 and row 11 seat 2 are both `112`
/// without it.
fn numbered_seat_id(row: &str, seat: usize) -> String {
    if row.ends_with(|last: char| last.is_ascii_digit()) {
        format!("{row}-{seat}")
    } else {
        format!("{row}{seat}")
    }
}

/// The status of a character in a text plan, and whether it is a wheelchair place.
fn plan_seat(cell: char) -> Option<(SeatStatus, bool)> {
    match cell.to_ascii_lowercase() {
        'o' => Some((SeatStatus::Available, false)),
        'w' => Some((SeatStatus::Available, true)),
        'x' => Some((SeatStatus::Taken, false)),
        'h' => Some((SeatStatus::Held, false)),
        '#' => Some((SeatStatus::Blocked, false)),
        _ => None,
    }
}

struct PlanLine {
    cells: Vec<char>,
    label: String,
    walkway: bool,
}

fn read_plan_lines(text: &str) -> Vec<PlanLine> {
    let mut lines: Vec<PlanLine> = Vec::new();
    let mut seats = 0;
    let mut walkway = false;

    for line in text.split('\n') {
        if seats >= MAX_SEATS {
            break;
        }

        // One space after the colon separates the label; any other space is a gap.
        let (label, drawn) = line.split_once(':').map_or(("", line), |(label, rest)| {
            (label, rest.strip_prefix(' ').unwrap_or(rest))
        });
        let mut cells: Vec<char> = drawn.chars().take(MAX_ROW_SEATS).collect();
        let found = cells
            .iter()
            .filter(|cell| plan_seat(**cell).is_some())
            .count();

        if found == 0 {
            walkway = !lines.is_empty();

            continue;
        }

        while cells.pop_if(|cell| is_js_whitespace(*cell)).is_some() {}

        seats += found;
        lines.push(PlanLine {
            cells,
            label: js_trim(label).chars().take(MAX_ROW_LABEL).collect(),
            walkway,
        });
        walkway = false;
    }

    lines
}

/// Options of [`parse_seat_plan`].
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct SeatPlanOptions {
    /// Starts every id, so plans for several sections of one map don't repeat them.
    pub prefix: String,
    /// Tiers by row position in the plan, counted from 1.
    pub tiers: Vec<SeatTierRange>,
}

impl SeatPlanOptions {
    /// Sets the start of every id.
    #[must_use]
    pub fn with_prefix(mut self, prefix: impl Into<String>) -> Self {
        self.prefix = prefix.into();
        self
    }

    /// Puts the rows at these positions in a tier.
    #[must_use]
    pub fn with_tier(mut self, id: impl Into<String>, rows: RangeInclusive<usize>) -> Self {
        self.tiers.push(SeatTierRange::new(id, rows));
        self
    }
}

/// Reads a plan drawn as text, one line per row with an optional `Label:` in front.
///
/// `o` is available, `x` taken, `h` held, `#` blocked and `w` a wheelchair place. Anything else is
/// a gap, and an empty line is a walkway. The text is a picture of the plan, so every row keeps
/// the same number of cells and a column in the text stays a column in the map. Rows without a
/// label are named A, B, C and so on, and seats are numbered in their row, as in `B3`.
///
/// ```
/// use lumen_dioxus::{SeatPlanOptions, parse_seat_plan};
///
/// let rows = parse_seat_plan("VIP: oo xx\noooooo", &SeatPlanOptions::default());
///
/// assert_eq!(rows[0].label, "VIP");
/// assert_eq!(rows[1].label, "B");
/// ```
pub fn parse_seat_plan(text: &str, options: &SeatPlanOptions) -> Vec<SeatRow> {
    let lines = read_plan_lines(text);
    let labels: HashSet<&str> = lines.iter().map(|line| line.label.as_str()).collect();
    let width = lines
        .iter()
        .map(|line| line.cells.len())
        .max()
        .unwrap_or_default();
    let mut position = 0;

    lines
        .iter()
        .enumerate()
        .map(|(index, line)| {
            let label = if line.label.is_empty() {
                while labels.contains(row_letters(position).as_str()) {
                    position += 1;
                }

                row_letters(position)
            } else {
                line.label.clone()
            };

            position += 1;

            let tier = find_tier(&options.tiers, index + 1);
            let mut number = 0;
            let seats = (0..width)
                .map(|cell| {
                    let (status, accessible) = line.cells.get(cell).copied().and_then(plan_seat)?;

                    number += 1;

                    Some(Seat {
                        id: format!("{}{}", options.prefix, numbered_seat_id(&label, number)),
                        label: Some(number.to_string()),
                        status,
                        tier: tier.clone(),
                        note: None,
                        accessible,
                    })
                })
                .collect();

            SeatRow {
                label,
                note: None,
                seats,
                space_before: line.walkway,
            }
        })
        .collect()
}

/// A count such as "52 of 80", for a [`SeatMap`](super::SeatMap) without individual seats.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct SeatCapacity {
    /// All the places.
    pub total: usize,
    /// Taken places.
    pub taken: usize,
    /// Held places.
    pub held: usize,
    /// Places not for use.
    pub blocked: usize,
    /// How many rows to draw. Defaults to a balanced number.
    pub rows: Option<usize>,
}

impl SeatCapacity {
    /// A place with this many seats, all free.
    pub fn new(total: usize) -> Self {
        Self {
            total,
            ..Self::default()
        }
    }

    /// Sets how many places are taken.
    #[must_use]
    pub fn with_taken(mut self, taken: usize) -> Self {
        self.taken = taken;
        self
    }

    /// Sets how many places are held.
    #[must_use]
    pub fn with_held(mut self, held: usize) -> Self {
        self.held = held;
        self
    }

    /// Sets how many places are not for use.
    #[must_use]
    pub fn with_blocked(mut self, blocked: usize) -> Self {
        self.blocked = blocked;
        self
    }

    /// Sets the number of rows.
    #[must_use]
    pub fn with_rows(mut self, rows: usize) -> Self {
        self.rows = Some(rows);
        self
    }

    /// The counts as given, cut so that together they never exceed the total.
    pub(super) fn counts(&self) -> SeatCounts {
        let total = self.total;
        let taken = self.taken.min(total);
        let held = self.held.min(total - taken);
        let blocked = self.blocked.min(total - taken - held);

        SeatCounts {
            available: total - taken - held - blocked,
            blocked,
            held,
            taken,
            total,
        }
    }
}

/// How many seats of a map have each status.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct SeatCounts {
    /// Seats free to choose.
    pub available: usize,
    /// Seats not for use.
    pub blocked: usize,
    /// Held seats.
    pub held: usize,
    /// Taken seats.
    pub taken: usize,
    /// All the seats.
    pub total: usize,
}

/// Rows about two and a half times as wide as the plan is deep, equal in length when the total
/// allows it.
fn balanced_rows(total: usize, least: usize) -> usize {
    let ideal = (units(total) / 2.5).sqrt();
    let distance = |rows: usize| (units(rows) - ideal).abs();
    let mut best: Option<usize> = None;

    for rows in least.max(1)..=total {
        if units(rows) > ideal * 1.5 {
            break;
        }

        if units(rows) < ideal * 0.6 || !total.is_multiple_of(rows) {
            continue;
        }

        if best.is_none_or(|best| distance(rows) < distance(best)) {
            best = Some(rows);
        }
    }

    best.unwrap_or_else(|| {
        // `Math.round(ideal)`: the last whole number that is not past `ideal + 0.5`.
        let rounded = (1..=total)
            .take_while(|rows| units(*rows) <= ideal + 0.5)
            .last();

        rounded.unwrap_or(1).max(least)
    })
}

/// Builds one section for a count such as "52 of 80".
///
/// Taken seats and then held ones fill it from the front row back and from the center out; blocked
/// seats close it from the back. Its rows have no label, because the places are a quantity. A total
/// above 2000 is scaled down, so the picture keeps the real share, and only a full map looks full.
pub fn create_seat_capacity(capacity: &SeatCapacity) -> SeatSection {
    let counts = capacity.counts();
    let total = counts.total.min(MAX_SEATS);

    if total == 0 {
        return SeatSection::new("capacity", Vec::new());
    }

    let scale = |parts: &[usize]| -> usize {
        // Wide numbers, because a product of two counts can pass `usize::MAX`.
        let sum: u128 = parts.iter().map(|part| *part as u128).sum();

        usize::try_from(sum * total as u128 / counts.total as u128).unwrap_or(total)
    };
    // Scaling the running sums keeps rounding from adding or losing a seat.
    let taken = scale(&[counts.taken]);
    let unavailable = scale(&[counts.taken, counts.held]);
    let blocked = scale(&[counts.taken, counts.held, counts.blocked]) - unavailable;
    let least = total.div_ceil(MAX_ROW_SEATS);
    let count = match capacity.rows.unwrap_or_default().min(total) {
        0 => balanced_rows(total, least),
        asked => asked.max(least),
    };
    let status_at = |place: usize| {
        if place < taken {
            SeatStatus::Taken
        } else if place < unavailable {
            SeatStatus::Held
        } else if place >= total - blocked {
            SeatStatus::Blocked
        } else {
            SeatStatus::Available
        }
    };
    let mut filled = 0;

    let rows = (0..count)
        .map(|row| {
            let letters = row_letters(row);
            // Longer rows go to the back.
            let length = (total + row) / count;
            let mut from_center: Vec<usize> = (0..length).collect();
            let mut statuses = vec![SeatStatus::Available; length];

            // Twice the distance to the center, to stay with whole numbers.
            from_center
                .sort_by_key(|column| ((2 * column).abs_diff(length.saturating_sub(1)), *column));

            for column in from_center {
                statuses[column] = status_at(filled);
                filled += 1;
            }

            SeatRow::new(
                "",
                statuses.into_iter().enumerate().map(|(column, status)| {
                    Some(
                        Seat::new(numbered_seat_id(&letters, column + 1))
                            .with_label((column + 1).to_string())
                            .with_status(status),
                    )
                }),
            )
        })
        .collect();

    SeatSection::new("capacity", rows)
}

/// Counts the seats of rows that are already clean.
pub(super) fn count_rows<'a>(rows: impl IntoIterator<Item = &'a SeatRow>) -> SeatCounts {
    let mut counts = SeatCounts::default();

    for seat in rows.into_iter().flat_map(|row| row.seats.iter().flatten()) {
        match seat.status {
            SeatStatus::Available => counts.available += 1,
            SeatStatus::Held => counts.held += 1,
            SeatStatus::Taken => counts.taken += 1,
            SeatStatus::Blocked => counts.blocked += 1,
        }

        counts.total += 1;
    }

    counts
}

/// Counts the seats a map would draw. A repeated id counts once, and nothing past 2000 seats.
pub fn count_seats(sections: &[SeatSection]) -> SeatCounts {
    count_rows(
        normalize_seat_sections(sections)
            .iter()
            .flat_map(|section| &section.rows),
    )
}

/// What a press on a seat of a [`SeatMap`](super::SeatMap) did.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum SeatToggleResult {
    /// The seat joined the selection.
    Added,
    /// The seat left the selection.
    Removed,
    /// With `max: 1`, the seat took the place of the one before.
    Replaced,
    /// The maximum is reached, so the selection stayed the same.
    Full,
    /// The seat can't be chosen.
    Unavailable,
}

/// A selection after one press, in map order.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct SeatToggle {
    pub(super) result: SeatToggleResult,
    pub(super) selection: Vec<String>,
}

/// Adds or removes one seat of clean sections. With a maximum of 1 a new seat replaces the old one;
/// otherwise a seat past the maximum is refused, also when the maximum was lowered below the
/// current selection. Each change also drops selected seats that have left the map or are no longer
/// available, because nobody can reach them.
pub(super) fn toggle_seat(
    sections: &[SeatSection],
    selection: &[String],
    id: &str,
    max: Option<usize>,
) -> SeatToggle {
    let selected: HashSet<&str> = selection.iter().map(String::as_str).collect();
    let mut kept = Vec::new();
    let mut with_seat = Vec::new();
    let mut is_available = false;

    let seats = sections
        .iter()
        .flat_map(|section| &section.rows)
        .flat_map(|row| row.seats.iter().flatten());

    for seat in seats.filter(|seat| seat.is_available()) {
        if seat.id == id {
            is_available = true;
            with_seat.push(seat.id.clone());
        } else if selected.contains(seat.id.as_str()) {
            kept.push(seat.id.clone());
            with_seat.push(seat.id.clone());
        }
    }

    let (result, selection) = if selected.contains(id) {
        (SeatToggleResult::Removed, kept)
    } else if !is_available {
        (SeatToggleResult::Unavailable, selection.to_vec())
    } else if max == Some(1) && !kept.is_empty() {
        (SeatToggleResult::Replaced, vec![id.to_string()])
    } else if max.is_some_and(|max| kept.len() >= max) {
        (SeatToggleResult::Full, selection.to_vec())
    } else {
        (SeatToggleResult::Added, with_seat)
    };

    SeatToggle { result, selection }
}

/// Ids of the best free seats together, or nothing when no row has such a block.
///
/// They are neighbors in one row with no aisle, missing or unavailable seat between them, closest
/// to the center of the map. `tier` keeps the search inside one tier. Wheelchair places are never
/// suggested, so they stay free for the people who need them.
///
/// ```
/// use lumen_dioxus::{SeatRowsOptions, SeatSection, create_seat_rows, suggest_seats};
///
/// let rows = create_seat_rows(&SeatRowsOptions::new("ABC DEF", 5));
/// let map = [SeatSection::new("main", rows)];
///
/// assert_eq!(suggest_seats(&map, 2, None), ["3B", "3C"]);
/// ```
pub fn suggest_seats(sections: &[SeatSection], count: usize, tier: Option<&str>) -> Vec<String> {
    if count == 0 || count > MAX_ROW_SEATS {
        return Vec::new();
    }

    let sections = normalize_seat_sections(sections);
    let rows: Vec<&SeatRow> = sections.iter().flat_map(|section| &section.rows).collect();
    let middle = (units(rows.len()) - 1.0) / 2.0;
    let mut best = f64::INFINITY;
    let mut result = Vec::new();

    for (index, row) in rows.iter().enumerate() {
        let center = (units(row.seats.len()) - 1.0) / 2.0;
        let mut run: Vec<&str> = Vec::new();

        for (cell, seat) in row.seats.iter().enumerate() {
            let free = seat.as_ref().filter(|seat| {
                seat.is_available()
                    && !seat.accessible
                    && tier.is_none_or(|tier| seat.tier.as_deref() == Some(tier))
            });
            let Some(seat) = free else {
                run.clear();

                continue;
            };

            run.push(&seat.id);

            if run.len() < count {
                continue;
            }

            let across = units(cell) - (units(count) - 1.0) / 2.0 - center;
            let distance = across.hypot(units(index) - middle);

            if distance < best {
                best = distance;
                result = texts(run[run.len() - count..].iter().copied());
            }
        }
    }

    result
}
