//! Markup parity with `@santi020k/lumen-react` for the data group. See `tests/support/mod.rs` for
//! the normalization rules. Cases whose markup intentionally differs from lumen-react are tested
//! directly in `tests/data_behavior.rs`.

mod support;

use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

const FIXTURES: &str = include_str!("fixtures/data.json");

#[test]
fn dioxus_markup_matches_lumen_react() {
    support::assert_group(FIXTURES, cases());
}

fn cases() -> Vec<(&'static str, Element)> {
    let mut cases = stat_cases();
    cases.extend(display_cases());
    cases.extend(structure_cases());
    cases.extend(dashboard_cases());
    cases.extend(ai_cases());
    cases.extend(ai_action_cases());
    cases.extend(data_table_cases());
    cases.extend(map_cases());
    cases
}

fn map_countries() -> Vec<WorldMapCountry> {
    let country = |id: &'static str, name: &'static str, label: [f64; 2], path: &'static str| {
        WorldMapCountry {
            id: id.into(),
            name: name.into(),
            path: path.into(),
            label_x: label[0],
            label_y: label[1],
            bounds: world_map_path_bounds(path).unwrap_or(WorldMapBounds::new(0.0, 0.0, 0.0, 0.0)),
        }
    };

    vec![
        country(
            "BR",
            "Brazil",
            [330.0, 250.0],
            "M300 220L360 220L360 290L300 290Z",
        ),
        country(
            "CO",
            "Colombia",
            [280.0, 200.0],
            "M270 190L295 190L295 215L270 215Z",
        ),
        country(
            "PE",
            "Peru",
            [270.0, 240.0],
            "M260 225L285 225L285 260L260 260Z",
        ),
    ]
}

fn map_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "virtual-list-children",
            rsx! { VirtualList { aria_label: "Logs", item_size: 32.0, div { "Line" } } },
        ),
        ("virtual-list-data", rsx! { DataVirtualList {} }),
        (
            "theme-builder",
            rsx! { ThemeBuilder { aria_label: "Theme", p { "Controls" } } },
        ),
        (
            "theme-builder-glass",
            rsx! { ThemeBuilder { glass: Glass::Strong, "Glass" } },
        ),
        (
            "world-map-assemble",
            rsx! {
                WorldMap {
                    entrance: WorldMapEntrance::Assemble,
                    countries: map_countries(),
                    highlighted_countries: vec!["CO".to_string()],
                    label: "Travel map",
                }
            },
        ),
        (
            "world-map-still",
            rsx! {
                WorldMap { animated: false, entrance: WorldMapEntrance::Assemble, countries: map_countries(), label: "Still map" }
            },
        ),
        (
            "world-map-dotted",
            rsx! {
                WorldMap {
                    countries: map_countries(),
                    default_selected_country: "co",
                    heading: "Coverage",
                    highlighted_countries: vec!["br".to_string(), "XX".to_string(), "CO".to_string()],
                    label: "Office map",
                    labels: vec![("BR".to_string(), "Brasil".to_string())],
                    markers: vec![WorldMapMarker {
                        id: "bog".into(),
                        label: "Bogota".into(),
                        latitude: 4.7,
                        longitude: -74.1,
                    }],
                }
            },
        ),
        (
            "world-map-routes",
            rsx! {
                WorldMap {
                    countries: map_countries(),
                    label: "Trip map",
                    markers: vec![WorldMapMarker {
                        id: "lis".into(),
                        label: "Lisbon".into(),
                        latitude: 38.72,
                        longitude: -9.14,
                    }],
                    routes: vec![
                        WorldMapRoute::new("co", "BR"),
                        WorldMapRoute::new((38.72, -9.14, "Lisbon"), "PE")
                            .with_label("Summer")
                            .with_status(WorldMapRouteStatus::Done),
                    ],
                }
            },
        ),
        (
            "world-map-solid",
            rsx! {
                WorldMap {
                    countries: map_countries(),
                    interactive: false,
                    label: "Static map",
                    variant: WorldMapVariant::Solid,
                    zoomable: false,
                }
            },
        ),
    ]
}

