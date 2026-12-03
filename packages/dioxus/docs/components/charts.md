# Charts

Data visualization components that render the same SVG and HTML markup as
`@santi020k/lumen-react`, so Lumen's stylesheet styles them. The geometry (domains, nice ticks,
label fitting, and paths) is a Rust port of lumen-core's chart models, and numbers in the markup
use JavaScript formatting: `String(value)` for coordinates and values, `toFixed(3)` for path
coordinates, and `Intl.NumberFormat('en-US')` for automatic value-axis ticks.

Shared types:

- `ChartSeries` and `ChartDatum`: `ChartSeries::new(id, label, data)` with
  `ChartDatum::new(x, y)`. `x` is a `ChartX` (text or a number, built with `.into()`), `y` is
  `Option<f64>`; `None` or a non-finite value is a missing measurement. Builders add `with_id`,
  `with_label`, `with_x_label`, `with_size`, and `with_tone`.
- `ChartSeries::with_dash(ChartSeriesDash::Dashed)` selects `Solid`, `Dashed`, or `Dotted` for
  line and combo strokes. The default `dash: None` keeps automatic series patterns; explicit
  `Solid` requests a continuous stroke. Areas, points, tables, and other chart families are
  unchanged. Direct `ChartSeries` struct literals must include `dash: None` unless overridden.
  These patterns require a CSS-capable renderer; Native Line/Combo SVG styling remains limited
  as described below.
- `ChartTone`: `Series1` to `Series8`, `Brand`, `Accent`, `Success`, `Warning`, `Danger`, and
  `Neutral`. Series default to the series tone for their position.
- `ChartDomain` (both bounds) and `ChartBounds` (optional bounds, such as `ChartBounds::max(20.0)`).
- `ChartLabels`: every visible and assistive string. Override fields with
  `ChartLabels { empty: "Nothing yet".into(), ..ChartLabels::default() }`; the optional
  `format_*` callbacks replace the generated sentences.
- Formatters are `Callback`s: `format_value: |value: f64| format!("${value}")`. Without one,
  tooltips, tables, and summaries print values like JavaScript's `String(value)`, and value-axis
  ticks use grouped `en-US` numbers (`1,000`, `2.5`). When the longest tick label would exceed
  five characters, the whole axis switches to compact notation (`15K`, `1.25M`), and a
  histogram's bin boundaries follow the same rule (`0–5K`).
- Automatic value-axis bounds of the bar, line, range, combo, scatter (linear axes), histogram,
  and waterfall charts round outward to the next 1, 2, 2.5, or 5 × 10ⁿ tick. Finite requested
  bounds are kept exactly.
