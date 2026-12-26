//! The cases of `packages/core/src/seat-map.test.ts`, with the same numbers.

// cspell:words ACDF Asiento baaaabb BCDEF DEFG Escenario Größe tttttth

use std::collections::{HashMap, HashSet};

use super::layout::{
    Geometry, Place, SeatDirection, SeatMapLayout, find_closest_seat, layout_seat_map, move_seat,
};
use super::model::{
    MAX_ROW_SEATS, MAX_SEATS, Seat, SeatCapacity, SeatCounts, SeatPlanOptions, SeatRow,
    SeatRowsOptions, SeatSection, SeatStatus, SeatTier, SeatTierTone, SeatToggle, SeatToggleResult,
    count_seats, create_seat_capacity, create_seat_rows, normalize_seat_sections, parse_seat_plan,
    suggest_seats, toggle_seat,
};
use super::view::{SeatMapLabels, SeatMapText, SeatMapView, ViewInput, ViewMark, create_view};

const LAYOUTS: [SeatMapLayout; 4] = [
    SeatMapLayout::Rows,
    SeatMapLayout::Arc,
    SeatMapLayout::Cabin,
    SeatMapLayout::Tables,
];

const DIRECTIONS: [SeatDirection; 4] = [
    SeatDirection::Up,
    SeatDirection::Right,
    SeatDirection::Down,
    SeatDirection::Left,
];

fn one_section(rows: Vec<SeatRow>) -> Vec<SeatSection> {
    vec![SeatSection::new("main", rows)]
}

fn plan(text: &str) -> Vec<SeatRow> {
    parse_seat_plan(text, &SeatPlanOptions::default())
}

fn rows(pattern: &str, count: usize) -> Vec<SeatRow> {
    create_seat_rows(&SeatRowsOptions::new(pattern, count))
}

/// Lays out sections the way a view does, from clean ones.
fn layout(sections: &[SeatSection], layout: SeatMapLayout) -> Geometry {
    layout_seat_map(&normalize_seat_sections(sections), layout)
}

/// Two rows of first class in front of three rows of economy, as separate sections.
fn cabin_sections(first: &str, economy: &str) -> Vec<SeatSection> {
    vec![
        SeatSection::new("first", rows(first, 2)),
        SeatSection::new(
            "economy",
            create_seat_rows(&SeatRowsOptions::new(economy, 3).with_start(3)),
        ),
    ]
}

fn table_sections(sizes: &[usize]) -> Vec<SeatSection> {
    sizes
        .iter()
        .enumerate()
        .map(|(table, size)| {
            let seats = (0..*size).map(|seat| Some(Seat::new(format!("{table}-{seat}"))));

            SeatSection::new(format!("t{table}"), vec![SeatRow::new("", seats)])
        })
        .collect()
}

fn seat_of<'a>(geometry: &'a Geometry, id: &str) -> &'a Place {
    geometry
        .seats
        .iter()
        .find(|seat| seat.id == id)
        .unwrap_or_else(|| panic!("Expected seat {id}"))
}

fn row_of(geometry: &Geometry, section: usize, row: usize) -> Vec<&Place> {
    geometry
        .seats
        .iter()
        .filter(|seat| seat.row == row && seat.section == section)
        .collect()
}

/// Asserts equal positions, without comparing floating-point numbers exactly.
#[track_caller]
fn assert_near(actual: &[f64], expected: &[f64]) {
    assert!(
        actual.len() == expected.len()
            && actual
                .iter()
                .zip(expected)
                .all(|(actual, expected)| (actual - expected).abs() < 1e-9),
        "{actual:?} is not {expected:?}"
    );
}

/// Header letters by their height in the plan.
fn headers_of(geometry: &Geometry) -> Vec<(String, String)> {
    let mut headers: Vec<(String, String)> = Vec::new();

    for mark in &geometry.column_labels {
        let y = mark.y.to_string();

        match headers.last_mut().filter(|(last, _)| *last == y) {
            Some((_, letters)) => letters.push_str(&mark.text),
            None => headers.push((y, mark.text.clone())),
        }
    }

    headers
}

fn header(y: &str, letters: &str) -> (String, String) {
    (y.to_string(), letters.to_string())
}

fn marks_of(geometry: &Geometry) -> Vec<(f64, f64)> {
    let seats = geometry.seats.iter().map(|seat| (seat.x, seat.y));
    let rows = geometry
        .row_labels
        .iter()
        .chain(&geometry.row_notes)
        .map(|row| (row.mark.x, row.mark.y));
    let columns = geometry.column_labels.iter().map(|mark| (mark.x, mark.y));

    seats.chain(rows).chain(columns).collect()
}

/// What every layout promises: finite positions inside the plan and nothing closer than one unit.
#[track_caller]
fn assert_sound(geometry: &Geometry) {
    let marks = marks_of(geometry);

    for (index, (x, y)) in marks.iter().enumerate() {
        assert!(
            *x >= 0.499
                && *x <= geometry.width - 0.499
                && *y >= 0.499
                && *y <= geometry.height - 0.499,
            "{x}, {y} is outside {} by {}",
            geometry.width,
            geometry.height
        );

        for (other_x, other_y) in &marks[index + 1..] {
            assert!((x - other_x).hypot(y - other_y) > 0.9999);
        }
    }

    for table in &geometry.tables {
        for seat in &geometry.seats {
            assert!((seat.x - table.x).hypot(seat.y - table.y) >= table.radius + 0.5);
        }
    }
}

/// Repeatable numbers between 0 and 1.
struct Random(u32);

impl Random {
    fn next(&mut self) -> f64 {
        let state = u64::from(self.0) * 16_807 % 2_147_483_647;

        self.0 = u32::try_from(state).unwrap_or(1);

        f64::from(self.0) / 2_147_483_647.0
    }

    /// A whole number below `limit`.
    fn below(&mut self, limit: u8) -> u8 {
        let value = self.next() * f64::from(limit);

        (0..limit)
            .rev()
            .find(|whole| f64::from(*whole) <= value)
            .unwrap_or_default()
    }
}

fn random_sections(random: &mut Random) -> Vec<SeatSection> {
    (0..=random.below(4))
        .map(|section| {
            let rows = (0..=random.below(5))
                .map(|row| {
                    let label = if random.next() < 0.8 {
                        format!("{section}{row}")
                    } else {
                        String::new()
                    };
                    let seats: Vec<Option<Seat>> = (0..=random.below(14))
                        .map(|seat| {
                            (random.next() < 0.75).then(|| {
                                Seat::new(format!("{section}-{row}-{seat}"))
                                    .with_label(char::from(b'A' + seat).to_string())
                            })
                        })
                        .collect();
                    let result = SeatRow::new(label, seats);
                    let result = if random.next() < 0.2 {
                        result.with_note("Exit")
                    } else {
                        result
                    };

                    result.space_before(random.next() < 0.3)
                })
                .collect();

            SeatSection::new(format!("s{section}"), rows)
        })
        .collect()
}