#[component]
fn DataVirtualList() -> Element {
    let items = ["a", "b", "c", "d", "e", "f", "g"];

    rsx! {
        VirtualList {
            aria_label: "Records",
            item_count: items.len(),
            item_key: move |index: usize| items[index].to_string(),
            item_size: 40.0,
            overscan: 2,
            render_item: move |index: usize| rsx! { span { "{items[index]}" } },
        }
    }
}

fn table_columns() -> Vec<DataTableColumn> {
    vec![
        DataTableColumn::new("name", "Name").sortable_text(),
        DataTableColumn::new("role", "Role"),
        DataTableColumn::new("seats", "Seats")
            .sortable(DataTableSortType::Number)
            .wide(),
    ]
}

fn data_table_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "data-table-children",
            rsx! { DataTable { table { tbody { tr { td { "Static" } } } } } },
        ),
        (
            "data-table-saved-views",
            rsx! { SavedViews { disabled: false } },
        ),
        (
            "data-table-saved-views-disabled",
            rsx! { SavedViews { disabled: true } },
        ),
        (
            "data-table-sort-controls",
            rsx! { SortControls { empty: false } },
        ),
        (
            "data-table-sort-controls-empty",
            rsx! { SortControls { empty: true } },
        ),
    ]
}

#[component]
fn SavedViews(disabled: bool) -> Element {
    let state = DataTableViewState::default();

    if disabled {
        return rsx! {
            DataTableSavedViews {
                disabled: true,
                on_apply: move |_| {},
                on_save: move |_| {},
                reset_state: state.clone(),
                state,
                views: Vec::new(),
            }
        };
    }

    let view = |id: &str, label: &str| DataTableSavedView {
        id: id.to_string(),
        label: label.to_string(),
        state: DataTableViewState::default(),
    };

    rsx! {
        DataTableSavedViews {
            active_id: "mine",
            on_apply: move |_| {},
            on_remove: move |_| {},
            on_save: move |_| {},
            on_update: move |_| {},
            reset_state: state.clone(),
            state,
            views: vec![view("mine", "My records"), view("open", "Open")],
        }
    }
}

#[component]
fn SortControls(empty: bool) -> Element {
    if empty {
        return rsx! {
            DataTableSortControls {
                columns: table_columns(),
                disabled: true,
                label: "Order",
                on_sort_change: move |_| {},
                sort: None,
            }
        };
    }

    rsx! {
        DataTableSortControls {
            columns: table_columns(),
            on_sort_change: move |_| {},
            sort: DataTableSort::descending("seats"),
        }
    }
}

fn structure_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "table",
            rsx! { Table { table { tbody { tr { td { "Cell" } } } } } },
        ),
        (
            "table-records-sticky",
            rsx! { Table { glass: true, layout: TableLayout::Records, sticky_first_column: true, "Rows" } },
        ),
        (
            "tree",
            rsx! { Tree { aria_label: "Files", div { aria_level: "1", role: "treeitem", "src" } } },
        ),
        (
            "tree-grid",
            rsx! { TreeGrid { aria_label: "Packages", glass: Glass::Subtle, div { role: "row", "Row" } } },
        ),
    ]
}

fn dashboard_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "change-summary",
            rsx! {
                ChangeSummary {
                    items: vec![
                        ChangeSummaryItem::new("plan", "Plan", "Free", "Pro", true),
                        ChangeSummaryItem::new("billing", "Billing", "Monthly", "Monthly", false),
                    ],
                    summary: "1 of 2 fields changed",
                }
            },
        ),
        (
            "change-summary-labels",
            rsx! {
                ChangeSummary {
                    after_label: "Proposed",
                    before_label: "Current",
                    class: "extra",
                    items: vec![ChangeSummaryItem::new("seats", "Seats", "10", "20", true)],
                    label: "Review",
                }
            },
        ),
        (
            "filter-bar-plain",
            rsx! {
                FilterBar {
                    filters: vec![FilterBarFilter::new("status", "Status", "Open")],
                    result_label: "12 results",
                }
            },
        ),
        ("filter-bar-removable", rsx! { RemovableFilterBar {} }),
    ]
}

