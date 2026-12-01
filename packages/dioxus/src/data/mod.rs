//! Data and records: `Stat` and its parts, `Meter`, `Rating`, `Timeline`, `Timer`,
//! `Descriptions` and its parts, `DataTable`, `Table`, `Tree`, `TreeGrid`, `VirtualList`,
//! `ReorderableList`, `ChangeSummary`, `FilterBar`, `ThemeBuilder`, `WorldMap`, and the AI
//! surfaces `ApprovalCard`, `PromptComposer`, `SourceCitation`, `StreamMessage`, and
//! `ToolActivity`.

mod display;
mod stat;
mod table;

pub use display::*;
pub use stat::*;
pub use table::*;

use dioxus::core::{DynamicNode, TemplateNode};
use dioxus::prelude::*;

/// Whether an element renders anything, so a default can stand in for missing children.
pub(crate) fn has_content(element: &Element) -> bool {
    let Ok(node) = element else {
        return false;
    };

    let only_placeholders = node
        .template
        .roots
        .iter()
        .all(|root| matches!(root, TemplateNode::Dynamic { .. }))
        && node
            .dynamic_nodes
            .iter()
            .all(|dynamic| matches!(dynamic, DynamicNode::Placeholder(_)));

    !only_placeholders
}
