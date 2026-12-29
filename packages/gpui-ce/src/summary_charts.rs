//! Summary charts for dashboards, like Lumen's Astro `summary-charts` entry point.
//!
//! The data models in `summary_charts_model.rs` and the elements in `summary_charts_view.rs` are
//! identical in `lumen-gpui` and `lumen-gpui-ce`. This file adapts colors and reads the [`LumenTheme`].
//!
//! ```no_run
//! use lumen_gpui_ce::{
//!     ChartTone, ColorScale, ColorScaleStop, DataLegend, GaugeChart, LegendItem, LegendValue,
//!     MetricBetter, MetricComparisonCard, ProgressRing, RadarChart, SlopeChart, SlopeDatum,
//!     SummaryDatum, Treemap, WaffleChart,
//! };
//!
//! let channels = [
//!     SummaryDatum::new("Search", 48.),
//!     SummaryDatum::new("Direct", 32.),
//!     SummaryDatum::new("Referral", 20.),
//! ];
//! let waffle = WaffleChart::new("Visits per 100", channels.clone());
//! let treemap = Treemap::new("Traffic sources", channels);
//! let legend = DataLegend::new(
//!     "Visits",
//!     [LegendItem::new("Search", 48.), LegendItem::new("Direct", LegendValue::Missing)],
//! )
//! .horizontal();
//! let slope = SlopeChart::new(
//!     "Weekly visits",
//!     [SlopeDatum::new("Search", 38., 48.), SlopeDatum::new("Direct", 42., 32.)],
//! );
//! let radar = RadarChart::new(
//!     "Review scores",
//!     [SummaryDatum::new("Speed", 4.), SummaryDatum::new("Quality", 5.), SummaryDatum::new("Cost", 3.)],
//! )
//! .max(5.);
//! let scale = ColorScale::new(
//!     "Load",
//!     [ColorScaleStop::new("Low", ChartTone::Success), ColorScaleStop::new("High", ChartTone::Danger)],
//! );
//! let gauge = GaugeChart::new("Storage used", 64.);
//! let ring = ProgressRing::new("Completed", 18.).max(24.);
//! let card = MetricComparisonCard::new("Reviews", 18., 14., "Last week").better(MetricBetter::Higher);
//! ```
//!
//! [`LumenTheme`]: crate::LumenTheme

use gpui::{App, Hsla, Rgba};

use crate::summary_charts_view::{ChartInk, token};
use crate::theme::ActiveTheme as _;

/// The chart colors of the installed [`LumenTheme`](crate::LumenTheme). The first series color
/// follows the brand, including custom palettes; the rest come from the preset's tokens.
pub(crate) fn chart_ink(cx: &App) -> ChartInk {
    let theme = cx.theme();
    let colors = theme.colors;
    let series = theme.selection.spec().chart.series;

    ChartInk {
        ink: colors.ink,
        ink_soft: colors.ink_soft,
        ink_muted: colors.ink_muted,
        surface: colors.surface,
        surface_muted: colors.surface_muted,
        surface_strong: colors.surface_strong,
        line: colors.line,
        brand: colors.brand,
        accent: colors.accent,
        success: colors.success,
        warning: colors.warning,
        danger: colors.danger,
        series: [
            colors.brand,
            token(series[1]),
            token(series[2]),
            token(series[3]),
            token(series[4]),
            token(series[5]),
            token(series[6]),
            token(series[7]),
        ],
        text: theme.typography.font_size_base,
        radius: theme.radii.md,
    }
}

pub(crate) use gpui::rgb_to_hsla as to_hsla;

pub(crate) fn channels(color: Hsla) -> [f32; 4] {
    let c = gpui::hsla_to_rgba(color);
    [c.red, c.green, c.blue, c.alpha]
}

pub(crate) fn from_channels([r, g, b, a]: [f32; 4]) -> Hsla {
    to_hsla(Rgba::new(r, g, b, a))
}

pub(crate) fn faded(mut color: Hsla, alpha: f32) -> Hsla {
    color.alpha *= alpha;
    color
}

pub(crate) fn finite(color: Hsla) -> bool {
    [
        color.hue.into_raw_degrees(),
        color.saturation,
        color.lightness,
        color.alpha,
    ]
    .into_iter()
    .all(f32::is_finite)
}

pub(crate) fn fill(bounds: gpui::Bounds<gpui::Pixels>, color: Hsla) -> gpui::PaintQuad {
    gpui::PaintQuad::new(bounds).background(color)
}
