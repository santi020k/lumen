package com.santi020k.lumen.playground.compose

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.runtime.Composable
import com.santi020k.lumen.LumenBarChart
import com.santi020k.lumen.LumenBoxPlot
import com.santi020k.lumen.LumenBoxPlotDatum
import com.santi020k.lumen.LumenBulletChart
import com.santi020k.lumen.LumenBulletRange
import com.santi020k.lumen.LumenCalendarHeatmap
import com.santi020k.lumen.LumenCalendarHeatmapDatum
import com.santi020k.lumen.LumenChartDatum
import com.santi020k.lumen.LumenChartLabels
import com.santi020k.lumen.LumenChartSeries
import com.santi020k.lumen.LumenChartTone
import com.santi020k.lumen.LumenChartX
import com.santi020k.lumen.LumenColorScale
import com.santi020k.lumen.LumenColorScaleStop
import com.santi020k.lumen.LumenComboChart
import com.santi020k.lumen.LumenComboMark
import com.santi020k.lumen.LumenComparisonDatum
import com.santi020k.lumen.LumenDataLegend
import com.santi020k.lumen.LumenDataLegendItem
import com.santi020k.lumen.LumenDataLegendOrientation
import com.santi020k.lumen.LumenDumbbellChart
import com.santi020k.lumen.LumenFunnelChart
import com.santi020k.lumen.LumenFunnelDatum
import com.santi020k.lumen.LumenGaugeChart
import com.santi020k.lumen.LumenHeatmap
import com.santi020k.lumen.LumenHeatmapColorScale
import com.santi020k.lumen.LumenHeatmapDatum
import com.santi020k.lumen.LumenHistogram
import com.santi020k.lumen.LumenHistogramBin
import com.santi020k.lumen.LumenLineChart
import com.santi020k.lumen.LumenLollipopChart
import com.santi020k.lumen.LumenMetricComparisonCard
import com.santi020k.lumen.LumenMetricImprovement
import com.santi020k.lumen.LumenPieChart
import com.santi020k.lumen.LumenProgressRing
import com.santi020k.lumen.LumenRadarChart
import com.santi020k.lumen.LumenRangeChart
import com.santi020k.lumen.LumenRangeDatum
import com.santi020k.lumen.LumenScatterChart
import com.santi020k.lumen.LumenSlopeChart
import com.santi020k.lumen.LumenSlopeDatum
import com.santi020k.lumen.LumenSpacing
import com.santi020k.lumen.LumenSparkline
import com.santi020k.lumen.LumenSummaryDatum
import com.santi020k.lumen.LumenText
import com.santi020k.lumen.LumenTextTone
import com.santi020k.lumen.LumenTextVariant
import com.santi020k.lumen.LumenTreemap
import com.santi020k.lumen.LumenWaffleChart
import com.santi020k.lumen.LumenWaterfallChart
import com.santi020k.lumen.LumenWaterfallDatum
import com.santi020k.lumen.LumenWaterfallKind

internal val chartExampleNames = setOf(
    "Sparkline", "Line chart", "Bar chart", "Pie chart", "Scatter chart",
    "Waterfall chart", "Lollipop chart", "Dumbbell chart", "Bullet chart", "Histogram",
    "Calendar heatmap", "Funnel chart", "Box plot", "Heatmap", "Range chart",
    "Combo chart", "Waffle chart", "Slope chart", "Data legend", "Radar chart",
    "Treemap", "Color scale", "Gauge chart", "Progress ring", "Metric comparison card"
)

