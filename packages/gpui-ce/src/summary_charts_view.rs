//! Summary chart elements, like Lumen's Astro summary charts: [`WaffleChart`], [`SlopeChart`],
//! [`DataLegend`], [`RadarChart`], [`Treemap`], [`ColorScale`], [`GaugeChart`], [`ProgressRing`]
//! and [`MetricComparisonCard`].
//!
//! `lumen-gpui` and `lumen-gpui-ce` keep this file identical. Each crate's `summary_charts.rs`
//! reads its theme into a `ChartInk`; everything else is shared.

use std::rc::Rc;

use gpui::prelude::FluentBuilder as _;
use gpui::{
    AnyElement, App, Bounds, Div, ElementId, FontWeight, Hsla, InteractiveElement as _,
    IntoElement, ParentElement, PathBuilder, Pixels, Point, RenderOnce, Rgba, Role, SharedString,
    Stateful, StatefulInteractiveElement as _, Styled as _, Window, canvas, div, fill, point, px,
    relative, size,
};
use lumen_gpui_theme::LumenColor;

use crate::summary_charts::chart_ink;
use crate::summary_charts_model::{
    Anchor, ChangeTone, Chart, ChartTone, GAUGE_START, GAUGE_SWEEP, LegendItem, LegendValue,
    MetricBetter, RING_START, RING_SWEEP, Radar, SlopeDatum, SummaryDatum, Tile, arc_band, as_f64,
    change_tone, circle, comparison_change, format_grouped, format_percent, format_plain,
    on_circle, radar, radar_center, radial, resolve_tone, scale_position, segment, signed, slope,
    treemap, waffle, whole,
};
use crate::{Stat, StatTrendTone};

const WAFFLE_CELL: f32 = 14.;
const WAFFLE_GAP: f32 = 3.;
const SLOPE_WIDTH: f32 = 280.;
const SLOPE_HEIGHT: f32 = 200.;
const SLOPE_GUTTER: f32 = 48.;
const SLOPE_INSET: f32 = 8.;
const RADAR_SIDE: f32 = 220.;
const TREEMAP_HEIGHT: f32 = 240.;
/// Width over height the treemap splits for; the plot's real width only stretches the tiles.
const TREEMAP_ASPECT: f64 = 1.6;
/// Width the treemap assumes when deciding which tiles have room for text.
const TREEMAP_TEXT_WIDTH: f64 = 400.;
/// Radial dials are drawn in a 108-unit view box, like the Astro SVG.
const DIAL_BOX: f64 = 108.;
const DIAL_RADIUS: f64 = 46.;
const DIAL_STROKE: f64 = 9.;
const GAUGE_WIDTH: f32 = 240.;
const RING_WIDTH: f32 = 144.;
const MISSING: &str = "—";

const DEFAULT_EMPTY: &str = "No chart data available.";
const DEFAULT_INVALID: &str = "Chart data is invalid. Check the supplied values.";
const DEFAULT_NOT_AVAILABLE: &str = "Not available";
const DEFAULT_LEGEND: &str = "Chart legend";

/// The colors and sizes the summary charts draw with, read from the installed theme.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(crate) struct ChartInk {
    pub ink: Hsla,
    pub ink_soft: Hsla,
    pub ink_muted: Hsla,
    pub surface: Hsla,
    pub surface_muted: Hsla,
    pub surface_strong: Hsla,
    pub line: Hsla,
    pub brand: Hsla,
    pub accent: Hsla,
    pub success: Hsla,
    pub warning: Hsla,
    pub danger: Hsla,
    /// The eight categorical series colors.
    pub series: [Hsla; 8],
    /// Base text size in pixels.
    pub text: f32,
    /// Control corner radius in pixels.
    pub radius: f32,
}

impl ChartInk {
    /// The color of `tone`.
    pub(crate) const fn tone(&self, tone: ChartTone) -> Hsla {
        match tone {
            ChartTone::Series1 => self.series[0],
            ChartTone::Series2 => self.series[1],
            ChartTone::Series3 => self.series[2],
            ChartTone::Series4 => self.series[3],
            ChartTone::Series5 => self.series[4],
            ChartTone::Series6 => self.series[5],
            ChartTone::Series7 => self.series[6],
            ChartTone::Series8 => self.series[7],
            ChartTone::Brand => self.brand,
            ChartTone::Accent => self.accent,
            ChartTone::Success => self.success,
            ChartTone::Warning => self.warning,
            ChartTone::Danger => self.danger,
            ChartTone::Neutral => self.ink_soft,
        }
    }
}

/// A token color as a GPUI color.
pub(crate) fn token(color: LumenColor) -> Hsla {
    Hsla::from(gpui::rgba(color.to_u32_rgba()))
}

/// `amount` of `a` mixed with the rest of `b`, like CSS `color-mix(in srgb, a amount, b)`.
fn mix(a: Hsla, b: Hsla, amount: f32) -> Hsla {
    let (a, b) = (Rgba::from(a), Rgba::from(b));
    let t = amount.clamp(0., 1.);
    let lerp = |x: f32, y: f32| x * t + y * (1. - t);
    Hsla::from(Rgba {
        r: lerp(a.r, b.r),
        g: lerp(a.g, b.g),
        b: lerp(a.b, b.b),
        a: lerp(a.a, b.a),
    })
}

fn faded(color: Hsla, alpha: f32) -> Hsla {
    Hsla {
        a: color.a * alpha,
        ..color
    }
}

#[allow(
    clippy::cast_possible_truncation,
    reason = "chart coordinates and shares fit in f32"
)]
fn single(value: f64) -> f32 {
    value as f32
}

type Format = Rc<dyn Fn(f64) -> SharedString>;

fn plain_format() -> Format {
    Rc::new(|value| format_plain(value).into())
}

fn grouped_format() -> Format {
    Rc::new(|value| format_grouped(value).into())
}

fn custom_format(format: impl Fn(f64) -> String + 'static) -> Format {
    Rc::new(move |value| format(value).into())
}

/// Text shown in place of a chart, and for missing values.
#[derive(Clone, Debug)]
struct Texts {
    empty: SharedString,
    invalid: SharedString,
    not_available: SharedString,
    legend: SharedString,
}

impl Texts {
    fn new(empty: &'static str, invalid: &'static str) -> Self {
        Self {
            empty: empty.into(),
            invalid: invalid.into(),
            not_available: DEFAULT_NOT_AVAILABLE.into(),
            legend: DEFAULT_LEGEND.into(),
        }
    }
}

impl Default for Texts {
    fn default() -> Self {
        Self::new(DEFAULT_EMPTY, DEFAULT_INVALID)
    }
}

/// Builder methods every summary figure shares.
macro_rules! figure_methods {
    ($name:ident) => {
        impl $name {
            /// The element id. Defaults to one built from the label; set it when two charts in the
            /// same parent share a label.
            #[must_use]
            pub fn id(mut self, id: impl Into<ElementId>) -> Self {
                self.id = Some(id.into());
                self
            }

            /// Supporting text under the title.
            #[must_use]
            pub fn description(mut self, description: impl Into<SharedString>) -> Self {
                self.description = Some(description.into());
                self
            }

            /// Text shown when there is nothing to draw.
            #[must_use]
            pub fn empty_label(mut self, text: impl Into<SharedString>) -> Self {
                self.texts.empty = text.into();
                self
            }

            /// Text shown when the data breaks the chart's contract.
            #[must_use]
            pub fn invalid_label(mut self, text: impl Into<SharedString>) -> Self {
                self.texts.invalid = text.into();
                self
            }
        }
    };
}

