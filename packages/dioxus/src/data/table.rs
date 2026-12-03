//! `Table`: the styled wrapper for a semantic `<table>`.

use dioxus::prelude::*;

use crate::class::{Glass, compose};

/// How a [`Table`] or [`DataTable`](crate::DataTable) adapts to narrow widths.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum TableLayout {
    /// The table scrolls horizontally.
    #[default]
    Scroll,
    /// Rows stack into labelled records on narrow widths.
    Records,
}

/// Props for [`Table`].
#[derive(Props, Clone, PartialEq)]
pub struct TableProps {
    /// Narrow-width behavior.
    #[props(default)]
    pub layout: TableLayout,
    /// Keeps the first column visible while the table scrolls.
    #[props(default)]
    pub sticky_first_column: bool,
    /// Glass intensity.
    #[props(default, into)]
    pub glass: Glass,
    /// Extra classes appended after the Lumen classes.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
    /// A native `table` with `thead`, `tbody`, `tr`, `th`, and `td` children.
    pub children: Element,
}

/// Styles a semantic table for records and comparisons.
///
/// Compose it with native table elements; in records layout give each `td` a
/// `span { class: "ui-table__label", aria_hidden: "true" }` with its column name.
/// Mark matching numeric `th` and `td` children with `"data-numeric": "true"` for
/// logical end alignment and tabular figures without sorting.
#[component]
pub fn Table(props: TableProps) -> Element {
    let glass = props.glass.class("ui-table-wrap");
    let class = compose([
        Some("ui-table-wrap"),
        glass.as_deref(),
        (props.layout == TableLayout::Records).then_some("ui-table-wrap--records"),
        props
            .sticky_first_column
            .then_some("ui-table-wrap--sticky-column"),
        props.class.as_deref(),
    ]);

    rsx! {
        div { class, "data-slot": "table", ..props.attributes, {props.children} }
    }
}