/// Whether the arrow keys lead from the first of these seats to all the others, and back from each
/// of them.
fn is_connected(geometry: &Geometry, ids: &[&str]) -> bool {
    let free: HashSet<&str> = ids.iter().copied().collect();
    let mut forward: HashMap<&str, Vec<&str>> = HashMap::new();
    let mut backward: HashMap<&str, Vec<&str>> = HashMap::new();

    for id in ids {
        for direction in DIRECTIONS {
            if let Some(next) = move_seat(geometry, id, direction, |seat| free.contains(seat), None)
            {
                forward.entry(id).or_default().push(next);
                backward.entry(next).or_default().push(id);
            }
        }
    }

    [forward, backward].iter().all(|edges| {
        let mut queue: Vec<&str> = ids.iter().copied().take(1).collect();
        let mut seen: HashSet<&str> = queue.iter().copied().collect();

        while let Some(id) = queue.pop() {
            for next in edges.get(id).into_iter().flatten() {
                if seen.insert(next) {
                    queue.push(next);
                }
            }
        }

        seen.len() == ids.len()
    })
}

fn go(geometry: &Geometry, id: &str, direction: SeatDirection) -> Option<String> {
    move_seat(geometry, id, direction, |_| true, None).map(str::to_string)
}

fn strings(ids: &[&str]) -> Vec<String> {
    ids.iter().map(ToString::to_string).collect()
}

/// A view of these options with the English copy.
fn view(input: &ViewInput<'_>) -> SeatMapView {
    create_view(input, &SeatMapText::new(&SeatMapLabels::default()))
}

fn input(label: &str) -> ViewInput<'_> {
    ViewInput {
        capacity: None,
        label,
        layout: SeatMapLayout::Rows,
        plan: None,
        read_only: false,
        rows: None,
        sections: None,
        selected: &[],
        stage: None,
        tiers: &[],
    }
}

mod input_cleaning {
    use super::*;

    #[test]
    fn turns_empty_and_repeated_ids_into_gaps_so_their_neighbors_keep_their_places() {
        let sections = normalize_seat_sections(&one_section(vec![SeatRow::new(
            " 1 ",
            [
                Some(Seat::new("A")),
                Some(Seat::new("A")),
                Some(Seat::new(" ")),
                None,
                Some(Seat::new("7").with_label(" G ").with_note(" ")),
            ],
        )]));

        assert_eq!(
            sections[0].rows,
            [SeatRow::new(
                "1",
                [
                    Some(Seat::new("A").with_label("A")),
                    None,
                    None,
                    None,
                    Some(Seat::new("7").with_label("G")),
                ],
            )]
        );
    }

    #[test]
    fn keeps_the_seats_of_sections_without_a_usable_id_and_drops_sections_without_seats() {
        let row = |id: &str| vec![SeatRow::new("1", [Some(Seat::new(id))])];
        let sections = normalize_seat_sections(&[
            SeatSection::new("", row("a")),
            SeatSection::new("left", row("b")),
            SeatSection::new("left", row("c")),
            SeatSection::new("empty", vec![SeatRow::new("1", [None])]),
            SeatSection::new("no rows", Vec::new()),
        ]);
        let ids: Vec<&str> = sections.iter().map(|section| section.id.as_str()).collect();

        assert_eq!(ids, ["section-1", "left", "section-2"]);
    }

    #[test]
    fn turns_a_row_without_seats_into_a_walkway() {
        let sections = normalize_seat_sections(&one_section(vec![
            SeatRow::new("1", [Some(Seat::new("a"))]),
            SeatRow::new("2", [None, None]),
            SeatRow::new("3", [Some(Seat::new("b"))]),
        ]));
        let rows: Vec<(&str, bool)> = sections[0]
            .rows
            .iter()
            .map(|row| (row.label.as_str(), row.space_before))
            .collect();

        assert_eq!(rows, [("1", false), ("3", true)]);
    }

    #[test]
    fn returns_the_same_sections_when_they_are_already_clean() {
        let sections = normalize_seat_sections(&random_sections(&mut Random(11)));

        assert_eq!(normalize_seat_sections(&sections), sections);
    }

    #[test]
    fn keeps_no_more_seats_than_its_limits_allow() {
        let wide = one_section(vec![SeatRow::new(
            "1",
            (0..50_000).map(|seat| Some(Seat::new(format!("seat-{seat}")))),
        )]);
        let deep = one_section(
            (0..5000)
                .map(|row| {
                    SeatRow::new(
                        row.to_string(),
                        (0..3).map(|seat| Some(Seat::new(format!("{row}-{seat}")))),
                    )
                })
                .collect(),
        );

        assert_eq!(count_seats(&wide).total, MAX_ROW_SEATS);
        assert_eq!(count_seats(&deep).total, MAX_SEATS);
    }
}

mod patterns_and_plans {
    use super::*;

    #[test]
    fn builds_ids_from_the_row_number_and_the_letter() {
        let rows = create_seat_rows(
            &SeatRowsOptions::new("AB DE", 2)
                .with_start(12)
                .with_accessible(["12B"])
                .with_blocked(["12D"])
                .with_held(["12A", "13A"])
                .with_taken(["12A", "12D"])
                .with_skip(["13B"])
                .with_space_before([13])
                .with_note(12, "Hidden")
                .with_note(12, "Exit")
                .with_tier("extra", 13..=13),
        );
        let seat = |id: &str| Seat::new(id).with_label(&id[2..]);

        assert_eq!(
            rows,
            [
                SeatRow::new(
                    "12",
                    [
                        Some(seat("12A").with_status(SeatStatus::Taken)),
                        Some(seat("12B").accessible(true)),
                        None,
                        Some(seat("12D").with_status(SeatStatus::Blocked)),
                        Some(seat("12E")),
                    ],
                )
                .with_note("Exit"),
                SeatRow::new(
                    "13",
                    [
                        Some(seat("13A").with_status(SeatStatus::Held).with_tier("extra"),),
                        None,
                        None,
                        Some(seat("13D").with_tier("extra")),
                        Some(seat("13E").with_tier("extra")),
                    ],
                )
                .space_before(true),
            ]
        );
    }

    #[test]
    fn bounds_huge_row_counts_and_patterns() {
        let many = rows("ABC DEF", usize::MAX);
        let far = create_seat_rows(&SeatRowsOptions::new("A", 1).with_start(usize::MAX));

        assert!(many.len() <= MAX_SEATS.div_ceil(6));
        assert_eq!(count_seats(&one_section(many)).total, MAX_SEATS);
        assert_eq!(rows(&"A".repeat(100_000), 1)[0].seats.len(), 80);
        assert_eq!(rows("AB", 0), []);
        assert_eq!(rows(" _.", usize::MAX), []);
        assert_eq!(far[0].label, "1000000");
    }

    #[test]
    fn reads_labels_statuses_gaps_and_walkways() {
        let seat = |id: &str, label: &str| Seat::new(id).with_label(label);

        assert_eq!(
            plan("\nVIP: oxh\n#W_o\n\n\n oo\n"),
            [
                SeatRow::new(
                    "VIP",
                    [
                        Some(seat("VIP1", "1")),
                        Some(seat("VIP2", "2").with_status(SeatStatus::Taken)),
                        Some(seat("VIP3", "3").with_status(SeatStatus::Held)),
                        None,
                    ],
                ),
                SeatRow::new(
                    "B",
                    [
                        Some(seat("B1", "1").with_status(SeatStatus::Blocked)),
                        Some(seat("B2", "2").accessible(true)),
                        None,
                        Some(seat("B3", "3")),
                    ],
                ),
                SeatRow::new(
                    "C",
                    [None, Some(seat("C1", "1")), Some(seat("C2", "2")), None],
                )
                .space_before(true),
            ]
        );
    }

