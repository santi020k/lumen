//! `Table` and `DataTable` layouts, sticky headers, scroll cues, record slots, secondary columns,
//! and the loading and empty states.
//!
//! The markup cases match lumen-react's `renderToStaticMarkup` output exactly (see
//! `tests/support/mod.rs` for the normalization rules). They live here instead of the generated
//! fixtures because the fixture JSON cannot carry a spelling directive for the ARIA role names.

// cspell:words columnheader rowgroup labelledby

mod support;

use std::cell::Cell;

use dioxus::core::Mutation;
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;
use support::{Token, attribute, normalize_generated_ids, opening_tags, render, tokenize};

/// The decorative `move-horizontal` artwork every scroll cue starts with.
const CUE_ICON: &str = r#"<svg aria-hidden="true" class="ui-icon__svg lucide-move-horizontal" fill="none" focusable="false" height="1em" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="m18 8 4 4-4 4"></path><path d="M2 12h20"></path><path d="m6 8-4 4 4 4"></path></svg>"#;

/// lumen-react markup for `Table` with `scrollCue`, before any measurement.
const REACT_TABLE_SCROLL_CUE: &str = r#"<div class="ui-table-scroll" data-ui-scroll-cue="" data-ui-owner="react"><div class="ui-scroll-cue" data-scroll-cue-message="" data-slot="scroll-cue" hidden="" id="_R_0_">{icon}<span>Scroll horizontally to compare</span></div><div aria-label="Table" data-scroll-cue-viewport="" role="region" tabindex="0" class="ui-table-wrap" data-slot="table"><table><tbody><tr><td>Cell</td></tr></tbody></table></div></div>"#;

/// lumen-react markup for a condensed `Table` with a sticky header, a labelled scroll cue, and
/// `aria-labelledby`.
const REACT_TABLE_CONDENSED_CUE: &str = r#"<div class="ui-table-scroll" data-ui-scroll-cue="" data-ui-owner="react"><div class="ui-scroll-cue" data-scroll-cue-message="" data-slot="scroll-cue" hidden="" id="_R_0_">{icon}<span>Swipe to compare</span></div><div aria-labelledby="plans" data-scroll-cue-viewport="" role="region" tabindex="0" class="ui-table-wrap ui-table-wrap--condensed ui-table-wrap--sticky-header" data-slot="table"><table><tbody><tr><td>Cell</td></tr></tbody></table></div></div>"#;

/// lumen-react markup for a records `Table`: the scroll cue does not apply, and the sticky header
/// makes the frame a focusable, named region.
const REACT_TABLE_RECORDS_CUE: &str = r#"<div aria-label="Table" role="region" tabindex="0" class="ui-table-wrap ui-table-wrap--records ui-table-wrap--sticky-column ui-table-wrap--sticky-header" data-slot="table"><table><tbody><tr><td>Cell</td></tr></tbody></table></div>"#;