/// Event handlers need a Dioxus runtime, so cases with handlers render inside a component.
#[component]
fn RemovableFilterBar() -> Element {
    rsx! {
        FilterBar {
            filters: vec![
                FilterBarFilter::new("status", "Status", "Open"),
                FilterBarFilter::new("owner", "Owner", "Ada"),
            ],
            on_remove_filter: move |_: String| {},
            on_reset: move |()| {},
            pending: true,
            result_label: "Updating results",
            span { "Controls" }
        }
    }
}

fn ai_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "approval-card-approved",
            rsx! {
                ApprovalCard {
                    label: "Deploy to production",
                    request_id: "req-2",
                    status: ApprovalCardStatus::Approved,
                    status_label: "Approved by Ada",
                }
            },
        ),
        (
            "approval-card-pending",
            rsx! {
                ApprovalCard { label: "Delete 3 files", request_id: "req-1", status_label: "Waiting for a decision",
                    p { "The agent wants to remove generated files." }
                }
            },
        ),
        (
            "source-citation-safe",
            rsx! { SourceCitation { href: "https://example.com/report", label: "Annual report" } },
        ),
        (
            "source-citation-local",
            rsx! { SourceCitation { href: "/docs/guide", label: "Guide", " (p. 4)" } },
        ),
        (
            "source-citation-unsafe",
            rsx! { SourceCitation { href: "javascript:alert(1)", label: "Blocked" } },
        ),
        (
            "stream-message-streaming",
            rsx! {
                StreamMessage { status: StreamMessageStatus::Streaming, status_label: "Writing a reply",
                    p { "Here is the summary" }
                }
            },
        ),
        (
            "stream-message-complete",
            rsx! {
                StreamMessage {
                    label: "Lumen",
                    sources: rsx! { p { "Sources" } },
                    status: StreamMessageStatus::Complete,
                    status_label: "Done",
                    "Finished"
                }
            },
        ),
        (
            "tool-activity",
            rsx! {
                ToolActivity { label: "Search the web", status: ToolActivityStatus::Running, status_label: "Searching",
                    p { "3 sources found" }
                }
            },
        ),
        (
            "tool-activity-default",
            rsx! { ToolActivity { default_open: true, label: "Read file", status_label: "Queued" } },
        ),
        (
            "reasoning-complete",
            rsx! { Reasoning { class: "extra", label: "Thought for 12 seconds", "Checked the totals" } },
        ),
        (
            "reasoning-default-open",
            rsx! {
                Reasoning {
                    collapse_on_complete: false,
                    default_open: true,
                    label: "Thought for 3 seconds",
                    status: StreamMessageStatus::Complete,
                    p { "Compared both plans" }
                }
            },
        ),
        (
            "reasoning-streaming",
            rsx! {
                Reasoning { label: "Thinking…", status: StreamMessageStatus::Streaming,
                    p { "Comparing the two plans" }
                }
            },
        ),
    ]
}

