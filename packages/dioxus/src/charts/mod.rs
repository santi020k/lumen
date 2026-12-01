//! Charts: Chart, BarChart, LineChart, PieChart, Sparkline, ScatterChart, Heatmap, RangeChart,
//! ComboChart, CalendarHeatmap, FunnelChart, BoxPlot, BulletChart, LollipopChart, DumbbellChart,
//! Histogram, WaterfallChart, and ChartMotion.
//!
//! The geometry (domains, nice ticks, label fitting, and SVG paths) is a port of lumen-core's
//! chart models, and numbers are written with JavaScript's formatting, so the SVG markup matches
//! `@santi020k/lumen-react` exactly.

mod activation;
mod format;
mod frame;
mod model;
mod scale;

pub use activation::ChartDatumActivation;
pub use frame::{Chart, ChartPresentation, ChartProps};
pub use model::{
    ChartBounds, ChartDatum, ChartDomain, ChartLabels, ChartSeries, ChartSummary, ChartTone, ChartX,
};
