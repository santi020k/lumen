package com.santi020k.lumen

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Locale

class SummaryChartModelsTest {
    private val channels = listOf(
        LumenSummaryDatum("Search", 48.0),
        LumenSummaryDatum("Direct", 32.0),
        LumenSummaryDatum("Referral", 20.0)
    )

    @Test fun largestRemainderKeepsTheTotalAndBreaksTiesInOrder() {
        assertEquals(listOf(34, 33, 33), lumenLargestRemainder(listOf(1.0, 1.0, 1.0), 100))
        assertEquals(listOf(0, 0), lumenLargestRemainder(listOf(0.0, 0.0), 100))
        assertEquals(listOf(0, 100), lumenLargestRemainder(listOf(0.0, 5.0), 100))
    }

    @Test fun waffleAssignsCellsByShareAndLeavesTheRemainderUnfilled() {
        val model = lumenWaffleModel(channels)
        assertTrue(model.valid)
        assertEquals(listOf(48, 32, 20), model.rows.map { it.cells })
        assertEquals(0, model.unfilled)
        assertEquals(listOf(LumenChartTone.Series1, LumenChartTone.Series2, LumenChartTone.Series3), model.rows.map { it.tone })

        val partial = lumenWaffleModel(listOf(LumenSummaryDatum("Done", 30.0)), total = 120.0)
        assertEquals(25, partial.rows.single().cells)
        assertEquals(75, partial.unfilled)
        assertEquals(90.0, partial.remainder, 0.0)
    }

    @Test fun waffleSeparatesEmptyFromInvalidData() {
        assertTrue(lumenWaffleModel(emptyList()).let { it.valid && it.empty })
        assertTrue(lumenWaffleModel(listOf(LumenSummaryDatum("Zero", 0.0))).let { it.valid && it.empty })
        listOf(
            lumenWaffleModel(listOf(LumenSummaryDatum("A", -1.0))),
            lumenWaffleModel(listOf(LumenSummaryDatum("A", Double.NaN))),
            lumenWaffleModel(listOf(LumenSummaryDatum(" ", 1.0))),
            lumenWaffleModel(listOf(LumenSummaryDatum("A", Double.MAX_VALUE), LumenSummaryDatum("B", Double.MAX_VALUE))),
            lumenWaffleModel(channels, total = 50.0),
            lumenWaffleModel(channels, total = Double.POSITIVE_INFINITY)
        ).forEach { assertFalse(it.valid); assertTrue(it.rows.isEmpty()) }
    }

    @Test fun slopeSharesOneDomainAndKeepsMissingEndpoints() {
        val model = lumenSlopeModel(listOf(LumenSlopeDatum("Search", 38.0, 48.0), LumenSlopeDatum("Direct", 42.0, null)))
        assertTrue(model.valid)
        assertEquals(38.0, model.minimum, 0.0)
        assertEquals(48.0, model.maximum, 0.0)
        assertEquals(1f, model.rows[0].beforePosition ?: -1f, 0f)
        assertEquals(0f, model.rows[0].afterPosition ?: -1f, 0f)
        assertNull(model.rows[1].afterPosition)
        assertNull(model.rows[1].change)
        assertEquals(10.0, model.rows[0].change ?: 0.0, 0.0)
    }

    @Test fun slopeRejectsClippingDomainsAndNonFiniteValues() {
        val data = listOf(LumenSlopeDatum("A", 10.0, 90.0))
        assertFalse(lumenSlopeModel(data, 20.0, 100.0).valid)
        assertFalse(lumenSlopeModel(data, 100.0, 0.0).valid)
        assertFalse(lumenSlopeModel(listOf(LumenSlopeDatum("A", Double.NaN, 1.0))).valid)
        assertFalse(lumenSlopeModel(listOf(LumenSlopeDatum("", 1.0, 1.0))).valid)
        assertTrue(lumenSlopeModel(listOf(LumenSlopeDatum("A", null, null))).let { it.valid && it.empty })
        val flat = lumenSlopeModel(listOf(LumenSlopeDatum("A", 0.0, 0.0)))
        assertEquals(0.0..1.0, flat.minimum..flat.maximum)
        val extreme = lumenSlopeModel(listOf(LumenSlopeDatum("A", -Double.MAX_VALUE, Double.MAX_VALUE)))
        assertFalse(extreme.valid)
    }