/// lumen-react markup for a condensed `DataTable` with a sticky header (so a focusable, named
/// region), a default title column, two secondary columns folded under it (skipping an empty
/// value), and a trailing column.
const REACT_DATA_TABLE_SLOTS: &str = r#"<div class="ui-data-table ui-table-wrap--condensed ui-table-wrap--sticky-header" data-ui-datatable="true" data-ui-datatable-sort-mode="client" aria-label="Table" role="region" tabindex="0"><span class="ui-sr-only" role="status"></span><table role="table"><thead role="rowgroup"><tr role="row"><th class="ui-table__cell--title" data-ui-datatable-sort-bound="true" role="columnheader" scope="col" data-numeric="false">Name</th><th class="ui-table__cell--secondary" data-ui-datatable-sort-bound="true" role="columnheader" scope="col" data-numeric="false">Email</th><th class="ui-table__cell--secondary" data-ui-datatable-sort-bound="true" role="columnheader" scope="col" data-numeric="false">Plan</th><th aria-sort="none" data-ui-datatable-sort-bound="true" data-ui-datatable-sort-type="number" data-ui-datatable-sortable="true" role="columnheader" scope="col" data-numeric="true"><button class="ui-data-table__sort" data-ui-datatable-sort="true" type="button">Seats</button></th></tr></thead><tbody role="rowgroup"><tr data-ui-datatable-row="true" data-value="ada" role="row"><td class="ui-table__cell--title" data-sort-value="Ada" role="cell" data-numeric="false"><div class="ui-table__value">Ada</div><span class="ui-table__meta ui-table__narrow"><span>ada@example.com</span><span>Pro</span></span></td><td class="ui-table__cell--secondary" role="cell" data-numeric="false"><div class="ui-table__value">ada@example.com</div></td><td class="ui-table__cell--secondary" role="cell" data-numeric="false"><div class="ui-table__value">Pro</div></td><td class="ui-table__cell--trailing" role="cell" data-numeric="true"><div class="ui-table__value">12</div></td></tr><tr data-ui-datatable-row="true" data-value="grace" role="row"><td class="ui-table__cell--title" data-sort-value="Grace" role="cell" data-numeric="false"><div class="ui-table__value">Grace</div><span class="ui-table__meta ui-table__narrow"><span>Team</span></span></td><td class="ui-table__cell--secondary" role="cell" data-numeric="false"><div class="ui-table__value"></div></td><td class="ui-table__cell--secondary" role="cell" data-numeric="false"><div class="ui-table__value">Team</div></td><td class="ui-table__cell--trailing" role="cell" data-numeric="true"><div class="ui-table__value">3</div></td></tr></tbody></table></div>"#;

/// lumen-react markup for a loading `DataTable` without rows: the status text and placeholder rows
/// whose cells carry their column's classes.
const REACT_DATA_TABLE_LOADING: &str = r#"<div class="ui-data-table" data-ui-datatable="true" data-ui-datatable-sort-mode="client"><span class="ui-sr-only" role="status">Loading members</span><table role="table" aria-busy="true"><thead role="rowgroup"><tr role="row"><th class="ui-table__cell--title" data-ui-datatable-sort-bound="true" role="columnheader" scope="col" data-numeric="false">Name</th><th class="ui-table__cell--secondary" data-ui-datatable-sort-bound="true" role="columnheader" scope="col" data-numeric="false">Email</th></tr></thead><tbody aria-hidden="true" role="rowgroup"><tr class="ui-table__skeleton-row"><td class="ui-table__cell--title"><span class="ui-skeleton ui-skeleton--text"></span></td><td class="ui-table__cell--secondary"><span class="ui-skeleton ui-skeleton--text"></span></td></tr><tr class="ui-table__skeleton-row"><td class="ui-table__cell--title"><span class="ui-skeleton ui-skeleton--text"></span></td><td class="ui-table__cell--secondary"><span class="ui-skeleton ui-skeleton--text"></span></td></tr></tbody></table></div>"#;

/// lumen-react markup for a `DataTable` without rows and without loading: an empty status region
/// and the default empty row.
const REACT_DATA_TABLE_EMPTY: &str = r#"<div class="ui-data-table" data-ui-datatable="true" data-ui-datatable-sort-mode="client"><span class="ui-sr-only" role="status"></span><table role="table"><thead role="rowgroup"><tr role="row"><th class="ui-table__cell--title" data-ui-datatable-sort-bound="true" role="columnheader" scope="col" data-numeric="false">Name</th></tr></thead><tbody role="rowgroup"><tr role="row"><td class="ui-table__empty" colSpan="1" role="cell">No records</td></tr></tbody></table></div>"#;

fn tokens(html: &str) -> Vec<Token> {
    tokenize(&normalize_generated_ids(html))
}

fn assert_react(dioxus: &str, react: &str) {
    let react = react.replace("{icon}", CUE_ICON);

    assert_eq!(
        tokens(dioxus),
        tokens(&react),
        "\n dioxus: {dioxus}\n  react: {react}"
    );
}

fn cell_table() -> Element {
    rsx! {
        table { tbody { tr { td { "Cell" } } } }
    }
}

/// The class of every opening `tag`, in document order.
fn classes(html: &str, tag: &str) -> Vec<Option<String>> {
    opening_tags(html, tag)
        .iter()
        .map(|attributes| attribute(attributes, "class"))
        .collect()
}