- The `lang` attribute does not localize ticks in lumen-dioxus (lumen-react passes it to
  `Intl.NumberFormat`); ticks always use `en-US` separators. Pass `format_value` (or a
  histogram's `format_boundary`) to localize them.
- `on_datum_activate` receives a `ChartDatumActivation` (`Series`, `Heatmap`, or `Range`) with data
  identities and values, never pixel coordinates.

Every chart accepts the `Chart` frame props (`heading`, `description`, `value`, `summary`,
`caption`, `presentation`, `glass`, `class`) and any `<figure>` attribute.

`BarChart`, `LineChart`, `RangeChart`, and `ComboChart` accept optional `width: f64` and
`height: f64` SVG coordinate dimensions. Bar and line default to 640 × 240; range and combo keep
640 × 320. Finite values clamp to at least 240, while non-finite values use the family's default.
Bar, line, range, combo, and scatter value gutters measure formatted labels at the compact
22px size, bounded to preserve plot space. This also applies to localized formatter callbacks;
line-only combo charts use the same measured frame as mixed combos.
CSS still controls the responsive rendered width. Use matching dimensions on neighboring plots;
pass `width: 480.0` to preserve the earlier bar-chart proportions.

Renderer notes that apply to every SVG chart:

- Dioxus Native (Blitz) draws an inline `<svg>` as an image built from the element's own markup.
  `BarChart`, `PieChart`, and `Sparkline` emit literal paint attributes generated from canonical
  chart CSS and tokens, following the nearest `LumenTheme` scheme and preset (Default/light without a provider).
  Nested themes and theme changes update those paints. These charts include intrinsic SVG
  dimensions; Bar also uses a Native sizing fallback, while Pie keeps its canonical responsive
  CSS sizing. Other SVG charts still use SVG defaults.
  Custom CSS palettes, responsive SVG rules, and SVG animation effects remain unsupported by this
  fallback; use the public `ChartTone` values for supported Native colors. SVG marks
  cannot receive clicks. Legends, summaries, tables, and the datum action buttons
  still work. The span-based charts (`FunnelChart`, `BoxPlot`, `BulletChart`, `LollipopChart`,
  `DumbbellChart`) render fully on Native.
- With `on_datum_activate`, lumen-react marks the figure `data-ui-chart-adapter="react"`;
  lumen-dioxus writes `"dioxus"`, because Rust handles activation. Every mark gets a click
  handler, and the "Explore chart data" menu lists one button per mark for keyboard users.
- Where lumen-core throws (an empty, reversed, or non-positive log domain in `ScatterChart`),
  lumen-dioxus renders the invalid-data status instead of panicking.

## Chart

A captioned figure that frames a visualization with a heading, description, headline value, a
screen reader summary, and a caption.

| Prop           | Type                | Default   | Notes                                       |
| -------------- | ------------------- | --------- | ------------------------------------------- |
| `heading`      | `Option<String>`    | none      | Rendered as an `h3`.                        |
| `description`  | `Option<String>`    | none      | Text under the heading.                     |
| `value`        | `Option<String>`    | none      | A headline value beside the heading.        |
| `summary`      | `Option<String>`    | none      | Screen reader only.                         |
| `caption`      | `Option<String>`    | none      | A visible caption, such as the data source. |
| `presentation` | `ChartPresentation` | `Default` | `Bare` removes the card chrome.             |
| `glass`        | `Glass`             | `Off`     | Needs a renderer with `backdrop-filter`.    |

```rust
rsx! {
    Chart {
        heading: "Active users",
        description: "Last 30 days",
        value: "4,210",
        caption: "Source: product analytics",
        Sparkline { values: vec![12.0, 18.0, 15.0, 22.0, 27.0] }
    }
}
```

Renderer notes: plain HTML, identical on every renderer.

## Sparkline

A compact 120 × 40 trend line for tables, stats, and inline text.

| Prop            | Type                | Default   | Notes                               |
| --------------- | ------------------- | --------- | ----------------------------------- |
| `values`        | `Vec<f64>`          | empty     | Non-finite values break the line.   |
| `area`          | `bool`              | `false`   | Fills under the line.               |
| `label`         | `String`            | `"Trend"` | Accessible name, also read as text. |
| `show_endpoint` | `bool`              | `true`    | A dot at the last point.            |
| `tone`          | `Option<ChartTone>` | `Series1` | Line color.                         |

```rust
rsx! {
    Sparkline { area: true, label: "Sign-ups this week", tone: ChartTone::Success, values: vec![3.0, 5.0, 4.0, 8.0] }
}
```

Renderer notes: on Dioxus Native the line uses SVG default colors (see the shared notes); the
endpoint dot is HTML and keeps its tone.

## BarChart

Grouped or stacked bars, vertical or horizontal, with a legend, a data table, and optional datum
activation.

| Prop                              | Type                                         | Default              | Notes                                                                                                            |
| --------------------------------- | -------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `series`                          | `Vec<ChartSeries>`                           | empty                | Categories come from every series, in first-seen order.                                                          |
| `layout`                          | `BarChartLayout`                             | `Grouped`            | `Stacked` stacks positive values up and negative values down.                                                    |
| `orientation`                     | `BarChartOrientation`                        | `Vertical`           | `Horizontal` puts categories on the left.                                                                        |
| `category_width`                  | `Option<f64>`                                | `160`                | Label column of horizontal bars, 64 to 240.                                                                      |
| `format_value`, `format_category` | `Option<Callback<…>>`                        | `String(x)`          | Axis, tooltip, and table text. Without it, axis ticks use grouped `en-US` numbers, compact past five characters. |
| `empty_label`                     | `Option<String>`                             | `labels.empty`       | Shown without data.                                                                                              |
| `show_legend`                     | `Option<bool>`                               | more than one series |                                                                                                                  |
| `show_table`                      | `bool`                                       | `true`               | Collapsible data table.                                                                                          |
| `on_datum_activate`               | `Option<EventHandler<ChartDatumActivation>>` | none                 | Click a bar or use the action menu.                                                                              |

```rust
let mut picked = use_signal(String::new);

rsx! {
    BarChart {
        heading: "Revenue",
        layout: BarChartLayout::Stacked,
        series: vec![
            ChartSeries::new("online", "Online", [ChartDatum::new("Q1", 42.0), ChartDatum::new("Q2", 58.0)]),
            ChartSeries::new("retail", "Retail", [ChartDatum::new("Q1", 30.0), ChartDatum::new("Q2", 21.0)]),
        ],
        on_datum_activate: move |detail: ChartDatumActivation| picked.set(detail.serialize()),
    }
    p { "{picked}" }
}
```

Renderer notes: see the shared notes for SVG on Dioxus Native and the activation adapter value.

## LineChart

Lines and areas over categories, numbers, or dates, with optional keyboard and pointer
inspection.

| Prop                 | Type                                         | Default       | Notes                                                                      |
| -------------------- | -------------------------------------------- | ------------- | -------------------------------------------------------------------------- |
| `series`             | `Vec<ChartSeries>`                           | empty         | Missing values break the line.                                             |
| `area`               | `bool`                                       | `false`       | Fills under each line.                                                     |
| `markers`            | `LineChartMarkers`                           | `Auto`        | `All`, `None`, `Every(n)`, or `true`/`false`.                              |
| `x_scale`            | `LineChartScale`                             | `Categorical` | `Linear` for numbers, `Time` for ISO dates or timestamps.                  |
| `domain`, `x_domain` | `Option<ChartBounds>`                        | from the data | Finite bounds are kept; automatic y bounds round outward to the next tick. |
| `width`, `height`    | `Option<f64>`                                | 640 × 240     | `viewBox` size, at least 240.                                              |
| `reference_value`    | `Option<f64>`                                | none          | A dashed reference line.                                                   |
| `annotations`        | `Vec<LineChartAnnotation>`                   | empty         | `LineChartAnnotation::y(id, label, value)` or `::x(id, label, x)`.         |
| `interactive`        | `bool`                                       | `false`       | Inspection panel, crosshair, live announcements, and series toggles.       |
| `sync_group`         | `Option<String>`                             | none          | Charts in a group move their cursor together.                              |
| `cursor`             | `Option<LineChartCursor>`                    | uncontrolled  | `At(x)` or `Cleared` controls the cursor.                                  |
| `on_cursor_change`   | `Option<EventHandler<Option<ChartX>>>`       | none          | Called on every inspection move.                                           |
| `on_datum_activate`  | `Option<EventHandler<ChartDatumActivation>>` | none          |                                                                            |

```rust
let mut inspected = use_signal(|| None::<ChartX>);

rsx! {
    LineChart {
        heading: "Weekly revenue",
        interactive: true,
        reference_value: 50.0,
        on_cursor_change: move |x| inspected.set(x),
        series: vec![ChartSeries::new(
            "revenue",
            "Revenue",
            [ChartDatum::new("Mon", 42.0), ChartDatum::new("Tue", 58.0), ChartDatum::new("Wed", 51.0)],
        )],
    }
}
```

Keyboard: focus the plot, then use Left and Right to step, Home and End to jump, and Escape to
dismiss. Each keyboard move is announced through a polite live region.

Renderer notes: inspection state lives in Rust signals, so the keyboard path works on every
renderer. Pointer hover and press map the pointer into the SVG with the element's client
rectangle and place the panel beside the point; Dioxus Native reports neither pointer events
nor element geometry, so there only the keyboard path inspects points. lumen-react scrolls an
overflowing plot to reveal the selected point; lumen-dioxus does not. Time-scale date-times
without an offset are read as UTC (JavaScript uses the device time zone), and only ISO 8601
strings are parsed. The series toggles are disabled in server-rendered markup and enabled once
the client mounts, like lumen-react's progressive enhancement.

## PieChart

Shares of a whole as a donut or a pie, with a legend and a share table.

| Prop                           | Type                                         | Default              | Notes                                           |
| ------------------------------ | -------------------------------------------- | -------------------- | ----------------------------------------------- |
| `series`                       | `ChartSeries`                                | empty `"pie"` series | Only finite, positive values are drawn.         |
| `variant`                      | `PieChartVariant`                            | `Donut`              | `Pie` fills the circle.                         |
| `center_value`, `center_label` | `Option<String>`                             | none                 | Donut center text, also read by screen readers. |
| `value_formatter`              | `Option<Callback<f64, String>>`              | `String(value)`      |                                                 |
| `show_legend`, `show_table`    | `bool`                                       | `true`               |                                                 |
| `on_datum_activate`            | `Option<EventHandler<ChartDatumActivation>>` | none                 |                                                 |

```rust
rsx! {
    PieChart {
        heading: "Traffic sources",
        center_value: "79.4k",
        center_label: "Visits",
        series: ChartSeries::new(
            "traffic",
            "Traffic",
            [ChartDatum::new("Direct", 48.0), ChartDatum::new("Search", 31.0), ChartDatum::new("Social", 12.0)],
        ),
    }
}
```

Renderer notes: shares are formatted like `Intl.NumberFormat('en-US', { style: 'percent' })`
(one decimal below 1%). The donut center is HTML and renders on every renderer.

## ScatterChart

Points and bubbles on two numeric axes, with reference lines and regions.

| Prop                       | Type                                         | Default            | Notes                                                                                 |
| -------------------------- | -------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------- |
| `series`                   | `Vec<ChartSeries>`                           | empty              | `x` is numeric (or an ISO date on `Time`); `size` draws bubbles.                      |
| `x_scale`                  | `ScatterChartScale`                          | `Linear`           | `Log` skips non-positive x values.                                                    |
| `domain`, `x_domain`       | `Option<ChartBounds>`                        | padded data extent | Explicit bounds crop exactly; automatic linear bounds round outward to the next tick. |
| `references`               | `Vec<ScatterChartReference>`                 | empty              | `x` or `y` draws a line; `x_end` and `y_end` make a region.                           |
| `format_value`, `format_y` | `Option<Callback<f64, String>>`              | `String(value)`    | `format_y` defaults to `format_value`.                                                |
| `format_x`                 | `Option<Callback<ChartX, String>>`           | `String(x)`        |                                                                                       |
| `on_datum_activate`        | `Option<EventHandler<ChartDatumActivation>>` | none               |                                                                                       |

```rust
rsx! {
    ScatterChart {
        heading: "Deal size and cycle length",
        references: vec![ScatterChartReference {
            id: "target".into(),
            label: "Target cycle".into(),
            y: Some(30.0),
            ..ScatterChartReference::default()
        }],
        series: vec![ChartSeries::new(
            "deals",
            "Deals",
            [ChartDatum::new(120, 45.0).with_size(80.0), ChartDatum::new(40, 21.0).with_size(20.0)],
        )],
    }
}
```

Renderer notes: an invalid domain renders the invalid-data status (lumen-react throws).

## Heatmap

A grid of values colored on a sequential or diverging scale, with a color legend.

| Prop                        | Type                                         | Default       | Notes                                                                 |
| --------------------------- | -------------------------------------------- | ------------- | --------------------------------------------------------------------- |
| `data`                      | `Vec<HeatmapDatum>`                          | empty         | `HeatmapDatum::new(x, y, value)`; the first cell wins per coordinate. |
| `color_scale`               | `HeatmapColorScale`                          | `Sequential`  | `Diverging` centers on `midpoint`.                                    |
| `midpoint`                  | `f64`                                        | `0`           |                                                                       |
| `domain`                    | `Option<ChartBounds>`                        | from the data |                                                                       |
| `show_legend`, `show_table` | `bool`                                       | `true`        |                                                                       |
| `on_datum_activate`         | `Option<EventHandler<ChartDatumActivation>>` | none          | Available cells only.                                                 |

```rust
rsx! {
    Heatmap {
        heading: "Incidents by shift",
        color_scale: HeatmapColorScale::Diverging,
        data: vec![
            HeatmapDatum::new("Mon", "Morning", 3.0),
            HeatmapDatum::new("Mon", "Evening", -2.0),
            HeatmapDatum::new("Tue", "Morning", None),
        ],
    }
}
```

Renderer notes: cell fills use CSS `color-mix()` from the chart tokens, which needs a renderer that
supports it; missing cells are marked with `×`.

## RangeChart

Low-to-high intervals across categories, joined into a band.

| Prop                | Type                                         | Default         | Notes                                                                             |
| ------------------- | -------------------------------------------- | --------------- | --------------------------------------------------------------------------------- |
| `data`              | `Vec<RangeChartDatum>`                       | empty           | `RangeChartDatum::new(x, low, high)`; a missing bound breaks the band.            |
| `tone`              | `ChartTone`                                  | `Series1`       | Band color.                                                                       |
| `format_value`      | `Option<Callback<f64, String>>`              | `String(value)` | Without it, axis ticks use grouped `en-US` numbers, compact past five characters. |
| `show_table`        | `bool`                                       | `true`          | Lists every row, including incomplete ones.                                       |
| `on_datum_activate` | `Option<EventHandler<ChartDatumActivation>>` | none            |                                                                                   |

```rust
rsx! {
    RangeChart {
        heading: "Daily temperature",
        tone: ChartTone::Warning,
        data: vec![
            RangeChartDatum::new("Mon", 9.0, 18.0),
            RangeChartDatum::new("Tue", 11.0, 21.0),
            RangeChartDatum::new("Wed", 10.0, 17.0),
        ],
    }
}
```

## ComboChart

Bars, lines, and areas on one shared value scale.

| Prop                        | Type                                         | Default         | Notes                                                                             |
| --------------------------- | -------------------------------------------- | --------------- | --------------------------------------------------------------------------------- |
| `series`                    | `Vec<ComboChartSeries>`                      | empty           | `ComboChartSeries::bar(series)`, `::line(series)`, or `::area(series)`.           |
| `format_value`              | `Option<Callback<f64, String>>`              | `String(value)` | Without it, axis ticks use grouped `en-US` numbers, compact past five characters. |
| `show_legend`, `show_table` | `bool`                                       | `true`          |                                                                                   |
| `on_datum_activate`         | `Option<EventHandler<ChartDatumActivation>>` | none            |                                                                                   |

```rust
rsx! {
    ComboChart {
        heading: "Revenue and margin",
        series: vec![
            ComboChartSeries::bar(ChartSeries::new("revenue", "Revenue", [ChartDatum::new("Q1", 42.0), ChartDatum::new("Q2", 58.0)])),
            ComboChartSeries::line(ChartSeries::new("margin", "Margin", [ChartDatum::new("Q1", 12.0), ChartDatum::new("Q2", 20.0)])),
        ],
    }
}
```

## CalendarHeatmap

A grid of days between two ISO dates, grouped into week columns and shaded by value.

| Prop                     | Type                               | Default         | Notes                                                      |
| ------------------------ | ---------------------------------- | --------------- | ---------------------------------------------------------- |
| `data`                   | `Vec<CalendarHeatmapDatum>`        | empty           | One entry per day; each date must fall in the range, once. |
| `start_date`, `end_date` | `String`                           | required        | Strict `YYYY-MM-DD`; at most 3,660 days.                   |
| `week_starts_on`         | `CalendarHeatmapWeekStart`         | `Sunday`        | `Monday` starts columns on Monday.                         |
| `domain`                 | `Option<ChartDomain>`              | data extent     | Must enclose every value.                                  |
| `format_value`           | `Option<Callback<f64, String>>`    | `String(value)` | Formats values in tooltips, legend, and table.             |
| `format_date`            | `Option<Callback<String, String>>` | the ISO date    | Formats dates in the range, tooltips, and table.           |
| `weekday_labels`         | `Option<Vec<String>>`              | `Sun`…`Sat`     | Seven labels indexed Sunday through Saturday.              |
| `month_labels`           | `Option<Vec<String>>`              | `Jan`…`Dec`     | Twelve short month names, January first, for the axis.     |
| `show_table`             | `bool`                             | `true`          | When `false`, a screen reader list carries the values.     |

```rust
rsx! {
    CalendarHeatmap {
        heading: "Deployments",
        start_date: "2024-02-26",
        end_date: "2024-03-10",
        data: vec![
            CalendarHeatmapDatum::new("2024-02-26", 3.0),
            CalendarHeatmapDatum::new("2024-02-29", 7.0),
            CalendarHeatmapDatum::new("2024-03-04", None),
        ],
    }
}
```

Renderer notes: the markup matches lumen-react, including the cell class string. Dioxus Native (Blitz) draws inline SVG as an image built from the element's own markup, so
Lumen's stylesheet does not reach the SVG marks there; the legend, summary, and table still carry
the data. Invalid input
(an unparsable or out-of-range date, a duplicate date, a non-finite value, or a domain that does
not enclose the values) renders the invalid-data status instead of a partial chart. Dates are
calendar days in UTC, independent of the device time zone.

The axis names each month once, under the week column of its first day in the range. A partial
first or last month without two columns of room is left unnamed so names never overlap. Month names
are English by default because JavaScript `Intl` is not available on every renderer; pass
`month_labels` to localize them, as lumen-react does from the chart's `lang`.

## FunnelChart

Stage-by-stage drop-off, with bars sized relative to the largest stage.

| Prop           | Type                            | Default         | Notes                                                                |
| -------------- | ------------------------------- | --------------- | -------------------------------------------------------------------- |
| `data`         | `Vec<FunnelChartDatum>`         | empty           | Non-blank unique ids and labels; values are zero or more, or `None`. |
| `format_value` | `Option<Callback<f64, String>>` | `String(value)` | Formats stage values.                                                |
| `labels`       | `Option<ChartLabels>`           | English         | Empty, invalid, and table text.                                      |
| `show_table`   | `bool`                          | `true`          | The collapsible data table.                                          |

```rust
rsx! {
    FunnelChart {
        heading: "Conversion",
        data: vec![
            FunnelChartDatum::new("visits", "Visits", 1200.0),
            FunnelChartDatum::new("leads", "Sign-ups", 300.0),
            FunnelChartDatum::new("paid", "Paid", 45.0).with_tone(ChartTone::Success),
        ],
    }
}
```

Renderer notes: the bars are styled `span` elements, so they render the same on web, desktop,
and Dioxus Native. Unknown stages show "Not available" without a bar.

## BoxPlot

Distributions side by side: whiskers, quartile box, median, and outliers on one shared scale.

| Prop               | Type                             | Default         | Notes                                                            |
| ------------------ | -------------------------------- | --------------- | ---------------------------------------------------------------- |
| `data`             | `Vec<BoxPlotDatum>`              | empty           | All five statistics in order, or none (`BoxPlotDatum::missing`). |
| `domain`           | `Option<ChartDomain>`            | data extent     | Must enclose every statistic and outlier.                        |
| `statistic_labels` | `Option<BoxPlotStatisticLabels>` | English         | Override names with struct update syntax.                        |
| `format_value`     | `Option<Callback<f64, String>>`  | `String(value)` | Formats statistics and ticks.                                    |
| `show_table`       | `bool`                           | `true`          | When `false`, a screen reader list carries the exact values.     |

```rust
rsx! {
    BoxPlot {
        heading: "Latency (ms)",
        data: vec![
            BoxPlotDatum::new("api", "API", [40.0, 120.0, 180.0, 260.0, 410.0])
                .with_outliers([520.0, 610.0]),
            BoxPlotDatum::new("web", "Web", [90.0, 110.0, 150.0, 210.0, 300.0]),
        ],
    }
}
```

Renderer notes: the track is made of positioned `span` elements and works on every renderer.
Partial or unordered statistics mark the whole chart invalid rather than dropping a row.

## BulletChart

Progress toward a goal: the actual value as a bar, the target as a marker, and optional bands.

| Prop                          | Type                            | Default                        | Notes                                           |
| ----------------------------- | ------------------------------- | ------------------------------ | ----------------------------------------------- |
| `value`                       | `Option<f64>`                   | `None`                         | The actual value; `None` reads "Not available". |
| `target`                      | `f64`                           | required                       | The goal.                                       |
| `ranges`                      | `Vec<BulletChartRange>`         | empty                          | Qualitative bands, sorted by their end.         |
| `domain`                      | `Option<ChartDomain>`           | zero through the largest value | Must include zero and every value.              |
| `value_label`, `target_label` | `String`                        | `Value`, `Target`              | Visible names.                                  |
| `tone`                        | `ChartTone`                     | `Series1`                      | The bar color.                                  |
| `format_value`                | `Option<Callback<f64, String>>` | `String(value)`                | Formats values, ticks, and bands.               |

```rust
rsx! {
    BulletChart {
        heading: "Quarterly revenue",
        value: 72.0,
        target: 80.0,
        ranges: vec![
            BulletChartRange::new(50.0, "Poor"),
            BulletChartRange::new(75.0, "Fair"),
            BulletChartRange::new(100.0, "Good").with_tone(ChartTone::Success),
        ],
    }
}
```

Renderer notes: unlike the other charts, `BulletChart` has no headline `value` prop, because
`value` is the measurement. A domain that excludes zero or any value renders the invalid-data
status.

## LollipopChart

A ranking of single values: each row draws a stem from zero to a dot.

| Prop           | Type                            | Default                      | Notes                                                  |
| -------------- | ------------------------------- | ---------------------------- | ------------------------------------------------------ |
| `data`         | `Vec<ChartComparisonDatum>`     | empty                        | Unique non-blank ids and labels; values may be `None`. |
| `domain`       | `Option<ChartDomain>`           | zero through the data extent | Must enclose every value.                              |
| `value_label`  | `Option<String>`                | `Value`                      | The value column name.                                 |
| `format_value` | `Option<Callback<f64, String>>` | `String(value)`              | Formats values and ticks.                              |
| `show_table`   | `bool`                          | `true`                       | The collapsible data table.                            |

```rust
rsx! {
    LollipopChart {
        heading: "Satisfaction by region",
        data: vec![
            ChartComparisonDatum::new("north", "North", 64.0),
            ChartComparisonDatum::new("south", "South", -12.0),
            ChartComparisonDatum::new("west", "West", None),
        ],
    }
}
```

Renderer notes: there is no default summary, like lumen-react; pass `summary` for screen readers
when the heading is not enough. `reference` values are ignored.

## DumbbellChart

Before-and-after pairs: each row connects a reference dot to the current value.

| Prop              | Type                            | Default                            | Notes                                  |
| ----------------- | ------------------------------- | ---------------------------------- | -------------------------------------- |
| `data`            | `Vec<ChartComparisonDatum>`     | empty                              | Set `reference` with `with_reference`. |
| `domain`          | `Option<ChartDomain>`           | zero through values and references | Must enclose both.                     |
| `reference_label` | `String`                        | `Before`                           | The reference column name.             |
| `value_label`     | `Option<String>`                | `Value`                            | The value column name.                 |
| `format_value`    | `Option<Callback<f64, String>>` | `String(value)`                    | Formats values and ticks.              |

```rust
rsx! {
    DumbbellChart {
        heading: "Regional change",
        value_label: "After",
        data: vec![
            ChartComparisonDatum::new("north", "North", 64.0).with_reference(40.0),
            ChartComparisonDatum::new("south", "South", 31.0).with_reference(52.0),
        ],
    }
}
```

Renderer notes: a row with a missing value or reference shows "Not available" and draws only the
known dot. The markup matches lumen-react on every renderer.

## Histogram

A distribution over application-supplied bins; bar widths follow the bin boundaries.

| Prop              | Type                            | Default                        | Notes                                                                                                       |
| ----------------- | ------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `bins`            | `Vec<HistogramBin>`             | empty                          | Sorted by start; must not overlap.                                                                          |
| `frequency`       | `HistogramFrequency`            | `Count`                        | `Density` divides by the bin width and allows unequal widths.                                               |
| `tone`            | `ChartTone`                     | `Series1`                      | The bar color.                                                                                              |
| `value_label`     | `Option<String>`                | `Count` or `Frequency density` | The value axis title.                                                                                       |
| `format_boundary` | `Option<Callback<f64, String>>` | grouped `en-US`                | Formats bin boundaries and default bin labels; compact past five characters (`0–5K`).                       |
| `format_value`    | `Option<Callback<f64, String>>` | `String(value)`                | Formats values and ticks. Without it, axis ticks use grouped `en-US` numbers, compact past five characters. |

```rust
rsx! {
    Histogram {
        heading: "Response times",
        bins: vec![
            HistogramBin::new(0.0, 100.0, 12.0),
            HistogramBin::new(100.0, 200.0, 30.0),
            HistogramBin::new(200.0, 300.0, 9.0),
        ],
    }
}
```

Renderer notes: unequal widths with `Count`, overlapping or empty bins, negative counts, and
non-finite numbers render the invalid-data status. Dioxus Native (Blitz) draws inline SVG as an image built from the element's own markup, so
Lumen's stylesheet does not reach the SVG marks there; the legend, summary, and table still carry
the data.

## WaterfallChart

Running totals: each step spans from the previous balance to the new one, with connectors.

| Prop           | Type                            | Default         | Notes                                                                                                                    |
| -------------- | ------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `data`         | `Vec<WaterfallChartDatum>`      | empty           | `WaterfallChartDatum::delta` changes the balance; `total` resets it.                                                     |
| `value_label`  | `Option<String>`                | `Value`         | The value axis title.                                                                                                    |
| `format_value` | `Option<Callback<f64, String>>` | `String(value)` | Formats values, ticks, and boundaries. Without it, axis ticks use grouped `en-US` numbers, compact past five characters. |
| `show_table`   | `bool`                          | `true`          | The collapsible data table.                                                                                              |

```rust
rsx! {
    WaterfallChart {
        heading: "Cash flow",
        data: vec![
            WaterfallChartDatum::total("open", "Opening", 120.0),
            WaterfallChartDatum::delta("sales", "Sales", 45.0),
            WaterfallChartDatum::delta("refunds", "Refunds", -18.0),
            WaterfallChartDatum::total("close", "Closing", 147.0),
        ],
    }
}
```

Renderer notes: default tones are series-1 for totals, series-2 for increases, and series-5 for
decreases. A duplicate id, a non-finite value, or an overflowing balance marks the chart invalid,
because dropping one step would misstate every later balance. Dioxus Native (Blitz) draws inline SVG as an image built from the element's own markup, so
Lumen's stylesheet does not reach the SVG marks there; the legend, summary, and table still carry
the data.

## ChartMotion

A wrapper that marks a chart for motion between data updates.

| Prop       | Type                  | Default    | Notes                                       |
| ---------- | --------------------- | ---------- | ------------------------------------------- |
| `duration` | `ChartMotionDuration` | `Standard` | `Fast`, `Standard`, or `Slow` motion token. |
| `class`    | `Option<String>`      | none       | Classes for the wrapper `div`.              |
| `children` | `Element`             | none       | The chart to wrap.                          |

```rust
let mut visits = use_signal(|| 1200.0);

rsx! {
    ChartMotion {
        FunnelChart {
            data: vec![
                FunnelChartDatum::new("visits", "Visits", visits()),
                FunnelChartDatum::new("paid", "Paid", 45.0),
            ],
        }
    }
    Button { onclick: move |_| visits += 100.0, "Add visits" }
}
```

Renderer notes: lumen-react animates stable SVG marks between updates with the Web Animations
API, which has no Dioxus Native equivalent. lumen-dioxus renders the same `data-ui-chart-motion`
wrapper, so Lumen's CSS still fades in empty and error states (and respects reduced motion), but
marks update in place without interpolation on every renderer.
