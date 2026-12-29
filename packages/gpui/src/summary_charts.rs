//! Summary charts for dashboards, like Lumen's Astro `summary-charts` entry point.
//!
//! The data models in `summary_charts_model.rs` and the elements in `summary_charts_view.rs` are
//! identical in `lumen-gpui` and `lumen-gpui-ce`. This file only reads `gpui-component`'s theme.
//!
//! ```no_run
//! use lumen_gpui::{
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

use gpui::{App, Hsla, Rgba};
use gpui_component::ActiveTheme as _;

use crate::components::ink_soft;
use crate::current_theme;
use crate::summary_charts_view::{ChartInk, token};

/// The chart colors of the installed `gpui-component` theme. The first five series colors follow
/// brand overrides; the last three come from the preset's tokens.
pub(crate) fn chart_ink(cx: &App) -> ChartInk {
    let theme = cx.theme();
    let spec = current_theme(cx).spec();
    let series = spec.chart.series;

    ChartInk {
        ink: theme.foreground,
        ink_soft: ink_soft(theme),
        ink_muted: theme.muted_foreground,
        surface: theme.popover,
        surface_muted: theme.muted,
        surface_strong: theme.accent,
        line: theme.border,
        brand: theme.chart_1,
        accent: theme.info,
        success: theme.success,
        warning: theme.warning,
        danger: theme.danger,
        series: [
            theme.chart_1,
            theme.chart_2,
            theme.chart_3,
            theme.chart_4,
            theme.chart_5,
            token(series[5]),
            token(series[6]),
            token(series[7]),
        ],
        text: spec.typography.font_size_base,
        radius: spec.radii.md,
    }
}

pub(crate) use gpui::fill;

pub(crate) fn to_hsla(color: Rgba) -> Hsla {
    color.into()
}

pub(crate) fn channels(color: Hsla) -> [f32; 4] {
    let c = Rgba::from(color);
    [c.r, c.g, c.b, c.a]
}

pub(crate) fn from_channels([r, g, b, a]: [f32; 4]) -> Hsla {
    to_hsla(Rgba { r, g, b, a })
}

pub(crate) fn faded(color: Hsla, alpha: f32) -> Hsla {
    Hsla {
        a: color.a * alpha,
        ..color
    }
}

pub(crate) fn finite(color: Hsla) -> bool {
    [color.h, color.s, color.l, color.a]
        .into_iter()
        .all(f32::is_finite)
}