@Composable
internal fun ChartExample(visibleNames: Set<String>) {
    if ("Sparkline" in visibleNames) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Xs)) {
            LumenText("Weekly adoption", variant = LumenTextVariant.Label)
            LumenText("35 projects · up 12 this week", variant = LumenTextVariant.Caption, tone = LumenTextTone.Muted)
            LumenSparkline(values = listOf(12.0, 18.0, 16.0, 22.0, 19.0, 27.0, 35.0), label = "Weekly adoption trend", area = true)
        }
    }
    if ("Line chart" in visibleNames) {
        LumenLineChart(
            label = "Weekly adoption chart",
            heading = "Weekly adoption",
            description = "Projects and teams using Lumen · Wednesday not reported",
            area = true,
            series = listOf(
                LumenChartSeries(
                    id = "adoption",
                    label = "Projects",
                    data = listOf(
                        LumenChartDatum("mon", LumenChartX.Category("Mon"), 18.0),
                        LumenChartDatum("tue", LumenChartX.Category("Tue"), 26.0),
                        LumenChartDatum("wed", LumenChartX.Category("Wed"), null),
                        LumenChartDatum("thu", LumenChartX.Category("Thu"), 41.0),
                        LumenChartDatum("fri", LumenChartX.Category("Fri"), 53.0)
                    )
                ),
                LumenChartSeries(
                    id = "teams",
                    label = "Teams",
                    data = listOf(
                        LumenChartDatum("teams-mon", LumenChartX.Category("Mon"), 9.0),
                        LumenChartDatum("teams-tue", LumenChartX.Category("Tue"), 14.0),
                        LumenChartDatum("teams-wed", LumenChartX.Category("Wed"), 17.0),
                        LumenChartDatum("teams-thu", LumenChartX.Category("Thu"), 22.0),
                        LumenChartDatum("teams-fri", LumenChartX.Category("Fri"), 29.0)
                    )
                )
            )
        )
    }
    if ("Bar chart" in visibleNames) {
        LumenBarChart(
            label = "Components by platform",
            heading = "Components by platform",
            description = "Public components per adapter",
            series = listOf(
                LumenChartSeries(
                    "components",
                    "Components",
                    listOf(
                        LumenChartDatum("web", LumenChartX.Category("Web"), 82.0),
                        LumenChartDatum("ios", LumenChartX.Category("iOS"), 61.0),
                        LumenChartDatum("android", LumenChartX.Category("Android"), 58.0)
                    )
                )
            )
        )
    }
    if ("Pie chart" in visibleNames) {
        LumenPieChart(
            label = "Issue status distribution",
            heading = "Issue status",
            description = "Share of open release issues",
            series = LumenChartSeries(
                "issues",
                "Issues",
                listOf(
                    LumenChartDatum("complete", LumenChartX.Category("Complete"), 68.0),
                    LumenChartDatum("active", LumenChartX.Category("Active"), 22.0),
                    LumenChartDatum("blocked", LumenChartX.Category("Blocked"), 10.0)
                )
            )
        )
    }
    if ("Scatter chart" in visibleNames) {
        LumenScatterChart(
            label = "Bundle size and render time",
            heading = "Bundle size and render time",
            description = "Kilobytes against milliseconds · point size is component count",
            series = listOf(
                LumenChartSeries(
                    "releases",
                    "Releases",
                    listOf(
                        LumenChartDatum("one", LumenChartX.Number(12.0), 28.0, size = 12.0),
                        LumenChartDatum("two", LumenChartX.Number(20.0), 41.0, size = 20.0),
                        LumenChartDatum("three", LumenChartX.Number(31.0), 54.0, size = 28.0)
                    )
                )
            )
        )
    }

    if ("Waterfall chart" in visibleNames) {
        LumenWaterfallChart(label = "Revenue movement", heading = "Revenue movement", description = "Opening balance to closing · USD, thousands", valueLabel = "USD, thousands", data = listOf(
            LumenWaterfallDatum("opening", "Opening", 120.0, LumenWaterfallKind.Total),
            LumenWaterfallDatum("new", "New", 85.0),
            LumenWaterfallDatum("growth", "Growth", 35.0),
            LumenWaterfallDatum("costs", "Costs", -45.0),
            LumenWaterfallDatum("other", "Other", -10.0),
            LumenWaterfallDatum("closing", "Closing", 185.0, LumenWaterfallKind.Total)
        ))
    }
    if ("Lollipop chart" in visibleNames) {
        LumenLollipopChart(data = listOf(LumenComparisonDatum("design", "Design", 88.0, 62.0), LumenComparisonDatum("engineering", "Engineering", 91.0, 76.0), LumenComparisonDatum("support", "Support", 74.0, 81.0), LumenComparisonDatum("operations", "Operations", 83.0, 54.0)), label = "Team performance", domain = 0.0..100.0, heading = "Team performance", valueLabel = "Current")
    }
    if ("Dumbbell chart" in visibleNames) {
        LumenDumbbellChart(data = listOf(LumenComparisonDatum("design", "Design", 88.0, 62.0), LumenComparisonDatum("engineering", "Engineering", 91.0, 76.0), LumenComparisonDatum("support", "Support", 74.0, 81.0), LumenComparisonDatum("operations", "Operations", 83.0, 54.0)), label = "Progress by team", domain = 0.0..100.0, heading = "Progress by team", valueLabel = "Current")
    }
    if ("Bullet chart" in visibleNames) {
        LumenBulletChart(value = 86.0, target = 95.0, label = "Delivery performance", heading = "On-time delivery", description = "Actual performance against the service target", ranges = listOf(
            LumenBulletRange(70.0, "Developing"), LumenBulletRange(90.0, "Consistent"), LumenBulletRange(100.0, "Excellent")
        ), labels = LumenChartLabels(formatValue = { "${it.toInt()}%" }))
    }
    if ("Histogram" in visibleNames) {
        LumenHistogram(label = "Response times", heading = "Response time", description = "Distribution of requests · milliseconds", data = listOf(3, 8, 18, 34, 48, 57, 51, 37, 26, 15, 8, 3).mapIndexed { index, count ->
            LumenHistogramBin(index * 25.0, (index + 1) * 25.0, count.toDouble())
        })
    }
    if ("Calendar heatmap" in visibleNames) {
        LumenCalendarHeatmap(
            label = "Daily activity",
            heading = "Daily activity",
            description = "Contributions per day",
            startDate = "2026-01-01",
            endDate = "2026-03-31",
            data = (0 until 90).map { index ->
                val month = when {
                    index < 31 -> 1
                    index < 59 -> 2
                    else -> 3
                }
                val day = index - when (month) {
                    1 -> 0
                    2 -> 31
                    else -> 59
                } + 1
                LumenCalendarHeatmapDatum(
                    "2026-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}",
                    if (index % 17 == 5) null else ((index * 7) % 30).toDouble()
                )
            }
        )
    }
    if ("Funnel chart" in visibleNames) {
        LumenFunnelChart(label = "Signup stages", heading = "Signup stages", data = listOf(LumenFunnelDatum("visits", "Visits", 1200.0), LumenFunnelDatum("started", "Started", 720.0), LumenFunnelDatum("completed", "Completed", 360.0)))
    }
    if ("Box plot" in visibleNames) {
        LumenBoxPlot(label = "Response time distribution", heading = "Response time distribution", description = "Milliseconds · supplied five-number summaries", data = listOf(LumenBoxPlotDatum("api", "API", 12.0, 24.0, 35.0, 48.0, 70.0, listOf(95.0)), LumenBoxPlotDatum("worker", "Worker", 18.0, 30.0, 46.0, 64.0, 90.0, listOf(110.0))))
    }
    if ("Heatmap" in visibleNames) {
        LumenHeatmap(
            label = "Change in activity by day and hour",
            heading = "Weekly activity", description = "Change from typical activity · by day and hour",
            colorScale = LumenHeatmapColorScale.Diverging,
            labels = LumenChartLabels(formatValue = { it.toInt().toString() }),
            data = listOf("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun").flatMapIndexed { row, day ->
                (0..<12).map { column ->
                    val value = if (row == 4 && column == 6) null else if (row == 0 && column == 0) 0.0 else
                        kotlin.math.round(kotlin.math.sin((column - 3) / 2.0) * 14 + kotlin.math.cos(row.toDouble()) * 6)
                    LumenHeatmapDatum("$row-$column", "${column + 8}:00", day, value)
                }
            }
        )
    }
    if ("Range chart" in visibleNames) {
        LumenRangeChart(
            label = "Daily forecast range",
            heading = "Forecast range",
            description = "Daily low and high · °C",
            data = listOf(
                LumenRangeDatum("mon", LumenChartX.Category("Mon"), 16.0, 28.0),
                LumenRangeDatum("tue", LumenChartX.Category("Tue"), 21.0, 35.0),
                LumenRangeDatum("wed", LumenChartX.Category("Wed"), 27.0, 42.0),
                LumenRangeDatum("thu", LumenChartX.Category("Thu"), 24.0, 37.0),
                LumenRangeDatum("fri", LumenChartX.Category("Fri"), 19.0, 31.0)
            )
        )
    }
    if ("Combo chart" in visibleNames) {
        LumenComboChart(
            label = "Deployments and reliability",
            heading = "Deployments and reliability",
            description = "Monthly deployments with the reliability score",
            series = listOf(
                LumenChartSeries(
                    "deployments",
                    "Deployments",
                    listOf(
                        LumenChartDatum("dep-apr", LumenChartX.Category("Apr"), 24.0),
                        LumenChartDatum("dep-may", LumenChartX.Category("May"), 31.0),
                        LumenChartDatum("dep-jun", LumenChartX.Category("Jun"), 38.0)
                    ),
                    mark = LumenComboMark.Bar
                ),
                LumenChartSeries(
                    "reliability",
                    "Reliability",
                    listOf(
                        LumenChartDatum("rel-apr", LumenChartX.Category("Apr"), 94.0),
                        LumenChartDatum("rel-may", LumenChartX.Category("May"), 97.0),
                        LumenChartDatum("rel-jun", LumenChartX.Category("Jun"), 99.0)
                    )
                )
            )
        )
    }
    if ("Waffle chart" in visibleNames) {
        LumenWaffleChart(
            label = "Traffic sources",
            description = "Share of weekly visits · each cell is 1%",
            data = trafficSources,
            labels = LumenChartLabels(formatValue = { "${it.toInt()} visits" })
        )
    }
    if ("Slope chart" in visibleNames) {
        LumenSlopeChart(
            label = "Weekly traffic change",
            description = "Share of visits by source · last week to this week",
            beforeLabel = "Last week",
            afterLabel = "This week",
            domain = 0.0..60.0,
            data = listOf(
                LumenSlopeDatum("Search", 42.0, 48.0),
                LumenSlopeDatum("Direct", 35.0, 32.0),
                LumenSlopeDatum("Referral", 23.0, 20.0)
            ),
            labels = percentLabels
        )
    }
    if ("Data legend" in visibleNames) {
        Column(verticalArrangement = Arrangement.spacedBy(LumenSpacing.Sm)) {
            LumenText("Traffic sources", variant = LumenTextVariant.Label)
            LumenDataLegend(
                label = "Traffic sources legend",
                items = trafficSources.map { LumenDataLegendItem(it.label, value = it.value) },
                orientation = LumenDataLegendOrientation.Horizontal,
                labels = percentLabels
            )
        }
    }
    if ("Radar chart" in visibleNames) {
        LumenRadarChart(
            label = "Release readiness",
            description = "Scores out of 100 for each review area",
            data = listOf(
                LumenSummaryDatum("Accessibility", 92.0),
                LumenSummaryDatum("Performance", 78.0),
                LumenSummaryDatum("Test coverage", 85.0),
                LumenSummaryDatum("Documentation", 64.0),
                LumenSummaryDatum("Localization", 71.0)
            )
        )
    }
    if ("Treemap" in visibleNames) {
        LumenTreemap(
            label = "Storage by type",
            description = "Gigabytes used across the workspace",
            data = listOf(
                LumenSummaryDatum("Video", 28.0),
                LumenSummaryDatum("Images", 16.0),
                LumenSummaryDatum("Documents", 9.0),
                LumenSummaryDatum("Backups", 7.0),
                LumenSummaryDatum("Other", 4.0)
            ),
            labels = LumenChartLabels(formatValue = { "${it.toInt()} GB" })
        )
    }
    if ("Color scale" in visibleNames) {
        LumenColorScale(
            label = "Weekly traffic change",
            description = "Change from the previous week",
            stops = listOf(
                LumenColorScaleStop("Down", tone = LumenChartTone.Danger),
                LumenColorScaleStop("No change", tone = LumenChartTone.Neutral),
                LumenColorScaleStop("Up", tone = LumenChartTone.Success)
            )
        )
    }
    if ("Gauge chart" in visibleNames) {
        LumenGaugeChart(label = "Storage used", value = 64.0)
    }
    if ("Progress ring" in visibleNames) {
        LumenProgressRing(
            label = "Tasks complete",
            value = 18.0,
            max = 24.0,
            formatValue = { "${it.toInt()}/24" }
        )
    }
    if ("Metric comparison card" in visibleNames) {
        LumenMetricComparisonCard(
            label = "Weekly visits",
            value = 1284.0,
            previous = 1190.0,
            previousLabel = "Last week",
            improvement = LumenMetricImprovement.Higher
        )
    }
}

private val trafficSources = listOf(
    LumenSummaryDatum("Search", 48.0),
    LumenSummaryDatum("Direct", 32.0),
    LumenSummaryDatum("Referral", 20.0)
)

private val percentLabels = LumenChartLabels(formatValue = { "${it.toInt()}%" })