    @Test fun radarLimitsOnlyThePlotOnPortraitPhones() {
        assertEquals(201.3f, lumenRadarPlotLimit(412.dp, 915.dp).value, 0.1f)
        assertEquals(160.dp, lumenRadarPlotLimit(320.dp, 640.dp))
        assertEquals(384.dp, lumenRadarPlotLimit(915.dp, 412.dp))
        assertEquals(384.dp, lumenRadarPlotLimit(600.dp, 960.dp))
    }

    @Test fun radarClampsToMaxAndNeedsThreeLabeledFiniteSpokes() {
        val model = lumenRadarModel(listOf(LumenSummaryDatum("Speed", 4.0), LumenSummaryDatum("Quality", 7.0), LumenSummaryDatum("Cost", -1.0)), max = 5.0)
        assertTrue(model.valid)
        assertEquals(listOf(0.8f, 1f, 0f), model.axes.map { it.ratio })
        assertEquals(-Math.PI / 2, model.axes.first().angle, 1e-9)
        assertEquals(listOf(0, 1, -1), model.axes.map { it.anchor })
        assertEquals(100.0, lumenRadarModel(channels, max = Double.NaN).max, 0.0)
        assertEquals(100.0, lumenRadarModel(channels, max = -5.0).max, 0.0)
        assertFalse(lumenRadarModel(channels.take(2)).valid)
        assertFalse(lumenRadarModel(channels + LumenSummaryDatum("Bad", Double.POSITIVE_INFINITY)).valid)
    }

    @Test fun treemapAreasMatchSharesAndCoverThePlot() {
        val layout = lumenTreemapLayout(channels + LumenSummaryDatum("Unused", 0.0))
        assertTrue(layout.valid)
        assertEquals(listOf("Search", "Direct", "Referral"), layout.tiles.map { it.label })
        assertEquals(listOf(1, 2, 3), layout.tiles.map { it.key })
        layout.tiles.forEach { assertEquals(it.share, (it.width * it.height).toDouble(), 1e-5) }
        assertEquals(1.0, layout.tiles.sumOf { (it.width * it.height).toDouble() }, 1e-5)
        assertTrue(layout.tiles.all { it.x >= 0 && it.y >= 0 && it.x + it.width <= 1.00001f && it.y + it.height <= 1.00001f })
    }

    @Test fun treemapHandlesEmptyInvalidAndLargeInput() {
        assertTrue(lumenTreemapLayout(emptyList()).let { it.valid && it.tiles.isEmpty() })
        assertTrue(lumenTreemapLayout(listOf(LumenSummaryDatum("Zero", 0.0))).let { it.valid && it.tiles.isEmpty() })
        assertFalse(lumenTreemapLayout(listOf(LumenSummaryDatum("Negative", -1.0))).valid)
        assertFalse(lumenTreemapLayout(listOf(LumenSummaryDatum("A", Double.MAX_VALUE), LumenSummaryDatum("B", Double.MAX_VALUE))).valid)
        val many = lumenTreemapLayout(List(20_000) { LumenSummaryDatum("Item $it", (it % 7 + 1).toDouble()) })
        assertEquals(20_000, many.tiles.size)
        assertEquals(1.0, many.tiles.sumOf { (it.width * it.height).toDouble() }, 1e-3)
    }