/// Builder methods for figures with a legend and missing values.
macro_rules! legend_methods {
    ($name:ident) => {
        impl $name {
            /// Shows the legend with visible labels and values. Defaults to true.
            #[must_use]
            pub const fn show_legend(mut self, show: bool) -> Self {
                self.show_legend = show;
                self
            }

            /// The legend's accessible name after the chart label. Defaults to `Chart legend`.
            #[must_use]
            pub fn legend_label(mut self, text: impl Into<SharedString>) -> Self {
                self.texts.legend = text.into();
                self
            }

            /// Text for a missing value. Defaults to `Not available`.
            #[must_use]
            pub fn not_available_label(mut self, text: impl Into<SharedString>) -> Self {
                self.texts.not_available = text.into();
                self
            }

            /// Formats each value. Defaults to the plain number, such as `48` or `0.5`.
            #[must_use]
            pub fn format_value(mut self, format: impl Fn(f64) -> String + 'static) -> Self {
                self.format = custom_format(format);
                self
            }
        }
    };
}

fn chart_id(kind: &str, label: &SharedString, id: Option<ElementId>) -> ElementId {
    id.unwrap_or_else(|| ElementId::from(SharedString::from(format!("lumen-{kind}-{label}"))))
}

/// A titled group named by `label`, like the Astro `figure` and `figcaption`.
fn figure(
    id: ElementId,
    label: &SharedString,
    description: Option<&SharedString>,
    ink: &ChartInk,
) -> Stateful<Div> {
    div()
        .id(id)
        .role(Role::Group)
        .aria_label(label.clone())
        .flex()
        .flex_col()
        .gap(px(12.))
        .min_w_0()
        .text_color(ink.ink)
        .text_size(px(ink.text))
        .child(
            div()
                .flex()
                .flex_col()
                .gap(px(4.))
                .child(div().font_weight(FontWeight::SEMIBOLD).child(label.clone()))
                .when_some(description.cloned(), |this, description| {
                    this.child(
                        div()
                            .text_size(px(ink.text - 2.))
                            .text_color(ink.ink_muted)
                            .child(description),
                    )
                }),
        )
}

/// The status message shown instead of a chart.
fn notice(text: SharedString, ink: &ChartInk) -> Stateful<Div> {
    div()
        .id("status")
        .role(Role::Status)
        .aria_label(text.clone())
        .p(px(16.))
        .border_1()
        .border_color(ink.line)
        .rounded(px(ink.radius))
        .flex()
        .justify_center()
        .text_size(px(ink.text - 2.))
        .text_color(ink.ink_muted)
        .child(text)
}

/// A legend row: `None` draws the outlined swatch of a remainder.
struct Entry {
    label: SharedString,
    value: SharedString,
    color: Option<Hsla>,
}

fn summary(entries: &[Entry]) -> String {
    entries
        .iter()
        .map(|entry| format!("{}: {}", entry.label, entry.value))
        .collect::<Vec<_>>()
        .join("; ")
}

fn swatch(color: Option<Hsla>, ink: &ChartInk) -> Div {
    let swatch = div().flex_none().size(px(12.)).rounded(px(3.));
    match color {
        Some(color) => swatch.bg(color),
        None => swatch
            .bg(ink.surface_muted)
            .border_1()
            .border_color(ink.line),
    }
}

fn legend(
    id: impl Into<ElementId>,
    label: SharedString,
    entries: Vec<Entry>,
    horizontal: bool,
    ink: &ChartInk,
) -> Stateful<Div> {
    let items = entries.into_iter().enumerate().map(|(index, entry)| {
        div()
            .id(("item", index))
            .role(Role::ListItem)
            .aria_label(format!("{}: {}", entry.label, entry.value))
            .flex()
            .items_center()
            .gap(px(8.))
            .min_w_0()
            .child(swatch(entry.color, ink))
            .child(
                div()
                    .min_w_0()
                    .when(!horizontal, |this| this.flex_1())
                    .text_color(ink.ink_soft)
                    .child(entry.label),
            )
            .child(
                div()
                    .flex_none()
                    .font_weight(FontWeight::SEMIBOLD)
                    .child(entry.value),
            )
    });
    let list = div()
        .id(id)
        .role(Role::List)
        .aria_label(label)
        .flex()
        .min_w_0()
        .text_size(px(ink.text - 2.))
        .text_color(ink.ink);
    if horizontal {
        list.flex_row().flex_wrap().gap(px(12.)).children(items)
    } else {
        list.flex_col().gap(px(6.)).children(items)
    }
}

fn frame(bounds: Bounds<Pixels>) -> (f64, f64, f64, f64) {
    (
        f64::from(f32::from(bounds.origin.x)),
        f64::from(f32::from(bounds.origin.y)),
        f64::from(f32::from(bounds.size.width)),
        f64::from(f32::from(bounds.size.height)),
    )
}

fn to_point((x, y): (f64, f64)) -> Point<Pixels> {
    point(px(single(x)), px(single(y)))
}

/// Fills the polygon through `points`, in window pixels.
fn paint_shape(window: &mut Window, points: &[(f64, f64)], color: Hsla) {
    let Some((first, rest)) = points.split_first() else {
        return;
    };
    let mut path = PathBuilder::fill();
    path.move_to(to_point(*first));
    for point in rest {
        path.line_to(to_point(*point));
    }
    path.close();
    // Building fails only for degenerate geometry, which has nothing to show.
    if let Ok(path) = path.build() {
        window.paint_path(path, color);
    }
}

/// Parts of a whole on a ten by ten grid where each cell is one percent, like Lumen's
/// `WaffleChart`.
///
/// Cells go to each part with the largest remainder method, so they always add up to the filled
/// share. Values must be finite and non-negative. Set [`total`](Self::total) above their sum to
/// leave cells unfilled.
#[derive(IntoElement)]
pub struct WaffleChart {
    id: Option<ElementId>,
    label: SharedString,
    description: Option<SharedString>,
    data: Vec<SummaryDatum>,
    total: Option<f64>,
    format: Format,
    remainder_label: SharedString,
    show_legend: bool,
    texts: Texts,
}

impl WaffleChart {
    /// A waffle titled `label`, which also names it for assistive technology.
    pub fn new(
        label: impl Into<SharedString>,
        data: impl IntoIterator<Item = SummaryDatum>,
    ) -> Self {
        Self {
            id: None,
            label: label.into(),
            description: None,
            data: data.into_iter().collect(),
            total: None,
            format: plain_format(),
            remainder_label: "Remaining".into(),
            show_legend: true,
            texts: Texts::default(),
        }
    }

    /// The whole the values belong to. Defaults to their sum; a larger total leaves cells
    /// unfilled, and a smaller one is invalid.
    #[must_use]
    pub const fn total(mut self, total: f64) -> Self {
        self.total = Some(total);
        self
    }

    /// The legend label of the unfilled share. Defaults to `Remaining`.
    #[must_use]
    pub fn remainder_label(mut self, label: impl Into<SharedString>) -> Self {
        self.remainder_label = label.into();
        self
    }
}

figure_methods!(WaffleChart);
legend_methods!(WaffleChart);

