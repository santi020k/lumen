//! Where each seat is drawn, and where an arrow key moves to. A port of the geometry in
//! `packages/core/src/seat-map.ts` with the same numbers.
//!
//! Positions are the centers of the seats in units of one seat, measured from the top left of the
//! plan. Neighbors in a straight row are 1 apart and no two seats are closer than that.

// cspell:words hypot

use std::collections::{BTreeSet, HashMap};

use super::model::{Seat, SeatSection, units};
use crate::number::round_to;

/// The arrangement of a [`SeatMap`](super::SeatMap).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum SeatMapLayout {
    /// Straight rows, centered when their lengths differ.
    #[default]
    Rows,
    /// Rows curved around a stage at the bottom, the first one nearest to it.
    Arc,
    /// Straight rows whose aisles line up, also when their seats differ.
    Cabin,
    /// Each section around its own round table.
    Tables,
}

impl SeatMapLayout {
    /// The `data-layout` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Rows => "rows",
            Self::Arc => "arc",
            Self::Cabin => "cabin",
            Self::Tables => "tables",
        }
    }
}

/// Text and its center.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct Mark {
    pub(super) text: String,
    pub(super) x: f64,
    pub(super) y: f64,
}

/// A mark that belongs to a row: the index of the section and the row's position in it.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct RowMark {
    pub(super) mark: Mark,
    pub(super) row: usize,
    pub(super) section: usize,
}

/// One seat, with the index of its section and the row's position in it.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct Place {
    pub(super) id: String,
    pub(super) row: usize,
    pub(super) section: usize,
    pub(super) x: f64,
    pub(super) y: f64,
}

/// A round table. Its seats sit outside the radius of the table top.
#[derive(Clone, Debug, PartialEq)]
pub(super) struct Table {
    pub(super) radius: f64,
    pub(super) section: usize,
    pub(super) x: f64,
    pub(super) y: f64,
}

/// Everything a layout places, in reading order.
#[derive(Clone, Debug, Default, PartialEq)]
pub(super) struct Geometry {
    /// Headers such as A B C D E F, for the lettered seats of `Rows` and `Cabin` maps. Each one
    /// stands above a run of rows whose columns agree, so a section that changes its columns gets a
    /// new header there.
    pub(super) column_labels: Vec<Mark>,
    pub(super) height: f64,
    pub(super) layout: SeatMapLayout,
    pub(super) row_labels: Vec<RowMark>,
    /// Each row's note twice, once at each outer side.
    pub(super) row_notes: Vec<RowMark>,
    pub(super) seats: Vec<Place>,
    pub(super) tables: Vec<Table>,
    pub(super) width: f64,
}

/// Room for a walkway and between sections.
const WALKWAY_SPACE: f64 = 0.8;

/// Just over one unit, so rounded positions never bring curved neighbors closer than one.
const SEAT_SPACING: f64 = 1.002;

/// Closer than any two columns can be, so equal columns match despite floating-point error.
const SAME_COLUMN: f64 = 1e-9;

/// Markup, tests and the other adapters share these numbers, so they stay short and exact.
pub(super) fn round(value: f64) -> f64 {
    round_to(value, 1000.0)
}

struct Line<'a> {
    cells: &'a [Option<Seat>],
    label: &'a str,
    note: &'a str,
    row: usize,
    section: usize,
    walkway: bool,
}

impl Line<'_> {
    /// The cells that hold a seat, from left to right.
    fn columns(&self) -> impl Iterator<Item = usize> {
        self.cells
            .iter()
            .enumerate()
            .filter(|(_, seat)| seat.is_some())
            .map(|(column, _)| column)
    }

    fn marks(&self, text: &str, x: f64, y: f64) -> RowMark {
        RowMark {
            mark: Mark {
                text: text.to_string(),
                x,
                y,
            },
            row: self.row,
            section: self.section,
        }
    }

    fn place(&self, seat: &Seat, x: f64, y: f64) -> Place {
        Place {
            id: seat.id.clone(),
            row: self.row,
            section: self.section,
            x,
            y,
        }
    }
}