fn ai_action_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "message-actions-disabled",
            rsx! {
                MessageActions {
                    copy_value: "Draft answer",
                    disabled: true,
                    feedback: Some(Some(MessageFeedback::Negative)),
                    message_id: "m3",
                    retry: true,
                }
            },
        ),
        (
            "message-actions-rated",
            rsx! {
                MessageActions {
                    copy_value: "The quarterly total is 4,200.",
                    default_feedback: MessageFeedback::Positive,
                    message_id: "m1",
                    retry: true,
                }
            },
        ),
        (
            "message-actions-unrated",
            rsx! {
                MessageActions {
                    class: "extra",
                    label: "Reply actions",
                    message_id: "m2",
                    negative_label: "Not helpful",
                    positive_label: "Helpful",
                    span { "Shared" }
                }
            },
        ),
        (
            "message-actions-without-id",
            rsx! { MessageActions { message_id: "", retry: true, show_feedback: false } },
        ),
        (
            "prompt-suggestions-disabled",
            rsx! {
                PromptSuggestions {
                    disabled: true,
                    label: "Try asking",
                    suggestions: vec![PromptSuggestion::new("Plan a trip")],
                    span { "More ideas" }
                }
            },
        ),
        (
            "prompt-suggestions-empty",
            rsx! { PromptSuggestions { suggestions: vec![PromptSuggestion::new("   ")] } },
        ),
        (
            "prompt-suggestions-target",
            rsx! {
                PromptSuggestions {
                    submit_on_select: true,
                    suggestions: vec![
                        PromptSuggestion::new("Summarize").with_value("Summarize this thread"),
                        PromptSuggestion::new(" Draft a reply ").with_value("  "),
                        PromptSuggestion::new(""),
                        PromptSuggestion::new("Summarize").with_value("Summarize this thread"),
                    ],
                    target: "composer",
                }
            },
        ),
    ]
}

fn stat_cases() -> Vec<(&'static str, Element)> {
    vec![
        (
            "stat-composed",
            rsx! {
                Stat { r#as: StatAs::Article, tone: StatTone::Success, variant: StatVariant::Accent,
                    StatIcon { "$" }
                    StatLabel { "Revenue" }
                    StatValue { "$12,400" }
                    StatTrend { tone: StatTrendTone::Success, "+8%" }
                    StatDescription { "Since last month" }
                }
            },
        ),
        (
            "stat-default",
            rsx! { Stat { label: "Users", value: "1,204" } },
        ),
        (
            "stat-group",
            rsx! {
                StatGroup { aria_label: "Usage", dividers: true,
                    Stat { label: "Seats", value: "12" }
                }
            },
        ),
        ("stat-group-plain", rsx! { StatGroup { "Stats" } }),
        ("stat-trend-default", rsx! { StatTrend { "0%" } }),
        (
            "meter-default",
            rsx! { Meter { aria_label: "Storage", max: 100.0, min: 0.0, value: 42.0 } },
        ),
        (
            "meter-segmented",
            rsx! { Meter { aria_label: "Seats", max: 5.0, min: 0.0, segments: 5, value: 3.0 } },
        ),
        (
            "meter-value-label",
            rsx! { Meter { max: 2000.0, min: 0.0, value: 1250.0, value_label: "{{value}} MB of {{max}} MB" } },
        ),
    ]
}

fn display_cases() -> Vec<(&'static str, Element)> {
    vec![
        ("rating-default", rsx! { Rating { value: 3.0 } }),
        (
            "rating-form",
            rsx! {
                Rating { aria_label: "Score", name: "score", star_label: "{{star}}/{{max}}", value: 0.0 }
            },
        ),
        (
            "rating-readonly",
            rsx! { Rating { class: "extra", max: 3, readonly: true, value: 2.0 } },
        ),
        (
            "timeline",
            rsx! {
                Timeline {
                    TimelineItem { dot: rsx! { "1" }, "Created" }
                    TimelineItem { class: "extra", "Shipped" }
                }
            },
        ),
        (
            "descriptions-items",
            rsx! {
                Descriptions {
                    columns: 2,
                    items: vec![DescriptionsItem::new("Plan", "Pro"), DescriptionsItem::new("Seats", "12")],
                }
            },
        ),
        (
            "description-parts",
            rsx! {
                Descriptions {
                    DescriptionItem { class: "extra",
                        DescriptionTerm { "Owner" }
                        DescriptionDetail { "Ada" }
                    }
                }
            },
        ),
    ]
}