impl RenderOnce for WaffleChart {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let ink = chart_ink(cx);
        let id = chart_id("waffle", &self.label, self.id);
        let figure = figure(id, &self.label, self.description.as_ref(), &ink);
        let model = match waffle(&self.data, self.total) {
            Chart::Ready(model) => model,
            Chart::Empty => return figure.child(notice(self.texts.empty, &ink)),
            Chart::Invalid => return figure.child(notice(self.texts.invalid, &ink)),
        };

        let format = &self.format;
        let describe = |value: f64, share: f64| -> SharedString {
            format!("{} ({})", format(value), format_percent(share)).into()
        };
        let mut entries: Vec<Entry> = Vec::with_capacity(self.data.len() + 1);
        let mut cells: Vec<Div> = Vec::with_capacity(model.rows.len() + model.unfilled);
        for (index, (datum, row)) in self.data.iter().zip(&model.rows).enumerate() {
            let color = ink.tone(resolve_tone(datum.tone, index));
            cells.extend((0..row.cells).map(|_| {
                div()
                    .flex_none()
                    .size(px(WAFFLE_CELL))
                    .rounded(px(2.))
                    .bg(color)
            }));
            entries.push(Entry {
                label: datum.label.clone(),
                value: describe(datum.value, row.share),
                color: Some(color),
            });
        }
        cells.extend((0..model.unfilled).map(|_| {
            div()
                .flex_none()
                .size(px(WAFFLE_CELL))
                .rounded(px(2.))
                .bg(ink.surface_muted)
                .border_1()
                .border_color(ink.line)
        }));
        if model.unfilled > 0 && model.remainder > 0. {
            entries.push(Entry {
                label: self.remainder_label.clone(),
                value: describe(model.remainder, model.remainder / model.total),
                color: None,
            });
        }

        // Half a pixel of slack keeps ten cells on every row despite rounding.
        let grid_width = 10. * WAFFLE_CELL + 9. * WAFFLE_GAP + 0.5;
        let grid = div()
            .id("plot")
            .role(Role::Image)
            .aria_label(format!("{}. {}", self.label, summary(&entries)))
            .flex_none()
            .flex()
            .flex_wrap()
            .gap(px(WAFFLE_GAP))
            .w(px(grid_width))
            .children(cells);
        let legend_label: SharedString = format!("{}: {}", self.label, self.texts.legend).into();

        figure.child(
            div()
                .flex()
                .flex_wrap()
                .items_center()
                .gap(px(16.))
                .child(grid)
                .when(self.show_legend, |this| {
                    this.child(
                        legend("legend", legend_label, entries, false, &ink)
                            .flex_1()
                            .min_w(px(160.)),
                    )
                }),
        )
    }
}

/// Before and after values per category on one shared scale, like Lumen's `SlopeChart`.
///
/// Both columns use the same domain so the slopes compare honestly. Pass `None` for a missing
/// value; non-finite numbers make the data invalid, and so does a fixed domain that would clip a
/// value.
#[derive(IntoElement)]
pub struct SlopeChart {
    id: Option<ElementId>,
    label: SharedString,
    description: Option<SharedString>,
    data: Vec<SlopeDatum>,
    domain_min: Option<f64>,
    domain_max: Option<f64>,
    before_label: SharedString,
    after_label: SharedString,
    format: Format,
    show_legend: bool,
    texts: Texts,
}

impl SlopeChart {
    /// A slope chart titled `label`, which also names it for assistive technology.
    pub fn new(label: impl Into<SharedString>, data: impl IntoIterator<Item = SlopeDatum>) -> Self {
        Self {
            id: None,
            label: label.into(),
            description: None,
            data: data.into_iter().collect(),
            domain_min: None,
            domain_max: None,
            before_label: "Before".into(),
            after_label: "After".into(),
            format: plain_format(),
            show_legend: true,
            texts: Texts::default(),
        }
    }

    /// Fixes the shared domain. It must contain every value.
    #[must_use]
    pub const fn domain(mut self, min: f64, max: f64) -> Self {
        self.domain_min = Some(min);
        self.domain_max = Some(max);
        self
    }

    /// Fixes the bottom of the shared domain; the top comes from the data.
    #[must_use]
    pub const fn domain_min(mut self, min: f64) -> Self {
        self.domain_min = Some(min);
        self
    }

    /// Fixes the top of the shared domain; the bottom comes from the data.
    #[must_use]
    pub const fn domain_max(mut self, max: f64) -> Self {
        self.domain_max = Some(max);
        self
    }

    /// The visible headings of the two columns. Default to `Before` and `After`.
    #[must_use]
    pub fn column_labels(
        mut self,
        before: impl Into<SharedString>,
        after: impl Into<SharedString>,
    ) -> Self {
        self.before_label = before.into();
        self.after_label = after.into();
        self
    }
}

figure_methods!(SlopeChart);
legend_methods!(SlopeChart);

type SlopeLine = (Option<f64>, Option<f64>, Hsla);

fn paint_slope(bounds: Bounds<Pixels>, lines: &[SlopeLine], ink: ChartInk, window: &mut Window) {
    let (x, y, width, height) = frame(bounds);
    let at = |column: f64, position: f64| (x + column * width, y + position * height);
    paint_shape(window, &segment((x, y), (x, y + height), 1.), ink.line);
    paint_shape(
        window,
        &segment((x + width, y), (x + width, y + height), 1.),
        ink.line,
    );
    for (before, after, color) in lines {
        if let (Some(before), Some(after)) = (before, after) {
            paint_shape(
                window,
                &segment(at(0., *before), at(1., *after), 2.),
                *color,
            );
        }
    }
    for (before, after, color) in lines {
        let dots = [
            before.map(|position| at(0., position)),
            after.map(|position| at(1., position)),
        ];
        for center in dots.into_iter().flatten() {
            paint_shape(window, &circle(center, 6.), *color);
            paint_shape(window, &circle(center, 5.), ink.surface);
            paint_shape(window, &circle(center, 3.), *color);
        }
    }
}

impl RenderOnce for SlopeChart {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let ink = chart_ink(cx);
        let id = chart_id("slope", &self.label, self.id);
        let figure = figure(id, &self.label, self.description.as_ref(), &ink);
        let model = match slope(&self.data, self.domain_min, self.domain_max) {
            Chart::Ready(model) => model,
            Chart::Empty => return figure.child(notice(self.texts.empty, &ink)),
            Chart::Invalid => return figure.child(notice(self.texts.invalid, &ink)),
        };

        let format = &self.format;
        let not_available = &self.texts.not_available;
        let show =
            |value: Option<f64>| value.map_or_else(|| not_available.clone(), |value| format(value));
        let mut lines: Vec<SlopeLine> = Vec::with_capacity(self.data.len());
        let mut entries = Vec::with_capacity(self.data.len());
        let mut spoken = Vec::with_capacity(self.data.len());
        for (index, (datum, row)) in self.data.iter().zip(&model.rows).enumerate() {
            let color = ink.tone(resolve_tone(datum.tone, index));
            let (before, after) = (show(datum.before), show(datum.after));
            spoken.push(format!(
                "{}: {} {before}, {} {after}",
                datum.label, self.before_label, self.after_label
            ));
            entries.push(Entry {
                label: datum.label.clone(),
                value: format!("{before} → {after}").into(),
                color: Some(color),
            });
            lines.push((row.before, row.after, color));
        }