fn read_lines(sections: &[SeatSection]) -> Vec<Line<'_>> {
    sections
        .iter()
        .enumerate()
        .flat_map(|(index, section)| {
            section
                .rows
                .iter()
                .enumerate()
                .map(move |(position, row)| Line {
                    cells: &row.seats,
                    label: &row.label,
                    note: row.note.as_deref().unwrap_or_default(),
                    row: position,
                    section: index,
                    walkway: if position == 0 {
                        index > 0
                    } else {
                        row.space_before
                    },
                })
        })
        .collect()
}

/// Horizontal seat centers in one row, before the plan moves them to its left edge.
type PlacedRow<'a> = Vec<(&'a Seat, f64)>;

fn place_seats<'a>(line: &Line<'a>, column_of: impl Fn(usize) -> f64) -> PlacedRow<'a> {
    line.cells
        .iter()
        .enumerate()
        .filter_map(|(cell, seat)| seat.as_ref().map(|seat| (seat, column_of(cell))))
        .collect()
}

fn is_whole_number(text: &str) -> bool {
    text.bytes().all(|byte| byte.is_ascii_digit())
}

/// A section whose columns change more often than this gets no headers; they would only add noise.
const MAX_HEADERS: usize = 6;

/// Rows that follow each other and whose columns agree, from one line on.
struct ColumnRun<'a> {
    columns: Vec<(f64, &'a str)>,
    line: usize,
    section: usize,
}

impl<'a> ColumnRun<'a> {
    fn find(&self, x: f64) -> Option<&'a str> {
        self.columns
            .iter()
            .find(|(column, _)| (column - x).abs() < SAME_COLUMN)
            .map(|(_, text)| *text)
    }

    /// Two labels closer than one unit would overlap, so such columns don't agree either.
    fn agrees_with(&self, labels: &[(f64, &str)]) -> bool {
        labels.iter().all(|(x, text)| match self.find(*x) {
            Some(known) => known == *text,
            None => self
                .columns
                .iter()
                .all(|(column, _)| (column - x).abs() >= 1.0),
        })
    }
}

