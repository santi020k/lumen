//! `DotChart`: one dot for each item, gathered by any of the items' fields.
// cspell:words figcaption

use std::collections::HashMap;
use std::fmt::{Display, Write as _};

use dioxus::prelude::*;

use super::DotTone;
use super::dot_canvas::{DotCanvas, use_dot_canvas};
use crate::charts::json_string;
use crate::class::compose;

/// More items than this are left out.
const ITEM_LIMIT: usize = 2000;

/// Styles before they repeat: filled, ring and neutral in the main tone, then in the second.
const STYLE_COUNT: usize = 6;

/// One item of a [`DotChart`]. Any of its fields can group or color the dots.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct DotChartItem {
    /// Names the item, for the tag under the pointer.
    pub label: Option<String>,
    /// Keeps the dot loose.
    pub pending: bool,
    /// Field names and values. The last value of a repeated name counts.
    pub fields: Vec<(String, String)>,
}

impl DotChartItem {
    /// An item without fields.
    pub fn new() -> Self {
        Self::default()
    }

    /// Adds a field, such as `("city", "Bogotá")` or `("year", 2026)`.
    #[must_use]
    pub fn with_field(mut self, name: impl Into<String>, value: impl Display) -> Self {
        self.fields.push((name.into(), value.to_string()));
        self
    }

    /// Names the item.
    #[must_use]
    pub fn with_label(mut self, label: impl Into<String>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// Sets whether the item is still on its way.
    #[must_use]
    pub fn with_pending(mut self, pending: bool) -> Self {
        self.pending = pending;
        self
    }

    /// The text of a field, or `None` when it is missing or empty. The canvas code can group by
    /// `label` and `pending` too, so they read as fields.
    fn field(&self, name: &str) -> Option<&str> {
        let value = match name {
            "label" => self.label.as_deref(),
            "pending" => Some(if self.pending { "true" } else { "false" }),
            _ => self
                .fields
                .iter()
                .rev()
                .find(|(field, _)| field == name)
                .map(|(_, value)| value.as_str()),
        };

        value.filter(|value| !value.is_empty())
    }
}

/// One field of every item, with repeated values stored once in the order they first appear.
struct Column<'a> {
    names: Vec<&'a str>,
    /// The value of each item, by position in `names`.
    of: Vec<usize>,
}

fn column<'a>(items: &'a [DotChartItem], field: &str, other_label: &'a str) -> Column<'a> {
    let mut positions = HashMap::new();
    let mut names = Vec::new();
    let of = items
        .iter()
        .map(|item| {
            let name = item.field(field).unwrap_or(other_label);

            *positions.entry(name).or_insert_with(|| {
                names.push(name);
                names.len() - 1
            })
        })
        .collect();

    Column { names, of }
}

/// The groups of a [`DotChart`] and how many items each holds, largest first. Groups of the same
/// size keep the order they first appear in, like `createLumenDotChartModel` in `lumen-core`.
fn chart_groups(
    items: &[DotChartItem],
    group_by: Option<&str>,
    other_label: &str,
    total_label: &str,
) -> Vec<(String, usize)> {
    let Some(group_by) = group_by else {
        return if items.is_empty() {
            Vec::new()
        } else {
            vec![(total_label.to_string(), items.len())]
        };
    };
    let column = column(items, group_by, other_label);
    let mut groups: Vec<(String, usize)> = column
        .names
        .iter()
        .map(|name| ((*name).to_string(), 0))
        .collect();

    for position in column.of {
        groups[position].1 += 1;
    }

    groups.sort_by_key(|(_, count)| std::cmp::Reverse(*count));
    groups
}

fn json_list(entries: impl Iterator<Item = String>) -> String {
    format!("[{}]", entries.collect::<Vec<_>>().join(","))
}

