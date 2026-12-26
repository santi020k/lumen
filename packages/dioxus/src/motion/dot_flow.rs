//! `DotFlow`: where an amount comes from and where it goes, as one stream of dots.

use dioxus::prelude::*;

use super::DotTone;
use super::dot_canvas::{DotCanvas, use_dot_canvas};
use super::shared::{is_blank, js_number, js_round};
use crate::class::compose;
use crate::inputs::number_field_host::use_scripting;

/// More amounts than this on one side are left out.
const BAND_LIMIT: usize = 24;
const DOT_LIMIT: f64 = 3000.0;
/// Dots in the stream when no `unit` is given.
const AUTOMATIC_DOTS: f64 = 1600.0;

/// Whether an amount of a [`DotFlow`] has moved.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[non_exhaustive]
pub enum DotFlowStatus {
    /// The amount has moved, and its stream is settled.
    #[default]
    Settled,
    /// The amount is expected but hasn't moved, and its stream stays loose.
    Pending,
}

impl DotFlowStatus {
    /// The `data-status` value.
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Settled => "settled",
            Self::Pending => "pending",
        }
    }
}

/// One amount of a [`DotFlow`].
#[derive(Clone, Debug, PartialEq)]
pub struct DotFlowItem {
    /// Name of the amount.
    pub label: String,
    /// The amount. Zero, negative and non-finite amounts are left out.
    pub value: f64,
    /// Stable id. Defaults to the label.
    pub id: Option<String>,
    /// Whether the amount has moved.
    pub status: DotFlowStatus,
    /// The amount as text, such as `€1,200`. Defaults to the plain number.
    pub value_label: Option<String>,
}

impl DotFlowItem {
    /// A settled amount.
    pub fn new(label: impl Into<String>, value: f64) -> Self {
        Self {
            label: label.into(),
            value,
            id: None,
            status: DotFlowStatus::Settled,
            value_label: None,
        }
    }

    /// Sets the stable id.
    #[must_use]
    pub fn with_id(mut self, id: impl Into<String>) -> Self {
        self.id = Some(id.into());
        self
    }

    /// Sets whether the amount has moved.
    #[must_use]
    pub fn with_status(mut self, status: DotFlowStatus) -> Self {
        self.status = status;
        self
    }

    /// Sets the amount as text.
    #[must_use]
    pub fn with_value_label(mut self, value_label: impl Into<String>) -> Self {
        self.value_label = Some(value_label.into());
        self
    }
}

/// One listed amount, measured against the larger side.
#[derive(Clone, Debug, PartialEq)]
struct FlowBand {
    id: String,
    label: String,
    /// Share of the larger side, from 0 to 1.
    share: f64,
    status: DotFlowStatus,
    value: f64,
    value_label: String,
}

/// Both sides of a [`DotFlow`], like `createLumenDotFlowModel` in `lumen-core`.
#[derive(Clone, Debug, PartialEq)]
struct FlowModel {
    /// Dots in the stream when both sides are complete.
    dots: f64,
    sources: Vec<FlowBand>,
    targets: Vec<FlowBand>,
}

/// Drops amounts without a name or a positive value. Two amounts can share a name, so a repeated
/// id gets its position.
fn read_bands(items: &[DotFlowItem]) -> Vec<FlowBand> {
    let mut bands: Vec<FlowBand> = Vec::new();

    for (index, item) in items.iter().take(BAND_LIMIT).enumerate() {
        if is_blank(&item.label) || !item.value.is_finite() || item.value <= 0.0 {
            continue;
        }

        let filled = |text: &Option<String>| text.clone().filter(|text| !is_blank(text));
        let mut id = filled(&item.id).unwrap_or_else(|| item.label.clone());

        if bands.iter().any(|band| band.id == id) {
            id = format!("{id}-{index}");
        }

        bands.push(FlowBand {
            id,
            label: item.label.clone(),
            share: 0.0,
            status: item.status,
            value: item.value,
            value_label: filled(&item.value_label).unwrap_or_else(|| js_number(item.value)),
        });
    }

    bands
}

fn flow_model(from: &[DotFlowItem], to: &[DotFlowItem], unit: Option<f64>) -> FlowModel {
    let mut sources = read_bands(from);
    let mut targets = read_bands(to);
    let sum = |bands: &[FlowBand]| bands.iter().fold(0.0, |total, band| total + band.value);
    let total = f64::max(sum(&sources), sum(&targets));
    let requested = unit
        .filter(|unit| unit.is_finite() && *unit > 0.0)
        .unwrap_or(total / AUTOMATIC_DOTS);

    for band in sources.iter_mut().chain(&mut targets) {
        band.share = js_round(band.value / total * 1e6) / 1e6;
    }

    FlowModel {
        dots: if total > 0.0 {
            js_round(total / requested).clamp(1.0, DOT_LIMIT)
        } else {
            0.0
        },
        sources,
        targets,
    }
}

/// Props for [`DotFlow`].
#[derive(Props, Clone, PartialEq)]
pub struct DotFlowProps {
    /// Names the whole flow, such as "Budget for July".
    #[props(into)]
    pub label: String,
    /// Amounts that come in, up to 24.
    pub from: Vec<DotFlowItem>,
    /// Amounts that go out, up to 24.
    pub to: Vec<DotFlowItem>,
    /// Names the list of incoming amounts.
    #[props(default = "From".to_string(), into)]
    pub from_label: String,
    /// Names the list of outgoing amounts.
    #[props(default = "To".to_string(), into)]
    pub to_label: String,
    /// Shown under an amount that hasn't moved yet.
    #[props(default = "Pending".to_string(), into)]
    pub pending_label: String,
    /// Lets people choose a target to follow its stream.
    #[props(default = true)]
    pub interactive: bool,
    /// Value of one dot. Without it, the total decides.
    pub unit: Option<f64>,
    /// Color of the settled dots.
    #[props(default)]
    pub tone: DotTone,
    /// Extra classes appended after the Lumen class.
    #[props(into)]
    pub class: Option<String>,
    /// Any other `<div>` or global attribute.
    #[props(extends = GlobalAttributes, extends = div)]
    pub attributes: Vec<Attribute>,
}