    #[test]
    fn names_rows_after_z_and_skips_letters_that_the_plan_already_uses() {
        let labels =
            |text: &str| -> Vec<String> { plan(text).into_iter().map(|row| row.label).collect() };
        let many = labels(&"o\n".repeat(28));

        assert_eq!(
            [&many[0], &many[25], &many[26], &many[27]],
            ["A", "Z", "AA", "AB"]
        );
        assert_eq!(labels("o\nC: o\no"), ["A", "C", "D"]);
    }

    #[test]
    fn never_builds_the_same_id_for_two_numbered_rows() {
        let text: Vec<String> = (1..=12)
            .map(|row| format!("{row}: {}", "o".repeat(12)))
            .collect();
        let rows = plan(&text.join("\n"));

        assert_eq!(
            rows[0].seats[11].as_ref().map(|seat| seat.id.as_str()),
            Some("1-12")
        );
        assert_eq!(count_seats(&one_section(rows)).total, 144);
    }

    #[test]
    fn applies_a_prefix_and_tiers_by_row_position_and_reads_windows_line_endings() {
        let rows = parse_seat_plan(
            "oo\r\noo\r\n",
            &SeatPlanOptions::default()
                .with_prefix("L-")
                .with_tier("back", 2..=9),
        );
        let seat = |id: &str, label: &str| Seat::new(id).with_label(label);

        assert_eq!(
            rows[0].seats,
            [Some(seat("L-A1", "1")), Some(seat("L-A2", "2"))]
        );
        assert_eq!(
            rows[1].seats,
            [
                Some(seat("L-B1", "1").with_tier("back")),
                Some(seat("L-B2", "2").with_tier("back")),
            ]
        );
    }

    #[test]
    fn stays_bounded_for_plans_of_100_000_characters() {
        let long_row = plan(&"o".repeat(100_000));
        let many_rows = plan(&format!("{}\n", "o".repeat(99)).repeat(1000));

        assert_eq!(long_row.len(), 1);
        assert_eq!(long_row[0].seats.len(), 80);
        assert_eq!(many_rows.len(), 25);
        assert_eq!(count_seats(&one_section(many_rows)).total, MAX_SEATS);
        assert_eq!(plan(&format!("{}o", "\n".repeat(100_000))), plan("o"));
        assert_eq!(
            plan(&format!("{}:o", "L".repeat(100_000)))[0].label.len(),
            64
        );

        for text in [
            ":".repeat(100_000),
            " ".repeat(100_000),
            "{seat}".to_string(),
        ] {
            assert_eq!(plan(&text), []);
        }
    }

    #[test]
    fn reads_plans_by_character_and_not_by_byte() {
        let rows = plan("Größe\u{1f3ad}: é\u{1f3ad}oo");

        assert_eq!(rows[0].label, "Größe\u{1f3ad}");
        assert_eq!(rows[0].seats.len(), 4);
        assert_eq!(count_seats(&one_section(rows)).total, 2);
        assert_eq!(plan(&format!("{}o", "é".repeat(80))), []);
        assert_eq!(
            plan(&format!("{}:o", "é".repeat(100)))[0].label,
            "é".repeat(64)
        );
        assert_eq!(rows_of_letters("é ñ"), ["1é", "1ñ"]);
    }

    fn rows_of_letters(pattern: &str) -> Vec<String> {
        rows(pattern, 1)
            .iter()
            .flat_map(|row| row.seats.iter().flatten())
            .map(|seat| seat.id.clone())
            .collect()
    }
}

mod capacity {
    use super::*;

    fn lengths(capacity: SeatCapacity) -> Vec<usize> {
        create_seat_capacity(&capacity)
            .rows
            .iter()
            .map(|row| row.seats.len())
            .collect()
    }

    fn count(capacity: SeatCapacity) -> SeatCounts {
        count_seats(&[create_seat_capacity(&capacity)])
    }

    #[test]
    fn fills_from_the_front_and_the_center_and_closes_blocked_seats_from_the_back() {
        let section = create_seat_capacity(
            &SeatCapacity::new(14)
                .with_blocked(3)
                .with_held(1)
                .with_rows(2)
                .with_taken(6),
        );
        let statuses: Vec<String> = section
            .rows
            .iter()
            .map(|row| {
                row.seats
                    .iter()
                    .flatten()
                    .filter_map(|seat| seat.status.as_str().chars().next())
                    .collect()
            })
            .collect();

        assert_eq!(statuses, ["tttttth", "baaaabb"]);
    }

    #[test]
    fn counts_exactly_what_was_asked_in_unnamed_rows() {
        let asked = SeatCapacity::new(80)
            .with_blocked(3)
            .with_held(4)
            .with_taken(52);
        let section = create_seat_capacity(&asked);

        assert_eq!(
            count(asked),
            SeatCounts {
                available: 21,
                blocked: 3,
                held: 4,
                taken: 52,
                total: 80
            }
        );
        assert_eq!(lengths(asked), [16; 5]);
        assert!(section.rows.iter().all(|row| row.label.is_empty()));
        assert_eq!(layout(&[section], SeatMapLayout::Rows).row_labels, []);
    }

    #[test]
    fn puts_longer_rows_at_the_back_and_never_counts_more_than_the_total() {
        assert_eq!(lengths(SeatCapacity::new(8).with_rows(3)), [2, 3, 3]);
        assert_eq!(
            count(
                SeatCapacity::new(10)
                    .with_blocked(8)
                    .with_held(8)
                    .with_taken(8)
            ),
            SeatCounts {
                available: 0,
                blocked: 0,
                held: 2,
                taken: 8,
                total: 10
            }
        );
    }

    #[test]
    fn keeps_the_share_of_totals_past_the_limit_and_looks_full_only_when_it_is() {
        let large = SeatCapacity::new(5000);

        assert_eq!(count(large.with_taken(3000)).taken, 1200);
        assert_eq!(count(large.with_taken(3000)).total, 2000);
        assert_eq!(count(large.with_taken(4999)).available, 1);
        assert_eq!(count(large.with_taken(5000)).available, 0);
        assert_eq!(count(large.with_taken(3333).with_held(1667)).available, 0);
        assert_eq!(
            count(SeatCapacity::new(usize::MAX).with_taken(usize::MAX / 2)).taken,
            999
        );
        assert_eq!(
            count(
                SeatCapacity::new(usize::MAX)
                    .with_taken(usize::MAX)
                    .with_held(usize::MAX)
            )
            .taken,
            2000
        );
    }

    #[test]
    fn bounds_totals_and_rows_for_every_size() {
        assert_eq!(lengths(SeatCapacity::new(0)), [0; 0]);
        assert_eq!(lengths(SeatCapacity::new(200).with_rows(1)), [66, 67, 67]);
        assert_eq!(lengths(SeatCapacity::new(3).with_rows(usize::MAX)), [1; 3]);

        for total in (1..=2000).step_by(37) {
            let lengths = lengths(SeatCapacity::new(total));

            assert_eq!(lengths.iter().sum::<usize>(), total);
            assert!(lengths.iter().all(|length| *length <= 80));
        }
    }
}

mod layouts {
    use super::*;

