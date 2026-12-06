//! Regression tests for data components fed unusual input: number columns with text that is not a
//! number, and virtual lists with an extreme overscan.

// cspell:words Overscanned

// cspell:words overscan

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

/// Cells of a number column that are not numbers, mixed with ones that are.
const SEATS: [&str; 8] = ["1,200", "—", "N/A", "12%", "3", "", "-7.5", "abc"];

fn seat_rows(values: &[String]) -> Vec<DataTableRow> {
    values
        .iter()
        .enumerate()
        .map(|(index, seats)| {
            DataTableRow::new(format!("row-{index}"))
                .cell("name", format!("Row {index}"))
                .cell("seats", seats.as_str())
        })
        .collect()
}

fn seat_columns() -> Vec<DataTableColumn> {
    vec![
        DataTableColumn::new("name", "Name").sortable_text(),
        DataTableColumn::new("seats", "Seats").sortable(DataTableSortType::Number),
    ]
}

/// The number a seat cell sorts by, or `None` when it is not a number.
fn seat_number(text: &str) -> Option<f64> {
    match text {
        "1,200" => Some(1200.0),
        // `Number("")` is 0, like an empty JavaScript cell.
        "" => Some(0.0),
        "3" => Some(3.0),
        "-7.5" => Some(-7.5),
        _ => None,
    }
}

/// Numbers in the requested direction with ties in row order, then every value that is not a
/// number, in row order, whatever the direction.
fn expected_order(values: &[String], descending: bool) -> Vec<usize> {
    let mut numbers: Vec<(f64, usize)> = values
        .iter()
        .enumerate()
        .filter_map(|(index, text)| seat_number(text).map(|number| (number, index)))
        .collect();
    numbers.sort_by(|left, right| {
        let order = left.0.total_cmp(&right.0);
        let order = if descending { order.reverse() } else { order };
        order.then(left.1.cmp(&right.1))
    });

    numbers
        .into_iter()
        .map(|(_, index)| index)
        .chain(
            values
                .iter()
                .enumerate()
                .filter(|(_, text)| seat_number(text).is_none())
                .map(|(index, _)| index),
        )
        .collect()
}

/// A small deterministic generator, so the shuffled tables are the same on every run.
struct Lcg(u64);

impl Lcg {
    fn next_index(&mut self, bound: usize) -> usize {
        self.0 = self
            .0
            .wrapping_mul(6_364_136_223_846_793_005)
            .wrapping_add(1_442_695_040_888_963_407);
        let bound = u64::try_from(bound).expect("bounds fit in u64");
        usize::try_from((self.0 >> 33) % bound).expect("indexes fit in usize")
    }
}

#[test]
fn number_columns_sort_text_that_is_not_a_number_after_the_numbers() {
    let values: Vec<String> = (0..24)
        .map(|index| SEATS[index % SEATS.len()].to_string())
        .collect();
    let rows = seat_rows(&values);
    let columns = seat_columns();

    let ascending =
        sort_data_table_rows(&rows, &columns, &[DataTableSort::ascending("seats")], false);
    let descending = sort_data_table_rows(
        &rows,
        &columns,
        &[DataTableSort::descending("seats")],
        false,
    );

    assert_eq!(ascending, expected_order(&values, false));
    assert_eq!(descending, expected_order(&values, true));
    assert_eq!(rows[ascending[0]].text("seats"), "-7.5");
    assert_eq!(rows[descending[0]].text("seats"), "1,200");
}

#[test]
fn mixed_number_columns_never_break_the_total_order() {
    let mut random = Lcg(0x5eed);
    let columns = seat_columns();

    // Large shuffled tables exercise the sort paths that check the comparator for a total order.
    for length in [21, 24, 33, 64, 257, 1000] {
        for _ in 0..8 {
            let values: Vec<String> = (0..length)
                .map(|_| SEATS[random.next_index(SEATS.len())].to_string())
                .collect();
            let rows = seat_rows(&values);

            for descending in [false, true] {
                let sort = if descending {
                    DataTableSort::descending("seats")
                } else {
                    DataTableSort::ascending("seats")
                };

                assert_eq!(
                    sort_data_table_rows(&rows, &columns, &[sort], false),
                    expected_order(&values, descending),
                    "{length} rows, descending: {descending}"
                );
            }
        }
    }
}