/// The items as they travel in the page, like `encodeLumenDotChartData` in `lumen-core`. Only the
/// named fields reach it.
fn encode_items(items: &[DotChartItem], fields: &[&str], other_label: &str) -> String {
    let mut json = format!("{{\"count\":{},\"fields\":{{", items.len());

    for (index, field) in fields.iter().enumerate() {
        let Column { names, of } = column(items, field, other_label);
        let _ = write!(
            json,
            "{}{}:{{\"names\":{},\"of\":{}}}",
            if index > 0 { "," } else { "" },
            json_string(field),
            json_list(names.into_iter().map(json_string)),
            json_list(of.into_iter().map(|position| position.to_string())),
        );
    }

    let pending = items
        .iter()
        .enumerate()
        .filter(|(_, item)| item.pending)
        .map(|(index, _)| index.to_string());
    let _ = write!(json, "}},\"pending\":{}", json_list(pending));

    if items.iter().any(|item| item.field("label").is_some()) {
        let labels = items
            .iter()
            .map(|item| json_string(item.label.as_deref().unwrap_or_default()));
        let _ = write!(json, ",\"labels\":{}", json_list(labels));
    }

    json.push('}');
    json
}

/// Props for [`DotChart`].
#[derive(Props, Clone, PartialEq)]
pub struct DotChartProps {
    /// Names the chart, such as "Replies by city".
    #[props(into)]
    pub label: String,
    /// One dot for each item, up to 2,000.
    pub data: Vec<DotChartItem>,
    /// Field that gathers the dots. Without it they form one group.
    #[props(into)]
    pub group_by: Option<String>,
    /// Field that picks each dot's color and shape.
    #[props(into)]
    pub color_by: Option<String>,
    /// Group for the items without the field.
    #[props(default = "Other".to_string(), into)]
    pub other_label: String,
    /// Explains the loose dots in the legend.
    #[props(default = "Pending".to_string(), into)]
    pub pending_label: String,
    /// Name of the single group.
    #[props(default = "Total".to_string(), into)]
    pub total_label: String,
    /// Main color of the dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<figure>` or global attribute.
    #[props(extends = GlobalAttributes, extends = figure)]
    pub attributes: Vec<Attribute>,
    /// Content after the legend, such as a `figcaption`.
    pub children: Element,
}