    #[test]
    fn an_empty_map_has_no_size() {
        for kind in LAYOUTS {
            assert_eq!(
                layout(&[], kind),
                Geometry {
                    layout: kind,
                    ..Geometry::default()
                }
            );
        }
    }

    #[test]
    fn keeps_every_seat_apart_and_inside_the_plan() {
        for kind in LAYOUTS {
            let mut random = Random(5);

            for _ in 0..40 {
                let sections = random_sections(&mut random);
                let geometry = layout(&sections, kind);

                assert_eq!(geometry.seats.len(), count_seats(&sections).total);
                assert_sound(&geometry);
            }
        }
    }

    #[test]
    fn lays_out_a_full_map_without_crowding() {
        for kind in LAYOUTS {
            let seats = layout(&one_section(rows("ABCDEFGHJK LMNOPQRSTU", 100)), kind).seats;

            assert_eq!(seats.len(), 2000);

            // The next seat in reading order and the same place one row away are the closest
            // candidates.
            for (index, seat) in seats.iter().enumerate() {
                for other in [index + 1, index + 20]
                    .into_iter()
                    .filter_map(|other| seats.get(other))
                {
                    assert!((seat.x - other.x).hypot(seat.y - other.y) >= 0.9999);
                }
            }
        }
    }

    #[test]
    fn places_straight_rows_one_unit_apart_with_their_labels_on_the_left() {
        let geometry = layout(
            &one_section(plan("oo o\noo o\n\noooo")),
            SeatMapLayout::Rows,
        );
        let first: Vec<f64> = row_of(&geometry, 0, 0)
            .iter()
            .flat_map(|seat| [seat.x, seat.y])
            .collect();
        let labels: Vec<f64> = geometry
            .row_labels
            .iter()
            .flat_map(|row| [row.mark.x, row.mark.y])
            .collect();
        let texts: Vec<&str> = geometry
            .row_labels
            .iter()
            .map(|row| row.mark.text.as_str())
            .collect();

        assert_near(&[geometry.width, geometry.height], &[5.0, 3.8]);
        assert_near(&first, &[1.5, 0.5, 2.5, 0.5, 4.5, 0.5]);
        assert_near(&[row_of(&geometry, 0, 2)[0].y], &[3.3]);
        assert_near(&labels, &[0.5, 0.5, 0.5, 1.5, 0.5, 3.3]);
        assert_eq!(texts, ["A", "B", "C"]);
    }

    #[test]
    fn centers_rows_of_different_lengths_and_separates_sections_with_a_walkway() {
        let back = SeatRow::new("", ["x", "y", "z"].map(|id| Some(Seat::new(id))));
        let geometry = layout(
            &[
                create_seat_capacity(&SeatCapacity::new(2).with_rows(1)),
                SeatSection::new("back", vec![back]),
            ],
            SeatMapLayout::Rows,
        );
        let columns: Vec<f64> = geometry.seats.iter().map(|seat| seat.x).collect();

        assert_near(&columns, &[1.0, 2.0, 0.5, 1.5, 2.5]);
        assert_near(&[seat_of(&geometry, "x").y], &[2.3]);
    }

    fn columns(geometry: &Geometry, ids: &[&str]) -> Vec<f64> {
        ids.iter().map(|id| seat_of(geometry, id).x).collect()
    }

    #[test]
    fn lines_up_the_aisle_of_a_narrower_first_class_with_economy() {
        let geometry = layout(&cabin_sections("AB DE", "ABC DEF"), SeatMapLayout::Cabin);
        // The row numbers use the aisle, so the plan needs no room beside the seats.
        let labels: Vec<f64> = geometry.row_labels.iter().map(|row| row.mark.x).collect();

        assert_near(
            &columns(&geometry, &["1A", "1B", "1D", "1E"]),
            &[1.5, 2.5, 4.5, 5.5],
        );
        assert_near(
            &columns(&geometry, &["3A", "3B", "3C", "3D", "3E", "3F"]),
            &[0.5, 1.5, 2.5, 4.5, 5.5, 6.5],
        );
        assert_near(&labels, &[3.5; 5]);
        assert_near(&[geometry.width], &[7.0]);
    }

    #[test]
    fn keeps_the_aisle_of_other_cabins_in_line() {
        for (first, economy) in [
            ("A CD", "ABC DEFG"),
            ("A C", "ABC DEF"),
            ("AB DEFG", "ABC DEF"),
            ("AB  EF", "ABC DEF"),
        ] {
            let geometry = layout(&cabin_sections(first, economy), SeatMapLayout::Cabin);
            let aisle = geometry.row_labels[0].mark.x;

            assert_sound(&geometry);

            for label in &geometry.row_labels {
                let distances: Vec<f64> = row_of(&geometry, label.section, label.row)
                    .iter()
                    .map(|seat| seat.x - aisle)
                    .collect();

                assert_near(&[label.mark.x], &[aisle]);
                assert!(distances.iter().any(|distance| *distance <= -1.0));
                assert!(distances.iter().any(|distance| *distance >= 1.0));
                assert!(distances.iter().all(|distance| distance.abs() >= 1.0));
            }
        }
    }

    #[test]
    fn lines_up_both_aisles_of_a_wide_cabin_and_centers_its_middle_block() {
        let geometry = layout(
            &cabin_sections("A DE K", "ABC DEFG HJK"),
            SeatMapLayout::Cabin,
        );

        assert_near(
            &columns(&geometry, &["1A", "1D", "1E", "1K"]),
            &[2.5, 5.5, 6.5, 9.5],
        );
        assert_near(
            &columns(&geometry, &["3C", "3D", "3G", "3H"]),
            &[2.5, 4.5, 7.5, 9.5],
        );
    }

    #[test]
    fn keeps_the_columns_of_rows_that_lack_seats() {
        let mut rows = create_seat_rows(
            &SeatRowsOptions::new("ABC DEF", 4).with_skip(["2B", "3D", "3E", "3F", "4C"]),
        );
        let geometry = layout(&one_section(rows.clone()), SeatMapLayout::Cabin);

        for letter in ["A", "B", "C", "D", "E", "F"] {
            let columns: Vec<f64> = geometry
                .seats
                .iter()
                .filter(|seat| seat.id.ends_with(letter))
                .map(|seat| seat.x)
                .collect();

            assert_near(&columns, &vec![columns[0]; columns.len()]);
        }

        rows.push(SeatRow::new(
            "9",
            ["9A", "9B"].map(|id| Some(Seat::new(id))),
        ));

        let shorter = layout(&one_section(rows), SeatMapLayout::Cabin);

        assert_near(&columns(&shorter, &["9A"]), &columns(&shorter, &["1A"]));
    }

    #[test]
    fn moves_the_row_labels_beside_the_seats_when_a_back_row_closes_the_aisle() {
        let geometry = layout(&cabin_sections("AB DE", "ABCDE"), SeatMapLayout::Cabin);
        let labels: Vec<f64> = geometry.row_labels.iter().map(|row| row.mark.x).collect();

        assert_near(&labels, &[0.5; 5]);
        assert_near(
            &columns(&geometry, &["1A", "1E"]),
            &columns(&geometry, &["3A", "3E"]),
        );
    }

