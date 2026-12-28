// cspell:words Duración Alta
package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ChartComponentsTest {
    @Test
    fun customLineColorPreservesSpokenMeaningAndFallsBackToTone() {
        val theme = LumenThemeValues(LumenColors.Light, false)
        val point = LumenChartDatum("a", LumenChartX.Number(1.0), 41.0, tone = LumenChartTone.Warning, toneLabel = "Alta")
        val series = LumenChartSeries("s", "Duración", listOf(point))
        assertEquals(Color.Magenta, theme.lineMarkerColor(point, Color.Magenta))
        assertEquals(theme.colors.warning, theme.lineMarkerColor(point, null))
        assertTrue(lumenChartDataLabel(series, point).contains("Alta"))
    }

    @Test
    fun lineRangeKeepsTheBaselineUnlessItWouldHideAReadingOrReference() {
        val values = listOf(41.0, null, Double.NaN, 60.0)
        assertEquals(LumenChartDomain(0.0, 72.0), lumenLineDomain(values, 0.0..72.0))
        val automatic = lumenLineDomain(values, null)
        for (invalid in listOf(0.0..59.0, 42.0..72.0, 1.0..1.0, 0.0..Double.POSITIVE_INFINITY)) {
            assertEquals(automatic, lumenLineDomain(values, invalid))
        }
    }

    @Test
    fun continuousLinesUseElapsedDistanceAndSortCoordinatesAcrossSeries() {
        val times = listOf(60_000L, 0L, 6_000L).map(LumenChartX::Time)
        val series = LumenChartSeries("time", "Time", times.mapIndexed { index, x ->
            LumenChartDatum(index.toString(), x, index.toDouble())
        })
        val categories = lumenLineChartCategories(listOf(series))

        assertEquals(listOf(times[1], times[2], times[0]), categories)
        assertEquals(0f, lumenChartXPosition(0, categories))
        assertEquals(0.1f, lumenChartXPosition(1, categories))
        assertEquals(1f, lumenChartXPosition(2, categories))
        assertEquals(0.5f, lumenChartXPosition(0, listOf(times[0])))
        assertEquals(0.5f, lumenChartCategoryPosition(0, 1, false))
    }

    @Test
    fun continuousNumbersPreserveGapsAndExcludeNonfiniteCoordinates() {
        val series = LumenChartSeries("values", "Values", listOf(
            LumenChartDatum("last", LumenChartX.Number(20.0), 2.0),
            LumenChartDatum("first", LumenChartX.Number(0.0), 1.0),
            LumenChartDatum("gap", LumenChartX.Number(2.0), null),
            LumenChartDatum("invalid", LumenChartX.Number(Double.NaN), 3.0)
        ))
        val categories = lumenLineChartCategories(listOf(series))

        assertEquals(3, categories.size)
        assertEquals(0.1f, lumenChartXPosition(1, categories))
        assertEquals(listOf(listOf(0), listOf(2)), lumenLineValueSegments(series, categories).map {
            segment -> segment.map(LumenIndexedChartValue::categoryIndex)
        })
        assertEquals(0.5f, lumenChartXPosition(1, listOf(
            LumenChartX.Number(-Double.MAX_VALUE), LumenChartX.Number(0.0),
            LumenChartX.Number(Double.MAX_VALUE)
        )))
    }

    @Test
    fun mixedCoordinatesAndComboMarksRemainCategorical() {
        val categories = listOf(LumenChartX.Category("Start"), LumenChartX.Number(2.0), LumenChartX.Time(20))
        assertEquals(0.5f, lumenChartXPosition(1, categories))
        assertEquals(1f / 6f, lumenChartXPosition(0, categories, true))
        assertEquals(0.5f, lumenChartXPosition(1, listOf(
            LumenChartX.Number(0.0), LumenChartX.Number(2.0), LumenChartX.Number(20.0)
        ), true))
    }

    @Test
    fun dataAlternativesUseApplicationFormattersAndPreserveMissingValues() {
        val series = LumenChartSeries("temperature", "Temperature", emptyList())
        val labels = LumenChartLabels(
            notAvailable = "Missing",
            formatX = { "10:30" },
            formatValue = { value -> "${value.toInt()} degrees" }
        )
        assertEquals("10:30, Temperature: 24 degrees", lumenChartDataLabel(
            series, LumenChartDatum("one", LumenChartX.Time(0), 24.0), labels
        ))
        assertEquals("10:30, Temperature: Missing", lumenChartDataLabel(
            series, LumenChartDatum("one", LumenChartX.Time(0), null), labels
        ))
        assertTrue(LumenChartX.Time(0).label != LumenChartX.Time(60_000).label)
    }

    @Test
    fun chartFoundationsMatchSharedLightAndDarkTokens() {
        assertEquals(LumenChartColors.Light.series1, LumenThemeValues(LumenColors.Light, false).chartColors.series1)
        assertEquals(LumenChartColors.Dark.series1, LumenThemeValues(LumenColors.Dark, true).chartColors.series1)
        assertTrue(LumenChartMetrics.SeriesStrokeWidth > LumenChartMetrics.GridStrokeWidth)
    }

    @Test
    fun chartSummariesReportAvailableAndMissingValues() {
        val summary = LumenChartSummary.resolve(
            listOf(
                LumenChartSeries(
                    id = "revenue",
                    label = "Revenue",
                    data = listOf(
                        LumenChartDatum("jan", LumenChartX.Category("January"), 10.0),
                        LumenChartDatum("feb", LumenChartX.Category("February"), null),
                        LumenChartDatum("mar", LumenChartX.Category("March"), 30.0)
                    )
                )
            )
        )

        assertEquals(2, summary.availablePointCount)
        assertEquals(1, summary.missingPointCount)
        assertEquals(10.0, summary.minimum)
        assertEquals(30.0, summary.maximum)
        assertTrue(summary.spokenDescription.contains("1 missing value"))
    }

    @Test
    fun chartSummariesTreatNonfiniteAndEmptyValuesAsMissing() {
        val summary = LumenChartSummary.resolve(
            listOf(
                LumenChartSeries(
                    id = "quality",
                    label = "Quality",
                    data = listOf(
                        LumenChartDatum("negative", LumenChartX.Number(-1.0), -8.0),
                        LumenChartDatum("nan", LumenChartX.Number(0.0), Double.NaN),
                        LumenChartDatum("infinite", LumenChartX.Number(1.0), Double.POSITIVE_INFINITY)
                    )
                )
            )
        )
        val empty = LumenChartSummary.resolve(emptyList())

        assertEquals(1, summary.availablePointCount)
        assertEquals(2, summary.missingPointCount)
        assertEquals(-8.0, summary.minimum)
        assertEquals(-8.0, summary.maximum)
        assertEquals("No chart data available.", empty.spokenDescription)
    }

    @Test
    fun chartCategoriesAndValuesAlignByIdentityInsteadOfSeriesPosition() {
        val january = LumenChartX.Category("January")
        val february = LumenChartX.Category("February")
        val revenue = LumenChartSeries(
            id = "revenue",
            label = "Revenue",
            data = listOf(
                LumenChartDatum("jan-revenue", january, 10.0),
                LumenChartDatum("feb-revenue", february, 20.0)
            ),
            mark = LumenComboMark.Bar
        )
        val margin = LumenChartSeries(
            id = "margin",
            label = "Margin",
            data = listOf(LumenChartDatum("feb-margin", february, 5.0)),
            mark = LumenComboMark.Bar
        )
        val categories = lumenChartCategories(listOf(revenue, margin))

        assertEquals(listOf(january, february), categories)
        assertEquals(null, lumenChartValue(margin, january))
        assertEquals(5.0, lumenChartValue(margin, february))
    }

    @Test
    fun lineAndRangeGeometrySplitAtMissingObservations() {
        val categories = listOf("Monday", "Tuesday", "Wednesday").map(LumenChartX::Category)
        val series = LumenChartSeries(
            id = "temperature",
            label = "Temperature",
            data = listOf(
                LumenChartDatum("mon", categories[0], 4.0),
                LumenChartDatum("tue", categories[1], null),
                LumenChartDatum("wed", categories[2], 8.0)
            )
        )
        val ranges = listOf(
            LumenRangeDatum("mon", categories[0], 2.0, 6.0),
            LumenRangeDatum("tue", categories[1], null, 7.0),
            LumenRangeDatum("wed", categories[2], 5.0, 10.0)
        )

        assertEquals(
            listOf(listOf(0), listOf(2)),
            lumenLineValueSegments(series, categories).map { segment ->
                segment.map(LumenIndexedChartValue::categoryIndex)
            }
        )
        assertEquals(
            listOf(listOf(0), listOf(2)),
            lumenRangeValueSegments(ranges).map { segment ->
                segment.map(LumenIndexedRangeValue::categoryIndex)
            }
        )
    }

    @Test
    fun heatmapsOmitUnavailableCellsAndComboPositionsUseBandCenters() {
        val heatmap = listOf(
            LumenHeatmapDatum("finite", "Mon", "AM", 8.0),
            LumenHeatmapDatum("missing", "Tue", "AM", null),
            LumenHeatmapDatum("infinite", "Wed", "AM", Double.POSITIVE_INFINITY)
        )

        assertEquals(listOf("finite"), lumenAvailableHeatmapData(heatmap).map(LumenHeatmapDatum::id))
        assertEquals("1 heatmap cell.", lumenHeatmapSummary(heatmap))
        assertEquals("No chart data available.", lumenHeatmapSummary(heatmap.drop(1)))
        assertEquals(1f / 6f, lumenChartCategoryPosition(0, 3, centerInBand = true))
        assertEquals(0.5f, lumenChartCategoryPosition(1, 3, centerInBand = true))
        assertEquals(5f / 6f, lumenChartCategoryPosition(2, 3, centerInBand = true))
    }

    @Test
    fun scatterDataLabelsExposeBubbleSize() {
        val series = LumenChartSeries(
            id = "quality",
            label = "Quality",
            data = emptyList()
        )
        val datum = LumenChartDatum("aug", LumenChartX.Number(1.0), 98.0, size = 64.0)

        assertEquals("1, Quality: 98, Size: 64", lumenChartDataLabel(series, datum, includeSize = true))
    }

    @Test
    fun scatterChartsExcludeInvalidPointsAndNegativeBubbleSizes() {
        val series = listOf(
            LumenChartSeries(
                id = "quality",
                label = "Quality",
                data = listOf(
                    LumenChartDatum("valid", LumenChartX.Number(0.0), 1.0, size = 1.0),
                    LumenChartDatum("invalid-x", LumenChartX.Number(Double.NaN), 1_000.0, size = 1_000.0),
                    LumenChartDatum("negative-size", LumenChartX.Number(1.0), 2.0, size = -1_000.0),
                    LumenChartDatum("large", LumenChartX.Number(2.0), 3.0, size = 2.0)
                )
            )
        )
        val available = lumenAvailableScatterSeries(series)

        assertEquals(listOf("valid", "negative-size", "large"), available.single().data.map(LumenChartDatum::id))
        assertEquals(listOf(1.0, 2.0), lumenScatterSizeValues(available))
        assertTrue(lumenScatterSummary(series).contains("Values range from 1 to 3"))
        assertTrue(
            lumenChartDataLabel(series.single(), series.single().data[2], includeSize = true)
                .endsWith("Size: Not available")
        )
    }

    @Test
    fun pieAndRangeSummariesCountOnlyAvailableMarks() {
        val pie = LumenChartSeries(
            id = "share",
            label = "Share",
            data = listOf(
                LumenChartDatum("positive", LumenChartX.Category("Positive"), 8.0),
                LumenChartDatum("zero", LumenChartX.Category("Zero"), 0.0),
                LumenChartDatum("negative", LumenChartX.Category("Negative"), -2.0)
            )
        )
        val ranges = listOf(
            LumenRangeDatum("available", LumenChartX.Category("Available"), 2.0, 8.0),
            LumenRangeDatum("missing", LumenChartX.Category("Missing"), null, 4.0)
        )

        assertEquals(listOf("positive"), lumenAvailablePieData(pie.data).map(LumenChartDatum::id))
        assertTrue(lumenPieSummary(pie).contains("1 point"))
        assertEquals("1 range.", lumenRangeSummary(ranges))
        assertEquals("No chart data available.", lumenRangeSummary(ranges.drop(1)))
        assertEquals(listOf(2.0, 8.0), lumenRangeDomainValues(ranges))
    }

    @Test
    fun stackedBarAxesEncloseEachCategoryTotal() {
        fun datum(id: String, category: String, value: Double?) = LumenChartDatum(id, LumenChartX.Category(category), value)
        val series = listOf(
            LumenChartSeries("a", "A", listOf(datum("a1", "Q1", 12.0), datum("a2", "Q2", -4.0))),
            LumenChartSeries("b", "B", listOf(datum("b1", "Q1", 9.0), datum("b2", "Q2", -7.0), datum("b3", "Q3", null)))
        )
        val stacked = lumenBarDomainValues(series, LumenBarChartLayout.Stacked)

        assertEquals(listOf(21.0, 0.0, 0.0, -11.0, 0.0, 0.0), stacked)
        assertEquals(LumenChartDomain(-20.0, 30.0), lumenChartAxisDomain(stacked))
        assertEquals(LumenChartDomain(-10.0, 15.0), lumenChartAxisDomain(lumenBarDomainValues(series, LumenBarChartLayout.Grouped)))
    }

    @Test
    fun laterLineSeriesTakeTheWebDashesAndTheFirstStaysSolid() {
        assertEquals(null, lumenChartLineDash(LumenChartTone.Series1))
        assertEquals(listOf(8f, 5f), lumenChartLineDash(LumenChartTone.Series2))
        assertEquals(listOf(3f, 4f), lumenChartLineDash(LumenChartTone.Series3))
        assertEquals(listOf(10f, 4f, 2f, 4f), lumenChartLineDash(LumenChartTone.Series4))
        assertEquals(listOf(2f, 5f), lumenChartLineDash(LumenChartTone.Series8))
        assertEquals(null, lumenChartLineDash(LumenChartTone.Brand))
    }

    @Test
    fun legendsAppearOnlyForTwoOrMoreSeriesAndComboOverlaysFollowTheBars() {
        val theme = LumenThemeValues.preset(LumenThemePreset.Default, false)
        fun series(id: String, mark: LumenComboMark) = LumenChartSeries(id, id.uppercase(), emptyList(), mark = mark)

        assertFalse(lumenChartShowsLegend(lumenSeriesLegendItems(theme, listOf(series("a", LumenComboMark.Line)))))
        assertTrue(lumenChartShowsLegend(lumenSeriesLegendItems(theme, listOf(series("a", LumenComboMark.Line), series("b", LumenComboMark.Line)))))

        val combo = lumenComboLegendItems(theme, listOf(series("line", LumenComboMark.Line), series("bar", LumenComboMark.Bar)))
        assertEquals(listOf("LINE", "BAR"), combo.map(LumenChartLegendItem::label))
        // The bar takes the first series color; the overlay line takes the second, as drawn.
        assertEquals(theme.chartColors.series2, combo[0].color)
        assertEquals(theme.chartColors.series1, combo[1].color)
    }

    @Test
    fun numericCoordinatesAndRangeRowsUseTheChartValueFormat() {
        assertEquals(lumenFormatChartValue(1_200.0), LumenChartX.Number(1_200.0).label)
        assertEquals("2", LumenChartX.Number(2.0).label)
        assertEquals("0.25", LumenChartX.Number(0.25).label)
    }
}