        let caption = px(ink.text - 3.);
        let header = div()
            .flex()
            .justify_between()
            .pl(px(SLOPE_GUTTER))
            .text_size(caption)
            .font_weight(FontWeight::SEMIBOLD)
            .text_color(ink.ink_soft)
            .child(self.before_label.clone())
            .child(self.after_label.clone());
        let ticks = div()
            .flex_none()
            .w(px(SLOPE_GUTTER))
            .pr(px(8.))
            .flex()
            .flex_col()
            .justify_between()
            .items_end()
            .text_size(caption)
            .text_color(ink.ink_muted)
            .child(format(model.max))
            .child(format(model.min));
        let plot = div()
            .id("plot")
            .role(Role::Image)
            .aria_label(format!("{}. {}", self.label, spoken.join("; ")))
            .flex_1()
            .m(px(SLOPE_INSET))
            .child(
                canvas(
                    |_, _, _| (),
                    move |bounds, (), window, _| paint_slope(bounds, &lines, ink, window),
                )
                .size_full(),
            );
        let chart = div()
            .flex_none()
            .w(px(SLOPE_WIDTH))
            .flex()
            .flex_col()
            .gap(px(8.))
            .child(header)
            .child(div().flex().h(px(SLOPE_HEIGHT)).child(ticks).child(plot));
        let legend_label: SharedString = format!("{}: {}", self.label, self.texts.legend).into();

        figure.child(
            div()
                .flex()
                .flex_wrap()
                .items_start()
                .gap(px(16.))
                .child(chart)
                .when(self.show_legend, |this| {
                    this.child(
                        legend("legend", legend_label, entries, false, &ink)
                            .flex_1()
                            .min_w(px(160.)),
                    )
                }),
        )
    }
}

/// How a [`DataLegend`] lays out its entries.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash)]
#[non_exhaustive]
pub enum LegendOrientation {
    /// A stacked list with values at the end of each row.
    #[default]
    Vertical,
    /// A row that wraps.
    Horizontal,
}

/// Color swatches with visible labels and values, like Lumen's `DataLegend`.
///
/// Numbers go through [`format_value`](Self::format_value), text shows as given, and missing,
/// blank or non-finite values show as not available. Entries without a label are left out; with
/// none left, the legend draws nothing.
#[derive(IntoElement)]
pub struct DataLegend {
    id: Option<ElementId>,
    label: SharedString,
    items: Vec<LegendItem>,
    format: Format,
    orientation: LegendOrientation,
    not_available: SharedString,
}

impl DataLegend {
    /// A legend named `label` for assistive technology, such as "Traffic sources".
    pub fn new(
        label: impl Into<SharedString>,
        items: impl IntoIterator<Item = LegendItem>,
    ) -> Self {
        Self {
            id: None,
            label: label.into(),
            items: items.into_iter().collect(),
            format: plain_format(),
            orientation: LegendOrientation::Vertical,
            not_available: DEFAULT_NOT_AVAILABLE.into(),
        }
    }

    /// The element id. Defaults to one built from the label.
    #[must_use]
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = Some(id.into());
        self
    }

    /// Lays entries out as a stacked list or a wrapping row.
    #[must_use]
    pub const fn orientation(mut self, orientation: LegendOrientation) -> Self {
        self.orientation = orientation;
        self
    }

    /// Lays entries out in a wrapping row.
    #[must_use]
    pub const fn horizontal(self) -> Self {
        self.orientation(LegendOrientation::Horizontal)
    }

    /// Formats numeric values. Defaults to the plain number.
    #[must_use]
    pub fn format_value(mut self, format: impl Fn(f64) -> String + 'static) -> Self {
        self.format = custom_format(format);
        self
    }

    /// Text for a missing value. Defaults to `Not available`.
    #[must_use]
    pub fn not_available_label(mut self, text: impl Into<SharedString>) -> Self {
        self.not_available = text.into();
        self
    }
}

/// The visible text of a legend value.
fn legend_text(value: &LegendValue, format: &Format, not_available: &SharedString) -> SharedString {
    match value {
        LegendValue::Number(number) if number.is_finite() => format(*number),
        LegendValue::Text(text) if !text.trim().is_empty() => text.clone(),
        _ => not_available.clone(),
    }
}

impl RenderOnce for DataLegend {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let ink = chart_ink(cx);
        let entries: Vec<Entry> = self
            .items
            .iter()
            .filter(|item| !item.label.trim().is_empty())
            .enumerate()
            .map(|(index, item)| Entry {
                label: item.label.clone(),
                value: legend_text(&item.value, &self.format, &self.not_available),
                color: (!item.muted).then(|| ink.tone(resolve_tone(item.tone, index))),
            })
            .collect();
        if entries.is_empty() {
            return div().into_any_element();
        }
        let id = chart_id("legend", &self.label, self.id);
        let horizontal = self.orientation == LegendOrientation::Horizontal;
        legend(id, self.label, entries, horizontal, &ink).into_any_element()
    }
}

/// Values on spokes around a center, like Lumen's `RadarChart`.
///
/// Needs three or more finite values. The plot clamps each to the range from zero to
/// [`max`](Self::max), which defaults to 100; the value list shows the exact values.
#[derive(IntoElement)]
pub struct RadarChart {
    id: Option<ElementId>,
    label: SharedString,
    description: Option<SharedString>,
    data: Vec<SummaryDatum>,
    max: Option<f64>,
    format: Format,
    texts: Texts,
}

impl RadarChart {
    /// A radar titled `label`, which also names it for assistive technology.
    pub fn new(
        label: impl Into<SharedString>,
        data: impl IntoIterator<Item = SummaryDatum>,
    ) -> Self {
        const NOT_ENOUGH: &str = "Not enough data to draw this chart.";
        Self {
            id: None,
            label: label.into(),
            description: None,
            data: data.into_iter().collect(),
            max: None,
            format: grouped_format(),
            texts: Texts::new(NOT_ENOUGH, NOT_ENOUGH),
        }
    }

    /// The value at the outer ring. Anything but a positive finite number falls back to 100.
    #[must_use]
    pub const fn max(mut self, max: f64) -> Self {
        self.max = Some(max);
        self
    }

    /// Formats the visible values. Defaults to grouped numbers, such as `1,250`.
    #[must_use]
    pub fn format_value(mut self, format: impl Fn(f64) -> String + 'static) -> Self {
        self.format = custom_format(format);
        self
    }
}

figure_methods!(RadarChart);

fn paint_radar(bounds: Bounds<Pixels>, model: &Radar, ink: ChartInk, window: &mut Window) {
    let (x, y, width, height) = frame(bounds);
    let scale = width / 200.;
    let at = |(u, v): (f64, f64)| (x + u * width, y + v * height);
    let center = at(radar_center());
    let color = ink.series[0];

    for ring in &model.rings {
        for (index, point) in ring.iter().enumerate() {
            let next = ring[(index + 1) % ring.len()];
            paint_shape(
                window,
                &segment(at(*point), at(next), 0.75 * scale),
                ink.line,
            );
        }
    }
    for axis in &model.axes {
        paint_shape(
            window,
            &segment(center, at(axis.tip), 0.75 * scale),
            ink.line,
        );
    }
    let area: Vec<(f64, f64)> = model.axes.iter().map(|axis| at(axis.point)).collect();
    paint_shape(window, &area, faded(color, 0.22));
    for (index, point) in area.iter().enumerate() {
        let next = area[(index + 1) % area.len()];
        paint_shape(window, &segment(*point, next, 1.5 * scale), color);
    }
    for point in &area {
        paint_shape(window, &circle(*point, 3. * scale), ink.surface);
        paint_shape(window, &circle(*point, 2. * scale), color);
    }
}