    #[test]
    fn curves_centered_symmetric_rows_around_the_stage() {
        let lines: Vec<String> = [12, 14, 16, 18, 20, 22]
            .map(|count| "o".repeat(count))
            .to_vec();
        let geometry = layout(&one_section(plan(&lines.join("\n"))), SeatMapLayout::Arc);
        let mut before = f64::INFINITY;

        for row in 0..6 {
            let seats = row_of(&geometry, 0, row);

            for (seat, mirrored) in seats.iter().zip(seats.iter().rev()) {
                assert!((seat.x + mirrored.x - geometry.width).abs() < 0.005);
                assert!((seat.y - mirrored.y).abs() < 0.005);
            }

            let middle = seats[seats.len() / 2].y;

            // The middle of a row is its highest point, and the first row is the one closest to the
            // stage at the bottom.
            assert!(middle < seats[0].y);
            assert!(middle < before);

            before = middle;
        }
    }

    #[test]
    fn leaves_room_for_the_stage() {
        for count in [1, 3, 8, 40] {
            let section = create_seat_capacity(&SeatCapacity::new(count * 2).with_rows(2));
            let geometry = layout(&[section], SeatMapLayout::Arc);
            let center = geometry.width / 2.0;

            assert_sound(&geometry);
            assert!(geometry.width >= 6.0);
            assert!(!geometry.seats.iter().any(|seat| {
                (seat.x - center).abs() < 3.5 && seat.y + 0.5 > geometry.height - 1.2
            }));
        }
    }

    #[test]
    fn spreads_seats_evenly_around_tables_that_never_touch() {
        let geometry = layout(&table_sections(&[1, 4, 8, 10, 14]), SeatMapLayout::Tables);
        let table = &geometry.tables[1];
        let offsets: Vec<String> = row_of(&geometry, 1, 0)
            .iter()
            .flat_map(|seat| [seat.x - table.x, seat.y - table.y])
            .map(|offset| format!("{:.1}", offset + 0.0))
            .collect();

        assert_sound(&geometry);
        assert_eq!(geometry.tables.len(), 5);
        assert_eq!(geometry.row_labels, []);
        // From the top and clockwise.
        assert_eq!(
            offsets,
            ["0.0", "-1.7", "1.7", "0.0", "0.0", "1.7", "-1.7", "0.0"]
        );

        for (index, first) in geometry.tables.iter().enumerate() {
            for other in &geometry.tables[index + 1..] {
                let distance = (first.x - other.x).hypot(first.y - other.y);

                assert!(distance > first.radius + other.radius + 2.0);
            }
        }
    }
}

mod headers_and_notes {
    use super::*;

    /// Rows 1 to 3 seat four, rows 4 to 8 seat six.
    fn mixed_cabin(change: impl FnOnce(SeatRowsOptions) -> SeatRowsOptions) -> Geometry {
        let mut all = rows("AC DF", 3);

        all.extend(create_seat_rows(&change(
            SeatRowsOptions::new("ABC DEF", 5).with_start(4),
        )));

        layout(&one_section(all), SeatMapLayout::Cabin)
    }

    #[test]
    fn gives_every_run_of_rows_whose_columns_agree_its_own_header() {
        let geometry = mixed_cabin(|options| options);
        let first: Vec<f64> = geometry.column_labels[..4]
            .iter()
            .map(|mark| mark.x)
            .collect();
        let columns: Vec<f64> = ["1A", "1C", "1D", "1F"]
            .map(|id| seat_of(&geometry, id).x)
            .to_vec();

        assert_eq!(
            headers_of(&geometry),
            [header("0.5", "ACDF"), header("4.5", "ABCDEF")]
        );
        assert_near(&first, &columns);
        assert_near(
            &[seat_of(&geometry, "1A").y, seat_of(&geometry, "4A").y],
            &[1.5, 5.5],
        );
        assert_sound(&geometry);
        // A header shares its room with a walkway in front of the same row.
        assert_eq!(
            mixed_cabin(|options| options.with_space_before([4])),
            geometry
        );
    }

    #[test]
    fn does_not_repeat_the_header_after_an_exit_row() {
        let geometry = mixed_cabin(|options| options.with_note(6, "Exit").with_space_before([6]));

        assert_eq!(headers_of(&geometry).len(), 2);
        assert_near(
            &[seat_of(&geometry, "6A").y - seat_of(&geometry, "5A").y],
            &[1.8],
        );
    }

    #[test]
    fn goes_on_after_a_row_without_seats_and_after_rows_that_lack_some() {
        let sparse = one_section(create_seat_rows(
            &SeatRowsOptions::new("ABC DEF", 5)
                .with_skip(["2A", "3A", "3B", "3C", "3D", "3E", "3F"]),
        ));

        for kind in [SeatMapLayout::Cabin, SeatMapLayout::Rows] {
            assert_eq!(
                headers_of(&layout(&sparse, kind)),
                [header("0.5", "ABCDEF")]
            );
        }
    }

    #[test]
    fn allows_six_headers_in_a_section_and_leaves_them_all_out_when_there_would_be_more() {
        let alternating = |count: usize| -> Vec<SeatRow> {
            (1..=count)
                .flat_map(|row| {
                    let pattern = if row % 2 == 1 { "AC DF" } else { "ABC DEF" };

                    create_seat_rows(&SeatRowsOptions::new(pattern, 1).with_start(row))
                })
                .collect()
        };
        let six = layout(&one_section(alternating(6)), SeatMapLayout::Cabin);
        let few = create_seat_rows(&SeatRowsOptions::new("ABC DEF", 2).with_start(20));
        let many = layout(
            &[
                SeatSection::new("many", alternating(7)),
                SeatSection::new("few", few),
            ],
            SeatMapLayout::Cabin,
        );

        assert_eq!(headers_of(&six).len(), 6);
        assert_eq!(headers_of(&many), [header("7.5", "ABCDEF")]);
        assert_near(&[seat_of(&many, "1A").y], &[0.5]);
    }

    #[test]
    fn has_no_header_for_numbered_seats_seats_with_only_an_id_arcs_and_tables() {
        let lettered = one_section(rows("ABC", 2));
        let only_ids = SeatRow::new("1", ["a", "b"].map(|id| Some(Seat::new(id))));

        for geometry in [
            layout(&one_section(plan("ooo\nooo")), SeatMapLayout::Rows),
            layout(
                &[create_seat_capacity(&SeatCapacity::new(30))],
                SeatMapLayout::Rows,
            ),
            layout(&one_section(vec![only_ids]), SeatMapLayout::Cabin),
            layout(&lettered, SeatMapLayout::Arc),
            layout(&lettered, SeatMapLayout::Tables),
        ] {
            assert_eq!(geometry.column_labels, []);
        }
    }

    #[test]
    fn puts_a_note_at_both_outer_sides_of_its_row() {
        let noted = one_section(create_seat_rows(
            &SeatRowsOptions::new("ABC DEF", 3).with_note(2, "Exit"),
        ));

        for kind in [
            SeatMapLayout::Rows,
            SeatMapLayout::Cabin,
            SeatMapLayout::Arc,
        ] {
            let geometry = layout(&noted, kind);
            let [left, right] = geometry.row_notes.as_slice() else {
                panic!("Expected two notes");
            };

            assert_sound(&geometry);
            assert_eq!((left.row, left.mark.text.as_str()), (1, "Exit"));

            for seat in row_of(&geometry, 0, 1) {
                assert!(left.mark.x < seat.x && seat.x < right.mark.x);
            }
        }
    }
}

