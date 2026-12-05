//! Dashboard presentation stays independent of heading semantics and record sorting.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{attribute, opening_tags, render};

#[test]
fn compact_section_heading_keeps_its_semantic_level() {
    let html = render(rsx! {
        SectionHeader { size: SectionHeaderSize::Sm, heading_level: 4, title: rsx! { "Revenue" } }
    });
    let headers = opening_tags(&html, "header");
    assert_eq!(
        attribute(&headers[0], "class").as_deref(),
        Some("ui-section-header ui-section-header--sm")
    );
    assert_eq!(opening_tags(&html, "h4").len(), 1);
    assert_eq!(
        opening_tags(&html, "h2"),
        Vec::<Vec<(String, String)>>::new()
    );
}

#[test]
fn numeric_presentation_does_not_enable_or_change_sorting() {
    let numeric = DataTableColumn::new("amount", "Amount").numeric(true);
    assert!(numeric.is_numeric());
    assert!(!numeric.sortable);
    assert_eq!(numeric.sort, None);

    let textual = DataTableColumn::new("code", "Code")
        .sortable(DataTableSortType::Number)
        .numeric(false);
    assert!(!textual.is_numeric());
    assert!(textual.sortable);
    assert_eq!(textual.sort, Some(DataTableSortType::Number));

    let html = render(rsx! {
        DataTable {
            columns: vec![numeric, textual],
            rows: vec![DataTableRow::new("first").cell("amount", 20).cell("code", 12)],
        }
    });
    let headers = opening_tags(&html, "th");
    let cells = opening_tags(&html, "td");
    assert_eq!(
        attribute(&headers[0], "data-numeric").as_deref(),
        Some("true")
    );
    assert_eq!(
        attribute(&cells[0], "data-numeric").as_deref(),
        Some("true")
    );
    assert_eq!(
        attribute(&headers[1], "data-numeric").as_deref(),
        Some("false")
    );
    assert_eq!(
        attribute(&cells[1], "data-numeric").as_deref(),
        Some("false")
    );
    assert_eq!(
        attribute(&headers[1], "data-ui-datatable-sort-type").as_deref(),
        Some("number")
    );
    assert_eq!(opening_tags(&html, "button").len(), 1);
}

#[test]
fn numeric_sort_keeps_its_default_presentation() {
    assert!(
        DataTableColumn::new("amount", "Amount")
            .sortable(DataTableSortType::Number)
            .is_numeric()
    );
    assert!(!DataTableColumn::new("name", "Name").is_numeric());
}