/// The spoke numbers around the plot, which match the numbered value list.
fn radar_numbers(model: &Radar, ink: &ChartInk) -> Vec<Div> {
    const BOX: f64 = 22.;
    let side = f64::from(RADAR_SIDE);
    model
        .axes
        .iter()
        .enumerate()
        .map(|(index, axis)| {
            let (lx, ly) = (axis.label.0 * side, axis.label.1 * side);
            let left = match axis.anchor {
                Anchor::Start => lx,
                Anchor::Middle => lx - BOX / 2.,
                Anchor::End => lx - BOX,
            };
            let number = div()
                .absolute()
                .left(px(single(left)))
                .top(px(single(ly - 8.)))
                .w(px(single(BOX)))
                .h(px(16.))
                .flex()
                .items_center()
                .text_size(px(ink.text - 4.))
                .text_color(ink.ink_soft)
                .child(SharedString::from((index + 1).to_string()));
            match axis.anchor {
                Anchor::Start => number.justify_start(),
                Anchor::Middle => number.justify_center(),
                Anchor::End => number.justify_end(),
            }
        })
        .collect()
}

/// A row of the radar's value list: the spoke number and label, then the value out of `max`.
fn radar_value(
    index: usize,
    label: &SharedString,
    value: SharedString,
    max: &SharedString,
    ink: &ChartInk,
) -> Stateful<Div> {
    div()
        .id(("value", index))
        .role(Role::ListItem)
        .aria_label(format!("{label}: {value} / {max}"))
        .flex()
        .justify_between()
        .gap(px(8.))
        .py(px(4.))
        .border_b_1()
        .border_color(ink.line)
        .child(
            div()
                .min_w_0()
                .text_color(ink.ink_soft)
                .child(SharedString::from(format!("{}. {label}", index + 1))),
        )
        .child(
            div()
                .flex_none()
                .flex()
                .gap(px(4.))
                .child(div().font_weight(FontWeight::SEMIBOLD).child(value))
                .child(
                    div()
                        .text_color(ink.ink_muted)
                        .child(SharedString::from(format!("/ {max}"))),
                ),
        )
}

impl RenderOnce for RadarChart {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let ink = chart_ink(cx);
        let id = chart_id("radar", &self.label, self.id);
        let figure = figure(id, &self.label, self.description.as_ref(), &ink);
        let Some(model) = radar(&self.data, self.max) else {
            let text = if self.data.is_empty() {
                self.texts.empty
            } else {
                self.texts.invalid
            };
            return figure.child(notice(text, &ink));
        };

        let format = &self.format;
        let max = format(model.max);
        let numbers = radar_numbers(&model, &ink);
        let rows: Vec<(SharedString, SharedString)> = self
            .data
            .iter()
            .map(|datum| (datum.label.clone(), format(datum.value)))
            .collect();
        let spoken = rows
            .iter()
            .map(|(label, value)| format!("{label}: {value} / {max}"))
            .collect::<Vec<_>>()
            .join("; ");
        let values = rows
            .into_iter()
            .enumerate()
            .map(|(index, (label, value))| radar_value(index, &label, value, &max, &ink));
        let plot = div()
            .id("plot")
            .role(Role::Image)
            .aria_label(format!("{}. {spoken}", self.label))
            .relative()
            .flex_none()
            .size(px(RADAR_SIDE))
            .child(
                canvas(
                    |_, _, _| (),
                    move |bounds, (), window, _| paint_radar(bounds, &model, ink, window),
                )
                .size_full(),
            )
            .children(numbers);
        let list = div()
            .id("values")
            .role(Role::List)
            .aria_label(self.label.clone())
            .flex_1()
            .min_w(px(160.))
            .flex()
            .flex_col()
            .text_size(px(ink.text - 2.))
            .children(values);

        figure.child(
            div()
                .flex()
                .flex_wrap()
                .items_center()
                .gap(px(12.))
                .child(plot)
                .child(list),
        )
    }
}

/// Positive values as rectangles whose areas match their shares, like Lumen's `Treemap`.
///
/// Values must be finite and non-negative; zero values get no tile. Tiles are numbered from
/// largest to smallest, and the numbered list under the plot shows every value and share.
#[derive(IntoElement)]
pub struct Treemap {
    id: Option<ElementId>,
    label: SharedString,
    description: Option<SharedString>,
    data: Vec<SummaryDatum>,
    format: Format,
    texts: Texts,
}

impl Treemap {
    /// A treemap titled `label`, which also names it for assistive technology.
    pub fn new(
        label: impl Into<SharedString>,
        data: impl IntoIterator<Item = SummaryDatum>,
    ) -> Self {
        Self {
            id: None,
            label: label.into(),
            description: None,
            data: data.into_iter().collect(),
            format: grouped_format(),
            texts: Texts::new("No data to show.", DEFAULT_INVALID),
        }
    }

    /// Formats the visible values. Defaults to grouped numbers, such as `1,250`.
    #[must_use]
    pub fn format_value(mut self, format: impl Fn(f64) -> String + 'static) -> Self {
        self.format = custom_format(format);
        self
    }
}

figure_methods!(Treemap);

fn key_badge(key: usize, tone: Hsla, ink: &ChartInk) -> Div {
    div()
        .flex_none()
        .min_w(px(20.))
        .h(px(20.))
        .px(px(4.))
        .flex()
        .items_center()
        .justify_center()
        .rounded(px(4.))
        .bg(ink.surface)
        .border_1()
        .border_color(tone)
        .text_size(px(ink.text - 3.))
        .font_weight(FontWeight::SEMIBOLD)
        .text_color(ink.ink)
        .child(SharedString::from(key.to_string()))
}

/// A tile with a tone bar along its top, its number when it fits, and its label and value when
/// they fit too.
fn treemap_tile(
    tile: &Tile,
    tone: Hsla,
    label: &SharedString,
    value: &SharedString,
    ink: &ChartInk,
) -> Div {
    let (wide, tall) = (
        tile.width * TREEMAP_TEXT_WIDTH,
        tile.height * f64::from(TREEMAP_HEIGHT),
    );
    let show_key = wide >= 24. && tall >= 20.;
    let show_detail = wide >= 88. && tall >= 52.;

    div()
        .absolute()
        .left(relative(single(tile.x)))
        .top(relative(single(tile.y)))
        .w(relative(single(tile.width)))
        .h(relative(single(tile.height)))
        .overflow_hidden()
        .border_1()
        .border_color(ink.surface)
        .bg(mix(tone, ink.surface, 0.24))
        .child(
            div()
                .absolute()
                .left(px(0.))
                .top(px(0.))
                .w_full()
                .h(px(3.))
                .bg(tone),
        )
        .when(show_key, |this| {
            this.child(
                div()
                    .flex()
                    .flex_col()
                    .gap(px(2.))
                    .px(px(8.))
                    .py(px(6.))
                    .text_size(px(ink.text - 3.))
                    .child(key_badge(tile.key, tone, ink))
                    .when(show_detail, |this| {
                        this.child(div().overflow_hidden().child(label.clone()))
                            .child(div().font_weight(FontWeight::SEMIBOLD).child(value.clone()))
                    }),
            )
        })
}

impl RenderOnce for Treemap {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let ink = chart_ink(cx);
        let id = chart_id("treemap", &self.label, self.id);
        let figure = figure(id, &self.label, self.description.as_ref(), &ink);
        let tiles = match treemap(&self.data, TREEMAP_ASPECT) {
            Chart::Ready(tiles) => tiles,
            Chart::Empty => return figure.child(notice(self.texts.empty, &ink)),
            Chart::Invalid => return figure.child(notice(self.texts.invalid, &ink)),
        };