mod selection {
    use super::*;

    fn toggle(selection: &[&str], id: &str, max: Option<usize>) -> SeatToggle {
        let sections = one_section(create_seat_rows(
            &SeatRowsOptions::new("ABCDEFG", 1)
                .with_held(["1D"])
                .with_taken(["1E"]),
        ));

        toggle_seat(
            &normalize_seat_sections(&sections),
            &strings(selection),
            id,
            max,
        )
    }

    fn expect(result: SeatToggleResult, selection: &[&str]) -> SeatToggle {
        SeatToggle {
            result,
            selection: strings(selection),
        }
    }

    #[test]
    fn adds_and_removes_seats_in_map_order() {
        assert_eq!(
            toggle(&["1C"], "1A", None),
            expect(SeatToggleResult::Added, &["1A", "1C"])
        );
        assert_eq!(
            toggle(&["1A", "1C"], "1A", Some(1)),
            expect(SeatToggleResult::Removed, &["1C"])
        );
    }

    #[test]
    fn replaces_the_only_seat_and_refuses_seats_past_the_maximum() {
        assert_eq!(
            toggle(&["1A"], "1B", Some(1)),
            expect(SeatToggleResult::Replaced, &["1B"])
        );
        assert_eq!(
            toggle(&[], "1B", Some(1)),
            expect(SeatToggleResult::Added, &["1B"])
        );
        assert_eq!(
            toggle(&["1A", "1B"], "1C", Some(2)),
            expect(SeatToggleResult::Full, &["1A", "1B"])
        );
        assert_eq!(toggle(&[], "1A", Some(0)).result, SeatToggleResult::Full);
    }

    #[test]
    fn keeps_a_selection_above_a_lowered_maximum_until_seats_are_removed() {
        assert_eq!(
            toggle(&["1A", "1B", "1C"], "1F", Some(2)),
            expect(SeatToggleResult::Full, &["1A", "1B", "1C"])
        );
        assert_eq!(
            toggle(&["1A", "1B", "1C"], "1B", Some(2)),
            expect(SeatToggleResult::Removed, &["1A", "1C"])
        );
    }

    #[test]
    fn never_adds_an_unavailable_seat_or_counts_one() {
        for id in ["1D", "1E", "9Z", ""] {
            assert_eq!(
                toggle(&["1A"], id, None),
                expect(SeatToggleResult::Unavailable, &["1A"])
            );
        }

        assert_eq!(
            toggle(&["9Z", "1E"], "1A", Some(1)),
            expect(SeatToggleResult::Added, &["1A"])
        );
        assert_eq!(
            toggle(&["1E", "1A"], "1E", None),
            expect(SeatToggleResult::Removed, &["1A"])
        );
    }
}

mod movement {
    use super::*;

    fn grid() -> Geometry {
        layout(&one_section(rows("ABC DEF", 3)), SeatMapLayout::Cabin)
    }

    #[test]
    fn keeps_the_column_and_crosses_the_aisle_in_a_grid() {
        let grid = grid();
        let around: Vec<Option<String>> = DIRECTIONS
            .iter()
            .map(|direction| go(&grid, "2C", *direction))
            .collect();

        assert_eq!(
            around,
            ["1C", "2D", "3C", "2B"].map(|id| Some(id.to_string()))
        );
        assert_eq!(go(&grid, "2D", SeatDirection::Left).as_deref(), Some("2C"));

        for (id, direction) in [
            ("1A", SeatDirection::Up),
            ("1A", SeatDirection::Left),
            ("3F", SeatDirection::Down),
            ("3F", SeatDirection::Right),
            ("9Z", SeatDirection::Up),
        ] {
            assert_eq!(go(&grid, id, direction), None);
        }
    }

    #[test]
    fn skips_seats_that_can_not_be_focused_and_comes_back_to_its_column() {
        let grid = grid();
        let is_free = |id: &str| ["1A", "1F", "2F", "3A", "3F"].contains(&id);
        let go = |id, direction, column| move_seat(&grid, id, direction, is_free, column);

        assert_eq!(go("1A", SeatDirection::Right, None), Some("1F"));
        assert_eq!(go("1A", SeatDirection::Down, None), Some("2F"));
        assert_eq!(go("2F", SeatDirection::Down, None), Some("3F"));
        assert_eq!(
            go("2F", SeatDirection::Down, Some(seat_of(&grid, "1A").x)),
            Some("3A")
        );
    }

    #[test]
    fn returns_to_the_same_seat_between_rows_that_sit_half_a_seat_apart() {
        let section = create_seat_capacity(&SeatCapacity::new(9).with_rows(2));
        let geometry = layout(&[section], SeatMapLayout::Rows);

        for id in ["B2", "B3", "B4"] {
            let up = go(&geometry, id, SeatDirection::Up).unwrap_or_default();

            assert!(up.starts_with('A'));
            assert_eq!(go(&geometry, &up, SeatDirection::Down).as_deref(), Some(id));
        }
    }

    #[test]
    fn moves_away_from_the_stage_and_toward_it_in_an_arc() {
        // The plan pads shorter lines on the right, and the arc centers them again.
        let geometry = layout(
            &one_section(plan("ooooo\nooooooo\nooooooooo")),
            SeatMapLayout::Arc,
        );

        for (id, direction, next) in [
            ("A3", SeatDirection::Up, Some("B4")),
            ("B4", SeatDirection::Up, Some("C5")),
            ("C5", SeatDirection::Down, Some("B4")),
            ("A3", SeatDirection::Down, None),
            ("A1", SeatDirection::Right, Some("A2")),
            ("A1", SeatDirection::Left, None),
        ] {
            assert_eq!(go(&geometry, id, direction).as_deref(), next);
        }
    }

    #[test]
    fn goes_around_a_table_across_it_and_on_to_the_next_one() {
        let geometry = layout(&table_sections(&[4, 4]), SeatMapLayout::Tables);
        let around: Vec<Option<String>> = DIRECTIONS
            .iter()
            .map(|direction| go(&geometry, "0-0", *direction))
            .collect();

        assert_eq!(
            around,
            [None, Some("0-1"), Some("0-2"), Some("0-3")].map(|id| id.map(str::to_string))
        );
        assert_eq!(
            go(&geometry, "0-1", SeatDirection::Right).as_deref(),
            Some("1-3")
        );
        assert_eq!(
            go(&geometry, "1-3", SeatDirection::Left).as_deref(),
            Some("0-1")
        );
    }

    #[test]
    fn reaches_every_free_seat_of_a_table_whichever_of_its_seats_are_free() {
        for size in 1..=8 {
            let geometry = layout(&table_sections(&[size]), SeatMapLayout::Tables);

            for mask in 1..1_u32 << size {
                let free: Vec<&str> = geometry
                    .seats
                    .iter()
                    .enumerate()
                    .filter(|(index, _)| (mask >> index) & 1 == 1)
                    .map(|(_, seat)| seat.id.as_str())
                    .collect();

                assert!(is_connected(&geometry, &free), "{free:?}");
            }
        }
    }

    #[test]
    fn reaches_every_free_seat_of_every_layout() {
        for kind in LAYOUTS {
            let mut random = Random(23);

            for _ in 0..40 {
                let geometry = layout(&random_sections(&mut random), kind);
                let share = random.next();
                let free: Vec<&str> = geometry
                    .seats
                    .iter()
                    .filter(|_| random.next() < share)
                    .map(|seat| seat.id.as_str())
                    .collect();

                assert!(is_connected(&geometry, &free));
            }
        }
    }