/// Letters above the columns by the line they stand on: one header per run, none for numbered
/// seats.
fn read_headers<'a>(
    lines: &[Line<'a>],
    rows: &[PlacedRow<'a>],
) -> HashMap<usize, Vec<(f64, &'a str)>> {
    let mut runs: Vec<ColumnRun<'a>> = Vec::new();

    for (index, (line, row)) in lines.iter().zip(rows).enumerate() {
        let labels: Vec<(f64, &str)> = row
            .iter()
            .filter(|(seat, _)| seat.text() != seat.id)
            .map(|(seat, x)| (*x, seat.text()))
            .collect();
        let run = runs
            .last_mut()
            .filter(|run| run.section == line.section && run.agrees_with(&labels));

        if let Some(run) = run {
            for (x, text) in labels {
                if run.find(x).is_none() {
                    run.columns.push((x, text));
                }
            }
        } else {
            runs.push(ColumnRun {
                columns: labels,
                line: index,
                section: line.section,
            });
        }
    }

    runs.chunk_by(|first, second| first.section == second.section)
        .flat_map(|runs| {
            let headers: Vec<&ColumnRun<'a>> =
                runs.iter().filter(|run| !run.columns.is_empty()).collect();
            let is_numbered = headers
                .iter()
                .any(|run| run.columns.iter().any(|(_, text)| is_whole_number(text)));

            if is_numbered || headers.len() > MAX_HEADERS {
                Vec::new()
            } else {
                headers
            }
        })
        .map(|run| (run.line, run.columns.clone()))
        .collect()
}

/// Straight rows. Row labels use the aisle when no seat is in the way, and a column on the left
/// otherwise.
fn layout_straight(
    layout: SeatMapLayout,
    lines: &[Line<'_>],
    rows: &[PlacedRow<'_>],
    aisle: Option<f64>,
) -> Geometry {
    let columns = || rows.iter().flatten().map(|(_, x)| *x);
    let first = columns().fold(f64::INFINITY, f64::min);
    let last = columns().fold(f64::NEG_INFINITY, f64::max);
    let aisle = aisle.filter(|aisle| columns().all(|x| (x - aisle).abs() >= 1.0));
    let side_room = if lines.iter().any(|line| !line.note.is_empty()) {
        1.0
    } else {
        0.0
    };
    let label_room = if aisle.is_none() && lines.iter().any(|line| !line.label.is_empty()) {
        1.0
    } else {
        0.0
    };
    let shift = side_room + label_room + 0.5 - first;
    let width = last - first + 1.0 + side_room * 2.0 + label_room;
    let label_x = aisle.map_or(side_room + 0.5, |aisle| aisle + shift);
    let headers = read_headers(lines, rows);
    let mut geometry = Geometry {
        layout,
        width: round(width),
        ..Geometry::default()
    };
    let mut top = 0.0;

    for (index, (line, row)) in lines.iter().zip(rows).enumerate() {
        if let Some(header) = headers.get(&index) {
            let mut labels: Vec<Mark> = header
                .iter()
                .map(|(x, text)| Mark {
                    text: (*text).to_string(),
                    x: round(x + shift),
                    y: round(top + 0.5),
                })
                .collect();

            labels.sort_by(|left, right| left.x.total_cmp(&right.x));
            geometry.column_labels.append(&mut labels);
            // The header's own row is room enough for a walkway.
            top += 1.0;
        } else if line.walkway {
            top += WALKWAY_SPACE;
        }

        let y = round(top + 0.5);

        if !line.label.is_empty() {
            geometry
                .row_labels
                .push(line.marks(line.label, round(label_x), y));
        }

        if !line.note.is_empty() {
            geometry.row_notes.push(line.marks(line.note, 0.5, y));
            geometry
                .row_notes
                .push(line.marks(line.note, round(width - 0.5), y));
        }

        geometry.seats.extend(
            row.iter()
                .map(|(seat, x)| line.place(seat, round(x + shift), y)),
        );
        top += 1.0;
    }

    geometry.height = round(top);

    geometry
}

fn layout_rows(lines: &[Line<'_>]) -> Geometry {
    let widest = lines
        .iter()
        .map(|line| line.cells.len())
        .max()
        .unwrap_or_default();
    let rows: Vec<PlacedRow<'_>> = lines
        .iter()
        .map(|line| {
            let inset = units(widest - line.cells.len()) / 2.0;

            place_seats(line, |cell| inset + units(cell))
        })
        .collect();

    layout_straight(SeatMapLayout::Rows, lines, &rows, None)
}

#[derive(Clone, Copy)]
struct SeatBlock {
    size: usize,
    start: usize,
}

/// A seat arrangement that rows share. Its gaps are the aisles; a row may lack some of its seats.
struct CabinTemplate {
    blocks: Vec<SeatBlock>,
    cells: usize,
    columns: BTreeSet<usize>,
}

fn seat_blocks(columns: &BTreeSet<usize>) -> Vec<SeatBlock> {
    let mut blocks: Vec<SeatBlock> = Vec::new();

    for column in columns.iter().copied() {
        match blocks.last_mut() {
            Some(block) if column == block.start + block.size => block.size += 1,
            _ => blocks.push(SeatBlock {
                size: 1,
                start: column,
            }),
        }
    }

    blocks
}

/// Whether a row is this arrangement with seats missing. Rows of the same length always share
/// columns. A shorter row does when it crosses one of the same aisles, or when it is a single
/// block, such as a row that has seats on one side only. Any other row has its own arrangement.
fn fits_template(columns: &BTreeSet<usize>, cells: usize, template: &CabinTemplate) -> bool {
    if !columns.is_subset(&template.columns) {
        return false;
    }

    if cells == template.cells {
        return true;
    }

    let first = columns.first().copied().unwrap_or_default();
    let last = columns.last().copied().unwrap_or_default();

    if last - first + 1 == columns.len() {
        return template.blocks.len() > 1;
    }

    template
        .blocks
        .iter()
        .any(|block| block.start + block.size > first && block.start + block.size < last)
}

/// The arrangements, and the one each line has. The fullest rows define them, so a row that lacks
/// seats adds none.
fn find_templates(lines: &[Line<'_>]) -> (Vec<CabinTemplate>, Vec<usize>) {
    let mut templates: Vec<CabinTemplate> = Vec::new();
    let mut known: HashMap<(usize, BTreeSet<usize>), usize> = HashMap::new();
    let mut result = vec![0; lines.len()];
    let mut rows: Vec<(usize, BTreeSet<usize>)> = lines
        .iter()
        .map(|line| line.columns().collect())
        .enumerate()
        .collect();

    rows.sort_by_key(|(_, columns)| std::cmp::Reverse(columns.len()));

    for (index, columns) in rows {
        let key = (lines[index].cells.len(), columns);
        let template = known.get(&key).copied().unwrap_or_else(|| {
            let (cells, columns) = &key;
            let found = templates
                .iter()
                .position(|template| fits_template(columns, *cells, template));

            found.unwrap_or_else(|| {
                templates.push(CabinTemplate {
                    blocks: seat_blocks(columns),
                    cells: *cells,
                    columns: columns.clone(),
                });

                templates.len() - 1
            })
        });

        known.insert(key, template);
        result[index] = template;
    }

    (templates, result)
}

/// The cabin that the arrangements with the most aisles agree on, as columns of cells.
struct CabinPlan {
    aisles: Vec<f64>,
    blocks: Vec<SeatBlock>,
    width: usize,
}

fn plan_cabin(templates: &[CabinTemplate]) -> CabinPlan {
    let block_count = templates
        .iter()
        .map(|template| template.blocks.len())
        .max()
        .unwrap_or_default();
    let mut cabin = CabinPlan {
        aisles: Vec::new(),
        blocks: Vec::new(),
        width: 0,
    };

    for index in 0..block_count {
        let widest = || {
            templates
                .iter()
                .map(|template| &template.blocks)
                .filter(|blocks| blocks.len() == block_count)
        };
        let size = widest()
            .map(|blocks| blocks[index].size)
            .max()
            .unwrap_or_default();

        cabin.blocks.push(SeatBlock {
            size,
            start: cabin.width,
        });
        cabin.width += size;

        if index + 1 < block_count {
            let aisle = widest()
                .map(|blocks| blocks[index + 1].start - blocks[index].start - blocks[index].size)
                .max()
                .unwrap_or_default();

            cabin
                .aisles
                .push(units(cabin.width) + (units(aisle) - 1.0) / 2.0);
            cabin.width += aisle;
        }
    }

    cabin
}

/// How far each block of an arrangement moves in the cabin, by its first column.
///
/// With every aisle present, the outer blocks sit against their aisle and the others are centered
/// between two. With fewer aisles, the whole row moves together and one of its aisles meets the
/// cabin aisle that keeps the row closest to the middle.
fn place_template(template: &CabinTemplate, cabin: &CabinPlan) -> Vec<(usize, f64)> {
    let blocks = &template.blocks;
    let last_index = blocks.len().saturating_sub(1);

    if blocks.len() == cabin.blocks.len() {
        return blocks
            .iter()
            .zip(&cabin.blocks)
            .enumerate()
            .map(|(index, (block, room))| {
                let spare = units(room.size - block.size);
                let inset = match index {
                    0 if last_index > 0 => spare,
                    _ if last_index > 0 && index == last_index => 0.0,
                    _ => spare / 2.0,
                };

                (block.start, units(room.start) + inset - units(block.start))
            })
            .collect();
    }

    let (Some(first), Some(last)) = (blocks.first(), blocks.last()) else {
        return Vec::new();
    };
    let end = last.start + last.size - 1;
    let centered = (units(cabin.width) - 1.0 - units(first.start) - units(end)) / 2.0;
    let mut shift: Option<f64> = None;

    for pair in blocks.windows(2) {
        let own = (units(pair[0].start + pair[0].size) + units(pair[1].start) - 1.0) / 2.0;

        for aisle in &cabin.aisles {
            let candidate = aisle - own;

            if shift.is_none_or(|shift| (candidate - centered).abs() < (shift - centered).abs()) {
                shift = Some(candidate);
            }
        }
    }

    vec![(0, shift.unwrap_or(centered))]
}

fn layout_cabin(lines: &[Line<'_>]) -> Geometry {
    let (templates, own) = find_templates(lines);
    let cabin = plan_cabin(&templates);
    let shifts: Vec<Vec<(usize, f64)>> = templates
        .iter()
        .map(|template| place_template(template, &cabin))
        .collect();
    let rows: Vec<PlacedRow<'_>> = lines
        .iter()
        .zip(own)
        .map(|(line, template)| {
            place_seats(line, |cell| {
                let shift = shifts[template]
                    .iter()
                    .rfind(|(start, _)| *start <= cell)
                    .map_or(0.0, |(_, shift)| *shift);

                units(cell) + shift
            })
        })
        .collect();

    layout_straight(
        SeatMapLayout::Cabin,
        lines,
        &rows,
        cabin.aisles.first().copied(),
    )
}

/// Every full row spans this angle around the stage, so the sides of the plan are straight.
const ARC_FAN: f64 = 2.1;
const ARC_ROW_SPACE: f64 = 1.12;
const ARC_MIN_RADIUS: f64 = 4.0;

/// Short rows keep together instead of spreading over the whole fan.
const ARC_MAX_SPACING: f64 = 1.5;

/// The free place for a stage at the bottom center, with some air around it.
const ARC_STAGE_WIDTH: f64 = 6.0;
const ARC_STAGE_HEIGHT: f64 = 1.2;
const ARC_STAGE_CLEARANCE: f64 = 0.4;

/// Rows around a stage at the bottom, the first one nearest to it.
fn layout_arc(lines: &[Line<'_>]) -> Geometry {
    let mut depth = 0.0;
    let mut radius = ARC_MIN_RADIUS;
    let mut rows = Vec::with_capacity(lines.len());

    for (index, line) in lines.iter().enumerate() {
        // Outer gaps would push the row off center.
        let first = line.columns().next().unwrap_or_default();
        let last = line.columns().last().unwrap_or(first);
        let steps = units(last - first);

        if index > 0 {
            depth += ARC_ROW_SPACE + if line.walkway { WALKWAY_SPACE } else { 0.0 };
        }

        if steps > 0.0 {
            radius = f64::max(
                radius,
                SEAT_SPACING / 2.0 / (ARC_FAN / steps / 2.0).sin() - depth,
            );
        }

        rows.push((line, f64::midpoint(units(first), units(last)), depth, steps));
    }

    let mut geometry = Geometry {
        layout: SeatMapLayout::Arc,
        ..Geometry::default()
    };

    // Until the plan's size is known, x is measured from the center line and y is the height above
    // the stage.
    for (line, center, distance, steps) in rows {
        let reach = radius + distance;
        let step = if steps > 0.0 {
            f64::min(ARC_FAN / steps, ARC_MAX_SPACING / reach)
        } else {
            0.0
        };
        let side = steps / 2.0 * step;
        let at = |angle: f64| (reach * angle.sin(), reach * angle.cos());
        let mark = |text: &str, angle: f64| {
            let (x, y) = at(angle);

            line.marks(text, x, y)
        };

        for (cell, seat) in line.cells.iter().enumerate() {
            if let Some(seat) = seat {
                let (x, y) = at((units(cell) - center) * step);

                geometry.seats.push(line.place(seat, x, y));
            }
        }

        if !line.label.is_empty() {
            geometry
                .row_labels
                .push(mark(line.label, -side - 1.05 / reach));
        }

        if !line.note.is_empty() {
            let beside = if line.label.is_empty() { 1.05 } else { 2.1 };

            geometry
                .row_notes
                .push(mark(line.note, -side - beside / reach));
            geometry
                .row_notes
                .push(mark(line.note, side + 1.05 / reach));
        }
    }

    settle_arc(geometry)
}

/// Moves an arc from its center line into a plan with room for the stage.
fn settle_arc(mut geometry: Geometry) -> Geometry {
    let mut half = ARC_STAGE_WIDTH / 2.0 - 0.5;
    let mut top = 0.0_f64;
    let mut bottom = f64::INFINITY;
    let marks = geometry.row_labels.iter().chain(&geometry.row_notes);

    for (x, y) in geometry
        .seats
        .iter()
        .map(|seat| (seat.x, seat.y))
        .chain(marks.map(|row| (row.mark.x, row.mark.y)))
    {
        let is_above_stage = x.abs() < ARC_STAGE_WIDTH / 2.0 + 0.5 + ARC_STAGE_CLEARANCE;
        let room = if is_above_stage {
            ARC_STAGE_HEIGHT + ARC_STAGE_CLEARANCE
        } else {
            0.0
        };

        half = half.max(x.abs());
        top = top.max(y + 0.5);
        bottom = bottom.min(y - 0.5 - room);
    }

    let settle = |x: &mut f64, y: &mut f64| {
        *x = round(half + 0.5 + *x);
        *y = round(top - *y);
    };

    for seat in &mut geometry.seats {
        settle(&mut seat.x, &mut seat.y);
    }

    for row in geometry
        .row_labels
        .iter_mut()
        .chain(&mut geometry.row_notes)
    {
        settle(&mut row.mark.x, &mut row.mark.y);
    }

    geometry.height = round(top - bottom);
    geometry.width = round(half * 2.0 + 1.0);

    geometry
}

const TABLE_SPACING: f64 = 1.15;
const TABLE_MIN_RING: f64 = 1.7;

/// From the centers of the seats to the edge of the table top.
const TABLE_INSET: f64 = 0.7;

/// Between the closest seat centers of two tables.
const TABLE_GAP: f64 = 1.6;

/// One round table per section, its seats evenly around it from the top and clockwise.
fn layout_tables(sections: &[SeatSection]) -> Geometry {
    let tables: Vec<(f64, Vec<(&str, usize)>)> = sections
        .iter()
        .map(|section| {
            let seats: Vec<(&str, usize)> = section
                .rows
                .iter()
                .enumerate()
                .flat_map(|(row, seats)| {
                    seats
                        .seats
                        .iter()
                        .flatten()
                        .map(move |seat| (seat.id.as_str(), row))
                })
                .collect();
            let ring = if seats.len() > 1 {
                TABLE_SPACING / 2.0 / (std::f64::consts::PI / units(seats.len())).sin()
            } else {
                0.0
            };

            (ring.max(TABLE_MIN_RING), seats)
        })
        .collect();
    let largest = tables.iter().map(|(ring, _)| *ring).fold(0.0, f64::max);
    let pitch = largest * 2.0 + TABLE_GAP;
    // `ceil(sqrt(tables))` in whole numbers.
    let columns = (1..=tables.len())
        .find(|columns| columns * columns >= tables.len())
        .unwrap_or(1);
    let lines = tables.len().div_ceil(columns);
    let mut geometry = Geometry {
        height: round(units(lines) * pitch - TABLE_GAP + 1.0),
        layout: SeatMapLayout::Tables,
        width: round(units(columns) * pitch - TABLE_GAP + 1.0),
        ..Geometry::default()
    };

    for (section, (ring, seats)) in tables.iter().enumerate() {
        let line = section / columns;
        // A last line with fewer tables is centered.
        let spare = units(((line + 1) * columns).saturating_sub(tables.len()));
        let x = (units(section % columns) + spare / 2.0) * pitch + largest + 0.5;
        let y = units(line) * pitch + largest + 0.5;

        geometry.tables.push(Table {
            radius: round(ring - TABLE_INSET),
            section,
            x: round(x),
            y: round(y),
        });

        for (place, (id, row)) in seats.iter().enumerate() {
            let angle = units(place) / units(seats.len()) * std::f64::consts::PI * 2.0;

            geometry.seats.push(Place {
                id: (*id).to_string(),
                row: *row,
                section,
                x: round(x + ring * angle.sin()),
                y: round(y - ring * angle.cos()),
            });
        }
    }

    geometry
}

/// Places every seat of clean sections.
pub(super) fn layout_seat_map(sections: &[SeatSection], layout: SeatMapLayout) -> Geometry {
    if sections.is_empty() {
        return Geometry {
            layout,
            ..Geometry::default()
        };
    }

    match layout {
        SeatMapLayout::Rows => layout_rows(&read_lines(sections)),
        SeatMapLayout::Arc => layout_arc(&read_lines(sections)),
        SeatMapLayout::Cabin => layout_cabin(&read_lines(sections)),
        SeatMapLayout::Tables => layout_tables(sections),
    }
}

/// The way an arrow key points.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum SeatDirection {
    Down,
    Left,
    Right,
    Up,
}

/// Positions this close count as equal, so rounding never decides between two seats.
const POSITION_TOLERANCE: f64 = 0.01;

/// The seat closest to a column. A tie goes left on the way up and right on the way down, so going
/// back returns.
fn closest_in_row<'a>(row: &[&'a Place], column: f64, direction: SeatDirection) -> Option<&'a str> {
    let mut best = f64::INFINITY;
    let mut closest = None;

    for seat in row {
        let distance = (seat.x - column).abs();

        if distance < best - POSITION_TOLERANCE
            || (direction == SeatDirection::Down && distance <= best + POSITION_TOLERANCE)
        {
            best = distance;
            closest = Some(seat.id.as_str());
        }
    }

    closest
}

/// The closest seat inside the quarter turn that faces the direction, or else the closest one
/// anywhere on that side. The four quarters cover every other seat, which keeps all of them within
/// reach.
fn closest_around<'a>(
    seats: impl Iterator<Item = &'a Place>,
    from: &Place,
    direction: SeatDirection,
) -> Option<&'a str> {
    let is_vertical = matches!(direction, SeatDirection::Up | SeatDirection::Down);
    let sign = if matches!(direction, SeatDirection::Up | SeatDirection::Left) {
        -1.0
    } else {
        1.0
    };
    let mut best = f64::INFINITY;
    let mut best_is_facing = false;
    let mut closest = None;

    for seat in seats {
        let x = seat.x - from.x;
        let y = seat.y - from.y;
        let (along, aside) = if is_vertical { (y, x) } else { (x, y) };
        let (ahead, aside) = (along * sign, aside.abs());

        if ahead <= POSITION_TOLERANCE {
            continue;
        }

        // An exact diagonal belongs to left and right.
        let is_facing = if is_vertical {
            aside < ahead - POSITION_TOLERANCE
        } else {
            aside <= ahead + POSITION_TOLERANCE
        };
        let distance = x.hypot(y);
        let is_better = if is_facing == best_is_facing {
            distance < best - POSITION_TOLERANCE
        } else {
            is_facing
        };

        if is_better {
            best = distance;
            best_is_facing = is_facing;
            closest = Some(seat.id.as_str());
        }
    }

    closest
}

/// The available seat closest to another one, in its own row when two are as close. It gets the
/// focus when the focused seat is taken.
pub(super) fn find_closest_seat<'a>(
    geometry: &'a Geometry,
    from_id: &str,
    is_available: impl Fn(&str) -> bool,
) -> Option<&'a str> {
    let from = geometry.seats.iter().find(|seat| seat.id == from_id)?;
    let mut best = f64::INFINITY;
    let mut closest = None;

    for seat in &geometry.seats {
        let is_own_row = seat.section == from.section && seat.row == from.row;
        let distance =
            (seat.x - from.x).hypot(seat.y - from.y) + if is_own_row { 0.0 } else { 0.01 };

        if seat.id == from_id || distance >= best || !is_available(&seat.id) {
            continue;
        }

        best = distance;
        closest = Some(seat.id.as_str());
    }

    closest
}