        let format = &self.format;
        let mut marks = Vec::with_capacity(tiles.len());
        let mut entries = Vec::with_capacity(tiles.len());
        let mut spoken = Vec::with_capacity(tiles.len());
        for tile in &tiles {
            let datum = &self.data[tile.index];
            let tone = ink.tone(resolve_tone(datum.tone, tile.key - 1));
            let value = format(tile.value);
            let share = format_percent(tile.share);
            spoken.push(format!("{}. {}: {value} ({share})", tile.key, datum.label));
            marks.push(treemap_tile(tile, tone, &datum.label, &value, &ink));
            entries.push((tile.key, tone, datum.label.clone(), value, share));
        }

        let plot = div()
            .id("plot")
            .role(Role::Image)
            .aria_label(format!("{}. {}", self.label, spoken.join("; ")))
            .relative()
            .w_full()
            .h(px(TREEMAP_HEIGHT))
            .overflow_hidden()
            .rounded(px(ink.radius))
            .bg(ink.surface_muted)
            .children(marks);
        let rows = entries.into_iter().map(|(key, tone, label, value, share)| {
            div()
                .id(("entry", key))
                .role(Role::ListItem)
                .aria_label(format!("{key}. {label}: {value} ({share})"))
                .flex()
                .items_center()
                .gap(px(8.))
                .py(px(4.))
                .border_b_1()
                .border_color(ink.line)
                .child(key_badge(key, tone, &ink))
                .child(
                    div()
                        .flex_1()
                        .min_w_0()
                        .text_color(ink.ink_soft)
                        .child(label),
                )
                .child(
                    div()
                        .flex_none()
                        .flex()
                        .gap(px(4.))
                        .child(div().font_weight(FontWeight::SEMIBOLD).child(value))
                        .child(
                            div()
                                .text_color(ink.ink_muted)
                                .child(SharedString::from(format!("({share})"))),
                        ),
                )
        });
        let list = div()
            .id("legend")
            .role(Role::List)
            .aria_label(self.label.clone())
            .flex()
            .flex_col()
            .text_size(px(ink.text - 2.))
            .children(rows);

        figure.child(plot).child(list)
    }
}

/// The color of a [`ColorScaleStop`]: a theme tone, which follows the active theme, or a fixed
/// color.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum ScaleColor {
    /// A theme tone.
    Tone(ChartTone),
    /// A fixed color. Non-finite components make the scale invalid.
    Custom(Hsla),
}

impl From<ChartTone> for ScaleColor {
    fn from(tone: ChartTone) -> Self {
        Self::Tone(tone)
    }
}

impl From<Hsla> for ScaleColor {
    fn from(color: Hsla) -> Self {
        Self::Custom(color)
    }
}

impl From<Rgba> for ScaleColor {
    fn from(color: Rgba) -> Self {
        Self::Custom(color.into())
    }
}

impl ScaleColor {
    fn resolve(self, ink: &ChartInk) -> Option<Hsla> {
        match self {
            Self::Tone(tone) => Some(ink.tone(tone)),
            Self::Custom(color) => [color.h, color.s, color.l, color.a]
                .iter()
                .all(|component| component.is_finite())
                .then_some(color),
        }
    }
}

/// A labeled stop of a [`ColorScale`].
#[derive(Clone, Debug, PartialEq)]
pub struct ColorScaleStop {
    /// Visible label.
    pub label: SharedString,
    /// The stop's color.
    pub color: ScaleColor,
}

impl ColorScaleStop {
    /// A stop named `label` in `color`, such as `ChartTone::Success` or a fixed `Hsla`.
    pub fn new(label: impl Into<SharedString>, color: impl Into<ScaleColor>) -> Self {
        Self {
            label: label.into(),
            color: color.into(),
        }
    }
}

/// A gradient with labeled stops spread evenly from left to right, like Lumen's `ColorScale`.
///
/// Needs two or more stops with valid colors.
#[derive(IntoElement)]
pub struct ColorScale {
    id: Option<ElementId>,
    label: SharedString,
    description: Option<SharedString>,
    stops: Vec<ColorScaleStop>,
    texts: Texts,
}

impl ColorScale {
    /// A scale titled `label`, which also names its stop list for assistive technology.
    pub fn new(
        label: impl Into<SharedString>,
        stops: impl IntoIterator<Item = ColorScaleStop>,
    ) -> Self {
        const NEEDS_TWO: &str = "This scale needs two or more valid colors.";
        Self {
            id: None,
            label: label.into(),
            description: None,
            stops: stops.into_iter().collect(),
            texts: Texts::new(NEEDS_TWO, NEEDS_TWO),
        }
    }
}

figure_methods!(ColorScale);

/// The scale's color at `t`, from 0 to 1, between evenly spaced `colors`.
fn scale_color(colors: &[Hsla], t: f64) -> Hsla {
    let spans = as_f64(colors.len().saturating_sub(1)).max(1.);
    let scaled = t.clamp(0., 1.) * spans;
    let index = colors.len().saturating_sub(2).min(whole(scaled));
    let local = single(scaled - as_f64(index));
    match (colors.get(index), colors.get(index + 1)) {
        (Some(from), Some(to)) => mix(*to, *from, local),
        (Some(only), None) | (None, Some(only)) => *only,
        (None, None) => Hsla {
            h: 0.,
            s: 0.,
            l: 0.,
            a: 0.,
        },
    }
}

fn paint_scale(bounds: Bounds<Pixels>, colors: &[Hsla], window: &mut Window) {
    const SLICE: f64 = 2.;
    let (x, y, width, height) = frame(bounds);
    let slices = whole(width / SLICE).clamp(1, 2048);
    let step = width / as_f64(slices);
    for slice in 0..slices {
        let left = x + as_f64(slice) * step;
        let t = (as_f64(slice) + 0.5) / as_f64(slices);
        // Half a pixel of overlap hides seams between slices.
        let area = Bounds::new(
            point(px(single(left)), px(single(y))),
            size(px(single(step + 0.5)), px(single(height))),
        );
        window.paint_quad(fill(area, scale_color(colors, t)));
    }
}

impl RenderOnce for ColorScale {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        let ink = chart_ink(cx);
        let id = chart_id("color-scale", &self.label, self.id);
        let figure = figure(id, &self.label, self.description.as_ref(), &ink);
        let colors: Option<Vec<Hsla>> = self
            .stops
            .iter()
            .map(|stop| stop.color.resolve(&ink))
            .collect();
        let colors = match colors {
            Some(colors) if colors.len() >= 2 => colors,
            _ if self.stops.is_empty() => return figure.child(notice(self.texts.empty, &ink)),
            _ => return figure.child(notice(self.texts.invalid, &ink)),
        };