#[test]
fn ties_in_a_number_column_fall_through_to_the_next_criterion() {
    let values: Vec<String> = ["N/A", "3", "—", "3", "N/A"]
        .into_iter()
        .map(str::to_string)
        .collect();
    let rows: Vec<DataTableRow> = seat_rows(&values)
        .into_iter()
        .zip(["e", "d", "c", "b", "a"])
        .map(|(row, name)| row.cell("name", name))
        .collect();
    let order = sort_data_table_rows(
        &rows,
        &seat_columns(),
        &[
            DataTableSort::ascending("seats"),
            DataTableSort::ascending("name"),
        ],
        false,
    );

    // The two 3s by name, then the values that are not numbers by name.
    assert_eq!(order, [3, 1, 4, 2, 0]);
}

#[test]
fn negative_zero_ties_with_zero_like_javascript() {
    let values: Vec<String> = ["0", "-0", "0"].into_iter().map(str::to_string).collect();
    let rows = seat_rows(&values);

    assert_eq!(
        sort_data_table_rows(
            &rows,
            &seat_columns(),
            &[DataTableSort::descending("seats")],
            false
        ),
        [0, 1, 2]
    );
}

fn mixed_seat_values() -> Vec<String> {
    (0..30)
        .map(|index| SEATS[index % SEATS.len()].to_string())
        .collect()
}

#[component]
fn MixedSeatsTable() -> Element {
    rsx! {
        DataTable {
            columns: seat_columns(),
            rows: seat_rows(&mixed_seat_values()),
            default_sort: DataTableSort::descending("seats"),
        }
    }
}

#[test]
fn data_tables_render_mixed_number_columns() {
    let html = dioxus_ssr::render_element(rsx! { MixedSeatsTable {} });
    let rendered: Vec<&str> = html
        .split(r#"data-value="row-"#)
        .skip(1)
        .filter_map(|rest| rest.split('"').next())
        .collect();
    let expected: Vec<String> = expected_order(&mixed_seat_values(), true)
        .into_iter()
        .map(|index| index.to_string())
        .collect();

    // Descending puts 1,200 first and keeps text that is not a number after every number.
    assert_eq!(rendered, expected);
}

#[test]
fn virtual_list_windows_saturate_an_extreme_overscan() {
    let window = virtual_list_window(0.0, 200.0, 10, 40.0, usize::MAX, None);
    assert_eq!((window.start_index, window.end_index), (0, 9));
    assert_eq!(window.indexes, (0..10).collect::<Vec<_>>());

    let window = virtual_list_window(4000.0, 200.0, 1000, 40.0, usize::MAX, Some(500));
    assert_eq!((window.start_index, window.end_index), (0, 999));
    assert_eq!(window.indexes.len(), 1000);

    let window = virtual_list_window(400.0, 200.0, 1000, 40.0, usize::MAX - 1, None);
    assert_eq!((window.start_index, window.end_index), (0, 999));
}

#[component]
fn OverscannedList() -> Element {
    rsx! {
        VirtualList {
            aria_label: "Rows",
            item_count: 3,
            overscan: usize::MAX,
            viewport_height: 200.0,
            render_item: move |index: usize| rsx! { "Row {index}" },
        }
    }
}

#[test]
fn virtual_lists_render_with_an_extreme_overscan() {
    let html = dioxus_ssr::render_element(rsx! { OverscannedList {} });

    for index in 0..3 {
        assert!(html.contains(&format!(r#"data-ui-virtual-list-index="{index}""#)));
    }
}