/// Where an amount comes from and where it goes, as one stream of dots.
///
/// Both sides are lists of names and amounts, so the figures don't depend on the drawing. Choosing
/// a target needs the canvas, so Dioxus Native shows the targets as text.
#[component]
pub fn DotFlow(props: DotFlowProps) -> Element {
    let canvas = use_dot_canvas(Some(DotCanvas::Flow));
    let interactive = props.interactive && use_scripting() != Some(false);
    let model = flow_model(&props.from, &props.to, props.unit);
    let class = compose([Some("ui-dot-flow"), props.class.as_deref()]);

    rsx! {
        div {
            aria_label: props.label,
            class,
            "data-dot-count": js_number(model.dots),
            "data-slot": "dot-flow",
            "data-tone": props.tone.as_str(),
            "data-ui-dots-root": canvas,
            role: "group",
            ..props.attributes,
            ul {
                aria_label: props.from_label,
                class: "ui-dot-flow__sources",
                "data-slot": "dot-flow-sources",
                role: "list",
                {flow_bands(model.sources, false, &props.pending_label)}
            }
            div { aria_hidden: "true", class: "ui-dot-flow__plot", "data-slot": "dot-flow-plot" }
            ul {
                aria_label: props.to_label,
                class: "ui-dot-flow__targets",
                "data-slot": "dot-flow-targets",
                role: "list",
                {flow_bands(model.targets, interactive, &props.pending_label)}
            }
        }
    }
}

fn flow_bands(bands: Vec<FlowBand>, interactive: bool, pending_label: &str) -> Element {
    rsx! {
        for band in bands {
            li {
                key: "{band.id}",
                "data-share": js_number(band.share),
                "data-status": band.status.as_str(),
                style: "--ui-dot-flow-share: {js_number(band.share)}",
                if interactive {
                    button { aria_pressed: "false", class: "ui-dot-flow__item", r#type: "button",
                        {flow_text(&band, pending_label)}
                    }
                } else {
                    span { class: "ui-dot-flow__item", {flow_text(&band, pending_label)} }
                }
            }
        }
    }
}

fn flow_text(band: &FlowBand, pending_label: &str) -> Element {
    rsx! {
        span { class: "ui-dot-flow__label", "{band.label}" }
        span { class: "ui-dot-flow__value", "{band.value_label}" }
        if band.status == DotFlowStatus::Pending {
            span { class: "ui-dot-flow__status", "{pending_label}" }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{BAND_LIMIT, DotFlow, DotFlowItem, FlowModel, flow_model};
    use crate::inputs::number_field_host::set_scripting_for_tests;
    use dioxus::prelude::*;

    fn item(label: &str, value: f64) -> DotFlowItem {
        DotFlowItem::new(label, value)
    }

    #[test]
    fn shares_are_measured_against_the_larger_side() {
        let model = flow_model(
            &[item("Salary", 3000.0)],
            &[item("Rent", 1000.0), item("Food", 500.0)],
            None,
        );
        let shares: Vec<f64> = model
            .sources
            .iter()
            .chain(&model.targets)
            .map(|band| band.share)
            .collect();

        assert_eq!(shares, [1.0, 0.333_333, 0.166_667]);
    }

    #[test]
    fn a_unit_sets_the_dots_within_the_limits() {
        let dots = |unit| flow_model(&[item("In", 1000.0)], &[], unit).dots;
        let counts: Vec<f64> = [None, Some(10.0), Some(1e9), Some(0.001), Some(f64::NAN)]
            .into_iter()
            .map(dots)
            .collect();
        let empty = FlowModel {
            dots: 0.0,
            sources: Vec::new(),
            targets: Vec::new(),
        };

        assert_eq!(counts, [1600.0, 100.0, 1.0, 3000.0, 1600.0]);
        assert_eq!(flow_model(&[], &[], None), empty);
    }

    #[test]
    fn repeated_names_get_their_position_and_broken_amounts_are_dropped() {
        let model = flow_model(
            &[
                item("Salary", 10.0),
                item(" ", 5.0),
                item("Refund", 0.0),
                item("Loan", f64::INFINITY),
                item("Salary", 20.5).with_value_label("€20.50"),
                item("Gift", 1.0).with_id("gift"),
            ],
            &[],
            None,
        );
        let ids: Vec<&str> = model.sources.iter().map(|band| band.id.as_str()).collect();
        let values: Vec<&str> = model
            .sources
            .iter()
            .map(|band| band.value_label.as_str())
            .collect();

        assert_eq!(ids, ["Salary", "Salary-4", "gift"]);
        assert_eq!(values, ["10", "€20.50", "1"]);

        let many = vec![item("Same", 1.0); BAND_LIMIT + 6];
        assert_eq!(flow_model(&many, &[], None).sources.len(), BAND_LIMIT);
    }

    #[test]
    fn native_lists_the_targets_without_buttons() {
        let render = |scripting| {
            set_scripting_for_tests(scripting);
            let html = dioxus_ssr::render_element(rsx! {
                DotFlow { from: vec![item("In", 1.0)], label: "Budget", to: vec![item("Out", 1.0)] }
            });
            set_scripting_for_tests(None);
            html
        };

        assert!(render(None).contains("<button"));
        assert!(render(Some(true)).contains("<button"));
        assert!(!render(Some(false)).contains("<button"));
    }
}