        let count = colors.len();
        let stops =
            self.stops
                .into_iter()
                .zip(colors.clone())
                .enumerate()
                .map(|(index, (stop, color))| {
                    let position = format_percent(scale_position(index, count));
                    let item = div()
                        .id(("stop", index))
                        .role(Role::ListItem)
                        .aria_label(format!("{}: {position}", stop.label))
                        .flex()
                        .flex_1()
                        .min_w_0()
                        .items_center()
                        .gap(px(4.))
                        .child(
                            div()
                                .flex_none()
                                .size(px(10.))
                                .rounded_full()
                                .bg(color)
                                .border_1()
                                .border_color(ink.line),
                        )
                        .child(div().min_w_0().child(stop.label));
                    if index == 0 {
                        item.justify_start()
                    } else if index + 1 == count {
                        item.justify_end()
                    } else {
                        item.justify_center()
                    }
                });
        let bar = div()
            .h(px(12.))
            .w_full()
            .rounded(px(2.))
            .overflow_hidden()
            .border_1()
            .border_color(ink.line)
            .child(
                canvas(
                    |_, _, _| (),
                    move |bounds, (), window, _| paint_scale(bounds, &colors, window),
                )
                .size_full(),
            );
        let list = div()
            .id("stops")
            .role(Role::List)
            .aria_label(self.label.clone())
            .flex()
            .justify_between()
            .gap(px(8.))
            .text_size(px(ink.text - 3.))
            .text_color(ink.ink_soft)
            .children(stops);

        figure.gap(px(8.)).child(bar).child(list)
    }
}

/// A reading shared by [`GaugeChart`] and [`ProgressRing`].
struct Reading {
    id: Option<ElementId>,
    label: SharedString,
    value: f64,
    min: f64,
    max: f64,
    tone: Option<ChartTone>,
    format: Option<Format>,
}

impl Reading {
    fn new(label: SharedString, value: f64) -> Self {
        Self {
            id: None,
            label,
            value,
            min: 0.,
            max: 100.,
            tone: None,
            format: None,
        }
    }
}

/// Builder methods the radial readings share.
macro_rules! reading_methods {
    ($name:ident) => {
        impl $name {
            /// The element id. Defaults to one built from the label.
            #[must_use]
            pub fn id(mut self, id: impl Into<ElementId>) -> Self {
                self.reading.id = Some(id.into());
                self
            }

            /// The bottom of the range. Defaults to 0.
            #[must_use]
            pub const fn min(mut self, min: f64) -> Self {
                self.reading.min = min;
                self
            }

            /// The top of the range. Defaults to 100.
            #[must_use]
            pub const fn max(mut self, max: f64) -> Self {
                self.reading.max = max;
                self
            }

            /// The range, from `min` to `max`. An empty or reversed range shows no reading.
            #[must_use]
            pub const fn range(self, min: f64, max: f64) -> Self {
                self.min(min).max(max)
            }

            /// The arc color. Defaults to the first series color.
            #[must_use]
            pub const fn tone(mut self, tone: ChartTone) -> Self {
                self.reading.tone = Some(tone);
                self
            }

            /// Formats the clamped value as a short reading in its own units, such as
            /// `18 of 24`. Defaults to the percentage of the range.
            #[must_use]
            pub fn format_value(mut self, format: impl Fn(f64) -> String + 'static) -> Self {
                self.reading.format = Some(custom_format(format));
                self
            }
        }
    };
}

fn paint_dial(
    bounds: Bounds<Pixels>,
    gauge: bool,
    fraction: Option<f64>,
    (track, color): (Hsla, Hsla),
    window: &mut Window,
) {
    let (x, y, width, _) = frame(bounds);
    let scale = width / DIAL_BOX;
    let center = (x + DIAL_BOX / 2. * scale, y + DIAL_BOX / 2. * scale);
    let (radius, stroke) = (DIAL_RADIUS * scale, DIAL_STROKE * scale);
    let (start, sweep) = if gauge {
        (GAUGE_START, GAUGE_SWEEP)
    } else {
        (RING_START, RING_SWEEP)
    };
    let arc = |window: &mut Window, sweep: f64, color: Hsla| {
        paint_shape(
            window,
            &arc_band(center, radius, stroke, start, sweep),
            color,
        );
        // Round caps, like `stroke-linecap: round`.
        for angle in [start, start + sweep] {
            paint_shape(
                window,
                &circle(on_circle(center, radius, angle), stroke / 2.),
                color,
            );
        }
    };
    arc(window, sweep, track);
    if let Some(fraction) = fraction.filter(|fraction| *fraction > 0.) {
        arc(window, sweep * fraction, color);
    }
}

fn render_reading(reading: Reading, gauge: bool, cx: &App) -> Div {
    let ink = chart_ink(cx);
    let model = radial(reading.value, reading.min, reading.max);
    let text: SharedString = match (&model, &reading.format) {
        (Some(model), Some(format)) => format(model.current),
        (Some(model), None) => model.percent_text().into(),
        (None, _) => MISSING.into(),
    };
    let (width, height) = if gauge {
        (GAUGE_WIDTH, GAUGE_WIDTH * 60. / 108.)
    } else {
        (RING_WIDTH, RING_WIDTH)
    };
    let colors = (
        ink.surface_strong,
        ink.tone(reading.tone.unwrap_or(ChartTone::Series1)),
    );
    let fraction = model.map(|model| model.fraction);
    let kind = if gauge { "gauge" } else { "progress-ring" };
    let id = chart_id(kind, &reading.label, reading.id);
    let role = match (model.is_some(), gauge) {
        (false, _) => Role::Image,
        (true, true) => Role::Meter,
        (true, false) => Role::ProgressIndicator,
    };
    let name: SharedString = if model.is_some() {
        reading.label.clone()
    } else {
        format!("{} {MISSING}", reading.label).into()
    };
    let value = div()
        .absolute()
        .flex()
        .items_center()
        .justify_center()
        .font_weight(FontWeight::SEMIBOLD)
        .text_color(ink.ink)
        .child(text.clone());
    let value = if gauge {
        value
            .left(px(width * 0.2))
            .top(px(height * 0.4))
            .w(px(width * 0.6))
            .h(px(height * 0.6))
            .text_size(px(width * 0.12))
    } else {
        value
            .left(px(width * 0.16))
            .top(px(height * 0.16))
            .w(px(width * 0.68))
            .h(px(height * 0.68))
            .text_size(px(width * 0.16))
    };
    let dial = div()
        .id(id)
        .role(role)
        .aria_label(name)
        .when(model.is_some(), |this| this.aria_value(text))
        .relative()
        .flex_none()
        .w(px(width))
        .h(px(height))
        .child(
            canvas(
                |_, _, _| (),
                move |bounds, (), window, _| paint_dial(bounds, gauge, fraction, colors, window),
            )
            .size_full(),
        )
        .child(value);

    div()
        .flex()
        .flex_col()
        .items_center()
        .gap(px(10.))
        .min_w_0()
        .text_size(px(ink.text - 2.))
        .text_color(ink.ink_soft)
        .child(dial)
        .child(reading.label)
}

/// A half-circle meter, like Lumen's `GaugeChart`.
///
/// The range defaults to 0–100. The value is clamped to it, and the dial shows the percentage of
/// the range unless [`format_value`](Self::format_value) gives a reading in the original units. A
/// non-finite value or an empty range shows a dash.
#[derive(IntoElement)]
pub struct GaugeChart {
    reading: Reading,
}

impl GaugeChart {
    /// A gauge named `label` at `value`.
    pub fn new(label: impl Into<SharedString>, value: f64) -> Self {
        Self {
            reading: Reading::new(label.into(), value),
        }
    }
}

reading_methods!(GaugeChart);

impl RenderOnce for GaugeChart {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        render_reading(self.reading, true, cx)
    }
}

/// A full-circle progress ring, like Lumen's `ProgressRing`.
///
/// The range defaults to 0–100. The value is clamped to it, and the ring shows the percentage of
/// the range unless [`format_value`](Self::format_value) gives a reading in the original units. A
/// non-finite value or an empty range shows a dash.
#[derive(IntoElement)]
pub struct ProgressRing {
    reading: Reading,
}