    @Test fun colorScaleNeedsTwoLabeledDrawableStops() {
        val theme = LumenThemeValues.preset(LumenThemePreset.Default, false)
        val colors = lumenColorScaleColors(listOf(LumenColorScaleStop("Low", LumenChartTone.Success), LumenColorScaleStop("High", color = Color.Red)), theme)
        assertEquals(listOf(theme.colors.success, Color.Red), colors)
        assertNull(lumenColorScaleColors(listOf(LumenColorScaleStop("Only", LumenChartTone.Success)), theme))
        assertNull(lumenColorScaleColors(listOf(LumenColorScaleStop("Low", LumenChartTone.Success), LumenColorScaleStop("High")), theme))
        assertNull(lumenColorScaleColors(listOf(LumenColorScaleStop("", LumenChartTone.Success), LumenColorScaleStop("High", LumenChartTone.Danger)), theme))
    }

    @Test fun radialReadingsClampAndShowThePercentageOfTheRange() {
        val reading = lumenRadialReading(18.0, max = 24.0, locale = Locale.US)
        assertEquals(0.75f, reading?.fraction ?: -1f, 0f)
        assertEquals("75%", reading?.text)
        assertEquals("33.3%", lumenRadialReading(1.0, max = 3.0, locale = Locale.US)?.text)
        assertEquals(1f, lumenRadialReading(140.0)?.fraction ?: -1f, 0f)
        assertEquals(0.0, lumenRadialReading(-5.0)?.current ?: -1.0, 0.0)
        assertEquals("18 GB", lumenRadialReading(18.0, max = 24.0, formatValue = { "${it.toInt()} GB" })?.text)
        assertNull(lumenRadialReading(null))
        assertNull(lumenRadialReading(Double.NaN))
        assertNull(lumenRadialReading(5.0, min = 10.0, max = 10.0))
        assertNull(lumenRadialReading(5.0, min = -Double.MAX_VALUE, max = Double.MAX_VALUE))
    }

    @Test fun metricComparisonSignsTheChangeAndColorsTheImprovement() {
        val format = { value: Double -> lumenFormatChartValue(value, Locale.US) }
        val higher = lumenMetricComparison(18.0, 14.0, LumenMetricImprovement.Higher, format, "N/A")
        assertEquals("+4", higher.changeText)
        assertEquals(LumenMetricTone.Success, higher.tone)
        assertEquals(LumenMetricTone.Danger, lumenMetricComparison(18.0, 14.0, LumenMetricImprovement.Lower, format, "N/A").tone)
        assertEquals(LumenMetricTone.Success, lumenMetricComparison(10.0, 14.0, LumenMetricImprovement.Lower, format, "N/A").tone)
        assertEquals(LumenMetricTone.Neutral, lumenMetricComparison(18.0, 14.0, LumenMetricImprovement.Neutral, format, "N/A").tone)
        assertEquals(LumenMetricTone.Neutral, lumenMetricComparison(14.0, 14.0, LumenMetricImprovement.Higher, format, "N/A").tone)
        val missing = lumenMetricComparison(null, 14.0, LumenMetricImprovement.Higher, format, "N/A")
        assertEquals("N/A", missing.valueText)
        assertNull(missing.changeText)
        assertNull(lumenMetricComparison(Double.MAX_VALUE, -Double.MAX_VALUE, LumenMetricImprovement.Higher, format, "N/A").change)
    }

    @Test fun legendTextPrefersTextThenFiniteNumbers() {
        val format = { value: Double -> lumenFormatChartValue(value, Locale.US) }
        assertEquals("48 (48%)", lumenDataLegendText(LumenDataLegendItem("A", 1.0, text = "48 (48%)"), format, "N/A"))
        assertEquals("1,200", lumenDataLegendText(LumenDataLegendItem("A", 1200.0), format, "N/A"))
        assertEquals("N/A", lumenDataLegendText(LumenDataLegendItem("A", Double.NaN, text = " "), format, "N/A"))
        assertEquals("N/A", lumenDataLegendText(LumenDataLegendItem("A"), format, "N/A"))
        assertEquals("33.3%", lumenSummaryPercent(1.0 / 3, Locale.US))
        assertEquals("48%", lumenSummaryPercent(0.48, Locale.US))
    }
}
