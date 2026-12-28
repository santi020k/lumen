//! Charts: [`Chart`], [`BarChart`], [`LineChart`], [`PieChart`], [`Sparkline`], [`ScatterChart`],
//! [`Heatmap`], [`RangeChart`], [`ComboChart`], [`CalendarHeatmap`], [`FunnelChart`], [`BoxPlot`],
//! [`BulletChart`], [`LollipopChart`], [`DumbbellChart`], [`Histogram`], [`WaterfallChart`], and
//! [`ChartMotion`].
//!
//! The geometry (domains, nice ticks, label fitting, and SVG paths) is a port of lumen-core's
//! chart models, and numbers are written with JavaScript's formatting, so the SVG markup matches
//! `@santi020k/lumen-react` exactly.

mod activation;
mod bar;
mod combo;
mod extended;
mod format;
mod frame;
mod geometry;
mod heatmap;
mod interaction;
mod line;
mod model;
mod native_paints;
#[rustfmt::skip]
pub(crate) mod native_paints_data;
mod pie;
mod range;
mod scale;
mod scatter;
mod sparkline;

pub(crate) use format::json_string;
pub(crate) use native_paints::{NativeChartPaints, use_native_chart_paints};

pub use activation::ChartDatumActivation;
pub use bar::{BarChart, BarChartProps};
pub use combo::{ComboChart, ComboChartMark, ComboChartProps, ComboChartSeries};
pub use extended::*;
pub use frame::{Chart, ChartPresentation, ChartProps};
pub use geometry::{
    BarChartLayout, BarChartOrientation, HeatmapColorScale, HeatmapDatum, LineChartAnnotation,
    LineChartAnnotationAxis, LineChartScale, PieChartVariant, RangeChartDatum,
    ScatterChartReference, ScatterChartScale,
};
pub use heatmap::{Heatmap, HeatmapProps};
pub use interaction::LineChartCursor;
pub use line::{LineChart, LineChartMarkers, LineChartProps};
pub use model::{
    ChartBounds, ChartDatum, ChartDomain, ChartLabels, ChartSeries, ChartSeriesDash, ChartSummary,
    ChartTone, ChartX,
};
pub use pie::{PieChart, PieChartProps};
pub use range::{RangeChart, RangeChartProps};
pub use scatter::{ScatterChart, ScatterChartProps};
pub use sparkline::{Sparkline, SparklineProps};