/// One dot for each item. A new `group_by` sends the same dots to their new groups.
///
/// The groups are a list of counts and names, so the numbers don't depend on the drawing. Without a
/// canvas, as on Dioxus Native, CSS draws a disc of dots over each count.
#[component]
pub fn DotChart(props: DotChartProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Chart));
    let items = &props.data[..props.data.len().min(ITEM_LIMIT)];
    let group_by = props.group_by.as_deref().filter(|field| !field.is_empty());
    let color_by = props.color_by.as_deref().filter(|field| !field.is_empty());
    let groups = chart_groups(items, group_by, &props.other_label, &props.total_label);
    let series: Vec<String> = color_by.map_or_else(Vec::new, |field| {
        let names = column(items, field, &props.other_label).names;

        names.into_iter().map(str::to_string).collect()
    });
    let has_pending = items.iter().any(|item| item.pending);
    let fields: Vec<&str> = group_by
        .into_iter()
        .chain(color_by.filter(|field| group_by != Some(*field)))
        .collect();
    let encoded = encode_items(items, &fields, &props.other_label);
    let class = compose([Some("ui-dot-chart"), props.class.as_deref()]);

    rsx! {
        figure {
            aria_label: props.label,
            class,
            "data-color-by": props.color_by,
            "data-group-by": props.group_by,
            "data-items": encoded,
            "data-other-label": props.other_label,
            "data-slot": "dot-chart",
            "data-tone": props.tone.as_str(),
            "data-total-label": props.total_label,
            "data-ui-dots-root": canvas,
            ..props.attributes,
            div { class: "ui-dot-chart__plot", "data-slot": "dot-chart-plot",
                ul { class: "ui-dot-chart__groups", "data-slot": "dot-chart-groups", role: "list",
                    for (name, count) in groups {
                        li {
                            key: "{name}",
                            "data-count": "{count}",
                            "data-group": "{name}",
                            style: "--ui-dot-chart-count: {count}",
                            strong { aria_hidden: "true", "{count}" }
                            " "
                            span { aria_hidden: "true", "{name}" }
                            span { class: "ui-sr-only", "{count} {name}" }
                        }
                    }
                }
                span {
                    aria_hidden: "true",
                    class: "ui-dot-chart__tag",
                    "data-slot": "dot-chart-tag",
                    hidden: true,
                }
            }
            if !series.is_empty() || has_pending {
                ul { class: "ui-dot-chart__legend", "data-slot": "dot-chart-legend", role: "list",
                    for (index, name) in series.iter().enumerate() {
                        li { key: "{name}", "data-style": "{index % STYLE_COUNT}", "{name}" }
                    }
                    if has_pending {
                        li { "data-style": "pending", "{props.pending_label}" }
                    }
                }
            }
            {props.children}
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{DotChartItem, chart_groups, column, encode_items};
    use serde_json::{Value, json};

    fn reply(city: &str, answer: &str) -> DotChartItem {
        DotChartItem::new()
            .with_field("city", city)
            .with_field("answer", answer)
    }

    fn replies() -> Vec<DotChartItem> {
        vec![
            reply("Bogotá", "yes"),
            reply("Lima", "no"),
            reply("Quito", "yes").with_pending(true),
            reply("Lima", ""),
            reply("", "no"),
        ]
    }

    #[test]
    fn groups_are_largest_first_and_keep_their_order_when_equal() {
        let items = replies();
        let groups = chart_groups(&items, Some("city"), "Other", "Total");
        let names: Vec<&str> = groups.iter().map(|(name, _)| name.as_str()).collect();

        assert_eq!(names, ["Lima", "Bogotá", "Quito", "Other"]);
        assert_eq!(groups[0].1, 2);
        assert_eq!(
            chart_groups(&items, None, "Other", "Total"),
            [("Total".to_string(), 5)]
        );
        assert_eq!(
            chart_groups(&[], None, "Other", "Total"),
            Vec::<(String, usize)>::new()
        );
        assert_eq!(
            chart_groups(&[], Some("city"), "Other", "Total"),
            Vec::<(String, usize)>::new()
        );
    }

    #[test]
    fn series_keep_the_order_they_first_appear_in() {
        assert_eq!(
            column(&replies(), "answer", "Other").names,
            ["yes", "no", "Other"]
        );
    }

    #[test]
    fn items_encode_as_the_json_the_canvas_code_reads() {
        assert_eq!(
            encode_items(&replies(), &["city", "answer"], "Other"),
            concat!(
                r#"{"count":5,"fields":{"#,
                r#""city":{"names":["Bogotá","Lima","Quito","Other"],"of":[0,1,2,1,3]},"#,
                r#""answer":{"names":["yes","no","Other"],"of":[0,1,0,2,1]}},"pending":[2]}"#
            )
        );
        assert_eq!(
            encode_items(&[], &[], "Other"),
            r#"{"count":0,"fields":{},"pending":[]}"#
        );
    }

    #[test]
    fn labels_travel_only_when_an_item_has_one() {
        let items = [
            DotChartItem::new().with_label("Ana \"A\"\n"),
            DotChartItem::new().with_label(""),
            DotChartItem::new(),
        ];
        let encoded: Value = serde_json::from_str(&encode_items(&items, &[], "Other")).unwrap();

        assert_eq!(encoded["labels"], json!(["Ana \"A\"\n", "", ""]));
        assert!(!encode_items(&items[1..], &[], "Other").contains("labels"));
    }

    #[test]
    fn the_last_value_of_a_field_counts_and_built_in_fields_can_group() {
        let item = DotChartItem::new()
            .with_field("year", 2025)
            .with_field("year", 2026)
            .with_label("Ana")
            .with_pending(true);

        assert_eq!(item.field("year"), Some("2026"));
        assert_eq!(item.field("label"), Some("Ana"));
        assert_eq!(item.field("pending"), Some("true"));
        assert_eq!(item.field("city"), None);
    }
}