    #[test]
    fn asks_about_each_seat_at_most_once() {
        let geometry = layout(&one_section(rows("ABCDEFGH", 250)), SeatMapLayout::Rows);
        let calls = std::cell::Cell::new(0);
        let target = move_seat(
            &geometry,
            "1A",
            SeatDirection::Down,
            |_| {
                calls.set(calls.get() + 1);

                false
            },
            None,
        );

        assert_eq!(target, None);
        assert!(calls.get() < geometry.seats.len());
    }

    #[test]
    fn finds_the_closest_free_seat_in_its_own_row_first() {
        let grid = grid();
        let closest = |lost: &str, taken: &[&str]| {
            find_closest_seat(&grid, lost, |id| !taken.contains(&id)).map(str::to_string)
        };

        assert_eq!(closest("2B", &["2B"]).as_deref(), Some("2A"));
        // The seats in front and behind are as close as the neighbor in the row was.
        assert_eq!(closest("2C", &["2B"]).as_deref(), Some("1C"));
        assert_eq!(closest("2C", &["1C", "2B", "3C"]).as_deref(), Some("1B"));
        assert_eq!(closest("9Z", &[]), None);
        assert_eq!(find_closest_seat(&grid, "2B", |_| false), None);
    }
}

mod suggestions {
    use super::*;

    fn sections(change: impl FnOnce(SeatRowsOptions) -> SeatRowsOptions) -> Vec<SeatSection> {
        one_section(create_seat_rows(&change(SeatRowsOptions::new(
            "ABC DEF", 5,
        ))))
    }

    #[test]
    fn takes_the_block_closest_to_the_center() {
        let free = sections(|options| options);
        let crowded = sections(|options| options.with_taken(["3C"]));

        assert_eq!(suggest_seats(&free, 2, None), ["3B", "3C"]);
        assert_eq!(suggest_seats(&crowded, 2, None), ["3D", "3E"]);
        assert_eq!(suggest_seats(&free, 1, None), ["3C"]);
    }

    #[test]
    fn never_splits_a_group() {
        let lost = ["1B", "1E"];
        let one_row = || SeatRowsOptions::new("ABC DEF", 1);

        assert_eq!(
            suggest_seats(&sections(|options| options), 4, None),
            [""; 0]
        );

        for options in [
            one_row().with_accessible(lost),
            one_row().with_blocked(lost),
            one_row().with_held(lost),
            one_row().with_skip(lost),
            one_row().with_taken(lost),
        ] {
            let map = one_section(create_seat_rows(&options));

            assert_eq!(suggest_seats(&map, 2, None), [""; 0]);
        }
    }

    #[test]
    fn stays_inside_a_tier_and_suggests_nothing_for_an_impossible_group() {
        let map = sections(|options| options.with_tier("front", 1..=1));

        assert_eq!(suggest_seats(&map, 3, Some("front")), ["1A", "1B", "1C"]);
        assert_eq!(suggest_seats(&map, 1, Some("none")), [""; 0]);

        for count in [0, 81, usize::MAX] {
            assert_eq!(suggest_seats(&map, count, None), [""; 0]);
        }
    }
}

mod views {
    use super::*;

    fn tiers() -> [SeatTier; 3] {
        [
            SeatTier::new("extra", "Extra legroom")
                .with_price("$24")
                .with_tone(SeatTierTone::Accent),
            SeatTier::new("plain", "Standard"),
            SeatTier::new("unused", "Club").with_tone(SeatTierTone::Neutral),
        ]
    }

    fn cabin_rows() -> Vec<SeatRow> {
        create_seat_rows(
            &SeatRowsOptions::new("ABC DEF", 2)
                .with_accessible(["2F"])
                .with_held(["2A"])
                .with_note(1, "Exit")
                .with_taken(["1A", "1B"])
                .with_tier("extra", 1..=1),
        )
    }

    fn mark(text: &str, x: &str, y: &str) -> ViewMark {
        ViewMark {
            text: text.to_string(),
            x: x.to_string(),
            y: y.to_string(),
        }
    }

    #[test]
    fn prepares_names_numbers_and_the_selection_for_a_cabin() {
        let selected = strings(&["2B", "1A", "9Z", "1C", "2A"]);
        let (rows, tiers) = (cabin_rows(), tiers());
        let view = view(&ViewInput {
            layout: SeatMapLayout::Cabin,
            rows: Some(&rows),
            selected: &selected,
            tiers: &tiers,
            ..input("Choose your seats")
        });
        let [first, second] = view.groups.as_slice() else {
            panic!("Expected two rows");
        };
        let taken = &first.seats[0];
        let place = &second.seats[5];

        assert_eq!((view.width.as_str(), view.height.as_str()), ("9", "3"));
        assert_eq!(view.selected, ["1C", "2B"]);
        assert_eq!(view.summary, "2 selected: 1C, 2B");
        assert_eq!(view.stage, None);
        assert_eq!(view.column_labels[0], mark("A", "1.5", "0.5"));
        assert_eq!(first.label, Some(mark("1", "4.5", "1.5")));
        assert_eq!(first.name, "Row 1, 4 of 6 free, Exit");
        assert_eq!(
            first.notes,
            [mark("Exit", "0.5", "1.5"), mark("Exit", "8.5", "1.5")]
        );
        assert_eq!(taken.name, "Seat A, Extra legroom, $24, Taken");
        assert_eq!((taken.x.as_str(), taken.tone), ("1.5", Some("accent")));
        assert!(!taken.checked && !taken.is_free());
        assert!(first.seats[2].checked);
        assert_eq!(place.name, "Seat F, Wheelchair place");
        assert_eq!((place.x.as_str(), place.y.as_str()), ("7.5", "2.5"));
        assert!(place.accessible && place.is_free());
    }

    #[test]
    fn lists_only_the_tiers_and_statuses_in_use() {
        let (rows, tiers) = (cabin_rows(), tiers());
        let key = |view: &SeatMapView| -> Vec<(String, Option<&str>, bool)> {
            view.key
                .iter()
                .map(|item| (item.text.clone(), item.tone, item.accessible))
                .collect()
        };

        assert_eq!(
            key(&view(&ViewInput {
                rows: Some(&rows),
                tiers: &tiers,
                ..input("Seats")
            })),
            [
                ("Extra legroom, $24".to_string(), Some("accent"), false),
                ("Available".to_string(), None, false),
                ("Held".to_string(), None, false),
                ("Taken".to_string(), None, false),
                ("Wheelchair place".to_string(), None, true),
            ]
        );
        assert_eq!(
            key(&view(&ViewInput {
                plan: Some("xx"),
                ..input("Seats")
            })),
            [("Taken".to_string(), None, false)]
        );
    }