impl ProgressRing {
    /// A ring named `label` at `value`.
    pub fn new(label: impl Into<SharedString>, value: f64) -> Self {
        Self {
            reading: Reading::new(label.into(), value),
        }
    }
}

reading_methods!(ProgressRing);

impl RenderOnce for ProgressRing {
    fn render(self, _window: &mut Window, cx: &mut App) -> impl IntoElement {
        render_reading(self.reading, false, cx)
    }
}

/// A metric with its signed change from a previous value, like Lumen's `MetricComparisonCard`.
///
/// Set [`better`](Self::better) to color the change; the default is neutral. A non-finite value
/// shows a dash and no change.
#[derive(IntoElement)]
pub struct MetricComparisonCard {
    label: SharedString,
    value: f64,
    previous: f64,
    previous_label: SharedString,
    format: Format,
    better: MetricBetter,
    children: Vec<AnyElement>,
}

impl MetricComparisonCard {
    /// `label` at `value`, compared with `previous`, which `previous_label` names, such as
    /// "Last week".
    pub fn new(
        label: impl Into<SharedString>,
        value: f64,
        previous: f64,
        previous_label: impl Into<SharedString>,
    ) -> Self {
        Self {
            label: label.into(),
            value,
            previous,
            previous_label: previous_label.into(),
            format: plain_format(),
            better: MetricBetter::Neutral,
            children: Vec::new(),
        }
    }

    /// Which direction of change is good. Defaults to neutral.
    #[must_use]
    pub const fn better(mut self, better: MetricBetter) -> Self {
        self.better = better;
        self
    }

    /// Formats the value, the previous value and the change. Defaults to the plain number.
    #[must_use]
    pub fn format_value(mut self, format: impl Fn(f64) -> String + 'static) -> Self {
        self.format = custom_format(format);
        self
    }
}

impl ParentElement for MetricComparisonCard {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

/// The visible change and its tone, or `None` without a finite change.
fn comparison_trend(
    value: f64,
    previous: f64,
    better: MetricBetter,
    format: &Format,
) -> Option<(String, StatTrendTone)> {
    let change = comparison_change(value, previous)?;
    let tone = match change_tone(change, better) {
        ChangeTone::Success => StatTrendTone::Success,
        ChangeTone::Danger => StatTrendTone::Danger,
        ChangeTone::Neutral => StatTrendTone::Neutral,
    };
    Some((signed(change, &format(change)), tone))
}

impl RenderOnce for MetricComparisonCard {
    fn render(self, _window: &mut Window, _cx: &mut App) -> impl IntoElement {
        let format = &self.format;
        let show = |value: f64| -> SharedString {
            if value.is_finite() {
                format(value)
            } else {
                MISSING.into()
            }
        };
        let mut stat = Stat::new(self.label.clone(), show(self.value));
        if let Some((change, tone)) =
            comparison_trend(self.value, self.previous, self.better, format)
        {
            stat = stat.trend(change, tone);
        }
        stat.description(format!("{} {}", self.previous_label, show(self.previous)))
            .children(self.children)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ink() -> ChartInk {
        let gray = Hsla {
            h: 0.,
            s: 0.,
            l: 0.5,
            a: 1.,
        };
        let series = std::array::from_fn(|index| Hsla {
            h: single(as_f64(index)) / 8.,
            ..gray
        });
        ChartInk {
            ink: gray,
            ink_soft: Hsla { l: 0.4, ..gray },
            ink_muted: gray,
            surface: gray,
            surface_muted: gray,
            surface_strong: gray,
            line: gray,
            brand: gray,
            accent: gray,
            success: Hsla { h: 0.33, ..gray },
            warning: gray,
            danger: Hsla {
                h: 0.,
                s: 1.,
                ..gray
            },
            series,
            text: 14.,
            radius: 6.,
        }
    }

    #[test]
    fn tones_map_to_theme_colors() {
        let ink = ink();
        assert_eq!(ink.tone(ChartTone::Series3), ink.series[2]);
        assert_eq!(ink.tone(ChartTone::series(9)), ink.series[1]);
        assert_eq!(ink.tone(ChartTone::Success), ink.success);
        assert_eq!(ink.tone(ChartTone::Neutral), ink.ink_soft);
    }

    #[test]
    fn legend_values_show_numbers_text_and_missing_values() {
        let format = plain_format();
        let missing: SharedString = "n/a".into();
        let text = |value: LegendValue| legend_text(&value, &format, &missing).to_string();
        assert_eq!(text(48.0.into()), "48");
        assert_eq!(text("12 ms".into()), "12 ms");
        assert_eq!(text("  ".into()), "n/a");
        assert_eq!(text(LegendValue::from(None::<f64>)), "n/a");
        assert_eq!(text(LegendValue::Missing), "n/a");
        assert_eq!(text(f64::NAN.into()), "n/a");
    }

    #[test]
    fn scale_colors_resolve_and_interpolate() {
        let ink = ink();
        let broken = Hsla {
            h: f32::NAN,
            ..ink.ink
        };
        assert_eq!(ScaleColor::Custom(broken).resolve(&ink), None);
        assert_eq!(
            ScaleColor::from(ChartTone::Danger).resolve(&ink),
            Some(ink.danger)
        );

        let black = Hsla::from(gpui::rgba(0x00_00_00_ff));
        let white = Hsla::from(gpui::rgba(0xff_ff_ff_ff));
        let start = Rgba::from(scale_color(&[black, white], 0.));
        let middle = Rgba::from(scale_color(&[black, white], 0.5));
        let end = Rgba::from(scale_color(&[black, white, black], 1.));
        assert!(start.r < 0.01 && (middle.r - 0.5).abs() < 0.01 && end.r < 0.01);
    }

    #[test]
    fn comparison_trends_carry_sign_and_tone() {
        let format = plain_format();
        assert_eq!(
            comparison_trend(18., 14., MetricBetter::Higher, &format),
            Some(("+4".to_string(), StatTrendTone::Success))
        );
        assert_eq!(
            comparison_trend(10., 14., MetricBetter::Higher, &format),
            Some(("-4".to_string(), StatTrendTone::Danger))
        );
        assert_eq!(
            comparison_trend(14., 14., MetricBetter::Lower, &format),
            Some(("0".to_string(), StatTrendTone::Neutral))
        );
        assert_eq!(
            comparison_trend(f64::NAN, 14., MetricBetter::Higher, &format),
            None
        );
    }

    #[test]
    fn builders_keep_their_options() {
        let gauge = GaugeChart::new("Storage", 64.)
            .range(10., 20.)
            .tone(ChartTone::Warning);
        assert!((gauge.reading.min - 10.).abs() < f64::EPSILON);
        assert!((gauge.reading.max - 20.).abs() < f64::EPSILON);
        assert_eq!(gauge.reading.tone, Some(ChartTone::Warning));

        let waffle = WaffleChart::new("Visits", [SummaryDatum::new("A", 1.)])
            .total(4.)
            .empty_label("Nothing yet");
        assert_eq!(waffle.total, Some(4.));
        assert_eq!(waffle.texts.empty.to_string(), "Nothing yet");

        let legend = DataLegend::new("Visits", [LegendItem::new("A", 1.)]).horizontal();
        assert_eq!(legend.orientation, LegendOrientation::Horizontal);
    }
}