#[test]
fn tables_with_scroll_cues_match_lumen_react() {
    let html = render(rsx! {
        Table { scroll_cue: true, {cell_table()} }
    });
    assert!(html.contains(r#"data-ui-owner="dioxus""#), "{html}");
    assert_react(&html, REACT_TABLE_SCROLL_CUE);
    assert_react(
        &render(rsx! {
            Table {
                aria_labelledby: "plans",
                layout: TableLayout::Condensed,
                scroll_cue: "Swipe to compare",
                sticky_header: true,
                {cell_table()}
            }
        }),
        REACT_TABLE_CONDENSED_CUE,
    );
    assert_react(
        &render(rsx! {
            Table {
                layout: TableLayout::Records,
                scroll_cue: true,
                sticky_first_column: true,
                sticky_header: true,
                {cell_table()}
            }
        }),
        REACT_TABLE_RECORDS_CUE,
    );
}

#[test]
fn scroll_cue_frames_keep_the_apps_own_names_roles_and_tab_order() {
    let html = render(rsx! {
        Table {
            aria_describedby: "plans-note",
            aria_label: "Plans",
            role: "group",
            scroll_cue: true,
            tabindex: "-1",
            {cell_table()}
        }
    });
    let viewport = opening_tags(&html, "div")
        .into_iter()
        .find(|attributes| attribute(attributes, "data-scroll-cue-viewport").is_some())
        .unwrap_or_default();

    assert_eq!(attribute(&viewport, "aria-label").as_deref(), Some("Plans"));
    assert_eq!(attribute(&viewport, "role").as_deref(), Some("group"));
    assert_eq!(attribute(&viewport, "tabindex").as_deref(), Some("-1"));
    // The cue starts hidden, so it does not describe the frame yet.
    assert_eq!(
        attribute(&viewport, "aria-describedby").as_deref(),
        Some("plans-note")
    );
    assert_eq!(html.matches("aria-label=").count(), 1, "{html}");
    assert_eq!(html.matches("role=").count(), 1, "{html}");
    // A sticky-header frame keeps them too.
    let sticky = render(rsx! {
        Table { aria_label: "Plans", role: "group", sticky_header: true, tabindex: "-1", {cell_table()} }
    });
    let frame = &opening_tags(&sticky, "div")[0];
    assert_eq!(attribute(frame, "aria-label").as_deref(), Some("Plans"));
    assert_eq!(attribute(frame, "role").as_deref(), Some("group"));
    assert_eq!(attribute(frame, "tabindex").as_deref(), Some("-1"));
    assert_eq!(sticky.matches("role=").count(), 1, "{sticky}");
    // An empty label turns the cue off.
    let plain = render(rsx! {
        Table { scroll_cue: "", {cell_table()} }
    });
    assert!(!plain.contains("ui-scroll-cue"), "{plain}");
    assert!(!render(rsx! { Table { {cell_table()} } }).contains("ui-table-wrap--sticky-header"));
}

fn member_columns() -> Vec<DataTableColumn> {
    vec![
        DataTableColumn::new("name", "Name"),
        DataTableColumn::new("email", "Email").secondary(),
        DataTableColumn::new("plan", "Plan").secondary(),
        DataTableColumn::new("seats", "Seats")
            .sortable(DataTableSortType::Number)
            .record(TableRecordSlot::Trailing),
    ]
}

fn member_rows() -> Vec<DataTableRow> {
    vec![
        DataTableRow::new("ada")
            .cell("name", "Ada")
            .cell("email", "ada@example.com")
            .cell("plan", "Pro")
            .cell("seats", 12),
        // No email: the folded line skips the empty value.
        DataTableRow::new("grace")
            .cell("name", "Grace")
            .cell("plan", "Team")
            .cell("seats", 3),
    ]
}

#[test]
fn data_tables_with_record_slots_and_states_match_lumen_react() {
    assert_react(
        &render(rsx! {
            DataTable {
                columns: member_columns(),
                layout: TableLayout::Condensed,
                rows: member_rows(),
                sticky_header: true,
            }
        }),
        REACT_DATA_TABLE_SLOTS,
    );

    let mut columns = member_columns();
    columns.truncate(2);
    assert_react(
        &render(rsx! {
            DataTable {
                columns,
                loading: true,
                loading_label: "Loading members",
                loading_rows: 2,
                rows: Vec::new(),
            }
        }),
        REACT_DATA_TABLE_LOADING,
    );
    assert_react(
        &render(rsx! {
            DataTable { columns: vec![DataTableColumn::new("name", "Name")], rows: Vec::new() }
        }),
        REACT_DATA_TABLE_EMPTY,
    );
}

#[test]
fn loading_tables_keep_their_rows_and_placeholders_are_never_records() {
    let loading = render(rsx! {
        DataTable { columns: member_columns(), loading: true, rows: member_rows(), selectable: true }
    });

    assert!(loading.contains(r#"aria-busy="true""#), "{loading}");
    assert!(
        loading.contains(r#"<span class="ui-sr-only" role="status">Loading rows</span>"#),
        "{loading}"
    );
    assert!(!loading.contains("ui-table__skeleton-row"), "{loading}");
    assert_eq!(
        loading.matches(r#"data-ui-datatable-row="true""#).count(),
        2
    );

    let placeholders = render(rsx! {
        DataTable { columns: member_columns(), loading: true, rows: Vec::new(), selectable: true }
    });
    let rows = opening_tags(&placeholders, "tr");
    let checkboxes = opening_tags(&placeholders, "button")
        .into_iter()
        .filter(|attributes| attribute(attributes, "role").as_deref() == Some("checkbox"))
        .collect::<Vec<_>>();

    // A header row and three placeholder rows, none of them selectable records, in a body hidden
    // from assistive technology.
    assert_eq!(rows.len(), 4, "{placeholders}");
    assert!(rows[1..].iter().all(|row| {
        attribute(row, "aria-hidden").is_none() && attribute(row, "data-value").is_none()
    }));
    let bodies = opening_tags(&placeholders, "tbody");
    assert_eq!(bodies.len(), 1, "{placeholders}");
    assert_eq!(
        attribute(&bodies[0], "aria-hidden").as_deref(),
        Some("true")
    );
    let loaded = opening_tags(&loading, "tbody");
    assert_eq!(attribute(&loaded[0], "aria-hidden"), None);
    assert_eq!(checkboxes.len(), 1, "{placeholders}");
    assert_eq!(attribute(&checkboxes[0], "disabled").as_deref(), Some(""));
    // The selection column's placeholder cell comes first with the selection class, like
    // lumen-react, then each column's classes.
    let cells = classes(&placeholders, "td");
    assert_eq!(cells.len(), 15, "{placeholders}");
    assert_eq!(
        cells[..5],
        [
            Some("ui-data-table__selection".to_string()),
            Some("ui-table__cell--title".to_string()),
            Some("ui-table__cell--secondary".to_string()),
            Some("ui-table__cell--secondary".to_string()),
            Some("ui-table__cell--trailing".to_string()),
        ]
    );
}

/// Whether `html` starts with a `DataTable` root, and the tokens of the root's first child up to
/// its closing `span`.
fn first_child(html: &str) -> (bool, Vec<Token>) {
    let tokens = tokens(html);
    let root = matches!(
        tokens.first(),
        Some(Token::Open(name, attributes))
            if name == "div" && attribute(attributes, "data-ui-datatable").as_deref() == Some("true")
    );
    let child = tokens
        .into_iter()
        .skip(1)
        .take_while(|token| !matches!(token, Token::Close(name) if name == "span"))
        .collect();

    (root, child)
}

#[test]
fn every_data_table_starts_with_its_status_region() {
    let status = |text: &str| {
        let mut expected = vec![Token::Open(
            "span".to_string(),
            vec![
                ("class".to_string(), "ui-sr-only".to_string()),
                ("role".to_string(), "status".to_string()),
            ],
        )];

        if !text.is_empty() {
            expected.push(Token::Text(text.to_string()));
        }

        (true, expected)
    };

    assert_eq!(
        first_child(&render(rsx! {
            DataTable { columns: member_columns(), rows: member_rows() }
        })),
        status("")
    );
    // Without columns the authored children render, after the same region.
    assert_eq!(
        first_child(&render(rsx! {
            DataTable { {cell_table()} }
        })),
        status("")
    );
    assert_eq!(
        first_child(&render(rsx! {
            DataTable { loading: true, {cell_table()} }
        })),
        status("Loading rows")
    );
    assert_eq!(
        first_child(&render(rsx! {
            DataTable { columns: member_columns(), loading: true, loading_label: "Syncing", rows: member_rows() }
        })),
        status("Syncing")
    );
}

thread_local! {
    static LOADING: Cell<Option<Signal<bool>>> = const { Cell::new(None) };
}

/// A table whose `loading` the test turns on and off from outside.
#[component]
fn LoadingToggle() -> Element {
    let loading = use_signal(|| false);
    LOADING.with(|cell| cell.set(Some(loading)));

    rsx! {
        DataTable { columns: member_columns(), loading: loading(), rows: member_rows() }
    }
}

#[test]
fn the_status_region_stays_mounted_and_only_its_text_changes() {
    let mut dom = VirtualDom::new(LoadingToggle);
    dom.rebuild_in_place();

    let mut set_loading = |value: bool| {
        let Some(mut loading) = LOADING.with(Cell::get) else {
            panic!("LoadingToggle stores its signal on its first render");
        };

        dom.in_runtime(|| loading.set(value));
        let edits = dom.render_immediate_to_vec().edits;

        (edits, dioxus_ssr::render(&dom))
    };
    // Screen readers can miss a live region inserted with its text, so turning loading on or off
    // only rewrites the mounted region's text: no node is created, replaced, moved, or removed.
    let texts = |edits: &[Mutation]| {
        edits
            .iter()
            .filter_map(|edit| match edit {
                Mutation::SetText { value, .. } => Some(value.clone()),
                _ => None,
            })
            .collect::<Vec<_>>()
    };
    let changes_nodes = |edits: &[Mutation]| {
        edits.iter().any(|edit| {
            matches!(
                edit,
                Mutation::AppendChildren { .. }
                    | Mutation::CreatePlaceholder { .. }
                    | Mutation::CreateTextNode { .. }
                    | Mutation::InsertAfter { .. }
                    | Mutation::InsertBefore { .. }
                    | Mutation::LoadTemplate { .. }
                    | Mutation::Remove { .. }
                    | Mutation::ReplaceWith { .. }
            )
        })
    };

    let (on, loading) = set_loading(true);
    assert_eq!(texts(&on), ["Loading rows"], "{on:?}");
    assert!(!changes_nodes(&on), "{on:?}");
    assert_eq!(
        first_child(&loading).1.last(),
        Some(&Token::Text("Loading rows".to_string())),
        "{loading}"
    );

    let (off, idle) = set_loading(false);
    assert_eq!(texts(&off), [""], "{off:?}");
    assert!(!changes_nodes(&off), "{off:?}");
    assert_eq!(first_child(&idle).1.len(), 1, "{idle}");
}

#[test]
fn placeholder_row_counts_are_capped() {
    let count = |loading_rows: usize| {
        render(rsx! {
            DataTable {
                columns: vec![DataTableColumn::new("name", "Name")],
                loading: true,
                loading_rows,
                rows: Vec::new(),
            }
        })
        .matches("ui-table__skeleton-row")
        .count()
    };

    assert_eq!(count(0), 0);
    assert_eq!(count(3), 3);
    assert_eq!(count(usize::MAX), 100);
}

#[test]
fn empty_rows_span_the_selection_column_and_take_custom_content() {
    let html = render(rsx! {
        DataTable {
            columns: member_columns(),
            empty: rsx! { p { "Invite your team" } },
            rows: Vec::new(),
            selectable: true,
        }
    });
    let empty = opening_tags(&html, "td");

    assert_eq!(empty.len(), 1, "{html}");
    assert_eq!(attribute(&empty[0], "colspan").as_deref(), Some("5"));
    assert_eq!(
        attribute(&empty[0], "class").as_deref(),
        Some("ui-table__empty")
    );
    assert!(html.contains("<p>Invite your team</p>"), "{html}");
    assert!(!html.contains("No records"), "{html}");
    assert!(!html.contains("aria-busy"), "{html}");

    // Duplicate row ids render no records, so the empty row stands in for them.
    let duplicates = render(rsx! {
        DataTable {
            columns: member_columns(),
            rows: vec![DataTableRow::new("x"), DataTableRow::new("x")],
        }
    });
    assert!(duplicates.contains("No records"), "{duplicates}");
}

#[test]
fn wide_is_an_alias_that_record_overrides_and_explicit_titles_win() {
    let html = render(rsx! {
        DataTable {
            columns: vec![
                DataTableColumn::new("notes", "Notes").wide(),
                DataTableColumn::new("name", "Name"),
                DataTableColumn::new("team", "Team").wide().record(TableRecordSlot::Meta),
            ],
            rows: vec![DataTableRow::new("ada").cell("notes", "Hi").cell("name", "Ada").cell("team", "Core")],
        }
    });

    assert_eq!(
        classes(&html, "th"),
        [None, Some("ui-table__cell--title".to_string()), None]
    );
    assert_eq!(
        classes(&html, "td"),
        [
            Some("ui-table__cell--wide".to_string()),
            Some("ui-table__cell--title".to_string()),
            Some("ui-table__cell--meta".to_string()),
        ]
    );

    let titled = render(rsx! {
        DataTable {
            columns: vec![
                DataTableColumn::new("name", "Name"),
                DataTableColumn::new("team", "Team").record(TableRecordSlot::Title),
            ],
            rows: vec![DataTableRow::new("ada").cell("name", "Ada").cell("team", "Core")],
        }
    });
    assert_eq!(
        classes(&titled, "td"),
        [None, Some("ui-table__cell--title".to_string())]
    );
}

/// Render callbacks need a component scope, so the table renders inside one.
#[component]
fn RenderedFolds() -> Element {
    rsx! {
        DataTable {
            columns: vec![
                DataTableColumn::new("name", "Name"),
                DataTableColumn::new("status", "Status")
                    .secondary()
                    .with_render(Callback::new(|(cell, _): (DataTableCell, DataTableRow)| rsx! {
                        Badge { variant: BadgeVariant::Success, "{cell.text}" }
                    })),
                DataTableColumn::new("hidden", "Hidden")
                    .secondary()
                    .with_render(Callback::new(|_: (DataTableCell, DataTableRow)| rsx! {})),
                // A secondary title never repeats itself.
                DataTableColumn::new("team", "Team").secondary().record(TableRecordSlot::Title),
            ],
            rows: vec![DataTableRow::new("ada").cell("name", "Ada").cell("status", "Active").cell("team", "Core")],
        }
    }
}

#[test]
fn folded_values_use_rendered_content_and_skip_empty_renders() {
    let html = render(rsx! { RenderedFolds {} });
    let fold = r#"<span class="ui-table__meta ui-table__narrow"><span><span class="ui-badge ui-badge--success" data-variant="success">Active</span></span></span>"#;

    assert_eq!(html.matches("ui-table__meta").count(), 1, "{html}");
    assert!(
        tokens(&html)
            .windows(tokens(fold).len())
            .any(|window| window == tokens(fold).as_slice()),
        "{html}"
    );
    assert!(!html.contains("<span>Core</span>"), "{html}");

    // Without secondary values to repeat, the title cell has no folded line.
    let none = render(rsx! {
        DataTable {
            columns: vec![DataTableColumn::new("name", "Name"), DataTableColumn::new("email", "Email").secondary()],
            rows: vec![DataTableRow::new("ada").cell("name", "Ada")],
        }
    });
    assert!(!none.contains("ui-table__meta"), "{none}");
}

#[component]
fn ViewTables(density: DataTableDensity) -> Element {
    let state = DataTableViewState {
        density,
        ..DataTableViewState::default()
    };

    rsx! {
        DataTableView {
            columns: vec![DataTableViewColumn::new("name", "Name")],
            default_state: state,
            label: "Members",
            render: move |_view: DataTableViewResult| rsx! {
                Table { {cell_table()} }
                DataTable { columns: vec![DataTableColumn::new("name", "Name")], sticky_header: false, rows: Vec::new() }
            },
            rows: vec![DataTableRow::new("ada").cell("name", "Ada")],
        }
    }
}

#[test]
fn views_stick_their_table_headers_and_mark_compact_density() {
    let compact = render(rsx! { ViewTables { density: DataTableDensity::Compact } });
    let sections = opening_tags(&compact, "section");

    assert_eq!(
        attribute(&sections[0], "data-ui-density").as_deref(),
        Some("compact")
    );
    assert!(
        compact.contains(r#"class="ui-table-wrap ui-table-wrap--sticky-header""#),
        "{compact}"
    );
    // An explicit `sticky_header: false` still wins inside the view.
    assert!(compact.contains(r#"class="ui-data-table""#), "{compact}");
    // The view announces empty results, so its empty DataTable renders no empty row of its own.
    assert!(!compact.contains("ui-table__empty"), "{compact}");

    let comfortable = render(rsx! { ViewTables { density: DataTableDensity::Comfortable } });
    assert_eq!(
        attribute(&opening_tags(&comfortable, "section")[0], "data-ui-density"),
        None
    );
}

#[test]
fn sticky_headers_make_focusable_named_regions() {
    let frame = |html: &str| opening_tags(html, "div")[0].clone();
    let table = frame(&render(rsx! {
        Table { sticky_header: true, {cell_table()} }
    }));
    let labelled = frame(&render(rsx! {
        Table { aria_labelledby: "plans", sticky_header: true, {cell_table()} }
    }));
    let data = frame(&render(rsx! {
        DataTable { columns: member_columns(), rows: member_rows(), sticky_header: true }
    }));
    let named_data = frame(&render(rsx! {
        DataTable { aria_label: "Members", columns: member_columns(), rows: member_rows(), sticky_header: true }
    }));
    let plain = frame(&render(rsx! {
        DataTable { columns: member_columns(), rows: member_rows() }
    }));

    for attributes in [&table, &data] {
        assert_eq!(attribute(attributes, "role").as_deref(), Some("region"));
        assert_eq!(attribute(attributes, "tabindex").as_deref(), Some("0"));
        assert_eq!(
            attribute(attributes, "aria-label").as_deref(),
            Some("Table")
        );
    }
    assert_eq!(attribute(&labelled, "aria-label"), None);
    assert_eq!(attribute(&labelled, "role").as_deref(), Some("region"));
    assert_eq!(
        attribute(&named_data, "aria-label").as_deref(),
        Some("Members")
    );
    assert_eq!(attribute(&plain, "role"), None);
    assert_eq!(attribute(&plain, "tabindex"), None);
}

#[test]
fn secondary_columns_stay_visible_without_a_title_and_only_the_first_title_counts() {
    let untitled = render(rsx! {
        DataTable {
            columns: vec![
                DataTableColumn::new("email", "Email").secondary(),
                DataTableColumn::new("plan", "Plan").secondary(),
            ],
            rows: member_rows(),
        }
    });
    let loading = render(rsx! {
        DataTable {
            columns: vec![DataTableColumn::new("email", "Email").secondary()],
            loading: true,
            rows: Vec::new(),
        }
    });

    assert!(
        !untitled.contains("ui-table__cell--secondary"),
        "{untitled}"
    );
    assert!(!untitled.contains("ui-table__narrow"), "{untitled}");
    assert!(!loading.contains("ui-table__cell--secondary"), "{loading}");

    let duplicated = render(rsx! {
        DataTable {
            columns: vec![
                DataTableColumn::new("name", "Name").record(TableRecordSlot::Title),
                DataTableColumn::new("plan", "Plan").secondary().record(TableRecordSlot::Title),
            ],
            rows: member_rows(),
        }
    });

    assert_eq!(
        classes(&duplicated, "th"),
        [
            Some("ui-table__cell--title".to_string()),
            Some("ui-table__cell--secondary".to_string()),
        ]
    );
    assert_eq!(
        duplicated.matches("ui-table__narrow").count(),
        2,
        "{duplicated}"
    );
}

/// Render callbacks need a component scope, so the table renders inside one.
#[component]
fn ExpandableTable(columns: Vec<DataTableColumn>) -> Element {
    rsx! {
        DataTable {
            columns,
            default_expanded_row_ids: vec!["ada".to_string()],
            render_details: move |row: DataTableRow| rsx! { p { "{row.text(\"name\")} details" } },
            rows: member_rows(),
        }
    }
}

/// Whether each cell of the first record holds the expand toggle.
fn toggles(html: &str) -> Vec<bool> {
    let record = html
        .split(r#"data-value="ada""#)
        .nth(1)
        .and_then(|rest| rest.split("</tr>").next())
        .unwrap_or_default();

    record
        .split("<td")
        .skip(1)
        .map(|cell| cell.contains("ui-data-table__expand"))
        .collect()
}

#[test]
fn the_expand_toggle_never_sits_in_a_hidden_secondary_column() {
    let first_secondary = render(rsx! {
        ExpandableTable {
            columns: vec![
                DataTableColumn::new("email", "Email").secondary(),
                DataTableColumn::new("name", "Name"),
            ],
        }
    });
    let untitled = render(rsx! {
        ExpandableTable {
            columns: vec![
                DataTableColumn::new("email", "Email").secondary(),
                DataTableColumn::new("name", "Name").record(TableRecordSlot::Meta),
            ],
        }
    });
    let titled_first = render(rsx! {
        ExpandableTable { columns: member_columns() }
    });

    assert_eq!(
        toggles(&first_secondary),
        [false, true],
        "{first_secondary}"
    );
    assert_eq!(toggles(&untitled), [false, true], "{untitled}");
    assert_eq!(
        toggles(&titled_first),
        [true, false, false, false],
        "{titled_first}"
    );
}

#[component]
fn ViewWithNestedTables() -> Element {
    rsx! {
        DataTableView {
            columns: vec![DataTableViewColumn::new("name", "Name")],
            label: "Members",
            render: move |_view: DataTableViewResult| rsx! {
                DataTable {
                    columns: vec![
                        DataTableColumn::new("name", "Name")
                            .with_render(Callback::new(|_: (DataTableCell, DataTableRow)| rsx! {
                                Table { id: "cell-table", {cell_table()} }
                            })),
                    ],
                    default_expanded_row_ids: vec!["ada".to_string()],
                    id: "view-table",
                    render_details: move |_row: DataTableRow| rsx! {
                        Table { id: "details-table", {cell_table()} }
                        DataTable { columns: vec![DataTableColumn::new("note", "Note")], id: "details-data", rows: Vec::new() }
                    },
                    rows: vec![DataTableRow::new("ada").cell("name", "Ada")],
                }
                Table { id: "view-frame",
                    table { tbody { tr { td { Table { id: "frame-cell-table", {cell_table()} } } } } }
                }
            },
            rows: vec![DataTableRow::new("ada").cell("name", "Ada")],
        }
    }
}

#[test]
fn tables_nested_in_a_views_table_keep_their_own_defaults() {
    let html = render(rsx! { ViewWithNestedTables {} });
    let class_of = |id: &str| {
        opening_tags(&html, "div")
            .into_iter()
            .find(|attributes| attribute(attributes, "id").as_deref() == Some(id))
            .and_then(|attributes| attribute(&attributes, "class"))
            .unwrap_or_default()
    };

    assert!(
        class_of("view-table").contains("ui-table-wrap--sticky-header"),
        "{html}"
    );
    assert!(
        class_of("view-frame").contains("ui-table-wrap--sticky-header"),
        "{html}"
    );

    for id in [
        "cell-table",
        "details-table",
        "details-data",
        "frame-cell-table",
    ] {
        assert!(!class_of(id).is_empty(), "{id}: {html}");
        assert!(!class_of(id).contains("sticky-header"), "{id}: {html}");
    }

    // Outside a view, the nested DataTable renders its own empty row.
    assert!(html.contains("ui-table__empty"), "{html}");
}