/// The seat an arrow key moves to, or `None` at an edge. In rows, a cabin and an arc, left and
/// right stay in the row and cross its gaps, and up and down go to the next row that has a seat to
/// focus, at the closest column; in an arc, up leads away from the stage. Around tables it is the
/// closest seat on that side. Every seat that `is_focusable` accepts can be reached from any other.
///
/// Pass the `column` where a vertical move began to come back to it after a row that has no seat
/// there.
pub(super) fn move_seat<'a>(
    geometry: &'a Geometry,
    from_id: &str,
    direction: SeatDirection,
    is_focusable: impl Fn(&str) -> bool,
    column: Option<f64>,
) -> Option<&'a str> {
    let mut rows: Vec<Vec<&Place>> = Vec::new();
    let mut from: Option<(&Place, usize)> = None;
    let mut previous: Option<&Place> = None;

    for seat in &geometry.seats {
        if previous.is_none_or(|last| last.section != seat.section || last.row != seat.row) {
            rows.push(Vec::new());
        }

        previous = Some(seat);

        if seat.id == from_id {
            from = Some((seat, rows.len() - 1));
        } else if is_focusable(&seat.id)
            && let Some(row) = rows.last_mut()
        {
            row.push(seat);
        }
    }

    let (from, own) = from?;

    if geometry.layout == SeatMapLayout::Tables {
        return closest_around(rows.into_iter().flatten(), from, direction);
    }

    let row = rows.get(own).map(Vec::as_slice).unwrap_or_default();
    let search = |row: &Vec<&'a Place>| closest_in_row(row, column.unwrap_or(from.x), direction);

    let seat = match direction {
        SeatDirection::Left => row.iter().rfind(|seat| seat.x < from.x),
        SeatDirection::Right => row.iter().find(|seat| seat.x > from.x),
        SeatDirection::Down | SeatDirection::Up => {
            let goes_on =
                (direction == SeatDirection::Down) != (geometry.layout == SeatMapLayout::Arc);

            return if goes_on {
                rows.iter().skip(own + 1).find_map(search)
            } else {
                rows.iter().take(own).rev().find_map(search)
            };
        }
    };

    seat.map(|seat| seat.id.as_str())
}