    #[test]
    fn takes_the_first_input_given() {
        let capacity = SeatCapacity::new(5);
        let rows = cabin_rows();
        let sections = table_sections(&[3]);
        let count = |change: fn(&mut ViewInput<'_>)| {
            let mut input = ViewInput {
                capacity: Some(&capacity),
                plan: Some("oo"),
                rows: Some(&rows),
                sections: Some(&sections),
                ..input("Seats")
            };

            change(&mut input);
            view(&input).geometry.seats.len()
        };

        assert_eq!(count(|_| {}), 3);
        assert_eq!(count(|input| input.sections = None), 12);
        assert_eq!(
            count(|input| {
                input.sections = None;
                input.rows = None;
            }),
            2
        );
        assert_eq!(
            count(|input| {
                input.sections = None;
                input.rows = None;
                input.plan = Some("");
            }),
            0
        );
        assert_eq!(
            count(|input| {
                input.sections = None;
                input.rows = None;
                input.plan = None;
            }),
            5
        );
        assert_eq!(view(&input("Seats")).geometry.seats.len(), 0);
    }

    #[test]
    fn makes_a_capacity_read_only_and_keeps_its_real_numbers() {
        let hall = SeatCapacity::new(80).with_held(8).with_taken(52);
        let arena = SeatCapacity::new(5000).with_taken(3000);
        let small = view(&ViewInput {
            capacity: Some(&hall),
            ..input(" Main hall ")
        });
        let large = view(&ViewInput {
            capacity: Some(&arena),
            layout: SeatMapLayout::Arc,
            ..input("Arena")
        });
        let plan = view(&ViewInput {
            plan: Some("ox"),
            read_only: true,
            ..input("Hall")
        });

        assert!(small.read_only);
        assert_eq!(small.plan_name, "Main hall, 52 of 80 taken, 8 held");
        assert_eq!(small.summary, "52 of 80 taken, 8 held");
        assert!(small.groups.iter().all(|group| group.label.is_none()));
        assert_eq!(large.summary, "3000 of 5000 taken");
        assert_eq!(large.geometry.seats.len(), 2000);
        assert_eq!(plan.summary, "1 of 2 taken");
    }

    #[test]
    fn groups_a_whole_table_and_names_it_once() {
        let table = |id: &str, text: &str| {
            SeatSection::new(
                id,
                parse_seat_plan(text, &SeatPlanOptions::default().with_prefix(id)),
            )
        };
        let sections = [table("a", "oxo\noo").with_label("7"), table("b", "oo")];
        let view = view(&ViewInput {
            layout: SeatMapLayout::Tables,
            sections: Some(&sections),
            ..input("Tables")
        });
        let names: Vec<(&str, usize)> = view
            .groups
            .iter()
            .map(|group| (group.name.as_str(), group.seats.len()))
            .collect();
        let texts: Vec<&str> = view
            .tables
            .iter()
            .map(|table| table.mark.text.as_str())
            .collect();

        assert_eq!(
            names,
            [("Table 7, 4 of 5 free", 5), ("Table 2, 2 of 2 free", 2)]
        );
        assert_eq!(texts, ["7", "2"]);
        assert_eq!(view.tables[0].radius, "1");
    }

    #[test]
    fn tells_apart_rows_with_the_same_name_in_two_sections_and_numbers_rows_without_one() {
        let part = |id: &str, label: &str| {
            SeatSection::new(
                id,
                parse_seat_plan("o", &SeatPlanOptions::default().with_prefix(id)),
            )
            .with_label(label)
        };
        let sections = [
            part("stalls", "Stalls"),
            part("balcony", "Balcony"),
            SeatSection::new("boxes", vec![SeatRow::new("", [Some(Seat::new("box"))])]),
        ];
        let view = view(&ViewInput {
            sections: Some(&sections),
            ..input("Theater")
        });
        let names: Vec<&str> = view
            .groups
            .iter()
            .map(|group| group.name.as_str())
            .collect();
        let keys: HashSet<&str> = view.groups.iter().map(|group| group.key.as_str()).collect();

        assert_eq!(
            names,
            [
                "Stalls, Row A, 1 of 1 free",
                "Balcony, Row A, 1 of 1 free",
                "Row 1, 1 of 1 free"
            ]
        );
        assert_eq!(keys.len(), 3);
    }

    #[test]
    fn draws_a_stage_in_an_arc_by_default_and_nowhere_else() {
        let text = SeatMapText::new(&SeatMapLabels {
            stage: Some("Escenario".to_string()),
            ..SeatMapLabels::default()
        });
        let stage = |layout, stage| {
            create_view(
                &ViewInput {
                    layout,
                    plan: Some("oo"),
                    stage,
                    ..input("Seats")
                },
                &text,
            )
            .stage
        };

        assert_eq!(
            stage(SeatMapLayout::Arc, None).as_deref(),
            Some("Escenario")
        );
        assert_eq!(stage(SeatMapLayout::Arc, Some("")), None);
        assert_eq!(stage(SeatMapLayout::Rows, None), None);
        assert_eq!(
            stage(SeatMapLayout::Rows, Some("Screen")).as_deref(),
            Some("Screen")
        );
        assert_eq!(stage(SeatMapLayout::Rows, Some(" ")), None);
    }

    #[test]
    fn writes_every_number_as_short_plain_css() {
        for layout in LAYOUTS {
            let sections = random_sections(&mut Random(3));
            let view = view(&ViewInput {
                layout,
                sections: Some(&sections),
                ..input("Seats")
            });
            let mut numbers = vec![&view.width, &view.height];

            for group in &view.groups {
                numbers.extend(group.seats.iter().flat_map(|seat| [&seat.x, &seat.y]));
                numbers.extend(group.notes.iter().flat_map(|mark| [&mark.x, &mark.y]));
            }

            for number in numbers {
                let (whole, decimals) = number.split_once('.').unwrap_or((number, "1"));

                assert!(!whole.is_empty() && whole.bytes().all(|byte| byte.is_ascii_digit()));
                assert!((1..=3).contains(&decimals.len()) && !decimals.ends_with('0'));
            }
        }
    }

    #[test]
    fn keeps_useful_labels_and_never_fills_placeholders_inside_seat_names() {
        let text = SeatMapText::new(&SeatMapLabels {
            none: Some(" ".to_string()),
            seat: Some("Asiento {seat}".to_string()),
            ..SeatMapLabels::default()
        });
        let rows = [SeatRow::new(
            "12",
            [Some(Seat::new("1").with_label("{seat}{max}"))],
        )];
        let view = create_view(
            &ViewInput {
                rows: Some(&rows),
                ..input("Seats")
            },
            &text,
        );

        assert_eq!(view.groups[0].seats[0].name, "Asiento {seat}{max}");
        assert_eq!(view.summary, "No seats selected");
        assert_eq!(
            text.describe_selection(&strings(&["{count}", "{seats}"])),
            "2 selected: {count}, {seats}"
        );
        assert_eq!(text.describe_full(4), "You can choose up to 4");
    }

    #[test]
    fn fills_long_hostile_labels_in_one_pass() {
        let braces = "{".repeat(100_000);
        let text = SeatMapText::new(&SeatMapLabels {
            selected: Some(braces.clone()),
            ..SeatMapLabels::default()
        });
        let rows = [SeatRow::new(
            braces.clone(),
            [Some(Seat::new("1").with_label(braces.clone()))],
        )];
        let selected = strings(&["1"]);
        let view = create_view(
            &ViewInput {
                rows: Some(&rows),
                selected: &selected,
                ..input("Seats")
            },
            &text,
        );

        assert_eq!(view.summary, braces);
        assert_eq!(
            view.groups[0].seats[0].name.len(),
            braces.len() + "Seat ".len()
        );
    }
}
