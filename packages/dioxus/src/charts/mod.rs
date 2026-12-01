//! Charts: Chart, BarChart, LineChart, PieChart, Sparkline, ScatterChart, Heatmap, RangeChart,
//! ComboChart, CalendarHeatmap, FunnelChart, BoxPlot, BulletChart, LollipopChart, DumbbellChart,
//! Histogram, WaterfallChart, and ChartMotion.
//!
//! The geometry (domains, nice ticks, label fitting, and SVG paths) is a port of lumen-core's
//! chart models, and numbers are written with JavaScript's formatting, so the SVG markup matches
//! `@santi020k/lumen-react` exactly.

mod activation;
mod bar;
mod extended;
mod format;
mod frame;
mod geometry;
mod model;
mod scale;
mod sparkline;

pub use activation::ChartDatumActivation;
pub use bar::{BarChart, BarChartProps};
pub use extended::*;
pub use frame::{Chart, ChartPresentation, ChartProps};
pub use geometry::{
    BarChartLayout, BarChartOrientation, HeatmapColorScale, HeatmapDatum, LineChartAnnotation,
    LineChartAnnotationAxis, LineChartScale, PieChartVariant, RangeChartDatum,
    ScatterChartReference, ScatterChartScale,
};
pub use model::{
    ChartBounds, ChartDatum, ChartDomain, ChartLabels, ChartSeries, ChartSummary, ChartTone, ChartX,
};
pub use sparkline::{Sparkline, SparklineProps};
